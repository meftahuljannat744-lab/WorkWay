-- Seed 004 (OPTIONAL, for local testing and demos only - do not run in production).
-- Adds fictional demo jobs (company names are made up and end with "(demo)") so Find Jobs, Saved Jobs,
-- Job Details and the dashboard have something to show. Run after seeds 001, 002 and 003.
-- Safe to run more than once. Real jobs come from the admin Jobs screens.

USE workway;
SET NAMES utf8mb4;

-- Complete the demo job from seed 002 (Junior Frontend Developer) with location, salary and categories.
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-junior-frontend-developer-technova');
UPDATE jobs SET responsibilities = COALESCE(responsibilities, '- Build reusable UI components with React
- Turn Figma designs into responsive web pages
- Fix bugs and improve page performance
- Take part in code reviews and daily stand-ups'),
  application_url = COALESCE(application_url, 'https://example.com/demo-jobs/demo-junior-frontend-developer-technova')
WHERE id = @job;
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE @job IS NOT NULL AND NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) SELECT @job, 30000, 40000, 'BDT', 'MONTHLY', 'BDT 30,000–40,000' FROM DUAL WHERE @job IS NOT NULL;
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time' AND @job IS NOT NULL;
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher (0–1 year)', 1 FROM DUAL WHERE @job IS NOT NULL AND NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'BSc in CSE or related', NULL, 1 FROM DUAL WHERE @job IS NOT NULL AND NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-it-software' AND @job IS NOT NULL;
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-software-services' AND @job IS NOT NULL;

