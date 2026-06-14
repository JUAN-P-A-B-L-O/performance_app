ALTER TABLE pomodoro_groups
    ADD COLUMN user_id UUID NULL;

ALTER TABLE pomodoros
    ADD COLUMN user_id UUID NULL;

ALTER TABLE pomodoro_groups
    ADD CONSTRAINT fk_pomodoro_groups_user
        FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE pomodoros
    ADD CONSTRAINT fk_pomodoros_user
        FOREIGN KEY (user_id) REFERENCES users(id);

CREATE INDEX idx_pomodoro_groups_user_id
    ON pomodoro_groups(user_id);

CREATE INDEX idx_pomodoros_user_created_at
    ON pomodoros(user_id, _created_at);
