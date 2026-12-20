
const express = require("express");
const app = express();

app.use(express.json({ limit: "4kb" }));

app.get("/", (req, res) => {
  res.json({ status: "Roblox AI backend online" });
});

app.post("/chat", async (req, res) => {
  const message = req.body?.message;

  if (typeof message !== "string" ||
      message.length < 1 || message.length > 500) {
    return res.status(400).json({
      error: "Message must be 1–500 characters."
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      error: "AI is not configured yet."
    });
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
          instructions: "You are a helpful Roblox game assistant. Keep replies short and safe.",
          input: message,
          max_output_tokens: 150
        }),
        signal: AbortSignal.timeout(20000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "The AI service could not answer."
      });
    }

    const reply = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    res.json({ reply: reply || "No answer returned." });
  } catch {
    res.status(502).json({ error: "AI connection failed." });
  }
});

app.listen(process.env.PORT || 3000, "0.0.0.0");
