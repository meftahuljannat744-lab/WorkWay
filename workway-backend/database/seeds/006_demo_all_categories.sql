-- Seed 006 (OPTIONAL demo data): careers, learning units and fictional jobs across many professions.
-- Company names end with "(demo)". Skipped when SEED_DEMO_DATA=false or NODE_ENV=production.
-- Safe to run more than once.

USE workway;
SET NAMES utf8mb4;

INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Staff Nurse', 'staff-nurse', 'Cares for patients in hospitals and clinics.', (SELECT id FROM job_categories WHERE slug = 'cat-healthcare-medical'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'staff-nurse');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'patient care';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'infection control';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'clinical documentation';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'first aid';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'patient care');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Patient Care basics', 'A first look at patient care for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Patient Care basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Nursing', 'https://en.wikipedia.org/wiki/Nursing' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'School Teacher', 'school-teacher', 'Plans lessons and teaches school students.', (SELECT id FROM job_categories WHERE slug = 'cat-education-training'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'school-teacher');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'lesson planning';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'classroom management';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'student assessment';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'curriculum development';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'lesson planning');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Lesson Planning basics', 'A first look at lesson planning for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Lesson Planning basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Lesson plan', 'https://en.wikipedia.org/wiki/Lesson_plan' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Accountant', 'accountant', 'Keeps financial records and prepares reports.', (SELECT id FROM job_categories WHERE slug = 'cat-accounting'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'accountant');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'bookkeeping';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'financial reporting';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'ms excel';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'taxation';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'tally';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'bookkeeping');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Bookkeeping basics', 'A first look at bookkeeping for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Bookkeeping basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Bookkeeping', 'https://en.wikipedia.org/wiki/Bookkeeping' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Banking Officer', 'banking-officer', 'Serves bank customers and assesses credit.', (SELECT id FROM job_categories WHERE slug = 'cat-finance-banking'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'banking-officer');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'banking operations';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'credit assessment';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'communication';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'risk management';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'banking operations');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Banking Operations basics', 'A first look at banking operations for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Banking Operations basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Bank', 'https://en.wikipedia.org/wiki/Bank' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Marketing Executive', 'marketing-executive', 'Plans and runs marketing campaigns.', (SELECT id FROM job_categories WHERE slug = 'cat-marketing'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'marketing-executive');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'digital marketing';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'social media marketing';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'market research';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'seo';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'content strategy';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'digital marketing');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Digital Marketing basics', 'A first look at digital marketing for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Digital Marketing basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Digital marketing', 'https://en.wikipedia.org/wiki/Digital_marketing' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'HR Officer', 'hr-officer', 'Hires and supports employees.', (SELECT id FROM job_categories WHERE slug = 'cat-human-resources'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'hr-officer');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'recruitment';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'employee relations';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'communication';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'payroll';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'labour law';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'recruitment');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Recruitment basics', 'A first look at recruitment for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Recruitment basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Recruitment', 'https://en.wikipedia.org/wiki/Recruitment' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Legal Associate', 'legal-associate', 'Researches the law and drafts legal documents.', (SELECT id FROM job_categories WHERE slug = 'cat-law-legal'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'legal-associate');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'legal research';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'legal drafting';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'contract review';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'compliance';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'legal research');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Legal Research basics', 'A first look at legal research for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Legal Research basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Legal research', 'https://en.wikipedia.org/wiki/Legal_research' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Agriculture Officer', 'agriculture-officer', 'Advises farmers and manages crop programmes.', (SELECT id FROM job_categories WHERE slug = 'cat-agriculture-environment'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'agriculture-officer');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'crop management';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'soil science';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'agricultural extension';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'gis mapping';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'crop management');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Crop Management basics', 'A first look at crop management for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Crop Management basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Agronomy', 'https://en.wikipedia.org/wiki/Agronomy' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Hotel Front Office Executive', 'hotel-front-office-executive', 'Welcomes guests and manages reservations.', (SELECT id FROM job_categories WHERE slug = 'cat-hospitality-tourism'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'hotel-front-office-executive');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'guest relations';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'reservation systems';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'spoken english';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'food safety';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'guest relations');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Guest Relations basics', 'A first look at guest relations for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Guest Relations basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Hospitality', 'https://en.wikipedia.org/wiki/Hospitality' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'NGO Programme Officer', 'ngo-programme-officer', 'Coordinates development programmes.', (SELECT id FROM job_categories WHERE slug = 'cat-ngo-development'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'ngo-programme-officer');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'community mobilisation';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'monitoring and evaluation';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'report writing';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'proposal writing';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'community mobilisation');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Community Mobilisation basics', 'A first look at community mobilisation for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Community Mobilisation basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Community organizing', 'https://en.wikipedia.org/wiki/Community_organizing' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Civil Engineer', 'civil-engineer', 'Designs and supervises construction work.', (SELECT id FROM job_categories WHERE slug = 'cat-engineering'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'civil-engineer');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'autocad';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'structural design';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'site supervision';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'cost estimation';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'autocad');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'AutoCAD basics', 'A first look at autocad for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'AutoCAD basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: AutoCAD', 'https://en.wikipedia.org/wiki/AutoCAD' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);
INSERT IGNORE INTO careers (title, slug, description, category_id, is_active) SELECT 'Research Assistant', 'research-assistant', 'Supports academic and social research.', (SELECT id FROM job_categories WHERE slug = 'cat-research-science'), 1;
SET @career := (SELECT id FROM careers WHERE slug = 'research-assistant');
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'research methodology';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'data collection';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'REQUIRED' FROM skills WHERE normalized_name = 'academic writing';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance) SELECT @career, id, 'BEGINNER', 'PREFERRED' FROM skills WHERE normalized_name = 'spss';
SET @skill := (SELECT id FROM skills WHERE normalized_name = 'research methodology');
INSERT INTO roadmap_units (career_id, skill_id, unit_number, title, description, publish_status) SELECT @career, @skill, 1, 'Research Methodology basics', 'A first look at research methodology for this career.', 'PUBLISHED' FROM DUAL WHERE @skill IS NOT NULL AND NOT EXISTS (SELECT 1 FROM roadmap_units WHERE career_id = @career);
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND title = 'Research Methodology basics' LIMIT 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url) SELECT @unit, 1, 'ARTICLE', 'Introduction: Methodology', 'https://en.wikipedia.org/wiki/Methodology' FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit);

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'GreenCare Hospital (demo)', 'Staff Nurse', 'demo-staff-nurse-greencare-hospital', 'GreenCare Hospital (demo) is looking for a Staff Nurse. This is fictional data for local testing.', '- Apply patient care in daily work
- Apply infection control in daily work
- Apply clinical documentation in daily work', '- Patient Care
- Infection Control
- Clinical Documentation', 'https://example.com/demo-jobs/demo-staff-nurse-greencare-hospital', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 20 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-staff-nurse-greencare-hospital');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-staff-nurse-greencare-hospital');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 28000, 35000, 'BDT', 'MONTHLY', 'BDT 28,000–35,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 0, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'Diploma or BSc in Nursing' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-healthcare-medical';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-nursing', 'ind-healthcare');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'patient care';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'infection control';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'clinical documentation';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'first aid';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Sunrise School (demo)', 'Assistant Teacher (English)', 'demo-assistant-teacher-english-sunrise-school', 'Sunrise School (demo) is looking for a Assistant Teacher (English). This is fictional data for local testing.', '- Apply lesson planning in daily work
- Apply classroom management in daily work
- Apply student assessment in daily work', '- Lesson Planning
- Classroom Management
- Student Assessment', 'https://example.com/demo-jobs/demo-assistant-teacher-english-sunrise-school', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 23 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-assistant-teacher-english-sunrise-school');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-assistant-teacher-english-sunrise-school');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Sylhet', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 22000, 30000, 'BDT', 'MONTHLY', 'BDT 22,000–30,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 0, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'Bachelor degree in English or Education' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-education-training';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-school-teaching', 'ind-education');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'lesson planning';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'classroom management';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'student assessment';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'curriculum development';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Delta Traders (demo)', 'Junior Accountant', 'demo-junior-accountant-delta-traders', 'Delta Traders (demo) is looking for a Junior Accountant. This is fictional data for local testing.', '- Apply bookkeeping in daily work
- Apply financial reporting in daily work
- Apply ms excel in daily work', '- Bookkeeping
- Financial Reporting
- MS Excel', 'https://example.com/demo-jobs/demo-junior-accountant-delta-traders', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_ADD(NOW(), INTERVAL 26 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-junior-accountant-delta-traders');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-junior-accountant-delta-traders');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Chattogram', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 25000, 32000, 'BDT', 'MONTHLY', 'BDT 25,000–32,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 1, 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'BBA or BCom in Accounting' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-accounting';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-general-accounting', 'ind-retail-ecommerce');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'bookkeeping';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'financial reporting';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'ms excel';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'taxation';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'tally';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Padma Finance (demo)', 'Management Trainee Officer', 'demo-management-trainee-officer-padma-finance', 'Padma Finance (demo) is looking for a Management Trainee Officer. This is fictional data for local testing.', '- Apply banking operations in daily work
- Apply credit assessment in daily work
- Apply communication in daily work', '- Banking Operations
- Credit Assessment
- Communication', 'https://example.com/demo-jobs/demo-management-trainee-officer-padma-finance', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_ADD(NOW(), INTERVAL 29 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-management-trainee-officer-padma-finance');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-management-trainee-officer-padma-finance');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 40000, 45000, 'BDT', 'MONTHLY', 'BDT 40,000–45,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 0, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'Bachelor degree in any discipline' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-finance-banking';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-banking-operations', 'ind-banking-finance');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'banking operations';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'credit assessment';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'communication';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'risk management';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'BrightAds Agency (demo)', 'Digital Marketing Executive', 'demo-digital-marketing-executive-brightads-agency', 'BrightAds Agency (demo) is looking for a Digital Marketing Executive. This is fictional data for local testing.', '- Apply digital marketing in daily work
- Apply social media marketing in daily work
- Apply market research in daily work', '- Digital Marketing
- Social Media Marketing
- Market Research', 'https://example.com/demo-jobs/demo-digital-marketing-executive-brightads-agency', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_ADD(NOW(), INTERVAL 32 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-digital-marketing-executive-brightads-agency');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-digital-marketing-executive-brightads-agency');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'HYBRID' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 25000, 35000, 'BDT', 'MONTHLY', 'BDT 25,000–35,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 1, 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'Bachelor degree, Marketing preferred' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-marketing';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-digital-marketing', 'ind-media-marketing');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'digital marketing';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'social media marketing';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'market research';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'seo';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'content strategy';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Meghna Group (demo)', 'HR Intern', 'demo-hr-intern-meghna-group', 'Meghna Group (demo) is looking for a HR Intern. This is fictional data for local testing.', '- Apply recruitment in daily work
- Apply employee relations in daily work
- Apply communication in daily work', '- Recruitment
- Employee Relations
- Communication', 'https://example.com/demo-jobs/demo-hr-intern-meghna-group', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_ADD(NOW(), INTERVAL 35 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-hr-intern-meghna-group');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-hr-intern-meghna-group');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 10000, 12000, 'BDT', 'MONTHLY', 'BDT 10,000–12,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Internship';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 0, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'BBA in Human Resources or related' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-human-resources';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-recruitment', 'ind-consulting');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'recruitment';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'employee relations';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'communication';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'payroll';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'labour law';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Justice Chambers (demo)', 'Junior Legal Associate', 'demo-junior-legal-associate-justice-chambers', 'Justice Chambers (demo) is looking for a Junior Legal Associate. This is fictional data for local testing.', '- Apply legal research in daily work
- Apply legal drafting in daily work
- Apply contract review in daily work', '- Legal Research
- Legal Drafting
- Contract Review', 'https://example.com/demo-jobs/demo-junior-legal-associate-justice-chambers', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 38 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-junior-legal-associate-justice-chambers');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-junior-legal-associate-justice-chambers');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 30000, 40000, 'BDT', 'MONTHLY', 'BDT 30,000–40,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 1, 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'LLB' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-law-legal';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-corporate-law', 'ind-legal-services');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'legal research';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'legal drafting';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'contract review';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'compliance';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Sobuj Agro (demo)', 'Field Agriculture Officer', 'demo-field-agriculture-officer-sobuj-agro', 'Sobuj Agro (demo) is looking for a Field Agriculture Officer. This is fictional data for local testing.', '- Apply crop management in daily work
- Apply soil science in daily work
- Apply agricultural extension in daily work', '- Crop Management
- Soil Science
- Agricultural Extension', 'https://example.com/demo-jobs/demo-field-agriculture-officer-sobuj-agro', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 41 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-field-agriculture-officer-sobuj-agro');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-field-agriculture-officer-sobuj-agro');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Rajshahi', 'FIELD' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 30000, 38000, 'BDT', 'MONTHLY', 'BDT 30,000–38,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 1, 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'BSc in Agriculture' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-agriculture-environment';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-crop-production', 'ind-agriculture-fisheries');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'crop management';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'soil science';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'agricultural extension';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'gis mapping';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Sea View Resort (demo)', 'Front Office Executive', 'demo-front-office-executive-sea-view-resort', 'Sea View Resort (demo) is looking for a Front Office Executive. This is fictional data for local testing.', '- Apply guest relations in daily work
- Apply reservation systems in daily work
- Apply spoken english in daily work', '- Guest Relations
- Reservation Systems
- Spoken English', 'https://example.com/demo-jobs/demo-front-office-executive-sea-view-resort', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_ADD(NOW(), INTERVAL 44 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-front-office-executive-sea-view-resort');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-front-office-executive-sea-view-resort');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Cox''s Bazar', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 20000, 26000, 'BDT', 'MONTHLY', 'BDT 20,000–26,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 0, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'HSC or above' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-hospitality-tourism';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-hotel-operations', 'ind-hospitality-tourism');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'guest relations';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'reservation systems';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'spoken english';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'food safety';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Alo Foundation (demo)', 'Programme Officer', 'demo-programme-officer-alo-foundation', 'Alo Foundation (demo) is looking for a Programme Officer. This is fictional data for local testing.', '- Apply community mobilisation in daily work
- Apply monitoring and evaluation in daily work
- Apply report writing in daily work', '- Community Mobilisation
- Monitoring and Evaluation
- Report Writing', 'https://example.com/demo-jobs/demo-programme-officer-alo-foundation', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_ADD(NOW(), INTERVAL 47 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-programme-officer-alo-foundation');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-programme-officer-alo-foundation');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Khulna', 'FIELD' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 35000, 45000, 'BDT', 'MONTHLY', 'BDT 35,000–45,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 2, 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'Bachelor degree in Social Sciences or related' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-ngo-development';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-programme-management', 'ind-ngo-development');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'community mobilisation';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'monitoring and evaluation';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'report writing';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'proposal writing';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'BuildRight Construction (demo)', 'Site Engineer (Civil)', 'demo-site-engineer-civil-buildright-construction', 'BuildRight Construction (demo) is looking for a Site Engineer (Civil). This is fictional data for local testing.', '- Apply autocad in daily work
- Apply structural design in daily work
- Apply site supervision in daily work', '- AutoCAD
- Structural Design
- Site Supervision', 'https://example.com/demo-jobs/demo-site-engineer-civil-buildright-construction', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_ADD(NOW(), INTERVAL 50 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-site-engineer-civil-buildright-construction');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-site-engineer-civil-buildright-construction');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Dhaka', 'ONSITE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 35000, 45000, 'BDT', 'MONTHLY', 'BDT 35,000–45,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Full-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 1, 0 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'BSc or Diploma in Civil Engineering' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-engineering';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-civil-engineering', 'ind-construction-real-estate');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'autocad';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'structural design';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'site supervision';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'cost estimation';

