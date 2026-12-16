-- Migration 003: career-level learning content for the Learning Roadmap.
-- Safe to run once on an existing WorkWay database (MariaDB 10.4+).
--
-- Figma (Admin > Learning Content, Learning Roadmap, Unit Quiz) defines units per
-- CAREER: each unit teaches one required skill and has resources and one quiz.
-- The existing roadmap_units table only allowed units owned by one user's roadmap,
-- so it is extended instead of adding a parallel table:
--   * career_id  - the career this unit belongs to (admin-managed content)
--   * skill_id   - the required skill this unit teaches (used to skip known skills)
--   * publish_status - DRAFT units are hidden from users
-- roadmap_id becomes optional; existing rows keep working.
-- Learners' progress stays in user_unit_progress, quiz_attempts and the new
-- user_resource_progress table (the resource check marks in Figma).

USE workway;

ALTER TABLE roadmap_units
  MODIFY roadmap_id BIGINT UNSIGNED DEFAULT NULL,
  ADD COLUMN career_id BIGINT UNSIGNED DEFAULT NULL AFTER roadmap_id,
  ADD COLUMN skill_id BIGINT UNSIGNED DEFAULT NULL AFTER career_id,
  ADD COLUMN publish_status ENUM('DRAFT','PUBLISHED') NOT NULL DEFAULT 'DRAFT' AFTER unlock_rule,
  ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ADD UNIQUE KEY uq_career_unit_number (career_id, unit_number),
  ADD KEY idx_roadmap_unit_skill (skill_id),
  ADD CONSTRAINT fk_roadmap_unit_career
    FOREIGN KEY (career_id) REFERENCES careers (id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_roadmap_unit_skill
    FOREIGN KEY (skill_id) REFERENCES skills (id) ON DELETE SET NULL;

ALTER TABLE learning_resources
  ADD COLUMN resource_order INT UNSIGNED NOT NULL DEFAULT 0 AFTER unit_id;

-- One quiz per unit (Figma: "Each unit has resources and one quiz").
ALTER TABLE quizzes
  ADD UNIQUE KEY uq_quiz_unit (unit_id);

CREATE TABLE IF NOT EXISTS user_resource_progress (
  user_id BIGINT UNSIGNED NOT NULL,
  resource_id BIGINT UNSIGNED NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, resource_id),
  KEY idx_resource_progress_resource (resource_id),
  CONSTRAINT fk_resource_progress_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_resource_progress_resource
    FOREIGN KEY (resource_id) REFERENCES learning_resources (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
