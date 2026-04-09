import React, { useState, useEffect, useRef } from "react";
import { VoiceCardData } from "../components/VoiceCard";
import { saveToLibrary } from "../lib/library";
import type { ActiveStory } from "../lib/types";

interface Props {
  voices: VoiceCardData[];
  voiceIds: (string | null)[];
  onEditVoices: () => void;
  onStoryReady: (story: ActiveStory) => void;
  onOpenLibrary: () => void;
  stepperNode?: React.ReactNode;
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

export function GeneratorScreen({ voices, voiceIds, onEditVoices, onStoryReady, onOpenLibrary, stepperNode }: Props) {
  const [childName, setChildName] = useState("");
  const [favToy, setFavToy] = useState("");
  const [todayEvent, setTodayEvent] = useState("");
  const [selectedVoice, setSelectedVoice] = useState<number | null>(null);
  const [mood, setMood] = useState("Calming");
  const [direction, setDirection] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const availableNarrators = voices
    .map((v, i) => ({ v, i, voiceId: voiceIds[i] }))
    .filter((n) => n.voiceId !== null);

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

  const canGenerate = childName.trim() !== "" && favToy.trim() !== "" && selectedVoice !== null;

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setError(null);
    setLoading(true);

    const narratorLabel = voices[selectedVoice!].label || VOICE_FALLBACK_LABELS[selectedVoice!];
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
        return;
      }

      if (!data.story) {
        setError("Something went wrong — try again?");
        return;
      }

      const id = crypto.randomUUID();
      const audioBase64 = data.audio ?? null;

      let audioUrl: string | null = null;
      if (audioBase64) {
        try {
          const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
          const blob = new Blob([bytes], { type: "audio/mpeg" });
          audioUrl = URL.createObjectURL(blob);
        } catch {
          audioUrl = null;
        }
      }

      // Save to localStorage library
      saveToLibrary({
        id,
        childName,
        toy: favToy,
        narrator: narratorLabel,
        mood: mood.toLowerCase(),
        text: data.story,
        audio: audioBase64,
        createdAt: Date.now(),
      });

      // Save to server for share links (fire and capture shareUrl)
      let shareUrl: string | null = null;
      try {
        const saveRes = await fetch(`${BASE}/api/save-story`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            childName,
            toy: favToy,
            narrator: narratorLabel,
            mood: mood.toLowerCase(),
            text: data.story,
            audio: audioBase64,
            createdAt: Date.now(),
          }),
        });
        if (saveRes.ok) {
          const saveData = (await saveRes.json()) as { shareUrl?: string };
          shareUrl = saveData.shareUrl ?? null;
        }
      } catch {}

      onStoryReady({ id, text: data.story, childName, narrator: narratorLabel, audioUrl, shareUrl });
    } catch {
      setError("Something went wrong — try again?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen">
      {stepperNode}
      <div className="top-nav">
        <span className="top-nav-title">Story Seeds</span>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button className="edit-voices-link" onClick={onOpenLibrary} title="Past Stories">
            📚
          </button>
          <button className="edit-voices-link" onClick={onEditVoices}>
            Edit Voices
          </button>
        </div>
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
