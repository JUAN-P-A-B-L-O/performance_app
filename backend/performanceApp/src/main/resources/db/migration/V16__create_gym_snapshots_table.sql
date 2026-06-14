create table if not exists gym_snapshots (
    user_id uuid primary key references users(id) on delete cascade,
    snapshot_data jsonb not null,
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now()
);

create or replace function gym_snapshots_set_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_gym_snapshots_set_updated_at on gym_snapshots;

create trigger trg_gym_snapshots_set_updated_at
before update on gym_snapshots
for each row
execute function gym_snapshots_set_updated_at();
