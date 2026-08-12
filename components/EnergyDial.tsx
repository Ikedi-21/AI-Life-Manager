'use client';

import React, { useState, useEffect, useRef } from 'react';

const COLORS = {
  ink: '#1B2027',
  parchment: '#EFEAE0',
  brass: '#A9762F',
  moss: '#3F5943',
  sienna: '#8B4331',
  slate: '#5B6470',
  slateLight: '#7A8490',
} as const;

const TICK_ANGLES = {
  low: -60,
  medium: 90,
  high: 150,
} as const;

const ZONE_COLORS = {
  low: COLORS.sienna,
  medium: COLORS.slate,
  high: COLORS.moss,
} as const;

interface EnergyDialProps {
  value?: 'low' | 'medium' | 'high' | null;
  ghostValue?: 'low' | 'medium' | 'high' | null;
  onCommit?: (value: 'low' | 'medium' | 'high') => void;
  size?: number;
  className?: string;
}

export const EnergyDial: React.FC<EnergyDialProps> = ({
  value = null,
  ghostValue = null,
  onCommit,
  size = 120,
  className = '',
}) => {
  const [visualLevel, setVisualLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [committedLevel, setCommittedLevel] = useState<'low' | 'medium' | 'high' | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [activeCrossAnimation, setActiveCrossAnimation] = useState<'low' | 'medium' | 'high' | null>(null);
  const [ghostVisible, setGhostVisible] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragStartPos = useRef<{ x: number; y: number } | null>(null);

  // Sync with incoming values
  useEffect(() => {
    setCommittedLevel(value);
    if (value) {
      setVisualLevel(value);
    } else {
      setVisualLevel('medium'); // default neutral
    }
  }, [value]);

  // Fade in ghost needle over 200ms
  useEffect(() => {
    if (ghostValue) {
      const timer = setTimeout(() => setGhostVisible(true), 50);
      return () => clearTimeout(timer);
    } else {
      setGhostVisible(false);
    }
  }, [ghostValue]);

  // Handle local storage for onboarding tooltip
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const onboarded = localStorage.getItem('alim_energy_dial_onboarded');
      // If they haven't logged energy today and haven't dismissed the onboarding tooltip, show it
      if (!onboarded && value === null) {
        setShowTooltip(true);
      }
    }
  }, [value]);

  const dismissTooltip = () => {
    setShowTooltip(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('alim_energy_dial_onboarded', 'true');
    }
  };

  // Convert client coordinates to angle relative to SVG center (clockwise from 12 o'clock)
  const getAngleFromEvent = (clientX: number, clientY: number): number | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    
    // Math.atan2(y, x) -> we map (dx, -dy) to get angle from 12 o'clock clockwise
    const angleRad = Math.atan2(dx, -dy);
    return angleRad * (180 / Math.PI);
  };

  const getClampedAngle = (angle: number): number => {
    // Normalize to [-180, 180]
    let normalized = angle;
    while (normalized > 180) normalized -= 360;
    while (normalized < -180) normalized += 360;

    // Active range: [-60, 150]. Dead zone is [150, 300] (which is -60)
    // The center of the dead zone is -135
    if (normalized >= -60 && normalized <= 150) {
      return normalized;
    }
    if (normalized > 150 || normalized < -135) {
      return 150;
    } else {
      return -60;
    }
  };

  const getLevelFromAngle = (angle: number): 'low' | 'medium' | 'high' => {
    // Boundaries:
    // Between low (-60) and medium (90): 15
    // Between medium (90) and high (150): 120
    if (angle <= 15) return 'low';
    if (angle <= 120) return 'medium';
    return 'high';
  };

  // Trigger brief visual pulse on zone crossing
  const setCrossingAnimation = (level: 'low' | 'medium' | 'high') => {
    setActiveCrossAnimation(level);
    
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(10);
      } catch (e) {
        // silently no-op
      }
    }

    setTimeout(() => {
      setActiveCrossAnimation((prev) => (prev === level ? null : prev));
    }, 150);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    dismissTooltip(); // Automatically dismiss tooltip on first interaction

    const angle = getAngleFromEvent(e.clientX, e.clientY);
    if (angle !== null) {
      const clamped = getClampedAngle(angle);
      const level = getLevelFromAngle(clamped);
      if (level !== visualLevel) {
        setCrossingAnimation(level);
      }
      setVisualLevel(level);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    const angle = getAngleFromEvent(e.clientX, e.clientY);
    if (angle !== null) {
      const clamped = getClampedAngle(angle);
      const level = getLevelFromAngle(clamped);
      if (level !== visualLevel) {
        setCrossingAnimation(level);
      }
      setVisualLevel(level);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    
    // Check if it's a tap
    const isTap =
      dragStartPos.current &&
      Math.hypot(e.clientX - dragStartPos.current.x, e.clientY - dragStartPos.current.y) < 5;

    let finalLevel = visualLevel;

    if (isTap) {
      // Tap-to-cycle logic: low -> medium -> high -> low
      const current = committedLevel || value || 'medium';
      if (current === 'low') finalLevel = 'medium';
      else if (current === 'medium') finalLevel = 'high';
      else finalLevel = 'low';
      
      setVisualLevel(finalLevel);
      setCrossingAnimation(finalLevel);
    }

    setCommittedLevel(finalLevel);
    if (onCommit) {
      onCommit(finalLevel);
    }
    dragStartPos.current = null;
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const levels: Array<'low' | 'medium' | 'high'> = ['low', 'medium', 'high'];
    const currentIdx = levels.indexOf(visualLevel);
    
    dismissTooltip(); // Dismiss on keyboard action as well

    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = Math.min(levels.length - 1, currentIdx + 1);
      const nextLevel = levels[nextIdx];
      if (nextLevel !== visualLevel) {
        setCrossingAnimation(nextLevel);
        setVisualLevel(nextLevel);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const prevIdx = Math.max(0, currentIdx - 1);
      const prevLevel = levels[prevIdx];
      if (prevLevel !== visualLevel) {
        setCrossingAnimation(prevLevel);
        setVisualLevel(prevLevel);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setCommittedLevel(visualLevel);
      if (onCommit) {
        onCommit(visualLevel);
      }
    }
  };

  // Compute needle angle
  const currentAngle = TICK_ANGLES[visualLevel];

  // Helper: compute point on circle for tick endpoints
  const pointOnCircle = (angleDeg: number, radius: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: 50 + radius * Math.cos(rad),
      y: 50 + radius * Math.sin(rad),
    };
  };

  const renderTick = (angleDeg: number, color: string, level: 'low' | 'medium' | 'high') => {
    const inner = pointOnCircle(angleDeg, 32);
    const outer = pointOnCircle(angleDeg, 40);
    const isActive = visualLevel === level;
    const isCrossedAnim = activeCrossAnimation === level;

    return (
      <line
        x1={inner.x}
        y1={inner.y}
        x2={outer.x}
        y2={outer.y}
        stroke={color}
        strokeLinecap="round"
        className="transition-all duration-150"
        style={{
          strokeWidth: isActive ? 4 : 2,
          opacity: isCrossedAnim ? 1 : isActive ? 1 : 0.4,
          filter: isCrossedAnim ? 'brightness(1.5)' : 'brightness(1)',
        }}
      />
    );
  };

  const isCommitted = committedLevel !== null;

  // Colors based on state
  const needleColor = isCommitted ? ZONE_COLORS[committedLevel] : COLORS.brass;
  const needleOpacity = isCommitted ? 1 : isDragging ? 1 : 0.45;
  const pivotColor = isCommitted ? ZONE_COLORS[committedLevel] : COLORS.brass;

  // ARIA role values
  const valMap = { low: 1, medium: 2, high: 3 };
  const valNow = valMap[visualLevel];
  const valText = visualLevel.charAt(0).toUpperCase() + visualLevel.slice(1);

  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      {/* Onboarding Tooltip Wrapper */}
      <div className="relative flex justify-center">
        {showTooltip && (
          <div className="absolute bottom-[115%] z-50 w-56 sm:w-52 p-3 bg-ink-light border border-brass rounded-xl text-left shadow-xl animate-fade-in text-xs space-y-2">
            <div className="flex justify-between items-start">
              <span className="font-semibold text-brass">Energy Check-in</span>
              <button
                type="button"
                onClick={dismissTooltip}
                className="text-slate-light hover:text-parchment font-mono ml-2 text-xs"
              >
                ✕
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-light">
              Drag or tap the needle to set your energy level. Your schedule will adapt to match.
            </p>
            <button
              type="button"
              onClick={dismissTooltip}
              className="w-full text-center py-1 bg-brass hover:bg-brass-hover text-ink font-semibold rounded text-[10px]"
            >
              Got it
            </button>
            {/* Tooltip arrow */}
            <div className="absolute top-[100%] left-[50%] -translate-x-[50%] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-brass" />
          </div>
        )}

        {/* Focus & SVG Container */}
          <div
            tabIndex={0}
            role="slider"
            aria-valuemin={1}
            aria-valuemax={3}
            aria-valuenow={valNow}
            aria-valuetext={valText}
            aria-label="Energy Check-in Dial"
            onKeyDown={handleKeyDown}
            className="outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-ink rounded-full transition-shadow cursor-pointer relative touch-none"
          >
          <svg
            ref={svgRef}
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill="none"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="touch-none overflow-visible"
          >
            {/* Background circle */}
            <circle cx="50" cy="50" r="48" fill={COLORS.ink} />

            {/* Pulsing ring around edge (only active when idle, not committed) */}
            <circle
              cx="50"
              cy="50"
              r="44"
              stroke={COLORS.slate}
              fill="none"
              className={`transition-all duration-300 ${
                !isCommitted && !isDragging ? 'pulse-ring' : ''
              }`}
              style={{
                strokeWidth: !isCommitted && !isDragging ? '2px' : '2px',
                opacity: !isCommitted && !isDragging ? 0.45 : 0.25,
              }}
            />

            {/* Inner ring */}
            <circle
              cx="50"
              cy="50"
              r="38"
              stroke={COLORS.slateLight}
              strokeWidth="0.75"
              fill="none"
              opacity="0.3"
            />

            {/* Ticks */}
            {renderTick(TICK_ANGLES.low, COLORS.sienna, 'low')}
            {renderTick(TICK_ANGLES.medium, COLORS.slate, 'medium')}
            {renderTick(TICK_ANGLES.high, COLORS.moss, 'high')}

            {/* Ghost Value Tick (Faint zones indicator for previous selection) */}
            {ghostValue && (
              <g 
                style={{ 
                  opacity: ghostVisible ? 0.3 : 0, 
                  transition: 'opacity 200ms ease-in-out' 
                }}
              >
                {/* Tick mark at previous position */}
                {(() => {
                  const angle = TICK_ANGLES[ghostValue];
                  const inner = pointOnCircle(angle, 32);
                  const outer = pointOnCircle(angle, 40);
                  return (
                    <line
                      x1={inner.x}
                      y1={inner.y}
                      x2={outer.x}
                      y2={outer.y}
                      stroke={ZONE_COLORS[ghostValue]}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  );
                })()}
              </g>
            )}

            {/* Needle (pivoting from 50, 50, drawn pointing straight up, rotated via CSS) */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="20"
              stroke={needleColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              className="origin-center transition-colors duration-200"
              style={{
                opacity: needleOpacity,
                transform: `rotate(${currentAngle}deg)`,
                // Mechanical settle: ~350ms, cubic-bezier(0.25, 1.1, 0.5, 1) provides a clean, restrained 5-8deg overshoot
                transition: isDragging
                  ? 'none'
                  : 'transform 350ms cubic-bezier(0.25, 1.1, 0.5, 1), stroke 200ms ease-out',
              }}
            />

            {/* Pivot Circle */}
            <circle
              cx="50"
              cy="50"
              r="5"
              fill={pivotColor}
              className="transition-colors duration-200"
              style={{ opacity: isCommitted ? 1 : 0.8 }}
            />

            {/* Center Dot (ink) */}
            <circle cx="50" cy="50" r="2" fill={COLORS.ink} />
          </svg>
        </div>
      </div>

      {/* Caption and label beneath */}
      <div className="mt-3 text-center">
        <span className="text-xs font-mono tracking-wide uppercase text-slate-light">
          Energy:{' '}
          <span
            className={`font-semibold capitalize transition-colors duration-150 ${
              visualLevel === 'low'
                ? 'text-sienna'
                : visualLevel === 'medium'
                ? 'text-slate-light'
                : 'text-moss'
            }`}
          >
            {visualLevel}
          </span>
        </span>
        <p className="text-[10px] text-slate-ui mt-0.5 animate-pulse-text">
          {!isCommitted && !isDragging
            ? "Tap or drag to set today's energy"
            : isDragging
            ? 'Release to set energy'
            : 'Energy logged for today'}
        </p>
      </div>

      {/* Styled animation styles */}
      <style jsx global>{`
        .pulse-ring {
          transition: opacity 0.2s;
        }
        @media (prefers-reduced-motion: no-preference) {
          .pulse-ring {
            animation: dial-pulse 4s infinite ease-in-out;
          }
        }
        @keyframes dial-pulse {
          0%, 100% {
            opacity: 0.1;
          }
          50% {
            opacity: 0.35;
          }
        }
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out forwards;
        }
      `}</style>
    </div>
  );
};
