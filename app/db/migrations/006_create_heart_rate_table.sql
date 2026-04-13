--liquibase formatted sql

--changeset admin:006-create-heart-rate-table
CREATE TABLE heart_rate (
    id SERIAL PRIMARY KEY,
    athlete_id INTEGER NOT NULL,
    test_date DATE NOT NULL,
    athlete_name VARCHAR(255) NOT NULL,
    pdf_file BYTEA,
    pdf_filename VARCHAR(255),
    measurements JSONB NOT NULL,
    avg_hr FLOAT CHECK (avg_hr >= 0),
    pano_threshold FLOAT CHECK (pano_threshold >= 0),
    anp_threshold FLOAT CHECK (anp_threshold >= 0),
    CONSTRAINT fk_heart_rate_athlete
        FOREIGN KEY (athlete_id)
        REFERENCES athletes(id)
        ON DELETE CASCADE
);

--rollback DROP TABLE heart_rate;
