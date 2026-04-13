--liquibase formatted sql

--changeset admin:007-remove-coordination-elasticity-columns
--comment: Индексы координации и упругости — вычисляемые поля, не хранить в БД
ALTER TABLE speed_strength DROP COLUMN IF EXISTS coordination_index;
ALTER TABLE speed_strength DROP COLUMN IF EXISTS elasticity_index;

--rollback ALTER TABLE speed_strength ADD COLUMN coordination_index FLOAT; ALTER TABLE speed_strength ADD COLUMN elasticity_index FLOAT;
