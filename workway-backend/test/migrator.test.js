// Tests for the automatic migration runner (database/migrate.js).
//
// The first group needs no database. The second group needs MySQL/MariaDB and an account that may
// create databases (XAMPP's root, or the sandbox user); it runs only when WORKWAY_MIGRATION_TEST=1.
// It creates its own scratch databases (workway_migtest_*) and drops only those.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const mysql = require("mysql2/promise");

const {
  runMigrations, discoverFiles, splitSql, findDestructive, isDatabaseSwitch,
  checksumOf, demoDataEnabled, autoMigrateEnabled, MigrationError
} = require("../database/migrate");

// ------------------------------------------------------------------
// No database needed
// ------------------------------------------------------------------

test("splitSql splits on semicolons but not inside strings, quotes or comments", () => {
  const statements = splitSql(`
    -- a comment; with a semicolon
    CREATE TABLE a (id INT);   # another; comment
    INSERT INTO a VALUES (1), (2);
    /* block; comment */
    INSERT INTO t (note) VALUES ('semi; colon'), ('it''s fine'), ('back\\'slash; ok');
    SELECT "double; quoted", \`back;tick\`;
    SELECT 1
  `);
  assert.deepEqual(statements, [
    "CREATE TABLE a (id INT)",
    "INSERT INTO a VALUES (1), (2)",
    "INSERT INTO t (note) VALUES ('semi; colon'), ('it''s fine'), ('back\\'slash; ok')",
    'SELECT "double; quoted", `back;tick`',
    "SELECT 1"
  ]);
});

test("splitSql handles a BOM, Windows line endings and keeps executable /*! */ comments", () => {
  const statements = splitSql("\uFEFFSET NAMES utf8mb4;\r\n/*!40101 SET x = 1 */;\r\nSELECT 2;\r\n");
  assert.deepEqual(statements, ["SET NAMES utf8mb4", "/*!40101 SET x = 1 */", "SELECT 2"]);
});

test("splitSql rejects unterminated quotes and DELIMITER blocks", () => {
  assert.throws(() => splitSql("SELECT 'oops;"), MigrationError);
  assert.throws(() => splitSql("DELIMITER $$\nSELECT 1$$\nDELIMITER ;"), /DELIMITER/);
});

test("destructive statements are found, harmless text is not", () => {
  assert.ok(findDestructive(["CREATE TABLE a (id INT)", "DROP TABLE a"]));
  assert.ok(findDestructive(["drop   database workway"]));
  assert.ok(findDestructive(["DROP SCHEMA workway"]));
  assert.ok(findDestructive(["TRUNCATE TABLE users"]));
  assert.equal(findDestructive(["ALTER TABLE a DROP COLUMN b", "DELETE FROM a WHERE id = 1", "INSERT INTO a VALUES ('DROP TABLE x')"]), null);
});

test("USE and CREATE DATABASE lines are recognised so they can be ignored", () => {
  assert.ok(isDatabaseSwitch("USE workway"));
  assert.ok(isDatabaseSwitch("create database if not exists workway"));
  assert.ok(!isDatabaseSwitch("CREATE TABLE users (id INT)"));
});

test("checksum is the same on Windows and Linux line endings and with or without a BOM", () => {
  assert.equal(checksumOf("A\nB\n"), checksumOf("\uFEFFA\r\nB\r\n"));
  assert.notEqual(checksumOf("A\n"), checksumOf("B\n"));
});

test("every migration and seed file in the repository is found, in order", () => {
  const files = discoverFiles().map((f) => f.name);
  const migrations = files.filter((f) => f.startsWith("migrations/"));
  const seeds = files.filter((f) => f.startsWith("seeds/"));
  assert.equal(migrations.length, fs.readdirSync(path.join(__dirname, "..", "database", "migrations")).filter((f) => f.endsWith(".sql")).length);
  assert.equal(seeds.length, fs.readdirSync(path.join(__dirname, "..", "database", "seeds")).filter((f) => f.endsWith(".sql")).length);
  assert.deepEqual(migrations, [...migrations].sort());
  assert.deepEqual(seeds, [...seeds].sort());
  // Migrations always run before seeds.
  assert.equal(files.indexOf(seeds[0]) > files.indexOf(migrations[migrations.length - 1]), true);
  assert.ok(migrations.includes("migrations/005_notification_dismissed.sql"));
  assert.ok(seeds.includes("seeds/004_demo_jobs.sql"));
});

