import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  Plus,
  Trash2,
  Check,
  CheckCheck,
  AlertCircle,
  X,
  Trophy,
  Dumbbell,
  Sparkles,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { supabase } from '../lib/supabase';
import { Exercise, WorkoutSet, WorkoutPlan, PlanDay, WorkoutSession } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { RestTimerOverlay } from '../components/RestTimerOverlay';
import { playChime } from '../lib/audio';
import { generateUUID } from '../lib/uuid';

interface ActiveWorkoutScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
  initialPlan?: WorkoutPlan;
  initialDayIndex?: number;
  repeatSession?: WorkoutSession;
  isFreestyle?: boolean;
}

interface ActiveExerciseGroup {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  restSeconds: number;
  sets: {
    id: string;
    setNumber: number;
    weightKg: number;
    reps: number;
    rpe: number | null;
    isCompleted: boolean;
  }[];
}

export const ActiveWorkoutScreen: React.FC<ActiveWorkoutScreenProps> = ({
  onNavigate,
  initialPlan,
  initialDayIndex = 0,
  repeatSession,
  isFreestyle,
}) => {
  const { user } = useAuth();
  const { t } = useTheme();

  // Elapsed timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [exerciseGroups, setExerciseGroups] = useState<ActiveExerciseGroup[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);

  // Rest Timer State
  const [restSecondsRemaining, setRestSecondsRemaining] = useState<number | null>(null);
  const [totalRestSeconds, setTotalRestSeconds] = useState(90);

  // Add exercise modal
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState('');

  // Finish workout modal
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [workoutNotes, setWorkoutNotes] = useState('');
  const [savingWorkout, setSavingWorkout] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(initialDayIndex || 0);

  // Discard confirm dialog
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  // Start elapsed timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Rest countdown interval
  useEffect(() => {
    if (restSecondsRemaining === null || restSecondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setRestSecondsRemaining((prev) => {
        if (prev === null || prev <= 1) return null;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [restSecondsRemaining]);

  const loadDayExercises = (dayIdx: number, exercisesList: Exercise[]) => {
    if (!initialPlan || !initialPlan.days || !initialPlan.days[dayIdx]) return;
    const day = initialPlan.days[dayIdx];
    const groups: ActiveExerciseGroup[] = [];

    (day.exercises || []).forEach((pe) => {
      const ex = pe.exercise || exercisesList.find((e) => e.id === pe.exercise_id);
      if (ex) {
        const initialSets = [];
        const numSets = pe.target_sets || 3;
        for (let s = 1; s <= numSets; s++) {
          initialSets.push({
            id: `set-${Date.now()}-${s}-${Math.random().toString(36).slice(2, 6)}`,
            setNumber: s,
            weightKg: 20,
            reps: pe.target_reps || 10,
            rpe: null,
            isCompleted: false,
          });
        }
        groups.push({
          exerciseId: ex.id,
          exerciseName: ex.name,
          muscleGroup: ex.muscle_group,
          restSeconds: pe.rest_seconds || 90,
          sets: initialSets,
        });
      }
    });

    if (groups.length > 0) {
      setExerciseGroups(groups);
      setSelectedDayIndex(dayIdx);
    }
  };

  // Load available exercises & initialize plan if passed
  useEffect(() => {
    async function init() {
      const { data } = await supabase.from('exercises').select('*').order('name');
      const loaded = (data as Exercise[]) || [];
      setAllExercises(loaded);

      // If repeating a past session, populate exercise groups from past sets
      if (repeatSession && repeatSession.sets && repeatSession.sets.length > 0) {
        const groupsMap = new Map<string, ActiveExerciseGroup>();
        repeatSession.sets.forEach((st: any) => {
          const exId = st.exercise_id || st.exercise_name || 'ex-unknown';
          const exObj = loaded.find((e) => e.id === exId);
          if (!groupsMap.has(exId)) {
            groupsMap.set(exId, {
              exerciseId: exId,
              exerciseName: st.exercise_name || exObj?.name || 'Exercise',
              muscleGroup: exObj?.muscle_group || 'General',
              restSeconds: 90,
              sets: [],
            });
          }
          const grp = groupsMap.get(exId)!;
          grp.sets.push({
            id: generateUUID(),
            setNumber: grp.sets.length + 1,
            weightKg: Number(st.weight_kg) || 20,
            reps: Number(st.reps) || 10,
            rpe: st.rpe || null,
            isCompleted: false,
          });
        });
        setExerciseGroups(Array.from(groupsMap.values()));
        return;
      }

      // If an initial plan was supplied, populate from requested or first day
      if (initialPlan && initialPlan.days && initialPlan.days.length > 0) {
        const targetDayIdx = Math.min(Math.max(0, initialDayIndex || 0), initialPlan.days.length - 1);
        loadDayExercises(targetDayIdx, loaded);
        return;
      }

      // If freestyle requested, start empty and open exercise selector
      if (isFreestyle) {
        setExerciseGroups([]);
        setShowAddExerciseModal(true);
        return;
      }

      // Default with one exercise if empty
      if (loaded.length > 0) {
        setExerciseGroups([
          {
            exerciseId: loaded[0].id,
            exerciseName: loaded[0].name,
            muscleGroup: loaded[0].muscle_group,
            restSeconds: 90,
            sets: [
              { id: '1', setNumber: 1, weightKg: 20, reps: 10, rpe: null, isCompleted: false },
              { id: '2', setNumber: 2, weightKg: 20, reps: 10, rpe: null, isCompleted: false },
              { id: '3', setNumber: 3, weightKg: 20, reps: 10, rpe: null, isCompleted: false },
            ],
          },
        ]);
      }
    }
    init();
  }, [initialPlan, initialDayIndex, repeatSession, isFreestyle]);

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    const h = Math.floor(m / 60);
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const addExerciseToSession = (ex: Exercise) => {
    setExerciseGroups((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        exerciseName: ex.name,
        muscleGroup: ex.muscle_group,
        restSeconds: 90,
        sets: [
          { id: `set-${Date.now()}-1`, setNumber: 1, weightKg: 20, reps: 10, rpe: null, isCompleted: false },
          { id: `set-${Date.now()}-2`, setNumber: 2, weightKg: 20, reps: 10, rpe: null, isCompleted: false },
          { id: `set-${Date.now()}-3`, setNumber: 3, weightKg: 20, reps: 10, rpe: null, isCompleted: false },
        ],
      },
    ]);
    setShowAddExerciseModal(false);
  };

  const addSetToExercise = (exIdx: number) => {
    setExerciseGroups((prev) =>
      prev.map((grp, i) => {
        if (i !== exIdx) return grp;
        const lastSet = grp.sets[grp.sets.length - 1];
        const newSetNumber = grp.sets.length + 1;
        const newSet = {
          id: `set-${Date.now()}-${newSetNumber}-${Math.random().toString(36).slice(2, 6)}`,
          setNumber: newSetNumber,
          weightKg: lastSet ? lastSet.weightKg : 0,
          reps: lastSet ? lastSet.reps : 10,
          rpe: null,
          isCompleted: false,
        };
        return {
          ...grp,
          sets: [...grp.sets, newSet],
        };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setExerciseGroups((prev) =>
      prev.map((grp, i) => {
        if (i !== exIdx) return grp;
        const filtered = grp.sets
          .filter((_, j) => j !== setIdx)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return {
          ...grp,
          sets: filtered,
        };
      })
    );
  };

  const removeExercise = (exIdx: number) => {
    setExerciseGroups((prev) => prev.filter((_, i) => i !== exIdx));
  };

  const updateSet = (exIdx: number, setIdx: number, field: string, val: any) => {
    // If toggled completed to true, trigger rest timer!
    if (field === 'isCompleted' && val === true) {
      const restSec = exerciseGroups[exIdx]?.restSeconds || 90;
      setTotalRestSeconds(restSec);
      setRestSecondsRemaining(restSec);
      playChime('beep');
    }

    setExerciseGroups((prev) =>
      prev.map((grp, i) => {
        if (i !== exIdx) return grp;
        return {
          ...grp,
          sets: grp.sets.map((s, j) => (j === setIdx ? { ...s, [field]: val } : s)),
        };
      })
    );
  };

  // Summary Metrics
  const completedSetsCount = exerciseGroups.reduce(
    (acc, grp) => acc + grp.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalVolumeKg = exerciseGroups.reduce(
    (acc, grp) =>
      acc +
      grp.sets
        .filter((s) => s.isCompleted)
        .reduce((sAcc, s) => sAcc + s.weightKg * s.reps, 0),
    0
  );

  const markAllSetsCompleted = () => {
    setExerciseGroups((prev) =>
      prev.map((grp) => ({
        ...grp,
        sets: grp.sets.map((s) => ({ ...s, isCompleted: true })),
      }))
    );
  };

  const handleFinishWorkout = () => {
    // If no sets were explicitly checked, auto-mark all sets as completed so the user's progress is never blocked!
    if (completedSetsCount === 0) {
      setExerciseGroups((prev) =>
        prev.map((grp) => ({
          ...grp,
          sets: grp.sets.map((s) => ({ ...s, isCompleted: true })),
        }))
      );
    }
    setShowSummaryModal(true);
    // Trigger confetti celebration!
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#CCFF00', '#00E5FF', '#FFFFFF', '#1A1E26'],
      });
      playChime('pr');
    } catch (_) {}
  };

  const saveCompletedWorkout = async () => {
    if (!user) return;
    setSavingWorkout(true);

    try {
      const now = new Date().toISOString();
      const startedAt = new Date(Date.now() - elapsedSeconds * 1000).toISOString();
      const isDemo = localStorage.getItem('gym_demo_session') === 'true';

      const setsToRecord = exerciseGroups.flatMap((grp) =>
        grp.sets.map((set) => ({
          exercise_id: grp.exerciseId,
          exercise_name: grp.exerciseName,
          set_number: set.setNumber,
          weight_kg: set.weightKg,
          reps: set.reps,
          rpe: set.rpe || null,
          is_completed: true,
        }))
      );

      if (isDemo) {
        // Save to demo sessions in localStorage
        const storedSessions = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`) || '[]');
        const newSession = {
          id: `session-${Date.now()}`,
          user_id: user.id,
          started_at: startedAt,
          ended_at: now,
          notes: workoutNotes.trim() || null,
          sets: setsToRecord,
        };
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`,  JSON.stringify([newSession, ...storedSessions]));
        setShowSummaryModal(false);
        onNavigate('workouts');
        return;
      }

      // 1. Insert workout session with explicit UUID
      const sessionId = generateUUID();
      const dayId = initialPlan?.days?.[selectedDayIndex]?.id;
      const isDayUuid = dayId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dayId);

      const sessionPayload: any = {
        id: sessionId,
        user_id: user.id,
        started_at: startedAt,
        ended_at: now,
        notes: workoutNotes.trim() || null,
      };
      if (isDayUuid) {
        sessionPayload.plan_day_id = dayId;
      }

      const { data: sessionData, error: sErr } = await supabase
        .from('workout_sessions')
        .insert(sessionPayload)
        .select()
        .single();

      if (sErr) throw sErr;
      const finalSessionId = sessionData?.id || sessionId;

      // 2. Insert all completed sets with explicit UUIDs matching database columns
      const setsToInsert = exerciseGroups.flatMap((grp) => {
        const completed = grp.sets.filter((s) => s.isCompleted);
        const targetSets = completed.length > 0 ? completed : grp.sets;
        return targetSets.map((set) => ({
          id: generateUUID(),
          session_id: finalSessionId,
          exercise_id: grp.exerciseId,
          set_number: set.setNumber,
          weight_kg: Number(set.weightKg || 0),
          reps: Number(set.reps || 0),
        }));
      });

      if (setsToInsert.length > 0) {
        const { error: setsErr } = await supabase.from('workout_sets').insert(setsToInsert);
        if (setsErr) {
          console.warn('Sets insert warning:', setsErr);
          throw setsErr;
        }
      }

      setShowSummaryModal(false);
      onNavigate('workouts');
    } catch (err: any) {
      console.warn('Supabase workout save error, saving locally:', err);
      // Fallback save to localStorage so user never loses their workout
      try {
        const storedSessions = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`) || '[]');
        const fallbackSession = {
          id: `session-${Date.now()}`,
          user_id: user.id,
          started_at: new Date(Date.now() - elapsedSeconds * 1000).toISOString(),
          ended_at: new Date().toISOString(),
          notes: workoutNotes.trim() || null,
          sets: exerciseGroups.flatMap((grp) =>
            grp.sets.map((set) => ({
              exercise_id: grp.exerciseId,
              exercise_name: grp.exerciseName,
              set_number: set.setNumber,
              weight_kg: set.weightKg,
              reps: set.reps,
              is_completed: true,
            }))
          ),
        };
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`,  JSON.stringify([fallbackSession, ...storedSessions]));
        setShowSummaryModal(false);
        onNavigate('workouts');
        return;
      } catch (_) {}
      alert('Failed to save workout session: ' + (err?.message || 'Please check connection'));
    } finally {
      setSavingWorkout(false);
    }
  };

  const filteredExercisesForAdd = allExercises.filter(
    (ex) =>
      exerciseSearch === '' ||
      ex.name.toLowerCase().includes(exerciseSearch.toLowerCase()) ||
      ex.muscle_group.toLowerCase().includes(exerciseSearch.toLowerCase())
  );

  return (
    <div className="page-container" style={{ paddingBottom: '120px' }}>
      {/* Top Session Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          background: 'var(--surface-card)',
          padding: '14px 18px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
            }}
          />
          <div>
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.8px' }}>
              {t.workoutInProgress}
            </div>
            <div style={{ fontSize: '20px', fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>
              {formatElapsed(elapsedSeconds)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={markAllSetsCompleted}
            className="btn btn-secondary"
            title="Mark all sets done"
            style={{ padding: '8px 12px', fontSize: '12.5px' }}
          >
            <CheckCheck size={15} />
            <span className="hide-on-mobile">Mark All Done</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDiscardConfirm(true)}
            className="btn btn-outline"
            style={{ padding: '8px 12px', fontSize: '13px', color: 'var(--error)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFinishWorkout}
            disabled={exerciseGroups.length === 0}
            className="btn btn-primary"
            style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 800 }}
          >
            <Check size={16} strokeWidth={3} />
            <span>{t.saveAndFinish}</span>
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', color: 'var(--text-secondary)', fontSize: '13.5px' }}>
        <div>
          {t.setsCompleted}: <strong style={{ color: 'var(--text)' }}>{completedSetsCount}</strong>
        </div>
        <div>
          {t.totalVolume}: <strong style={{ color: 'var(--primary)' }}>{Math.round(totalVolumeKg)} kg</strong>
        </div>
      </div>

      {/* Routine Split Days Picker (if routine has multiple days) */}
      {initialPlan && initialPlan.days && initialPlan.days.length > 1 && (
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '18px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.6px' }}>
            {initialPlan.name} • Select Split Day:
          </div>
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
            {initialPlan.days.map((d, dIdx) => (
              <button
                key={d.id || dIdx}
                type="button"
                onClick={() => loadDayExercises(dIdx, allExercises)}
                className={`btn ${selectedDayIndex === dIdx ? 'btn-primary' : 'btn-outline'}`}
                style={{
                  fontSize: '12.5px',
                  padding: '6px 12px',
                  whiteSpace: 'nowrap',
                  fontWeight: 700,
                }}
              >
                Day {dIdx + 1}: {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Exercise Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {exerciseGroups.map((grp, exIdx) => (
          <div
            key={grp.exerciseId}
            className="card"
            style={{ padding: '20px', borderLeft: '4px solid var(--primary)' }}
          >
            {/* Exercise Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--secondary)', textTransform: 'uppercase' }}>
                  {grp.muscleGroup}
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 900 }}>{grp.exerciseName}</h3>
              </div>
              <button
                onClick={() => removeExercise(exIdx)}
                className="btn-icon"
                style={{ width: '32px', height: '32px', border: 'none', color: 'var(--text-muted)' }}
                title="Remove Exercise"
              >
                <Trash2 size={16} />
              </button>
            </div>

            {/* Sets Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '8px 4px', width: '40px' }}>SET</th>
                    <th style={{ padding: '8px 6px' }}>KG</th>
                    <th style={{ padding: '8px 6px' }}>REPS</th>
                    <th style={{ padding: '8px 6px', width: '60px' }}>RPE</th>
                    <th style={{ padding: '8px 6px', width: '80px' }}>EST. 1RM</th>
                    <th style={{ padding: '8px 4px', width: '48px', textAlign: 'center' }}>DONE</th>
                    <th style={{ padding: '8px 4px', width: '30px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {grp.sets.map((set, setIdx) => {
                    const epley1Rm =
                      set.weightKg > 0 && set.reps > 0
                        ? set.reps === 1
                          ? set.weightKg
                          : Math.round(set.weightKg * (1 + set.reps / 30) * 10) / 10
                        : 0;

                    return (
                      <tr
                        key={set.id}
                        style={{
                          borderBottom: '1px solid var(--border-subtle)',
                          backgroundColor: set.isCompleted ? 'rgba(46, 204, 113, 0.06)' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '10px 4px', fontWeight: 800, color: 'var(--text-secondary)' }}>
                          {set.setNumber}
                        </td>
                        <td style={{ padding: '6px' }}>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={set.weightKg === 0 ? '' : set.weightKg}
                            onChange={(e) => updateSet(exIdx, setIdx, 'weightKg', Number(e.target.value) || 0)}
                            placeholder="0"
                            className="form-input"
                            style={{ width: '70px', padding: '6px 8px', fontSize: '13.5px', fontWeight: 700 }}
                          />
                        </td>
                        <td style={{ padding: '6px' }}>
                          <input
                            type="number"
                            min="1"
                            value={set.reps === 0 ? '' : set.reps}
                            onChange={(e) => updateSet(exIdx, setIdx, 'reps', Number(e.target.value) || 0)}
                            placeholder="10"
                            className="form-input"
                            style={{ width: '64px', padding: '6px 8px', fontSize: '13.5px', fontWeight: 700 }}
                          />
                        </td>
                        <td style={{ padding: '6px' }}>
                          <select
                            value={set.rpe || ''}
                            onChange={(e) => updateSet(exIdx, setIdx, 'rpe', e.target.value ? Number(e.target.value) : null)}
                            className="form-select"
                            style={{ width: '65px', padding: '6px 4px', fontSize: '12.5px' }}
                          >
                            <option value="">-</option>
                            <option value="6">6</option>
                            <option value="7">7</option>
                            <option value="8">8</option>
                            <option value="9">9</option>
                            <option value="10">10</option>
                          </select>
                        </td>
                        <td style={{ padding: '6px', fontWeight: 700, color: 'var(--secondary)' }}>
                          {epley1Rm > 0 ? `${epley1Rm} kg` : '-'}
                        </td>
                        <td style={{ padding: '6px', textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => updateSet(exIdx, setIdx, 'isCompleted', !set.isCompleted)}
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '8px',
                              border: set.isCompleted ? 'none' : '2px solid var(--outline)',
                              backgroundColor: set.isCompleted ? 'var(--success)' : 'transparent',
                              color: 'white',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            {set.isCompleted && <Check size={18} strokeWidth={3} />}
                          </button>
                        </td>
                        <td style={{ padding: '6px' }}>
                          {grp.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSet(exIdx, setIdx)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add Set Button */}
            <button
              onClick={() => addSetToExercise(exIdx)}
              className="btn btn-outline"
              style={{ marginTop: '14px', width: '100%', padding: '8px' }}
            >
              <Plus size={16} />
              <span>Add Set</span>
            </button>
          </div>
        ))}
      </div>

      {/* Add Exercise CTA Button */}
      <button
        onClick={() => setShowAddExerciseModal(true)}
        className="btn btn-outline"
        style={{ width: '100%', marginTop: '20px', padding: '14px' }}
      >
        <Plus size={18} />
        <span>Add Exercise to Session</span>
      </button>

      {/* Prominent Bottom Finish Action Bar */}
      <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={markAllSetsCompleted}
          className="btn btn-secondary"
          style={{ flex: '1 1 140px', padding: '14px', justifyContent: 'center' }}
        >
          <CheckCheck size={18} />
          <span>Mark All Done</span>
        </button>
        <button
          type="button"
          onClick={handleFinishWorkout}
          disabled={exerciseGroups.length === 0}
          className="btn btn-primary"
          style={{ flex: '2 1 200px', padding: '14px', justifyContent: 'center', fontWeight: 900, fontSize: '15px' }}
        >
          <Check size={18} strokeWidth={3} />
          <span>{t.saveAndFinish}</span>
        </button>
      </div>

      {/* Rest Timer Floating Overlay */}
      {restSecondsRemaining !== null && (
        <RestTimerOverlay
          secondsRemaining={restSecondsRemaining}
          totalSeconds={totalRestSeconds}
          onAdjust={(delta) => setRestSecondsRemaining((prev) => Math.max(5, (prev || 0) + delta))}
          onSkip={() => setRestSecondsRemaining(null)}
        />
      )}

      {/* Add Exercise Modal */}
      {showAddExerciseModal && (
        <div className="modal-overlay" onClick={() => setShowAddExerciseModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 900 }}>Select Exercise</h3>
              <button onClick={() => setShowAddExerciseModal(false)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <input
              type="text"
              value={exerciseSearch}
              onChange={(e) => setExerciseSearch(e.target.value)}
              placeholder="Search exercise by name or muscle..."
              className="form-input"
              style={{ marginBottom: '14px' }}
            />

            <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {filteredExercisesForAdd.map((ex) => (
                <div
                  key={ex.id}
                  onClick={() => addExerciseToSession(ex)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--surface-card)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--surface-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--surface-card)')}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '14.5px' }}>{ex.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{ex.muscle_group}</div>
                  </div>
                  <Plus size={18} color="var(--primary)" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Workout Summary Dialog */}
      {showSummaryModal && (
        <div className="modal-overlay" onClick={() => !savingWorkout && setShowSummaryModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 230, 0, 0.15)',
                  color: 'var(--primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px',
                }}
              >
                <Trophy size={32} />
              </div>
              <h2 style={{ fontSize: '24px', fontWeight: 900 }}>{t.workoutComplete}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                Sensational effort! Your session details have been recorded.
              </p>
            </div>

            {/* Metrics Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))',
                gap: '10px',
                backgroundColor: 'var(--surface-card)',
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                marginBottom: '20px',
                textAlign: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>DURATION</div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text)' }}>
                  {formatElapsed(elapsedSeconds)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>SETS</div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text)' }}>
                  {completedSetsCount}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>VOLUME</div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--primary)' }}>
                  {Math.round(totalVolumeKg)} kg
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Workout Notes (optional)</label>
              <textarea
                rows={3}
                value={workoutNotes}
                onChange={(e) => setWorkoutNotes(e.target.value)}
                placeholder="How did this session feel? Energy levels, target muscle fatigue..."
                className="form-textarea"
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setShowSummaryModal(false)}
                disabled={savingWorkout}
                className="btn btn-outline"
                style={{ flex: 1 }}
              >
                Resume
              </button>
              <button
                type="button"
                onClick={saveCompletedWorkout}
                disabled={savingWorkout}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                {savingWorkout ? t.loading : 'Save & Log Session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discard Confirmation Modal */}
      {showDiscardConfirm && (
        <div className="modal-overlay" onClick={() => setShowDiscardConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px' }}>Discard Workout?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
              All sets logged in this active session will be discarded.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => setShowDiscardConfirm(false)} className="btn btn-outline">
                Continue Workout
              </button>
              <button
                onClick={() => {
                  setShowDiscardConfirm(false);
                  onNavigate('workouts');
                }}
                className="btn btn-danger"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
