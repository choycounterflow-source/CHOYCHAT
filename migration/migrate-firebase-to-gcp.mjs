#!/usr/bin/env node
/**
 * Firebase Firestore -> Google Cloud SQL (PostgreSQL) Migration Script
 *
 * Supports two source modes:
 *   1) Direct Firestore REST API (using gcloud OAuth token):
 *        export DATABASE_URL="postgresql://user:pass@host:5432/choychat?sslmode=require"
 *        export GCP_ACCESS_TOKEN="$(gcloud auth print-access-token)"
 *        node migration/migrate-firebase-to-gcp.mjs --from-firestore
 *
 *   2) Exported JSON Backup file (from Choy Chat Security Studio):
 *        export DATABASE_URL="postgresql://user:pass@host:5432/choychat?sslmode=require"
 *        node migration/migrate-firebase-to-gcp.mjs --from-json ./choychat-backup.json
 *
 * Optional flags:
 *   --dry-run   Parse and validate all records without writing to PostgreSQL.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadFirebaseConfig() {
  const cfgPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
  if (!fs.existsSync(cfgPath)) {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID || '',
      firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || '(default)',
    };
  }
  const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || raw.projectId || '',
    firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || raw.firestoreDatabaseId || '(default)',
  };
}

function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return String(val.stringValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return String(val.timestampValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    const items = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return items.map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const fields = val.mapValue?.fields || {};
    const out = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function decodeFirestoreDoc(docObj) {
  const name = String(docObj?.name || '');
  const id = name.split('/').pop() || '';
  const fields = docObj?.fields || {};
  const data = { _id: id };
  for (const [k, v] of Object.entries(fields)) {
    data[k] = decodeFirestoreValue(v);
  }
  return data;
}

async function fetchFirestoreCollection(projectId, databaseId, collectionName, accessToken) {
  const docs = [];
  let pageToken = '';
  const baseUrl =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/${encodeURIComponent(databaseId)}/documents/${encodeURIComponent(collectionName)}`;

  do {
    const url = pageToken
      ? `${baseUrl}?pageSize=300&pageToken=${encodeURIComponent(pageToken)}`
      : `${baseUrl}?pageSize=300`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });
    if (res.status === 404) {
      return [];
    }
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Firestore REST error on /${collectionName} (${res.status}): ${errText.slice(0, 300)}`);
    }
    const payload = await res.json();
    if (Array.isArray(payload.documents)) {
      for (const d of payload.documents) {
        docs.push(decodeFirestoreDoc(d));
      }
    }
    pageToken = payload.nextPageToken || '';
  } while (pageToken);

  return docs;
}

async function loadFromFirestore() {
  const { projectId, firestoreDatabaseId } = loadFirebaseConfig();
  const accessToken = (process.env.GCP_ACCESS_TOKEN || '').trim();
  if (!projectId) {
    throw new Error('Missing Firebase projectId. Set FIREBASE_PROJECT_ID or check firebase-applet-config.json.');
  }
  if (!accessToken) {
    throw new Error(
      'Missing GCP_ACCESS_TOKEN. Run: export GCP_ACCESS_TOKEN="$(gcloud auth print-access-token)"'
    );
  }

  console.log(`[Firestore] Reading project=${projectId}, database=${firestoreDatabaseId}...`);
  const [
    cloudAccounts,
    settingsDocs,
    newsfeedDocs,
    announcementDocs,
    ledgerDocs,
    knowledgeDocs,
    postDocs,
    messageDocs,
  ] = await Promise.all([
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'cloud_accounts', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'settings', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'cloud_newsfeed_config', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'cloud_announcements', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'ledger', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'knowledge', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'posts', accessToken),
    fetchFirestoreCollection(projectId, firestoreDatabaseId, 'messages', accessToken),
  ]);

  const users = cloudAccounts.map((u) => ({
    id: String(u.accountId || u._id),
    name: String(u.name || 'Member'),
    phone: String(u.phone || u.accountId || u._id),
    pinHash: String(u.pinHash || ''),
    role: u.role === 'admin' ? 'admin' : 'member',
    status: u.status === 'pending' ? 'pending' : 'approved',
    blockedUsers: Array.isArray(u.blockedUsers) ? u.blockedUsers : [],
    avatar: typeof u.avatar === 'string' ? u.avatar : null,
    newsfeed: ['feed_a', 'feed_b', 'feed_c', 'feed_bc'].includes(u.newsfeed) ? u.newsfeed : 'feed_a',
    createdAt: u.accountCreatedAt || u.createdAt || new Date().toISOString(),
    updatedAt: u.accountUpdatedAt || u.updatedAt || new Date().toISOString(),
  }));

  const announcements = announcementDocs.map((a) => ({
    id: String(a.annId || a._id),
    title: String(a.title || 'Announcement'),
    message: String(a.message || ''),
    badge: String(a.badge || 'announcement'),
    tone: String(a.tone || 'emerald'),
    target: String(a.target || 'all'),
    active: a.active !== false,
    createdBy: String(a.createdBy || 'Admin'),
    createdAt: a.annCreatedAt || a.createdAt || new Date().toISOString(),
    updatedAt: a.annUpdatedAt || a.updatedAt || new Date().toISOString(),
  }));

  const ledger = ledgerDocs.map((r) => ({
    id: String(r._id),
    name: String(r.name || ''),
    fiveH: Number(r.fiveH || 0),
    fiveHType: r.fiveHType === 'red' ? 'red' : 'blue',
    bulig: Number(r.bulig || 0),
    point5: Number(r.point5 || 0),
    halfSack: Number(r.halfSack || 0),
    oneSack: Number(r.oneSack || 0),
    bal: Number(r.bal || 0),
    updatedAt: r.updatedAt || new Date().toISOString(),
  }));

  const knowledge = knowledgeDocs.map((k) => ({
    id: String(k._id),
    question: String(k.question || ''),
    answer: String(k.answer || ''),
    createdAt: k.createdAt || new Date().toISOString(),
  }));

  const posts = postDocs.map((p) => ({
    id: String(p._id),
    authorId: String(p.authorId || 'unknown'),
    authorName: String(p.authorName || 'Member'),
    authorHandle: String(p.authorHandle || '@member'),
    authorAvatar: String(p.authorAvatar || ''),
    content: String(p.content || ''),
    mediaUrl: typeof p.mediaUrl === 'string' ? p.mediaUrl : null,
    mediaType: String(p.mediaType || 'text'),
    category: String(p.category || 'feed'),
    createdAt: p.createdAt || new Date().toISOString(),
  }));

  const messages = messageDocs.map((m) => ({
    id: String(m._id),
    senderId: String(m.senderId || 'unknown'),
    senderName: String(m.senderName || 'Member'),
    roomId: String(m.roomId || 'VIP Group'),
    text: String(m.text || ''),
    mediaUrl: typeof m.mediaUrl === 'string' ? m.mediaUrl : null,
    mediaType: String(m.mediaType || 'text'),
    reactions: Array.isArray(m.reactions) ? m.reactions : [],
    createdAt: m.createdAt || new Date().toISOString(),
  }));

  const settingsDoc = settingsDocs[0] || null;
  const newsfeedDoc = newsfeedDocs[0] || null;

  return {
    users,
    settings: settingsDoc
      ? {
          fiveH: Number(settingsDoc.fiveH || 0),
          bulig: Number(settingsDoc.bulig || 0),
          point5: Number(settingsDoc.point5 || 0),
          halfSack: Number(settingsDoc.halfSack || 0),
          oneSack: Number(settingsDoc.oneSack || 0),
          defFiveH: Number(settingsDoc.defFiveH || 0),
          defBulig: Number(settingsDoc.defBulig || 0),
          defPoint5: Number(settingsDoc.defPoint5 || 0),
          defHalfSack: Number(settingsDoc.defHalfSack || 0),
          defOneSack: Number(settingsDoc.defOneSack || 0),
        }
      : null,
    newsfeedConfig: newsfeedDoc
      ? {
          feedATitle: String(newsfeedDoc.feedATitle || 'Newsfeed A'),
          feedBTitle: String(newsfeedDoc.feedBTitle || 'Newsfeed B'),
          feedCTitle: String(newsfeedDoc.feedCTitle || 'Newsfeed C'),
        }
      : null,
    announcements,
    ledger,
    knowledge,
    posts,
    messages,
  };
}

function loadFromJsonFile(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Backup JSON file not found: ${resolved}`);
  }
  const raw = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  return {
    users: Array.isArray(raw.users) ? raw.users : [],
    settings: raw.settings || null,
    newsfeedConfig: raw.newsfeedConfig || null,
    announcements: Array.isArray(raw.announcements) ? raw.announcements : [],
    ledger: Array.isArray(raw.ledger) ? raw.ledger : [],
    knowledge: Array.isArray(raw.knowledge) ? raw.knowledge : [],
    posts: Array.isArray(raw.posts) ? raw.posts : [],
    messages: Array.isArray(raw.messages) ? raw.messages : [],
  };
}

async function migrateToCloudSql(snapshot, dryRun) {
  const summary = {
    users: snapshot.users.length,
    announcements: snapshot.announcements.length,
    ledger: snapshot.ledger.length,
    knowledge: snapshot.knowledge.length,
    posts: snapshot.posts.length,
    messages: snapshot.messages.length,
    hasSettings: Boolean(snapshot.settings),
    hasNewsfeedConfig: Boolean(snapshot.newsfeedConfig),
  };
  console.log('[Migration] Source summary:', JSON.stringify(summary));

  if (dryRun) {
    console.log('[Migration] Dry run complete — no rows written to Google Cloud SQL.');
    return;
  }

  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  if (!databaseUrl) {
    throw new Error('Missing DATABASE_URL environment variable for Google Cloud SQL.');
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, 'cloud_sql_schema.sql'), 'utf8');
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
  });

  const client = await pool.connect();
  try {
    console.log('[Cloud SQL] Ensuring PostgreSQL schema exists...');
    await client.query(schemaSql);

    await client.query('BEGIN');

    for (const u of snapshot.users) {
      if (!u.id || !u.phone) continue;
      await client.query(
        `INSERT INTO app_users (id, name, phone, pin_hash, role, status, blocked_users, avatar_url, newsfeed, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, COALESCE($10::timestamptz, NOW()), COALESCE($11::timestamptz, NOW()))
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           phone = EXCLUDED.phone,
           pin_hash = EXCLUDED.pin_hash,
           role = EXCLUDED.role,
           status = EXCLUDED.status,
           blocked_users = EXCLUDED.blocked_users,
           avatar_url = EXCLUDED.avatar_url,
           newsfeed = EXCLUDED.newsfeed,
           updated_at = EXCLUDED.updated_at`,
        [
          String(u.id),
          String(u.name || 'Member'),
          String(u.phone),
          String(u.pinHash || ''),
          u.role === 'admin' ? 'admin' : 'member',
          u.status === 'pending' ? 'pending' : 'approved',
          JSON.stringify(Array.isArray(u.blockedUsers) ? u.blockedUsers : []),
          u.avatar || null,
          String(u.newsfeed || 'feed_a'),
          u.createdAt || null,
          u.updatedAt || null,
        ]
      );
    }

    if (snapshot.settings) {
      await client.query(
        `INSERT INTO app_settings (id, data, updated_at)
         VALUES ('main', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [JSON.stringify(snapshot.settings)]
      );
    }

    if (snapshot.newsfeedConfig) {
      await client.query(
        `INSERT INTO app_settings (id, data, updated_at)
         VALUES ('newsfeed_config', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [JSON.stringify(snapshot.newsfeedConfig)]
      );
    }

    for (const a of snapshot.announcements) {
      if (!a.id) continue;
      await client.query(
        `INSERT INTO app_announcements (id, title, message, badge, tone, target, active, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::timestamptz, NOW()), COALESCE($10::timestamptz, NOW()))
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           message = EXCLUDED.message,
           badge = EXCLUDED.badge,
           tone = EXCLUDED.tone,
           target = EXCLUDED.target,
           active = EXCLUDED.active,
           updated_at = EXCLUDED.updated_at`,
        [
          String(a.id),
          String(a.title || ''),
          String(a.message || ''),
          String(a.badge || 'announcement'),
          String(a.tone || 'emerald'),
          String(a.target || 'all'),
          a.active !== false,
          String(a.createdBy || 'Admin'),
          a.createdAt || null,
          a.updatedAt || null,
        ]
      );
    }

    for (const r of snapshot.ledger) {
      if (!r.id) continue;
      await client.query(
        `INSERT INTO app_ledger (id, name, five_h, five_h_type, bulig, point5, half_sack, one_sack, bal, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::timestamptz, NOW()))
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           five_h = EXCLUDED.five_h,
           five_h_type = EXCLUDED.five_h_type,
           bulig = EXCLUDED.bulig,
           point5 = EXCLUDED.point5,
           half_sack = EXCLUDED.half_sack,
           one_sack = EXCLUDED.one_sack,
           bal = EXCLUDED.bal,
           updated_at = EXCLUDED.updated_at`,
        [
          String(r.id),
          String(r.name || ''),
          Number(r.fiveH || 0),
          r.fiveHType === 'red' ? 'red' : 'blue',
          Number(r.bulig || 0),
          Number(r.point5 || 0),
          Number(r.halfSack || 0),
          Number(r.oneSack || 0),
          Number(r.bal || 0),
          r.updatedAt || null,
        ]
      );
    }

    for (const k of snapshot.knowledge) {
      if (!k.id) continue;
      await client.query(
        `INSERT INTO app_knowledge (id, question, answer, created_at)
         VALUES ($1, $2, $3, COALESCE($4::timestamptz, NOW()))
         ON CONFLICT (id) DO UPDATE SET
           question = EXCLUDED.question,
           answer = EXCLUDED.answer`,
        [String(k.id), String(k.question || ''), String(k.answer || ''), k.createdAt || null]
      );
    }

    for (const p of snapshot.posts) {
      if (!p.id) continue;
      await client.query(
        `INSERT INTO app_posts (id, author_id, author_name, author_handle, author_avatar, content, media_url, media_type, category, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::timestamptz, NOW()))
         ON CONFLICT (id) DO UPDATE SET
           content = EXCLUDED.content,
           media_url = EXCLUDED.media_url,
           media_type = EXCLUDED.media_type`,
        [
          String(p.id),
          String(p.authorId || 'unknown'),
          String(p.authorName || 'Member'),
          String(p.authorHandle || '@member'),
          String(p.authorAvatar || ''),
          String(p.content || ''),
          p.mediaUrl || null,
          String(p.mediaType || 'text'),
          String(p.category || 'feed'),
          p.createdAt || null,
        ]
      );
    }

    for (const m of snapshot.messages) {
      if (!m.id) continue;
      await client.query(
        `INSERT INTO app_messages (id, sender_id, sender_name, room_id, text, media_url, media_type, reactions, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, COALESCE($9::timestamptz, NOW()))
         ON CONFLICT (id) DO UPDATE SET
           text = EXCLUDED.text,
           reactions = EXCLUDED.reactions`,
        [
          String(m.id),
          String(m.senderId || 'unknown'),
          String(m.senderName || 'Member'),
          String(m.roomId || 'VIP Group'),
          String(m.text || ''),
          m.mediaUrl || null,
          String(m.mediaType || 'text'),
          JSON.stringify(Array.isArray(m.reactions) ? m.reactions : []),
          m.createdAt || null,
        ]
      );
    }

    await client.query('COMMIT');
    console.log('[Cloud SQL] Migration committed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const fromFirestore = args.includes('--from-firestore');
  const jsonIdx = args.indexOf('--from-json');
  const jsonFile = jsonIdx >= 0 ? args[jsonIdx + 1] : '';

  if (!fromFirestore && !jsonFile) {
    console.log(
      'Usage:\n' +
        '  node migration/migrate-firebase-to-gcp.mjs --from-firestore [--dry-run]\n' +
        '  node migration/migrate-firebase-to-gcp.mjs --from-json ./backup.json [--dry-run]'
    );
    process.exit(1);
  }

  const snapshot = fromFirestore ? await loadFromFirestore() : loadFromJsonFile(jsonFile);
  await migrateToCloudSql(snapshot, dryRun);
}

main().catch((err) => {
  console.error('[Migration Failed]', err instanceof Error ? err.message : err);
  process.exit(1);
});
