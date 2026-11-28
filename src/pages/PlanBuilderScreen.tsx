import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowLeft, Save, Dumbbell, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Exercise, WorkoutPlan } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { generateUUID } from '../lib/uuid';

interface PlanBuilderScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
  existingPlan?: WorkoutPlan;
}

interface DraftExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetReps: number;
  restSeconds: number;
}

interface DraftDay {
  id: string;
  label: string;
  exercises: DraftExercise[];
}

export const PlanBuilderScreen: React.FC<PlanBuilderScreenProps> = ({ onNavigate, existingPlan }) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [planName, setPlanName] = useState(existingPlan?.name || '');
  const [planGoal, setPlanGoal] = useState(existingPlan?.goal || 'build_muscle');
  const [days, setDays] = useState<DraftDay[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [saving, setSaving] = useState(false);

  // Exercise picker modal
  const [pickingForDayIdx, setPickingForDayIdx] = useState<number | null>(null);
  const [exerciseSearch, setExerciseSearch] = useState('');

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('exercises').select('*').order('name');
      const loaded = (data as Exercise[]) || [];
      setAllExercises(loaded);

      if (existingPlan && existingPlan.days && existingPlan.days.length > 0) {
        setDays(
          existingPlan.days.map((d, dIdx) => ({
            id: d.id || `day-${dIdx + 1}`,
            label: d.label,
            exercises: (d.exercises || []).map((pe, peIdx) => ({
              id: pe.id || `pe-${d.id || dIdx}-${peIdx}-${Math.random().toString(36).slice(2, 7)}`,
              exerciseId: pe.exercise_id,
              exerciseName: pe.exercise?.name || 'Exercise',
              targetSets: pe.target_sets || 3,
              targetReps: pe.target_reps || 10,
              restSeconds: pe.rest_seconds || 90,
            })),
          }))
        );
      } else {
        // Initial day
        setDays([
          {
            id: 'day-1',
            label: 'Day 1 - Push',
            exercises: [],
          },
        ]);
      }
    }
    load();
  }, [existingPlan]);

  const addDay = () => {
    const nextIdx = days.length + 1;
    const defaultLabel =
      nextIdx === 2 ? 'Day 2 - Pull' : nextIdx === 3 ? 'Day 3 - Legs' : `Day ${nextIdx} - Split`;
    setDays((prev) => [
      ...prev,
      {
        id: `day-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: defaultLabel,
        exercises: [],
      },
    ]);
  };

  const removeDay = (idx: number) => {
    setDays((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateDayLabel = (idx: number, label: string) => {
    setDays((prev) =>
      prev.map((day, i) => (i === idx ? { ...day, label } : day))
    );
  };

  const addExerciseToDay = (dayIdx: number, ex: Exercise) => {
    const newExerciseItem = {
      id: `pe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      exerciseId: ex.id,
      exerciseName: ex.name,
      targetSets: 3,
      targetReps: 10,
      restSeconds: 90,
    };

    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIdx) return day;
        return {
          ...day,
          exercises: [...day.exercises, newExerciseItem],
        };
      })
    );
    setPickingForDayIdx(null);
  };

  const removeExerciseFromDay = (dayIdx: number, exIdx: number) => {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIdx) return day;
        return {
          ...day,
          exercises: day.exercises.filter((_, j) => j !== exIdx),
        };
      })
    );
  };

  const updateExerciseParam = (
    dayIdx: number,
    exIdx: number,
    field: 'targetSets' | 'targetReps' | 'restSeconds',
    val: number
  ) => {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIdx) return day;
        return {
          ...day,
          exercises: day.exercises.map((item, j) =>
            j === exIdx ? { ...item, [field]: val } : item
          ),
        };
      })
    );
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !planName.trim()) return;
    setSaving(true);

    try {
      const isDemo = localStorage.getItem('gym_demo_session') === 'true';
      if (isDemo) {
        const storedPlans = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`) || '[]');
        const planId = existingPlan?.id || `plan-${Date.now()}`;
        const newPlan = {
          id: planId,
          user_id: user.id,
          name: planName.trim(),
          goal: planGoal,
          is_active: true,
          created_at: new Date().toISOString(),
          days: days.map((d, dIdx) => ({
            id: d.id || `day-${dIdx + 1}`,
            label: d.label,
            position: dIdx,
            exercises: d.exercises.map((pe, peIdx) => ({
              id: pe.id,
              exercise_id: pe.exerciseId,
              target_sets: pe.targetSets,
              target_reps: pe.targetReps,
              rest_seconds: pe.restSeconds,
              position: peIdx,
              exercise: {
                id: pe.exerciseId,
                name: pe.exerciseName,
                muscle_group: 'general',
              },
            })),
          })),
        };

        const updated = existingPlan
          ? storedPlans.map((p: any) => (p.id === existingPlan.id ? newPlan : { ...p, is_active: false }))
          : [newPlan, ...storedPlans.map((p: any) => ({ ...p, is_active: false }))];
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`,  JSON.stringify(updated));
        onNavigate('workouts');
        return;
      }

      const planId = existingPlan?.id;
      let finalPlanId = planId;

      if (planId) {
        // Update existing
        await supabase
          .from('workout_plans')
          .update({
            name: planName.trim(),
            goal: planGoal,
          })
          .eq('id', planId);

        // Delete previous days to re-insert
        await supabase.from('plan_days').delete().eq('plan_id', planId);
      } else {
        // Create new
        const newPlanId = generateUUID();
        const { data: newP, error: pErr } = await supabase
          .from('workout_plans')
          .insert({
            id: newPlanId,
            user_id: user.id,
            name: planName.trim(),
            goal: planGoal,
            is_active: true,
          })
          .select()
          .single();

        if (pErr) throw pErr;
        finalPlanId = newP?.id || newPlanId;
      }

      // Batch insert days & exercises in two requests (eliminating N+1 loop)
      const dayInserts = days.map((d, i) => {
        const newDayId = generateUUID();
        return {
          id: newDayId,
          plan_id: finalPlanId,
          label: d.label,
          position: i,
          exercises: d.exercises,
        };
      });

      const dayRows = dayInserts.map(({ id, plan_id, label, position }) => ({
        id,
        plan_id,
        label,
        position,
      }));

      const { error: dErr } = await supabase.from('plan_days').insert(dayRows);
      if (dErr) console.warn('Plan days batch insert warning:', dErr);

      const allExerciseRows = dayInserts.flatMap((d) =>
        d.exercises.map((pe, pIdx) => ({
          id: generateUUID(),
          plan_day_id: d.id,
          exercise_id: pe.exerciseId,
          target_sets: pe.targetSets,
          target_reps: pe.targetReps,
          rest_seconds: pe.restSeconds,
          position: pIdx,
        }))
      );

      if (allExerciseRows.length > 0) {
        const { error: peErr } = await supabase.from('plan_exercises').insert(allExerciseRows);
        if (peErr) console.warn('Plan exercises batch insert warning:', peErr);
      }

      onNavigate('workouts');
    } catch (err: any) {
      console.warn('Supabase plan save error, saving locally:', err);
      // Fallback save to localStorage
      try {
        const storedPlans = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`) || '[]');
        const fallbackPlan = {
          id: existingPlan?.id || `plan-${Date.now()}`,
          user_id: user.id,
          name: planName.trim(),
          goal: planGoal,
          is_active: true,
          created_at: new Date().toISOString(),
          days: days.map((d, dIdx) => ({
            id: d.id || `day-${dIdx + 1}`,
            label: d.label,
            position: dIdx,
            exercises: d.exercises.map((pe, peIdx) => ({
              id: pe.id,
              exercise_id: pe.exerciseId,
              target_sets: pe.targetSets,
              target_reps: pe.targetReps,
              rest_seconds: pe.restSeconds,
              position: peIdx,
              exercise: {
                id: pe.exerciseId,
                name: pe.exerciseName,
                muscle_group: 'general',
              },
            })),
          })),
        };
        const updated = [fallbackPlan, ...storedPlans.filter((p: any) => p.id !== fallbackPlan.id)];
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`,  JSON.stringify(updated));
        onNavigate('workouts');
        return;
      } catch (_) {}
      alert('Failed to save workout routine: ' + (err?.message || 'Please check connection'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <button
          onClick={() => onNavigate('workouts')}
          className="btn-icon"
          style={{ border: 'none' }}
        >
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>
          {existingPlan ? 'Edit Workout Plan' : t.createRoutine}
        </h1>
        <button
          type="button"
          onClick={handleSavePlan}
          disabled={saving || !planName.trim()}
          className="btn btn-primary"
        >
          <Save size={16} />
          <span>{saving ? t.loading : t.save}</span>
        </button>
      </div>

      <form onSubmit={handleSavePlan}>
        {/* Meta details */}
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="form-group">
            <label className="form-label">{t.planName}</label>
            <input
              type="text"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="e.g. 4-Day Upper/Lower Hypertrophy"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{t.fitnessGoal}</label>
            <select
              value={planGoal}
              onChange={(e) => setPlanGoal(e.target.value)}
              className="form-select"
            >
              <option value="build_muscle">{t.buildMuscle}</option>
              <option value="gain_strength">Gain Strength</option>
              <option value="lose_fat">{t.loseFat}</option>
              <option value="maintain">{t.maintainWeight}</option>
            </select>
          </div>
        </div>

        {/* Days & Exercises List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
          {days.map((day, dIdx) => (
            <div key={day.id} className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', gap: '8px' }}>
                <input
                  type="text"
                  value={day.label}
                  onChange={(e) => updateDayLabel(dIdx, e.target.value)}
                  className="form-input"
                  style={{ width: '100%', maxWidth: '240px', fontWeight: 800, fontSize: '16px' }}
                />
                {days.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeDay(dIdx)}
                    className="btn-icon"
                    style={{ border: 'none', color: 'var(--error)' }}
                    title="Remove Day"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              {/* Exercises within day */}
              {day.exercises.length === 0 ? (
                <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13.5px' }}>
                  No exercises added to this split day yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                  {day.exercises.map((ex, exIdx) => (
                    <div
                      key={`day-${day.id}-ex-${ex.id}-${exIdx}`}
                      style={{
                        padding: '12px 14px',
                        backgroundColor: 'var(--surface-card)',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: '1 1 140px', minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '14.5px' }}>{ex.exerciseName}</div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                          <span>Sets:</span>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            value={ex.targetSets}
                            onChange={(e) =>
                              updateExerciseParam(dIdx, exIdx, 'targetSets', Number(e.target.value) || 1)
                            }
                            className="form-input"
                            style={{ width: '50px', padding: '4px 6px', textAlign: 'center' }}
                          />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                          <span>Reps:</span>
                          <input
                            type="number"
                            min="1"
                            max="50"
                            value={ex.targetReps}
                            onChange={(e) =>
                              updateExerciseParam(dIdx, exIdx, 'targetReps', Number(e.target.value) || 1)
                            }
                            className="form-input"
                            style={{ width: '50px', padding: '4px 6px', textAlign: 'center' }}
                          />
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                          <span>Rest:</span>
                          <input
                            type="number"
                            step="15"
                            min="15"
                            value={ex.restSeconds}
                            onChange={(e) =>
                              updateExerciseParam(dIdx, exIdx, 'restSeconds', Number(e.target.value) || 30)
                            }
                            className="form-input"
                            style={{ width: '56px', padding: '4px 6px', textAlign: 'center' }}
                          />
                          <span>s</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeExerciseFromDay(dIdx, exIdx)}
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setPickingForDayIdx(dIdx)}
                className="btn btn-outline"
                style={{ width: '100%', padding: '10px' }}
              >
                <Plus size={16} />
                <span>Add Exercise to {day.label}</span>
              </button>
            </div>
          ))}
        </div>

        {/* Add Day Button */}
        <button
          type="button"
          onClick={addDay}
          className="btn btn-secondary"
          style={{ width: '100%', marginBottom: '24px', padding: '12px' }}
        >
          <Plus size={18} />
          <span>Add Another Split Day</span>
        </button>
      </form>

      {/* Exercise Picker Dialog */}
      {pickingForDayIdx !== null && (
        <div className="modal-overlay" onClick={() => setPickingForDayIdx(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 900 }}>Select Exercise</h3>
              <button onClick={() => setPickingForDayIdx(null)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <input
              type="text"
              value={exerciseSearch}
              onChange={(e) => setExerciseSearch(e.target.value)}
              placeholder="Search exercise..."
              className="form-input"
              style={{ marginBottom: '14px' }}
            />

            <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {allExercises
                .filter((ex) => ex.name.toLowerCase().includes(exerciseSearch.toLowerCase()))
                .map((ex) => (
                  <div
                    key={ex.id}
                    onClick={() => addExerciseToDay(pickingForDayIdx, ex)}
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
                      <div style={{ fontWeight: 800, fontSize: '14px' }}>{ex.name}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{ex.muscle_group}</div>
                    </div>
                    <Plus size={18} color="var(--primary)" />
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
