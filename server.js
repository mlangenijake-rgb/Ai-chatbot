
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));

// Check whether the server is running
app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "Roblox AI chatbot backend is running!"
  });
});

// Receive a message from Roblox
app.post("/chat", (req, res) => {
  const message = req.body?.message;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please send a message."
    });
  }

  if (message.length > 1000) {
    return res.status(400).json({
      error: "Message is too long. Maximum 1000 characters."
    });
  }

  // Temporary test reply. No API key is needed.
  res.json({
    reply: `Your message was received: ${message.trim()}. The Roblox chatbot server is working!`
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Chatbot server listening on port ${PORT}`);
});
