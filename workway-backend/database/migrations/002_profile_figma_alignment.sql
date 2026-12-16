-- Migration 002: align profile tables with the Figma "Set Up Your Profile" screen.
-- Safe to run once on an existing WorkWay database (MariaDB 10.4+).
--
-- 1. Language proficiency: Figma uses Beginner / Intermediate / Advanced / Fluent / Native.
--    Old values are mapped: BASIC -> BEGINNER, CONVERSATIONAL -> INTERMEDIATE,
--    PROFESSIONAL -> ADVANCED. FLUENT and NATIVE are unchanged.
-- 2. Addresses: Figma asks for Division -> District -> Area/Thana. The area catalogue
--    may not cover every place, so an address can now store its district directly.

USE workway;

ALTER TABLE user_languages
  MODIFY proficiency ENUM(
    'BASIC','CONVERSATIONAL','PROFESSIONAL',
    'BEGINNER','INTERMEDIATE','ADVANCED','FLUENT','NATIVE'
  ) DEFAULT NULL;

UPDATE user_languages SET proficiency = 'BEGINNER'     WHERE proficiency = 'BASIC';
UPDATE user_languages SET proficiency = 'INTERMEDIATE' WHERE proficiency = 'CONVERSATIONAL';
UPDATE user_languages SET proficiency = 'ADVANCED'     WHERE proficiency = 'PROFESSIONAL';

ALTER TABLE user_languages
  MODIFY proficiency ENUM('BEGINNER','INTERMEDIATE','ADVANCED','FLUENT','NATIVE') DEFAULT NULL;

ALTER TABLE user_addresses
  ADD COLUMN district_id SMALLINT UNSIGNED DEFAULT NULL AFTER address_line,
  ADD KEY idx_user_address_district (district_id),
  ADD CONSTRAINT fk_user_address_district
    FOREIGN KEY (district_id) REFERENCES districts (id) ON DELETE SET NULL;
