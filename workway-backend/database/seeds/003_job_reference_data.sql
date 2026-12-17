-- Seed 003: job categories and industries (reference data used by the Find Jobs filters).
--
-- `job_categories` is a tree. Two root rows separate the two filters on Figma screen 08:
--   * "Job category" (slug job-category): the kind of work, e.g. IT & Software, Design.
--   * "Industry"     (slug industry):     the employer's sector, e.g. Software services, Banking.
-- A job is linked to one child of each root through `job_category_map`.
-- Safe to run more than once. Required for the category / industry filters; no demo data here.

USE workway;
SET NAMES utf8mb4;

INSERT IGNORE INTO job_categories (parent_id, name, slug, description) VALUES
  (NULL, 'Job category', 'job-category', 'Root of the job category list'),
  (NULL, 'Industry', 'industry', 'Root of the industry list');

SET @cat_root := (SELECT id FROM job_categories WHERE slug = 'job-category');
SET @ind_root := (SELECT id FROM job_categories WHERE slug = 'industry');

INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@cat_root, 'IT & Software', 'cat-it-software'),
  (@cat_root, 'Design', 'cat-design'),
  (@cat_root, 'Accounting', 'cat-accounting'),
  (@cat_root, 'Sales', 'cat-sales'),
  (@cat_root, 'Customer service', 'cat-customer-service'),
  (@cat_root, 'Admin', 'cat-admin'),
  (@cat_root, 'Data & Analytics', 'cat-data-analytics'),
  (@cat_root, 'Content & Writing', 'cat-content-writing'),
  (@cat_root, 'Engineering', 'cat-engineering'),
  (@cat_root, 'Education & Training', 'cat-education-training');

INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@ind_root, 'Software services', 'ind-software-services'),
  (@ind_root, 'Banking & finance', 'ind-banking-finance'),
  (@ind_root, 'Education', 'ind-education'),
  (@ind_root, 'Healthcare', 'ind-healthcare'),
  (@ind_root, 'Retail & e-commerce', 'ind-retail-ecommerce'),
  (@ind_root, 'Government', 'ind-government'),
  (@ind_root, 'Manufacturing', 'ind-manufacturing'),
  (@ind_root, 'Media & marketing', 'ind-media-marketing'),
  (@ind_root, 'NGO & development', 'ind-ngo-development');
