-- Seed 005: job categories, subcategories, industries and skills for every profession (reference data).
-- Safe to run more than once. Admins can add more from Admin > Categories.

USE workway;
SET NAMES utf8mb4;

SET @cat_root := (SELECT id FROM job_categories WHERE slug = 'job-category');
SET @ind_root := (SELECT id FROM job_categories WHERE slug = 'industry');

INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@cat_root, 'IT & Software', 'cat-it-software'),
  (@cat_root, 'Design', 'cat-design'),
  (@cat_root, 'Accounting', 'cat-accounting'),
  (@cat_root, 'Finance & Banking', 'cat-finance-banking'),
  (@cat_root, 'Business & Management', 'cat-business-management'),
  (@cat_root, 'Sales', 'cat-sales'),
  (@cat_root, 'Marketing', 'cat-marketing'),
  (@cat_root, 'Customer service', 'cat-customer-service'),
  (@cat_root, 'Admin', 'cat-admin'),
  (@cat_root, 'Human Resources', 'cat-human-resources'),
  (@cat_root, 'Data & Analytics', 'cat-data-analytics'),
  (@cat_root, 'Content & Writing', 'cat-content-writing'),
  (@cat_root, 'Engineering', 'cat-engineering'),
  (@cat_root, 'Education & Training', 'cat-education-training'),
  (@cat_root, 'Healthcare & Medical', 'cat-healthcare-medical'),
  (@cat_root, 'Government & Public Sector', 'cat-government-public'),
  (@cat_root, 'Creative Arts & Media', 'cat-creative-arts-media'),
  (@cat_root, 'Agriculture & Environment', 'cat-agriculture-environment'),
  (@cat_root, 'Law & Legal', 'cat-law-legal'),
  (@cat_root, 'Hospitality & Tourism', 'cat-hospitality-tourism'),
  (@cat_root, 'Manufacturing & Production', 'cat-manufacturing-production'),
  (@cat_root, 'NGO & Development', 'cat-ngo-development'),
  (@cat_root, 'Research & Science', 'cat-research-science'),
  (@cat_root, 'Logistics & Supply Chain', 'cat-logistics-supply-chain'),
  (@cat_root, 'Construction & Architecture', 'cat-construction-architecture'),
  (@cat_root, 'Skilled Trades', 'cat-skilled-trades');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-it-software');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Software Development', 'sub-software-development'),
  (@p, 'Web & Mobile', 'sub-web-mobile'),
  (@p, 'Networking & Security', 'sub-networking-security'),
  (@p, 'IT Support', 'sub-it-support');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-design');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'UI/UX Design', 'sub-ui-ux-design'),
  (@p, 'Graphic Design', 'sub-graphic-design'),
  (@p, 'Product & Interior Design', 'sub-product-interior-design');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-accounting');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'General Accounting', 'sub-general-accounting'),
  (@p, 'Audit', 'sub-audit'),
  (@p, 'Tax & VAT', 'sub-tax-vat');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-finance-banking');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Banking Operations', 'sub-banking-operations'),
  (@p, 'Financial Analysis', 'sub-financial-analysis'),
  (@p, 'Insurance', 'sub-insurance'),
  (@p, 'Microfinance', 'sub-microfinance');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-business-management');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Operations', 'sub-operations'),
  (@p, 'Project Management', 'sub-project-management'),
  (@p, 'Business Development', 'sub-business-development'),
  (@p, 'Entrepreneurship', 'sub-entrepreneurship');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-sales');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Field Sales', 'sub-field-sales'),
  (@p, 'Retail Sales', 'sub-retail-sales'),
  (@p, 'Corporate Sales', 'sub-corporate-sales');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-marketing');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Digital Marketing', 'sub-digital-marketing'),
  (@p, 'Brand Management', 'sub-brand-management'),
  (@p, 'Market Research', 'sub-market-research'),
  (@p, 'Public Relations', 'sub-public-relations');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-customer-service');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Call Center', 'sub-call-center'),
  (@p, 'Client Support', 'sub-client-support'),
  (@p, 'Front Desk', 'sub-front-desk');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-admin');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Office Administration', 'sub-office-administration'),
  (@p, 'Executive Assistant', 'sub-executive-assistant'),
  (@p, 'Data Entry', 'sub-data-entry');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-human-resources');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Recruitment', 'sub-recruitment'),
  (@p, 'HR Operations', 'sub-hr-operations'),
  (@p, 'Training & Development', 'sub-training-development');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-data-analytics');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Data Analysis', 'sub-data-analysis'),
  (@p, 'Business Intelligence', 'sub-business-intelligence'),
  (@p, 'Monitoring & Evaluation', 'sub-monitoring-evaluation');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-content-writing');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Copywriting', 'sub-copywriting'),
  (@p, 'Journalism', 'sub-journalism'),
  (@p, 'Translation & Editing', 'sub-translation-editing');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-engineering');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Civil Engineering', 'sub-civil-engineering'),
  (@p, 'Electrical Engineering', 'sub-electrical-engineering'),
  (@p, 'Mechanical Engineering', 'sub-mechanical-engineering'),
  (@p, 'Textile Engineering', 'sub-textile-engineering');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-education-training');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'School Teaching', 'sub-school-teaching'),
  (@p, 'College & University', 'sub-college-university'),
  (@p, 'Private Tutoring', 'sub-private-tutoring'),
  (@p, 'Corporate Training', 'sub-corporate-training');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-healthcare-medical');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Nursing', 'sub-nursing'),
  (@p, 'Medical Practice', 'sub-medical-practice'),
  (@p, 'Pharmacy', 'sub-pharmacy'),
  (@p, 'Lab & Diagnostics', 'sub-lab-diagnostics'),
  (@p, 'Public Health', 'sub-public-health');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-government-public');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Civil Service', 'sub-civil-service'),
  (@p, 'Local Government', 'sub-local-government'),
  (@p, 'Defence & Police', 'sub-defence-police');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-creative-arts-media');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Photography & Video', 'sub-photography-video'),
  (@p, 'Animation', 'sub-animation'),
  (@p, 'Performing Arts', 'sub-performing-arts'),
  (@p, 'Fine Arts', 'sub-fine-arts');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-agriculture-environment');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Crop Production', 'sub-crop-production'),
  (@p, 'Fisheries & Livestock', 'sub-fisheries-livestock'),
  (@p, 'Forestry', 'sub-forestry'),
  (@p, 'Environment & Climate', 'sub-environment-climate');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-law-legal');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Litigation', 'sub-litigation'),
  (@p, 'Corporate Law', 'sub-corporate-law'),
  (@p, 'Legal Aid & Compliance', 'sub-legal-aid-compliance');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-hospitality-tourism');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Hotel Operations', 'sub-hotel-operations'),
  (@p, 'Food & Beverage', 'sub-food-beverage'),
  (@p, 'Travel & Tour', 'sub-travel-tour'),
  (@p, 'Culinary', 'sub-culinary');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-manufacturing-production');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Production Planning', 'sub-production-planning'),
  (@p, 'Quality Assurance', 'sub-quality-assurance'),
  (@p, 'Garments & Textile', 'sub-garments-textile'),
  (@p, 'Maintenance', 'sub-maintenance');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-ngo-development');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Programme Management', 'sub-programme-management'),
  (@p, 'Field Coordination', 'sub-field-coordination'),
  (@p, 'Fundraising', 'sub-fundraising'),
  (@p, 'Social Work', 'sub-social-work');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-research-science');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Academic Research', 'sub-academic-research'),
  (@p, 'Laboratory Science', 'sub-laboratory-science'),
  (@p, 'Social Research', 'sub-social-research');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-logistics-supply-chain');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Procurement', 'sub-procurement'),
  (@p, 'Warehousing', 'sub-warehousing'),
  (@p, 'Transport', 'sub-transport');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-construction-architecture');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Architecture', 'sub-architecture'),
  (@p, 'Construction Management', 'sub-construction-management'),
  (@p, 'Surveying', 'sub-surveying');
