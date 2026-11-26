import { isUserBirthday, getBirthdayMotivationalQuote, triggerBirthdayConfetti } from '../lib/birthday';
import { PartyPopper, Cake, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import React, { useState, useEffect } from 'react';
import {
  Bell,
  ArrowLeft,
  Calendar,
  CheckCheck,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { GymAnnouncement } from '../types';
import { useTheme } from '../context/ThemeContext';

interface AnnouncementsScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
  onAnnouncementsRead?: () => void;
}

export const AnnouncementsScreen: React.FC<AnnouncementsScreenProps> = ({
  onNavigate,
  onAnnouncementsRead,
}) => {
  const { t } = useTheme();
  const { user, profile } = useAuth();
  const isBirthday = isUserBirthday(profile?.birth_date);
  const birthdayQuote = getBirthdayMotivationalQuote(user?.id);

  const [announcements, setAnnouncements] = useState<GymAnnouncement[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch (_) {
      return new Set();
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const { data } = await supabase
          .from('announcements')
          .select('*')
          .order('published_at', { ascending: false });

        if (data) {
          setAnnouncements(data as GymAnnouncement[]);
        } else {
          setAnnouncements([]);
        }
      } catch (err) {
        console.warn('Announcements error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    const channel = supabase
      .channel('gymagine_announcements_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const markAllRead = () => {
    const allIds = new Set(announcements.map((a) => a.id));
    setReadIds(allIds);
    localStorage.setItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest',  JSON.stringify(Array.from(allIds)));
    if (onAnnouncementsRead) onAnnouncementsRead();
  };

  const markSingleRead = (id: string) => {
    const updated = new Set(readIds);
    updated.add(id);
    setReadIds(updated);
    localStorage.setItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest',  JSON.stringify(Array.from(updated)));
    if (onAnnouncementsRead) onAnnouncementsRead();
  };

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('home')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.announcements}</h1>
        <button
          onClick={markAllRead}
          className="btn btn-outline"
          style={{ padding: '6px 12px', fontSize: '12px' }}
        >
          <CheckCheck size={16} />
          <span>{t.markAllRead}</span>
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <Bell size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>No announcements</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            All club news and notices are up to date.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Exclusive Member Birthday Notification - ONLY appears for the user on his birthday */}
          {isBirthday && (
            <div
              className="card"
              style={{
                padding: '22px',
                background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.16) 0%, rgba(0, 229, 255, 0.1) 100%)',
                border: '1.5px solid var(--primary)',
                borderRadius: 'var(--radius-lg)',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 8px 24px rgba(204, 255, 0, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary)',
                      boxShadow: '0 0 8px var(--primary)',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 900,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--primary)',
                    }}
                  >
                    🎉 Personal Birthday Celebration
                  </span>
                </div>
                <span className="status-badge available" style={{ fontSize: '10px', fontWeight: 800 }}>
                  Today
                </span>
              </div>

              <h3 style={{ fontSize: '19px', fontWeight: 900, marginBottom: '8px', color: 'var(--text)' }}>
                Happy Birthday, {profile?.full_name || 'Champion'}! 🎂
              </h3>

              <p style={{ fontSize: '14px', color: 'var(--text)', fontStyle: 'italic', lineHeight: 1.6, marginBottom: '16px' }}>
                "{birthdayQuote}"
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Warmest wishes from your coaches and the entire GYM'agine team! 🏆
                </span>
                <button
                  onClick={() => triggerBirthdayConfetti()}
                  className="btn btn-primary"
                  style={{ padding: '7px 14px', fontSize: '12.5px', fontWeight: 800 }}
                >
                  <PartyPopper size={14} style={{ marginRight: '5px' }} /> Celebrate 🎊
                </button>
              </div>
            </div>
          )}
          {announcements.map((ann) => {
            const isRead = readIds.has(ann.id);
            const pubDate = new Date(ann.published_at);

            return (
              <div
                key={ann.id}
                className="card card-interactive"
                onClick={() => markSingleRead(ann.id)}
                style={{
                  padding: '20px',
                  borderLeft: !isRead ? '4px solid var(--primary)' : '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {!isRead && (
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--primary)',
                        }}
                      />
                    )}
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {pubDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  {!isRead && (
                    <span className="status-badge available" style={{ fontSize: '10px' }}>
                      New
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '8px' }}>{ann.title}</h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {ann.body}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