INSERT INTO jobs (company_name, job_title, slug, description, responsibilities, requirements, application_url, application_method, published_at, deadline_at, job_status)
SELECT 'Bangla Policy Lab (demo)', 'Part-time Research Assistant', 'demo-part-time-research-assistant-bangla-policy-lab', 'Bangla Policy Lab (demo) is looking for a Part-time Research Assistant. This is fictional data for local testing.', '- Apply research methodology in daily work
- Apply data collection in daily work
- Apply academic writing in daily work', '- Research Methodology
- Data Collection
- Academic Writing', 'https://example.com/demo-jobs/demo-part-time-research-assistant-bangla-policy-lab', 'EXTERNAL', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_ADD(NOW(), INTERVAL 53 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-part-time-research-assistant-bangla-policy-lab');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-part-time-research-assistant-bangla-policy-lab');
INSERT INTO job_locations (job_id, location_text, work_mode) SELECT @job, 'Remote', 'REMOTE' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_locations WHERE job_id = @job);
INSERT IGNORE INTO job_salary_details (job_id, salary_min, salary_max, currency, salary_period, salary_text) VALUES (@job, 18000, 22000, 'BDT', 'MONTHLY', 'BDT 18,000–22,000');
INSERT IGNORE INTO job_employment_type_map (job_id, employment_type_id) SELECT @job, id FROM employment_types WHERE name = 'Part-time';
INSERT INTO job_experience_requirements (job_id, minimum_years, is_fresher_eligible) SELECT @job, 0, 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_experience_requirements WHERE job_id = @job);
INSERT INTO job_education_requirements (job_id, qualification) SELECT @job, 'Bachelor student or graduate, any discipline' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM job_education_requirements WHERE job_id = @job);
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 1 FROM job_categories WHERE slug = 'cat-research-science';
INSERT IGNORE INTO job_category_map (job_id, category_id, is_primary) SELECT @job, id, 0 FROM job_categories WHERE slug IN ('sub-social-research', 'ind-research-academia');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'research methodology';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'data collection';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'REQUIRED' FROM skills WHERE normalized_name = 'academic writing';
INSERT IGNORE INTO job_skills (job_id, skill_id, importance) SELECT @job, id, 'PREFERRED' FROM skills WHERE normalized_name = 'spss';

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'staff-nurse' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What is the most important step before and after touching a patient?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Change the bed sheet', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Clean your hands', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Call a doctor', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'Where should patient care be recorded?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'In the patient''s chart', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'On a personal phone', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Nowhere', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'school-teacher' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What should a lesson plan start with?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'A homework list', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A clear learning objective', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'The exam date', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'What helps check if students understood?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Asking them short questions', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Speaking faster', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Ending early', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'accountant' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'In double entry, each transaction affects at least how many accounts?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'One', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Two', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Ten', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'Assets equal liabilities plus what?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Equity', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Sales', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Cash only', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'banking-officer' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What does KYC stand for?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Keep Your Cash', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Know Your Customer', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Key Yearly Credit', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'Before approving a loan, a bank checks the applicant’s what?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Ability to repay', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Favourite branch', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Phone model', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'marketing-executive' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What should you define before a campaign?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'The office colour', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'The target audience', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'The lunch menu', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'What does CTR measure?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Clicks compared with views', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Total salary', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Page colours', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'hr-officer' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What describes the duties of a role?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'A payslip', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A job description', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'A leave form', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'A fair interview uses what?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'The same criteria for every candidate', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Personal favourites', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Random choice', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'legal-associate' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What is a primary source of law?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'A newspaper opinion', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A statute', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'An advertisement', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'A contract needs an offer and what?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Acceptance', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A logo', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'A photograph', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'agriculture-officer' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What does crop rotation help with?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Colouring leaves', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Soil health and pest control', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Selling tractors', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'What should be tested before choosing fertiliser?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'The soil', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'The radio', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'The fence', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'hotel-front-office-executive' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'How should a guest complaint be handled first?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Interrupt', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Listen calmly', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Ignore it', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'What confirms a room is held for a guest?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'A reservation', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A menu', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'A receipt for taxi', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'ngo-programme-officer' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'Who should be involved in planning a community programme?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Only outsiders', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'The community members', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Nobody', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'What tracks whether activities are on course?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Monitoring', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Guessing', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Advertising', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'civil-engineer' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What is AutoCAD mainly used for?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Payroll', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Technical drawings', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Video calls', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'What must site workers wear for head protection?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'A helmet', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A cap', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Headphones', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);

SET @unit := (SELECT u.id FROM roadmap_units u INNER JOIN careers c ON c.id = u.career_id WHERE c.slug = 'research-assistant' ORDER BY u.unit_number LIMIT 1);
INSERT INTO quizzes (unit_id, title, passing_percentage) SELECT @unit, 'Unit quiz', 50 FROM DUAL WHERE @unit IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE unit_id = @unit);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 1, 'What comes before collecting data?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'The final report', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'A research question', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Publishing', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
INSERT INTO quiz_questions (quiz_id, question_order, question_text, question_type, points) SELECT @quiz, 2, 'Participants should give what before taking part?', 'SINGLE_CHOICE', 1 FROM DUAL WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @qq := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 1, 'Informed consent', 1 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 1);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 2, 'Payment', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 2);
INSERT INTO quiz_options (question_id, option_order, option_text, is_correct) SELECT @qq, 3, 'Passwords', 0 FROM DUAL WHERE @qq IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @qq AND option_order = 3);
