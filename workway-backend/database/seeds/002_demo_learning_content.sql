-- Seed 002 (OPTIONAL, for local testing and demos only - do not run in production).
-- Adds a skills catalogue, the five careers from the Figma designs, their required
-- skills, Frontend Developer learning units (resources + quizzes) and one clearly
-- fictional published job so the CV Assistant "Compare with a job" can be tried.
-- Real content should be managed by admins through /api/admin/learning.
-- Idempotent: safe to run more than once. Run after the migrations.

USE workway;
SET NAMES utf8mb4;

INSERT IGNORE INTO skill_categories (name) VALUES ('Web Development');
INSERT IGNORE INTO skills (category_id, name, normalized_name)
SELECT c.id, x.name, x.normalized_name FROM skill_categories c JOIN (
  SELECT 'HTML & CSS' AS name, 'html & css' AS normalized_name
  UNION ALL
  SELECT 'JavaScript', 'javascript'
  UNION ALL
  SELECT 'React', 'react'
  UNION ALL
  SELECT 'TypeScript', 'typescript'
  UNION ALL
  SELECT 'Node.js', 'node.js'
  UNION ALL
  SELECT 'Express.js', 'express.js'
  UNION ALL
  SELECT 'REST APIs', 'rest apis'
  UNION ALL
  SELECT 'Testing', 'testing'
) x WHERE c.name = 'Web Development';

INSERT IGNORE INTO skill_categories (name) VALUES ('Tools');
INSERT IGNORE INTO skills (category_id, name, normalized_name)
SELECT c.id, x.name, x.normalized_name FROM skill_categories c JOIN (
  SELECT 'Git' AS name, 'git' AS normalized_name
  UNION ALL
  SELECT 'Figma', 'figma'
) x WHERE c.name = 'Tools';

INSERT IGNORE INTO skill_categories (name) VALUES ('Data');
INSERT IGNORE INTO skills (category_id, name, normalized_name)
SELECT c.id, x.name, x.normalized_name FROM skill_categories c JOIN (
  SELECT 'SQL' AS name, 'sql' AS normalized_name
  UNION ALL
  SELECT 'MS Excel', 'ms excel'
  UNION ALL
  SELECT 'Python', 'python'
  UNION ALL
  SELECT 'Data Visualization', 'data visualization'
  UNION ALL
  SELECT 'Statistics', 'statistics'
) x WHERE c.name = 'Data';

INSERT IGNORE INTO skill_categories (name) VALUES ('Computer Science');
INSERT IGNORE INTO skills (category_id, name, normalized_name)
SELECT c.id, x.name, x.normalized_name FROM skill_categories c JOIN (
  SELECT 'Data Structures & Algorithms' AS name, 'data structures & algorithms' AS normalized_name
  UNION ALL
  SELECT 'Object-Oriented Programming', 'object-oriented programming'
  UNION ALL
  SELECT 'Java', 'java'
) x WHERE c.name = 'Computer Science';

INSERT IGNORE INTO skill_categories (name) VALUES ('Design');
INSERT IGNORE INTO skills (category_id, name, normalized_name)
SELECT c.id, x.name, x.normalized_name FROM skill_categories c JOIN (
  SELECT 'User Research' AS name, 'user research' AS normalized_name
  UNION ALL
  SELECT 'Wireframing', 'wireframing'
  UNION ALL
  SELECT 'Prototyping', 'prototyping'
) x WHERE c.name = 'Design';

INSERT IGNORE INTO careers (title, slug, description, is_active) VALUES ('Software Developer', 'software-developer', 'Builds and maintains software applications.', 1);
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'software-developer' AND k.normalized_name = 'data structures & algorithms';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'software-developer' AND k.normalized_name = 'object-oriented programming';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'software-developer' AND k.normalized_name = 'java';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'software-developer' AND k.normalized_name = 'git';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'software-developer' AND k.normalized_name = 'sql';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'PREFERRED' FROM careers c, skills k WHERE c.slug = 'software-developer' AND k.normalized_name = 'testing';

INSERT IGNORE INTO careers (title, slug, description, is_active) VALUES ('Frontend Developer', 'frontend-developer', 'Builds the parts of websites and web apps that people see and use.', 1);
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'html & css';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'javascript';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'react';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'typescript';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'rest apis';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'testing';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'PREFERRED' FROM careers c, skills k WHERE c.slug = 'frontend-developer' AND k.normalized_name = 'git';

