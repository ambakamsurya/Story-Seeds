import { VoiceCard, VoiceCardData } from "../components/VoiceCard";

interface Props {
  voices: VoiceCardData[];
  onVoiceChange: (index: number, data: Partial<VoiceCardData>) => void;
  onSave: () => void;
}

export function SetupScreen({ voices, onVoiceChange, onSave }: Props) {
  const allRecorded = voices.every((v) => v.audioBlob !== null);
  const configs = [
    { emoji: "🤱", defaultLabel: "Mom", editableLabel: false },
    { emoji: "👨", defaultLabel: "Dad", editableLabel: false },
    { emoji: "👴", defaultLabel: "Grandma / Uncle / Sister…", editableLabel: true },
  ];

  return (
    <div className="screen">
      <h1 className="screen-title">🌙 Who's telling the story tonight?</h1>
      <p className="screen-subtitle">
        Record a few seconds of each voice — we'll take care of the rest
      </p>

      <div className="voice-cards">
        {configs.map((cfg, i) => (
          <VoiceCard
            key={i}
            emoji={cfg.emoji}
            defaultLabel={cfg.defaultLabel}
            editableLabel={cfg.editableLabel}
            data={voices[i]}
            onChange={(partial) => onVoiceChange(i, partial)}
          />
        ))}
      </div>

      <div className="save-btn-wrap">
        <button
          className="btn btn-gold"
          onClick={onSave}
          disabled={!allRecorded}
        >
          {allRecorded ? "Save & Continue ✨" : "Record all 3 voices to continue"}
        </button>
        {!allRecorded && (
          <p className="save-hint">
            {voices.filter((v) => v.audioBlob).length} of 3 voices recorded
          </p>
        )}
      </div>
    </div>
  );
}
