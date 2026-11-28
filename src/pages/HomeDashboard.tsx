import { isUserBirthday, getBirthdayMotivationalQuote, triggerBirthdayConfetti } from '../lib/birthday';
import { calculateUserStreakAndVisits } from '../lib/streak';
import { BirthdayModal } from '../components/BirthdayModal';
import { PartyPopper, Cake } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  Users,
  Activity,
  Flame,
  Calendar,
  Music,
  TrendingUp,
  AlertTriangle,
  X,
  ChevronRight,
  Play,
  QrCode,
  Dumbbell,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { GymOccupancy, MemberStreak, SongRequest, GymClass, GymAnnouncement } from '../types';

interface HomeDashboardProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigate }) => {
  const { profile, user } = useAuth();
  const { t } = useTheme();

  const [occupancy, setOccupancy] = useState<GymOccupancy>({
    current_count: 0,
    max_capacity: 100,
    updated_at: new Date().toISOString(),
  });
  const [streak, setStreak] = useState<MemberStreak>({
    current_streak_days: 0,
    longest_streak_days: 0,
    grace_days_remaining: 1,
  });
  const [monthlyVisits, setMonthlyVisits] = useState<number>(0);
  const [currentSong, setCurrentSong] = useState<SongRequest | null>(null);
  const [nextClass, setNextClass] = useState<GymClass | null>(null);
  const [urgentAnnouncement, setUrgentAnnouncement] = useState<GymAnnouncement | null>(null);
  const [loading, setLoading] = useState(true);
  const [showBirthdayModal, setShowBirthdayModal] = useState(false);

  const isBirthday = isUserBirthday(profile?.birth_date);
  const birthdayQuote = getBirthdayMotivationalQuote(user?.id);

  useEffect(() => {
    if (isBirthday && user?.id) {
      const todayStr = new Date().toISOString().substring(0, 10);
      const sessionKey = `gym_bday_popup_${user.id}_${todayStr}`;
      if (!sessionStorage.getItem(sessionKey)) {
        sessionStorage.setItem(sessionKey, 'true');
        setShowBirthdayModal(true);
      }
    }
  }, [isBirthday, user?.id]);

