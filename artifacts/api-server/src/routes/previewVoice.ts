import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.post("/preview-voice", async (req, res) => {
  const { voiceId } = req.body as { voiceId?: string };
  if (!voiceId) {
    res.status(400).json({ error: "Missing voiceId" });
    return;
  }

  const apiKey = process.env["ELEVENLABS_API_KEY"];
  if (!apiKey) {
    res.status(500).json({ error: "ELEVENLABS_API_KEY not configured" });
    return;
  }

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Hello! I'm ready to tell some magical bedtime stories tonight.",
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.75, similarity_boost: 0.85, style: 0.1, use_speaker_boost: true },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("[preview-voice] ElevenLabs error:", response.status, errText);
      res.status(502).json({ error: "Preview generation failed" });
      return;
    }

    const buffer = await response.arrayBuffer();
    res.json({ audio: Buffer.from(buffer).toString("base64") });
  } catch (err) {
    console.error("[preview-voice] Error:", err);
    res.status(500).json({ error: "Unexpected error" });
  }
});

export default router;
