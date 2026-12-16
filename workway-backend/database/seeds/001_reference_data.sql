-- Seed 001: reference data used by the Set Up Your Profile screen.
-- Languages (language picker) and Bangladesh divisions + districts (address form).
-- Idempotent: safe to run more than once.
-- Areas/thanas are NOT seeded: import them from an official source (e.g. BBS geocodes)
-- into the areas table. Until then, addresses store division/district and the
-- area field is optional.

USE workway;

INSERT IGNORE INTO languages (name) VALUES
  ('Bangla'),
  ('English'),
  ('Hindi'),
  ('Urdu'),
  ('Arabic'),
  ('Chinese (Mandarin)'),
  ('Japanese'),
  ('Korean'),
  ('French'),
  ('German'),
  ('Spanish'),
  ('Russian'),
  ('Turkish'),
  ('Malay'),
  ('Italian'),
  ('Portuguese'),
  ('Persian');

INSERT IGNORE INTO divisions (name) VALUES
  ('Barishal'),
  ('Chattogram'),
  ('Dhaka'),
  ('Khulna'),
  ('Mymensingh'),
  ('Rajshahi'),
  ('Rangpur'),
  ('Sylhet');

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Barguna' AS name
  UNION ALL SELECT 'Barishal'
  UNION ALL SELECT 'Bhola'
  UNION ALL SELECT 'Jhalokati'
  UNION ALL SELECT 'Patuakhali'
  UNION ALL SELECT 'Pirojpur'
) x
WHERE d.name = 'Barishal';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Bandarban' AS name
  UNION ALL SELECT 'Brahmanbaria'
  UNION ALL SELECT 'Chandpur'
  UNION ALL SELECT 'Chattogram'
  UNION ALL SELECT 'Cox''s Bazar'
  UNION ALL SELECT 'Cumilla'
  UNION ALL SELECT 'Feni'
  UNION ALL SELECT 'Khagrachhari'
  UNION ALL SELECT 'Lakshmipur'
  UNION ALL SELECT 'Noakhali'
  UNION ALL SELECT 'Rangamati'
) x
WHERE d.name = 'Chattogram';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Dhaka' AS name
  UNION ALL SELECT 'Faridpur'
  UNION ALL SELECT 'Gazipur'
  UNION ALL SELECT 'Gopalganj'
  UNION ALL SELECT 'Kishoreganj'
  UNION ALL SELECT 'Madaripur'
  UNION ALL SELECT 'Manikganj'
  UNION ALL SELECT 'Munshiganj'
  UNION ALL SELECT 'Narayanganj'
  UNION ALL SELECT 'Narsingdi'
  UNION ALL SELECT 'Rajbari'
  UNION ALL SELECT 'Shariatpur'
  UNION ALL SELECT 'Tangail'
) x
WHERE d.name = 'Dhaka';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Bagerhat' AS name
  UNION ALL SELECT 'Chuadanga'
  UNION ALL SELECT 'Jashore'
  UNION ALL SELECT 'Jhenaidah'
  UNION ALL SELECT 'Khulna'
  UNION ALL SELECT 'Kushtia'
  UNION ALL SELECT 'Magura'
  UNION ALL SELECT 'Meherpur'
  UNION ALL SELECT 'Narail'
  UNION ALL SELECT 'Satkhira'
) x
WHERE d.name = 'Khulna';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Jamalpur' AS name
  UNION ALL SELECT 'Mymensingh'
  UNION ALL SELECT 'Netrokona'
  UNION ALL SELECT 'Sherpur'
) x
WHERE d.name = 'Mymensingh';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Bogura' AS name
  UNION ALL SELECT 'Chapainawabganj'
  UNION ALL SELECT 'Joypurhat'
  UNION ALL SELECT 'Naogaon'
  UNION ALL SELECT 'Natore'
  UNION ALL SELECT 'Pabna'
  UNION ALL SELECT 'Rajshahi'
  UNION ALL SELECT 'Sirajganj'
) x
WHERE d.name = 'Rajshahi';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Dinajpur' AS name
  UNION ALL SELECT 'Gaibandha'
  UNION ALL SELECT 'Kurigram'
  UNION ALL SELECT 'Lalmonirhat'
  UNION ALL SELECT 'Nilphamari'
  UNION ALL SELECT 'Panchagarh'
  UNION ALL SELECT 'Rangpur'
  UNION ALL SELECT 'Thakurgaon'
) x
WHERE d.name = 'Rangpur';

INSERT IGNORE INTO districts (division_id, name)
SELECT d.id, x.name FROM divisions d
JOIN (
  SELECT 'Habiganj' AS name
  UNION ALL SELECT 'Moulvibazar'
  UNION ALL SELECT 'Sunamganj'
  UNION ALL SELECT 'Sylhet'
) x
WHERE d.name = 'Sylhet';
