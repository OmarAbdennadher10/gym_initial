import React, { useState, useEffect } from 'react';
import { ArrowLeft, Trophy, Calendar, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface ExerciseProgressChartScreenProps {
  exerciseId: string;
  exerciseName?: string;
  onNavigate: (tab: string, extra?: any) => void;
}

interface DataPoint {
  date: string;
  maxWeight: number;
  max1Rm: number;
  reps: number;
}

export const ExerciseProgressChartScreen: React.FC<ExerciseProgressChartScreenProps> = ({
  exerciseId,
  exerciseName = 'Exercise Progress',
  onNavigate,
}) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [points, setPoints] = useState<DataPoint[]>([]);
  const [metric, setMetric] = useState<'weight' | '1rm'>('weight');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      setLoading(true);
      try {
        const { data } = await supabase
          .from('workout_sets')
          .select('*, workout_sessions!inner(user_id, started_at)')
          .eq('exercise_id', exerciseId)
          .eq('workout_sessions.user_id', user.id)
          .order('created_at', { ascending: true });

        if (data) {
          // Group by date
          const dateMap: Record<string, DataPoint> = {};

          data.forEach((s: any) => {
            const dateStr = s.workout_sessions?.started_at
              ? new Date(s.workout_sessions.started_at).toISOString().substring(0, 10)
              : new Date(s.created_at).toISOString().substring(0, 10);

            const epley1Rm = s.reps === 1 ? s.weight_kg : s.weight_kg * (1 + s.reps / 30);

            if (!dateMap[dateStr] || s.weight_kg > dateMap[dateStr].maxWeight) {
              dateMap[dateStr] = {
                date: dateStr,
                maxWeight: s.weight_kg,
                max1Rm: Math.round(epley1Rm * 10) / 10,
                reps: s.reps,
              };
            }
          });

          setPoints(Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date)));
        }
      } catch (err) {
        console.warn('Chart load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user, exerciseId]);

  const values = points.map((p) => (metric === 'weight' ? p.maxWeight : p.max1Rm));
  const minVal = values.length > 0 ? Math.min(...values) : 0;
  const maxVal = values.length > 0 ? Math.max(...values) : 100;
  const range = maxVal - minVal || 1;

  // SVG Chart Dimensions
  const svgWidth = 600;
  const svgHeight = 240;
  const paddingX = 40;
  const paddingY = 30;

  const getCoordinates = (idx: number, val: number) => {
    const x = paddingX + (idx / Math.max(1, points.length - 1)) * (svgWidth - paddingX * 2);
    const y = svgHeight - paddingY - ((val - minVal) / range) * (svgHeight - paddingY * 2);
    return { x, y };
  };

  const pathD =
    points.length > 0
      ? points
          .map((p, idx) => {
            const val = metric === 'weight' ? p.maxWeight : p.max1Rm;
            const { x, y } = getCoordinates(idx, val);
            return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
          })
          .join(' ')
      : '';

  return (
    <div className="page-container">
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('workouts')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 900 }}>{exerciseName}</h1>
        <div style={{ width: '40px' }} />
      </div>

      {/* Metric Toggle */}
      <div
        style={{
          display: 'flex',
          backgroundColor: 'var(--surface-card)',
          borderRadius: 'var(--radius-md)',
          padding: '4px',
          marginBottom: '20px',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <button
          onClick={() => setMetric('weight')}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13px',
            cursor: 'pointer',
            backgroundColor: metric === 'weight' ? 'var(--primary)' : 'transparent',
            color: metric === 'weight' ? 'var(--on-primary)' : 'var(--text-secondary)',
          }}
        >
          Max Weight (kg)
        </button>
        <button
          onClick={() => setMetric('1rm')}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13px',
            cursor: 'pointer',
            backgroundColor: metric === '1rm' ? 'var(--primary)' : 'transparent',
            color: metric === '1rm' ? 'var(--on-primary)' : 'var(--text-secondary)',
          }}
        >
          Estimated 1RM (kg)
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : points.length < 2 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <TrendingUp size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Need more data points</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Complete this exercise across at least 2 distinct workout sessions to render a progress curve.
          </p>
        </div>
      ) : (
        <>
          {/* Chart Card */}
          <div className="card" style={{ padding: '20px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700 }}>PEAK {metric === 'weight' ? 'WEIGHT' : 'EST. 1RM'}</div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--primary)' }}>
                  {maxVal} kg
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700 }}>STARTING</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-secondary)' }}>
                  {points[0] ? (metric === 'weight' ? points[0].maxWeight : points[0].max1Rm) : 0} kg
                </div>
              </div>
            </div>

            {/* SVG Interactive Line Chart */}
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', minWidth: '300px', height: 'auto' }}>
                {/* Horizontal Guide Lines */}
                {[0, 0.5, 1].map((pct, idx) => {
                  const y = paddingY + pct * (svgHeight - paddingY * 2);
                  const labelVal = Math.round(maxVal - pct * range);
                  return (
                    <g key={idx}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={svgWidth - paddingX}
                        y2={y}
                        stroke="var(--border-subtle)"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={paddingX - 8}
                        y={y + 4}
                        fill="var(--text-muted)"
                        fontSize="10"
                        textAnchor="end"
                      >
                        {labelVal}
                      </text>
                    </g>
                  );
                })}

                {/* Progress Path */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data Points */}
                {points.map((p, idx) => {
                  const val = metric === 'weight' ? p.maxWeight : p.max1Rm;
                  const { x, y } = getCoordinates(idx, val);
                  return (
                    <g key={idx}>
                      <circle
                        cx={x}
                        cy={y}
                        r="5"
                        fill="var(--bg)"
                        stroke="var(--primary)"
                        strokeWidth="2.5"
                      />
                      <text
                        x={x}
                        y={svgHeight - 8}
                        fill="var(--text-muted)"
                        fontSize="9.5"
                        textAnchor="middle"
                      >
                        {p.date.substring(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* History log */}
          <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '12px' }}>Session Records</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {points.map((p, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  backgroundColor: 'var(--surface-card)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Calendar size={16} color="var(--text-muted)" />
                  <span style={{ fontWeight: 700, fontSize: '14px' }}>{p.date}</span>
                </div>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--primary)' }}>
                    {p.maxWeight} kg x {p.reps}
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--secondary)' }}>
                    Est. 1RM: {p.max1Rm} kg
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
