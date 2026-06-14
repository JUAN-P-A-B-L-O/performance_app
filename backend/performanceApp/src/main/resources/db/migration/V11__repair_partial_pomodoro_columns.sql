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

ALTER TABLE pomodoros
    ADD COLUMN IF NOT EXISTS status VARCHAR(20);

UPDATE pomodoros
SET elapsed_seconds = GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT))
WHERE finished_at IS NOT NULL
  AND elapsed_seconds IS NULL;

UPDATE pomodoros
SET status = CASE
    WHEN finished_at IS NULL THEN NULL
    WHEN GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT)) >= minutes * 60
        THEN 'COMPLETED'
    ELSE 'PARTIAL'
END
WHERE finished_at IS NOT NULL
  AND status IS NULL;
