import React, { useEffect } from 'react';
import { Timer, Plus, X } from 'lucide-react';
import { playChime } from '../lib/audio';
import { useTheme } from '../context/ThemeContext';

interface RestTimerOverlayProps {
  secondsRemaining: number;
  totalSeconds: number;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}

export const RestTimerOverlay: React.FC<RestTimerOverlayProps> = ({
  secondsRemaining,
  totalSeconds,
  onAdjust,
  onSkip,
}) => {
  const { t } = useTheme();

  // Play audio chimes on countdown finish and last 3 seconds
  useEffect(() => {
    if (secondsRemaining === 3 || secondsRemaining === 2 || secondsRemaining === 1) {
      playChime('beep');
    } else if (secondsRemaining === 0) {
      playChime('done');
    }
  }, [secondsRemaining]);

  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, secondsRemaining / totalSeconds)) : 0;
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const strokeDashoffset = 125.6 * (1 - progress);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '80px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 90,
        width: 'calc(100% - 32px)',
        maxWidth: '480px',
        backgroundColor: 'var(--surface-elevated)',
        border: '1px solid var(--primary)',
        borderRadius: '16px',
        padding: '12px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        backdropFilter: 'blur(10px)',
        animation: 'slideUp 0.25s ease',
      }}
    >
      {/* Circular SVG Timer */}
      <div style={{ position: 'relative', width: '44px', height: '44px', flexShrink: 0 }}>
        <svg width="44" height="44" viewBox="0 0 44 44" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="22"
            cy="22"
            r="19"
            fill="transparent"
            stroke="var(--border)"
            strokeWidth="3.5"
          />
          <circle
            cx="22"
            cy="22"
            r="19"
            fill="transparent"
            stroke="var(--primary)"
            strokeWidth="3.5"
            strokeDasharray="119.4"
            strokeDashoffset={119.4 * (1 - progress)}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary)',
          }}
        >
          <Timer size={18} />
        </div>
      </div>

      {/* Label and Countdown */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 800,
            letterSpacing: '1px',
            color: 'var(--primary)',
            textTransform: 'uppercase',
          }}
        >
          {t.restTime}
        </div>
        <div
          style={{
            fontSize: '22px',
            fontWeight: 900,
            color: 'var(--text)',
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.1,
          }}
        >
          {timeFormatted}
        </div>
      </div>

      {/* Action Buttons */}
      <button
        onClick={() => onAdjust(30)}
        className="btn-icon"
        style={{
          width: '38px',
          height: '38px',
          color: 'var(--text)',
          borderRadius: '10px',
        }}
        title="+30s"
      >
        <span style={{ fontSize: '12px', fontWeight: 800 }}>+30s</span>
      </button>

      <button
        onClick={onSkip}
        className="btn-icon"
        style={{
          width: '38px',
          height: '38px',
          color: 'var(--error)',
          borderColor: 'rgba(229, 56, 75, 0.3)',
          borderRadius: '10px',
        }}
        title="Skip Rest"
      >
        <X size={20} />
      </button>
    </div>
  );
};
