import { useState } from "react";
import { VoiceCard, VoiceCardData } from "../components/VoiceCard";

interface Props {
  voices: VoiceCardData[];
  onVoiceChange: (index: number, data: Partial<VoiceCardData>) => void;
  onSave: (voiceIds: (string | null)[]) => void;
}

type UploadState = "idle" | "uploading" | "done" | "error" | "skipped";

const VOICE_NAMES = ["StorySeed_Mom", "StorySeed_Dad"];
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const CONFIGS = [
  { emoji: "🤱", defaultLabel: "Mom", editableLabel: false },
  { emoji: "👨", defaultLabel: "Dad", editableLabel: false },
  { emoji: "👴", defaultLabel: "Grandma / Uncle / Sister…", editableLabel: true },
];

export function SetupScreen({ voices, onVoiceChange, onSave }: Props) {
  const [uploadStates, setUploadStates] = useState<UploadState[]>(["idle", "idle", "idle"]);
  const [isSaving, setIsSaving] = useState(false);

  const recordedCount = voices.filter((v) => v.audioBlob !== null).length;
  const anyRecorded = recordedCount > 0;
  const anyError = uploadStates.some((s) => s === "error");

  const setUploadState = (index: number, state: UploadState) => {
    setUploadStates((prev) => {
      const next = [...prev];
      next[index] = state;
      return next;
    });
  };

  const handleSave = async () => {
    if (!anyRecorded || isSaving) return;
    setIsSaving(true);

    // Mark each slot: uploading if recorded, skipped if not
    setUploadStates(
      voices.map((v) => (v.audioBlob ? "uploading" : "skipped"))
    );

    const voiceNames = [
      VOICE_NAMES[0],
      VOICE_NAMES[1],
      `StorySeed_${voices[2].label || "Custom"}`,
    ];

    const results = await Promise.all(
      voices.map(async (voice, i) => {
        // Skip unrecorded slots — no API call, no voiceId
        if (!voice.audioBlob) return null;

        try {
          const formData = new FormData();
          formData.append("audio", voice.audioBlob, "voice.webm");
          formData.append("name", voiceNames[i]);

          const res = await fetch(`${BASE}/api/clone-voice`, {
            method: "POST",
            body: formData,
          });

          const data = (await res.json()) as { voiceId?: string; error?: string };

          if (!res.ok || !data.voiceId) {
            throw new Error(data.error ?? "Upload failed");
          }

          setUploadState(i, "done");
          return data.voiceId;
        } catch {
          setUploadState(i, "error");
          return null;
        }
      })
    );

    setIsSaving(false);

    // Proceed if at least one voiceId was obtained
    const atLeastOneSuccess = results.some((id) => id !== null);
    if (atLeastOneSuccess) {
      onSave(results);
    }
  };

  const getBtnLabel = () => {
    if (!anyRecorded) return "Record at least one voice to continue";
    if (isSaving) return "Creating your voices...";
    if (anyError) return "Retry — some uploads failed";
    return "Save & Continue ✨";
  };

  return (
    <div className="screen">
      <h1 className="screen-title">🌙 Who's telling the story tonight?</h1>
      <p className="screen-subtitle">
        Record a few seconds of each voice — we'll take care of the rest
      </p>

      <div className="voice-cards">
        {CONFIGS.map((cfg, i) => {
          const isRecorded = !!voices[i].audioBlob;
          return (
            <div
              key={i}
              className="voice-card-wrapper"
              style={{ opacity: isRecorded ? 1 : 0.6, transition: "opacity 0.3s ease" }}
            >
              {!isRecorded && (
                <span className="optional-badge">Optional</span>
              )}
              <VoiceCard
                emoji={cfg.emoji}
                defaultLabel={cfg.defaultLabel}
                editableLabel={cfg.editableLabel}
                data={voices[i]}
                onChange={(partial) => onVoiceChange(i, partial)}
              />
              <UploadStatus state={uploadStates[i]} />
            </div>
          );
        })}
      </div>

      <div className="save-btn-wrap">
        <button
          className="btn btn-gold"
          onClick={handleSave}
          disabled={!anyRecorded || isSaving}
        >
          {isSaving && <Spinner />}
          {getBtnLabel()}
        </button>
        {anyRecorded && recordedCount < 3 && !isSaving && (
          <p className="save-hint">
            {recordedCount} of 3 voices recorded — the rest are optional
          </p>
        )}
      </div>
    </div>
  );
}

function UploadStatus({ state }: { state: UploadState }) {
  if (state === "idle" || state === "skipped") return null;

  if (state === "uploading") {
    return (
      <div className="upload-status uploading">
        <Spinner size={12} />
        Creating your voice… ✨
      </div>
    );
  }

  if (state === "done") {
    return <div className="upload-status done">🎙️ Voice ready!</div>;
  }

  return (
    <div className="upload-status error">
      Try re-recording — needs to be clearer
    </div>
  );
}

function Spinner({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}
    >
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}
