import crypto from 'crypto';
import {
  normalizeMediaMime,
  sanitizeUploadFolder,
  type MediaCategory,
} from './supabaseStorage.ts';

export interface R2StorageStatus {
  configured: boolean;
  bucket: string;
  hasAccountId: boolean;
  hasAccessKeyId: boolean;
  hasSecretAccessKey: boolean;
  hasPublicUrl: boolean;
  publicUrlOrigin: string;
}

export interface R2UploadResult {
  url: string;
  path: string;
  bucket: string;
  provider: 'r2';
  mediaType: MediaCategory;
  mimeType: string;
  sizeBytes: number;
}

interface MimeSpec {
  ext: string;
  category: MediaCategory;
  maxBytes: number;
}

// Cloudflare R2 allows larger videos (up to 60 MB) with zero egress fees so Supabase stays lightweight
const R2_ALLOWED_MIME_MAP: Record<string, MimeSpec> = {
  'image/jpeg': { ext: '.jpg', category: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/jpg': { ext: '.jpg', category: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/png': { ext: '.png', category: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/webp': { ext: '.webp', category: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/gif': { ext: '.gif', category: 'image', maxBytes: 10 * 1024 * 1024 },
  'video/mp4': { ext: '.mp4', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'video/webm': { ext: '.webm', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'video/quicktime': { ext: '.mov', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'video/x-m4v': { ext: '.mp4', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'video/3gpp': { ext: '.3gp', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'video/x-matroska': { ext: '.mkv', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'video/ogg': { ext: '.ogv', category: 'video', maxBytes: 60 * 1024 * 1024 },
  'audio/webm': { ext: '.webm', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/ogg': { ext: '.ogg', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/mp4': { ext: '.m4a', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/mpeg': { ext: '.mp3', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/mp3': { ext: '.mp3', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/wav': { ext: '.wav', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/aac': { ext: '.aac', category: 'audio', maxBytes: 20 * 1024 * 1024 },
  'audio/x-m4a': { ext: '.m4a', category: 'audio', maxBytes: 20 * 1024 * 1024 },
};

function stripOuterQuotes(val: string): string {
  const t = val.replace(/[\r\n]+/g, '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).trim();
  }
  return t;
}

function getValidatedR2AccountId(): string {
  const raw = stripOuterQuotes(
    process.env.R2_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID || ''
  );
  if (!raw) return '';
  // Direct Cloudflare Account ID (hex string, typically 32 chars)
  if (/^[a-f0-9]{16,64}$/i.test(raw)) {
    return raw.toLowerCase();
  }
  // If user pasted the full Cloudflare R2 S3 API URL (e.g. https://<id>.r2.cloudflarestorage.com/choychat)
  try {
    const candidate = raw.includes('://') ? raw : `https://${raw}`;
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    if (host.endsWith('.r2.cloudflarestorage.com')) {
      const sub = host.slice(0, -'.r2.cloudflarestorage.com'.length);
      if (/^[a-f0-9]{16,64}$/i.test(sub)) {
        return sub.toLowerCase();
      }
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

function getR2AccessKeyId(): string {
  return stripOuterQuotes(
    process.env.R2_ACCESS_KEY_ID || process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || ''
  );
}

function getR2SecretAccessKey(): string {
  return stripOuterQuotes(
    process.env.R2_SECRET_ACCESS_KEY || process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || ''
  );
}

function getSanitizedR2Bucket(): string {
  const raw = stripOuterQuotes(
    process.env.R2_BUCKET || process.env.CLOUDFLARE_R2_BUCKET || 'choychat'
  ).toLowerCase();
  if (/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(raw)) {
    return raw;
  }
  return 'choychat';
}

function isBlockedPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h.startsWith('10.') ||
    h.startsWith('192.168.') ||
    h.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
  ) {
    return true;
  }
  return false;
}

function getValidatedR2PublicBaseUrl(): { baseUrl: string; origin: string } {
  const raw = stripOuterQuotes(
    process.env.R2_PUBLIC_URL || process.env.CLOUDFLARE_R2_PUBLIC_URL || ''
  );
  if (!raw) return { baseUrl: '', origin: '' };
  try {
    const normalized = raw.includes('://') ? raw : `https://${raw}`;
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:') return { baseUrl: '', origin: '' };
    if (isBlockedPrivateHost(parsed.hostname)) return { baseUrl: '', origin: '' };
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return {
      baseUrl: `${parsed.origin}${cleanPath}`,
      origin: parsed.origin,
    };
  } catch {
    return { baseUrl: '', origin: '' };
  }
}

export function getR2StorageStatus(): R2StorageStatus {
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  const { baseUrl, origin } = getValidatedR2PublicBaseUrl();

  return {
    configured: Boolean(accountId && accessKeyId && secretAccessKey && baseUrl),
    bucket,
    hasAccountId: Boolean(accountId),
    hasAccessKeyId: Boolean(accessKeyId),
    hasSecretAccessKey: Boolean(secretAccessKey),
    hasPublicUrl: Boolean(baseUrl),
    publicUrlOrigin: origin,
  };
}

function sha256Hex(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function hmacSha256(key: Buffer, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function encodeRfc3986Segment(segment: string): string {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function normalizeCanonicalUri(uri: string): string {
  const withLeadingSlash = uri.startsWith('/') ? uri : `/${uri}`;
  return withLeadingSlash
    .split('/')
    .map((segment) => encodeRfc3986Segment(decodeURIComponentSafe(segment)))
    .join('/');
}

function decodeURIComponentSafe(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

let cachedDerivedSecretKeySource = '';
let cachedDerivedSecretKeyValue = '';
let r2VaultAuthSuspendedReason: string | null = null;

export function isR2VaultAuthSuspended(): boolean {
  return r2VaultAuthSuspendedReason !== null;
}

export function getR2VaultAuthSuspendedReason(): string | null {
  return r2VaultAuthSuspendedReason;
}

function resolveSigningSecret(rawSecret: string): string {
  if (cachedDerivedSecretKeySource && cachedDerivedSecretKeySource === rawSecret && cachedDerivedSecretKeyValue) {
    return cachedDerivedSecretKeyValue;
  }
  return rawSecret;
}

function formatR2ErrorDetail(prefix: string, status: number, bodyText: string): {
  message: string;
  code: string;
  isAuthError: boolean;
} {
  const codeMatch = bodyText.match(/<Code>([\s\S]*?)<\/Code>/i);
  const msgMatch = bodyText.match(/<Message>([\s\S]*?)<\/Message>/i);
  const code = codeMatch ? codeMatch[1].trim() : '';
  const msg = msgMatch ? msgMatch[1].trim() : '';
  const isAuthError =
    status === 401 ||
    status === 403 ||
    code === 'SignatureDoesNotMatch' ||
    code === 'InvalidAccessKeyId' ||
    code === 'AccessDenied';

  if (code) {
    const cleanMsg = msg ? `: ${msg.slice(0, 140)}` : '';
    return {
      message: `${prefix} (HTTP ${status} ${code})${cleanMsg}`,
      code,
      isAuthError,
    };
  }
  const cleanFallback = bodyText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return {
    message: `${prefix} (HTTP ${status})${cleanFallback ? `: ${cleanFallback.slice(0, 140)}` : ''}`,
    code,
    isAuthError,
  };
}

interface SignedR2RequestOptions {
  method: 'GET' | 'HEAD' | 'PUT' | 'DELETE';
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  canonicalUri: string;
  canonicalQueryString?: string;
  payload?: Buffer;
  extraHeaders?: Record<string, string>;
}

function signR2Request(opts: SignedR2RequestOptions): {
  url: string;
  headers: Record<string, string>;
} {
  const now = new Date();
  const host = `${opts.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = normalizeCanonicalUri(opts.canonicalUri);
  const payloadHash = sha256Hex(opts.payload ?? Buffer.alloc(0));
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  const headerMap: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  const outgoingHeaders: Record<string, string> = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };

  if (opts.extraHeaders) {
    for (const [k, v] of Object.entries(opts.extraHeaders)) {
      const lower = k.toLowerCase();
      headerMap[lower] = v.trim();
      outgoingHeaders[k] = v.trim();
    }
  }

  const sortedKeys = Object.keys(headerMap).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headerMap[k]}`).join('\n');
  const signedHeaders = sortedKeys.join(';');
  const query = opts.canonicalQueryString || '';

  const canonicalRequest = [
    opts.method,
    canonicalUri,
    query,
    canonicalHeaders,
    '',
    signedHeaders,
    payloadHash,
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(Buffer.from(`AWS4${opts.secretAccessKey}`, 'utf8'), dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  outgoingHeaders.Authorization = `AWS4-HMAC-SHA256 Credential=${opts.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const url = `https://${host}${canonicalUri}${query ? `?${query}` : ''}`;
  return { url, headers: outgoingHeaders };
}

async function fetchSignedR2Request(
  opts: SignedR2RequestOptions,
  timeoutMs = 15000
): Promise<Response> {
  const effectiveSecret = resolveSigningSecret(opts.secretAccessKey);
  const body = opts.payload ? new Uint8Array(opts.payload) : undefined;
  const firstSigned = signR2Request({ ...opts, secretAccessKey: effectiveSecret });
  const firstRes = await fetch(firstSigned.url, {
    method: opts.method,
    headers: firstSigned.headers,
    body,
    signal: AbortSignal.timeout(timeoutMs),
  });

  // Cloudflare R2 Secret Access Keys are 64-char hex (SHA-256 of the R2 API Token value).
  // If a user pasted the raw API Token value into R2_SECRET_ACCESS_KEY, R2 returns 403
  // SignatureDoesNotMatch; retry once with SHA-256(secret) to recover automatically.
  const isHex64 = /^[a-f0-9]{64}$/i.test(opts.secretAccessKey);
  if (firstRes.status === 403 && !isHex64 && effectiveSecret === opts.secretAccessKey) {
    const derivedSecret = sha256Hex(opts.secretAccessKey);
    const retrySigned = signR2Request({ ...opts, secretAccessKey: derivedSecret });
    const retryRes = await fetch(retrySigned.url, {
      method: opts.method,
      headers: retrySigned.headers,
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (retryRes.status !== 403 && retryRes.status !== 401) {
      cachedDerivedSecretKeySource = opts.secretAccessKey;
      cachedDerivedSecretKeyValue = derivedSecret;
      r2VaultAuthSuspendedReason = null;
      return retryRes;
    }
    return retryRes;
  }

  if (firstRes.status !== 403 && firstRes.status !== 401) {
    r2VaultAuthSuspendedReason = null;
  }
  return firstRes;
}

export async function uploadToR2Storage(
  buffer: Buffer,
  rawMimeType: string,
  rawFolder: string
): Promise<R2UploadResult> {
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  const { baseUrl } = getValidatedR2PublicBaseUrl();

  if (!accountId || !accessKeyId || !secretAccessKey || !baseUrl) {
    throw new Error('Cloudflare R2 Storage is not fully configured');
  }

  const mimeType = normalizeMediaMime(rawMimeType);
  const spec = R2_ALLOWED_MIME_MAP[mimeType];
  if (!spec) {
    throw new Error('Unsupported media format. Allowed: JPG, PNG, WebP, GIF, MP4, WebM, MOV, MP3, OGG, M4A, WAV.');
  }

  if (!buffer || buffer.length === 0) {
    throw new Error('Empty file upload');
  }

  if (buffer.length > spec.maxBytes) {
    const maxMb = Math.round(spec.maxBytes / (1024 * 1024));
    throw new Error(`File exceeds maximum allowed size (${maxMb} MB for ${spec.category} on Cloudflare R2).`);
  }

  const folder = sanitizeUploadFolder(rawFolder);
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const objectPath = `${folder}/${ym}/${crypto.randomUUID()}${spec.ext}`;

  const canonicalUri = `/${bucket}/${objectPath}`;
  const contentType =
    mimeType === 'image/jpg'
      ? 'image/jpeg'
      : mimeType === 'video/x-m4v'
      ? 'video/mp4'
      : mimeType;
  const cacheControl = 'public, max-age=31536000, immutable';

  const uploadRes = await fetchSignedR2Request(
    {
      method: 'PUT',
      accountId,
      accessKeyId,
      secretAccessKey,
      canonicalUri,
      payload: buffer,
      extraHeaders: {
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
      },
    },
    30000
  );

  if (!uploadRes.ok) {
    const detail = await uploadRes.text().catch(() => '');
    const parsedErr = formatR2ErrorDetail('Cloudflare R2 upload failed', uploadRes.status, detail);
    throw new Error(parsedErr.message);
  }

  return {
    url: `${baseUrl}/${objectPath}`,
    path: objectPath,
    bucket,
    provider: 'r2',
    mediaType: spec.category,
    mimeType: contentType,
    sizeBytes: buffer.length,
  };
}

const SAFE_MEDIA_STREAM_PATH_REGEX =
  /^(posts|messages|voice|avatars|marketplace)\/\d{4}-\d{2}\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v|3gp|mkv|ogv|jpg|jpeg|png|webp|gif|mp3|ogg|m4a|wav|aac)$/i;

export function extractR2MediaStreamPath(rawUrl: string | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isR2Host = host.endsWith('.r2.dev') || host.endsWith('.r2.cloudflarestorage.com');
    const { origin: publicOrigin } = getValidatedR2PublicBaseUrl();
    const matchesPublicOrigin = Boolean(publicOrigin && parsed.origin.toLowerCase() === publicOrigin.toLowerCase());
    if (!isR2Host && !matchesPublicOrigin) return null;

    let cleanPath = parsed.pathname.replace(/^\/+/, '');
    const bucket = getSanitizedR2Bucket();
    if (cleanPath.toLowerCase().startsWith(`${bucket}/`)) {
      cleanPath = cleanPath.slice(bucket.length + 1);
    }
    if (SAFE_MEDIA_STREAM_PATH_REGEX.test(cleanPath)) {
      return cleanPath;
    }
  } catch {
    return null;
  }
  return null;
}

export function rewriteBrokenR2MediaUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    // Private S3 API URLs (*.r2.cloudflarestorage.com) cannot be played directly by browsers
    if (parsed.hostname.toLowerCase().endsWith('.r2.cloudflarestorage.com')) {
      const objectPath = extractR2MediaStreamPath(trimmed);
      if (objectPath) {
        return `/api/media/r2/${objectPath}`;
      }
    }
  } catch {
    // non-URL (e.g. data: or /assets/...)
  }
  return trimmed;
}

export function inferMediaContentTypeFromPath(objectPath: string): string {
  const lower = objectPath.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/mp4';
  if (lower.endsWith('.3gp')) return 'video/3gpp';
  if (lower.endsWith('.mkv')) return 'video/x-matroska';
  if (lower.endsWith('.ogv')) return 'video/ogg';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.aac')) return 'audio/aac';
  return 'application/octet-stream';
}

export async function fetchR2MediaStream(
  objectPath: string,
  rangeHeader?: string
): Promise<globalThis.Response | null> {
  if (!SAFE_MEDIA_STREAM_PATH_REGEX.test(objectPath)) {
    return null;
  }
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  const canonicalUri = `/${bucket}/${objectPath}`;
  const extraHeaders: Record<string, string> = {};
  if (rangeHeader && /^bytes=\d*-\d*(,\s*\d*-\d*)*$/i.test(rangeHeader.trim())) {
    extraHeaders.Range = rangeHeader.trim();
  }

  const signed = signR2Request({
    method: 'GET',
    accountId,
    accessKeyId,
    secretAccessKey,
    canonicalUri,
    extraHeaders,
  });

  return fetch(signed.url, {
    method: 'GET',
    headers: signed.headers,
  });
}

export interface R2EnvKeyDiagnostic {
  key: string;
  present: boolean;
  valid: boolean;
  detail: string;
}

export interface R2SampleObject {
  key: string;
  sizeBytes: number;
  lastModified: string;
}

export type R2DiagnosticCategory =
  | 'healthy'
  | 'env_missing'
  | 'env_invalid'
  | 'bucket_not_found'
  | 'permissions_error'
  | 'connectivity_error'
  | 'public_url_error';

export interface R2DiagnosticResult {
  checkedAt: string;
  bucket: string;
  accountIdMasked: string;
  endpointHost: string;
  publicUrlOrigin: string;
  category: R2DiagnosticCategory;
  summary: string;
  nextStep: string;
  envChecks: R2EnvKeyDiagnostic[];
  detectedR2EnvNames: string[];
  bucketExistsCheck: {
    ran: boolean;
    ok: boolean;
    httpStatus: number | null;
    latencyMs: number | null;
    detail: string;
  };
  listObjectsCheck: {
    ran: boolean;
    ok: boolean;
    httpStatus: number | null;
    latencyMs: number | null;
    errorCode?: string;
    errorMessage?: string;
    objectCount: number;
    sampleFiles: R2SampleObject[];
    detail: string;
  };
  publicAccessCheck: {
    ran: boolean;
    ok: boolean;
    httpStatus: number | null;
    latencyMs: number | null;
    testedPath: string;
    detail: string;
  };
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractXmlTag(xml: string, tag: string): string {
  const open = `<${tag}>`;
  const close = `</${tag}>`;
  const start = xml.indexOf(open);
  if (start === -1) return '';
  const end = xml.indexOf(close, start + open.length);
  if (end === -1) return '';
  return decodeXmlEntities(xml.slice(start + open.length, end).trim());
}

function parseListObjectsXml(xml: string): R2SampleObject[] {
  const results: R2SampleObject[] = [];
  let cursor = 0;
  while (results.length < 5) {
    const start = xml.indexOf('<Contents>', cursor);
    if (start === -1) break;
    const end = xml.indexOf('</Contents>', start + 10);
    if (end === -1) break;
    const block = xml.slice(start + 10, end);
    const key = extractXmlTag(block, 'Key');
    const sizeRaw = extractXmlTag(block, 'Size');
    const lastModified = extractXmlTag(block, 'LastModified');
    if (key) {
      results.push({
        key,
        sizeBytes: Number.isFinite(Number(sizeRaw)) ? Number(sizeRaw) : 0,
        lastModified,
      });
    }
    cursor = end + 11;
  }
  return results;
}

function maskIdentifier(val: string): string {
  if (!val) return '';
  if (val.length <= 8) return '****';
  return `${val.slice(0, 4)}...${val.slice(-4)}`;
}

export async function runR2Diagnostic(): Promise<R2DiagnosticResult> {
  const checkedAt = new Date().toISOString();
  const rawAccountId = stripOuterQuotes(process.env.R2_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID || '');
  const rawAccessKeyId = stripOuterQuotes(process.env.R2_ACCESS_KEY_ID || process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || '');
  const rawSecretAccessKey = stripOuterQuotes(process.env.R2_SECRET_ACCESS_KEY || process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '');
  const rawBucket = stripOuterQuotes(process.env.R2_BUCKET || process.env.CLOUDFLARE_R2_BUCKET || '');
  const rawPublicUrl = stripOuterQuotes(process.env.R2_PUBLIC_URL || process.env.CLOUDFLARE_R2_PUBLIC_URL || '');

  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  const { baseUrl: publicBaseUrl, origin: publicUrlOrigin } = getValidatedR2PublicBaseUrl();

  // Strictly expose ONLY env var key names matching R2/Cloudflare (never secret values)
  const detectedR2EnvNames = Object.keys(process.env)
    .filter((k) => /(^r2_|_r2_|cloudflare)/i.test(k))
    .sort();

  const bucketValid = !rawBucket || /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(rawBucket.toLowerCase());

  const envChecks: R2EnvKeyDiagnostic[] = [
    {
      key: 'R2_ACCOUNT_ID',
      present: Boolean(rawAccountId),
      valid: Boolean(accountId),
      detail: !rawAccountId
        ? 'Not set in server environment'
        : accountId
        ? `Valid Cloudflare Account ID (${maskIdentifier(accountId)})`
        : 'Present, but invalid format (expected 32-char hex Account ID or *.r2.cloudflarestorage.com URL)',
    },
    {
      key: 'R2_ACCESS_KEY_ID',
      present: Boolean(rawAccessKeyId),
      valid: Boolean(accessKeyId),
      detail: rawAccessKeyId ? `Configured (${maskIdentifier(rawAccessKeyId)})` : 'Not set in server environment',
    },
    {
      key: 'R2_SECRET_ACCESS_KEY',
      present: Boolean(rawSecretAccessKey),
      valid: Boolean(secretAccessKey),
      detail: rawSecretAccessKey ? 'Configured (hidden on server)' : 'Not set in server environment',
    },
    {
      key: 'R2_BUCKET',
      present: Boolean(rawBucket),
      valid: bucketValid,
      detail: !rawBucket
        ? `Not explicitly set — using default "${bucket}"`
        : bucketValid
        ? `Configured ("${bucket}")`
        : `Invalid bucket name format — fell back to "${bucket}"`,
    },
    {
      key: 'R2_PUBLIC_URL',
      present: Boolean(rawPublicUrl),
      valid: Boolean(publicBaseUrl),
      detail: !rawPublicUrl
        ? 'Not set in server environment'
        : publicBaseUrl
        ? `Valid HTTPS origin (${publicUrlOrigin})`
        : 'Present, but invalid or non-HTTPS/private URL',
    },
  ];

  const endpointHost = accountId ? `${accountId}.r2.cloudflarestorage.com` : '';

  const bucketExistsCheck: R2DiagnosticResult['bucketExistsCheck'] = {
    ran: false,
    ok: false,
    httpStatus: null,
    latencyMs: null,
    detail: 'Skipped until R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY are valid.',
  };

  const listObjectsCheck: R2DiagnosticResult['listObjectsCheck'] = {
    ran: false,
    ok: false,
    httpStatus: null,
    latencyMs: null,
    objectCount: 0,
    sampleFiles: [],
    detail: 'Skipped until R2 S3 credentials are configured.',
  };

  const publicAccessCheck: R2DiagnosticResult['publicAccessCheck'] = {
    ran: false,
    ok: false,
    httpStatus: null,
    latencyMs: null,
    testedPath: '',
    detail: 'Skipped until R2_PUBLIC_URL is valid.',
  };

  const missingCore = !rawAccountId || !rawAccessKeyId || !rawSecretAccessKey;
  const invalidCore = !missingCore && (!accountId || !bucketValid);

  // Run S3 HEAD + ListObjectsV2 whenever core S3 credentials are valid
  if (accountId && accessKeyId && secretAccessKey) {
    // 1) HEAD /<bucket> — checks if bucket exists and credentials are accepted
    bucketExistsCheck.ran = true;
    const headStart = Date.now();
    try {
      const signedHead = signR2Request({
        method: 'HEAD',
        accountId,
        accessKeyId,
        secretAccessKey,
        canonicalUri: `/${bucket}`,
      });
      const headRes = await fetch(signedHead.url, {
        method: 'HEAD',
        headers: signedHead.headers,
        signal: AbortSignal.timeout(10000),
      });
      bucketExistsCheck.httpStatus = headRes.status;
      bucketExistsCheck.latencyMs = Date.now() - headStart;
      if (headRes.ok) {
        bucketExistsCheck.ok = true;
        bucketExistsCheck.detail = `Bucket "${bucket}" exists and responded HTTP ${headRes.status}.`;
      } else if (headRes.status === 404) {
        bucketExistsCheck.detail = `Bucket "${bucket}" was NOT found (HTTP 404). Check the exact bucket name in Cloudflare R2.`;
      } else if (headRes.status === 403 || headRes.status === 401) {
        bucketExistsCheck.detail = `Access denied (HTTP ${headRes.status}) for bucket "${bucket}". Check API token permissions or key values.`;
      } else {
        bucketExistsCheck.detail = `Unexpected HTTP ${headRes.status} from R2 endpoint.`;
      }
    } catch (err: unknown) {
      bucketExistsCheck.latencyMs = Date.now() - headStart;
      const msg = err instanceof Error ? err.message : 'Network error';
      bucketExistsCheck.detail = `Connectivity error reaching ${endpointHost}: ${msg.slice(0, 140)}`;
    }

    // 2) GET /<bucket>?list-type=2&max-keys=5 — checks list permission + retrieves sample files & detailed S3 XML error
    listObjectsCheck.ran = true;
    const listStart = Date.now();
    try {
      const signedList = signR2Request({
        method: 'GET',
        accountId,
        accessKeyId,
        secretAccessKey,
        canonicalUri: `/${bucket}`,
        canonicalQueryString: 'list-type=2&max-keys=5',
      });
      const listRes = await fetch(signedList.url, {
        method: 'GET',
        headers: signedList.headers,
        signal: AbortSignal.timeout(10000),
      });
      listObjectsCheck.httpStatus = listRes.status;
      listObjectsCheck.latencyMs = Date.now() - listStart;
      const bodyText = await listRes.text().catch(() => '');

      if (listRes.ok) {
        const allFiles = parseListObjectsXml(bodyText);
        const files = allFiles.filter((f) => !f.key.startsWith('_private_vault/'));
        listObjectsCheck.ok = true;
        listObjectsCheck.objectCount = files.length;
        listObjectsCheck.sampleFiles = files;
        listObjectsCheck.detail =
          files.length > 0
            ? `Listed ${files.length} sample file(s) from "${bucket}".`
            : `Successfully connected & listed "${bucket}" (no public media files yet).`;
      } else {
        const errCode = extractXmlTag(bodyText, 'Code');
        const errMessage = extractXmlTag(bodyText, 'Message');
        if (errCode) listObjectsCheck.errorCode = errCode.slice(0, 80);
        if (errMessage) listObjectsCheck.errorMessage = errMessage.slice(0, 200);
        listObjectsCheck.detail = errCode
          ? `R2 returned HTTP ${listRes.status} (${errCode})${errMessage ? `: ${errMessage.slice(0, 140)}` : ''}`
          : `ListObjectsV2 failed with HTTP ${listRes.status}.`;
      }
    } catch (err: unknown) {
      listObjectsCheck.latencyMs = Date.now() - listStart;
      const msg = err instanceof Error ? err.message : 'Network error';
      listObjectsCheck.detail = `Connectivity error during ListObjectsV2: ${msg.slice(0, 140)}`;
    }
  }

  // 3) Public URL reachability test (tests first actual file if present, otherwise origin)
  if (publicBaseUrl) {
    publicAccessCheck.ran = true;
    const pubStart = Date.now();
    const firstKey = listObjectsCheck.sampleFiles[0]?.key || '';
    const encodedKey = firstKey
      ? firstKey
          .split('/')
          .map((seg) => encodeURIComponent(seg))
          .join('/')
      : '';
    const targetUrl = encodedKey ? `${publicBaseUrl}/${encodedKey}` : `${publicBaseUrl}/`;
    publicAccessCheck.testedPath = encodedKey ? `/${firstKey}` : '/';

    try {
      const pubRes = await fetch(targetUrl, {
        method: 'HEAD',
        signal: AbortSignal.timeout(10000),
      });
      publicAccessCheck.httpStatus = pubRes.status;
      publicAccessCheck.latencyMs = Date.now() - pubStart;

      if (encodedKey) {
        publicAccessCheck.ok = pubRes.ok;
        publicAccessCheck.detail = pubRes.ok
          ? `Public file access verified (HTTP ${pubRes.status} on ${publicAccessCheck.testedPath}).`
          : `Public file returned HTTP ${pubRes.status}. Verify Public Development URL is enabled for bucket "${bucket}".`;
      } else {
        // Empty bucket root usually returns 404 or 403 from r2.dev/Cloudflare; 200/403/404 confirms DNS + HTTPS works
        publicAccessCheck.ok = pubRes.status >= 200 && pubRes.status < 500;
        publicAccessCheck.detail = publicAccessCheck.ok
          ? `Public endpoint is reachable (HTTP ${pubRes.status} on empty bucket root).`
          : `Public endpoint returned server error HTTP ${pubRes.status}.`;
      }
    } catch (err: unknown) {
      publicAccessCheck.latencyMs = Date.now() - pubStart;
      const msg = err instanceof Error ? err.message : 'Network error';
      publicAccessCheck.detail = `Could not reach R2_PUBLIC_URL (${publicUrlOrigin}): ${msg.slice(0, 140)}`;
    }
  }

  // Determine exact root-cause category & actionable summary
  let category: R2DiagnosticCategory = 'healthy';
  let summary = `Cloudflare R2 bucket "${bucket}" is healthy, reachable, and ready for video uploads.`;
  let nextStep = 'No action needed — Newsfeed and Chat videos will automatically save to Cloudflare R2.';

  if (missingCore) {
    category = 'env_missing';
    const missingNames = envChecks
      .filter((c) => c.key !== 'R2_BUCKET' && !c.present)
      .map((c) => c.key)
      .join(', ');
    summary = `Server environment is missing required R2 variables: ${missingNames}.`;
    nextStep =
      detectedR2EnvNames.length > 0
        ? `Check Render -> Environment for typos (detected server keys: ${detectedR2EnvNames.join(', ')}), then click "Save, rebuild, and deploy".`
        : 'Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, and R2_PUBLIC_URL in Render -> Environment (not GitHub Secrets), then click "Save, rebuild, and deploy".';
  } else if (invalidCore || (!rawPublicUrl && !publicBaseUrl) || (rawPublicUrl && !publicBaseUrl)) {
    category = !rawPublicUrl ? 'env_missing' : 'env_invalid';
    const bad = envChecks.filter((c) => !c.valid).map((c) => c.key).join(', ');
    summary = !rawPublicUrl
      ? 'R2_PUBLIC_URL is missing in the server environment.'
      : `Invalid value format detected for: ${bad}.`;
    nextStep = !rawPublicUrl
      ? 'Enable Public Development URL (https://pub-xxxx.r2.dev) in Cloudflare R2 -> Bucket Settings, add it as R2_PUBLIC_URL in Render -> Environment, and redeploy.'
      : 'Fix the highlighted variable format in Render -> Environment and redeploy.';
  } else if (bucketExistsCheck.httpStatus === null || listObjectsCheck.httpStatus === null) {
    category = 'connectivity_error';
    summary = `Network connectivity error while contacting Cloudflare R2 (${endpointHost}).`;
    nextStep = 'Verify R2_ACCOUNT_ID matches your Cloudflare Account ID and retry the diagnostic.';
  } else if (
    bucketExistsCheck.httpStatus === 404 ||
    listObjectsCheck.errorCode === 'NoSuchBucket'
  ) {
    category = 'bucket_not_found';
    summary = `Cloudflare R2 connected, but bucket "${bucket}" does NOT exist in this account (NoSuchBucket).`;
    nextStep = `Check your exact bucket name in Cloudflare R2 and set R2_BUCKET in Render -> Environment to match it (currently "${bucket}").`;
  } else if (
    bucketExistsCheck.httpStatus === 403 ||
    bucketExistsCheck.httpStatus === 401 ||
    listObjectsCheck.httpStatus === 403 ||
    listObjectsCheck.httpStatus === 401 ||
    listObjectsCheck.errorCode === 'AccessDenied' ||
    listObjectsCheck.errorCode === 'InvalidAccessKeyId' ||
    listObjectsCheck.errorCode === 'SignatureDoesNotMatch'
  ) {
    category = 'permissions_error';
    summary = `Authentication or permission error on bucket "${bucket}" (${listObjectsCheck.errorCode || `HTTP ${listObjectsCheck.httpStatus ?? bucketExistsCheck.httpStatus}`}).`;
    nextStep =
      'Verify R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY (use S3 Access Key ID + Secret Access Key, not Token Value) and ensure the R2 API Token has "Object Read & Write" permission on this bucket.';
  } else if (!bucketExistsCheck.ok || !listObjectsCheck.ok) {
    category = 'connectivity_error';
    summary = `R2 responded with an unexpected status (HEAD: ${bucketExistsCheck.httpStatus}, LIST: ${listObjectsCheck.httpStatus}).`;
    nextStep = 'Double-check your Cloudflare R2 account status and bucket settings, then run the diagnostic again.';
  } else if (!publicAccessCheck.ok) {
    category = 'public_url_error';
    summary = `Bucket "${bucket}" is accessible via S3 API, but R2_PUBLIC_URL (${publicUrlOrigin}) failed reachability check.`;
    nextStep = 'Enable "Public Development URL" (r2.dev) or connect a Custom Domain in Cloudflare R2 -> Bucket Settings and update R2_PUBLIC_URL in Render.';
  }

  return {
    checkedAt,
    bucket,
    accountIdMasked: maskIdentifier(accountId),
    endpointHost,
    publicUrlOrigin,
    category,
    summary,
    nextStep,
    envChecks,
    detectedR2EnvNames,
    bucketExistsCheck,
    listObjectsCheck,
    publicAccessCheck,
  };
}

// ---- ENCRYPTED CLOUDFLARE R2 ACCOUNT VAULT (NO GOOGLE / NO 2FA NEEDED) ----

export interface R2VaultStatus {
  configured: boolean;
  bucket: string;
  hasBackup: boolean;
  lastModified: string | null;
  sizeBytes: number | null;
  encrypted: boolean;
  detail: string;
}

export interface R2VaultSaveResult {
  savedAt: string;
  sizeBytes: number;
  bucket: string;
  encrypted: true;
}

export interface R2VaultLoadResult<T> {
  snapshot: T;
  savedAt: string;
  sizeBytes: number;
}

interface EncryptedVaultEnvelope {
  v: 1;
  alg: 'aes-256-gcm';
  savedAt: string;
  iv: string;
  tag: string;
  ciphertext: string;
}

function getR2VaultCoordinates(): {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  objectKey: string;
  encKey: Buffer;
} | null {
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  // Server-only HMAC-derived unguessable path (128-bit entropy) + AES-256 encryption key
  const secretMaterial = stripOuterQuotes(process.env.R2_VAULT_ENCRYPTION_KEY || '') || secretAccessKey;
  const pathHash = crypto
    .createHmac('sha256', Buffer.from(secretMaterial, 'utf8'))
    .update(`choy-vault-path-v1:${accountId}:${bucket}`, 'utf8')
    .digest('hex')
    .slice(0, 32);
  const encKey = crypto
    .createHmac('sha256', Buffer.from(secretMaterial, 'utf8'))
    .update(`choy-vault-aes256-v1:${accountId}:${bucket}`, 'utf8')
    .digest();

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    objectKey: `_private_vault/accounts_${pathHash}.enc`,
    encKey,
  };
}

export function isR2VaultConfigured(): boolean {
  return getR2VaultCoordinates() !== null;
}

export async function getR2VaultBackupStatus(): Promise<R2VaultStatus> {
  const coords = getR2VaultCoordinates();
  if (!coords) {
    return {
      configured: false,
      bucket: getSanitizedR2Bucket(),
      hasBackup: false,
      lastModified: null,
      sizeBytes: null,
      encrypted: true,
      detail: 'Cloudflare R2 credentials are not configured on this server.',
    };
  }

  const canonicalUri = `/${coords.bucket}/${coords.objectKey}`;

  try {
    const res = await fetchSignedR2Request(
      {
        method: 'HEAD',
        accountId: coords.accountId,
        accessKeyId: coords.accessKeyId,
        secretAccessKey: coords.secretAccessKey,
        canonicalUri,
      },
      10000
    );
    if (res.status === 404) {
      return {
        configured: true,
        bucket: coords.bucket,
        hasBackup: false,
        lastModified: null,
        sizeBytes: null,
        encrypted: true,
        detail: 'Cloudflare R2 Vault is ready — tap "Backup Accounts to Cloud (R2)" to create your first encrypted snapshot.',
      };
    }
    if (!res.ok) {
      const detailText =
        res.status === 403 || res.status === 401
          ? 'Cloudflare R2 rejected credentials (HTTP 403). Verify R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY (use S3 Access Key + Secret Access Key).'
          : `Cloudflare R2 returned HTTP ${res.status} while checking vault status.`;
      return {
        configured: true,
        bucket: coords.bucket,
        hasBackup: false,
        lastModified: null,
        sizeBytes: null,
        encrypted: true,
        detail: detailText,
      };
    }
    const lastModHeader = res.headers.get('last-modified');
    const lenHeader = res.headers.get('content-length');
    const lastModified = lastModHeader ? new Date(lastModHeader).toISOString() : null;
    const sizeBytes = lenHeader && Number.isFinite(Number(lenHeader)) ? Number(lenHeader) : null;
    return {
      configured: true,
      bucket: coords.bucket,
      hasBackup: true,
      lastModified,
      sizeBytes,
      encrypted: true,
      detail: `Encrypted account vault synced in Cloudflare R2 bucket "${coords.bucket}".`,
    };
  } catch (err: unknown) {
    return {
      configured: true,
      bucket: coords.bucket,
      hasBackup: false,
      lastModified: null,
      sizeBytes: null,
      encrypted: true,
      detail: err instanceof Error ? err.message.slice(0, 140) : 'Failed to check R2 Vault status.',
    };
  }
}

export async function saveEncryptedVaultToR2<T>(snapshot: T): Promise<R2VaultSaveResult> {
  const coords = getR2VaultCoordinates();
  if (!coords) {
    throw new Error('Cloudflare R2 is not configured on this server.');
  }

  const savedAt = new Date().toISOString();
  const plaintext = Buffer.from(JSON.stringify(snapshot), 'utf8');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', coords.encKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const envelope: EncryptedVaultEnvelope = {
    v: 1,
    alg: 'aes-256-gcm',
    savedAt,
    iv: iv.toString('base64'),
    tag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
  const payloadBuf = Buffer.from(JSON.stringify(envelope), 'utf8');

  const canonicalUri = `/${coords.bucket}/${coords.objectKey}`;
  const res = await fetchSignedR2Request(
    {
      method: 'PUT',
      accountId: coords.accountId,
      accessKeyId: coords.accessKeyId,
      secretAccessKey: coords.secretAccessKey,
      canonicalUri,
      payload: payloadBuf,
      extraHeaders: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'no-store',
      },
    },
    15000
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const parsedErr = formatR2ErrorDetail('Cloudflare R2 vault save failed', res.status, detail);
    if (parsedErr.isAuthError) {
      r2VaultAuthSuspendedReason = parsedErr.code || `HTTP ${res.status}`;
    }
    throw new Error(parsedErr.message);
  }

  return {
    savedAt,
    sizeBytes: payloadBuf.length,
    bucket: coords.bucket,
    encrypted: true,
  };
}

export async function loadEncryptedVaultFromR2<T>(options?: {
  silentOnAuthError?: boolean;
}): Promise<R2VaultLoadResult<T> | null> {
  const coords = getR2VaultCoordinates();
  if (!coords) {
    return null;
  }

  const canonicalUri = `/${coords.bucket}/${coords.objectKey}`;
  const res = await fetchSignedR2Request(
    {
      method: 'GET',
      accountId: coords.accountId,
      accessKeyId: coords.accessKeyId,
      secretAccessKey: coords.secretAccessKey,
      canonicalUri,
    },
    15000
  );

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const parsedErr = formatR2ErrorDetail('Cloudflare R2 vault load failed', res.status, detail);
    if (parsedErr.isAuthError) {
      r2VaultAuthSuspendedReason = parsedErr.code || `HTTP ${res.status}`;
      if (options?.silentOnAuthError) {
        return null;
      }
    }
    throw new Error(parsedErr.message);
  }

  const rawText = await res.text();
  const envelope = JSON.parse(rawText) as Partial<EncryptedVaultEnvelope>;
  if (
    envelope.v !== 1 ||
    envelope.alg !== 'aes-256-gcm' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.tag !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Encrypted R2 vault format is invalid.');
  }

  const iv = Buffer.from(envelope.iv, 'base64');
  const tag = Buffer.from(envelope.tag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', coords.encKey, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const snapshot = JSON.parse(decrypted) as T;

  return {
    snapshot,
    savedAt: typeof envelope.savedAt === 'string' ? envelope.savedAt : new Date().toISOString(),
    sizeBytes: Buffer.byteLength(rawText, 'utf8'),
  };
}

// ---- USER DIARY CLOUDFLARE R2 STORAGE (ENCRYPTED SNAPSHOTS + PRIVATE DIARY FILES) ----

const R2_DIARY_MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB per diary file

const R2_DIARY_MIME_MAP: Record<string, { ext: string; mime: string }> = {
  'text/plain': { ext: '.txt', mime: 'text/plain; charset=utf-8' },
  'text/markdown': { ext: '.md', mime: 'text/markdown; charset=utf-8' },
  'text/csv': { ext: '.csv', mime: 'text/csv; charset=utf-8' },
  'text/html': { ext: '.html', mime: 'text/html; charset=utf-8' },
  'application/json': { ext: '.json', mime: 'application/json; charset=utf-8' },
  'application/pdf': { ext: '.pdf', mime: 'application/pdf' },
  'application/msword': { ext: '.doc', mime: 'application/msword' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: '.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  'application/vnd.ms-excel': { ext: '.xls', mime: 'application/vnd.ms-excel' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ext: '.xlsx',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  'application/vnd.ms-powerpoint': { ext: '.ppt', mime: 'application/vnd.ms-powerpoint' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    ext: '.pptx',
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  },
  'application/rtf': { ext: '.rtf', mime: 'application/rtf' },
  'application/zip': { ext: '.zip', mime: 'application/zip' },
  'application/x-zip-compressed': { ext: '.zip', mime: 'application/zip' },
  'image/jpeg': { ext: '.jpg', mime: 'image/jpeg' },
  'image/jpg': { ext: '.jpg', mime: 'image/jpeg' },
  'image/png': { ext: '.png', mime: 'image/png' },
  'image/webp': { ext: '.webp', mime: 'image/webp' },
  'image/gif': { ext: '.gif', mime: 'image/gif' },
  'audio/mpeg': { ext: '.mp3', mime: 'audio/mpeg' },
  'audio/mp3': { ext: '.mp3', mime: 'audio/mpeg' },
  'audio/wav': { ext: '.wav', mime: 'audio/wav' },
  'audio/mp4': { ext: '.m4a', mime: 'audio/mp4' },
  'audio/ogg': { ext: '.ogg', mime: 'audio/ogg' },
  'audio/webm': { ext: '.webm', mime: 'audio/webm' },
  'video/mp4': { ext: '.mp4', mime: 'video/mp4' },
  'video/webm': { ext: '.webm', mime: 'video/webm' },
};

const R2_DIARY_EXT_FALLBACK: Record<string, { ext: string; mime: string }> = {
  txt: { ext: '.txt', mime: 'text/plain; charset=utf-8' },
  md: { ext: '.md', mime: 'text/markdown; charset=utf-8' },
  csv: { ext: '.csv', mime: 'text/csv; charset=utf-8' },
  html: { ext: '.html', mime: 'text/html; charset=utf-8' },
  json: { ext: '.json', mime: 'application/json; charset=utf-8' },
  pdf: { ext: '.pdf', mime: 'application/pdf' },
  doc: { ext: '.doc', mime: 'application/msword' },
  docx: { ext: '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  xls: { ext: '.xls', mime: 'application/vnd.ms-excel' },
  xlsx: { ext: '.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  ppt: { ext: '.ppt', mime: 'application/vnd.ms-powerpoint' },
  pptx: { ext: '.pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
  rtf: { ext: '.rtf', mime: 'application/rtf' },
  zip: { ext: '.zip', mime: 'application/zip' },
  jpg: { ext: '.jpg', mime: 'image/jpeg' },
  jpeg: { ext: '.jpg', mime: 'image/jpeg' },
  png: { ext: '.png', mime: 'image/png' },
  webp: { ext: '.webp', mime: 'image/webp' },
  gif: { ext: '.gif', mime: 'image/gif' },
  mp3: { ext: '.mp3', mime: 'audio/mpeg' },
  wav: { ext: '.wav', mime: 'audio/wav' },
  m4a: { ext: '.m4a', mime: 'audio/mp4' },
  ogg: { ext: '.ogg', mime: 'audio/ogg' },
  mp4: { ext: '.mp4', mime: 'video/mp4' },
  webm: { ext: '.webm', mime: 'video/webm' },
};

export function resolveDiaryFileSpec(
  rawMimeType: string,
  originalFileName?: string
): { ext: string; mime: string } | null {
  const normalized = normalizeMediaMime(rawMimeType || '').toLowerCase();
  if (normalized && R2_DIARY_MIME_MAP[normalized]) {
    return R2_DIARY_MIME_MAP[normalized];
  }
  const ext = (originalFileName || '').split('.').pop()?.toLowerCase() || '';
  if (ext && R2_DIARY_EXT_FALLBACK[ext]) {
    return R2_DIARY_EXT_FALLBACK[ext];
  }
  return null;
}

function getUserDiaryR2Coordinates(userId: string): {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  userHash: string;
  snapshotObjectKey: string;
  encKey: Buffer;
} | null {
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  if (!accountId || !accessKeyId || !secretAccessKey || !userId) {
    return null;
  }
  const secretMaterial = stripOuterQuotes(process.env.R2_VAULT_ENCRYPTION_KEY || '') || secretAccessKey;
  const userHash = crypto
    .createHmac('sha256', Buffer.from(secretMaterial, 'utf8'))
    .update(`choy-diary-user-v1:${userId}`, 'utf8')
    .digest('hex')
    .slice(0, 24);
  const encKey = crypto
    .createHmac('sha256', Buffer.from(secretMaterial, 'utf8'))
    .update(`choy-diary-aes256-v1:${accountId}:${bucket}:${userId}`, 'utf8')
    .digest();

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    userHash,
    snapshotObjectKey: `_private_vault/diary_${userHash}.enc`,
    encKey,
  };
}

export function isR2DiaryConfigured(): boolean {
  return Boolean(getValidatedR2AccountId() && getR2AccessKeyId() && getR2SecretAccessKey());
}

export function getR2DiaryBucket(): string {
  return getSanitizedR2Bucket();
}

export async function saveEncryptedDiaryToR2<T>(
  userId: string,
  snapshot: T
): Promise<{ savedAt: string; sizeBytes: number; bucket: string; key: string }> {
  const coords = getUserDiaryR2Coordinates(userId);
  if (!coords) {
    throw new Error('Cloudflare R2 is not configured on this server.');
  }

  const savedAt = new Date().toISOString();
  const plaintext = Buffer.from(JSON.stringify(snapshot), 'utf8');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', coords.encKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const envelope: EncryptedVaultEnvelope = {
    v: 1,
    alg: 'aes-256-gcm',
    savedAt,
    iv: iv.toString('base64'),
    tag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
  const payloadBuf = Buffer.from(JSON.stringify(envelope), 'utf8');

  const canonicalUri = `/${coords.bucket}/${coords.snapshotObjectKey}`;
  const signed = signR2Request({
    method: 'PUT',
    accountId: coords.accountId,
    accessKeyId: coords.accessKeyId,
    secretAccessKey: coords.secretAccessKey,
    canonicalUri,
    payload: payloadBuf,
    extraHeaders: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'no-store',
    },
  });

  const res = await fetch(signed.url, {
    method: 'PUT',
    headers: signed.headers,
    body: new Uint8Array(payloadBuf),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Cloudflare R2 diary save failed (HTTP ${res.status})${detail ? `: ${detail.slice(0, 120)}` : ''}`);
  }

  return {
    savedAt,
    sizeBytes: payloadBuf.length,
    bucket: coords.bucket,
    key: coords.snapshotObjectKey,
  };
}

export async function loadEncryptedDiaryFromR2<T>(
  userId: string
): Promise<{ snapshot: T; savedAt: string; sizeBytes: number; bucket: string } | null> {
  const coords = getUserDiaryR2Coordinates(userId);
  if (!coords) {
    return null;
  }

  const canonicalUri = `/${coords.bucket}/${coords.snapshotObjectKey}`;
  const signed = signR2Request({
    method: 'GET',
    accountId: coords.accountId,
    accessKeyId: coords.accessKeyId,
    secretAccessKey: coords.secretAccessKey,
    canonicalUri,
  });

  const res = await fetch(signed.url, {
    method: 'GET',
    headers: signed.headers,
    signal: AbortSignal.timeout(15000),
  });

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Cloudflare R2 diary load failed (HTTP ${res.status})${detail ? `: ${detail.slice(0, 120)}` : ''}`);
  }

  const rawText = await res.text();
  const envelope = JSON.parse(rawText) as Partial<EncryptedVaultEnvelope>;
  if (
    envelope.v !== 1 ||
    envelope.alg !== 'aes-256-gcm' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.tag !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Encrypted R2 diary snapshot format is invalid.');
  }

  const iv = Buffer.from(envelope.iv, 'base64');
  const tag = Buffer.from(envelope.tag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', coords.encKey, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const snapshot = JSON.parse(decrypted) as T;

  return {
    snapshot,
    savedAt: typeof envelope.savedAt === 'string' ? envelope.savedAt : new Date().toISOString(),
    sizeBytes: Buffer.byteLength(rawText, 'utf8'),
    bucket: coords.bucket,
  };
}

const SAFE_DIARY_R2_OBJECT_REGEX =
  /^_private_vault\/diary_files\/[a-f0-9]{24}\/[a-zA-Z0-9_-]+\.[a-z0-9]{1,8}$/;

export async function uploadDiaryFileToR2(
  userId: string,
  buffer: Buffer,
  rawMimeType: string,
  originalFileName: string
): Promise<{
  fileId: string;
  objectKey: string;
  bucket: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const coords = getUserDiaryR2Coordinates(userId);
  if (!coords) {
    throw new Error('Cloudflare R2 is not configured on this server.');
  }
  if (!buffer || buffer.length === 0) {
    throw new Error('Cannot upload an empty diary file.');
  }
  if (buffer.length > R2_DIARY_MAX_FILE_BYTES) {
    throw new Error('Diary file exceeds maximum 25 MB limit.');
  }
  const spec = resolveDiaryFileSpec(rawMimeType, originalFileName);
  if (!spec) {
    throw new Error(
      'Unsupported diary file format. Allowed: TXT, MD, CSV, JSON, PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, RTF, ZIP, images, audio, and MP4/WebM video.'
    );
  }

  const fileId = `df_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
  const objectKey = `_private_vault/diary_files/${coords.userHash}/${fileId}${spec.ext}`;
  const canonicalUri = `/${coords.bucket}/${objectKey}`;

  const signed = signR2Request({
    method: 'PUT',
    accountId: coords.accountId,
    accessKeyId: coords.accessKeyId,
    secretAccessKey: coords.secretAccessKey,
    canonicalUri,
    payload: buffer,
    extraHeaders: {
      'Content-Type': spec.mime,
      'Cache-Control': 'private, no-store',
    },
  });

  const res = await fetch(signed.url, {
    method: 'PUT',
    headers: signed.headers,
    body: new Uint8Array(buffer),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Cloudflare R2 diary file upload failed (HTTP ${res.status})${detail ? `: ${detail.slice(0, 120)}` : ''}`);
  }

  return {
    fileId,
    objectKey,
    bucket: coords.bucket,
    mimeType: spec.mime,
    sizeBytes: buffer.length,
  };
}

export async function fetchDiaryFileFromR2(objectKey: string): Promise<globalThis.Response | null> {
  if (!SAFE_DIARY_R2_OBJECT_REGEX.test(objectKey)) {
    return null;
  }
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  const canonicalUri = `/${bucket}/${objectKey}`;
  const signed = signR2Request({
    method: 'GET',
    accountId,
    accessKeyId,
    secretAccessKey,
    canonicalUri,
  });

  return fetch(signed.url, {
    method: 'GET',
    headers: signed.headers,
    signal: AbortSignal.timeout(30000),
  });
}

export async function deleteDiaryFileFromR2(objectKey: string): Promise<boolean> {
  if (!SAFE_DIARY_R2_OBJECT_REGEX.test(objectKey)) {
    return false;
  }
  const accountId = getValidatedR2AccountId();
  const accessKeyId = getR2AccessKeyId();
  const secretAccessKey = getR2SecretAccessKey();
  const bucket = getSanitizedR2Bucket();
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return false;
  }

  const canonicalUri = `/${bucket}/${objectKey}`;
  const signed = signR2Request({
    method: 'DELETE',
    accountId,
    accessKeyId,
    secretAccessKey,
    canonicalUri,
  });

  const res = await fetch(signed.url, {
    method: 'DELETE',
    headers: signed.headers,
    signal: AbortSignal.timeout(15000),
  });

  return res.ok || res.status === 404;
}



