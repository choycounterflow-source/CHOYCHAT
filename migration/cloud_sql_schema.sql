-- ============================================================================
-- Choy Chat — Firebase Firestore to Google Cloud SQL (PostgreSQL) Schema
-- Target: Google Cloud SQL (PostgreSQL 15/16)
-- Usage:
--   psql "$DATABASE_URL" -f migration/cloud_sql_schema.sql
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS app_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  pin_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'approved',
  blocked_users JSONB NOT NULL DEFAULT '[]'::jsonb,
  avatar_url TEXT,
  newsfeed TEXT NOT NULL DEFAULT 'feed_a',
  encrypted_real_name TEXT,
  private_kyc_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_receipts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_posts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_handle TEXT NOT NULL,
  author_avatar TEXT NOT NULL,
  content TEXT NOT NULL,
  media_url TEXT,
  media_type TEXT NOT NULL DEFAULT 'text',
  category TEXT NOT NULL DEFAULT 'feed',
  newsfeed TEXT NOT NULL DEFAULT 'both',
  likes JSONB NOT NULL DEFAULT '[]'::jsonb,
  comments JSONB NOT NULL DEFAULT '[]'::jsonb,
  shares INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  viewed_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  story_reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
  music_url TEXT,
  music_title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  room_id TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  media_type TEXT NOT NULL DEFAULT 'text',
  transcript TEXT,
  reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
  seen_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  reply_to JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_ledger (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  five_h DOUBLE PRECISION NOT NULL DEFAULT 0,
  five_h_type TEXT NOT NULL DEFAULT 'blue',
  bulig DOUBLE PRECISION NOT NULL DEFAULT 0,
  point5 DOUBLE PRECISION NOT NULL DEFAULT 0,
  half_sack DOUBLE PRECISION NOT NULL DEFAULT 0,
  one_sack DOUBLE PRECISION NOT NULL DEFAULT 0,
  bal DOUBLE PRECISION NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_knowledge (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_marketplace_items (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url TEXT,
  stock INT NOT NULL DEFAULT 100,
  seller_name TEXT,
  seller_user_id TEXT,
  is_member_listing BOOLEAN NOT NULL DEFAULT FALSE,
  flash_deal_percent NUMERIC(5,2),
  flash_deal_ends_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_marketplace_orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  customer_name TEXT,
  customer_phone TEXT,
  delivery_address TEXT,
  delivery_notes TEXT,
  delivery_distance_km INT NOT NULL DEFAULT 2,
  delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 25,
  seller_user_id TEXT,
  seller_name TEXT,
  escrow_status TEXT,
  escrow_amount NUMERIC(12,2),
  buyer_confirmed_at TIMESTAMPTZ,
  tracking_code TEXT,
  rider_name TEXT,
  rider_phone TEXT,
  rider_note TEXT,
  eta_minutes INT,
  status_updated_at TIMESTAMPTZ,
  items JSONB NOT NULL,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_subs_user_name
  ON app_push_subscriptions (LOWER(user_name));

CREATE TABLE IF NOT EXISTS app_user_locations (
  user_id TEXT PRIMARY KEY,
  user_name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  source TEXT,
  ip_location_label TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_emoji_links (
  id TEXT PRIMARY KEY,
  emoji_code TEXT NOT NULL,
  target_url TEXT NOT NULL,
  title TEXT NOT NULL,
  icon_url TEXT NOT NULL,
  pinned_to_app_icon BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_studio_notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'App Features',
  entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  organized_prompt TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_env_vault (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'Auth & App URL',
  key_name TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  secret BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT 'announcement',
  tone TEXT NOT NULL DEFAULT 'emerald',
  target TEXT NOT NULL DEFAULT 'all',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_chat_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  member_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by_id TEXT NOT NULL,
  created_by_name TEXT NOT NULL,
  admin_id TEXT,
  admin_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_user_dashboards (
  user_id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_payment_terminal_transactions (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_phone TEXT,
  purpose TEXT NOT NULL DEFAULT 'wallet_topup',
  channel TEXT NOT NULL DEFAULT 'gcash',
  amount_php NUMERIC NOT NULL DEFAULT 0,
  fee_php NUMERIC NOT NULL DEFAULT 0,
  total_php NUMERIC NOT NULL DEFAULT 0,
  choy_coins_preview NUMERIC NOT NULL DEFAULT 0,
  payer_reference TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL DEFAULT '',
  customer_contact TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  receipt_image_url TEXT,
  checkout_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  credited_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
