// Profile features shown on the Figma "Set Up Your Profile" screen that had no API:
// profile photo, CV / resume, languages, addresses, and the catalogues their
// dropdowns need (languages, divisions, districts, areas, employment types).
//
// Mounted at /api. Authentication is applied per route so requests meant for other
// /api routers are not authenticated twice.

const express = require("express");
const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const {
  FILE_RULES,
  sniffFileType,
  singleUpload,
  saveUserFile,
  deleteStoredFile,
  readStoredFile
} = require("../utils/fileStorage");
const {
  validateFields,
  sendValidationError,
  toPositiveInt
} = require("../utils/validation");

const router = express.Router();

const LANGUAGE_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "FLUENT", "NATIVE"];

const serverError = (res, message, error, label) => {
  console.error(`${label}:`, error.message);
  return res.status(500).json({ success: false, message });
};

// Keeps a download/inline filename header-safe.
const safeFileName = (name, fallback) =>
  (String(name || fallback).replace(/[^\w.\- ()]/g, "_").slice(0, 120) || fallback);


// ==========================================
// PROFILE PHOTO
// ==========================================

// POST /api/profile/photo  (multipart/form-data, field "photo", JPG/PNG up to 2 MB)
router.post(
  "/profile/photo",
  authMiddleware,
  singleUpload("photo", "photo"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "Choose a photo to upload." });
      }

      const type = sniffFileType(req.file.buffer);

      if (!type || !["jpg", "png"].includes(type.ext)) {
        return res.status(400).json({
          success: false,
          message: `${FILE_RULES.photo.label} must be a ${FILE_RULES.photo.allowed} image.`
        });
      }

      const userId = req.user.id;
      const storedPath = await saveUserFile(userId, "photo", req.file.buffer, type.ext);

      const [rows] = await db.execute(
        "SELECT profile_photo_path FROM job_seeker_profiles WHERE user_id = ? LIMIT 1",
        [userId]
      );
      const previousPath = rows[0] ? rows[0].profile_photo_path : null;

      try {
        await db.execute(
          `INSERT INTO job_seeker_profiles (user_id, profile_photo_path)
           VALUES (?, ?)
           ON DUPLICATE KEY UPDATE profile_photo_path = VALUES(profile_photo_path), updated_at = NOW()`,
          [userId, storedPath]
        );
      } catch (error) {
        await deleteStoredFile(storedPath);
        throw error;
      }

      if (previousPath && previousPath !== storedPath) {
        await deleteStoredFile(previousPath);
      }

      return res.status(200).json({
        success: true,
        message: "Profile photo saved.",
        photo: { mime_type: type.mime, file_size: req.file.size }
      });
    } catch (error) {
      return serverError(res, "Unable to save profile photo.", error, "Upload photo error");
    }
  }
);

// GET /api/profile/photo  -> the image bytes (404 when the user has no photo)
router.get("/profile/photo", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT profile_photo_path FROM job_seeker_profiles WHERE user_id = ? LIMIT 1",
      [req.user.id]
    );

    const storedPath = rows[0] ? rows[0].profile_photo_path : null;
    const buffer = storedPath ? await readStoredFile(storedPath) : null;

    if (!buffer) {
      return res.status(404).json({ success: false, message: "No profile photo uploaded." });
    }

    const type = sniffFileType(buffer);
    res.set("Content-Type", type ? type.mime : "application/octet-stream");
    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    return res.send(buffer);
  } catch (error) {
    return serverError(res, "Unable to load profile photo.", error, "Get photo error");
  }
});


// ==========================================
// CV / RESUME
// ==========================================

async function getCurrentCv(userId, executor = db) {
  const [rows] = await executor.execute(
    `SELECT
       d.id AS document_id,
       d.original_filename,
       d.storage_path,
       d.mime_type,
       d.file_size,
       d.uploaded_at,
       v.id AS cv_version_id,
       v.version_number
     FROM user_documents d
     LEFT JOIN cv_versions v ON v.document_id = d.id
     WHERE d.user_id = ? AND d.document_type = 'CV' AND d.deleted_at IS NULL
     ORDER BY d.id DESC
     LIMIT 1`,
    [userId]
  );

  return rows[0] || null;
}

const publicCv = (cv) =>
  cv
    ? {
      document_id: cv.document_id,
      cv_version_id: cv.cv_version_id,
      version_number: cv.version_number,
      file_name: cv.original_filename,
      mime_type: cv.mime_type,
      file_size: Number(cv.file_size),
      uploaded_at: cv.uploaded_at
    }
    : null;