  useEffect(() => {
    async function loadData() {
      try {
        // Parallelize initial queries via Promise.all (Collapses 7 sequential round trips into 1)
        const settingsPromise = supabase
          .from('gym_settings')
          .select('max_capacity')
          .limit(1)
          .maybeSingle();

        const liveCheckinsPromise = supabase
          .from('checkins')
          .select('id')
          .is('checked_out_at', null);

        const userCheckinsPromise = user
          ? supabase
              .from('checkins')
              .select('checked_in_at')
              .eq('user_id', user.id)
              .order('checked_in_at', { ascending: false })
              .limit(60)
          : Promise.resolve({ data: [] });

        const userWorkoutsPromise = user
          ? supabase
              .from('workout_sessions')
              .select('started_at')
              .eq('user_id', user.id)
              .order('started_at', { ascending: false })
              .limit(60)
          : Promise.resolve({ data: [] });

        const playingSongPromise = supabase
          .from('song_requests')
          .select('id, title, artist, requested_by, status, created_at')
          .eq('status', 'playing')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const nextClassPromise = supabase
          .from('classes')
          .select('id, title, trainer_name, starts_at, capacity, room, is_cancelled, description')
          .gte('starts_at', new Date().toISOString())
          .eq('is_cancelled', false)
          .order('starts_at', { ascending: true })
          .limit(1)
          .maybeSingle();

        const announcementPromise = supabase
          .from('announcements')
          .select('id, title, body, published_at')
          .order('published_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const [
          settingsRes,
          checkinsRes,
          userCheckinsRes,
          userWorkoutsRes,
          playingSongRes,
          nextClassRes,
          announcementRes,
        ] = await Promise.all([
          settingsPromise,
          liveCheckinsPromise,
          userCheckinsPromise,
          userWorkoutsPromise,
          playingSongPromise,
          nextClassPromise,
          announcementPromise,
        ]);

        // 1. Gym capacity & live count
        const maxCap = settingsRes.data?.max_capacity || 120;
        const liveCount = checkinsRes.data ? checkinsRes.data.length : 0;
        setOccupancy({ current_count: liveCount, max_capacity: maxCap, updated_at: new Date().toISOString() });

        // 2. User streak & monthly visits
        if (user) {
          const isDemoAthlete = user.id === '00000000-0000-0000-0000-000000000002';
          const checkinList = userCheckinsRes.data || [];
          const workoutList = userWorkoutsRes.data || [];

          if (isDemoAthlete && checkinList.length === 0 && workoutList.length === 0) {
            setStreak({
              current_streak_days: 5,
              longest_streak_days: 12,
              grace_days_remaining: 1,
            });
            setMonthlyVisits(14);
          } else {
            const { streak: calculatedStreak, monthlyVisits: calculatedVisits } =
              calculateUserStreakAndVisits(checkinList, workoutList);
            setStreak(calculatedStreak);
            setMonthlyVisits(calculatedVisits);
          }
        } else {
          setStreak({
            current_streak_days: 0,
            longest_streak_days: 0,
            grace_days_remaining: 1,
          });
          setMonthlyVisits(0);
        }

        // 3. Playing song
        setCurrentSong((playingSongRes.data as SongRequest) || null);

        // 4. Next class
        setNextClass((nextClassRes.data as GymClass) || null);

        // 5. Announcement
        const ann = announcementRes.data;
        if (ann) {
          try {
            const stored = localStorage.getItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest');
            const readIds = stored ? JSON.parse(stored) : [];
            if (Array.isArray(readIds) && readIds.includes(ann.id)) {
              setUrgentAnnouncement(null);
            } else {
              setUrgentAnnouncement(ann as GymAnnouncement);
            }
          } catch (_) {
            setUrgentAnnouncement(ann as GymAnnouncement);
          }
        } else {
          setUrgentAnnouncement(null);
        }
      } catch (err) {
        console.warn('Dashboard load note:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();

    const handleAnnouncementsUpdate = () => {
      try {
        const stored = localStorage.getItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest');
        const readIds = stored ? JSON.parse(stored) : [];
        setUrgentAnnouncement((prev) => {
          if (prev && Array.isArray(readIds) && readIds.includes(prev.id)) {
            return null;
          }
          return prev;
        });
      } catch (_) {}
    };

    window.addEventListener('gym_announcements_updated', handleAnnouncementsUpdate);
    window.addEventListener('storage', handleAnnouncementsUpdate);

    // Realtime listeners across gym telemetry tables
    const channel = supabase
      .channel('gym_athlete_home_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gym_settings' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'classes' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'song_requests' }, () => loadData())
      .subscribe();

    return () => {
      window.removeEventListener('gym_announcements_updated', handleAnnouncementsUpdate);
      window.removeEventListener('storage', handleAnnouncementsUpdate);
      supabase.removeChannel(channel);
    };
  }, [user]);

  const ratio = occupancy.max_capacity > 0 ? occupancy.current_count / occupancy.max_capacity : 0;
  let statusColor = 'var(--occupancy-quiet)';
  let statusLabel = 'Quiet';

  if (ratio > 0.9) {
    statusColor = 'var(--occupancy-full)';
    statusLabel = 'Full';
  } else if (ratio > 0.75) {
    statusColor = 'var(--occupancy-busy)';
    statusLabel = 'Busy';
  } else if (ratio > 0.4) {
    statusColor = 'var(--occupancy-moderate)';
    statusLabel = 'Moderate';
  }

  const markAnnouncementRead = (id: string) => {
    try {
      const stored = localStorage.getItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest');
      const readIds = stored ? JSON.parse(stored) : [];
      if (!readIds.includes(id)) {
        readIds.push(id);
        localStorage.setItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest', JSON.stringify(readIds));
        window.dispatchEvent(new Event('gym_announcements_updated'));
      }
    } catch (_) {}
    setUrgentAnnouncement(null);
  };

  const firstName = profile?.full_name ? profile.full_name.split(' ')[0] : 'Athlete';

  return (
    <div className="page-container">
      {/* Welcome Hero */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 900, letterSpacing: '-0.5px' }}>
          {t.welcomeBack}, {firstName} 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '4px' }}>
          Ready to crush your workout today?
        </p>
      </div>

