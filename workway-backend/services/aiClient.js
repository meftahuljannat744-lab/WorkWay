// Minimal client for any OpenAI-compatible Chat Completions API
// (OpenAI, Groq, OpenRouter, Google Gemini's OpenAI endpoint, a local Ollama server ...).
//
// Configure with environment variables:
//   AI_API_KEY   - required to enable AI; without it the app uses rule-based analysis
//   AI_BASE_URL  - default https://api.openai.com/v1
//   AI_MODEL     - default gpt-4o-mini
//   AI_TIMEOUT_MS - default 45000
//
// The backend never trusts the model's output directly: callers validate the JSON
// and fall back to rule-based results when it is missing or malformed.

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

function isAiConfigured() {
  return Boolean(process.env.AI_API_KEY && process.env.AI_API_KEY.trim());
}

function aiModelName() {
  return process.env.AI_MODEL || DEFAULT_MODEL;
}

async function requestJson({ system, user, maxTokens = 1200 }) {
  if (!isAiConfigured()) {
    throw new Error("AI is not configured.");
  }

  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS) || 45000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.AI_API_KEY.trim()}`
      },
      body: JSON.stringify({
        model: aiModelName(),
        // Newer OpenAI models (gpt-5 and later, o-series) use a different length setting,
        // count their thinking inside it, and do not accept a custom temperature.
        ...(/^(gpt-([5-9]|\d{2})|o\d)/.test(aiModelName())
          ? { max_completion_tokens: Math.max(maxTokens * 4, 4000) }
          : { temperature: 0.2, max_tokens: maxTokens }),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const failure = new Error(`AI request failed with status ${response.status}.`);
      failure.status = response.status;
      throw failure;
    }

    const payload = await response.json();
    const content = payload && payload.choices && payload.choices[0] && payload.choices[0].message
      ? payload.choices[0].message.content
      : null;

    if (typeof content !== "string") {
      throw new Error("AI response had no content.");
    }

    // Some providers wrap JSON in a code fence even in JSON mode.
    const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
    return JSON.parse(cleaned);
  } finally {
    clearTimeout(timer);
  }
}

// A plain-language reason for showing built-in results instead of AI ones. Never includes the key.
function aiProblemMessage(error) {
  const status = error && error.status;
  let why = "The AI service could not be reached";
  if (status === 401 || status === 403) why = "The AI key was not accepted";
  else if (status === 429) why = "The AI service is over its usage limit or has no credit left";
  else if (status === 404) why = `The AI model "${aiModelName()}" is not available`;
  else if (status === 400) why = "The AI service rejected the request";
  else if (status >= 500) why = "The AI service is having problems";
  else if (error && error.name === "AbortError") why = "The AI service took too long to answer";
  else if (error && error.badReply) why = "The AI reply could not be used";
  return `${why}, so WorkWay's built-in rules were used.`;
}

// Removes contact details before text is sent to a third-party AI provider.
function redactPersonalData(text) {
  return String(text || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/(?:\+?88)?0?1[3-9]\d{2}[-\s]?\d{3}[-\s]?\d{3}/g, "[phone]")
    .replace(/\+?\d[\d\s().-]{8,}\d/g, "[phone]");
}

module.exports = {
  isAiConfigured,
  aiModelName,
  requestJson,
  aiProblemMessage,
  redactPersonalData
};