// GET /api/profile/cv -> metadata for the CV card (name, size, upload date)
router.get("/profile/cv", authMiddleware, async (req, res) => {
  try {
    const cv = await getCurrentCv(req.user.id);
    return res.json({ success: true, cv: publicCv(cv) });
  } catch (error) {
    return serverError(res, "Unable to load CV.", error, "Get CV error");
  }
});

// POST /api/profile/cv  (multipart/form-data, field "cv", PDF up to 5 MB)
// Uploads the first CV or replaces the current one (a new version is recorded).
router.post("/profile/cv", authMiddleware, singleUpload("cv", "cv"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Choose a PDF file to upload." });
  }

  const type = sniffFileType(req.file.buffer);

  if (!type || type.ext !== "pdf") {
    return res.status(400).json({ success: false, message: "CV must be a PDF file." });
  }

  const userId = req.user.id;
  const originalName = safeFileName(req.file.originalname, "CV.pdf");
  let storedPath;
  let connection;

  try {
    storedPath = await saveUserFile(userId, "cv", req.file.buffer, "pdf");

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [previous] = await connection.execute(
      `SELECT id, storage_path FROM user_documents
       WHERE user_id = ? AND document_type = 'CV' AND deleted_at IS NULL
       FOR UPDATE`,
      [userId]
    );

    if (previous.length > 0) {
      await connection.execute(
        `UPDATE user_documents SET deleted_at = NOW()
         WHERE user_id = ? AND document_type = 'CV' AND deleted_at IS NULL`,
        [userId]
      );
    }

    const [documentResult] = await connection.execute(
      `INSERT INTO user_documents
         (user_id, document_type, original_filename, storage_path, mime_type, file_size, visibility)
       VALUES (?, 'CV', ?, ?, 'application/pdf', ?, 'PRIVATE')`,
      [userId, originalName, storedPath, req.file.size]
    );

    const [versionRows] = await connection.execute(
      "SELECT COALESCE(MAX(version_number), 0) AS last_version FROM cv_versions WHERE user_id = ? FOR UPDATE",
      [userId]
    );
    const versionNumber = Number(versionRows[0].last_version) + 1;

    await connection.execute(
      `INSERT INTO cv_versions (user_id, document_id, version_number, version_note)
       VALUES (?, ?, ?, ?)`,
      [userId, documentResult.insertId, versionNumber, previous.length > 0 ? "Replaced CV" : "First upload"]
    );

    await connection.commit();

    // Old files are no longer reachable through the API; remove them from disk.
    for (const row of previous) {
      await deleteStoredFile(row.storage_path);
    }

    const cv = await getCurrentCv(userId);

    return res.status(201).json({
      success: true,
      message: previous.length > 0 ? "CV replaced." : "CV uploaded.",
      cv: publicCv(cv)
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("CV upload rollback error:", rollbackError.message);
      }
    }
    if (storedPath) await deleteStoredFile(storedPath);
    return serverError(res, "Unable to save CV.", error, "Upload CV error");
  } finally {
    if (connection) connection.release();
  }
});

// GET /api/profile/cv/file -> the PDF itself (the "View" button)
router.get("/profile/cv/file", authMiddleware, async (req, res) => {
  try {
    const cv = await getCurrentCv(req.user.id);
    const buffer = cv ? await readStoredFile(cv.storage_path) : null;

    if (!buffer) {
      return res.status(404).json({ success: false, message: "No CV uploaded." });
    }

    res.set("Content-Type", "application/pdf");
    res.set("Content-Disposition", `inline; filename="${safeFileName(cv.original_filename, "CV.pdf")}"`);
    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    return res.send(buffer);
  } catch (error) {
    return serverError(res, "Unable to load CV.", error, "Get CV file error");
  }
});


// DELETE /api/profile/cv -> removes the current CV (the "Delete" button).
// The record is soft-deleted (history in cv_versions stays) and the stored file is removed from disk.
router.delete("/profile/cv", authMiddleware, async (req, res) => {
  try {
    const cv = await getCurrentCv(req.user.id);

    if (!cv) {
      return res.status(404).json({ success: false, message: "No CV uploaded." });
    }

    await db.execute(
      "UPDATE user_documents SET deleted_at = NOW() WHERE user_id = ? AND document_type = 'CV' AND deleted_at IS NULL",
      [req.user.id]
    );
    await deleteStoredFile(cv.storage_path);

    return res.json({ success: true, message: "CV deleted.", cv: null });
  } catch (error) {
    return serverError(res, "Unable to delete CV.", error, "Delete CV error");
  }
});


