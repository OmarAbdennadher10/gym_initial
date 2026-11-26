import React, { useEffect } from 'react';
import { Sparkles, Flame, X, Play, PartyPopper, Cake, Gift } from 'lucide-react';
import { triggerBirthdayConfetti } from '../lib/birthday';

interface BirthdayModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  quote: string;
  onStartWorkout?: () => void;
}

export const BirthdayModal: React.FC<BirthdayModalProps> = ({
  isOpen,
  onClose,
  userName,
  quote,
  onStartWorkout,
}) => {
  useEffect(() => {
    if (isOpen) {
      // Trigger festive confetti upon opening
      triggerBirthdayConfetti();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 110 }}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '500px',
          padding: '32px 28px',
          textAlign: 'center',
          background: 'linear-gradient(180deg, var(--surface-elevated) 0%, #10141D 100%)',
          border: '1.5px solid var(--primary)',
          boxShadow: '0 20px 60px rgba(204, 255, 0, 0.22), 0 0 30px rgba(0, 229, 255, 0.15)',
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '24px',
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="btn-icon"
          style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10 }}
          title="Close"
        >
          <X size={18} />
        </button>

        {/* Decorative Festive Glow Icon */}
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: '16px' }}>
          <div
            style={{
              width: '84px',
              height: '84px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.25), rgba(0, 229, 255, 0.2))',
              border: '2px solid var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              boxShadow: '0 0 28px rgba(204, 255, 0, 0.35)',
              animation: 'pulse 2s infinite',
            }}
          >
            <PartyPopper size={42} color="var(--primary)" />
          </div>

          <div
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-6px',
              backgroundColor: '#FFB020',
              borderRadius: '50%',
              width: '26px',
              height: '26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 10px #FFB020',
            }}
          >
            <Sparkles size={14} color="#000" />
          </div>
        </div>

        {/* Birthday Tag */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 14px',
              borderRadius: '20px',
              backgroundColor: 'rgba(204, 255, 0, 0.15)',
              border: '1px solid rgba(204, 255, 0, 0.4)',
              color: 'var(--primary)',
              fontSize: '11.5px',
              fontWeight: 900,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            <Cake size={13} />
            HAPPY BIRTHDAY CELEBRATION
          </span>
        </div>

        {/* Celebratory Title */}
        <h2 style={{ fontSize: '26px', fontWeight: 900, letterSpacing: '-0.5px', marginBottom: '6px' }}>
          Happy Birthday, {userName}! 🎂
        </h2>

        <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', marginBottom: '22px' }}>
          The entire GYM'agine team and community salute your dedication and work ethic today!
        </p>

        {/* Motivational Fitness Quote Box */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid rgba(204, 255, 0, 0.35)',
            borderRadius: '16px',
            padding: '18px 20px',
            marginBottom: '22px',
            textAlign: 'left',
            position: 'relative',
            background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.08) 0%, var(--surface-card) 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'var(--primary)' }}>
            <Flame size={16} fill="currentColor" />
            <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Your Birthday Motivational Fuel
            </span>
          </div>

          <p
            style={{
              fontSize: '14.5px',
              lineHeight: 1.6,
              color: 'var(--text)',
              fontStyle: 'italic',
              fontWeight: 600,
              margin: 0,
            }}
          >
            "{quote}"
          </p>
        </div>

        {/* Birthday Perks Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            marginBottom: '24px',
            padding: '10px 14px',
            backgroundColor: 'rgba(0, 229, 255, 0.08)',
            border: '1px solid rgba(0, 229, 255, 0.25)',
            borderRadius: '12px',
            fontSize: '12.5px',
            color: 'var(--text)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Gift size={16} color="var(--secondary)" />
            <span><strong>+100 Birthday XP</strong> added to your streak!</span>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {onStartWorkout && (
            <button
              onClick={() => {
                onClose();
                onStartWorkout();
              }}
              className="btn btn-primary"
              style={{ padding: '12px 20px', fontSize: '14.5px', fontWeight: 800, width: '100%' }}
            >
              <Play size={16} fill="currentColor" />
              <span>Crush Today's Birthday Workout</span>
            </button>
          )}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => triggerBirthdayConfetti()}
              className="btn btn-outline"
              style={{ flex: 1, padding: '10px', fontSize: '13px', fontWeight: 700 }}
            >
              <PartyPopper size={15} style={{ marginRight: '6px' }} />
              More Confetti!
            </button>

            <button
              onClick={onClose}
              className="btn btn-outline"
              style={{ flex: 1, padding: '10px', fontSize: '13px', fontWeight: 700 }}
            >
              Thank You!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
