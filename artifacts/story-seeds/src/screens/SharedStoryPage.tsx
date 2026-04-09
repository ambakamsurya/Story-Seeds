import { useEffect, useState } from "react";
import { StoryScreen } from "./StoryScreen";
import { Stars } from "../components/Stars";

interface Props {
  storyId: string;
}

interface SharedStory {
  id: string;
  childName: string;
  narrator: string;
  text: string;
  audio: string | null;
  shareUrl?: string;
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function base64ToAudioUrl(b64: string): string | null {
  try {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: "audio/mpeg" });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export function SharedStoryPage({ storyId }: Props) {
  const [story, setStory] = useState<SharedStory | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let blobUrl: string | null = null;

    async function load() {
      try {
        const res = await fetch(`${BASE}/api/story/${storyId}`);
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = (await res.json()) as SharedStory;
        setStory(data);
        if (data.audio) {
          blobUrl = base64ToAudioUrl(data.audio);
          setAudioUrl(blobUrl);
        }
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    void load();

    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [storyId]);

  if (loading) {
    return (
      <>
        <Stars />
        <div className="app-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <p style={{ color: "var(--text-muted)", fontSize: 16 }}>Loading story… 🌙</p>
        </div>
      </>
    );
  }

  if (notFound || !story) {
    return (
      <>
        <Stars />
        <div className="app-shell">
          <div className="screen" style={{ textAlign: "center", paddingTop: 60 }}>
            <p style={{ fontSize: 48, marginBottom: 16 }}>🌙</p>
            <h1 className="screen-title" style={{ fontSize: 22 }}>
              This story has wandered off...
            </h1>
            <p className="screen-subtitle">Make a new one ✨</p>
            <a href={import.meta.env.BASE_URL} className="btn btn-gold" style={{ display: "inline-block", marginTop: 24, textDecoration: "none" }}>
              ✨ Make one for your child →
            </a>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Stars />
      <div className="app-shell">
        <div className="share-page-banner">
          <span>🌙 {story.childName}'s bedtime story</span>
          <a href={import.meta.env.BASE_URL} className="share-page-cta">
            ✨ Make one for your child →
          </a>
        </div>
        <StoryScreen
          story={story.text}
          childName={story.childName}
          narrator={story.narrator}
          audioUrl={audioUrl}
          shareUrl={`/story/${storyId}`}
          storyId={storyId}
          onNewStory={() => { window.location.href = import.meta.env.BASE_URL; }}
        />
      </div>
    </>
  );
}
