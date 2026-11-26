import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Plus,
  Trash2,
  ArrowLeft,
  Calendar,
  X,
  CheckCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BodyMeasurement } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { generateUUID } from '../lib/uuid';

interface MeasurementsScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

type MetricKey = 'weight_kg' | 'body_fat_pct' | 'chest_cm' | 'waist_cm' | 'arm_cm';

export const MeasurementsScreen: React.FC<MeasurementsScreenProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('weight_kg');
  const [loading, setLoading] = useState(true);

  // Log Modal State
  const [showLogModal, setShowLogModal] = useState(false);
  const [logDate, setLogDate] = useState(new Date().toISOString().substring(0, 10));
  const [weightKg, setWeightKg] = useState<string>('');
  const [bodyFatPct, setBodyFatPct] = useState<string>('');
  const [chestCm, setChestCm] = useState<string>('');
  const [waistCm, setWaistCm] = useState<string>('');
  const [armCm, setArmCm] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const metricsConfig = [
    { key: 'weight_kg' as MetricKey, label: 'Weight', unit: 'kg' },
    { key: 'body_fat_pct' as MetricKey, label: 'Body Fat', unit: '%' },
    { key: 'chest_cm' as MetricKey, label: 'Chest', unit: 'cm' },
    { key: 'waist_cm' as MetricKey, label: 'Waist', unit: 'cm' },
    { key: 'arm_cm' as MetricKey, label: 'Arm', unit: 'cm' },
  ];

  const loadMeasurements = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', user.id)
        .order('measured_on', { ascending: true });

      if (data) {
        setMeasurements(data as BodyMeasurement[]);
      }
    } catch (err) {
      console.warn('Measurements load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeasurements();
  }, [user]);

  const activeMetricObj = metricsConfig.find((m) => m.key === selectedMetric)!;

  // Filter measurements having value for current metric
  const validData = measurements.filter(
    (m) => m[selectedMetric] !== null && m[selectedMetric] !== undefined
  );

  const values = validData.map((m) => Number(m[selectedMetric]));
  const currentVal = values.length > 0 ? values[values.length - 1] : null;
  const initialVal = values.length > 0 ? values[0] : null;
  const changeVal = currentVal !== null && initialVal !== null ? Math.round((currentVal - initialVal) * 10) / 10 : 0;
  const minVal = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = values.length > 0 ? Math.max(...values) : 100;
  const range = maxVal - minVal || 1;

  // SVG Chart Coordinates
  const svgWidth = 600;
  const svgHeight = 220;
  const padX = 40;
  const padY = 30;

  const getCoordinates = (idx: number, val: number) => {
    const x = padX + (idx / Math.max(1, validData.length - 1)) * (svgWidth - padX * 2);
    const y = svgHeight - padY - ((val - minVal) / range) * (svgHeight - padY * 2);
    return { x, y };
  };

  const pathD =
    validData.length > 0
      ? validData
          .map((m, idx) => {
            const val = Number(m[selectedMetric]);
            const { x, y } = getCoordinates(idx, val);
            return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
          })
          .join(' ')
      : '';

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);

    try {
      await supabase.from('body_measurements').insert({
        id: generateUUID(),
        user_id: user.id,
        measured_on: logDate,
        weight_kg: weightKg ? parseFloat(weightKg) : null,
        body_fat_pct: bodyFatPct ? parseFloat(bodyFatPct) : null,
        chest_cm: chestCm ? parseFloat(chestCm) : null,
        waist_cm: waistCm ? parseFloat(waistCm) : null,
        arm_cm: armCm ? parseFloat(armCm) : null,
      });

      setShowLogModal(false);
      setWeightKg('');
      setBodyFatPct('');
      setChestCm('');
      setWaistCm('');
      setArmCm('');
      loadMeasurements();
    } catch (err: any) {
      alert(err.message || 'Failed to save measurement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this measurement?')) return;
    try {
      await supabase.from('body_measurements').delete().eq('id', id);
      loadMeasurements();
    } catch (err) {
      console.warn('Delete measurement error:', err);
    }
  };

  return (
    <div className="page-container">
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('home')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.bodyMeasurements}</h1>
        <button
          onClick={() => setShowLogModal(true)}
          className="btn btn-primary"
          style={{ padding: '8px 14px', fontSize: '13px' }}
        >
          <Plus size={16} />
          <span>{t.logMeasurement}</span>
        </button>
      </div>

      {/* Metric Selector Chips */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '20px' }}>
        {metricsConfig.map((m) => (
          <button
            key={m.key}
            onClick={() => setSelectedMetric(m.key)}
            className={`chip ${selectedMetric === m.key ? 'active' : ''}`}
          >
            {m.label} ({m.unit})
          </button>
        ))}
      </div>

      {/* Metric Summary Card */}
      {currentVal !== null && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div className="card" style={{ padding: '16px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>CURRENT</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--primary)' }}>
              {currentVal} {activeMetricObj.unit}
            </div>
          </div>

          <div className="card" style={{ padding: '16px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>STARTING</div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text-secondary)' }}>
              {initialVal} {activeMetricObj.unit}
            </div>
          </div>

          <div className="card" style={{ padding: '16px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>TOTAL CHANGE</div>
            <div
              style={{
                fontSize: '24px',
                fontWeight: 900,
                color: changeVal < 0 ? 'var(--success)' : changeVal > 0 ? 'var(--secondary)' : 'var(--text)',
              }}
            >
              {changeVal > 0 ? `+${changeVal}` : changeVal} {activeMetricObj.unit}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Trend Chart */}
      {validData.length >= 2 && (
        <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '14px' }}>
            {activeMetricObj.label} Trend Over Time
          </h3>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', minWidth: '300px', height: 'auto' }}>
              {/* Guides */}
              {[0, 0.5, 1].map((pct, idx) => {
                const y = padY + pct * (svgHeight - padY * 2);
                const val = Math.round((maxVal - pct * range) * 10) / 10;
                return (
                  <g key={idx}>
                    <line x1={padX} y1={y} x2={svgWidth - padX} y2={y} stroke="var(--border-subtle)" strokeDasharray="4 4" />
                    <text x={padX - 8} y={y + 4} fill="var(--text-muted)" fontSize="10" textAnchor="end">
                      {val}
                    </text>
                  </g>
                );
              })}

              <path d={pathD} fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

              {validData.map((m, idx) => {
                const val = Number(m[selectedMetric]);
                const { x, y } = getCoordinates(idx, val);
                return (
                  <g key={m.id}>
                    <circle cx={x} cy={y} r="5" fill="var(--bg)" stroke="var(--primary)" strokeWidth="2.5" />
                    <text x={x} y={svgHeight - 8} fill="var(--text-muted)" fontSize="9.5" textAnchor="middle">
                      {m.measured_on.substring(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* History Log List */}
      <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Log History</h3>
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : measurements.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <TrendingUp size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>No body measurements logged</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Tap "Log Measurement" above to record your current weight and body metrics.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {measurements.map((entry) => (
            <div
              key={entry.id}
              className="card"
              style={{
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <Calendar size={18} color="var(--text-muted)" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '14.5px' }}>
                    {new Date(entry.measured_on).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {entry.weight_kg && <span>Weight: <strong style={{ color: 'var(--text)' }}>{entry.weight_kg} kg</strong></span>}
                    {entry.body_fat_pct && <span>Body Fat: <strong style={{ color: 'var(--text)' }}>{entry.body_fat_pct}%</strong></span>}
                    {entry.waist_cm && <span>Waist: <strong style={{ color: 'var(--text)' }}>{entry.waist_cm} cm</strong></span>}
                    {entry.chest_cm && <span>Chest: <strong style={{ color: 'var(--text)' }}>{entry.chest_cm} cm</strong></span>}
                    {entry.arm_cm && <span>Arm: <strong style={{ color: 'var(--text)' }}>{entry.arm_cm} cm</strong></span>}
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleDelete(entry.id)}
                className="btn-icon"
                style={{ border: 'none', color: 'var(--text-muted)' }}
                title="Delete entry"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Log Modal */}
      {showLogModal && (
        <div className="modal-overlay" onClick={() => setShowLogModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 900 }}>{t.logMeasurement}</h3>
              <button onClick={() => setShowLogModal(false)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleLogSubmit}>
              <div className="form-group">
                <label className="form-label">Measurement Date</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  required
                  className="form-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="75.5"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Body Fat (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFatPct}
                    onChange={(e) => setBodyFatPct(e.target.value)}
                    placeholder="15.0"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Chest (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={chestCm}
                    onChange={(e) => setChestCm(e.target.value)}
                    placeholder="102"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    placeholder="82"
                    className="form-input"
                  />
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Arm (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={armCm}
                    onChange={(e) => setArmCm(e.target.value)}
                    placeholder="38"
                    className="form-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="btn btn-outline"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  <Plus size={16} />
                  <span>{submitting ? t.loading : 'Save Entry'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
