import React, { useState, useMemo } from 'react';
import {
  Users,
  QrCode,
  LogOut,
  Sliders,
  CheckCircle,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  Timer,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

export const AdminOccupancy: React.FC = () => {
  const {
    currentOccupancy,
    maxCapacity,
    setExactOccupancy,
    updateMaxCapacity,
    recentCheckins,
    simulateCheckin,
    simulateCheckout,
    members,
  } = useAdmin();

  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [customCountInput, setCustomCountInput] = useState(String(currentOccupancy));
  const [newMaxCapInput, setNewMaxCapInput] = useState(String(maxCapacity));
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // History filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'departed'>('all');

  const occupancyPercent = Math.min(100, Math.round((currentOccupancy / maxCapacity) * 100));

  const handleScanPass = async (e: React.FormEvent) => {
    e.preventDefault();
    let name = visitorName.trim();
    if (selectedMemberId) {
      const found = members.find((m) => m.id === selectedMemberId);
      if (found) name = found.full_name;
    }
    if (!name) name = 'Day Pass Athlete';

    const res = await simulateCheckin(selectedMemberId || undefined, name);
    setSelectedMemberId('');
    setVisitorName('');
    showToast(res.message);
  };

  const handleSetExact = async (e: React.FormEvent) => {
    e.preventDefault();
    const count = parseInt(customCountInput, 10);
    if (!isNaN(count)) {
      await setExactOccupancy(count);
      showToast(`Gym floor headcount set to ${count}`);
    }
  };

  const handleUpdateMaxCap = async (e: React.FormEvent) => {
    e.preventDefault();
    const cap = parseInt(newMaxCapInput, 10);
    if (!isNaN(cap) && cap > 0) {
      await updateMaxCapacity(cap);
      showToast(`Club maximum capacity updated to ${cap}`);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Helper to format duration
  const getDuration = (inTime: string, outTime?: string | null) => {
    const start = new Date(inTime).getTime();
    const end = outTime ? new Date(outTime).getTime() : Date.now();
    const diffMs = Math.max(0, end - start);
    const diffMins = Math.floor(diffMs / 60000);
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;

    if (hours > 0) {
      return `${hours}h ${mins}m${outTime ? '' : ' (active)'}`;
    }
    return `${mins}m${outTime ? '' : ' (active)'}`;
  };

  // Format date & time nicely
  const formatDateTime = (isoString?: string | null) => {
    if (!isoString) return '—';
    const date = new Date(isoString);
    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Filtered checkins history
  const filteredCheckins = useMemo(() => {
    return recentCheckins.filter((chk) => {
      // Status filter
      if (statusFilter === 'active' && chk.checked_out_at) return false;
      if (statusFilter === 'departed' && !chk.checked_out_at) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return chk.user_name.toLowerCase().includes(q);
      }
      return true;
    });
  }, [recentCheckins, statusFilter, searchQuery]);

  const activeCount = recentCheckins.filter((c) => !c.checked_out_at).length;
  const departedCount = recentCheckins.filter((c) => !!c.checked_out_at).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Toast Alert */}
      {toastMsg && (
        <div
          style={{
            padding: '12px 18px',
            backgroundColor: 'rgba(204, 255, 0, 0.12)',
            border: '1px solid var(--primary)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text)',
            fontSize: '13.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <CheckCircle size={16} color="var(--primary)" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 900 }}>Turnstile & Floor Occupancy</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          Real-time check-in gate telemetry, club capacity limiter, and complete member visit & departure history.
        </p>
      </div>

      {/* Primary Counter Dial */}
      <div
        style={{
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '30px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              boxShadow: '0 0 14px var(--primary)',
            }}
          />
          <span style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            GYM FLOOR LIVE TELEMETRY
          </span>
        </div>

        {/* Large count readout */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '64px', fontWeight: 900, lineHeight: 1 }}>{currentOccupancy}</div>
          <div style={{ fontSize: '15px', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Athletes currently on floor ({occupancyPercent}% of {maxCapacity} max capacity)
          </div>
        </div>


      </div>

      {/* Grid: Turnstile Simulator & Settings Override */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
        {/* Virtual Turnstile Gate */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <QrCode size={20} color="var(--primary)" />
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Virtual Turnstile Scanner</h3>
          </div>

          <form onSubmit={handleScanPass} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Select Registered Member
              </label>
              <select
                value={selectedMemberId}
                onChange={(e) => {
                  setSelectedMemberId(e.target.value);
                  if (e.target.value) setVisitorName('');
                }}
                className="input-field"
                style={{ width: '100%' }}
              >
                <option value="">-- Or enter guest / day-pass name below --</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.role.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Guest / Visitor Pass Name
              </label>
              <input
                type="text"
                placeholder="e.g. Guest Pass #104"
                disabled={!!selectedMemberId}
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                className="input-field"
                style={{ width: '100%' }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '6px', fontWeight: 800, padding: '10px' }}
            >
              <ShieldCheck size={16} style={{ marginRight: '6px' }} />
              Authorize Turnstile Access
            </button>
          </form>
        </div>

        {/* Capacity Settings & Manual Overrides */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sliders size={20} color="var(--primary)" />
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Calibrate Occupancy Limits</h3>
          </div>

          {/* Exact headcount manual override */}
          <form onSubmit={handleSetExact} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 700 }}>Manual Headcount Override</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number"
                min="0"
                value={customCountInput}
                onChange={(e) => setCustomCountInput(e.target.value)}
                className="input-field"
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-outline" style={{ fontWeight: 700 }}>
                Set Count
              </button>
            </div>
          </form>

          {/* Max capacity setting */}
          <form onSubmit={handleUpdateMaxCap} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 700 }}>Club Safe Capacity Limit</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number"
                min="10"
                max="1000"
                value={newMaxCapInput}
                onChange={(e) => setNewMaxCapInput(e.target.value)}
                className="input-field"
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-outline" style={{ fontWeight: 700 }}>
                Save Limit
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Comprehensive Member Visit & Departure History */}
      <div
        style={{
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Member Visit & Departure History</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
              Detailed audit trail of check-ins, active floor sessions, and member departures.
            </p>
          </div>

          {/* Search bar & filter pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '220px' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search athlete..."
                className="input-field"
                style={{ width: '100%', paddingLeft: '32px', fontSize: '12.5px', height: '34px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--surface-hover)', padding: '3px', borderRadius: '8px' }}>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: statusFilter === 'all' ? 'var(--surface-card)' : 'transparent',
                  color: statusFilter === 'all' ? 'var(--text)' : 'var(--text-secondary)',
                }}
              >
                All ({recentCheckins.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('active')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: statusFilter === 'active' ? 'var(--surface-card)' : 'transparent',
                  color: statusFilter === 'active' ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                On Floor ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('departed')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: statusFilter === 'departed' ? 'var(--surface-card)' : 'transparent',
                  color: statusFilter === 'departed' ? 'var(--text)' : 'var(--text-secondary)',
                }}
              >
                Departed ({departedCount})
              </button>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--surface-hover)' }}>
                <th style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-muted)' }}>Athlete</th>
                <th style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-muted)' }}>Status</th>
                <th style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-muted)' }}>Arrival Time</th>
                <th style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-muted)' }}>Departure Time</th>
                <th style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-muted)' }}>Session Duration</th>
                <th style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--text-muted)', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCheckins.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No check-in or departure records found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredCheckins.map((chk) => {
                  const isOnFloor = !chk.checked_out_at;
                  return (
                    <tr key={chk.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      {/* Athlete */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: isOnFloor ? 'rgba(204, 255, 0, 0.12)' : 'var(--surface-hover)',
                              color: isOnFloor ? 'var(--primary)' : 'var(--text-muted)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: '12px',
                              flexShrink: 0,
                            }}
                          >
                            {chk.user_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: 'var(--text)' }}>{chk.user_name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {chk.user_id !== 'guest' ? 'Registered Member' : 'Turnstile Day Pass'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '12px 16px' }}>
                        {isOnFloor ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 10px',
                              borderRadius: '20px',
                              backgroundColor: 'rgba(34, 197, 94, 0.12)',
                              color: '#22c55e',
                              fontSize: '11.5px',
                              fontWeight: 800,
                            }}
                          >
                            <span
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                backgroundColor: '#22c55e',
                                boxShadow: '0 0 6px #22c55e',
                              }}
                            />
                            ON GYM FLOOR
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 10px',
                              borderRadius: '20px',
                              backgroundColor: 'var(--surface-hover)',
                              color: 'var(--text-muted)',
                              fontSize: '11.5px',
                              fontWeight: 700,
                            }}
                          >
                            <CheckCircle2 size={13} color="var(--text-muted)" />
                            DEPARTED
                          </span>
                        )}
                      </td>

                      {/* Arrival */}
                      <td style={{ padding: '12px 16px', color: 'var(--text)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={13} color="var(--text-muted)" />
                          <span>{formatDateTime(chk.checked_in_at)}</span>
                        </div>
                      </td>

                      {/* Departure */}
                      <td style={{ padding: '12px 16px', color: isOnFloor ? 'var(--primary)' : 'var(--text)' }}>
                        {isOnFloor ? (
                          <span style={{ fontWeight: 700, fontStyle: 'italic', fontSize: '12.5px' }}>
                            Currently Active
                          </span>
                        ) : (
                          <span>{formatDateTime(chk.checked_out_at)}</span>
                        )}
                      </td>

                      {/* Duration */}
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Timer size={13} color="var(--text-muted)" />
                          <span style={{ fontWeight: 700 }}>{getDuration(chk.checked_in_at, chk.checked_out_at)}</span>
                        </div>
                      </td>

                      {/* Action */}
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        {isOnFloor ? (
                          <button
                            onClick={() => {
                              simulateCheckout(chk.id);
                              showToast(`Recorded departure for ${chk.user_name}`);
                            }}
                            className="btn btn-outline"
                            style={{ padding: '5px 12px', fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}
                            title="Register departure checkout"
                          >
                            <LogOut size={13} style={{ marginRight: '5px' }} /> Record Departure
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Session Logged</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