SET @p := (SELECT id FROM job_categories WHERE slug = 'cat-skilled-trades');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@p, 'Electrician & Plumbing', 'sub-electrician-plumbing'),
  (@p, 'Automotive', 'sub-automotive'),
  (@p, 'Tailoring & Crafts', 'sub-tailoring-crafts'),
  (@p, 'Driving', 'sub-driving');
INSERT IGNORE INTO job_categories (parent_id, name, slug) VALUES
  (@ind_root, 'Agriculture & fisheries', 'ind-agriculture-fisheries'),
  (@ind_root, 'Legal services', 'ind-legal-services'),
  (@ind_root, 'Hospitality & tourism', 'ind-hospitality-tourism'),
  (@ind_root, 'Construction & real estate', 'ind-construction-real-estate'),
  (@ind_root, 'Energy & utilities', 'ind-energy-utilities'),
  (@ind_root, 'Telecommunications', 'ind-telecommunications'),
  (@ind_root, 'Transport & logistics', 'ind-transport-logistics'),
  (@ind_root, 'Research & academia', 'ind-research-academia'),
  (@ind_root, 'Environment & forestry', 'ind-environment-forestry'),
  (@ind_root, 'Garments & textile', 'ind-garments-textile'),
  (@ind_root, 'Pharmaceuticals', 'ind-pharmaceuticals'),
  (@ind_root, 'Consulting', 'ind-consulting');

