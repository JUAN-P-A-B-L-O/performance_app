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
    ADD COLUMN IF NOT EXISTS elapsed_seconds INT;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'pomodoros'
          AND column_name = 'elapsed_seconds'
          AND data_type <> 'integer'
    ) THEN
        ALTER TABLE pomodoros
            ALTER COLUMN elapsed_seconds TYPE INT
            USING elapsed_seconds::integer;
    END IF;
END $$;
