import { useMemo } from "react";

interface StarConfig {
  id: number;
  x: number;
  y: number;
  size: number;
  dur: number;
  delay: number;
  maxOpacity: number;
}

export function Stars() {
  const stars = useMemo<StarConfig[]>(() => {
    return Array.from({ length: 80 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2.8 + 0.4,
      dur: Math.random() * 4 + 2,
      delay: Math.random() * 6,
      maxOpacity: Math.random() * 0.55 + 0.1,
    }));
  }, []);

  return (
    <div className="stars-bg" aria-hidden="true">
      <div className="orb orb-tl" />
      <div className="orb orb-br" />
      <div className="orb orb-tr" />
      <div className="orb orb-bl" />
      {stars.map((s) => (
        <div
          key={s.id}
          className="star"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            "--dur": `${s.dur}s`,
            "--delay": `${s.delay}s`,
            "--max-opacity": s.maxOpacity,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
