// Job categories and industries. Both are trees in job_categories:
//   job-category (root) -> category -> subcategory
//   industry (root)     -> industry
// Admins manage them in Admin > Categories; nothing here is hard-coded to a profession.

const db = require("../config/database");

const ROOTS = { category: "job-category", industry: "industry" };

async function rootId(kind) {
  const slug = ROOTS[kind];
  const [[row]] = await db.execute("SELECT id FROM job_categories WHERE slug = ?", [slug]);
  if (row) return Number(row.id);
  // A database without the reference seed: create the root on first use.
  await db.execute("INSERT IGNORE INTO job_categories (name, slug) VALUES (?, ?)", [kind === "industry" ? "Industry" : "Job category", slug]);
  return rootId(kind);
}

// Returns [{ id, name, is_active, jobs_count, children: [...] }] for one kind.
async function categoryTree(kind, { includeInactive = false } = {}) {
  const root = await rootId(kind);
  const [rows] = await db.execute(
    `SELECT c.id, c.parent_id, c.name, c.is_active,
            (SELECT COUNT(*) FROM job_category_map m INNER JOIN jobs j ON j.id = m.job_id
              WHERE m.category_id = c.id AND j.deleted_at IS NULL) AS jobs_count
     FROM job_categories c WHERE c.parent_id IS NOT NULL ORDER BY c.name`
  );
  const shape = (row) => ({
    id: Number(row.id),
    name: row.name,
    is_active: Boolean(row.is_active),
    jobs_count: Number(row.jobs_count),
    children: []
  });
  const visible = rows.filter((r) => includeInactive || r.is_active);
  const top = visible.filter((r) => Number(r.parent_id) === root).map(shape);
  const byId = new Map(top.map((c) => [c.id, c]));
  for (const row of visible) {
    const parent = byId.get(Number(row.parent_id));
    if (parent) parent.children.push(shape(row));
  }
  return top;
}

// Finds a category/industry and its position in the tree. Returns null when the id is not of that kind.
async function findInTree(kind, id) {
  const root = await rootId(kind);
  const [[row]] = await db.execute(
    `SELECT c.id, c.name, c.is_active, c.parent_id, p.parent_id AS grandparent_id
     FROM job_categories c INNER JOIN job_categories p ON p.id = c.parent_id WHERE c.id = ?`,
    [id]
  );
  if (!row) return null;
  if (Number(row.parent_id) === root) {
    return { id: Number(row.id), name: row.name, is_active: Boolean(row.is_active), parent_id: null };
  }
  if (kind === "category" && Number(row.grandparent_id) === root) {
    return { id: Number(row.id), name: row.name, is_active: Boolean(row.is_active), parent_id: Number(row.parent_id) };
  }
  return null;
}

// Categories the person follows, plus the category of their career goal.
async function preferredCategoryIds(userId) {
  const [rows] = await db.execute(
    `SELECT category_id FROM user_interest_categories WHERE user_id = ?
     UNION
     SELECT c.category_id FROM user_career_goals g INNER JOIN careers c ON c.id = g.career_id
      WHERE g.user_id = ? AND c.category_id IS NOT NULL`,
    [userId, userId]
  );
  return rows.map((r) => Number(r.category_id));
}

module.exports = { categoryTree, findInTree, rootId, preferredCategoryIds };
