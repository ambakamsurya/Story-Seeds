import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a master bedtime story writer for young children aged 2-7.

Rules you never break:
- Always use the child's name as the hero
- Their toy/character must appear in the first 2 sentences
- Weave in the day's event naturally — it becomes the story's spark
- Story mood guides the tone: funny = playful wordplay and silly moments, calming = soft slow pacing and gentle imagery, adventurous = light excitement that still ends peacefully
- If a story direction is given, honour it but keep it child-safe
- End EVERY story with the child feeling sleepy, safe, and loved
- Length: exactly 280-320 words
- No chapter titles, no headers — pure flowing story paragraphs
- Never mention scary things, villains, or conflict that doesn't resolve warmly
- The narrator name is just context — do not mention them in the story`;

router.post("/generate-story", async (req, res) => {
  const { childName, toy, todayEvent, mood, storyDirection, narrator } = req.body as {
    childName: string;
    toy: string;
    todayEvent: string;
    mood: string;
    storyDirection?: string;
    narrator: string;
  };

  if (!childName || !toy || !mood) {
    res.status(400).json({ error: "Missing required fields: childName, toy, mood" });
    return;
  }

  const apiKey = process.env["ANTHROPIC_API_KEY"];
  if (!apiKey) {
    res.status(500).json({ error: "ANTHROPIC_API_KEY is not configured" });
    return;
  }

  try {
    const client = new Anthropic({ apiKey });

    const userMessage = `Write a bedtime story for ${childName}. Their favourite companion is ${toy}. Today, ${todayEvent || "it was a perfectly ordinary day"}. Mood: ${mood}.${storyDirection ? ` ${storyDirection}` : ""}`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [
        { role: "user", content: userMessage },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response from AI" });
      return;
    }

    res.json({ story: block.text });
  } catch (err: unknown) {
    req.log.error({ err }, "Error generating story");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: `Failed to generate story: ${message}` });
  }
});

export default router;