INSERT IGNORE INTO careers (title, slug, description, is_active) VALUES ('Backend Developer', 'backend-developer', 'Builds APIs, databases and servers.', 1);
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'backend-developer' AND k.normalized_name = 'node.js';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'backend-developer' AND k.normalized_name = 'express.js';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'backend-developer' AND k.normalized_name = 'sql';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'backend-developer' AND k.normalized_name = 'rest apis';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'backend-developer' AND k.normalized_name = 'git';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'PREFERRED' FROM careers c, skills k WHERE c.slug = 'backend-developer' AND k.normalized_name = 'testing';

INSERT IGNORE INTO careers (title, slug, description, is_active) VALUES ('Data Analyst', 'data-analyst', 'Finds insights in data and presents them clearly.', 1);
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'data-analyst' AND k.normalized_name = 'sql';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'data-analyst' AND k.normalized_name = 'ms excel';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'data-analyst' AND k.normalized_name = 'python';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'data-analyst' AND k.normalized_name = 'data visualization';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'data-analyst' AND k.normalized_name = 'statistics';

INSERT IGNORE INTO careers (title, slug, description, is_active) VALUES ('UI/UX Designer', 'ui-ux-designer', 'Designs apps and websites people enjoy using.', 1);
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'ui-ux-designer' AND k.normalized_name = 'figma';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'ui-ux-designer' AND k.normalized_name = 'user research';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'ui-ux-designer' AND k.normalized_name = 'wireframing';
INSERT IGNORE INTO career_required_skills (career_id, skill_id, required_level, importance)
SELECT c.id, k.id, 'BEGINNER', 'REQUIRED' FROM careers c, skills k WHERE c.slug = 'ui-ux-designer' AND k.normalized_name = 'prototyping';

SET @career := (SELECT id FROM careers WHERE slug = 'frontend-developer');

-- Unit 1: HTML & CSS Basics
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 1, 'HTML & CSS Basics', 'Structure pages with HTML and style them with CSS.', 'CHECKPOINT_PASS', 'PUBLISHED' FROM skills k WHERE k.normalized_name = 'html & css';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'DOCUMENTATION', 'MDN: HTML reference and guides', 'https://developer.mozilla.org/en-US/docs/Web/HTML' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'DOCUMENTATION', 'MDN: CSS reference and guides', 'https://developer.mozilla.org/en-US/docs/Web/CSS' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 3, 'COURSE', 'web.dev: Learn HTML', 'https://web.dev/learn/html' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 3);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 4, 'COURSE', 'web.dev: Learn CSS', 'https://web.dev/learn/css' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 4);
INSERT IGNORE INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (@unit, 'Unit 1 quiz: HTML & CSS Basics', 70.00, NULL);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which HTML element is used for the most important (largest) heading?', 'SINGLE_CHOICE', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '<h1>', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '<head>', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '<header>', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '<h6>', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which CSS property changes the colour of text?', 'SINGLE_CHOICE', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'font-color', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'text-color', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'background-color', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'color', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What is the order of the CSS box model, from the inside out?', 'SINGLE_CHOICE', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'padding, content, margin, border', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'border, content, padding, margin', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'content, padding, border, margin', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'content, margin, border, padding', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which attribute gives an image alternative text for screen readers?', 'SINGLE_CHOICE', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'href', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'alt', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'title', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'src', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which CSS setting lines child elements up in a row and lets them share space?', 'SINGLE_CHOICE', 1, 5 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'display: flex', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'display: inline-text', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'position: static', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'float: center', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);

-- Unit 2: JavaScript Essentials
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 2, 'JavaScript Essentials', 'Variables, functions, arrays, objects and async code.', 'CHECKPOINT_PASS', 'PUBLISHED' FROM skills k WHERE k.normalized_name = 'javascript';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'DOCUMENTATION', 'MDN: JavaScript Guide', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'COURSE', 'The Modern JavaScript Tutorial', 'https://javascript.info/' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 3, 'ARTICLE', 'MDN: Introduction to the DOM', 'https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 3);
INSERT IGNORE INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (@unit, 'Unit 2 quiz: JavaScript Essentials', 70.00, NULL);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which keyword declares a variable that cannot be reassigned?', 'SINGLE_CHOICE', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'const', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'let', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'var', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'static', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What does [1, 2, 3].map(n => n * 2) return?', 'SINGLE_CHOICE', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '[1, 2, 3]', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '6', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'undefined', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '[2, 4, 6]', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What is the result of "5" === 5?', 'SINGLE_CHOICE', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '"5"', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'It throws a TypeError', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'false', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'true', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which array method adds an item to the end of an array?', 'SINGLE_CHOICE', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'unshift()', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'push()', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'pop()', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'shift()', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What does await do inside an async function?', 'SINGLE_CHOICE', 1, 5 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Waits for a Promise to settle before continuing', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Stops the whole browser until the task is done', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Turns the function into a loop', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Converts the value to a string', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);

