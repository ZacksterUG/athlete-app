--liquibase formatted sql

--changeset admin:002-create-test-sessions-table
CREATE TABLE test_sessions (
    id SERIAL PRIMARY KEY,
    athlete_id INTEGER NOT NULL,
    test_date DATE NOT NULL,
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_test_sessions_athlete
        FOREIGN KEY (athlete_id)
        REFERENCES athletes(id)
        ON DELETE CASCADE
);

--rollback DROP TABLE test_sessions;
