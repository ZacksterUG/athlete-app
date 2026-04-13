--liquibase formatted sql

--changeset admin:004-create-differentiation-table
CREATE TABLE differentiation (
    id SERIAL PRIMARY KEY,
    test_session_id INTEGER NOT NULL UNIQUE,
    left_target_values JSONB NOT NULL,
    left_actual_values JSONB NOT NULL,
    left_error FLOAT CHECK (left_error >= 0),
    right_target_values JSONB NOT NULL,
    right_actual_values JSONB NOT NULL,
    right_error FLOAT CHECK (right_error >= 0),
    left_status VARCHAR(20) CHECK (left_status IN ('good', 'warning', 'danger')),
    right_status VARCHAR(20) CHECK (right_status IN ('good', 'warning', 'danger')),
    CONSTRAINT fk_differentiation_session
        FOREIGN KEY (test_session_id)
        REFERENCES test_sessions(id)
        ON DELETE CASCADE
);

--rollback DROP TABLE differentiation;
