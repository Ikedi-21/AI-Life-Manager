import React from 'react';

/* ─── Color constants matching the design token palette ─── */
const COLORS = {
  ink: '#1B2027',
  parchment: '#EFEAE0',
  brass: '#A9762F',
  moss: '#3F5943',
  sienna: '#8B4331',
  slate: '#5B6470',
  slateLight: '#7A8490',
} as const;

/* ─── Tick positions (degrees from 12 o'clock, clockwise) ─── */
const TICK_ANGLES = {
  low: -60,     // ~10 o'clock position
  medium: 90,   // 3 o'clock position
  high: 150,    // ~5 o'clock position
} as const;

interface BrandMarkProps {
  /** Pixel size of the dial (width = height) */
  size?: number;
  /** Which energy level the needle currently points at */
  needlePosition?: 'low' | 'medium' | 'high';
  /** Use parchment background instead of ink (for light contexts like favicon) */
  lightBackground?: boolean;
  /** Show the full lockup (dial + wordmark) or icon only */
  variant?: 'icon' | 'lockup';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 48,
  needlePosition = 'low',
  lightBackground = false,
  variant = 'icon',
  className = '',
}) => {
  const cx = 50;
  const cy = 50;
  const bgColor = lightBackground ? COLORS.parchment : COLORS.ink;

  /* Needle rotation: map the position to the tick angle */
  const needleAngle = TICK_ANGLES[needlePosition];

  /* Helper: compute point on circle at a given angle and radius */
  const pointOnCircle = (angleDeg: number, radius: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  /* Tick mark endpoints */
  const renderTick = (angleDeg: number, color: string) => {
    const inner = pointOnCircle(angleDeg, 32);
    const outer = pointOnCircle(angleDeg, 40);
    return (
      <line
        x1={inner.x}
        y1={inner.y}
        x2={outer.x}
        y2={outer.y}
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
      />
    );
  };

  /* Needle endpoint */
  const needleTip = pointOnCircle(needleAngle, 30);

  const dialSvg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ALIM energy dial"
    >
      {/* Background circle */}
      <circle cx={cx} cy={cy} r="48" fill={bgColor} />

      {/* Outer ring */}
      <circle
        cx={cx}
        cy={cy}
        r="44"
        stroke={COLORS.slate}
        strokeWidth="2"
        fill="none"
      />

      {/* Inner ring (thinner, lighter) */}
      <circle
        cx={cx}
        cy={cy}
        r="38"
        stroke={COLORS.slateLight}
        strokeWidth="0.75"
        fill="none"
        opacity="0.5"
      />

      {/* Tick marks: low (sienna), medium (slate), high (moss) */}
      {renderTick(TICK_ANGLES.low, COLORS.sienna)}
      {renderTick(TICK_ANGLES.medium, COLORS.slate)}
      {renderTick(TICK_ANGLES.high, COLORS.moss)}

      {/* Needle (brass, rounded end) */}
      <line
        x1={cx}
        y1={cy}
        x2={needleTip.x}
        y2={needleTip.y}
        stroke={COLORS.brass}
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Pivot circle (brass) */}
      <circle cx={cx} cy={cy} r="5" fill={COLORS.brass} />

      {/* Center dot (ink) */}
      <circle cx={cx} cy={cy} r="2" fill={COLORS.ink} />
    </svg>
  );

  if (variant === 'icon') {
    return <div className={className}>{dialSvg}</div>;
  }

  /* ── Full lockup: dial + wordmark ── */
  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      {dialSvg}
      <div className="flex flex-col">
        <span
          className="font-display font-bold leading-tight"
          style={{
            fontSize: size * 0.35,
            color: lightBackground ? COLORS.ink : COLORS.parchment,
            letterSpacing: '-0.01em',
          }}
        >
          ALIM
        </span>
        <span
          className="font-mono uppercase tracking-[0.15em]"
          style={{
            fontSize: size * 0.16,
            color: COLORS.brass,
          }}
        >
          Energy-Aware Planning
        </span>
      </div>
    </div>
  );
};