INSERT IGNORE INTO skill_categories (name) VALUES ('Design');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Design' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Adobe Photoshop', 'adobe photoshop'),
  (@sc, 'Adobe Illustrator', 'adobe illustrator'),
  (@sc, 'Typography', 'typography');
INSERT IGNORE INTO skill_categories (name) VALUES ('Accounting');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Accounting' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Bookkeeping', 'bookkeeping'),
  (@sc, 'Financial Reporting', 'financial reporting'),
  (@sc, 'Auditing', 'auditing'),
  (@sc, 'Taxation', 'taxation'),
  (@sc, 'Tally', 'tally');
INSERT IGNORE INTO skill_categories (name) VALUES ('Finance & Banking');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Finance & Banking' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Financial Analysis', 'financial analysis'),
  (@sc, 'Credit Assessment', 'credit assessment'),
  (@sc, 'Risk Management', 'risk management'),
  (@sc, 'Banking Operations', 'banking operations');
INSERT IGNORE INTO skill_categories (name) VALUES ('Business & Management');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Business & Management' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Project Management', 'project management'),
  (@sc, 'Operations Management', 'operations management'),
  (@sc, 'Business Planning', 'business planning'),
  (@sc, 'Leadership', 'leadership'),
  (@sc, 'Communication', 'communication');
INSERT IGNORE INTO skill_categories (name) VALUES ('Sales');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Sales' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Negotiation', 'negotiation'),
  (@sc, 'Lead Generation', 'lead generation'),
  (@sc, 'Customer Relationship Management', 'customer relationship management');
INSERT IGNORE INTO skill_categories (name) VALUES ('Marketing');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Marketing' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Digital Marketing', 'digital marketing'),
  (@sc, 'Social Media Marketing', 'social media marketing'),
  (@sc, 'SEO', 'seo'),
  (@sc, 'Market Research', 'market research'),
  (@sc, 'Content Strategy', 'content strategy');
INSERT IGNORE INTO skill_categories (name) VALUES ('Customer service');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Customer service' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Customer Support', 'customer support'),
  (@sc, 'Conflict Resolution', 'conflict resolution'),
  (@sc, 'Spoken English', 'spoken english');
INSERT IGNORE INTO skill_categories (name) VALUES ('Admin');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Admin' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Office Administration', 'office administration'),
  (@sc, 'Data Entry', 'data entry'),
  (@sc, 'Scheduling', 'scheduling'),
  (@sc, 'Report Writing', 'report writing');
INSERT IGNORE INTO skill_categories (name) VALUES ('Human Resources');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Human Resources' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Recruitment', 'recruitment'),
  (@sc, 'Employee Relations', 'employee relations'),
  (@sc, 'Payroll', 'payroll'),
  (@sc, 'Labour Law', 'labour law');
INSERT IGNORE INTO skill_categories (name) VALUES ('Data & Analytics');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Data & Analytics' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Survey Design', 'survey design'),
  (@sc, 'Power BI', 'power bi'),
  (@sc, 'SPSS', 'spss');
INSERT IGNORE INTO skill_categories (name) VALUES ('Content & Writing');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Content & Writing' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Content Writing', 'content writing'),
  (@sc, 'Editing', 'editing'),
  (@sc, 'Translation', 'translation'),
  (@sc, 'Journalism', 'journalism');
INSERT IGNORE INTO skill_categories (name) VALUES ('Engineering');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Engineering' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'AutoCAD', 'autocad'),
  (@sc, 'Structural Design', 'structural design'),
  (@sc, 'Electrical Maintenance', 'electrical maintenance'),
  (@sc, 'Quality Control', 'quality control'),
  (@sc, 'Site Supervision', 'site supervision');
INSERT IGNORE INTO skill_categories (name) VALUES ('Education & Training');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Education & Training' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Lesson Planning', 'lesson planning'),
  (@sc, 'Classroom Management', 'classroom management'),
  (@sc, 'Curriculum Development', 'curriculum development'),
  (@sc, 'Student Assessment', 'student assessment');
INSERT IGNORE INTO skill_categories (name) VALUES ('Healthcare & Medical');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Healthcare & Medical' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Patient Care', 'patient care'),
  (@sc, 'First Aid', 'first aid'),
  (@sc, 'Clinical Documentation', 'clinical documentation'),
  (@sc, 'Pharmacology', 'pharmacology'),
  (@sc, 'Infection Control', 'infection control'),
  (@sc, 'Public Health Education', 'public health education');
INSERT IGNORE INTO skill_categories (name) VALUES ('Government & Public Sector');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Government & Public Sector' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Public Administration', 'public administration'),
  (@sc, 'Public Policy', 'public policy'),
  (@sc, 'Procurement', 'procurement'),
  (@sc, 'Record Management', 'record management');