// ==========================================
// LANGUAGES
// ==========================================

// GET /api/languages/catalog -> options for "Select a language"
router.get("/languages/catalog", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT id, name FROM languages ORDER BY name ASC");
    return res.json({ success: true, languages: rows, proficiency_levels: LANGUAGE_LEVELS });
  } catch (error) {
    return serverError(res, "Unable to load languages.", error, "Language catalog error");
  }
});

// GET /api/languages -> the user's languages
router.get("/languages", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT ul.language_id, l.name, ul.proficiency
       FROM user_languages ul
       INNER JOIN languages l ON l.id = ul.language_id
       WHERE ul.user_id = ?
       ORDER BY FIELD(ul.proficiency, 'NATIVE','FLUENT','ADVANCED','INTERMEDIATE','BEGINNER'), l.name`,
      [req.user.id]
    );
    return res.json({ success: true, languages: rows });
  } catch (error) {
    return serverError(res, "Unable to load your languages.", error, "Get languages error");
  }
});

async function saveLanguage(req, res, languageId, isUpdate) {
  const { errors, values } = validateFields(
    req.body,
    { proficiency: { type: "enum", values: LANGUAGE_LEVELS, required: true } },
    { partial: false }
  );

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  const [languages] = await db.execute("SELECT id, name FROM languages WHERE id = ? LIMIT 1", [languageId]);

  if (languages.length === 0) {
    return res.status(404).json({ success: false, message: "Language not found." });
  }

  if (isUpdate) {
    const [result] = await db.execute(
      "UPDATE user_languages SET proficiency = ? WHERE user_id = ? AND language_id = ?",
      [values.proficiency, req.user.id, languageId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Language not in your profile." });
    }
  } else {
    await db.execute(
      `INSERT INTO user_languages (user_id, language_id, proficiency)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE proficiency = VALUES(proficiency)`,
      [req.user.id, languageId, values.proficiency]
    );
  }

  return res.status(isUpdate ? 200 : 201).json({
    success: true,
    message: "Language saved.",
    language: { language_id: languageId, name: languages[0].name, proficiency: values.proficiency }
  });
}

// POST /api/languages { language_id, proficiency } -> add (or update if already added)
router.post("/languages", authMiddleware, async (req, res) => {
  try {
    const languageId = toPositiveInt(req.body && req.body.language_id);
    if (!languageId) {
      return res.status(400).json({ success: false, message: "A valid language_id is required." });
    }
    return await saveLanguage(req, res, languageId, false);
  } catch (error) {
    return serverError(res, "Unable to save language.", error, "Add language error");
  }
});

// PUT /api/languages/:languageId { proficiency }
router.put("/languages/:languageId", authMiddleware, async (req, res) => {
  try {
    const languageId = toPositiveInt(req.params.languageId);
    if (!languageId) {
      return res.status(400).json({ success: false, message: "Invalid language ID." });
    }
    return await saveLanguage(req, res, languageId, true);
  } catch (error) {
    return serverError(res, "Unable to save language.", error, "Update language error");
  }
});

// DELETE /api/languages/:languageId
router.delete("/languages/:languageId", authMiddleware, async (req, res) => {
  try {
    const languageId = toPositiveInt(req.params.languageId);
    if (!languageId) {
      return res.status(400).json({ success: false, message: "Invalid language ID." });
    }

    const [result] = await db.execute(
      "DELETE FROM user_languages WHERE user_id = ? AND language_id = ?",
      [req.user.id, languageId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Language not in your profile." });
    }

    return res.json({ success: true, message: "Language removed." });
  } catch (error) {
    return serverError(res, "Unable to remove language.", error, "Delete language error");
  }
});


// ==========================================
// ADDRESSES (Current and Permanent; one of each)
// ==========================================

const ADDRESS_RULES = {
  address_type: { type: "enum", values: ["CURRENT", "PERMANENT"], required: true },
  address_line: { type: "string", max: 255 },
  division_id: { type: "int" },
  district_id: { type: "int" },
  area_id: { type: "int" },
  postal_code: { type: "string", max: 20 },
  is_primary: { type: "bool" }
};

const ADDRESS_SELECT = `
  SELECT
    a.id,
    a.address_type,
    a.address_line,
    a.postal_code,
    a.is_primary,
    a.area_id,
    ar.name AS area_name,
    COALESCE(a.district_id, ar.district_id) AS district_id,
    di.name AS district_name,
    dv.id AS division_id,
    dv.name AS division_name,
    a.created_at
  FROM user_addresses a
  LEFT JOIN areas ar ON ar.id = a.area_id
  LEFT JOIN districts di ON di.id = COALESCE(a.district_id, ar.district_id)
  LEFT JOIN divisions dv ON dv.id = di.division_id`;

// Checks that division -> district -> area belong together and returns the
// district to store.
async function resolveLocation(values, existing = {}) {
  const areaId = values.area_id !== undefined ? values.area_id : existing.area_id;
  let districtId = values.district_id !== undefined ? values.district_id : existing.district_id;
  const divisionId = values.division_id;

  if (areaId) {
    const [areas] = await db.execute("SELECT id, district_id FROM areas WHERE id = ? LIMIT 1", [areaId]);
    if (areas.length === 0) return { error: "Area not found." };
    if (districtId && Number(areas[0].district_id) !== Number(districtId)) {
      return { error: "Area does not belong to the selected district." };
    }
    districtId = areas[0].district_id;
  }

  if (districtId) {
    const [districts] = await db.execute("SELECT id, division_id FROM districts WHERE id = ? LIMIT 1", [districtId]);
    if (districts.length === 0) return { error: "District not found." };
    if (divisionId && Number(districts[0].division_id) !== Number(divisionId)) {
      return { error: "District does not belong to the selected division." };
    }
  } else if (divisionId) {
    return { error: "Select a district for this division." };
  }

  return { districtId: districtId || null, areaId: areaId || null };
}

// GET /api/addresses
router.get("/addresses", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `${ADDRESS_SELECT} WHERE a.user_id = ? ORDER BY a.is_primary DESC, a.address_type ASC`,
      [req.user.id]
    );
    return res.json({ success: true, addresses: rows });
  } catch (error) {
    return serverError(res, "Unable to load addresses.", error, "Get addresses error");
  }
});

// POST /api/addresses
router.post("/addresses", authMiddleware, async (req, res) => {
  let connection;
  try {
    const { errors, values } = validateFields(req.body, ADDRESS_RULES, { partial: false });
    if (errors.length > 0) return sendValidationError(res, errors);

    if (!values.address_line && !values.district_id && !values.area_id) {
      return res.status(400).json({ success: false, message: "Enter the address line or choose a district." });
    }

    const location = await resolveLocation(values);
    if (location.error) return res.status(400).json({ success: false, message: location.error });

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [existing] = await connection.execute(
      "SELECT id, address_type FROM user_addresses WHERE user_id = ? FOR UPDATE",
      [req.user.id]
    );

    if (existing.some((row) => row.address_type === values.address_type)) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `You already have a ${values.address_type.toLowerCase()} address. Edit it instead.`
      });
    }

    // The first address becomes primary automatically.
    const isPrimary = existing.length === 0 ? 1 : values.is_primary === 1 ? 1 : 0;

    if (isPrimary) {
      await connection.execute("UPDATE user_addresses SET is_primary = 0 WHERE user_id = ?", [req.user.id]);
    }

    const [result] = await connection.execute(
      `INSERT INTO user_addresses
         (user_id, address_type, address_line, district_id, area_id, postal_code, is_primary)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        values.address_type,
        values.address_line ?? null,
        location.districtId,
        location.areaId,
        values.postal_code ?? null,
        isPrimary
      ]
    );

    await connection.commit();

    const [rows] = await db.execute(`${ADDRESS_SELECT} WHERE a.id = ?`, [result.insertId]);
    return res.status(201).json({ success: true, message: "Address saved.", address: rows[0] });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch { /* already closed */ }
    }
    return serverError(res, "Unable to save address.", error, "Add address error");
  } finally {
    if (connection) connection.release();
  }
});

