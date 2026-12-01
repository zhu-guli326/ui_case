// Shared helpers for the DeepSeek-backed functions (design-arena, design-critique).
// Files under api/_lib are not routes (Vercel skips names starting with "_").
//
// Needs DEEPSEEK_API_KEY in the deployment environment (never in the code or the
// browser). DEEPSEEK_MODEL optionally overrides the model (default deepseek-flash,
// which also reads images); DEEPSEEK_BASE_URL overrides the API host.

// The pages downscale screenshots to a JPEG of about 200–600 KB before sending;
// this cap keeps a request under Vercel's 4.5 MB body limit.
export const MAX_IMAGE_CHARS = 3_500_000;
const IMAGE_PATTERN = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

// Returns "" for no image, the image, or an error code string prefixed with "!".
export function readImage(value) {
  const image = typeof value === "string" ? value : "";
  if (!image) return "";
  if (image.length > MAX_IMAGE_CHARS) return "!image_too_large";
  if (!IMAGE_PATTERN.test(image)) return "!bad_image";
  return image;
}

export function safeJson(value) {
  try { return JSON.parse(value); } catch { return null; }
}

// Best-effort per-visitor limit, per function instance. Add a platform
// rate-limit rule for real protection.
export function createRateLimiter({ windowMs, max }) {
  const hits = new Map();
  return function limited(req) {
    const key = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) hits.clear();
    return recent.length > max;
  };
}

export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

let fetchImpl = (...args) => fetch(...args);
export function setFetchForTesting(fn) { fetchImpl = fn; }

// Common request checks. Returns the parsed body, or undefined after answering.
export function guard(req, res, limited) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "method_not_allowed" });
    return undefined;
  }
  if (!sameOrigin(req)) { res.status(403).json({ error: "forbidden_origin" }); return undefined; }
  if (!process.env.DEEPSEEK_API_KEY) { res.status(503).json({ error: "not_configured" }); return undefined; }
  if (limited(req)) { res.status(429).json({ error: "rate_limited" }); return undefined; }
  return (typeof req.body === "string" ? safeJson(req.body) : req.body) || {};
}

// Calls DeepSeek chat completions with streaming and relays the generated text
// to the browser as text/plain, ending with a trailer comment
// `<!--<tag>:done|length|…-->` so the page can tell a finished reply from a
// cut-off one. `label` names the function in logs.
export async function streamCompletion(res, { label, tag, messages, options }) {
  let upstream;
  try {
    upstream = await fetchImpl(`${(process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
        messages,
        // Thinking is on by default; turning it off makes the reply start
        // streaming at once (and temperature only applies in non-thinking mode).
        thinking: { type: "disabled" },
        stream: true,
        ...options,
      }),
    });
  } catch (error) {
    console.error(`${label}: DeepSeek unreachable:`, error?.message);
    return res.status(502).json({ error: "upstream_unreachable" });
  }
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error(`${label}: DeepSeek ${upstream.status}:`, detail.slice(0, 300));
    const code = upstream.status === 401 || upstream.status === 403 ? "invalid_key"
      : upstream.status === 402 ? "out_of_credit"
      : upstream.status === 429 ? "busy"
      : "upstream_error";
    return res.status(upstream.status === 429 ? 429 : 502).json({ error: code });
  }

  // DeepSeek streams OpenAI-style SSE: "data: {json}" lines whose
  // choices[0].delta.content holds the next text, ending with "data: [DONE]".
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("X-Accel-Buffering", "no");
  const decoder = new TextDecoder();
  let buffer = "";
  let finishReason = null;
  try {
    for await (const chunk of upstream.body) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const choice = safeJson(data)?.choices?.[0];
        if (choice?.delta?.content) res.write(choice.delta.content);
        if (choice?.finish_reason) finishReason = choice.finish_reason;
      }
    }
  } catch (error) {
    console.error(`${label}: stream interrupted:`, error?.message);
    finishReason = "interrupted";
  }
  res.end(`\n<!--${tag}:${finishReason === "stop" ? "done" : finishReason || "done"}-->`);
  return undefined;
}
