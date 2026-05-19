CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255),
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

ALTER TABLE users
    ALTER COLUMN name TYPE VARCHAR(255),
    ALTER COLUMN email TYPE VARCHAR(255),
    ALTER COLUMN password_hash TYPE VARCHAR(255),
    ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at::timestamptz,
    ALTER COLUMN updated_at TYPE TIMESTAMPTZ USING updated_at::timestamptz;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'uk_users_email'
          AND conrelid = 'users'::regclass
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT uk_users_email UNIQUE (email);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

CREATE TABLE IF NOT EXISTS pomodoro_groups (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(255) NOT NULL,
    user_id UUID NULL
);

ALTER TABLE pomodoro_groups
    ADD COLUMN IF NOT EXISTS name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS description VARCHAR(255),
    ADD COLUMN IF NOT EXISTS user_id UUID;

ALTER TABLE pomodoro_groups
    ALTER COLUMN name TYPE VARCHAR(255),
    ALTER COLUMN description TYPE VARCHAR(255);

CREATE TABLE IF NOT EXISTS pomodoros (
    id UUID PRIMARY KEY,
    minutes INT NOT NULL,
    type VARCHAR(20) NOT NULL,
    group_id UUID,
    _created_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    user_id UUID,
    elapsed_seconds INT,
    status VARCHAR(20)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'pomodoros'
          AND column_name = '_created_at'
    ) AND EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'pomodoros'
          AND column_name = '_createdat'
    ) THEN
        ALTER TABLE pomodoros
            RENAME COLUMN _createdat TO _created_at;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'pomodoros'
          AND column_name = 'elapsed_seconds'
    ) AND EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'pomodoros'
          AND column_name = 'elapsedseconds'
    ) THEN
        ALTER TABLE pomodoros
            RENAME COLUMN elapsedseconds TO elapsed_seconds;
    END IF;
END $$;

ALTER TABLE pomodoros
    ADD COLUMN IF NOT EXISTS minutes INT,
    ADD COLUMN IF NOT EXISTS type VARCHAR(20),
    ADD COLUMN IF NOT EXISTS group_id UUID,
    ADD COLUMN IF NOT EXISTS _created_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS elapsed_seconds INT,
    ADD COLUMN IF NOT EXISTS status VARCHAR(20);

ALTER TABLE pomodoros
    ALTER COLUMN minutes TYPE INT USING minutes::integer,
    ALTER COLUMN type TYPE VARCHAR(20),
    ALTER COLUMN _created_at TYPE TIMESTAMPTZ USING _created_at::timestamptz,
    ALTER COLUMN finished_at TYPE TIMESTAMPTZ USING finished_at::timestamptz,
    ALTER COLUMN elapsed_seconds TYPE INT USING elapsed_seconds::integer,
    ALTER COLUMN status TYPE VARCHAR(20);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_pomodoros_pomodoro_groups'
          AND conrelid = 'pomodoros'::regclass
    ) THEN
        ALTER TABLE pomodoros
            ADD CONSTRAINT fk_pomodoros_pomodoro_groups
                FOREIGN KEY (group_id) REFERENCES pomodoro_groups(id);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_pomodoro_groups_user'
          AND conrelid = 'pomodoro_groups'::regclass
    ) THEN
        ALTER TABLE pomodoro_groups
            ADD CONSTRAINT fk_pomodoro_groups_user
                FOREIGN KEY (user_id) REFERENCES users(id);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_pomodoros_user'
          AND conrelid = 'pomodoros'::regclass
    ) THEN
        ALTER TABLE pomodoros
            ADD CONSTRAINT fk_pomodoros_user
                FOREIGN KEY (user_id) REFERENCES users(id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_pomodoro_groups_user_id
    ON pomodoro_groups(user_id);

CREATE INDEX IF NOT EXISTS idx_pomodoros_user_created_at
    ON pomodoros(user_id, _created_at);

UPDATE pomodoros
SET elapsed_seconds = GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT))
WHERE finished_at IS NOT NULL
  AND _created_at IS NOT NULL
  AND elapsed_seconds IS NULL;

UPDATE pomodoros
SET status = CASE
    WHEN finished_at IS NULL THEN NULL
    WHEN GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT)) >= minutes * 60
        THEN 'COMPLETED'
    ELSE 'PARTIAL'
END
WHERE finished_at IS NOT NULL
  AND _created_at IS NOT NULL
  AND status IS NULL;
