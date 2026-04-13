--liquibase formatted sql

--changeset admin:005-create-speed-strength-table
CREATE TABLE speed_strength (
    id SERIAL PRIMARY KEY,
    test_session_id INTEGER NOT NULL UNIQUE,
    jump_with_run JSONB NOT NULL,
    jump_without_run JSONB NOT NULL,
    jump_static JSONB NOT NULL,
    diff_target_values JSONB NOT NULL,
    diff_actual_values JSONB NOT NULL,
    diff_error FLOAT CHECK (diff_error >= 0),
    run_status VARCHAR(20) CHECK (run_status IN ('good', 'warning', 'danger')),
    norun_status VARCHAR(20) CHECK (norun_status IN ('good', 'warning', 'danger')),
    static_status VARCHAR(20) CHECK (static_status IN ('good', 'warning', 'danger')),
    diff_movement_status VARCHAR(20) CHECK (diff_movement_status IN ('good', 'warning', 'danger')),
    CONSTRAINT fk_speed_strength_session
        FOREIGN KEY (test_session_id)
        REFERENCES test_sessions(id)
        ON DELETE CASCADE
);

--rollback DROP TABLE speed_strength;
