
const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");

const db = require("../config/database");
const authMiddleware = require("../middleware/authMiddleware");
const { sendVerificationOtp, sendPasswordResetLink } = require("../config/emailService");
const { loginLimiter, passwordResetLimiter } = require("../middleware/rateLimit");
const { getProfileCompletion } = require("../services/profileCompletionService");
const { notify } = require("../services/notificationService");

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const DEFAULT_SESSION_DAYS = 7;
// Figma login has a "Remember me" checkbox: ticked keeps the session for 30 days.
const REMEMBER_ME_SESSION_DAYS = 30;

const createSession = async (connection, user, req, sessionDays = DEFAULT_SESSION_DAYS) => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is not configured with at least 32 characters.");
  }

  const token = jwt.sign(
    { sub: String(user.id), role: user.role, sid: crypto.randomUUID() },
    process.env.JWT_SECRET,
    { expiresIn: `${sessionDays}d`, issuer: "workway-api", audience: "workway-client" }
  );
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000);

  await connection.execute(
    `INSERT INTO user_sessions
     (user_id, token_hash, device_name, ip_address, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      tokenHash,
      (req.get("x-device-name") || "").slice(0, 150) || null,
      req.ip || null,
      (req.get("user-agent") || "").slice(0, 500) || null,
      expiresAt
    ]
  );

  await connection.execute("UPDATE users SET last_login_at = NOW() WHERE id = ?", [user.id]);
  return { token, expiresAt };
};

// ==========================================
// POST: User Registration
// ==========================================
router.post("/register", async (req, res) => {
  const { full_name, email, mobile, password } = req.body || {};

  if (
    typeof full_name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !full_name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Full name, email and password are required."
    });
  }

  // Mobile number is optional (the Figma Sign Up screen does not ask for it).
  // When it is sent, it must look like a phone number.
  if (
    mobile !== undefined &&
    mobile !== null &&
    (
      typeof mobile !== "string" ||
      (mobile.trim() !== "" && !/^\+?[0-9][0-9\s-]{5,28}$/.test(mobile.trim()))
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid mobile number."
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedMobile = typeof mobile === "string" && mobile.trim() ? mobile.trim() : null;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email address."
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    const [existingUsers] = normalizedMobile
      ? await connection.execute(
        `SELECT id FROM users
         WHERE email = ? OR mobile = ?
         LIMIT 1`,
        [normalizedEmail, normalizedMobile]
      )
      : await connection.execute(
        `SELECT id FROM users
         WHERE email = ?
         LIMIT 1`,
        [normalizedEmail]
      );

    if (existingUsers.length > 0) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: normalizedMobile
          ? "Email or mobile number already registered."
          : "Email already registered."
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [userResult] = await connection.execute(
      `INSERT INTO users
       (full_name, email, mobile, password_hash, role, account_status)
       VALUES (?, ?, ?, ?, 'USER', 'PENDING')`,
      [
        full_name.trim(),
        normalizedEmail,
        normalizedMobile,
        passwordHash
      ]
    );

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    await connection.execute(
      `INSERT INTO otp_verifications
       (user_id, destination, purpose, otp_hash, expires_at)
       VALUES (?, ?, 'VERIFY_EMAIL', ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
      [userResult.insertId, normalizedEmail, otpHash]
    );

    
await connection.commit();
transactionStarted = false;

try {
  await sendVerificationOtp(normalizedEmail, otp);
} catch (emailError) {
  console.error("Registration OTP email error:", emailError.message);

  return res.status(503).json({
    success: false,
    message: "Registration completed, but OTP email could not be sent. Please request a new OTP."
  });
}

return res.status(201).json({
  success: true,
  message: "Registration successful. Please check your email for the verification OTP."
});


  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Registration rollback error:", rollbackError.message);
      }
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again."
    });

  } finally {
    if (connection) connection.release();
  }
});


