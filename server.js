
const express = require("express");

const app = express();
app.use(express.json({ limit: "10kb" }));

const PORT = process.env.PORT || 3000;
const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-4-hydrogen";

let aiClient;

async function getAI() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY environment variable.");
  }

  if (!aiClient) {
    const { GoogleGenAI } = await import("@google/genai");
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return aiClient;
}

// Test the server in your browser
app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "Roblox Gemini chatbot backend is running!",
  });
});

// Browser test for the chat endpoint
app.get("/chat", (req, res) => {
  res.json({
    message: "Chat endpoint is ready. Send a POST request with a message.",
    example: { message: "Hello!" },
  });
});

// Roblox sends messages to this endpoint
app.post("/chat", async (req, res) => {
  try {
    const message = req.body?.message ?? req.body?.text;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please send a non-empty message.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        error: "Message is too long. Maximum is 2000 characters.",
      });
    }

    const ai = await getAI();

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input:
        "You are a helpful, friendly assistant inside a Roblox game. " +
        "Explain things clearly and keep answers concise.\n\n" +
        "Player message: " +
        message.trim(),
      store: false,
    });

    const reply = interaction.output_text;

    if (!reply || !reply.trim()) {
      return res.status(502).json({
        error: "The AI returned an empty response. Please try again.",
      });
    }

    return res.json({ reply });
  } catch (error) {
    // Detailed error stays in Render logs, not in the public response.
    console.error("Gemini request failed:", {
      name: error?.name,
      status: error?.status,
      message: error?.message,
    });

    const status = Number(error?.status);

    if (status === 429) {
      return res.status(429).json({
        error: "Gemini usage limit reached. Please try again later.",
      });
    }

    if (status === 401 || status === 403) {
      return res.status(502).json({
        error: "Gemini authentication failed. Check the server API key.",
      });
    }

    if (status === 400 || status === 404) {
      return res.status(502).json({
        error: "Gemini rejected the request or model. Check Render logs.",
      });
    }

    return res.status(502).json({
      error: "The AI service is busy or unavailable. Please try again.",
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Chatbot server running on port ${PORT}`);
});
