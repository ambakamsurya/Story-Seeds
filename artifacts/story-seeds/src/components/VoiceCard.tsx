import { useState, useRef, useCallback, useEffect } from "react";

export interface VoiceCardData {
  emoji: string;
  label: string;
  audioBlob: Blob | null;
  duration: number;
}

interface Props {
  emoji: string;
  defaultLabel: string;
  editableLabel?: boolean;
  data: VoiceCardData;
  onChange: (data: Partial<VoiceCardData>) => void;
}

const MIN_SECONDS = 30;

function formatTime(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getBestMimeType(): string {
  if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) return "audio/webm;codecs=opus";
  if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
  if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) return "audio/ogg;codecs=opus";
  if (MediaRecorder.isTypeSupported("audio/ogg")) return "audio/ogg";
  return "";
}

export function VoiceCard({ emoji, defaultLabel, editableLabel, data, onChange }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [mimeType, setMimeType] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setMimeType(getBestMimeType());
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const detectedMime = getBestMimeType();
      setMimeType(detectedMime);

      const mrOptions = detectedMime ? { mimeType: detectedMime } : {};
      const mr = new MediaRecorder(stream, mrOptions);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        const blobType = detectedMime || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        onChange({ audioBlob: blob, duration: elapsed });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      mr.start(100);
      setIsRecording(true);
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } catch {
      alert("Microphone access is required to record voices. Please allow microphone access in your browser.");
    }
  }, [elapsed, onChange]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  const handleReRecord = useCallback(() => {
    onChange({ audioBlob: null, duration: 0 });
    setElapsed(0);
  }, [onChange]);

  const tooShort = isRecording && elapsed < MIN_SECONDS;
  const remaining = MIN_SECONDS - elapsed;
  const isRecorded = !!data.audioBlob;

  return (
    <div className={`voice-card${isRecorded ? " recorded" : ""}`}>
      <div className="voice-card-header">
        <div className="voice-card-label">
          <span className="voice-emoji">{emoji}</span>
          {editableLabel ? (
            <input
              className="voice-name-input"
              value={data.label}
              onChange={(e) => onChange({ label: e.target.value })}
              placeholder={defaultLabel}
              maxLength={20}
            />
          ) : (
            <span className="voice-name">{data.label}</span>
          )}
        </div>

        {isRecorded && !isRecording && (
          <div className="voice-status">
            <CheckIcon />
            Ready
          </div>
        )}
      </div>

      {isRecording && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div className="recording-indicator">
            <div className="recording-dot" />
            <span>Recording…</span>
            <span className="recording-timer">{formatTime(elapsed)}</span>
          </div>
          {tooShort && elapsed > 0 && (
            <div className="recording-nudge">
              Keep going… ({remaining}s more)
            </div>
          )}
        </div>
      )}

      <div className="voice-card-footer">
        {!isRecorded && !isRecording && (
          <button className="btn btn-primary" onClick={startRecording}>
            <MicIcon />
            Record Voice
          </button>
        )}

        {isRecording && (
          <button
            className={`btn ${tooShort ? "btn-ghost" : "btn-recording"}`}
            onClick={stopRecording}
            disabled={tooShort}
            title={tooShort ? `Record at least ${remaining}s more` : "Stop recording"}
          >
            <StopIcon />
            {tooShort ? `${remaining}s to go…` : "Stop Recording"}
          </button>
        )}

        {isRecorded && !isRecording && (
          <>
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
              {formatTime(data.duration)} recorded
              {mimeType && (
                <span style={{ marginLeft: 6, opacity: 0.5, fontSize: 11 }}>
                  ({mimeType.split(";")[0].replace("audio/", "")})
                </span>
              )}
            </div>
            <button className="btn btn-ghost" onClick={handleReRecord}>
              Re-record
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg className="mic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
