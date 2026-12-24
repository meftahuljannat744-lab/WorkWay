// Automatic database migrations for WorkWay.
//
// What it does every time the backend starts (`npm start`):
//   1. Connects to MySQL/MariaDB with the DB_* settings from .env. If the database does not exist yet
//      it is created (CREATE DATABASE IF NOT EXISTS - never dropped).
//   2. If the database is empty (no `users` table) it creates the base tables from
//      database/workway_database_mariadb_10_4.sql (in the repository root).
//   3. Runs every SQL file in database/migrations/ and then database/seeds/ that has not been run
//      before, in file-name order, and records each one in the `schema_migrations` table.
//      A recorded file is never run again.
//   4. If anything fails, it stops with a clear message and the server does not start.
//
// Databases that were set up by hand (phpMyAdmin import) are recognised: a file whose changes are
// already in the database is recorded as "BASELINE" without being run, so nobody's data is touched.
//
// Safety rules (see also README, "Database migrations"):
//   * Files that DROP a table or database, or TRUNCATE a table, are refused.
//   * `USE ...` and `CREATE DATABASE ...` lines inside the files are ignored: the connection already
//     points at DB_NAME, so a file can never switch to another database by accident.
//   * Only one process migrates at a time (MySQL named lock).
//
// Add a new migration by creating the next numbered file, e.g. database/migrations/006_something.sql.
// Never edit a file that has been merged to main; add a new one instead.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mysql = require("mysql2/promise");

const SQL_DIR = __dirname;
const MIGRATIONS_DIR = path.join(SQL_DIR, "migrations");
const SEEDS_DIR = path.join(SQL_DIR, "seeds");
const BASE_SCHEMA_FILE = path.join(SQL_DIR, "..", "..", "database", "workway_database_mariadb_10_4.sql");
const BASE_SCHEMA_NAME = "base/workway_database_mariadb_10_4.sql";
const LOCK_NAME = "workway_schema_migrations";

// Per-file extras. A file that is not listed here simply runs in order.
//   demo:  fictional test data. Skipped when SEED_DEMO_DATA=false, or by default in production.
//   check: SQL returning a row when the file's changes are already in the database (set up by hand).
const FILE_INFO = {
  "migrations/001_create_user_career_goals.sql": { check: "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_career_goals'" },
  "migrations/002_profile_figma_alignment.sql": { check: columnCheck("user_addresses", "district_id") },
  "migrations/003_learning_content.sql": { check: "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_resource_progress'" },
  "migrations/004_application_tracker.sql": { check: columnCheck("applications", "job_title") },
  "migrations/005_notification_dismissed.sql": { check: columnCheck("notifications", "dismissed_at") },
  "seeds/001_reference_data.sql": { check: "SELECT 1 FROM languages WHERE name = 'Bangla' LIMIT 1" },
  "seeds/002_demo_learning_content.sql": { demo: true, check: "SELECT 1 FROM jobs WHERE slug = 'demo-junior-frontend-developer-technova' LIMIT 1" },
  "seeds/003_job_reference_data.sql": { check: "SELECT 1 FROM job_categories WHERE slug = 'job-category' LIMIT 1" },
  "seeds/004_demo_jobs.sql": { demo: true, check: "SELECT 1 FROM jobs WHERE slug = 'demo-ui-ux-design-intern-pixelcraft' LIMIT 1" },
  "migrations/006_all_categories.sql": { check: "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_interest_categories'" },
  "seeds/005_all_category_reference.sql": { check: "SELECT 1 FROM job_categories WHERE slug = 'cat-healthcare-medical' LIMIT 1" },
  "seeds/006_demo_all_categories.sql": { demo: true, check: "SELECT 1 FROM careers WHERE slug = 'staff-nurse' LIMIT 1" }
};

function columnCheck(table, column) {
  return `SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${table}' AND COLUMN_NAME = '${column}'`;
}

// "Already exists" errors. If a file was only half applied before (for example the process was killed),
// running it again skips the parts that are already there instead of failing forever.
const ALREADY_EXISTS_ERRNOS = new Set([
  1050, // table already exists
  1060, // duplicate column name
  1061, // duplicate key name
  1826  // duplicate foreign key constraint name
]);

class MigrationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "MigrationError";
    Object.assign(this, details);
  }
}

// ------------------------------------------------------------------
// SQL text helpers (pure functions, unit tested)
// ------------------------------------------------------------------

