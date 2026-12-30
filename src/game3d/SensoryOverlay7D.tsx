import React from 'react';

interface SensoryOverlay7DProps {
  dashIntensity: number; // 0..1
  splashIntensity: number; // 0..1
  slowMoActive?: boolean;
}

const SPEED_RAYS = [
  0, 18, 36, 54, 72, 90, 108, 126, 144, 162, 180, 198, 216, 234, 252, 270, 288, 306, 324, 342,
];

const WATER_DROPS = [
  { left: '12%', top: '18%', size: 16 },
  { left: '24%', top: '62%', size: 22 },
  { left: '38%', top: '28%', size: 14 },
  { left: '54%', top: '74%', size: 19 },
  { left: '68%', top: '22%', size: 24 },
  { left: '79%', top: '56%', size: 17 },
  { left: '86%', top: '34%', size: 15 },
  { left: '17%', top: '42%', size: 13 },
  { left: '61%', top: '44%', size: 14 },
  { left: '46%', top: '14%', size: 18 },
];

export const SensoryOverlay7D: React.FC<SensoryOverlay7DProps> = ({
  dashIntensity,
  splashIntensity,
  slowMoActive = false,
}) => {
  const showSpeed = dashIntensity > 0.03;
  const showSplash = splashIntensity > 0.03;

  if (!showSpeed && !showSplash && !slowMoActive) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {/* 1. Dash / Turbo Radial Speed-Lines */}
      {showSpeed && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ opacity: Math.min(0.85, dashIntensity * 0.9) }}
          className="absolute inset-0 w-full h-full"
        >
          {SPEED_RAYS.map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            const rIn = idx % 2 === 0 ? 34 : 38;
            const rOut = 68;
            const x1 = 50 + Math.cos(rad) * rIn;
            const y1 = 50 + Math.sin(rad) * rIn;
            const x2 = 50 + Math.cos(rad) * rOut;
            const y2 = 50 + Math.sin(rad) * rOut;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={idx % 3 === 0 ? '#FEF08A' : '#7DD3FC'}
                strokeWidth={idx % 2 === 0 ? '0.45' : '0.28'}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}

      {/* 2. Camera Lens Water Splash Droplets near Ariq Canal / Moyka / Fountain */}
      {showSplash && (
        <div
          style={{
            opacity: Math.min(1, splashIntensity),
            transform: `translateY(${(1 - splashIntensity) * 18}px)`,
          }}
          className="absolute inset-0"
        >
          {WATER_DROPS.map((d, idx) => (
            <div
              key={idx}
              style={{
                left: d.left,
                top: d.top,
                width: `${d.size}px`,
                height: `${Math.round(d.size * 1.28)}px`,
                background:
                  'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.85), rgba(125,211,252,0.45) 45%, rgba(14,165,233,0.18) 85%)',
                border: '1px solid rgba(224, 242, 254, 0.7)',
                boxShadow: 'inset -2px -3px 5px rgba(2, 132, 199, 0.35), 0 2px 6px rgba(2, 6, 23, 0.25)',
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}

      {/* 3. Slow-Motion Heavy Pillow Impact Cinema Frame */}
      {slowMoActive && (
        <div
          style={{
            boxShadow: 'inset 0 0 65px rgba(251, 191, 36, 0.55)',
            border: '3px solid rgba(254, 240, 138, 0.65)',
          }}
          className="absolute inset-0"
        />
      )}
    </div>
  );
};
