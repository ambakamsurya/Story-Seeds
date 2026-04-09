import { Router, type IRouter } from "express";
import { promises as fs } from "fs";
import path from "path";

const router: IRouter = Router();
const STORIES_FILE = path.join(process.cwd(), "stories.json");
const MAX_STORIES = 100;

interface StoryRecord {
  id: string;
  childName: string;
  toy: string;
  narrator: string;
  mood: string;
  text: string;
  audio: string | null;
  createdAt: number;
}

async function readStories(): Promise<StoryRecord[]> {
  try {
    const raw = await fs.readFile(STORIES_FILE, "utf-8");
    return JSON.parse(raw) as StoryRecord[];
  } catch {
    return [];
  }
}

async function writeStories(stories: StoryRecord[]): Promise<void> {
  await fs.writeFile(STORIES_FILE, JSON.stringify(stories, null, 2), "utf-8");
}

router.post("/save-story", async (req, res) => {
  const story = req.body as StoryRecord;
  if (!story.id || !story.text) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  try {
    const stories = await readStories();
    const deduped = [story, ...stories.filter((s) => s.id !== story.id)];
    await writeStories(deduped.slice(0, MAX_STORIES));
    res.json({ shareUrl: `/story/${story.id}` });
  } catch (err) {
    console.error("[save-story] Error:", err);
    res.status(500).json({ error: "Failed to save story" });
  }
});

router.get("/story/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const stories = await readStories();
    const story = stories.find((s) => s.id === id);
    if (!story) {
      res.status(404).json({ error: "Story not found" });
      return;
    }
    res.json(story);
  } catch (err) {
    console.error("[story/:id] Error:", err);
    res.status(500).json({ error: "Failed to load story" });
  }
});

export default router;
