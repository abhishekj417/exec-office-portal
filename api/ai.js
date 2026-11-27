// Server-side AI drafting for the portal.
// Stays switched off (the portal shows example outputs) until ANTHROPIC_API_KEY
// is set in the Vercel project's environment variables. The key never reaches the browser.
import Anthropic from "@anthropic-ai/sdk";

export const config = { maxDuration: 60 };

const MODEL = process.env.AI_MODEL || "claude-opus-5-5";
const PER_IP_DAILY = Number(process.env.AI_DAILY_LIMIT_PER_VISITOR || 25);
const TOTAL_DAILY = Number(process.env.AI_DAILY_LIMIT_TOTAL || 150);

// Best-effort limits, kept in memory per server instance (reset on cold start).
const counts = new Map();
let day = "";
let total = 0;
function allow(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; total = 0; counts.clear(); }
  const n = counts.get(ip) || 0;
  if (n >= PER_IP_DAILY || total >= TOTAL_DAILY) return false;
  counts.set(ip, n + 1);
  total += 1;
  return true;
}

export default async function handler(req, res) {
  const enabled = Boolean(process.env.ANTHROPIC_API_KEY);
  if (req.method === "GET") return res.status(200).json({ enabled });
  if (req.method !== "POST") return res.status(405).json({ code: "method_not_allowed" });
  if (!enabled) return res.status(503).json({ code: "not_configured" });

  const { prompt, json } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 60000) {
    return res.status(400).json({ code: "invalid_request" });
  }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (!allow(ip)) return res.status(429).json({ code: "rate_limited" });

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      messages: [{ role: "user", content: json ? prompt + "\n\nReply with only the JSON value, no other text." : prompt }],
    });
    if (response.stop_reason === "refusal") return res.status(422).json({ code: "refused" });
    const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    if (!text) return res.status(502).json({ code: "empty_completion" });
    return res.status(200).json({ text });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ code: "not_configured" });
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ code: "rate_limited" });
    if (error instanceof Anthropic.BadRequestError) return res.status(400).json({ code: "invalid_request" });
    return res.status(502).json({ code: "upstream_error" });
  }
}
