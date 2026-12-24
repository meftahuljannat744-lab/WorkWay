// `npm run check:services` - tells you whether the optional keys in .env really work.
require("dotenv").config();

const { isAiConfigured, aiModelName } = require("../services/aiClient");

const set = (name) => {
  const value = String(process.env[name] || "").trim();
  return Boolean(value) && !/^(your-|you@)/.test(value);
};

async function main() {
  let failed = false;

  if (!set("AI_API_KEY")) console.log("AI: not set (rule-based results are used).");
  else if (isAiConfigured()) {
    try {
      // A real CV check on a short sample, so a model that replies in the wrong shape is caught too.
      const { aiGeneral } = require("../services/cvAnalysisService");
      const reply = await aiGeneral({ source: "CV", text: "Summary\nStaff nurse.\nExperience\nWorked on a hospital ward for two years.\nSkills\nPatient care" }, null);
      if (!reply) throw new Error("The reply was not in the expected format.");
      console.log(`AI: working (model ${aiModelName()}). Sample summary: ${reply.suggested_summary}`);
    } catch (error) {
      failed = true;
      console.log(`AI: NOT working - ${error.message} Check AI_API_KEY, AI_BASE_URL and AI_MODEL.`);
    }
  }

  if (!set("EMAIL_USER") || !set("EMAIL_APP_PASSWORD")) console.log("Email: not set (codes are printed in this terminal).");
  else {
    const { verifyEmailTransporter } = require("../config/emailService");
    if (await verifyEmailTransporter()) console.log("Email: working.");
    else {
      failed = true;
      console.log("Email: NOT working - use a Google App Password, not your normal password.");
    }
  }

  console.log(set("GOOGLE_CLIENT_ID") && process.env.GOOGLE_CLIENT_ID.trim().endsWith(".apps.googleusercontent.com")
    ? "Google sign-in: client ID is set (test it with the button on the login page)."
    : "Google sign-in: not set (the button stays hidden).");

  process.exitCode = failed ? 1 : 0;
  // The database pool (loaded by the CV service) would otherwise keep the command running.
  await require("../config/database").end().catch(() => {});
}

main();
