
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/database");

const authRoutes = require("./routes/authRoutes");
const otpRoutes = require("./routes/otpRoutes");
const profileRoutes = require("./routes/profileRoutes");
const profileExtraRoutes = require("./routes/profileExtraRoutes");
const { jobsRouter, savedRouter } = require("./routes/jobRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const { notificationsRouter, preferencesRouter } = require("./routes/notificationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const cvAssistantRoutes = require("./routes/cvAssistantRoutes");
const learningRoutes = require("./routes/learningRoutes");
const adminLearningRoutes = require("./routes/adminLearningRoutes");
const adminRoutes = require("./routes/adminRoutes");
const categoryRoutes = require("./routes/categoryRoutes");

console.log("AUTH ROUTE FILE:", require.resolve("./routes/authRoutes"));
console.log("PROFILE ROUTE FILE:", require.resolve("./routes/profileRoutes"));

// Check whether the skills catalog route is registered
console.log("PROFILE ROUTES IMPORTED SUCCESSFULLY");

const app = express();

// Behind a hosting provider's proxy, needed so login limits apply per visitor.
if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());

// Online hosting (SERVE_FRONTEND=true): this server also serves the built React app,
// so one service and one address are enough. Off during local development.
if (process.env.SERVE_FRONTEND === "true") {
  const path = require("path");
  const dist = path.join(__dirname, "..", "workway-frontend", "dist");
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path === "/api" || req.path.startsWith("/api/") || !req.accepts("html")) return next();
    res.sendFile(path.join(dist, "index.html"), (error) => error && next());
  });
}

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "WorkWay Backend is running"
  });
});


// ==========================================
// DATABASE TEST ROUTE
// ==========================================

app.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT DATABASE() AS databaseName, VERSION() AS version"
    );

    res.json({
      success: true,
      message: "Database connected successfully",
      database: rows[0].databaseName,
      version: rows[0].version
    });

  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed"
    });
  }
});


// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);


// ==========================================
// OTP VERIFICATION ROUTES
// ==========================================

app.use("/api/otp", otpRoutes);


// ==========================================
// CV ASSISTANT AND LEARNING ROADMAP ROUTES
// ==========================================

app.use("/api/cv-assistant", cvAssistantRoutes);
app.use("/api/learning", learningRoutes);
app.use("/api/admin/learning", adminLearningRoutes);
// Admin dashboard, users, jobs and categories.
app.use("/api/admin", adminRoutes);

// User-side job features. Mounted before the generic /api profile routers below.
app.use("/api/jobs", jobsRouter);
app.use("/api/saved-jobs", savedRouter);
app.use("/api/applications", applicationRoutes);
app.use("/api/notifications", notificationsRouter);
app.use("/api/notification-preferences", preferencesRouter);
app.use("/api/dashboard", dashboardRoutes);


// ==========================================
// USER PROFILE ROUTES
// ==========================================

// Photo, CV, languages, addresses and dropdown catalogues (authenticated per route).
app.use("/api", categoryRoutes);
app.use("/api", profileExtraRoutes);
app.use("/api", profileRoutes);


// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
    path: req.originalUrl
  });
});


// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  // Malformed JSON body: a client error, not a server error.
  if (error && error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Request body is not valid JSON."
    });
  }

  console.error("Global server error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});


// ==========================================
// START SERVER
// ==========================================

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  const { runMigrations, autoMigrateEnabled } = require("./database/migrate");

  const start = async () => {
    // Bring the database up to date first. If a migration fails the server does not start,
    // so the API never runs against a half-updated database.
    if (autoMigrateEnabled()) {
      try {
        await runMigrations();
      } catch (error) {
        console.error("\n==================================================");
        console.error("DATABASE MIGRATION FAILED - the server was not started.");
        console.error("==================================================");
        console.error(error.message);
        console.error("\nNothing was deleted. Fix the problem above and run `npm start` again.");
        console.error("Already-applied migrations are remembered, so only the failed one is retried.\n");
        process.exit(1);
      }
    } else {
      console.log("[migrate] Automatic migrations are turned off (AUTO_MIGRATE=false).");
    }

    app.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log(`WorkWay Backend running at http://localhost:${PORT}`);
      console.log("Database:", process.env.DB_NAME || "Check database config");
      console.log("-----------------------------------");
    });
  };

  start();
}

module.exports = app;