// ==========================================
// POST: User Login
// ==========================================
router.post("/login", loginLimiter, async (req, res) => {
  const { email, password, remember_me: rememberMe } = req.body || {};

  if (rememberMe !== undefined && typeof rememberMe !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "remember_me must be true or false."
    });
  }

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required."
    });
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured."
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    const [users] = await connection.execute(
      `SELECT id, full_name, email, mobile, password_hash,
              role, account_status, email_verified_at
       FROM users
       WHERE email = ? AND deleted_at IS NULL
       LIMIT 1`,
      [normalizedEmail]
    );

    if (users.length === 0 || !users[0].password_hash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const user = users[0];

    const validPassword = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (!user.email_verified_at) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Please verify your email first."
      });
    }

    if (user.account_status === "SUSPENDED") {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_SUSPENDED",
        message: "Your account has been suspended."
      });
    }

    if (
      user.account_status === "DELETED" ||
      user.account_status !== "ACTIVE"
    ) {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_NOT_ACTIVE",
        message: "Your account is not currently active."
      });
    }

    await connection.beginTransaction();
    transactionStarted = true;
    const { token, expiresAt } = await createSession(
      connection,
      user,
      req,
      rememberMe === true ? REMEMBER_ME_SESSION_DAYS : DEFAULT_SESSION_DAYS
    );

    await connection.commit();
    transactionStarted = false;

    // Lets the app send job seekers to "Set Up Your Profile" until it is complete
    // and admins straight to the admin dashboard (same login page for both).
    let profileCompletion = null;
    if (user.role === "USER") {
      try {
        const details = await getProfileCompletion(user.id);
        profileCompletion = details ? details.percentage : 0;
      } catch (completionError) {
        console.error("Login profile completion error:", completionError.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      expiresAt: expiresAt.toISOString(),
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        profile_completion: profileCompletion
      }
    });

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Login rollback error:", rollbackError.message);
      }
    }

    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });

  } finally {
    if (connection) connection.release();
  }
});


// ==========================================
// POST: Request a password reset email
// ==========================================
router.post("/forgot-password", passwordResetLimiter, async (req, res) => {
  const { email } = req.body || {};
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ success: false, message: "Please enter a valid email address." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let connection;
  let resetTokenHash;

  try {
    connection = await db.getConnection();
    const [users] = await connection.execute(
      `SELECT id FROM users
       WHERE email = ? AND account_status = 'ACTIVE'
         AND email_verified_at IS NOT NULL AND deleted_at IS NULL
       LIMIT 1`,
      [normalizedEmail]
    );

    // Do not reveal whether an account exists.
    if (users.length === 0) {
      return res.status(200).json({ success: true, message: "If an eligible account exists, a password reset code has been sent." });
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    resetTokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    // 6-digit code for the Figma "Set a new password" screen (Reset code field).
    const resetCode = crypto.randomInt(100000, 1000000).toString();
    const resetCodeHash = await bcrypt.hash(resetCode, 10);
    await connection.beginTransaction();
    await connection.execute(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = ? AND used_at IS NULL`,
      [users[0].id]
    );
    await connection.execute(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [users[0].id, resetTokenHash]
    );
    await connection.execute(
      `UPDATE otp_verifications SET expires_at = NOW()
       WHERE user_id = ? AND purpose = 'RESET_PASSWORD' AND verified_at IS NULL AND expires_at > NOW()`,
      [users[0].id]
    );
    await connection.execute(
      `INSERT INTO otp_verifications (user_id, destination, purpose, otp_hash, expires_at)
       VALUES (?, ?, 'RESET_PASSWORD', ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [users[0].id, normalizedEmail, resetCodeHash]
    );
    await connection.commit();

    const appUrl = process.env.APP_BASE_URL;
    if (!appUrl) throw new Error("APP_BASE_URL is not configured.");
    const resetUrl = new URL("/reset-password", appUrl);
    resetUrl.searchParams.set("token", rawToken);
    await sendPasswordResetLink(normalizedEmail, resetUrl.toString(), resetCode);

    return res.status(200).json({ success: true, message: "If an eligible account exists, a password reset code has been sent." });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (_) {
        // The transaction may already have committed before email delivery failed.
      }
    }
    if (resetTokenHash) {
      try {
        await db.execute(
          "UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = ? AND used_at IS NULL",
          [resetTokenHash]
        );
        await db.execute(
          `UPDATE otp_verifications SET expires_at = NOW()
           WHERE destination = ? AND purpose = 'RESET_PASSWORD' AND verified_at IS NULL AND expires_at > NOW()`,
          [normalizedEmail]
        );
      } catch (invalidateError) {
        console.error("Reset token invalidation error:", invalidateError.message);
      }
    }
    console.error("Password reset request error:", error.message);
    return res.status(200).json({ success: true, message: "If an eligible account exists, a password reset code has been sent." });
  } finally {
    if (connection) connection.release();
  }
});

// ==========================================
// POST: Complete a password reset
// ==========================================
const MAX_RESET_CODE_ATTEMPTS = 5;

// Figma flow: { email, code, new_password } using the 6-digit code from the email.
async function resetPasswordWithCode(req, res) {
  const { email, code, new_password } = req.body || {};

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof code !== "string" ||
    !/^\d{6}$/.test(code.replace(/\s/g, "")) ||
    typeof new_password !== "string"
  ) {
    return res.status(400).json({ success: false, message: "Email, a 6-digit reset code and a new password are required." });
  }
  if (new_password.length < 8 || Buffer.byteLength(new_password, "utf8") > 72) {
    return res.status(400).json({ success: false, message: "Password must be at least 8 characters and no more than 72 UTF-8 bytes." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const cleanCode = code.replace(/\s/g, "");
  const invalidMessage = "Reset code is invalid or expired. Request a new one.";
  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [rows] = await connection.execute(
      `SELECT o.id, o.user_id, o.otp_hash, o.attempts
       FROM otp_verifications o
       INNER JOIN users u ON u.id = o.user_id
       WHERE o.destination = ? AND o.purpose = 'RESET_PASSWORD'
         AND o.verified_at IS NULL AND o.expires_at > NOW()
         AND u.account_status = 'ACTIVE' AND u.deleted_at IS NULL
       ORDER BY o.id DESC
       LIMIT 1 FOR UPDATE`,
      [normalizedEmail]
    );

    if (rows.length === 0 || rows[0].attempts >= MAX_RESET_CODE_ATTEMPTS) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(400).json({ success: false, message: invalidMessage });
    }

    const otp = rows[0];
    const validCode = await bcrypt.compare(cleanCode, otp.otp_hash);

    if (!validCode) {
      await connection.execute("UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?", [otp.id]);
      await connection.commit();
      transactionStarted = false;
      return res.status(400).json({ success: false, message: invalidMessage });
    }

    const passwordHash = await bcrypt.hash(new_password, 12);
    await connection.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, otp.user_id]);
    await connection.execute("UPDATE otp_verifications SET verified_at = NOW() WHERE id = ?", [otp.id]);
    await connection.execute("UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [otp.user_id]);
    await connection.execute("UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL", [otp.user_id]);
    await connection.commit();
    transactionStarted = false;

    await notify(otp.user_id, "APPLICATION_UPDATE", "Password changed", "Your WorkWay password was changed. If this wasn't you, reset it again right away.");

    return res.status(200).json({ success: true, message: "Password reset successful. Please log in with your new password." });
  } catch (error) {
    if (connection && transactionStarted) {
      try { await connection.rollback(); } catch (rollbackError) {
        console.error("Password reset (code) rollback error:", rollbackError.message);
      }
    }
    console.error("Password reset (code) error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to reset password. Please try again." });
  } finally {
    if (connection) connection.release();
  }
}

