ALTER TABLE oauth_states ADD COLUMN native_redirect_uri TEXT;
ALTER TABLE oauth_states ADD COLUMN native_code_challenge TEXT;

CREATE TABLE native_auth_codes (
  code_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  code_challenge TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX native_auth_codes_expiry_idx ON native_auth_codes(expires_at);
