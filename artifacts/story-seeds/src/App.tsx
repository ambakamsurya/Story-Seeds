import { useState, useEffect, useRef } from "react";
import { Stars } from "./components/Stars";
import { SetupScreen } from "./screens/SetupScreen";
import { GeneratorScreen } from "./screens/GeneratorScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { StoryScreen } from "./screens/StoryScreen";
import { SharedStoryPage } from "./screens/SharedStoryPage";
import { VoiceCardData } from "./components/VoiceCard";
import { ProgressStepper } from "./components/ProgressStepper";
import type { ActiveStory } from "./lib/types";

export type { ActiveStory };

type Screen = "setup" | "generator" | "library";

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

// Detect if we're on a shared story URL: /story/:id
function getSharedStoryId(): string | null {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const path = window.location.pathname.replace(base, "") || "/";
  const match = path.match(/^\/story\/([^/]+)/);
  return match?.[1] ?? null;
}

export default function App() {
  const sharedStoryId = useRef(getSharedStoryId()).current;

  const [screen, setScreen] = useState<Screen>(() => {
    return localStorage.getItem(SETUP_DONE_KEY) === "complete" ? "generator" : "setup";
  });

  const [voices, setVoices] = useState<VoiceCardData[]>(() =>
    makeDefaultVoices(loadVoiceLabels())
  );

  const [voiceIds, setVoiceIds] = useState<(string | null)[]>(() => loadVoiceIds());
  const [activeStory, setActiveStory] = useState<ActiveStory | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    saveVoiceLabels(voices.map((v) => v.label));
  }, [voices]);

  // Revoke old blob URL when activeStory changes
  useEffect(() => {
    if (activeStory?.audioUrl && activeStory.audioUrl !== activeBlobUrlRef.current) {
      if (activeBlobUrlRef.current) URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = activeStory.audioUrl;
    }
    if (!activeStory && activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, [activeStory]);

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

  const handleNewStory = () => {
    setActiveStory(null);
    setScreen("generator");
  };

  // Shared story page — bypass main app shell
  if (sharedStoryId) {
    return <SharedStoryPage storyId={sharedStoryId} />;
  }

  // Story playback view
  if (activeStory) {
    return (
      <>
        <Stars />
        <div className="app-shell">
          <StoryScreen
            story={activeStory.text}
            childName={activeStory.childName}
            narrator={activeStory.narrator}
            audioUrl={activeStory.audioUrl}
            shareUrl={activeStory.shareUrl}
            storyId={activeStory.id}
            onNewStory={handleNewStory}
            stepperNode={<ProgressStepper currentStep={3} />}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <Stars />
      <div className="app-shell">
        {screen === "setup" && (
          <SetupScreen
            voices={voices}
            onVoiceChange={handleVoiceChange}
            onSave={handleSave}
            stepperNode={<ProgressStepper currentStep={1} />}
          />
        )}
        {screen === "generator" && (
          <GeneratorScreen
            voices={voices}
            voiceIds={voiceIds}
            onEditVoices={() => setScreen("setup")}
            onStoryReady={setActiveStory}
            onOpenLibrary={() => setScreen("library")}
            stepperNode={<ProgressStepper currentStep={2} />}
          />
        )}
        {screen === "library" && (
          <LibraryScreen
            onPlay={setActiveStory}
            onBack={() => setScreen("generator")}
          />
        )}
      </div>
    </>
  );
}
