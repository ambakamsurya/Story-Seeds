import { Router, type IRouter } from "express";
import multer from "multer";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.post("/clone-voice", upload.single("audio"), async (req, res) => {
  const name = req.body.name as string;
  const file = req.file;

  if (!file || !name) {
    res.status(400).json({ error: "Missing audio or name" });
    return;
  }

  const apiKey = process.env["ELEVENLABS_API_KEY"];
  if (!apiKey) {
    res.status(500).json({ error: "ELEVENLABS_API_KEY is not configured" });
    return;
  }

  try {
    const formData = new FormData();
    formData.append("name", name);
    formData.append(
      "files",
      new Blob([file.buffer], { type: file.mimetype || "audio/webm" }),
      "voice.webm"
    );
    formData.append("description", "Family voice for Story Seeds app");

    const response = await fetch("https://api.elevenlabs.io/v1/voices/add", {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body: formData,
    });

    if (!response.ok) {
      const text = await response.text();
      req.log.error({ status: response.status, body: text }, "ElevenLabs voice clone failed");
      res.status(502).json({ error: "Voice cloning failed — please try re-recording in a quiet room" });
      return;
    }

    const data = (await response.json()) as { voice_id: string };
    res.json({ voiceId: data.voice_id });
  } catch (err) {
    req.log.error({ err }, "Error cloning voice");
    res.status(500).json({ error: "Recording wasn't clear enough — please re-record in a quiet room" });
  }
});

export default router;
