import React, { useState, useEffect } from 'react';
import {
  Flame,
  Award,
  Trophy,
  ArrowLeft,
  CheckCircle,
  Lock,
  Sparkles,
  Zap,
  Target,
  Dumbbell,
  Shield,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MemberStreak, GymBadge } from '../types';
import { calculateUserStreakAndVisits } from '../lib/streak';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface BadgesScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const BadgesScreen: React.FC<BadgesScreenProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [streak, setStreak] = useState<MemberStreak>({
    current_streak_days: 0,
    longest_streak_days: 0,
    grace_days_remaining: 1,
  });
  const [badges, setBadges] = useState<GymBadge[]>([]);
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // 1. Calculate member streak from checkins and workouts
        let calculatedStreak: MemberStreak = {
          current_streak_days: 0,
          longest_streak_days: 0,
          grace_days_remaining: 1,
        };
        let checkinRows: any[] = [];
        let workoutRows: any[] = [];

        if (user) {
          const isDemoAthlete = user.id === '00000000-0000-0000-0000-000000000002';
          const { data: cData } = await supabase
            .from('checkins')
            .select('checked_in_at')
            .eq('user_id', user.id)
            .order('checked_in_at', { ascending: false });
          checkinRows = cData || [];

          const { data: wData } = await supabase
            .from('workout_sessions')
            .select('started_at')
            .eq('user_id', user.id)
            .order('started_at', { ascending: false });
          workoutRows = wData || [];

          if (isDemoAthlete && checkinRows.length === 0 && workoutRows.length === 0) {
            calculatedStreak = {
              current_streak_days: 5,
              longest_streak_days: 12,
              grace_days_remaining: 1,
            };
          } else {
            const res = calculateUserStreakAndVisits(checkinRows, workoutRows);
            calculatedStreak = res.streak;
          }
          setStreak(calculatedStreak);
        }

        // 2. Fetch badges catalog
        const { data: catalog } = await supabase.from('badges').select('*').order('id');
        let badgesList = (catalog as any[]) || [];

        // Fallback default badges if table empty
        if (badgesList.length === 0) {
          badgesList = [
            { id: 'first_checkin', title: 'First Workout', description: 'Complete your first check-in at the club.', icon_name: 'checkin' },
            { id: 'streak_3', title: '3-Day Momentum', description: 'Hit the gym 3 consecutive days.', icon_name: 'flame' },
            { id: 'streak_7', title: 'Weekly Warrior', description: 'Maintain a 7-day training streak.', icon_name: 'trophy' },
            { id: 'streak_30', title: 'Unstoppable Iron', description: 'Train consistently for 30 consecutive days.', icon_name: 'crown' },
            { id: 'first_pr', title: 'PR Breaker', description: 'Establish a new personal record in any lift.', icon_name: 'pr' },
            { id: 'class_champion', title: 'Studio Enthusiast', description: 'Complete 5 coach-led studio classes.', icon_name: 'class' },
            { id: 'heavy_lifter', title: 'Century Club', description: 'Hit 100 kg on any compound exercise.', icon_name: 'dumbbell' },
            { id: 'early_bird', title: 'Dawn Patrol', description: 'Check-in for a workout before 08:00 AM.', icon_name: 'sun' },
          ];
        }

        // 3. User unlocked badges
        const userUnlockedMap: Record<string, string> = {};
        if (user) {
          const { data: userBadges } = await supabase
            .from('user_badges')
            .select('badge_id, awarded_at')
            .eq('user_id', user.id);

          if (userBadges) {
            userBadges.forEach((ub: any) => {
              userUnlockedMap[ub.badge_id] = ub.awarded_at;
            });
          }
        }

        const isDemoAthlete = user?.id === '00000000-0000-0000-0000-000000000002';
        const totalVisits = checkinRows.length + workoutRows.length;

        const formattedBadges: GymBadge[] = badgesList.map((b) => {
          let unlocked = !!userUnlockedMap[b.id];
          let unlockedAt = userUnlockedMap[b.id] || null;

          if (!unlocked) {
            if (b.id === 'first_checkin' && totalVisits > 0) {
              unlocked = true;
              unlockedAt = checkinRows[0]?.checked_in_at || new Date().toISOString();
            } else if (b.id === 'streak_3' && calculatedStreak.longest_streak_days >= 3) {
              unlocked = true;
              unlockedAt = new Date().toISOString();
            } else if (b.id === 'streak_7' && calculatedStreak.longest_streak_days >= 7) {
              unlocked = true;
              unlockedAt = new Date().toISOString();
            } else if (b.id === 'streak_30' && calculatedStreak.longest_streak_days >= 30) {
              unlocked = true;
              unlockedAt = new Date().toISOString();
            } else if (isDemoAthlete && (b.id === 'first_checkin' || b.id === 'streak_3')) {
              unlocked = true;
              unlockedAt = new Date().toISOString();
            }
          }

          return {
            id: b.id,
            title: b.title,
            description: b.description,
            icon_name: b.icon_name,
            is_unlocked: unlocked,
            unlocked_at: unlockedAt,
          };
        });

        setBadges(formattedBadges);
      } catch (err) {
        console.warn('Badges error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  const unlockedCount = badges.filter((b) => b.is_unlocked).length;
  const inProgressCount = badges.length - unlockedCount;

  const filteredBadges = badges.filter((b) => {
    if (filter === 'unlocked') return b.is_unlocked;
    if (filter === 'locked') return !b.is_unlocked;
    return true;
  });

  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case 'flame':
        return <Flame size={24} />;
      case 'trophy':
      case 'crown':
        return <Trophy size={24} />;
      case 'dumbbell':
        return <Dumbbell size={24} />;
      case 'checkin':
        return <CheckCircle size={24} />;
      case 'pr':
        return <Zap size={24} />;
      default:
        return <Award size={24} />;
    }
  };

  return (
    <div className="page-container">
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('home')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.streaksAndBadges}</h1>
        <div style={{ width: '40px' }} />
      </div>

      {/* Streak Hero Card */}
      <div
        className="card"
        style={{
          padding: '28px 24px',
          background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.1), var(--surface))',
          borderColor: 'rgba(204, 255, 0, 0.3)',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
            <Flame size={24} />
            <span style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
              Training Consistency
            </span>
          </div>

          <span
            style={{
              backgroundColor: 'rgba(204, 255, 0, 0.12)',
              color: 'var(--primary)',
              fontWeight: 800,
              fontSize: '12px',
              padding: '4px 10px',
              borderRadius: '20px',
            }}
          >
            {streak.grace_days_remaining} {t.graceDaysLeft}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '8px' }}>
          <span style={{ fontSize: '48px', fontWeight: 900, fontStyle: 'italic', color: 'var(--primary)', lineHeight: 1 }}>
            {streak.current_streak_days}
          </span>
          <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text)' }}>
            {t.daysStreak} Streak 🔥
          </span>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          All-time longest streak: <strong style={{ color: 'var(--text)' }}>{streak.longest_streak_days} Days</strong>. Keep the momentum alive!
        </p>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setFilter('all')}
          className={`chip ${filter === 'all' ? 'active' : ''}`}
        >
          All Badges ({badges.length})
        </button>
        <button
          onClick={() => setFilter('unlocked')}
          className={`chip ${filter === 'unlocked' ? 'active' : ''}`}
        >
          Unlocked ({unlockedCount})
        </button>
        <button
          onClick={() => setFilter('locked')}
          className={`chip ${filter === 'locked' ? 'active' : ''}`}
        >
          In Progress ({inProgressCount})
        </button>
      </div>

      {/* Badges Grid */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))',
            gap: '16px',
          }}
        >
          {filteredBadges.map((badge) => {
            const isUnlocked = badge.is_unlocked;

            return (
              <div
                key={badge.id}
                className="card"
                style={{
                  padding: '22px',
                  display: 'flex',
                  flexDirection: 'column',
                  background: isUnlocked
                    ? 'linear-gradient(135deg, rgba(204, 255, 0, 0.08), var(--surface))'
                    : 'var(--surface)',
                  borderColor: isUnlocked ? 'rgba(204, 255, 0, 0.3)' : 'var(--border-subtle)',
                  opacity: isUnlocked ? 1 : 0.65,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '14px',
                      backgroundColor: isUnlocked ? 'rgba(204, 255, 0, 0.12)' : 'var(--surface-hover)',
                      border: isUnlocked ? '1px solid rgba(204, 255, 0, 0.3)' : '1px solid transparent',
                      color: isUnlocked ? 'var(--primary)' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {getBadgeIcon(badge.icon_name)}
                  </div>

                  {isUnlocked ? (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: 'var(--success)',
                        fontSize: '11px',
                        fontWeight: 800,
                      }}
                    >
                      <CheckCircle size={14} />
                      Unlocked
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: 'var(--text-muted)',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      <Lock size={14} />
                      Locked
                    </span>
                  )}
                </div>

                <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '6px', color: 'var(--text)' }}>
                  {badge.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, marginTop: 'auto' }}>
                  {badge.description}
                </p>

                {badge.unlocked_at && (
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '12px' }}>
                    Awarded on {new Date(badge.unlocked_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
