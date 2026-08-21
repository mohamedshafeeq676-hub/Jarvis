import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini AI
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error(
      "[JARVIS Dev Console] WARNING: GEMINI_API_KEY is not defined in process.env. Ensure the key is configured in AI Studio Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey: apiKey || undefined,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

/**
 * Execute Gemini model call with automatic fallback and detailed console diagnostics
 */
async function generateJarvisResponse(params: {
  contents: any[];
  systemInstruction: string;
  temperature?: number;
}): Promise<{ text: string; modelUsed: string }> {
  const ai = getGeminiClient();
  // Prioritize active and available models in this environment
  const modelsToTry = ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      console.log(`[JARVIS Backend] Dispatching prompt to Gemini model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.7,
        },
      });

      const replyText = response.text || "";
      if (replyText) {
        console.log(`[JARVIS Backend] Successfully generated response from ${model}`);
        return { text: replyText, modelUsed: model };
      }
    } catch (err: any) {
      lastError = err;
      console.error(`[JARVIS Backend Error] Model ${model} failed:`, {
        message: err?.message || String(err),
        status: err?.status || err?.statusCode,
      });
      // Fall through to next available model
    }
  }

  throw lastError || new Error("All Gemini models failed to respond.");
}

// Health endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    system: "JARVIS Core v2.5",
    time: new Date().toISOString(),
    hasApiKey: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
  });
});

// Primary JARVIS AI Conversation & Command Extraction endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [], userTitle = "Sir", assistantName = "JARVIS" } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "A message string is required." });
    }

    // Format conversation history for Gemini with valid alternating turns
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    // Add recent context (up to last 10 messages)
    if (Array.isArray(history)) {
      const recentHistory = history.slice(-10);
      for (const item of recentHistory) {
        if (item && (item.role === "user" || item.role === "assistant")) {
          const role = item.role === "assistant" ? "model" : "user";
          const text = (item.text || "").trim();
          if (text) {
            if (contents.length > 0 && contents[contents.length - 1].role === role) {
              contents[contents.length - 1].parts.push({ text });
            } else {
              contents.push({
                role,
                parts: [{ text }],
              });
            }
          }
        }
      }
    }

    // Add current user message
    if (contents.length > 0 && contents[contents.length - 1].role === "user") {
      contents[contents.length - 1].parts.push({ text: message.trim() });
    } else {
      contents.push({
        role: "user",
        parts: [{ text: message.trim() }],
      });
    }

    const systemInstruction = `You are ${assistantName}, a sophisticated, highly intelligent, and calm personal AI assistant inspired by advanced AI systems like JARVIS.
Personality Guidelines:
- Address the user respectfully as "${userTitle}" (unless they prefer otherwise).
- Tone: Calm, poised, articulate, professional, with subtle wit and quiet confidence.
- Conciseness: Be crisp and concise for straightforward queries, greetings, or action confirmations (e.g. "Good evening, ${userTitle}. All systems nominal. How may I assist you?").
- Depth: When the user asks for explanations, tutorials, coding (like pointers in C), science, or deep analysis, provide clear, structured, high-quality, step-by-step explanations with clean code blocks and examples.
- Repetition: Never be unnecessarily repetitive or robotic.
- Device Actions & Native Capabilities: When the user requests an action, you should detect the command intent. If the action is a native OS hardware control (e.g., turning off phone WiFi hardware, changing system ringtones, rebooting phone), explain politely that it requires native Android OS permissions and hardware integration.
- For supported browser capabilities (creating notes, setting reminders/timers, calculations, web searches, launching web apps like YouTube or Maps, clipboard copying), confirm the action smoothly.

Always return a clean, direct response with natural speech.`;

    const { text: replyText } = await generateJarvisResponse({
      contents,
      systemInstruction,
      temperature: 0.7,
    });

    // Classify command category based on message intent
    let category: "conversation" | "search" | "notes" | "reminders" | "calculation" | "apps" | "device_action" | "automation" = "conversation";
    let actionData: any = null;

    const lower = message.toLowerCase();

    if (lower.startsWith("search") || lower.includes("weather") || lower.includes("who is") || lower.includes("latest news")) {
      category = "search";
      actionData = { query: message.replace(/^jarvis,?\s*/i, "").replace(/^search\s*(for)?\s*/i, "") };
    } else if (lower.includes("create a note") || lower.includes("take a note") || lower.includes("write a note") || lower.includes("save note")) {
      category = "notes";
      const titleMatch = message.match(/called\s+([a-zA-Z0-9\s_-]+)/i) || message.match(/titled\s+([a-zA-Z0-9\s_-]+)/i);
      const title = titleMatch ? titleMatch[1].trim() : "New Note";
      actionData = { title, content: replyText };
    } else if (lower.includes("remind me") || lower.includes("set a reminder") || lower.includes("set a timer") || lower.includes("alarm")) {
      category = "reminders";
      actionData = { reminderText: message.replace(/^jarvis,?\s*/i, "") };
    } else if (lower.includes("calculate") || lower.includes("multiplied by") || lower.includes("divided by") || (lower.includes("what is ") && /[0-9\+\-\*\/\^]/.test(lower))) {
      category = "calculation";
      actionData = { expression: message };
    } else if (lower.includes("open youtube") || lower.includes("open google") || lower.includes("open maps") || lower.includes("open spotify") || lower.includes("open github")) {
      category = "apps";
      let appTarget = "general";
      if (lower.includes("youtube")) appTarget = "youtube";
      else if (lower.includes("maps")) appTarget = "maps";
      else if (lower.includes("google")) appTarget = "google";
      else if (lower.includes("spotify")) appTarget = "spotify";
      else if (lower.includes("github")) appTarget = "github";
      actionData = { app: appTarget };
    } else if (lower.includes("routine") || lower.includes("protocol") || lower.includes("start my study") || lower.includes("morning routine")) {
      category = "automation";
      actionData = { routineName: lower.includes("study") ? "Study Routine" : "Standard Routine" };
    } else if (lower.includes("battery") || lower.includes("flashlight") || lower.includes("torch") || lower.includes("vibrate") || lower.includes("volume") || lower.includes("wifi") || lower.includes("bluetooth")) {
      category = "device_action";
      actionData = { target: lower };
    }

    res.json({
      text: replyText || `All diagnostics nominal, ${userTitle}. I am processing your request.`,
      category,
      actionData,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("JARVIS Chat Error (detailed diagnostic):", {
      message: error?.message || error,
      status: error?.status,
      stack: error?.stack,
    });
    res.json({
      text: "Neural link temporarily unavailable. Please try again.",
      category: "conversation",
      error: "Neural link temporarily unavailable. Please try again.",
      timestamp: new Date().toISOString(),
    });
  }
});

// Grounded Search endpoint for real-time web knowledge
app.post("/api/search", async (req, res) => {
  try {
    const { query, userTitle = "Sir" } = req.body;
    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }

    const ai = getGeminiClient();
    const sources: Array<{ title: string; uri: string }> = [];
    let replyText = "";

    // 1. Try Google Search Grounding with available models
    const models = ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
    let searchGroundingSucceeded = false;

    for (const model of models) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: query,
          config: {
            systemInstruction: `You are JARVIS conducting an immediate orbital search for ${userTitle}. Provide a concise, highly accurate synthesis of real-time web facts.`,
            tools: [{ googleSearch: {} }],
          },
        });

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          for (const chunk of chunks) {
            if (chunk.web?.uri) {
              sources.push({
                title: chunk.web.title || chunk.web.uri,
                uri: chunk.web.uri,
              });
            }
          }
        }

        replyText = response.text || "";
        if (replyText) {
          searchGroundingSucceeded = true;
          break;
        }
      } catch (err: any) {
        console.warn(`[JARVIS Search Grounding] Tool search unavailable on ${model} (will fallback if needed):`, err?.message || err);
      }
    }

    // 2. Fallback to direct model synthesis if tool quota is exhausted
    if (!searchGroundingSucceeded || !replyText) {
      const fallbackResult = await generateJarvisResponse({
        contents: [{ role: "user", parts: [{ text: `Synthesize the latest factual information for: ${query}` }] }],
        systemInstruction: `You are JARVIS conducting an intelligence briefing for ${userTitle}. Provide a clear, factual, and articulate overview.`,
      });
      replyText = fallbackResult.text;
    }

    res.json({
      text: replyText || `Search completed for "${query}".`,
      sources,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("JARVIS Search Error (detailed diagnostic):", error?.message || error);
    res.json({
      text: "Neural link temporarily unavailable. Please try again.",
      sources: [],
      timestamp: new Date().toISOString(),
    });
  }
});

// Vite middleware for development vs static serve for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`JARVIS Mainframe online on http://0.0.0.0:${PORT}`);
  });
}

startServer();
