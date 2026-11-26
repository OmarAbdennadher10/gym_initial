import React, { useState } from 'react';
import {
  Users,
  RotateCw,
  Dumbbell,
  Calendar,
  Music,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Clock,
  ArrowRight,
  Database,
  Radio,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { AdminTab } from '../types';

interface AdminDashboardProps {
  onNavigate: (tab: AdminTab) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const {
    stats,
    loading,
    refreshAll,
    isRealtimeConnected,
    currentOccupancy,
    maxCapacity,
    recentCheckins,
    simulateCheckout,
    seedDatabaseToSupabase,
    simulateCheckin,
    machines,
    classes,
    songRequests,
  } = useAdmin();

  const [seedingLoading, setSeedingLoading] = useState(false);
  const [seedToast, setSeedToast] = useState<string | null>(null);
  const [quickCheckinName, setQuickCheckinName] = useState('');

  const occupancyPercent = Math.min(100, Math.round((currentOccupancy / maxCapacity) * 100));

  const handleSeedDatabase = async () => {
    setSeedingLoading(true);
    const res = await seedDatabaseToSupabase();
    setSeedToast(res.message);
    setSeedingLoading(false);
    setTimeout(() => setSeedToast(null), 5000);
  };

  const handleQuickCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCheckinName.trim()) return;
    const res = await simulateCheckin(undefined, quickCheckinName.trim());
    setQuickCheckinName('');
    setSeedToast(res.message);
    setTimeout(() => setSeedToast(null), 4000);
  };

  const currentlyPlayingSong = songRequests.find((s) => s.status === 'playing');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Toast Alert */}
      {seedToast && (
        <div
          style={{
            padding: '14px 20px',
            backgroundColor: 'rgba(204, 255, 0, 0.12)',
            border: '1px solid var(--primary)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontWeight: 600,
            fontSize: '14px',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <Sparkles size={18} color="var(--primary)" />
          <span>{seedToast}</span>
        </div>
      )}

      {/* Hero Welcome & Quick Database Seed Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--surface-card) 0%, rgba(204, 255, 0, 0.05) 100%)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary)',
                boxShadow: '0 0 10px var(--primary)',
              }}
            />
            <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--primary)' }}>
              LIVE GYM CONTROL CENTER
            </span>
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '6px' }}>
            Club Operations & Floor Telemetry
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '600px' }}>
            Real-time management for GYM'agine. Controls sync instantly with the members app database.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => refreshAll()}
            disabled={loading}
            className="btn btn-outline"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 700,
            }}
            title="Force refresh all database records"
          >
            <RotateCw size={15} className={loading ? 'spin' : ''} />
            <span className="hide-on-mobile">{loading ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            onClick={handleSeedDatabase}
            disabled={seedingLoading}
            className="btn btn-outline"
            style={{
              borderColor: 'var(--primary)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 700,
            }}
            title="Populate Supabase tables with initial realistic gym data"
          >
            <Database size={16} />
            <span>{seedingLoading ? 'Seeding Supabase...' : 'Seed Club Data'}</span>
          </button>

          <button
            onClick={() => onNavigate('occupancy')}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
          >
            <Radio size={16} />
            <span>Turnstile Control</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: '16px',
        }}
      >
        {/* KPI 1: Live Occupancy */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
              LIVE FLOOR COUNT
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(204, 255, 0, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Users size={18} color="var(--primary)" />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '32px', fontWeight: 900 }}>{currentOccupancy}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/ {maxCapacity} Athletes</span>
          </div>


        </div>

        {/* KPI 2: Total Members */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            cursor: 'pointer',
          }}
          onClick={() => onNavigate('members')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
              REGISTERED ATHLETES
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Users size={18} color="#38bdf8" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '32px', fontWeight: 900 }}>{stats.totalMembers}</span>
            <span style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 700 }}>
              {stats.activeMembers} active
            </span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>Manage accounts</span> <ArrowRight size={13} />
          </div>
        </div>

        {/* KPI 3: Equipment Health */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            cursor: 'pointer',
          }}
          onClick={() => onNavigate('machines')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
              GYM MACHINES
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: stats.outOfOrderMachines > 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Dumbbell size={18} color={stats.outOfOrderMachines > 0 ? '#ef4444' : '#22c55e'} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '32px', fontWeight: 900 }}>{stats.operationalMachines}</span>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>operational</span>
          </div>
          <div style={{ fontSize: '12px', color: stats.outOfOrderMachines > 0 ? '#ef4444' : 'var(--text-secondary)' }}>
            {stats.outOfOrderMachines > 0 ? `${stats.outOfOrderMachines} machine in maintenance` : '100% machines functional'}
          </div>
        </div>

        {/* KPI 4: Studio Classes */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
            cursor: 'pointer',
          }}
          onClick={() => onNavigate('classes')}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
              STUDIO CLASSES
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(168, 85, 247, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Calendar size={18} color="#a855f7" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '10px' }}>
            <span style={{ fontSize: '32px', fontWeight: 900 }}>{stats.todaysClasses}</span>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>sessions scheduled</span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>View calendar roster</span> <ArrowRight size={13} />
          </div>
        </div>
      </div>

      {/* Middle Grid: Floor Congestion Gauge + Live Turnstile Feed */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
        {/* Floor Congestion & Quick Check-in */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Gym Floor Congestion</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Live capacity metric broadcasted to member devices
              </p>
            </div>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 800,
                backgroundColor: occupancyPercent > 80 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)',
                color: occupancyPercent > 80 ? '#ef4444' : '#22c55e',
              }}
            >
              {occupancyPercent}% FULL
            </span>
          </div>

          {/* Progress bar */}
          <div>
            <div
              style={{
                height: '14px',
                backgroundColor: 'var(--surface-hover)',
                borderRadius: '7px',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${occupancyPercent}%`,
                  backgroundColor: occupancyPercent > 80 ? '#ef4444' : 'var(--primary)',
                  borderRadius: '7px',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
              <span>0 (Empty)</span>
              <span>{Math.round(maxCapacity * 0.5)} (Moderate)</span>
              <span>{maxCapacity} (Max Cap)</span>
            </div>
          </div>

          {/* Quick Turnstile Pass Form */}
          <form onSubmit={handleQuickCheckin} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>
              Direct Turnstile Check-In
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="Athlete name or Pass ID..."
                value={quickCheckinName}
                onChange={(e) => setQuickCheckinName(e.target.value)}
                className="input-field"
                style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
              />
              <button
                type="submit"
                disabled={!quickCheckinName.trim()}
                className="btn btn-primary"
                style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                Scan Entry
              </button>
            </div>
          </form>

          {/* Now Playing Bar in Gym Sound System */}
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: 'var(--surface-hover)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
            onClick={() => onNavigate('playlist')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Music size={18} color="var(--primary)" />
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Sound System • Now Playing
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                  {currentlyPlayingSong ? `${currentlyPlayingSong.title} — ${currentlyPlayingSong.artist}` : 'Gym Sound System Idle'}
                </div>
              </div>
            </div>
            <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 700 }}>DJ Console</span>
          </div>
        </div>

        {/* Recent Turnstile Activity Log */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Live Turnstile Feed</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Latest Entries</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', maxHeight: '320px' }}>
            {recentCheckins.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13px' }}>
                No check-ins recorded yet today.
              </div>
            ) : (
              recentCheckins.map((chk) => (
                <div
                  key={chk.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    backgroundColor: 'var(--surface-hover)',
                    borderRadius: 'var(--radius-sm)',
                    borderLeft: chk.checked_out_at ? '3px solid var(--text-muted)' : '3px solid var(--primary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--surface-card)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 800,
                      }}
                    >
                      {chk.user_name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700 }}>{chk.user_name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {new Date(chk.checked_in_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {chk.checked_out_at && ` • Departed ${new Date(chk.checked_out_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                      </div>
                    </div>
                  </div>

                  {!chk.checked_out_at ? (
                    <button
                      onClick={() => simulateCheckout(chk.id)}
                      className="btn btn-outline"
                      style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 700 }}
                      title="Mark athlete as departed"
                    >
                      <LogOut size={12} style={{ marginRight: '4px' }} /> Check Out
                    </button>
                  ) : (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Completed</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Equipment Maintenance Alerts */}
      {stats.outOfOrderMachines > 0 && (
        <div
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-md)',
            padding: '18px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertTriangle size={20} color="#ef4444" />
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text)' }}>
                Equipment Maintenance Alert: {stats.outOfOrderMachines} machine flagged
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                {machines.filter((m) => m.status === 'out_of_order').map((m) => m.name).join(', ')}
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('machines')}
            className="btn btn-primary"
            style={{ fontSize: '13px', fontWeight: 800, backgroundColor: '#ef4444', borderColor: '#ef4444', color: '#fff' }}
          >
            Review Equipment Status
          </button>
        </div>
      )}
    </div>
  );
};
