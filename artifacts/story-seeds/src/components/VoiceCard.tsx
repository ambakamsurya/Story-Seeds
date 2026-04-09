import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";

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

const SCRIPT =
  "Once upon a time, in a land not too far away, there lived a child who believed in magic. Every evening, as the sun painted the sky orange and pink, they would sit by the window and wonder... what adventure awaits tonight? The stars would twinkle softly, and the wind would whisper secrets only they could hear. And somewhere, not too far away, someone who loved them very much was thinking of them too.";

const SCRIPT_WORDS = SCRIPT.split(/\s+/);
const WORDS_PER_SECOND = SCRIPT_WORDS.length / 30;
const AUTO_STOP_SECS = 30;
const TIPS_KEY = "recordingTipsShown";

type OverlayMode = "none" | "tips" | "teleprompter" | "recording" | "reviewing";

function formatTime(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VoiceCard({ emoji, defaultLabel, editableLabel, data, onChange }: Props) {
  const [overlayMode, setOverlayMode] = useState<OverlayMode>("none");
  const [elapsed, setElapsed] = useState(0);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [pendingDuration, setPendingDuration] = useState(0);
  const [volumeFeedback, setVolumeFeedback] = useState<"low" | "good" | "high">("good");
  const [isPlayingReview, setIsPlayingReview] = useState(false);
  const [reviewBlobUrl, setReviewBlobUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number | null>(null);
  const reviewAudioRef = useRef<HTMLAudioElement | null>(null);
  const volumeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);
  const elapsedRef = useRef(0);

  useEffect(() => { elapsedRef.current = elapsed; }, [elapsed]);

  // Auto-stop at 30 seconds
  useEffect(() => {
    if (overlayMode === "recording" && elapsed >= AUTO_STOP_SECS) {
      cancelledRef.current = false;
      doStop();
    }
  }, [elapsed, overlayMode]);

  // Tips auto-dismiss after 3 seconds
  useEffect(() => {
    if (overlayMode !== "tips") return;
    const t = setTimeout(() => {
      localStorage.setItem(TIPS_KEY, "true");
      setOverlayMode("teleprompter");
    }, 3000);
    return () => clearTimeout(t);
  }, [overlayMode]);

  // Review blob URL lifecycle
  useEffect(() => {
    if (overlayMode === "reviewing" && pendingBlob) {
      const url = URL.createObjectURL(pendingBlob);
      setReviewBlobUrl(url);
      const audio = new Audio(url);
      audio.onended = () => setIsPlayingReview(false);
      reviewAudioRef.current = audio;
      return () => {
        audio.pause();
        reviewAudioRef.current = null;
        URL.revokeObjectURL(url);
        setReviewBlobUrl(null);
      };
    }
  }, [overlayMode, pendingBlob]);

  useEffect(() => { return () => teardown(); }, []);

  const teardown = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (volumeIntervalRef.current) { clearInterval(volumeIntervalRef.current); volumeIntervalRef.current = null; }
    if (animFrameRef.current) { cancelAnimationFrame(animFrameRef.current); animFrameRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (audioCtxRef.current) { audioCtxRef.current.close().catch(() => {}); audioCtxRef.current = null; }
    analyserRef.current = null;
  };

  const drawWaveform = useCallback(() => {
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;
    if (!analyser || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLen = analyser.frequencyBinCount;
    const dataArr = new Uint8Array(bufferLen);
    analyser.getByteFrequencyData(dataArr);

    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const bars = 20, gap = 3;
    const bw = (W - gap * (bars - 1)) / bars;
    const step = Math.floor(bufferLen / bars);

    for (let i = 0; i < bars; i++) {
      let sum = 0;
      for (let j = 0; j < step; j++) sum += dataArr[i * step + j];
      const avg = sum / step;
      const bh = Math.max(4, (avg / 255) * H);
      ctx.fillStyle = "rgba(192, 132, 252, 0.85)";
      ctx.fillRect(i * (bw + gap), (H - bh) / 2, bw, bh);
    }

    animFrameRef.current = requestAnimationFrame(drawWaveform);
  }, []);

  const doStop = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (volumeIntervalRef.current) { clearInterval(volumeIntervalRef.current); volumeIntervalRef.current = null; }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const audioCtx = new AudioContext();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.75;
      audioCtx.createMediaStreamSource(stream).connect(analyser);
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };

      mr.onstop = () => {
        if (animFrameRef.current) { cancelAnimationFrame(animFrameRef.current); animFrameRef.current = null; }
        if (audioCtxRef.current) { audioCtxRef.current.close().catch(() => {}); audioCtxRef.current = null; }
        analyserRef.current = null;
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;

        if (cancelledRef.current) {
          cancelledRef.current = false;
          setPendingBlob(null);
          setElapsed(0);
          setOverlayMode("teleprompter");
          return;
        }

        const blobType = mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        setPendingBlob(blob);
        setPendingDuration(elapsedRef.current);
        setOverlayMode("reviewing");
      };

      mr.start(100);
      setElapsed(0);
      elapsedRef.current = 0;
      setVolumeFeedback("good");
      setOverlayMode("recording");

      timerRef.current = setInterval(() => setElapsed(prev => prev + 1), 1000);
      animFrameRef.current = requestAnimationFrame(drawWaveform);

      volumeIntervalRef.current = setInterval(() => {
        if (!analyserRef.current) return;
        const buf = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        setVolumeFeedback(avg < 20 ? "low" : avg > 180 ? "high" : "good");
      }, 500);

    } catch {
      alert("Microphone access is required to record voices. Please allow microphone access in your browser.");
      setOverlayMode("teleprompter");
    }
  }, [drawWaveform]);

  const handleClickRecord = () => {
    if (localStorage.getItem(TIPS_KEY) !== "true") {
      setOverlayMode("tips");
    } else {
      setOverlayMode("teleprompter");
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (overlayMode === "recording") return; // can't close while recording
    if (overlayMode === "tips") localStorage.setItem(TIPS_KEY, "true");
    setOverlayMode("none");
  };

  const handleStopRecording = () => {
    cancelledRef.current = false;
    doStop();
  };

  const handleCancelRecording = () => {
    cancelledRef.current = true;
    doStop();
  };

  const handleConfirm = () => {
    if (!pendingBlob) return;
    onChange({ audioBlob: pendingBlob, duration: pendingDuration });
    setPendingBlob(null);
    setOverlayMode("none");
  };

  const handleReRecord = () => {
    if (reviewAudioRef.current) reviewAudioRef.current.pause();
    setIsPlayingReview(false);
    setPendingBlob(null);
    setElapsed(0);
    setOverlayMode("teleprompter");
  };

  const handlePlayReview = () => {
    const audio = reviewAudioRef.current;
    if (!audio) return;
    if (isPlayingReview) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlayingReview(false);
    } else {
      audio.play().catch(() => {});
      setIsPlayingReview(true);
    }
  };

  const highlightedCount =
    overlayMode === "recording"
      ? Math.min(Math.floor(elapsed * WORDS_PER_SECOND), SCRIPT_WORDS.length)
      : overlayMode === "reviewing" ? SCRIPT_WORDS.length : 0;

  const isRecorded = !!data.audioBlob;

  const VOLUME_TEXT = {
    low: "📢 Speak a little louder",
    good: "✨ Sounds great, keep going!",
    high: "📉 Move phone slightly further",
  };

  // ── Overlay portal ──────────────────────────────────────────────────────────
  const overlayEl = overlayMode !== "none" && (
    <div className="rc-backdrop" onClick={handleBackdropClick}>

      {/* Tips card */}
      {overlayMode === "tips" && (
        <div className="rc-modal" onClick={e => e.stopPropagation()}>
          <div className="rc-modal-header">
            <span className="rc-modal-title">Before you record…</span>
            <button className="rc-close" onClick={() => { localStorage.setItem(TIPS_KEY, "true"); setOverlayMode("teleprompter"); }}>✕</button>
          </div>
          <div className="rc-divider" />
          <div className="tips-list">
            <div className="tip-item">🔇 Find a quiet spot</div>
            <div className="tip-item">📱 Phone 6 inches from mouth</div>
            <div className="tip-item">🗣️ Speak naturally, don't rush</div>
            <div className="tip-item">📖 Read the script below</div>
          </div>
          <div className="tips-autodismiss">Continuing in a moment…</div>
        </div>
      )}

      {/* Main recording modal */}
      {(overlayMode === "teleprompter" || overlayMode === "recording" || overlayMode === "reviewing") && (
        <div className="rc-modal" onClick={e => e.stopPropagation()}>
          {/* Header */}
          <div className="rc-modal-header">
            <span className="rc-modal-title">🎙️ Recording — {data.label || defaultLabel}</span>
            {overlayMode !== "recording" && (
              <button className="rc-close" onClick={() => setOverlayMode("none")}>✕</button>
            )}
          </div>
          <div className="rc-divider" />

          {/* Script */}
          <div className="rc-script-box">
            {SCRIPT_WORDS.map((word, i) => (
              <span key={i} className={i < highlightedCount ? "tele-word tele-active" : "tele-word"}>
                {word}{" "}
              </span>
            ))}
          </div>

          {overlayMode === "teleprompter" && (
            <p className="rc-hint">Read through the script above, then hit record when ready.</p>
          )}

          {/* Waveform + volume + timer (recording only) */}
          {overlayMode === "recording" && (
            <div className="rc-recording-ui">
              <canvas ref={canvasRef} className="rc-waveform" width={330} height={52} />
              <div className="rc-volume">{VOLUME_TEXT[volumeFeedback]}</div>
              <div className="rc-timer">{formatTime(elapsed)} / 0:30</div>
            </div>
          )}

          {/* Action buttons */}
          <div className="rc-actions">
            {overlayMode === "teleprompter" && (
              <button className="rc-btn rc-btn-primary" onClick={startRecording}>
                🎙️ Start Recording
              </button>
            )}

            {overlayMode === "recording" && (
              <button className="rc-btn rc-btn-danger" onClick={handleStopRecording}>
                ⏹ Stop
              </button>
            )}

            {overlayMode === "reviewing" && (
              <div className="rc-review-row">
                <button
                  className={`rc-btn rc-btn-secondary${isPlayingReview ? " playing" : ""}`}
                  onClick={handlePlayReview}
                >
                  {isPlayingReview ? "⏹ Stop" : "▶ Play Back"}
                </button>
                <button className="rc-btn rc-btn-primary" onClick={handleConfirm}>
                  ✅ Use This
                </button>
                <button className="rc-btn rc-btn-ghost" onClick={handleReRecord}>
                  🔄 Re-record
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* ── Static card ── */}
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
          {isRecorded && (
            <div className="voice-status"><CheckIcon /> Ready</div>
          )}
        </div>

        <div className="voice-card-footer">
          {!isRecorded ? (
            <button className="btn btn-primary" onClick={handleClickRecord}>
              <MicIcon /> Record Voice
            </button>
          ) : (
            <>
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                {formatTime(data.duration)} recorded
              </div>
              <button className="btn btn-ghost" onClick={handleClickRecord}>
                Re-record
              </button>
            </>
          )}
        </div>
      </div>

      {/* Portal overlay — renders into document.body, escaping all stacking contexts */}
      {overlayEl && createPortal(overlayEl, document.body)}
    </>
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