INSERT IGNORE INTO skill_categories (name) VALUES ('Creative Arts & Media');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Creative Arts & Media' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Photography', 'photography'),
  (@sc, 'Video Editing', 'video editing'),
  (@sc, 'Animation', 'animation'),
  (@sc, 'Storytelling', 'storytelling');
INSERT IGNORE INTO skill_categories (name) VALUES ('Agriculture & Environment');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Agriculture & Environment' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Crop Management', 'crop management'),
  (@sc, 'Soil Science', 'soil science'),
  (@sc, 'Livestock Care', 'livestock care'),
  (@sc, 'Forest Management', 'forest management'),
  (@sc, 'GIS Mapping', 'gis mapping'),
  (@sc, 'Environmental Assessment', 'environmental assessment'),
  (@sc, 'Agricultural Extension', 'agricultural extension');
INSERT IGNORE INTO skill_categories (name) VALUES ('Law & Legal');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Law & Legal' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Legal Research', 'legal research'),
  (@sc, 'Legal Drafting', 'legal drafting'),
  (@sc, 'Contract Review', 'contract review'),
  (@sc, 'Compliance', 'compliance');
INSERT IGNORE INTO skill_categories (name) VALUES ('Hospitality & Tourism');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Hospitality & Tourism' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Guest Relations', 'guest relations'),
  (@sc, 'Food Safety', 'food safety'),
  (@sc, 'Housekeeping Management', 'housekeeping management'),
  (@sc, 'Reservation Systems', 'reservation systems'),
  (@sc, 'Cooking', 'cooking');
INSERT IGNORE INTO skill_categories (name) VALUES ('Manufacturing & Production');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Manufacturing & Production' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Production Planning', 'production planning'),
  (@sc, 'Lean Manufacturing', 'lean manufacturing'),
  (@sc, 'Occupational Safety', 'occupational safety'),
  (@sc, 'Merchandising', 'merchandising');
INSERT IGNORE INTO skill_categories (name) VALUES ('NGO & Development');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'NGO & Development' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Community Mobilisation', 'community mobilisation'),
  (@sc, 'Proposal Writing', 'proposal writing'),
  (@sc, 'Monitoring and Evaluation', 'monitoring and evaluation'),
  (@sc, 'Fundraising', 'fundraising');
INSERT IGNORE INTO skill_categories (name) VALUES ('Research & Science');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Research & Science' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Research Methodology', 'research methodology'),
  (@sc, 'Academic Writing', 'academic writing'),
  (@sc, 'Laboratory Techniques', 'laboratory techniques'),
  (@sc, 'Data Collection', 'data collection');
INSERT IGNORE INTO skill_categories (name) VALUES ('Logistics & Supply Chain');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Logistics & Supply Chain' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Supply Chain Management', 'supply chain management'),
  (@sc, 'Inventory Management', 'inventory management'),
  (@sc, 'Vendor Management', 'vendor management');
INSERT IGNORE INTO skill_categories (name) VALUES ('Construction & Architecture');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Construction & Architecture' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Architectural Drawing', 'architectural drawing'),
  (@sc, 'Cost Estimation', 'cost estimation'),
  (@sc, 'Surveying', 'surveying');
INSERT IGNORE INTO skill_categories (name) VALUES ('Skilled Trades');
SET @sc := (SELECT id FROM skill_categories WHERE name = 'Skilled Trades' LIMIT 1);
INSERT IGNORE INTO skills (category_id, name, normalized_name) VALUES
  (@sc, 'Electrical Wiring', 'electrical wiring'),
  (@sc, 'Plumbing', 'plumbing'),
  (@sc, 'Vehicle Maintenance', 'vehicle maintenance'),
  (@sc, 'Tailoring', 'tailoring'),
  (@sc, 'Safe Driving', 'safe driving');

-- Existing careers get a category (only when none is set).
UPDATE careers SET category_id = (SELECT id FROM job_categories WHERE slug = 'cat-it-software') WHERE slug = 'software-developer' AND category_id IS NULL;
UPDATE careers SET category_id = (SELECT id FROM job_categories WHERE slug = 'cat-it-software') WHERE slug = 'frontend-developer' AND category_id IS NULL;
UPDATE careers SET category_id = (SELECT id FROM job_categories WHERE slug = 'cat-it-software') WHERE slug = 'backend-developer' AND category_id IS NULL;
UPDATE careers SET category_id = (SELECT id FROM job_categories WHERE slug = 'cat-design') WHERE slug = 'ui-ux-designer' AND category_id IS NULL;
UPDATE careers SET category_id = (SELECT id FROM job_categories WHERE slug = 'cat-data-analytics') WHERE slug = 'data-analyst' AND category_id IS NULL;