router.post("/reset-password", passwordResetLimiter, async (req, res) => {
  if (req.body && req.body.code !== undefined && req.body.token === undefined) {
    return resetPasswordWithCode(req, res);
  }

  const { token, new_password } = req.body || {};
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,50}$/.test(token) || typeof new_password !== "string") {
    return res.status(400).json({ success: false, message: "A valid reset token and new password are required." });
  }
  if (new_password.length < 8 || Buffer.byteLength(new_password, "utf8") > 72) {
    return res.status(400).json({ success: false, message: "Password must be at least 8 characters and no more than 72 UTF-8 bytes." });
  }

  let connection;
  let transactionStarted = false;
  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const passwordHash = await bcrypt.hash(new_password, 12);
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [rows] = await connection.execute(
      `SELECT prt.id, prt.user_id
       FROM password_reset_tokens prt
       INNER JOIN users u ON u.id = prt.user_id
       WHERE prt.token_hash = ? AND prt.used_at IS NULL
         AND prt.expires_at > NOW() AND u.account_status = 'ACTIVE'
         AND u.deleted_at IS NULL
       LIMIT 1 FOR UPDATE`,
      [tokenHash]
    );
    if (rows.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(400).json({ success: false, message: "Reset link is invalid or expired. Request a new one." });
    }

    const userId = rows[0].user_id;
    await connection.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, userId]);
    await connection.execute("UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?", [rows[0].id]);
    await connection.execute("UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL", [userId]);
    await connection.execute("UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [userId]);
    await connection.commit();
    transactionStarted = false;

    await notify(userId, "APPLICATION_UPDATE", "Password changed", "Your WorkWay password was changed. If this wasn't you, reset it again right away.");

    return res.status(200).json({ success: true, message: "Password reset successful. Please log in with your new password." });
  } catch (error) {
    if (connection && transactionStarted) {
      try { await connection.rollback(); } catch (rollbackError) {
        console.error("Password reset rollback error:", rollbackError.message);
      }
    }
    console.error("Password reset error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to reset password. Please try again." });
  } finally {
    if (connection) connection.release();
  }
});

// GET: public sign-in settings for the login screen. A client ID is not a secret.
router.get("/config", (req, res) => {
  const id = String(process.env.GOOGLE_CLIENT_ID || "").trim();
  const configured = id.endsWith(".apps.googleusercontent.com") && !id.startsWith("your-");
  res.json({ success: true, google_client_id: configured ? id : null });
});