-- Unit 3: React Fundamentals
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 3, 'React Fundamentals', 'Components, props, lists and conditional rendering.', 'CHECKPOINT_PASS', 'PUBLISHED' FROM skills k WHERE k.normalized_name = 'react';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 3);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'DOCUMENTATION', 'React docs: Quick Start', 'https://react.dev/learn' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'ARTICLE', 'React docs: Thinking in React', 'https://react.dev/learn/thinking-in-react' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 3, 'DOCUMENTATION', 'React docs: Describing the UI', 'https://react.dev/learn/describing-the-ui' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 3);
INSERT IGNORE INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (@unit, 'Unit 3 quiz: React Fundamentals', 70.00, NULL);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What is a React component?', 'SINGLE_CHOICE', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'A function that returns UI written in JSX', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'A CSS file', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'A database table', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'An HTML attribute', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'How does a parent component pass data to a child component?', 'SINGLE_CHOICE', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Through the child''s own state', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Only through localStorage', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Through CSS variables', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Through props', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Why should items in a list have a key prop?', 'SINGLE_CHOICE', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'To sort the list automatically', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Because every JSX element needs a key', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'So React can tell which items changed, were added or removed', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'To style each item', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'In JSX, which attribute sets an element''s CSS class?', 'SINGLE_CHOICE', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'styleClass', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'className', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'class', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'cssClass', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'How do you show <Welcome /> only when isLoggedIn is true?', 'SINGLE_CHOICE', 1, 5 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '{isLoggedIn && <Welcome />}', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '<if isLoggedIn><Welcome /></if>', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '<Welcome if={isLoggedIn} />', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '{isLoggedIn ? : <Welcome />}', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);

-- Unit 4: React Hooks & State
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 4, 'React Hooks & State', 'useState, useEffect and controlled forms.', 'CHECKPOINT_PASS', 'PUBLISHED' FROM skills k WHERE k.normalized_name = 'react';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 4);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'ARTICLE', 'React docs: State — a component''s memory', 'https://react.dev/learn/state-a-components-memory' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'DOCUMENTATION', 'React docs: useState reference with examples', 'https://react.dev/reference/react/useState' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 3, 'ARTICLE', 'React docs: Synchronizing with Effects', 'https://react.dev/learn/synchronizing-with-effects' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 3);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 4, 'DOCUMENTATION', 'React docs: Building forms with controlled inputs', 'https://react.dev/reference/react-dom/components/input' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 4);
INSERT IGNORE INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (@unit, 'Unit 4 quiz: React Hooks & State', 70.00, NULL);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What happens when you call setCount(5) inside a component?', 'SINGLE_CHOICE', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'count becomes 5 and React re-renders the component', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The page reloads and count is reset to 0', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'count becomes 5 but the screen doesn''t change', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'React throws an error because state is read-only', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Where can you call hooks such as useState?', 'SINGLE_CHOICE', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Inside loops and if statements', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'In any plain JavaScript function', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Only in class components', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'At the top level of a function component or a custom hook', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'When does useEffect(() => { ... }, []) run its effect?', 'SINGLE_CHOICE', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Never', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Every time any state changes', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'After the component first appears on screen', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Before every render', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which is the safest way to increase a count based on its previous value?', 'SINGLE_CHOICE', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'this.count += 1', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'setCount(c => c + 1)', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'count = count + 1', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'setCount(count++)', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What is a controlled input?', 'SINGLE_CHOICE', 1, 5 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'An input whose value comes from React state and changes through onChange', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'An input with the disabled attribute', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'An input that only accepts numbers', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'An input styled with CSS', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);

-- Unit 5: TypeScript Basics
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 5, 'TypeScript Basics', 'Types, interfaces and using TypeScript with React.', 'CHECKPOINT_PASS', 'PUBLISHED' FROM skills k WHERE k.normalized_name = 'typescript';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 5);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'DOCUMENTATION', 'TypeScript Handbook: introduction', 'https://www.typescriptlang.org/docs/handbook/intro.html' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'DOCUMENTATION', 'TypeScript Handbook: everyday types', 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 3, 'ARTICLE', 'React docs: Using TypeScript', 'https://react.dev/learn/typescript' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 3);
INSERT IGNORE INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (@unit, 'Unit 5 quiz: TypeScript Basics', 70.00, NULL);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What does TypeScript add to JavaScript?', 'SINGLE_CHOICE', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Types that are checked before the code runs', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'A new web browser', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Faster code at runtime by default', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Automatic database access', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'How do you declare a variable that must hold a string?', 'SINGLE_CHOICE', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'let name = string("Rina")', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'string name = "Rina"', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'let name<string> = "Rina"', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'let name: string = "Rina"', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What is an interface used for?', 'SINGLE_CHOICE', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Styling components', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Importing CSS files', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Describing the shape of an object', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'Running code in parallel', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What does the ? mean in age?: number?', 'SINGLE_CHOICE', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The property is private', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The property is optional', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The number may be negative', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The value is checked only at runtime', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which type allows a value to be either a string or a number?', 'SINGLE_CHOICE', 1, 5 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'string | number', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'string & number', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'string, number', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'any[]', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);

