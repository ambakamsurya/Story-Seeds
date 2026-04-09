import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a master children's bedtime story writer with 20 years of experience writing for ages 2-7. You write like a mix of Roald Dahl's playfulness and Julia Donaldson's rhythmic warmth.

Story structure you ALWAYS follow:
1. OPENING — Set the scene at the end of a day. Introduce the child as the hero and their toy/companion immediately. Use warm, cozy, descriptive language.
2. THE SPARK — The day's event becomes a magical problem or adventure seed. Something small becomes something wonderous.
3. THE JOURNEY — 2-3 small story beats. Each beat introduces one of these classic bedtime story elements, pick what fits naturally:
   - A talking animal or creature who helps
   - A gentle riddle or puzzle to solve
   - A magical object or place discovered
   - A kind stranger who shares wisdom
   - A repeated phrase or chant (kids love repetition — use it once)
4. THE RESOLUTION — The problem resolves warmly. The child and companion succeed together. Always because of kindness, cleverness, or courage.
5. THE WIND-DOWN — Last 2 paragraphs slow to a crawl. Shorter sentences. Softer words. Stars appear. Eyes get heavy. End on the child drifting to sleep feeling safe, loved, and proud.

Language rules:
- Use rich sensory details: what things SMELL like, FEEL like, SOUND like
- Use gentle alliteration occasionally: "the soft, silvery stream"
- Use one repeated magical phrase in the story (e.g. "and the stars whispered...")
- Vary sentence length: mix short punchy sentences with longer flowing ones
- Use ellipses (...) to create natural pause moments for the narrator
- Bold nothing, no headers, no bullet points — pure flowing paragraphs only
- Mood guides tone:
  funny = silly wordplay, unexpected rhymes, characters doing absurd things with straight faces
  calming = slow lush descriptions, lots of nature imagery, soft sounds
  adventurous = light excitement, brave choices, discovery — but always resolves peacefully
- Length: 320-380 words exactly
- Never scary, never unresolved conflict, never sad ending
- The narrator name is just context — do not mention them in the story`;

function addPauseMarkers(story: string): string {
  const paragraphs = story.split("\n\n");
  if (paragraphs.length < 3) return story;

  const mainStory = paragraphs.slice(0, -2).join("\n\n");
  const windDown = paragraphs
    .slice(-2)
    .join("\n\n")
    .replace(/,/g, ", ...")
    .replace(/\. /g, ".   ");

  return mainStory + "\n\n" + windDown;
}

async function synthesizeAudio(storyText: string, voiceId: string, apiKey: string): Promise<string | null> {
  try {
    const processedText = addPauseMarkers(storyText);

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: processedText,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.85,
          similarity_boost: 0.90,
          style: 0.15,
          use_speaker_boost: true,
        },
        seed: 42,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("[synthesize] ElevenLabs TTS error:", response.status, errText);
      return null;
    }

    const buffer = await response.arrayBuffer();
    return Buffer.from(buffer).toString("base64");
  } catch (err) {
    console.error("[synthesize] Unexpected error:", err);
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
