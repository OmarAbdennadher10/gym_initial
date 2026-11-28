import React, { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  Sparkles,
  QrCode,
  ArrowLeft,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { GymOccupancy, HourlyOccupancy } from '../types';
import { useTheme } from '../context/ThemeContext';

interface OccupancyScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const OccupancyScreen: React.FC<OccupancyScreenProps> = ({ onNavigate }) => {
  const { t } = useTheme();

  const [occupancy, setOccupancy] = useState<GymOccupancy>({
    current_count: 0,
    max_capacity: 100,
    updated_at: new Date().toISOString(),
  });
  const [selectedWeekday, setSelectedWeekday] = useState<number>(new Date().getDay() || 7);
  const [hourlyData, setHourlyData] = useState<HourlyOccupancy[]>([]);
  const [loading, setLoading] = useState(true);

  const weekdays = [
    { id: 1, name: 'Mon' },
    { id: 2, name: 'Tue' },
    { id: 3, name: 'Wed' },
    { id: 4, name: 'Thu' },
    { id: 5, name: 'Fri' },
    { id: 6, name: 'Sat' },
    { id: 7, name: 'Sun' },
  ];

  useEffect(() => {
    async function loadOccupancy() {
      setLoading(true);
      try {
        // Parallelize settings, live checkins, and hourly averages view via Promise.all
        const settingsPromise = supabase.from('gym_settings').select('max_capacity').limit(1).maybeSingle();
        const checkinsPromise = supabase.from('checkins').select('id').is('checked_out_at', null);
        const hourlyPromise = supabase
          .from('occupancy_hourly')
          .select('*')
          .eq('weekday', selectedWeekday);

        const [settingsRes, checkinsRes, hourlyRes] = await Promise.all([
          settingsPromise,
          checkinsPromise,
          hourlyPromise,
        ]);

        const maxCap = settingsRes.data?.max_capacity || 120;
        const liveCount = checkinsRes.data ? checkinsRes.data.length : 0;
        setOccupancy({ current_count: liveCount, max_capacity: maxCap, updated_at: new Date().toISOString() });

        const hourly = hourlyRes.data;
        if (hourly && hourly.length > 0) {
          const formattedHourly: HourlyOccupancy[] = hourly.map((h: any) => ({
            weekday: h.weekday,
            hour: h.hour,
            average_count: Math.round(Number(h.avg_count || h.average_count || 0)),
            max_capacity: maxCap,
          }));
          setHourlyData(formattedHourly);
        } else {
          // Generate realistic gym curve if table empty
          const fallback: HourlyOccupancy[] = [];
          for (let h = 6; h <= 23; h++) {
            let avg = 15;
            if (h >= 7 && h <= 9) avg = 45; // Morning rush
            else if (h >= 12 && h <= 14) avg = 35; // Lunch
            else if (h >= 17 && h <= 20) avg = 90; // Peak evening rush
            else if (h >= 21) avg = 40;
            fallback.push({
              weekday: selectedWeekday,
              hour: h,
              average_count: avg,
              max_capacity: maxCap,
            });
          }
          setHourlyData(fallback);
        }
      } catch (err) {
        console.warn('Occupancy load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadOccupancy();

    const channel = supabase
      .channel('gym_occupancy_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins' }, () => {
        loadOccupancy();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gym_settings' }, () => {
        loadOccupancy();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedWeekday]);

  const ratio = occupancy.max_capacity > 0 ? occupancy.current_count / occupancy.max_capacity : 0;
  let statusColor = 'var(--occupancy-quiet)';
  let statusLabel = 'Quiet';
  let statusAdvice = 'Ideal time to train! Almost all machines and barbell benches are free.';

  if (ratio > 0.9) {
    statusColor = 'var(--occupancy-full)';
    statusLabel = 'Full';
    statusAdvice = 'Peak capacity reached. Expect wait times on popular racks and dumbbells.';
  } else if (ratio > 0.75) {
    statusColor = 'var(--occupancy-busy)';
    statusLabel = 'Busy';
    statusAdvice = 'High activity across gym floor. Great energetic vibe!';
  } else if (ratio > 0.4) {
    statusColor = 'var(--occupancy-moderate)';
    statusLabel = 'Moderate';
    statusAdvice = 'Moderate floor traffic. Most equipment is readily available.';
  }

  const percentage = Math.round(ratio * 100);

  return (
    <div className="page-container">
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('home')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.liveOccupancy}</h1>
        <button
          onClick={() => onNavigate('checkin')}
          className="btn btn-outline"
          style={{ padding: '8px 14px', fontSize: '13px' }}
        >
          <QrCode size={16} />
          <span>{t.receptionTurnstile}</span>
        </button>
      </div>

      {/* Speedometer Gauge Hero Card */}
      <div
        className="card"
        style={{
          textAlign: 'center',
          padding: '36px 20px',
          background: `radial-gradient(circle at 50% 30%, ${statusColor}22, var(--surface))`,
          borderColor: `${statusColor}44`,
          marginBottom: '24px',
        }}
      >
        {/* Circular SVG Speedometer */}
        <div style={{ position: 'relative', width: '180px', height: '180px', margin: '0 auto 16px' }}>
          <svg width="180" height="180" viewBox="0 0 180 180" style={{ transform: 'rotate(-90deg)' }}>
            <circle
              cx="90"
              cy="90"
              r="76"
              fill="transparent"
              stroke="var(--surface-hover)"
              strokeWidth="12"
            />
            <circle
              cx="90"
              cy="90"
              r="76"
              fill="transparent"
              stroke={statusColor}
              strokeWidth="12"
              strokeDasharray="477.5"
              strokeDashoffset={477.5 * (1 - ratio)}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: '42px', fontWeight: 900, fontStyle: 'italic', color: 'var(--text)', lineHeight: 1 }}>
              {percentage}%
            </span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: statusColor, textTransform: 'uppercase', letterSpacing: '1px', marginTop: '4px' }}>
              {statusLabel}
            </span>
          </div>
        </div>

        <div style={{ fontSize: '24px', fontWeight: 900, marginBottom: '6px' }}>
          <span style={{ color: 'var(--primary)' }}>{occupancy.current_count}</span>
          <span style={{ color: 'var(--text-secondary)' }}> / {occupancy.max_capacity} Members</span>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '420px', margin: '0 auto' }}>
          {statusAdvice}
        </p>
      </div>

      {/* Hourly Peak / Quiet Patterns */}
      <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{t.bestTimesToCome}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              Historical average capacity by hour of the day.
            </p>
          </div>
          <Clock size={20} color="var(--primary)" />
        </div>

        {/* Weekday Selector Chips */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '20px' }}>
          {weekdays.map((w) => (
            <button
              key={w.id}
              onClick={() => setSelectedWeekday(w.id)}
              className={`chip ${selectedWeekday === w.id ? 'active' : ''}`}
            >
              {w.name}
            </button>
          ))}
        </div>

        {/* Hourly Bar Chart */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: '8px',
            height: '180px',
            overflowX: 'auto',
            paddingBottom: '24px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          {hourlyData.map((h) => {
            const barRatio = h.max_capacity > 0 ? h.average_count / h.max_capacity : 0;
            let barColor = 'var(--occupancy-quiet)';
            if (barRatio > 0.75) barColor = 'var(--occupancy-busy)';
            else if (barRatio > 0.4) barColor = 'var(--occupancy-moderate)';

            const heightPct = Math.max(8, Math.round(barRatio * 100));

            return (
              <div
                key={h.hour}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  minWidth: '28px',
                  flex: 1,
                  height: '100%',
                  justifyContent: 'flex-end',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${heightPct}%`,
                    backgroundColor: barColor,
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.4s ease',
                  }}
                  title={`${h.hour}:00 - Average ${h.average_count} athletes (${Math.round(barRatio * 100)}%)`}
                />
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    marginTop: '6px',
                  }}
                >
                  {h.hour}h
                </span>
              </div>
            );
          })}
        </div>

        {/* Quiet & Peak Hours Legend */}
        <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '16px', fontSize: '13px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--occupancy-quiet)' }} />
            <span>Quiet: 06:00 - 16:00</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--occupancy-busy)' }} />
            <span>Peak: 17:30 - 20:30</span>
          </div>
        </div>
      </div>
    </div>
  );
};
