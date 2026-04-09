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

async function synthesizeAudio(storyText: string, voiceId: string, apiKey: string): Promise<string | null> {
  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: storyText,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.75,
          similarity_boost: 0.85,
          style: 0.3,
          use_speaker_boost: true,
        },
      }),
    });

    if (!response.ok) {
      return null;
    }

    const buffer = await response.arrayBuffer();
    return Buffer.from(buffer).toString("base64");
  } catch {
    return null;
  }
}

router.post("/generate-story", async (req, res) => {
  const { childName, toy, todayEvent, mood, storyDirection, narrator, voiceId } = req.body as {
    childName: string;
    toy: string;
    todayEvent: string;
    mood: string;
    storyDirection?: string;
    narrator: string;
    voiceId?: string;
  };

  if (!childName || !toy || !mood) {
    res.status(400).json({ error: "Missing required fields: childName, toy, mood" });
    return;
  }

  const anthropicKey = process.env["ANTHROPIC_API_KEY"];
  if (!anthropicKey) {
    res.status(500).json({ error: "ANTHROPIC_API_KEY is not configured" });
    return;
  }

  try {
    const client = new Anthropic({ apiKey: anthropicKey });

    const userMessage = `Write a bedtime story for ${childName}. Their favourite companion is ${toy}. Today, ${todayEvent || "it was a perfectly ordinary day"}. Mood: ${mood}.${storyDirection ? ` ${storyDirection}` : ""}`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response from AI" });
      return;
    }

    const story = block.text;

    const elevenKey = process.env["ELEVENLABS_API_KEY"];
    let audio: string | null = null;

    if (voiceId && elevenKey) {
      audio = await synthesizeAudio(story, voiceId, elevenKey);
    }

    res.json({
      story,
      audio,
      audioFormat: audio ? "mp3" : null,
    });
  } catch (err: unknown) {
    req.log.error({ err }, "Error generating story");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: `Failed to generate story: ${message}` });
  }
});

export default router;
