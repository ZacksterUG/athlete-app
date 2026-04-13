--liquibase formatted sql

--changeset admin:007-add-coordination-elasticity-indices
ALTER TABLE speed_strength ADD COLUMN coordination_index FLOAT;
ALTER TABLE speed_strength ADD COLUMN elasticity_index FLOAT;

--rollback ALTER TABLE speed_strength DROP COLUMN coordination_index; ALTER TABLE speed_strength DROP COLUMN elasticity_index;
