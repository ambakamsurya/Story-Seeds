import React, { useEffect, useRef, useState } from "react";

interface Props {
  story: string;
  childName: string;
  narrator: string;
  audioUrl: string | null;
  shareUrl: string | null;
  storyId: string;
  onNewStory: () => void;
  stepperNode?: React.ReactNode;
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

function formatTime(secs: number) {
  const s = Math.floor(secs);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function StoryScreen({ story, childName, narrator, audioUrl, shareUrl, onNewStory, stepperNode }: Props) {
  const paragraphs = story
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const audioRef = useRef<HTMLAudioElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeParagraph, setActiveParagraph] = useState(-1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!audioUrl || !audioRef.current) return;
    const audio = audioRef.current;
    const handleCanPlay = () => { audio.play().catch(() => {}); };
    audio.addEventListener("canplaythrough", handleCanPlay);
    return () => audio.removeEventListener("canplaythrough", handleCanPlay);
  }, [audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDurationChange = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => { setIsPlaying(false); setCurrentTime(0); };
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const idx = Math.floor(currentTime / 15);
    setActiveParagraph(Math.min(idx, paragraphs.length - 1));
  }, [currentTime, isPlaying, paragraphs.length]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) { audio.pause(); } else { audio.play().catch(() => {}); }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = pct * duration;
  };

  const handleShare = async () => {
    if (!shareUrl) return;
    const fullUrl = window.location.origin + shareUrl;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link to share:", fullUrl);
    }
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="screen">
      {stepperNode}
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} preload="auto" style={{ display: "none" }} />
      )}

      <div className="top-nav">
        <span className="top-nav-title" style={{ fontStyle: "italic", color: "var(--gold)", opacity: 0.8 }}>
          Narrated by {narrator}
        </span>
        <button className="edit-voices-link" onClick={onNewStory}>
          ✨ New Story
        </button>
      </div>

      <h1 className="screen-title" style={{ marginBottom: 20, fontSize: 22 }}>
        🌙 A Story Just for You
      </h1>

      {audioUrl ? (
        <div className="audio-player">
          <button className="play-btn" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Play"}>
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>
          <div className="player-right">
            <div
              className="progress-track"
              ref={progressBarRef}
              onClick={handleSeek}
              role="slider"
              aria-label="Story progress"
            >
              <div className="progress-fill" style={{ width: `${progress}%` }} />
              <div className="progress-thumb" style={{ left: `${progress}%` }} />
            </div>
            <div className="time-display">
              <span>{formatTime(currentTime)}</span>
              <span>{duration > 0 ? formatTime(duration) : "--:--"}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="audio-fallback">
          Audio unavailable — here's your story to read aloud
        </div>
      )}

      <div className="story-body">
        {paragraphs.map((para, i) => (
          <p
            key={i}
            className={`story-paragraph${activeParagraph === i ? " active-para" : ""}`}
            style={{ animationDelay: `${i * 0.5}s` }}
          >
            {highlightName(para, childName)}
          </p>
        ))}
      </div>

      <div className="story-actions">
        <button className="btn btn-gold" onClick={onNewStory} style={{ flex: 1 }}>
          ✨ New Story
        </button>
        {shareUrl && (
          <button className="btn btn-share" onClick={handleShare}>
            {copied ? "✅ Copied!" : "🔗 Share"}
          </button>
        )}
      </div>

      <div className="story-saved-badge">
        ✅ Saved to your library
      </div>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}
