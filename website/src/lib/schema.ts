/**
 * Every table, created on first use. The statements run as one implicit
 * transaction; the advisory lock stops two cold servers creating them at once.
 */
export const SCHEMA = `
SELECT pg_advisory_xact_lock(20261222);

CREATE TABLE IF NOT EXISTS posts (
  id           text PRIMARY KEY,
  kind         text NOT NULL CHECK (kind IN ('lost', 'found')),
  name         text,
  looks        text NOT NULL,
  size         text CHECK (size IN ('small', 'medium', 'large')),
  wearing      text,
  details      text,
  approach     text CHECK (approach IN ('friendly', 'shy')),
  secret       text,
  place        text NOT NULL,
  lat          double precision,
  lng          double precision,
  seen_at      timestamptz NOT NULL,
  utc_offset   integer NOT NULL DEFAULT 0,
  photo_url    text,
  email        text NOT NULL,
  sample       boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  home_at      timestamptz,
  hidden_at    timestamptz,
  reviewed_at  timestamptz,
  expires_at   timestamptz NOT NULL,
  reminded_at  timestamptz
);
CREATE INDEX IF NOT EXISTS posts_board ON posts (kind, created_at DESC);
CREATE INDEX IF NOT EXISTS posts_email ON posts (email);

CREATE TABLE IF NOT EXISTS threads (
  id              text PRIMARY KEY,
  post_id         text NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  visitor_name    text NOT NULL,
  visitor_email   text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  owner_seen_at   timestamptz,
  closed_at       timestamptz
);
CREATE INDEX IF NOT EXISTS threads_post ON threads (post_id);

CREATE TABLE IF NOT EXISTS messages (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  thread_id  text NOT NULL REFERENCES threads (id) ON DELETE CASCADE,
  from_owner boolean NOT NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_thread ON messages (thread_id, id);

CREATE TABLE IF NOT EXISTS sightings (
  id         text PRIMARY KEY,
  post_id    text NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  place      text NOT NULL,
  lat        double precision,
  lng        double precision,
  seen_at    timestamptz NOT NULL,
  note       text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sightings_post ON sightings (post_id, seen_at);

CREATE TABLE IF NOT EXISTS reports (
  post_id    text NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  reporter   text NOT NULL,
  reason     text NOT NULL,
  note       text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, reporter)
);

CREATE TABLE IF NOT EXISTS contacts (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  email      text NOT NULL,
  body       text NOT NULL,
  delivered  boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS limits (
  key      text PRIMARY KEY,
  hits     integer NOT NULL,
  reset_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS place_cache (
  query      text PRIMARY KEY,
  answer     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
`;