// PUT /api/addresses/:id
router.put("/addresses/:id", authMiddleware, async (req, res) => {
  let connection;
  try {
    const addressId = toPositiveInt(req.params.id);
    if (!addressId) return res.status(400).json({ success: false, message: "Invalid address ID." });

    const { errors, values } = validateFields(req.body, ADDRESS_RULES, { partial: true });
    if (errors.length > 0) return sendValidationError(res, errors);

    const [existingRows] = await db.execute(
      "SELECT * FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1",
      [addressId, req.user.id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: "Address not found." });
    }
    const existing = existingRows[0];

    const location = await resolveLocation(values, existing);
    if (location.error) return res.status(400).json({ success: false, message: location.error });

    connection = await db.getConnection();
    await connection.beginTransaction();

    if (values.address_type && values.address_type !== existing.address_type) {
      const [clash] = await connection.execute(
        "SELECT id FROM user_addresses WHERE user_id = ? AND address_type = ? AND id <> ? LIMIT 1",
        [req.user.id, values.address_type, addressId]
      );
      if (clash.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: `You already have a ${values.address_type.toLowerCase()} address.`
        });
      }
    }

    if (values.is_primary === 1) {
      await connection.execute("UPDATE user_addresses SET is_primary = 0 WHERE user_id = ?", [req.user.id]);
    }

    await connection.execute(
      `UPDATE user_addresses
       SET address_type = ?, address_line = ?, district_id = ?, area_id = ?, postal_code = ?, is_primary = ?
       WHERE id = ? AND user_id = ?`,
      [
        values.address_type ?? existing.address_type,
        values.address_line !== undefined ? values.address_line : existing.address_line,
        location.districtId,
        location.areaId,
        values.postal_code !== undefined ? values.postal_code : existing.postal_code,
        values.is_primary !== undefined ? values.is_primary : existing.is_primary,
        addressId,
        req.user.id
      ]
    );

    await connection.commit();

    const [rows] = await db.execute(`${ADDRESS_SELECT} WHERE a.id = ?`, [addressId]);
    return res.json({ success: true, message: "Address updated.", address: rows[0] });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch { /* already closed */ }
    }
    return serverError(res, "Unable to update address.", error, "Update address error");
  } finally {
    if (connection) connection.release();
  }
});

