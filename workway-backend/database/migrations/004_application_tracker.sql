-- Migration 004: application tracker for jobs that are not in WorkWay.
--
-- Figma screens 11 and 12 ("Add application" / "Update application") let a job seeker track a job
-- they applied for on a company site, a job portal or a newspaper, by typing the job title and
-- company. Those jobs do not exist in the `jobs` table, so an application must be able to exist
-- without a job_id.
--
-- Run ONCE, after migration 003.  Safe to re-run (IF NOT EXISTS / MODIFY are repeatable).

USE workway;

-- An application may now point to a WorkWay job (job_id set) or be typed in by the user (job_id NULL).
ALTER TABLE applications
  MODIFY job_id BIGINT UNSIGNED NULL;

ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS job_title VARCHAR(255) NULL AFTER job_id,
  ADD COLUMN IF NOT EXISTS company_name VARCHAR(190) NULL AFTER job_title,
  ADD COLUMN IF NOT EXISTS applied_via VARCHAR(60) NULL AFTER application_type;

-- For applications linked to a job, the title and company are copied from the job so the tracker
-- keeps showing them even if the job is archived later. (No rows exist yet on a fresh database.)
UPDATE applications a
INNER JOIN jobs j ON j.id = a.job_id
SET a.job_title = COALESCE(a.job_title, j.job_title),
    a.company_name = COALESCE(a.company_name, j.company_name)
WHERE a.job_title IS NULL OR a.company_name IS NULL;
