-- Migration 005: remember notifications the user deleted.
--
-- Deadline and job-alert notifications are created automatically (there is no background
-- scheduler), and each one is only created once per job. If "delete" removed the row for good,
-- the next automatic check would create the same notification again. Deleting therefore hides
-- the notification (dismissed_at) instead of erasing it.
--
-- Run ONCE, after migration 004.  Safe to re-run.

USE workway;

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS dismissed_at DATETIME NULL AFTER read_at;
