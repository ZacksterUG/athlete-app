--liquibase formatted sql

--changeset admin:003-create-dynamometry-table
CREATE TABLE dynamometry (
    id SERIAL PRIMARY KEY,
    test_session_id INTEGER NOT NULL UNIQUE,
    measurements JSONB NOT NULL,
    max_value FLOAT CHECK (max_value >= 0),
    avg_value FLOAT CHECK (avg_value >= 0),
    min_value FLOAT CHECK (min_value >= 0),
    left_status VARCHAR(20) CHECK (left_status IN ('good', 'warning', 'danger')),
    right_status VARCHAR(20) CHECK (right_status IN ('good', 'warning', 'danger')),
    overall_status VARCHAR(20) CHECK (overall_status IN ('good', 'warning', 'danger')),
    CONSTRAINT fk_dynamometry_session
        FOREIGN KEY (test_session_id)
        REFERENCES test_sessions(id)
        ON DELETE CASCADE
);

--rollback DROP TABLE dynamometry;
