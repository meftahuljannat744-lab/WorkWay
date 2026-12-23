-- Migration 006: WorkWay for every profession.
-- Adds only; no existing column or row is changed or removed.
--   * careers.category_id          - which job category a career belongs to (admin-managed)
--   * user_interest_categories     - the fields a job seeker is interested in

USE workway;

ALTER TABLE careers
  ADD COLUMN IF NOT EXISTS category_id INT UNSIGNED DEFAULT NULL AFTER description;

ALTER TABLE careers
  ADD KEY IF NOT EXISTS idx_careers_category (category_id);

CREATE TABLE IF NOT EXISTS user_interest_categories (
  user_id BIGINT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, category_id),
  KEY idx_user_interest_category (category_id),
  CONSTRAINT fk_user_interest_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_user_interest_category FOREIGN KEY (category_id) REFERENCES job_categories (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
