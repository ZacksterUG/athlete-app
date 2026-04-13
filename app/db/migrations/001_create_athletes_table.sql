--liquibase formatted sql

--changeset admin:001-create-athletes-table
CREATE TABLE athletes (
    id SERIAL PRIMARY KEY,
    fio VARCHAR(255) NOT NULL,
    birth_date DATE NOT NULL,
    gender VARCHAR(1) CHECK (gender IN ('M', 'F')),
    group_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

--rollback DROP TABLE athletes;
