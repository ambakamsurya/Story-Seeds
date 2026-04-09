import { useState } from "react";
import { loadLibrary, LibraryStory } from "../lib/library";
import type { ActiveStory } from "../lib/types";

interface Props {
  onPlay: (story: ActiveStory) => void;
  onBack: () => void;
}

function formatDate(ts: number): string {
  const now = Date.now();
  const diff = now - ts;
  const day = 24 * 60 * 60 * 1000;
  if (diff < day) return "Tonight";
  if (diff < 2 * day) return "Yesterday";
  return new Date(ts).toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

function base64ToAudioUrl(b64: string): string | null {
  try {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: "audio/mpeg" });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export function LibraryScreen({ onPlay, onBack }: Props) {
  const [stories] = useState<LibraryStory[]>(() => loadLibrary());

  const handlePlay = (s: LibraryStory) => {
    const audioUrl = s.audio ? base64ToAudioUrl(s.audio) : null;
    onPlay({
      id: s.id,
      text: s.text,
      childName: s.childName,
      narrator: s.narrator,
      audioUrl,
      shareUrl: `/story/${s.id}`,
    });
  };

  return (
    <div className="screen">
      <div className="top-nav">
        <span className="top-nav-title">Story Seeds</span>
        <button className="edit-voices-link" onClick={onBack}>
          ← Back
        </button>
      </div>

      <h1 className="screen-title">🌙 Your Story Library</h1>

      {stories.length === 0 ? (
        <div className="library-empty">
          <p>No stories yet...</p>
          <p className="library-empty-hint">Generate your first one ✨</p>
          <button className="btn btn-gold" onClick={onBack} style={{ marginTop: 24 }}>
            ✨ Make a Story
          </button>
        </div>
      ) : (
        <div className="library-list">
          {stories.map((s) => (
            <div key={s.id} className="library-card">
              <div className="library-card-top">
                <div className="library-card-title">
                  {s.childName} &amp; {s.toy}
                </div>
                <div className="library-card-date">{formatDate(s.createdAt)}</div>
              </div>
              <div className="library-card-meta">
                <span className="library-narrator">{s.narrator}</span>
                <span className="mood-tag">{s.mood}</span>
              </div>
              <button className="btn btn-primary library-play-btn" onClick={() => handlePlay(s)}>
                ▶ Play Story
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