// DELETE /api/addresses/:id  (if the primary address is removed, the other one becomes primary)
router.delete("/addresses/:id", authMiddleware, async (req, res) => {
  try {
    const addressId = toPositiveInt(req.params.id);
    if (!addressId) return res.status(400).json({ success: false, message: "Invalid address ID." });

    const [rows] = await db.execute(
      "SELECT is_primary FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1",
      [addressId, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Address not found." });
    }

    await db.execute("DELETE FROM user_addresses WHERE id = ? AND user_id = ?", [addressId, req.user.id]);

    if (rows[0].is_primary) {
      await db.execute(
        "UPDATE user_addresses SET is_primary = 1 WHERE user_id = ? ORDER BY id ASC LIMIT 1",
        [req.user.id]
      );
    }

    return res.json({ success: true, message: "Address removed." });
  } catch (error) {
    return serverError(res, "Unable to remove address.", error, "Delete address error");
  }
});


// ==========================================
// LOCATION AND EMPLOYMENT-TYPE CATALOGUES
// ==========================================

router.get("/locations/divisions", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT id, name FROM divisions ORDER BY name ASC");
    return res.json({ success: true, divisions: rows });
  } catch (error) {
    return serverError(res, "Unable to load divisions.", error, "Divisions error");
  }
});

// GET /api/locations/districts?division_id=3
router.get("/locations/districts", authMiddleware, async (req, res) => {
  try {
    const divisionId = toPositiveInt(req.query.division_id);
    if (!divisionId) {
      return res.status(400).json({ success: false, message: "A valid division_id is required." });
    }
    const [rows] = await db.execute(
      "SELECT id, division_id, name FROM districts WHERE division_id = ? ORDER BY name ASC",
      [divisionId]
    );
    return res.json({ success: true, districts: rows });
  } catch (error) {
    return serverError(res, "Unable to load districts.", error, "Districts error");
  }
});

// GET /api/locations/areas?district_id=12
router.get("/locations/areas", authMiddleware, async (req, res) => {
  try {
    const districtId = toPositiveInt(req.query.district_id);
    if (!districtId) {
      return res.status(400).json({ success: false, message: "A valid district_id is required." });
    }
    const [rows] = await db.execute(
      "SELECT id, district_id, name FROM areas WHERE district_id = ? ORDER BY name ASC",
      [districtId]
    );
    return res.json({ success: true, areas: rows });
  } catch (error) {
    return serverError(res, "Unable to load areas.", error, "Areas error");
  }
});

// GET /api/employment-types -> options for the Work experience "Employment type" select
router.get("/employment-types", authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT id, name FROM employment_types ORDER BY id ASC");
    return res.json({ success: true, employment_types: rows });
  } catch (error) {
    return serverError(res, "Unable to load employment types.", error, "Employment types error");
  }
});

module.exports = router;
module.exports.getCurrentCv = getCurrentCv;
