import { useState } from "react";
import { VoiceCardData } from "../components/VoiceCard";

interface Props {
  voices: VoiceCardData[];
  onEditVoices: () => void;
}

const MOODS = [
  { emoji: "😄", label: "Funny" },
  { emoji: "🌙", label: "Calming" },
  { emoji: "🗺️", label: "Adventurous" },
];

export function GeneratorScreen({ voices, onEditVoices }: Props) {
  const [childName, setChildName] = useState("");
  const [favToy, setFavToy] = useState("");
  const [todayEvent, setTodayEvent] = useState("");
  const [selectedVoice, setSelectedVoice] = useState<number | null>(null);
  const [mood, setMood] = useState("Calming");
  const [direction, setDirection] = useState("");

  const MAX_DIR = 150;

  const canGenerate = childName.trim() !== "" && favToy.trim() !== "" && selectedVoice !== null;

  const handleGenerate = () => {
    const narrator = voices[selectedVoice!];
    console.log({
      childName,
      favToy,
      todayEvent,
      narrator: narrator.label,
      mood,
      direction,
    });
  };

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
        {voices.map((v, i) => (
          <button
            key={i}
            className={`storyteller-card${selectedVoice === i ? " active" : ""}`}
            onClick={() => setSelectedVoice(i)}
          >
            <span className="storyteller-emoji">
              {["🤱", "👨", "👴"][i]}
            </span>
            <span className="storyteller-name">
              {v.label || ["Mom", "Dad", "Custom"][i]}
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
        disabled={!canGenerate}
        style={{ marginTop: 4 }}
      >
        ✨ Generate My Story
      </button>
    </div>
  );
}