// Same text on every computer: no BOM, Windows line endings turned into \n.
function normaliseSql(text) {
  return String(text).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

function checksumOf(text) {
  return crypto.createHash("sha256").update(normaliseSql(text)).digest("hex");
}

// Splits a SQL script into statements. Understands '...', "...", `...`, -- comments, # comments and
// /* ... */ comments, so a ";" inside a string or a comment does not split. Comments are removed
// (except /*! ... */ blocks, which the server executes). DELIMITER (stored procedures) is not supported.
function splitSql(script) {
  const text = normaliseSql(script);
  const statements = [];
  let current = "";
  let i = 0;

  const flush = () => {
    const statement = current.trim();
    if (statement) statements.push(statement);
    current = "";
  };

  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === "'" || ch === '"' || ch === "`") {
      let j = i + 1;
      while (j < text.length) {
        if (text[j] === "\\" && ch !== "`") { j += 2; continue; }
        if (text[j] === ch) {
          if (text[j + 1] === ch) { j += 2; continue; } // doubled quote = literal quote
          break;
        }
        j += 1;
      }
      if (j >= text.length) throw new MigrationError("Unterminated quote in SQL file.");
      current += text.slice(i, j + 1);
      i = j + 1;
      continue;
    }

    const startsLineComment =
      (ch === "-" && next === "-" && (text[i + 2] === " " || text[i + 2] === "\t" || text[i + 2] === "\n" || i + 2 >= text.length)) ||
      ch === "#";
    if (startsLineComment) {
      const end = text.indexOf("\n", i);
      i = end === -1 ? text.length : end;
      continue;
    }

    if (ch === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      if (end === -1) throw new MigrationError("Unterminated /* comment in SQL file.");
      if (text[i + 2] === "!") current += text.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    if (ch === ";") {
      flush();
      i += 1;
      continue;
    }

    current += ch;
    i += 1;
  }
  flush();

  if (statements.some((s) => /^DELIMITER\b/i.test(s))) {
    throw new MigrationError("DELIMITER is not supported in migration files. Write plain statements only.");
  }
  return statements;
}

// Statements that are never executed because the connection already points at DB_NAME.
const isDatabaseSwitch = (statement) => /^(USE\s|CREATE\s+(DATABASE|SCHEMA)\b)/i.test(statement);

// Statements that would delete tables or data wholesale. Migrations must never do this.
const DESTRUCTIVE = /^(DROP\s+(DATABASE|SCHEMA|TABLE)\b|TRUNCATE\b)/i;

function findDestructive(statements) {
  return statements.find((s) => DESTRUCTIVE.test(s)) || null;
}

// Files named 001_name.sql, 002_name.sql ... sorted by number. Two files with the same number
// (two teammates picking the same next number) is an error, so the order is never a guess.
function listSqlFiles(dir, kind) {
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => /^\d+_.+\.sql$/i.test(f));
  const byNumber = new Map();
  for (const file of files) {
    const number = parseInt(file, 10);
    if (byNumber.has(number)) {
      throw new MigrationError(
        `Two ${kind} files use the number ${String(number).padStart(3, "0")}: ${byNumber.get(number)} and ${file}. ` +
        "Rename one of them to the next free number."
      );
    }
    byNumber.set(number, file);
  }
  return files
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    .map((file) => ({ name: `${kind}s/${file}`, kind: kind.toUpperCase(), file: path.join(dir, file) }));
}

// Migrations first, then seeds, so a seed can rely on every table change.
function discoverFiles(options = {}) {
  const migrationsDir = options.migrationsDir || MIGRATIONS_DIR;
  const seedsDir = options.seedsDir || SEEDS_DIR;
  return [...listSqlFiles(migrationsDir, "migration"), ...listSqlFiles(seedsDir, "seed")];
}

function demoDataEnabled(env = process.env) {
  const flag = String(env.SEED_DEMO_DATA || "").trim().toLowerCase();
  if (flag === "true" || flag === "1" || flag === "yes") return true;
  if (flag === "false" || flag === "0" || flag === "no") return false;
  return String(env.NODE_ENV || "").toLowerCase() !== "production";
}

function autoMigrateEnabled(env = process.env) {
  const flag = String(env.AUTO_MIGRATE || "").trim().toLowerCase();
  return !(flag === "false" || flag === "0" || flag === "no");
}

// ------------------------------------------------------------------
// Database work
// ------------------------------------------------------------------

function connectionSettings(env = process.env) {
  if (!env.DB_NAME) throw new MigrationError("DB_NAME is not set. Check workway-backend/.env.");
  return {
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    charset: "utf8mb4",
    dateStrings: true,
    ...(env.DB_SSL === "true" ? { ssl: { minVersion: "TLSv1.2" } } : {})
  };
}

