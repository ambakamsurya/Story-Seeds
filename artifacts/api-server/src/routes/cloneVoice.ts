import { Router, type IRouter } from "express";
import multer from "multer";
import FormData from "form-data";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.post("/clone-voice", upload.single("audio"), async (req, res) => {
  const name = req.body.name as string;
  const file = req.file;

  console.log("[clone-voice] Incoming request:", {
    name,
    fileSize: file?.size,
    mimetype: file?.mimetype,
    fieldname: file?.fieldname,
    originalname: file?.originalname,
  });

  if (!file || !name) {
    console.log("[clone-voice] Missing file or name");
    res.status(400).json({ error: "Missing audio or name" });
    return;
  }

  const apiKey = process.env["ELEVENLABS_API_KEY"];
  if (!apiKey) {
    console.log("[clone-voice] No ELEVENLABS_API_KEY set");
    res.status(500).json({ error: "ELEVENLABS_API_KEY is not configured" });
    return;
  }

  try {
    const contentType = file.mimetype || "audio/webm";
    console.log("[clone-voice] Building FormData — name:", name, "contentType:", contentType, "bufferBytes:", file.buffer.length);

    const form = new FormData();
    form.append("name", name);
    form.append("files", file.buffer, {
      filename: "recording.webm",
      contentType,
    });
    form.append("description", "Family voice for Story Seeds app");

    const formHeaders = form.getHeaders();
    console.log("[clone-voice] Sending to ElevenLabs with headers:", { ...formHeaders, "xi-api-key": "***" });

    const response = await fetch("https://api.elevenlabs.io/v1/voices/add", {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        ...formHeaders,
      },
      body: form.getBuffer(),
    });

    const rawBody = await response.text();
    console.log("[clone-voice] ElevenLabs response:", response.status, rawBody);

    if (!response.ok) {
      let elevenlabsMessage = rawBody;
      try {
        const parsed = JSON.parse(rawBody) as { detail?: { message?: string } | string; message?: string };
        if (typeof parsed.detail === "string") elevenlabsMessage = parsed.detail;
        else if (typeof parsed.detail === "object" && parsed.detail?.message) elevenlabsMessage = parsed.detail.message;
        else if (parsed.message) elevenlabsMessage = parsed.message;
      } catch {
        // keep raw body
      }
      console.log("[clone-voice] ElevenLabs error detail:", elevenlabsMessage);
      res.status(502).json({ error: `ElevenLabs said: ${elevenlabsMessage}` });
      return;
    }

    const data = JSON.parse(rawBody) as { voice_id: string };
    console.log("[clone-voice] Success — voiceId:", data.voice_id);
    res.json({ voiceId: data.voice_id });
  } catch (err) {
    console.error("[clone-voice] Unexpected error:", err);
    res.status(500).json({ error: `Unexpected error: ${err instanceof Error ? err.message : String(err)}` });
  }
});

export default router;
