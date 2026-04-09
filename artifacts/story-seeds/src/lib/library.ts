export interface LibraryStory {
  id: string;
  childName: string;
  toy: string;
  narrator: string;
  mood: string;
  text: string;
  audio: string | null;
  createdAt: number;
}

const KEY = "storyLibrary";
const MAX = 10;

export function loadLibrary(): LibraryStory[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as LibraryStory[];
  } catch {}
  return [];
}

export function saveToLibrary(story: LibraryStory): void {
  try {
    const all = loadLibrary();
    const deduped = [story, ...all.filter((s) => s.id !== story.id)];
    localStorage.setItem(KEY, JSON.stringify(deduped.slice(0, MAX)));
  } catch {}
}
