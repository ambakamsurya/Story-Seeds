import { useEffect, useRef } from "react";

interface Props {
  story: string;
  childName: string;
  narrator: string;
  onNewStory: () => void;
}

function highlightName(text: string, name: string): React.ReactNode[] {
  if (!name.trim()) return [text];
  const regex = new RegExp(`(${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <span key={i} style={{ color: "var(--gold)", fontWeight: 600 }}>
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function StoryScreen({ story, childName, narrator, onNewStory }: Props) {
  const paragraphs = story
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [story]);

  return (
    <div className="screen" ref={scrollRef}>
      <div className="top-nav">
        <span className="top-nav-title" style={{ fontStyle: "italic", color: "var(--gold)", opacity: 0.8 }}>
          Narrated by {narrator}
        </span>
        <button className="edit-voices-link" onClick={onNewStory}>
          ✨ New Story
        </button>
      </div>

      <h1 className="screen-title" style={{ marginBottom: 24, fontSize: 22 }}>
        🌙 A Story Just for You
      </h1>

      <div className="story-body">
        {paragraphs.map((para, i) => (
          <p
            key={i}
            className="story-paragraph"
            style={{
              animationDelay: `${i * 0.5}s`,
            }}
          >
            {highlightName(para, childName)}
          </p>
        ))}
      </div>

      <div className="story-actions">
        <button
          className="btn btn-ghost"
          disabled
          style={{ flex: 1, opacity: 0.5, cursor: "not-allowed" }}
          title="Voice narration coming soon"
        >
          🔊 Play Story
        </button>
        <button className="btn btn-gold" onClick={onNewStory} style={{ flex: 1 }}>
          ✨ New Story
        </button>
      </div>
    </div>
  );
}
