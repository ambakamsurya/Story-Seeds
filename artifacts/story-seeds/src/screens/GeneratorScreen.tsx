import { useState, useEffect, useRef } from "react";
import { VoiceCardData } from "../components/VoiceCard";
import { StoryScreen } from "./StoryScreen";

interface Props {
  voices: VoiceCardData[];
  voiceIds: (string | null)[];
  onEditVoices: () => void;
}

const MOODS = [
  { emoji: "😄", label: "Funny" },
  { emoji: "🌙", label: "Calming" },
  { emoji: "🗺️", label: "Adventurous" },
];

const LOADING_MESSAGES = [
  "Planting your story seed... 🌱",
  "Watering it with magic... 💧",
  "Your story is blooming... 🌸",
  "Waking up your storyteller... 🎙️",
];

const VOICE_EMOJIS = ["🤱", "👨", "👴"];
const VOICE_FALLBACK_LABELS = ["Mom", "Dad", "Custom"];

const MAX_DIR = 150;
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface StoryResult {
  text: string;
  audioUrl: string | null;
  narratorLabel: string;
}

export function GeneratorScreen({ voices, voiceIds, onEditVoices }: Props) {
  const [childName, setChildName] = useState("");
  const [favToy, setFavToy] = useState("");
  const [todayEvent, setTodayEvent] = useState("");
  const [selectedVoice, setSelectedVoice] = useState<number | null>(null);
  const [mood, setMood] = useState("Calming");
  const [direction, setDirection] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StoryResult | null>(null);

  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioBlobUrlRef = useRef<string | null>(null);

  // Only show narrator cards for voices that have a voiceId
  const availableNarrators = voices
    .map((v, i) => ({ v, i, voiceId: voiceIds[i] }))
    .filter((n) => n.voiceId !== null);

  // Auto-select the only narrator if exactly one is available
  useEffect(() => {
    if (availableNarrators.length === 1 && selectedVoice === null) {
      setSelectedVoice(availableNarrators[0].i);
    }
  }, [availableNarrators.length]);

  useEffect(() => {
    if (loading) {
      setLoadingMsgIdx(0);
      loadingIntervalRef.current = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 2000);
    } else {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
        loadingIntervalRef.current = null;
      }
    }
    return () => {
      if (loadingIntervalRef.current) clearInterval(loadingIntervalRef.current);
    };
  }, [loading]);

  useEffect(() => {
    return () => {
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
        audioBlobUrlRef.current = null;
      }
    };
  }, [result]);

  const canGenerate =
    childName.trim() !== "" && favToy.trim() !== "" && selectedVoice !== null;

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setError(null);
    setLoading(true);

    const narratorLabel =
      voices[selectedVoice!].label || VOICE_FALLBACK_LABELS[selectedVoice!];
    const voiceId = voiceIds[selectedVoice!] ?? undefined;

    try {
      const res = await fetch(`${BASE}/api/generate-story`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childName,
          toy: favToy,
          todayEvent,
          mood: mood.toLowerCase(),
          storyDirection: direction || undefined,
          narrator: narratorLabel,
          voiceId,
        }),
      });

      const data = (await res.json()) as {
        story?: string;
        audio?: string | null;
        audioFormat?: string | null;
        error?: string;
      };

      if (!res.ok || data.error) {
        setError(data.error ?? "Something went wrong — try again?");
      } else if (data.story) {
        let audioUrl: string | null = null;

        if (data.audio) {
          try {
            const bytes = Uint8Array.from(atob(data.audio), (c) => c.charCodeAt(0));
            const blob = new Blob([bytes], { type: "audio/mpeg" });
            audioUrl = URL.createObjectURL(blob);
            audioBlobUrlRef.current = audioUrl;
          } catch {
            audioUrl = null;
          }
        }

        setResult({ text: data.story, audioUrl, narratorLabel });
      }
    } catch {
      setError("Something went wrong — try again?");
    } finally {
      setLoading(false);
    }
  };

  const handleNewStory = () => {
    if (audioBlobUrlRef.current) {
      URL.revokeObjectURL(audioBlobUrlRef.current);
      audioBlobUrlRef.current = null;
    }
    setResult(null);
    setChildName("");
    setFavToy("");
    setTodayEvent("");
    setSelectedVoice(availableNarrators.length === 1 ? availableNarrators[0].i : null);
    setMood("Calming");
    setDirection("");
    setError(null);
  };

  if (result !== null) {
    return (
      <StoryScreen
        story={result.text}
        childName={childName}
        narrator={result.narratorLabel}
        audioUrl={result.audioUrl}
        onNewStory={handleNewStory}
      />
    );
  }

  return (
    <div className="screen">
      <div className="top-nav">
        <span className="top-nav-title">Story Seeds</span>
        <button className="edit-voices-link" onClick={onEditVoices}>
          Edit Voices
        </button>
      </div>

      <h1 className="screen-title">✨ Tonight's Story</h1>
      <p className="screen-subtitle">A bedtime story, just for them</p>

      <div className="field">
        <label className="field-label">Child's name</label>
        <input
          className="field-input"
          value={childName}
          onChange={(e) => setChildName(e.target.value)}
          placeholder="Emma"
        />
      </div>

      <div className="field">
        <label className="field-label">Their favourite toy or character</label>
        <input
          className="field-input"
          value={favToy}
          onChange={(e) => setFavToy(e.target.value)}
          placeholder="Gerald the elephant"
        />
      </div>

      <div className="field">
        <label className="field-label">One thing that happened today</label>
        <input
          className="field-input"
          value={todayEvent}
          onChange={(e) => setTodayEvent(e.target.value)}
          placeholder="She lost her shoe in the garden"
        />
      </div>

      <div className="divider" />

      <div className="section-label">Who's telling the story tonight?</div>
      <div className="storyteller-grid">
        {availableNarrators.map(({ v, i }) => (
          <button
            key={i}
            className={`storyteller-card${selectedVoice === i ? " active" : ""}`}
            onClick={() => setSelectedVoice(i)}
          >
            <span className="storyteller-emoji">{VOICE_EMOJIS[i]}</span>
            <span className="storyteller-name">
              {v.label || VOICE_FALLBACK_LABELS[i]}
            </span>
          </button>
        ))}
      </div>

      <div className="divider" />

      <div className="section-label">Story mood</div>
      <div className="mood-row">
        {MOODS.map((m) => (
          <button
            key={m.label}
            className={`mood-pill${mood === m.label ? " active" : ""}`}
            onClick={() => setMood(m.label)}
          >
            <span>{m.emoji}</span>
            {m.label}
          </button>
        ))}
      </div>

      <div className="field">
        <label className="field-label">Anything specific? (optional)</label>
        <textarea
          className="field-textarea"
          value={direction}
          onChange={(e) => setDirection(e.target.value.slice(0, MAX_DIR))}
          placeholder="Make the elephant fly… end with a rainbow…"
          rows={3}
        />
        <div className={`char-counter${direction.length >= MAX_DIR ? " limit" : ""}`}>
          {direction.length}/{MAX_DIR}
        </div>
      </div>

      <button
        className="btn btn-gold"
        onClick={handleGenerate}
        disabled={!canGenerate || loading}
        style={{ marginTop: 4 }}
      >
        {loading ? LOADING_MESSAGES[loadingMsgIdx] : "✨ Generate My Story"}
      </button>

      {error && <p className="generate-error">{error}</p>}
    </div>
  );
}
