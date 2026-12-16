// Local file storage for profile photos and CVs.
// Files are kept outside the web root and are only served through authenticated routes.

const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads")
);

const MB = 1024 * 1024;

const FILE_RULES = {
  photo: {
    maxBytes: 2 * MB,
    folder: "photos",
    label: "Profile photo",
    allowed: "JPG or PNG"
  },
  cv: {
    maxBytes: 5 * MB,
    folder: "cvs",
    label: "CV",
    allowed: "PDF"
  }
};

// Detects the real file type from its first bytes instead of trusting the
// filename or the browser-provided MIME type.
function sniffFileType(buffer) {
  if (!buffer || buffer.length < 8) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  if (buffer.slice(0, 5).toString("latin1") === "%PDF-") {
    return { ext: "pdf", mime: "application/pdf" };
  }

  return null;
}

// Multer middleware that keeps one file in memory so it can be validated before saving.
function singleUpload(fieldName, kind) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: FILE_RULES[kind].maxBytes, files: 1 }
  }).single(fieldName);

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (!error) return next();

      if (error instanceof multer.MulterError) {
        const message = error.code === "LIMIT_FILE_SIZE"
          ? `${FILE_RULES[kind].label} must be ${FILE_RULES[kind].maxBytes / MB} MB or smaller.`
          : error.code === "LIMIT_UNEXPECTED_FILE"
            ? `Upload the file in the "${fieldName}" form field.`
            : "Invalid file upload.";

        return res.status(400).json({ success: false, message });
      }

      return next(error);
    });
  };
}

async function saveUserFile(userId, kind, buffer, ext) {
  const folder = path.join(UPLOAD_ROOT, FILE_RULES[kind].folder, String(userId));
  await fs.mkdir(folder, { recursive: true });

  const fileName = `${Date.now()}-${crypto.randomBytes(12).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(folder, fileName), buffer, { mode: 0o640 });

  // Stored path is relative to UPLOAD_ROOT so the folder can be moved.
  return path.posix.join(FILE_RULES[kind].folder, String(userId), fileName);
}

// Resolves a stored relative path and refuses anything outside UPLOAD_ROOT.
function resolveStoredPath(storedPath) {
  if (typeof storedPath !== "string" || !storedPath) return null;

  const absolute = path.resolve(UPLOAD_ROOT, storedPath);
  if (!absolute.startsWith(UPLOAD_ROOT + path.sep)) return null;

  return absolute;
}

async function deleteStoredFile(storedPath) {
  const absolute = resolveStoredPath(storedPath);
  if (!absolute) return;

  try {
    await fs.unlink(absolute);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Stored file delete error:", error.message);
    }
  }
}

async function readStoredFile(storedPath) {
  const absolute = resolveStoredPath(storedPath);
  if (!absolute) return null;

  try {
    return await fs.readFile(absolute);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

module.exports = {
  FILE_RULES,
  UPLOAD_ROOT,
  sniffFileType,
  singleUpload,
  saveUserFile,
  resolveStoredPath,
  deleteStoredFile,
  readStoredFile
};
