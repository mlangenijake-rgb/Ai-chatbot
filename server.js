
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));

// Basic per-IP request limit: 10 requests per 5 minutes.
const requestCounts = new Map();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS = 10;

app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "Roblox AI chatbot backend is running!"
  });
});

app.post("/chat", async (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  let record = requestCounts.get(ip);

  if (!record || now - record.start >= WINDOW_MS) {
    record = { start: now, count: 0 };
  }

  record.count += 1;
  requestCounts.set(ip, record);

  if (record.count > MAX_REQUESTS) {
    return res.status(429).json({
      error: "Too many messages. Please wait five minutes."
    });
  }

  const message = req.body?.message;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please send a message."
    });
  }

  if (message.length > 1000) {
    return res.status(400).json({
      error: "Messages must be 1000 characters or fewer."
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "AI is not configured yet. Add the API key in Render."
    });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    let response;
    try {
      response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
          instructions:
            "You are a helpful assistant inside a Roblox game. " +
            "Use clear, friendly language. Keep answers concise and safe for younger users. " +
            "Do not claim to control the Roblox game or access live information unless a tool provides it.",
          input: message.trim(),
          max_output_tokens: 250,
          store: false
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Keep secret details and raw provider errors out of the player response.
      console.error("AI provider request failed with status:", response.status);
      return res.status(502).json({
        error: response.status === 429
          ? "The AI service is busy or has reached a usage limit."
          : "The AI service could not answer. Please try again later."
      });
    }

    const reply = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n")
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: "The AI returned an empty answer. Please try again."
      });
    }

    return res.json({ reply });
  } catch (error) {
    console.error(
      "Chat request failed:",
      error.name === "AbortError" ? "AI request timed out" : error.message
    );

    return res.status(502).json({
      error: "Could not reach the AI service. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI chatbot backend listening on port ${PORT}`);
});