      {/* Exclusive Birthday Celebration Card - ONLY appears for the user on his birthday */}
      {isBirthday && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.16) 0%, rgba(0, 229, 255, 0.1) 50%, var(--surface-card) 100%)',
            border: '1.5px solid var(--primary)',
            borderRadius: 'var(--radius-lg)',
            padding: '22px 24px',
            marginBottom: '20px',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 8px 30px rgba(204, 255, 0, 0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: 1, minWidth: '280px' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(204, 255, 0, 0.18)',
                  border: '2px solid var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 0 16px rgba(204, 255, 0, 0.3)',
                }}
              >
                <PartyPopper size={26} color="var(--primary)" />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(204, 255, 0, 0.2)',
                      color: 'var(--primary)',
                      fontSize: '11px',
                      fontWeight: 900,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    🎂 Happy Birthday Today!
                  </span>
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text)', marginBottom: '6px' }}>
                  Happy Birthday, {firstName}! 🎉
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', fontStyle: 'italic', lineHeight: 1.5, margin: 0 }}>
                  "{birthdayQuote}"
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                onClick={() => {
                  triggerBirthdayConfetti();
                  setShowBirthdayModal(true);
                }}
                className="btn btn-primary"
                style={{ padding: '9px 18px', fontSize: '13px', fontWeight: 800 }}
              >
                <Sparkles size={15} style={{ marginRight: '6px' }} /> Celebrate 🎊
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Birthday Celebration Modal Popup */}
      <BirthdayModal
        isOpen={showBirthdayModal}
        onClose={() => setShowBirthdayModal(false)}
        userName={firstName}
        quote={birthdayQuote}
        onStartWorkout={() => onNavigate('workouts/active')}
      />

      {/* Urgent Announcement Banner if available */}
      {urgentAnnouncement && (
        <div
          onClick={() => {
            markAnnouncementRead(urgentAnnouncement.id);
            onNavigate('announcements');
          }}
          style={{
            background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.1), rgba(0, 229, 255, 0.05))',
            border: '1px solid rgba(204, 255, 0, 0.3)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            transition: 'opacity 0.2s ease',
          }}
        >
          <AlertTriangle size={20} color="var(--primary)" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text)' }}>
              {urgentAnnouncement.title}
            </div>
            <div
              style={{
                fontSize: '13px',
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {urgentAnnouncement.body}
            </div>
          </div>
          <ChevronRight size={18} color="var(--primary)" />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              markAnnouncementRead(urgentAnnouncement.id);
            }}
            className="btn-icon"
            style={{
              width: '28px',
              height: '28px',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              borderRadius: '50%',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              marginLeft: '4px',
              flexShrink: 0,
            }}
            title="Dismiss announcement"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Quick Launch Action Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))',
          gap: '8px',
          marginBottom: '20px',
        }}
      >
        <button
          onClick={() => onNavigate('workouts/active')}
          className="btn btn-primary"
          style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)' }}
        >
          <Play size={18} fill="currentColor" />
          <span>{t.startWorkout}</span>
        </button>

        <button
          onClick={() => onNavigate('checkin')}
          className="btn btn-outline"
          style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)' }}
        >
          <QrCode size={18} />
          <span>{t.checkIn}</span>
        </button>

        <button
          onClick={() => onNavigate('machines')}
          className="btn btn-outline"
          style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)' }}
        >
          <Dumbbell size={18} />
          <span>{t.navMachines}</span>
        </button>

        <button
          onClick={() => onNavigate('classes')}
          className="btn btn-outline"
          style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)' }}
        >
          <Calendar size={18} />
          <span>{t.studioClasses}</span>
        </button>
      </div>

      {/* Live Gym Occupancy Hero Card */}
      <div
        className="card card-interactive"
        onClick={() => onNavigate('occupancy')}
        style={{
          marginBottom: '20px',
          background: `linear-gradient(135deg, ${statusColor}18, var(--surface))`,
          borderColor: `${statusColor}44`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: statusColor,
              }}
            />
            <span style={{ fontWeight: 800, fontSize: '15px' }}>{t.liveOccupancy}</span>
          </div>

          <span
            style={{
              backgroundColor: `${statusColor}22`,
              border: `1px solid ${statusColor}55`,
              color: statusColor,
              fontWeight: 800,
              fontSize: '12px',
              padding: '4px 10px',
              borderRadius: '20px',
            }}
          >
            {statusLabel}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span
              style={{
                fontSize: '44px',
                fontWeight: 900,
                fontStyle: 'italic',
                color: 'var(--primary)',
                lineHeight: 1,
              }}
            >
              {occupancy.current_count}
            </span>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '15px' }}>
              / {occupancy.max_capacity} capacity
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--secondary)', fontSize: '13px', fontWeight: 700 }}>
            <span>{t.bestTimesToCome}</span>
            <ChevronRight size={16} />
          </div>
        </div>

        {/* Progress Bar */}
        <div
          style={{
            height: '8px',
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderRadius: '4px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, Math.round(ratio * 100))}%`,
              backgroundColor: statusColor,
              borderRadius: '4px',
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>

      {/* Streak and Monthly Visits Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div
          className="card card-interactive"
          onClick={() => onNavigate('badges')}
          style={{ padding: '16px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}>
            <Flame size={16} color="var(--primary)" />
            <span>{t.currentStreak}</span>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--primary)', margin: '8px 0 2px' }}>
            {streak.current_streak_days} {t.daysStreak} 🔥
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {streak.grace_days_remaining} {t.graceDaysLeft}
          </div>
        </div>

        <div
          className="card card-interactive"
          onClick={() => onNavigate('badges')}
          style={{ padding: '16px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}>
            <Calendar size={16} color="var(--secondary)" />
            <span>{t.monthlyVisits}</span>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--secondary)', margin: '8px 0 2px' }}>
            {monthlyVisits} {monthlyVisits === 1 ? 'Day' : 'Days'}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {monthlyVisits >= 20 ? 'Goal achieved! 🎯' : `${Math.max(0, 20 - monthlyVisits)} days to monthly goal`}
          </div>
        </div>
      </div>

      {/* Jukebox Floor Music Hero Card */}
      <div
        className="card card-interactive"
        onClick={() => onNavigate('playlist')}
        style={{
          marginBottom: '20px',
          background: 'linear-gradient(135deg, rgba(201, 138, 27, 0.12), var(--surface))',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                backgroundColor: 'rgba(204, 255, 0, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                flexShrink: 0,
              }}
            >
              <Music size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {t.jukeboxPlaylist}
              </div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentSong ? `${currentSong.title} • ${currentSong.artist}` : 'Gym Sound System Live'}
              </div>
            </div>
          </div>
          <ChevronRight size={20} color="var(--outline)" style={{ flexShrink: 0 }} />
        </div>
      </div>

      {/* Body Measurements & Class schedule dual cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '16px',
        }}
      >
        {/* Measurements Card */}
        <div
          className="card card-interactive"
          onClick={() => onNavigate('measurements')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={20} color="var(--primary)" />
              <span style={{ fontWeight: 800, fontSize: '15px' }}>{t.bodyMeasurements}</span>
            </div>
            <ChevronRight size={18} color="var(--outline)" />
          </div>
          <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            Track weight, body fat %, muscle circumference & visualize your physical transformation.
          </div>
        </div>

        {/* Studio Class Card */}
        <div
          className="card card-interactive"
          onClick={() => onNavigate('classes')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={20} color="var(--secondary)" />
              <span style={{ fontWeight: 800, fontSize: '15px' }}>{t.studioClasses}</span>
            </div>
            <ChevronRight size={18} color="var(--outline)" />
          </div>
          <div style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            {nextClass
              ? `Next: ${nextClass.title} with ${nextClass.trainer_name} (${new Date(nextClass.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
              : 'CrossFit, Spinning, Yoga, HIIT & Boxing • Browse class schedule'}
          </div>
        </div>
      </div>
    </div>
  );
};