-- Unit 6: REST APIs
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 6, 'REST APIs', 'HTTP methods, status codes and calling APIs with fetch.', 'CHECKPOINT_PASS', 'PUBLISHED' FROM skills k WHERE k.normalized_name = 'rest apis';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 6);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'ARTICLE', 'MDN: An overview of HTTP', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'DOCUMENTATION', 'MDN: Using the Fetch API', 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 3, 'DOCUMENTATION', 'MDN: HTTP response status codes', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 3);
INSERT IGNORE INTO quizzes (unit_id, title, passing_percentage, max_attempts) VALUES (@unit, 'Unit 6 quiz: REST APIs', 70.00, NULL);
SET @quiz := (SELECT id FROM quizzes WHERE unit_id = @unit);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which HTTP method is normally used to create a new resource?', 'SINGLE_CHOICE', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'POST', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'GET', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'DELETE', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'HEAD', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What does the status code 404 mean?', 'SINGLE_CHOICE', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The request succeeded', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The server crashed', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The user is not logged in', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The resource was not found', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which format do most REST APIs use for request and response bodies?', 'SINGLE_CHOICE', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'MP3', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'DOCX', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'JSON', 1, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'PNG', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'What does fetch() return?', 'SINGLE_CHOICE', 1, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 4);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'A number', 0, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'A Promise that resolves to a Response', 1, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'The JSON data directly', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, 'An HTML element', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);
INSERT INTO quiz_questions (quiz_id, question_text, question_type, points, question_order)
SELECT @quiz, 'Which group of status codes means the server had an error?', 'SINGLE_CHOICE', 1, 5 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
SET @question := (SELECT id FROM quiz_questions WHERE quiz_id = @quiz AND question_order = 5);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '5xx', 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 1);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '2xx', 0, 2 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 2);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '3xx', 0, 3 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 3);
INSERT INTO quiz_options (question_id, option_text, is_correct, option_order)
SELECT @question, '1xx', 0, 4 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quiz_options WHERE question_id = @question AND option_order = 4);

-- Unit 7: Testing Basics
INSERT IGNORE INTO roadmap_units (career_id, skill_id, unit_number, title, description, unlock_rule, publish_status)
SELECT @career, k.id, 7, 'Testing Basics', 'Write your first unit and component tests.', 'CHECKPOINT_PASS', 'DRAFT' FROM skills k WHERE k.normalized_name = 'testing';
SET @unit := (SELECT id FROM roadmap_units WHERE career_id = @career AND unit_number = 7);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 1, 'DOCUMENTATION', 'Jest: Getting started', 'https://jestjs.io/docs/getting-started' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 1);
INSERT INTO learning_resources (unit_id, resource_order, resource_type, title, resource_url)
SELECT @unit, 2, 'DOCUMENTATION', 'React Testing Library: introduction', 'https://testing-library.com/docs/react-testing-library/intro/' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM learning_resources WHERE unit_id = @unit AND resource_order = 2);

-- Fictional demo job (company name is made up) for "Compare with a job".
INSERT INTO jobs (company_name, job_title, slug, description, requirements, application_method, published_at, deadline_at, job_status)
SELECT 'TechNova Ltd. (demo)', 'Junior Frontend Developer', 'demo-junior-frontend-developer-technova',
       'Build responsive web pages and React components from Figma designs. Demo job for local testing.',
       'React, JavaScript, HTML & CSS, Git, TypeScript and Figma.',
       'EXTERNAL', NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), 'PUBLISHED'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE slug = 'demo-junior-frontend-developer-technova');
SET @job := (SELECT id FROM jobs WHERE slug = 'demo-junior-frontend-developer-technova');
INSERT IGNORE INTO job_skills (job_id, skill_id, importance)
SELECT @job, id, 'REQUIRED' FROM skills
WHERE normalized_name IN ('react', 'javascript', 'html & css', 'git', 'typescript', 'figma');