test("two files with the same number are an error, and numbers sort numerically", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wwmig-"));
  try {
    for (const name of ["002_b.sql", "010_c.sql", "009_a.sql"]) fs.writeFileSync(path.join(dir, name), "SELECT 1;");
    assert.deepEqual(discoverFiles({ migrationsDir: dir, seedsDir: dir + "-none" }).map((f) => path.basename(f.name)), ["002_b.sql", "009_a.sql", "010_c.sql"]);
    fs.writeFileSync(path.join(dir, "009_other.sql"), "SELECT 1;");
    assert.throws(() => discoverFiles({ migrationsDir: dir, seedsDir: dir + "-none" }), /number 009/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("demo data is on by default, off in production, and the flag wins", () => {
  assert.equal(demoDataEnabled({}), true);
  assert.equal(demoDataEnabled({ NODE_ENV: "development" }), true);
  assert.equal(demoDataEnabled({ NODE_ENV: "production" }), false);
  assert.equal(demoDataEnabled({ NODE_ENV: "production", SEED_DEMO_DATA: "true" }), true);
  assert.equal(demoDataEnabled({ SEED_DEMO_DATA: "false" }), false);
  assert.equal(autoMigrateEnabled({}), true);
  assert.equal(autoMigrateEnabled({ AUTO_MIGRATE: "false" }), false);
});

test("a destructive file is refused before the database is even contacted", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wwmig-"));
  try {
    fs.writeFileSync(path.join(dir, "001_bad.sql"), "DROP TABLE users;");
    await assert.rejects(
      runMigrations({ migrationsDir: dir, seedsDir: dir + "-none", env: { DB_HOST: "127.0.0.1", DB_PORT: "1", DB_NAME: "x" }, log: () => {} }),
      /refused/
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ------------------------------------------------------------------
// Needs a database (WORKWAY_MIGRATION_TEST=1)
// ------------------------------------------------------------------

const dbEnabled = process.env.WORKWAY_MIGRATION_TEST === "1";

test("runs once, recognises hand-built databases, keeps data and stops on errors (MariaDB)", { skip: !dbEnabled }, async () => {
  const settings = { host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD };
  const scratch = [];
  const newName = () => {
    const name = `workway_migtest_${crypto.randomBytes(4).toString("hex")}`;
    scratch.push(name);
    return name;
  };
  const envFor = (name) => ({ ...process.env, DB_NAME: name, SEED_DEMO_DATA: "true" });
  const quiet = () => {};
  const open = (name) => mysql.createConnection({ ...settings, database: name });

  try {
    // 1. Empty database: it is created, every file runs once, a second run does nothing.
    const fresh = newName();
    const first = await runMigrations({ env: envFor(fresh), log: quiet });
    const expected = discoverFiles().length + 1; // + the base schema
    assert.equal(first.applied.length, expected);
    const second = await runMigrations({ env: envFor(fresh), log: quiet });
    assert.equal(second.applied.length, 0);
    assert.equal(second.baselined.length, 0);

    let conn = await open(fresh);
    const [[tracked]] = await conn.query("SELECT COUNT(*) AS n FROM schema_migrations");
    assert.equal(Number(tracked.n), expected);
    const [[jobs]] = await conn.query("SELECT COUNT(*) AS n FROM jobs");
    assert.ok(Number(jobs.n) >= 8, "demo jobs were loaded");
    const [[col]] = await conn.query(
      "SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'dismissed_at'"
    );
    assert.equal(Number(col.n), 1, "migration 005 was applied");

    // 2. A database that was set up by hand (no tracking table) is recognised, not changed.
    await conn.query("INSERT INTO users (full_name, email, password_hash) VALUES ('Keep Me', 'keep.me@example.com', 'x')");
    await conn.query("DROP TABLE schema_migrations");
    await conn.end();
    const adopted = await runMigrations({ env: envFor(fresh), log: quiet });
    assert.equal(adopted.applied.length, 0, "nothing is run again");
    assert.equal(adopted.baselined.length, expected, "everything is recorded as already applied");
    conn = await open(fresh);
    const [[kept]] = await conn.query("SELECT COUNT(*) AS n FROM users WHERE email = 'keep.me@example.com'");
    assert.equal(Number(kept.n), 1, "user data is untouched");
    await conn.end();

    // 3. A failing migration stops the run, is not recorded, and is retried (not duplicated) once fixed.
    const failing = newName();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wwmig-"));
    try {
      fs.writeFileSync(path.join(dir, "001_ok.sql"), "USE some_other_database;\nCREATE TABLE ok_one (id INT);");
      fs.writeFileSync(path.join(dir, "002_bad.sql"), "CREATE TABLE half_done (id INT);\nINSERT INTO no_such_table VALUES (1);");
      const options = { env: envFor(failing), migrationsDir: dir, seedsDir: dir + "-none", log: quiet };
      await assert.rejects(runMigrations(options), (error) => error instanceof MigrationError && /002_bad\.sql failed/.test(error.message));

      conn = await open(failing);
      const [recorded] = await conn.query("SELECT name FROM schema_migrations WHERE name LIKE 'migrations/%'");
      assert.deepEqual(recorded.map((r) => r.name), ["migrations/001_ok.sql"], "only the good file is recorded");
      const [[switched]] = await conn.query("SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ok_one'");
      assert.equal(Number(switched.n), 1, "USE inside a file does not move the migration to another database");
      await conn.end();

      fs.writeFileSync(path.join(dir, "002_bad.sql"), "CREATE TABLE half_done (id INT);\nCREATE TABLE finished (id INT);");
      const retry = await runMigrations(options);
      assert.deepEqual(retry.applied, ["migrations/002_bad.sql"], "the repaired file runs, the good one is not repeated");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }

    // 4. Two processes starting together: one migrates, the other waits and finds nothing to do.
    const racing = newName();
    const results = await Promise.all([
      runMigrations({ env: envFor(racing), log: quiet }),
      runMigrations({ env: envFor(racing), log: quiet })
    ]);
    const counts = results.map((r) => r.applied.length).sort((a, b) => a - b);
    assert.deepEqual(counts, [0, expected]);
  } finally {
    const admin = await mysql.createConnection(settings);
    for (const name of scratch) {
      if (name.startsWith("workway_migtest_")) await admin.query(`DROP DATABASE IF EXISTS \`${name}\``);
    }
    await admin.end();
  }
});