async function openConnection(env, log) {
  const settings = connectionSettings(env);
  const database = env.DB_NAME;
  try {
    return await mysql.createConnection({ ...settings, database });
  } catch (error) {
    if (error.errno !== 1049) throw explainConnectionError(error, env); // 1049 = unknown database
  }

  // The database does not exist yet: create it (only ever IF NOT EXISTS) and connect again.
  const safeName = database.replace(/`/g, "");
  let admin;
  try {
    admin = await mysql.createConnection(settings);
    await admin.query(`CREATE DATABASE IF NOT EXISTS \`${safeName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } catch (error) {
    throw explainConnectionError(error, env);
  } finally {
    if (admin) await admin.end().catch(() => {});
  }
  log(`Created database "${safeName}".`);
  return mysql.createConnection({ ...settings, database });
}

function explainConnectionError(error, env) {
  const where = `${env.DB_HOST || "localhost"}:${env.DB_PORT || 3306}`;
  let hint = "";
  if (error.code === "ECONNREFUSED") hint = " Start MySQL in the XAMPP Control Panel.";
  else if (error.code === "ER_ACCESS_DENIED_ERROR") hint = " Check DB_USER and DB_PASSWORD in workway-backend/.env.";
  return new MigrationError(`Cannot connect to the database at ${where}: ${error.message}.${hint}`, { cause: error });
}

const TRACKING_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(190) NOT NULL,
    kind ENUM('BASE','MIGRATION','SEED') NOT NULL,
    checksum CHAR(64) NOT NULL,
    how ENUM('RAN','BASELINE') NOT NULL DEFAULT 'RAN',
    duration_ms INT UNSIGNED NOT NULL DEFAULT 0,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_schema_migrations_name (name)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

async function rowExists(conn, sql) {
  try {
    const [rows] = await conn.query(sql);
    return rows.length > 0;
  } catch (error) {
    return false; // for example the table does not exist yet: the file has not been applied
  }
}

async function loadApplied(conn) {
  const [rows] = await conn.query("SELECT name, checksum, how, applied_at FROM schema_migrations");
  return new Map(rows.map((r) => [r.name, r]));
}

async function record(conn, entry, checksum, how, durationMs) {
  await conn.query(
    "INSERT INTO schema_migrations (name, kind, checksum, how, duration_ms) VALUES (?, ?, ?, ?, ?)",
    [entry.name, entry.kind, checksum, how, Math.min(durationMs, 4294967295)]
  );
}

// Runs the statements of one file. Returns how many "already exists" statements were skipped.
async function executeStatements(conn, entry, statements, log) {
  let skipped = 0;
  for (const statement of statements) {
    if (isDatabaseSwitch(statement)) continue;
    try {
      await conn.query(statement);
    } catch (error) {
      if (ALREADY_EXISTS_ERRNOS.has(error.errno)) {
        skipped += 1;
        log(`  note: ${error.message} (already there, skipped)`);
        continue;
      }
      const snippet = statement.replace(/\s+/g, " ").slice(0, 160);
      throw new MigrationError(
        `${entry.name} failed: ${error.message}\n  Statement: ${snippet}${statement.length > 160 ? "…" : ""}`,
        { file: entry.name, cause: error }
      );
    }
  }
  return skipped;
}

function readStatements(entry) {
  const text = fs.readFileSync(entry.file, "utf8");
  const statements = splitSql(text);
  const bad = findDestructive(statements);
  if (bad) {
    throw new MigrationError(
      `${entry.name} was refused: it contains "${bad.replace(/\s+/g, " ").slice(0, 60)}". ` +
      "Migrations may not drop tables or databases or truncate tables."
    );
  }
  return { text, statements };
}

async function baseTablesExist(conn) {
  return rowExists(conn, "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'");
}

// options: { env, log, baseSchemaFile, migrationsDir, seedsDir, dryRun }
// Returns { applied: [...], baselined: [...], skippedDemo: [...], alreadyDone: n }
async function runMigrations(options = {}) {
  const env = options.env || process.env;
  const log = options.log || ((message) => console.log(`[migrate] ${message}`));
  const baseSchemaFile = options.baseSchemaFile || BASE_SCHEMA_FILE;
  const demo = demoDataEnabled(env);

  // Read and check every file before touching the database, so a bad file stops everything early.
  const files = discoverFiles(options);
  const parsed = new Map();
  for (const entry of files) parsed.set(entry.name, readStatements(entry));

  const result = { applied: [], baselined: [], skippedDemo: [], alreadyDone: 0, warnings: [] };
  const conn = await openConnection(env, log);

  try {
    const [[lock]] = await conn.query("SELECT GET_LOCK(?, 120) AS got", [LOCK_NAME]);
    if (Number(lock.got) !== 1) {
      throw new MigrationError("Another WorkWay process is running migrations on this database. Wait a minute and try again.");
    }

    try {
      await conn.query(TRACKING_TABLE_SQL);
      const applied = await loadApplied(conn);

      // 1. Base tables (new, empty database only).
      if (applied.has(BASE_SCHEMA_NAME)) {
        result.alreadyDone += 1;
      } else {
        const entry = { name: BASE_SCHEMA_NAME, kind: "BASE", file: baseSchemaFile };
        if (await baseTablesExist(conn)) {
          const checksum = fs.existsSync(baseSchemaFile) ? checksumOf(fs.readFileSync(baseSchemaFile, "utf8")) : "unknown".padEnd(64, "0");
          await record(conn, entry, checksum, "BASELINE", 0);
          result.baselined.push(entry.name);
        } else {
          if (!fs.existsSync(baseSchemaFile)) {
            throw new MigrationError(`The database is empty and the base schema file was not found: ${baseSchemaFile}`);
          }
          const { text, statements } = readStatements(entry);
          log(`Creating the base tables from ${path.basename(baseSchemaFile)} …`);
          const started = Date.now();
          await executeStatements(conn, entry, statements, log);
          await conn.query("SET FOREIGN_KEY_CHECKS = 1");
          await record(conn, entry, checksumOf(text), "RAN", Date.now() - started);
          result.applied.push(entry.name);
        }
      }

      // 2. Migrations, then seeds.
      for (const entry of files) {
        const { text, statements } = parsed.get(entry.name);
        const checksum = checksumOf(text);
        const info = FILE_INFO[entry.name] || {};

        const done = applied.get(entry.name);
        if (done) {
          result.alreadyDone += 1;
          if (done.checksum !== checksum) {
            const warning = `${entry.name} was changed after it was applied. It is not run again. Put new changes in a new numbered file.`;
            result.warnings.push(warning);
            log(`WARNING: ${warning}`);
          }
          continue;
        }

        if (info.demo && !demo) {
          result.skippedDemo.push(entry.name);
          continue;
        }

        if (info.check && (await rowExists(conn, info.check))) {
          await record(conn, entry, checksum, "BASELINE", 0);
          result.baselined.push(entry.name);
          log(`${entry.name}: already in the database, recorded.`);
          continue;
        }

        if (options.dryRun) {
          result.applied.push(entry.name);
          continue;
        }

        log(`Running ${entry.name} …`);
        const started = Date.now();
        await executeStatements(conn, entry, statements, log);
        await record(conn, entry, checksum, "RAN", Date.now() - started);
        result.applied.push(entry.name);
        log(`Done ${entry.name} (${Date.now() - started} ms).`);
      }
    } finally {
      await conn.query("SELECT RELEASE_LOCK(?)", [LOCK_NAME]).catch(() => {});
    }
  } finally {
    await conn.end().catch(() => {});
  }

  if (result.skippedDemo.length) {
    log(`Demo data skipped (${result.skippedDemo.map((n) => path.basename(n)).join(", ")}). Set SEED_DEMO_DATA=true to load it.`);
  }
  if (!result.applied.length) {
    log(`Database is up to date (${result.alreadyDone + result.baselined.length} files recorded).`);
  } else {
    log(`Finished: ${result.applied.length} file(s) applied.`);
  }
  return result;
}

// What is done and what is waiting, without changing anything.
async function migrationStatus(options = {}) {
  const env = options.env || process.env;
  const demo = demoDataEnabled(env);
  const files = discoverFiles(options);
  const conn = await openConnection(env, () => {});
  try {
    const [tables] = await conn.query("SHOW TABLES LIKE 'schema_migrations'");
    const applied = tables.length ? await loadApplied(conn) : new Map();
    return files.map((entry) => {
      const done = applied.get(entry.name);
      const info = FILE_INFO[entry.name] || {};
      let state = "pending";
      if (done) state = done.how === "BASELINE" ? "recorded (was already in the database)" : "applied";
      else if (info.demo && !demo) state = "skipped (demo data off)";
      return { name: entry.name, state, applied_at: done ? done.applied_at : null };
    });
  } finally {
    await conn.end().catch(() => {});
  }
}

module.exports = {
  runMigrations,
  migrationStatus,
  discoverFiles,
  splitSql,
  findDestructive,
  isDatabaseSwitch,
  checksumOf,
  normaliseSql,
  demoDataEnabled,
  autoMigrateEnabled,
  MigrationError,
  BASE_SCHEMA_NAME
};

// `npm run migrate` runs the migrations without starting the server; `npm run migrate:status` lists them.
if (require.main === module) {
  require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
  const command = process.argv[2] || "run";
  const task = command === "status"
    ? migrationStatus().then((rows) => rows.forEach((r) => console.log(`${r.state.padEnd(40)} ${r.name}`)))
    : runMigrations();
  task.then(() => process.exit(0)).catch((error) => {
    console.error(`\n[migrate] ${error.message}\n`);
    process.exit(1);
  });
}
