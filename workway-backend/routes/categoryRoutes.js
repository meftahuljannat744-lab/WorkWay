// GET /api/categories                 - active categories (with subcategories) and industries
// GET/PUT /api/interest-categories    - the fields the job seeker is interested in

const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const { categoryTree, findInTree } = require("../services/categoryService");

const router = express.Router();
const MAX_INTERESTS = 10;

const fail = (res, message, error) => {
  console.error("Category error:", error.message);
  return res.status(500).json({ success: false, message });
};

async function interestsOf(userId) {
  const [rows] = await db.execute(
    `SELECT c.id, c.name FROM user_interest_categories u INNER JOIN job_categories c ON c.id = u.category_id
     WHERE u.user_id = ? ORDER BY c.name`,
    [userId]
  );
  return rows.map((r) => ({ id: Number(r.id), name: r.name }));
}

router.get("/categories", authMiddleware, async (req, res) => {
  try {
    const [categories, industries] = await Promise.all([categoryTree("category"), categoryTree("industry")]);
    return res.json({ success: true, categories, industries });
  } catch (error) {
    return fail(res, "Unable to load categories.", error);
  }
});

router.get("/interest-categories", authMiddleware, async (req, res) => {
  try {
    return res.json({ success: true, interests: await interestsOf(req.user.id) });
  } catch (error) {
    return fail(res, "Unable to load your interests.", error);
  }
});

router.put("/interest-categories", authMiddleware, async (req, res) => {
  const list = req.body && req.body.category_ids;
  if (!Array.isArray(list) || list.length > MAX_INTERESTS || !list.every((id) => Number.isInteger(id) && id > 0)) {
    return res.status(400).json({ success: false, message: `Choose up to ${MAX_INTERESTS} fields.` });
  }
  const ids = [...new Set(list)];
  try {
    for (const id of ids) {
      const category = await findInTree("category", id);
      if (!category || !category.is_active) {
        return res.status(400).json({ success: false, message: "One of the chosen fields is not available." });
      }
    }
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute("DELETE FROM user_interest_categories WHERE user_id = ?", [req.user.id]);
      for (const id of ids) {
        await connection.execute("INSERT INTO user_interest_categories (user_id, category_id) VALUES (?, ?)", [req.user.id, id]);
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return res.json({ success: true, message: "Your interests were saved.", interests: await interestsOf(req.user.id) });
  } catch (error) {
    return fail(res, "Unable to save your interests.", error);
  }
});

module.exports = router;
