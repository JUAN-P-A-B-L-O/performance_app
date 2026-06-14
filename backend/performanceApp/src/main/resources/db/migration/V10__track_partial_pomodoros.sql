ALTER TABLE pomodoros
    ADD COLUMN elapsed_seconds INT,
    ADD COLUMN status VARCHAR(20);

UPDATE pomodoros
SET elapsed_seconds = GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT)),
    status = CASE
        WHEN finished_at IS NULL THEN NULL
        WHEN GREATEST(0, CAST(EXTRACT(EPOCH FROM (finished_at - _created_at)) AS INT)) >= minutes * 60
            THEN 'COMPLETED'
        ELSE 'PARTIAL'
    END
WHERE finished_at IS NOT NULL;