-- UI/UX Design Intern - PixelCraft Studio (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'PixelCraft Studio (demo)', 'UI/UX Design Intern', 'demo-ui-ux-design-intern-pixelcraft', 'Join a small design team to create wireframes and prototypes for client apps. Demo job for local testing.', '- Sketch wireframes and clickable prototypes in Figma
- Help run short user interviews
- Prepare design files for developers', '- Portfolio or class projects in UI design
- Working knowledge of Figma
- Curiosity about how people use apps', 'https://example.com/demo-jobs/demo-ui-ux-design-intern-pixelcraft', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_ADD(NOW(), INTERVAL 27 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-ui-ux-design-intern-pixelcraft');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-ui-ux-design-intern-pixelcraft');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Remote', 'REMOTE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 12000, 12000, 'BDT', 'MONTHLY', 'BDT 12,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Internship';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'Any discipline', 'Design or related', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-design';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-media-marketing';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'figma';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'wireframing';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'user research';

-- Part-time Web Developer - BrightPath Solutions (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'BrightPath Solutions (demo)', 'Part-time Web Developer', 'demo-part-time-web-developer-brightpath', 'Maintain and extend small business websites for 20 hours a week. Demo job for local testing.', '- Update pages and fix layout bugs
- Add small features with JavaScript
- Test changes on phones and laptops', '- Good knowledge of HTML, CSS and JavaScript
- Able to work 20 hours a week
- Basic Git use', 'https://example.com/demo-jobs/demo-part-time-web-developer-brightpath', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_ADD(NOW(), INTERVAL 34 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-part-time-web-developer-brightpath');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-part-time-web-developer-brightpath');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Chattogram', 'HYBRID' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 18000, 18000, 'BDT', 'MONTHLY', 'BDT 18,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Part-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher or 1 year', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'BSc in CSE or related', NULL, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-it-software';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-software-services';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'html & css';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'javascript';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'node.js';

-- Data Analyst Trainee - InsightBD (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'InsightBD (demo)', 'Data Analyst Trainee', 'demo-data-analyst-trainee-insightbd', 'Clean data, build weekly reports and dashboards for the finance team. Demo job for local testing.', '- Clean and combine spreadsheets and database exports
- Write SQL queries for weekly reports
- Build simple charts for managers', '- Good Excel skills
- SQL basics
- Attention to detail', 'https://example.com/demo-jobs/demo-data-analyst-trainee-insightbd', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 18 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-data-analyst-trainee-insightbd');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-data-analyst-trainee-insightbd');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 25000, 25000, 'BDT', 'MONTHLY', 'BDT 25,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'BSc in any discipline', 'Statistics, CSE or Business', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-data-analytics';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-banking-finance';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'ms excel';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'sql';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'python';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'data visualization';

-- React Developer Intern - CloudNest (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'CloudNest (demo)', 'React Developer Intern', 'demo-react-developer-intern-cloudnest', 'Build React components for a cloud dashboard with a mentor. Demo job for local testing.', '- Build reusable React components
- Connect pages to REST APIs
- Write simple tests', '- React and JavaScript projects
- Comfortable with Git
- Able to work remotely with daily stand-ups', 'https://example.com/demo-jobs/demo-react-developer-intern-cloudnest', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 40 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-react-developer-intern-cloudnest');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-react-developer-intern-cloudnest');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Remote', 'REMOTE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 10000, 15000, 'BDT', 'MONTHLY', 'BDT 10,000–15,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Internship';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'Final-year or recent graduate', 'CSE or related', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-it-software';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-software-services';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'react';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'javascript';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'git';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'typescript';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'OPTIONAL' FROM skills WHERE normalized_name = 'testing';

-- Backend Developer (Node.js) - OrbitSoft (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'OrbitSoft (demo)', 'Backend Developer (Node.js)', 'demo-backend-developer-nodejs-orbitsoft', 'Design and build REST APIs for a logistics platform. Demo job for local testing.', '- Build and document REST APIs with Express
- Design SQL tables and write queries
- Review code and write tests', '- 1–3 years with Node.js and SQL
- Experience designing REST APIs
- Comfortable with code reviews', 'https://example.com/demo-jobs/demo-backend-developer-nodejs-orbitsoft', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_ADD(NOW(), INTERVAL 28 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-backend-developer-nodejs-orbitsoft');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-backend-developer-nodejs-orbitsoft');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'HYBRID' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 45000, 60000, 'BDT', 'MONTHLY', 'BDT 45,000–60,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 1, 3, '1–3 years', 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'BSc in CSE or related', NULL, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-it-software';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-software-services';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'node.js';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'express.js';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'rest apis';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'sql';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'testing';

-- Senior Software Engineer - Nexora Systems (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Nexora Systems (demo)', 'Senior Software Engineer', 'demo-senior-software-engineer-nexora', 'Lead the design of a payments back end. Salary is discussed at interview. Demo job for local testing.', '- Lead design of services in Java
- Mentor junior engineers
- Review architecture with the team', '- 4+ years building production systems
- Strong OOP and algorithms
- Experience mentoring others', 'https://example.com/demo-jobs/demo-senior-software-engineer-nexora', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_ADD(NOW(), INTERVAL 21 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-senior-software-engineer-nexora');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-senior-software-engineer-nexora');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, currency, salary_period, salary_text) VALUES (@job, 'BDT', 'NEGOTIABLE', 'Negotiable');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 4, 8, '4+ years', 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'BSc or MSc in CSE', NULL, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-it-software';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-software-services';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'java';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'object-oriented programming';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'data structures & algorithms';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'sql';

-- Content Writer (Part-time) - WordHive (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'WordHive (demo)', 'Content Writer (Part-time)', 'demo-content-writer-wordhive', 'Write short articles and social posts for local brands. Demo job with no listed skills, for local testing.', '- Write blog posts and captions
- Edit drafts from teammates
- Follow a content calendar', '- Good written English and Bangla
- Samples of your writing
- Reliable with deadlines', 'https://example.com/demo-jobs/demo-content-writer-wordhive', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_ADD(NOW(), INTERVAL 13 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-content-writer-wordhive');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-content-writer-wordhive');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'REMOTE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 15000, 15000, 'BDT', 'MONTHLY', 'BDT 15,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Part-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'Any discipline', NULL, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-content-writing';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-media-marketing';

-- Web Content Assistant - Daily Demo Newspaper (demo)
INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Daily Demo Newspaper (demo)', 'Web Content Assistant', 'demo-web-content-assistant-expired', 'This demo job is already past its deadline so you can see how expired jobs look. Demo job for local testing.', '- Upload articles to the website', '- Basic computer skills', 'https://example.com/demo-jobs/demo-web-content-assistant-expired', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 40 DAY), DATE_ADD(NOW(), INTERVAL -3 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-web-content-assistant-expired');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-web-content-assistant-expired');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Khulna', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, currency, salary_period, salary_text) VALUES (@job, 'BDT', 'NEGOTIABLE', 'Negotiable');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Part-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, maximum_years, experience_text, is_fresher_eligible) SELECT @job, 0, 1, 'Fresher', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification, field_of_study, is_mandatory) SELECT @job, 'Any discipline', NULL, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-content-writing';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug = 'ind-media-marketing';
