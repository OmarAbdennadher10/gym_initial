import React, { useState, useEffect } from 'react';
import {
  QrCode,
  CheckCircle,
  ArrowLeft,
  Clock,
  DoorOpen,
  LogOut,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { generateUUID } from '../lib/uuid';
import { playChime } from '../lib/audio';

interface CheckinScannerScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const CheckinScannerScreen: React.FC<CheckinScannerScreenProps> = ({ onNavigate }) => {
  const { user, profile } = useAuth();
  const { t } = useTheme();

  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [lastCheckinTime, setLastCheckinTime] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [turnstileUnlocked, setTurnstileUnlocked] = useState(false);

  const checkUserStatus = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await supabase
        .from('checkins')
        .select('*')
        .eq('user_id', user.id)
        .is('checked_out_at', null)
        .order('checked_in_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setIsCheckedIn(true);
        setLastCheckinTime(data.checked_in_at);
      } else {
        setIsCheckedIn(false);
      }
    } catch (err) {
      console.warn('Checkin status error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkUserStatus();
  }, [user]);

  const handleCheckIn = async () => {
    if (!user) return;
    setActionLoading(true);
    try {
      // 1. Try RPC
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('record_gym_checkin', {
        p_user_id: user.id,
      });

      if (rpcErr) {
        // Fallback: direct insert
        await supabase.from('checkins').insert({
          id: generateUUID(),
          user_id: user.id,
          checked_in_at: new Date().toISOString(),
        });
      }

      setTurnstileUnlocked(true);
      playChime('done');
      try {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      } catch (_) {}

      setTimeout(() => {
        setTurnstileUnlocked(false);
        checkUserStatus();
      }, 2500);
    } catch (err: any) {
      alert(err.message || 'Check-in error.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!user) return;
    setActionLoading(true);
    try {
      // 1. Try RPC
      const { error: rpcErr } = await supabase.rpc('record_gym_checkout', {
        p_user_id: user.id,
      });

      if (rpcErr) {
        // Fallback: direct update
        await supabase
          .from('checkins')
          .update({ checked_out_at: new Date().toISOString() })
          .eq('user_id', user.id)
          .is('checked_out_at', null);
      }

      playChime('beep');
      await checkUserStatus();
    } catch (err: any) {
      alert(err.message || 'Check-out error.');
    } finally {
      setActionLoading(false);
    }
  };

  // Generate Member ID Barcode string
  const memberCode = user ? `GYM-${user.id.slice(0, 8).toUpperCase()}` : 'GYM-MEMBER';

  return (
    <div className="page-container" style={{ maxWidth: '560px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <button onClick={() => onNavigate('home')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 900 }}>{t.receptionTurnstile}</h1>
        <div style={{ width: '40px' }} />
      </div>

      {/* Member Access Badge Card */}
      <div
        className="card"
        style={{
          textAlign: 'center',
          padding: '32px 24px',
          background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.08), var(--surface))',
          borderColor: 'rgba(204, 255, 0, 0.25)',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', marginBottom: '12px' }}>
          <ShieldCheck size={20} />
          <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
            Official Member Pass
          </span>
        </div>

        <h2 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '4px' }}>
          {profile?.full_name || 'GYM Athlete'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
          {t.scanQrEntry}
        </p>

        {/* QR Code Graphic Container */}
        <div
          style={{
            width: '200px',
            height: '200px',
            margin: '0 auto 20px',
            backgroundColor: '#FFFFFF',
            padding: '16px',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid #0A0B0E',
          }}
        >
          {/* Stylized high-contrast QR Matrix */}
          <div
            style={{
              width: '100%',
              height: '100%',
              border: '4px solid #111111',
              borderRadius: '8px',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ width: '36px', height: '36px', backgroundColor: '#111111', borderRadius: '4px' }} />
              <div style={{ width: '36px', height: '36px', backgroundColor: '#111111', borderRadius: '4px' }} />
            </div>
            <div style={{ textAlign: 'center', color: '#111111', fontWeight: 900, fontSize: '14px', letterSpacing: '2px' }}>
              {memberCode}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ width: '36px', height: '36px', backgroundColor: '#111111', borderRadius: '4px' }} />
              <div style={{ width: '36px', height: '36px', backgroundColor: '#111111', borderRadius: '4px' }} />
            </div>
          </div>
        </div>

        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
          Pass ID: <strong style={{ color: 'var(--text)' }}>{memberCode}</strong>
        </div>
      </div>

      {/* Turnstile Status & Interactive Simulator Card */}
      <div className="card" style={{ padding: '24px', textAlign: 'center' }}>
        {turnstileUnlocked ? (
          <div style={{ padding: '16px 0', animation: 'scaleUp 0.25s ease' }}>
            <DoorOpen size={48} color="var(--success)" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--success)' }}>
              {t.turnstileUnlocked}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
              Welcome to GYM'agine Center! Enjoy your workout.
            </p>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '14px' }}>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: isCheckedIn ? 'var(--success)' : 'var(--text-muted)',
                }}
              />
              <span style={{ fontWeight: 800, fontSize: '15px' }}>
                {isCheckedIn ? t.currentlyInGym : t.notCheckedIn}
              </span>
            </div>

            {isCheckedIn && lastCheckinTime && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
                Checked in at{' '}
                {new Date(lastCheckinTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}

            <div style={{ display: 'flex', gap: '12px' }}>
              {!isCheckedIn ? (
                <button
                  onClick={handleCheckIn}
                  disabled={actionLoading}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '14px', fontSize: '15px' }}
                >
                  <DoorOpen size={20} />
                  <span>{actionLoading ? t.loading : t.checkIn}</span>
                </button>
              ) : (
                <button
                  onClick={handleCheckOut}
                  disabled={actionLoading}
                  className="btn btn-outline"
                  style={{ width: '100%', padding: '14px', fontSize: '15px', color: 'var(--error)' }}
                >
                  <LogOut size={20} />
                  <span>{actionLoading ? t.loading : t.checkOut}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
