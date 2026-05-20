CREATE TABLE IF NOT EXISTS account_verifications (
    user_id UUID PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ NULL,
    resend_available_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_account_verifications_user'
          AND conrelid = 'account_verifications'::regclass
    ) THEN
        ALTER TABLE account_verifications
            ADD CONSTRAINT fk_account_verifications_user
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_account_verifications_expires_at
    ON account_verifications(expires_at);

INSERT INTO account_verifications (user_id, token_hash, expires_at, consumed_at, resend_available_at)
SELECT
    id,
    md5(random()::text || clock_timestamp()::text || email),
    now() - INTERVAL '1 minute',
    NULL,
    now() - INTERVAL '1 minute'
FROM users
WHERE is_verified = FALSE
  AND NOT EXISTS (
      SELECT 1
      FROM account_verifications av
      WHERE av.user_id = users.id
  );
