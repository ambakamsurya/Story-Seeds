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
    const count = 120;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2.5 + 0.5,
      dur: Math.random() * 4 + 2,
      delay: Math.random() * 5,
      maxOpacity: Math.random() * 0.5 + 0.1,
    }));
  }, []);

  return (
    <div className="stars-bg" aria-hidden="true">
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
