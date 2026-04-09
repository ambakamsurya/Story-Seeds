import { useState, useEffect } from "react";
import { Stars } from "./components/Stars";
import { SetupScreen } from "./screens/SetupScreen";
import { GeneratorScreen } from "./screens/GeneratorScreen";
import { VoiceCardData } from "./components/VoiceCard";

type Screen = "setup" | "generator";

const VOICE_LABELS_KEY = "storySeeds_voiceLabels";
const VOICE_IDS_KEY = "storySeeds_voiceIds";
const SETUP_DONE_KEY = "storySeeds_familySetup";

const DEFAULT_LABELS = ["Mom", "Dad", ""];

function loadVoiceLabels(): string[] {
  try {
    const raw = localStorage.getItem(VOICE_LABELS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length === 3) return parsed as string[];
    }
  } catch {}
  return DEFAULT_LABELS;
}

function loadVoiceIds(): (string | null)[] {
  try {
    const raw = localStorage.getItem(VOICE_IDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length === 3) return parsed as (string | null)[];
    }
  } catch {}
  return [null, null, null];
}

function saveVoiceLabels(labels: string[]) {
  localStorage.setItem(VOICE_LABELS_KEY, JSON.stringify(labels));
}

function makeDefaultVoices(labels: string[]): VoiceCardData[] {
  return labels.map((label) => ({
    emoji: "",
    label,
    audioBlob: null,
    duration: 0,
  }));
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => {
    return localStorage.getItem(SETUP_DONE_KEY) === "complete" ? "generator" : "setup";
  });

  const [voices, setVoices] = useState<VoiceCardData[]>(() =>
    makeDefaultVoices(loadVoiceLabels())
  );

  const [voiceIds, setVoiceIds] = useState<(string | null)[]>(() => loadVoiceIds());

  useEffect(() => {
    saveVoiceLabels(voices.map((v) => v.label));
  }, [voices]);

  const handleVoiceChange = (index: number, partial: Partial<VoiceCardData>) => {
    setVoices((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...partial };
      return next;
    });
  };

  const handleSave = (ids: (string | null)[]) => {
    localStorage.setItem(SETUP_DONE_KEY, "complete");
    localStorage.setItem(VOICE_IDS_KEY, JSON.stringify(ids));
    setVoiceIds(ids);
    setScreen("generator");
  };

  const handleEditVoices = () => {
    setScreen("setup");
  };

  return (
    <>
      <Stars />
      <div className="app-shell">
        {screen === "setup" ? (
          <SetupScreen
            voices={voices}
            onVoiceChange={handleVoiceChange}
            onSave={handleSave}
          />
        ) : (
          <GeneratorScreen
            voices={voices}
            voiceIds={voiceIds}
            onEditVoices={handleEditVoices}
          />
        )}
      </div>
    </>
  );
}