// ==========================================
// POST: Google Sign-In (Google Identity Services ID token)
// ==========================================
router.post("/google", loginLimiter, async (req, res) => {
  const { credential } = req.body || {};
  if (typeof credential !== "string" || !credential) {
    return res.status(400).json({ success: false, message: "Google credential is required." });
  }
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ success: false, message: "Google Sign-In is not configured." });
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return res.status(503).json({ success: false, message: "Authentication is not configured." });
  }

  let connection;
  let transactionStarted = false;
  try {
    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    } catch (verificationError) {
      const upstreamStatus = verificationError.response?.status || verificationError.status;
      if (upstreamStatus >= 500 || ["ENOTFOUND", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(verificationError.code)) {
        console.error("Google token verification service error:", verificationError.message);
        return res.status(503).json({ success: false, message: "Google Sign-In is temporarily unavailable. Please try again." });
      }
      return res.status(401).json({ success: false, message: "Google credential is invalid or expired." });
    }
    const payload = ticket.getPayload();
    if (!payload?.sub || typeof payload.email !== "string" || payload.email.length > 190 || payload.email_verified !== true) {
      return res.status(401).json({ success: false, message: "Google account email must be verified." });
    }

    const email = payload.email.trim().toLowerCase();
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [matches] = await connection.execute(
      `SELECT id, full_name, email, mobile, role, account_status, google_subject
       FROM users
       WHERE google_subject = ? OR email = ?
       LIMIT 1 FOR UPDATE`,
      [payload.sub, email]
    );

    let user;
    if (matches.length === 0) {
      const googleName = typeof payload.name === "string" ? payload.name.trim() : "";
      const fullName = (googleName || email.split("@")[0]).slice(0, 150);
      const [insert] = await connection.execute(
        `INSERT INTO users
         (full_name, email, google_subject, role, account_status, email_verified_at)
         VALUES (?, ?, ?, 'USER', 'ACTIVE', NOW())`,
        [fullName, email, payload.sub]
      );
      user = { id: insert.insertId, full_name: fullName, email, mobile: null, role: "USER", account_status: "ACTIVE" };
    } else {
      user = matches[0];
      if (user.email.toLowerCase() !== email || (user.google_subject && user.google_subject !== payload.sub)) {
        await connection.rollback();
        transactionStarted = false;
        return res.status(409).json({ success: false, message: "This Google account cannot be linked to the existing account." });
      }
      if (["SUSPENDED", "DELETED"].includes(user.account_status)) {
        await connection.rollback();
        transactionStarted = false;
        return res.status(403).json({ success: false, code: "ACCOUNT_SUSPENDED", message: "This account is not allowed to sign in." });
      }
      await connection.execute(
        `UPDATE users SET google_subject = COALESCE(google_subject, ?),
         email_verified_at = COALESCE(email_verified_at, NOW()),
         account_status = CASE WHEN account_status = 'PENDING' THEN 'ACTIVE' ELSE account_status END
         WHERE id = ?`,
        [payload.sub, user.id]
      );
      user.account_status = "ACTIVE";
    }

    const { token, expiresAt } = await createSession(connection, user, req);
    await connection.commit();
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: "Google Sign-In successful.",
      token,
      expiresAt: expiresAt.toISOString(),
      user: { id: user.id, full_name: user.full_name, email: user.email, mobile: user.mobile, role: user.role }
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try { await connection.rollback(); } catch (rollbackError) {
        console.error("Google sign-in rollback error:", rollbackError.message);
      }
    }
    console.error("Google sign-in error:", error.message);
    return res.status(500).json({ success: false, message: "Google Sign-In failed. Please try again." });
  } finally {
    if (connection) connection.release();
  }
});


// ==========================================
// POST: User Logout
// ==========================================
router.post("/logout", authMiddleware, async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader.slice(7).trim();

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const [result] = await db.execute(
      `UPDATE user_sessions
       SET revoked_at = NOW()
       WHERE token_hash = ?
         AND user_id = ?
         AND revoked_at IS NULL`,
      [tokenHash, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(401).json({
        success: false,
        message: "Session already logged out or invalid."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Logout successful."
    });

  } catch (error) {
    console.error("Logout error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Logout failed. Please try again."
    });
  }
});


// ==========================================
// GET: Protected User Profilec
// ==========================================
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.sub || req.user.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

    const [users] = await db.execute(
      `SELECT id, full_name, email, mobile, role, account_status
       FROM users
       WHERE id = ? AND deleted_at IS NULL`,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    if (users[0].account_status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "This account is not currently active."
      });
    }

    return res.status(200).json({
      success: true,
      user: users[0]
    });

  } catch (error) {
    console.error("Profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load profile."
    });
  }
});

module.exports = router;
