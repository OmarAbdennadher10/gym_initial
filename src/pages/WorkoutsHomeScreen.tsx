import React, { useEffect, useState, useMemo } from 'react';
import {
  Play,
  Plus,
  Trophy,
  History,
  TrendingUp,
  Dumbbell,
  Clock,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Flame,
  CheckCircle,
  Copy,
  Trash2,
  Check,
  Search,
  Zap,
  Filter,
  BarChart3,
  Calendar,
  Layers,
  ArrowRightLeft,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { WorkoutPlan, WorkoutSession, PersonalRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { generateUUID } from '../lib/uuid';

interface WorkoutsHomeScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const WorkoutsHomeScreen: React.FC<WorkoutsHomeScreenProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [activeTab, setActiveTab] = useState<'routines' | 'history' | 'records'>('routines');
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected Active Plan ID for fast switching between active routines
  const [selectedActivePlanId, setSelectedActivePlanId] = useState<string | null>(() => {
    return localStorage.getItem('gym_selected_active_plan') || null;
  });

  // Search & Filtering States
  const [routineSearch, setRoutineSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilterTime, setHistoryFilterTime] = useState<'all' | '30days' | 'month'>('all');
  const [expandedSessionIds, setExpandedSessionIds] = useState<Set<string>>(new Set());

  // PR Filters
  const [prSearch, setPrSearch] = useState('');
  const [prMuscleFilter, setPrMuscleFilter] = useState<string>('All');
  const [prSort, setPrSort] = useState<'1rm' | 'weight' | 'recent'>('1rm');
  const [activePrCalculatorId, setActivePrCalculatorId] = useState<string | null>(null);

  // Deletion confirmation modals
  const [planToDelete, setPlanToDelete] = useState<WorkoutPlan | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<WorkoutSession | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3000);
  };

  useEffect(() => {
    async function loadWorkouts() {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        // Run plans fetch and workout history fetch in parallel via Promise.all
        const plansPromise = supabase
          .from('workout_plans')
          .select(`
            id, user_id, name, goal, is_active, created_at,
            plan_days (
              id, plan_id, label, position,
              plan_exercises (
                id, plan_day_id, exercise_id, target_sets, target_reps, rest_seconds, position,
                exercises (
                  id, name, muscle_group, machine_id,
                  machines (id, name, category)
                )
              )
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        const historyPromise = supabase
          .from('workout_sessions')
          .select(`
            id, user_id, plan_day_id, started_at, ended_at, notes,
            workout_sets (
              id, session_id, exercise_id, set_number, weight_kg, reps,
              exercises (id, name, muscle_group)
            )
          `)
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(30);

        const [plansRes, histRes] = await Promise.all([plansPromise, historyPromise]);
        const plansData = plansRes.data;
        const histData = histRes.data;

        let formattedPlans: WorkoutPlan[] = [];
        if (plansData) {
          formattedPlans = plansData.map((p: any) => ({
            ...p,
            days: (p.plan_days || [])
              .sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))
              .map((d: any) => ({
                ...d,
                exercises: (d.plan_exercises || [])
                  .sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0))
                  .map((pe: any) => ({
                    ...pe,
                    exercise: pe.exercises,
                  })),
              })),
          }));
        }

        // Merge local demo plans
        try {
          const localPlans: WorkoutPlan[] = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`) || '[]');
          localPlans.forEach((lp) => {
            if (lp.user_id === user.id && !formattedPlans.some((p) => p.id === lp.id)) {
              formattedPlans.unshift(lp);
            }
          });
        } catch (_) {}

        // Fallback default starter split if no plans exist yet
        if (formattedPlans.length === 0) {
          formattedPlans = [
            {
              id: 'starter-plan-hypertrophy',
              user_id: user.id,
              name: "Gym Starter 3-Day Split",
              goal: 'build_muscle',
              is_active: true,
              days: [
                {
                  id: 'starter-d1',
                  plan_id: 'starter-plan-hypertrophy',
                  label: 'Push (Chest & Triceps)',
                  position: 0,
                  exercises: [
                    {
                      id: 'pe-start-1',
                      plan_day_id: 'starter-d1',
                      exercise_id: 'ex-bench-press',
                      exercise: { id: 'ex-bench-press', name: 'Barbell Bench Press', muscle_group: 'Chest' } as any,
                      target_sets: 3,
                      target_reps: 10,
                      rest_seconds: 90,
                      position: 0,
                    },
                    {
                      id: 'pe-start-2',
                      plan_day_id: 'starter-d1',
                      exercise_id: 'ex-incline-db',
                      exercise: { id: 'ex-incline-db', name: 'Incline Dumbbell Press', muscle_group: 'Chest' } as any,
                      target_sets: 3,
                      target_reps: 10,
                      rest_seconds: 75,
                      position: 1,
                    },
                    {
                      id: 'pe-start-3',
                      plan_day_id: 'starter-d1',
                      exercise_id: 'ex-tri-pushdown',
                      exercise: { id: 'ex-tri-pushdown', name: 'Triceps Cable Pushdown', muscle_group: 'Triceps' } as any,
                      target_sets: 3,
                      target_reps: 12,
                      rest_seconds: 60,
                      position: 2,
                    },
                  ],
                },
                {
                  id: 'starter-d2',
                  plan_id: 'starter-plan-hypertrophy',
                  label: 'Pull (Back & Biceps)',
                  position: 1,
                  exercises: [
                    {
                      id: 'pe-start-4',
                      plan_day_id: 'starter-d2',
                      exercise_id: 'ex-lat-pulldown',
                      exercise: { id: 'ex-lat-pulldown', name: 'Lat Pulldown', muscle_group: 'Back' } as any,
                      target_sets: 3,
                      target_reps: 10,
                      rest_seconds: 90,
                      position: 0,
                    },
                    {
                      id: 'pe-start-5',
                      plan_day_id: 'starter-d2',
                      exercise_id: 'ex-cable-row',
                      exercise: { id: 'ex-cable-row', name: 'Seated Cable Row', muscle_group: 'Back' } as any,
                      target_sets: 3,
                      target_reps: 10,
                      rest_seconds: 75,
                      position: 1,
                    },
                    {
                      id: 'pe-start-6',
                      plan_day_id: 'starter-d2',
                      exercise_id: 'ex-bicep-curl',
                      exercise: { id: 'ex-bicep-curl', name: 'Barbell Biceps Curl', muscle_group: 'Biceps' } as any,
                      target_sets: 3,
                      target_reps: 12,
                      rest_seconds: 60,
                      position: 2,
                    },
                  ],
                },
                {
                  id: 'starter-d3',
                  plan_id: 'starter-plan-hypertrophy',
                  label: 'Legs & Core',
                  position: 2,
                  exercises: [
                    {
                      id: 'pe-start-7',
                      plan_day_id: 'starter-d3',
                      exercise_id: 'ex-squat',
                      exercise: { id: 'ex-squat', name: 'Barbell Back Squat', muscle_group: 'Legs' } as any,
                      target_sets: 3,
                      target_reps: 8,
                      rest_seconds: 120,
                      position: 0,
                    },
                    {
                      id: 'pe-start-8',
                      plan_day_id: 'starter-d3',
                      exercise_id: 'ex-leg-press',
                      exercise: { id: 'ex-leg-press', name: 'Leg Press', muscle_group: 'Legs' } as any,
                      target_sets: 3,
                      target_reps: 12,
                      rest_seconds: 90,
                      position: 1,
                    },
                  ],
                },
              ],
            },
          ];
        }
        setPlans(formattedPlans);

        // 2. Format fetched workout history
        let formattedHistory: WorkoutSession[] = [];
        if (histData) {
          formattedHistory = histData.map((s: any) => ({
            ...s,
            sets: (s.workout_sets || []).map((st: any) => ({
              ...st,
              exercise_name: st.exercises?.name || 'Exercise',
              muscle_group: st.exercises?.muscle_group || 'General',
            })),
          }));
        }

        // Merge local demo sessions
        try {
          const localSessions: any[] = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`) || '[]');
          localSessions.forEach((ls) => {
            if (ls.user_id === user.id && !formattedHistory.some((h) => h.id === ls.id)) {
              formattedHistory.push(ls);
            }
          });
        } catch (_) {}

        formattedHistory.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
        setHistory(formattedHistory);

        // 3. Extract Personal Records
        const allSets = formattedHistory.flatMap((s) => s.sets || []);
        const prMap: Record<string, PersonalRecord> = {};

        allSets.forEach((set: any) => {
          if (set.is_completed === false || Number(set.weight_kg) <= 0 || Number(set.reps) <= 0) return;
          const w = Number(set.weight_kg);
          const r = Number(set.reps);
          const epley1Rm = r === 1 ? w : w * (1 + r / 30);
          const exId = set.exercise_id || set.exercise_name;

          if (!prMap[exId] || epley1Rm > prMap[exId].maxEstimated1Rm) {
            prMap[exId] = {
              exerciseId: exId,
              exerciseName: set.exercise_name || 'Exercise',
              muscleGroup: set.muscle_group || 'General',
              maxWeightKg: w,
              repsAtMaxWeight: r,
              maxEstimated1Rm: Math.round(epley1Rm * 10) / 10,
              dateAchieved: set.created_at || new Date().toISOString(),
            };
          }
        });

        setRecords(Object.values(prMap).sort((a, b) => b.maxEstimated1Rm - a.maxEstimated1Rm));
      } catch (err) {
        console.warn('Error loading workouts:', err);
      } finally {
        setLoading(false);
      }
    }
    loadWorkouts();
  }, [user]);

  // Derived Performance Metrics for the Athletic Dashboard Header
  const performanceStats = useMemo(() => {
    const totalWorkouts = history.length;
    const allCompletedSets = history.flatMap((s) => s.sets || []).filter((st) => st.is_completed !== false);
    const totalVolumeKg = allCompletedSets.reduce(
      (acc, st) => acc + (Number(st.weight_kg) || 0) * (Number(st.reps) || 0),
      0
    );

    // Workouts completed this week (past 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const workoutsThisWeek = history.filter((s) => new Date(s.started_at) >= sevenDaysAgo).length;

    return {
      totalWorkouts,
      totalVolumeKg: Math.round(totalVolumeKg),
      workoutsThisWeek,
      totalPrs: records.length,
    };
  }, [history, records]);

  // All routines that are currently active
  const activePlans = useMemo(() => {
    const act = plans.filter((p) => p.is_active);
    return act.length > 0 ? act : (plans.length > 0 ? [plans[0]] : []);
  }, [plans]);

  // The currently focused active routine shown in spotlight
  const currentActivePlan = useMemo(() => {
    if (selectedActivePlanId) {
      const found = plans.find((p) => p.id === selectedActivePlanId);
      if (found) return found;
    }
    return activePlans[0] || plans[0] || null;
  }, [plans, activePlans, selectedActivePlanId]);

  // Switch between active routines / spotlight routine
  const handleSelectActivePlan = (planId: string) => {
    setSelectedActivePlanId(planId);
    try {
      localStorage.setItem(`gym_selected_active_plan_${user?.id}`,  planId);
    } catch (_) {}
    const target = plans.find((p) => p.id === planId);
    if (target) {
      showToast(`Selected "${target.name}"`);
    }
  };

  // Toggle Plan Active status (allows multiple active routines)
  const handleTogglePlanActive = async (targetPlanId: string) => {
    if (!user) return;
    const target = plans.find((p) => p.id === targetPlanId);
    if (!target) return;

    const newActiveState = !target.is_active;

    // Prevent deactivating if it's the only active routine
    if (!newActiveState && activePlans.length <= 1 && target.is_active) {
      showToast('Keep at least one active routine');
      return;
    }

    try {
      // 1. Supabase update
      await supabase
        .from('workout_plans')
        .update({ is_active: newActiveState })
        .eq('user_id', user.id)
        .eq('id', targetPlanId);

      // 2. Local state update
      setPlans((prev) =>
        prev.map((p) => (p.id === targetPlanId ? { ...p, is_active: newActiveState } : p))
      );

      // If activating, focus it immediately
      if (newActiveState) {
        setSelectedActivePlanId(targetPlanId);
        try {
          localStorage.setItem(`gym_selected_active_plan_${user?.id}`,  targetPlanId);
        } catch (_) {}
      }

      // 3. LocalStorage sync
      try {
        const localPlans: WorkoutPlan[] = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`) || '[]');
        const updated = localPlans.map((p) =>
          p.id === targetPlanId ? { ...p, is_active: newActiveState } : p
        );
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`,  JSON.stringify(updated));
      } catch (_) {}

      showToast(newActiveState ? `"${target.name}" is now Active!` : `Deactivated "${target.name}"`);
    } catch (err) {
      console.warn('Error toggling plan active:', err);
      showToast('Could not update routine status');
    }
  };

  // Duplicate Plan Handler
  const handleDuplicatePlan = async (sourcePlan: WorkoutPlan) => {
    if (!user) return;
    try {
      const newPlanId = generateUUID();
      const newPlanName = `${sourcePlan.name} (Copy)`;

      const newPlanObj: WorkoutPlan = {
        id: newPlanId,
        user_id: user.id,
        name: newPlanName,
        goal: sourcePlan.goal,
        is_active: false,
        created_at: new Date().toISOString(),
        days: (sourcePlan.days || []).map((d, dIdx) => {
          const newDayId = generateUUID();
          return {
            id: newDayId,
            plan_id: newPlanId,
            label: d.label,
            position: dIdx,
            exercises: (d.exercises || []).map((pe, peIdx) => ({
              id: generateUUID(),
              plan_day_id: newDayId,
              exercise_id: pe.exercise_id,
              target_sets: pe.target_sets,
              target_reps: pe.target_reps,
              rest_seconds: pe.rest_seconds,
              position: peIdx,
              exercise: pe.exercise,
            })),
          };
        }),
      };

      // Try saving to Supabase with batched inserts (no N+1 loops)
      try {
        await supabase.from('workout_plans').insert({
          id: newPlanId,
          user_id: user.id,
          name: newPlanName,
          goal: sourcePlan.goal,
          is_active: false,
        });

        if (newPlanObj.days.length > 0) {
          const dayRows = newPlanObj.days.map((day) => ({
            id: day.id,
            plan_id: newPlanId,
            label: day.label,
            position: day.position,
          }));
          await supabase.from('plan_days').insert(dayRows);

          const allExerciseRows = newPlanObj.days.flatMap((day) =>
            day.exercises.map((pe) => ({
              id: pe.id,
              plan_day_id: day.id,
              exercise_id: pe.exercise_id,
              target_sets: pe.target_sets,
              target_reps: pe.target_reps,
              rest_seconds: pe.rest_seconds,
              position: pe.position,
            }))
          );

          if (allExerciseRows.length > 0) {
            await supabase.from('plan_exercises').insert(allExerciseRows);
          }
        }
      } catch (dbErr) {
        console.warn('Supabase duplicate warning, saving locally:', dbErr);
      }

      // Update local storage and state
      try {
        const localPlans: WorkoutPlan[] = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`) || '[]');
        localPlans.unshift(newPlanObj);
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`,  JSON.stringify(localPlans));
      } catch (_) {}

      setPlans((prev) => [newPlanObj, ...prev]);
      showToast(`Duplicated "${sourcePlan.name}"`);
    } catch (err) {
      console.error('Failed to duplicate plan:', err);
      showToast('Error duplicating routine');
    }
  };

  // Delete Plan Handler
  const confirmDeletePlan = async () => {
    if (!planToDelete || !user) return;
    try {
      // Supabase delete
      await supabase.from('workout_plans').delete().eq('id', planToDelete.id);

      // Local storage sync
      try {
        const localPlans: WorkoutPlan[] = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`) || '[]');
        const filtered = localPlans.filter((p) => p.id !== planToDelete.id);
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_plans' : `gym_user_plans_${user?.id}`,  JSON.stringify(filtered));
      } catch (_) {}

      setPlans((prev) => prev.filter((p) => p.id !== planToDelete.id));
      if (selectedActivePlanId === planToDelete.id) {
        setSelectedActivePlanId(null);
        localStorage.removeItem(`gym_selected_active_plan_${user?.id}`);
      }
      showToast('Routine deleted');
      setPlanToDelete(null);
    } catch (err) {
      console.warn('Error deleting plan:', err);
      showToast('Could not delete routine');
    }
  };

  // Delete History Session Handler
  const confirmDeleteSession = async () => {
    if (!sessionToDelete || !user) return;
    try {
      await supabase.from('workout_sessions').delete().eq('id', sessionToDelete.id);

      try {
        const localSessions: any[] = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`) || '[]');
        const filtered = localSessions.filter((s) => s.id !== sessionToDelete.id);
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_sessions' : `gym_user_sessions_${user?.id}`,  JSON.stringify(filtered));
      } catch (_) {}

      setHistory((prev) => prev.filter((s) => s.id !== sessionToDelete.id));
      showToast('Workout log deleted');
      setSessionToDelete(null);
    } catch (err) {
      console.warn('Error deleting session:', err);
      showToast('Could not delete workout session');
    }
  };

  // Toggle Session Accordion in History
  const toggleSessionExpand = (sessionId: string) => {
    setExpandedSessionIds((prev) => {
      const next = new Set(prev);
      if (next.has(sessionId)) {
        next.delete(sessionId);
      } else {
        next.add(sessionId);
      }
      return next;
    });
  };

  // Filtered Routines
  const filteredPlans = useMemo(() => {
    if (!routineSearch.trim()) return plans;
    const q = routineSearch.toLowerCase();
    return plans.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.goal && p.goal.toLowerCase().includes(q)) ||
        p.days.some((d) => d.label.toLowerCase().includes(q))
    );
  }, [plans, routineSearch]);

  // Filtered History
  const filteredHistory = useMemo(() => {
    let result = history;
    const now = new Date();

    if (historyFilterTime === '30days') {
      const past30 = new Date();
      past30.setDate(now.getDate() - 30);
      result = result.filter((s) => new Date(s.started_at) >= past30);
    } else if (historyFilterTime === 'month') {
      result = result.filter((s) => {
        const d = new Date(s.started_at);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }

    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      result = result.filter(
        (s) =>
          (s.notes && s.notes.toLowerCase().includes(q)) ||
          s.sets.some((st) => st.exercise_name?.toLowerCase().includes(q))
      );
    }

    return result;
  }, [history, historySearch, historyFilterTime]);

  // Muscle group categories for PR filter
  const muscleGroups = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Core'];

  // Filtered & Sorted PRs
  const filteredRecords = useMemo(() => {
    let list = records;

    if (prMuscleFilter !== 'All') {
      list = list.filter((pr) => pr.muscleGroup?.toLowerCase() === prMuscleFilter.toLowerCase());
    }

    if (prSearch.trim()) {
      const q = prSearch.toLowerCase();
      list = list.filter((pr) => pr.exerciseName.toLowerCase().includes(q));
    }

    return [...list].sort((a, b) => {
      if (prSort === 'weight') return b.maxWeightKg - a.maxWeightKg;
      if (prSort === 'recent') return new Date(b.dateAchieved).getTime() - new Date(a.dateAchieved).getTime();
      return b.maxEstimated1Rm - a.maxEstimated1Rm;
    });
  }, [records, prMuscleFilter, prSearch, prSort]);

  return (
    <div className="page-container" style={{ paddingBottom: '60px' }}>
      {/* Toast Notification */}
      {actionNotice && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: 'var(--surface-card)',
            color: 'var(--text)',
            border: '1px solid var(--primary)',
            padding: '12px 20px',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.4)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: 700,
            fontSize: '13.5px',
          }}
        >
          <CheckCircle size={18} color="var(--primary)" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Title & Quick Start Action Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 900, letterSpacing: '-0.02em', margin: 0 }}>
            {t.workouts}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', margin: '4px 0 0' }}>
            Build custom splits, log live sessions, track tonnage & shatter personal records.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Quick Freestyle Workout Button */}
          <button
            onClick={() => onNavigate('workouts/active', { isFreestyle: true })}
            className="btn btn-secondary"
            style={{ fontWeight: 800, fontSize: '13px' }}
            title="Start an open freestyle workout without a preset routine"
          >
            <Zap size={16} fill="currentColor" />
            <span>Freestyle Session</span>
          </button>

          {/* Start Currently Focused Routine */}
          <button
            onClick={() => onNavigate('workouts/active', { plan: currentActivePlan })}
            className="btn btn-primary"
            style={{ fontWeight: 800, fontSize: '13.5px' }}
          >
            <Play size={17} fill="currentColor" />
            <span>{t.startWorkout}</span>
          </button>
        </div>
      </div>

      {/* Athletic Dashboard Summary Banner */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '12px',
          marginBottom: '22px',
        }}
      >
        <div
          className="card"
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderLeft: '3px solid var(--primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Workouts Done
            </span>
            <CheckCircle size={17} color="var(--primary)" />
          </div>
          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text)' }}>
              {performanceStats.totalWorkouts}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              {performanceStats.workoutsThisWeek} logged this week
            </div>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderLeft: '3px solid var(--secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Total Volume
            </span>
            <Flame size={17} color="var(--secondary)" />
          </div>
          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text)' }}>
              {performanceStats.totalVolumeKg >= 1000
                ? `${(performanceStats.totalVolumeKg / 1000).toFixed(1)} t`
                : `${performanceStats.totalVolumeKg} kg`}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              Cumulative weight lifted
            </div>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderLeft: '3px solid var(--surface-tint)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Personal Records
            </span>
            <Trophy size={17} color="var(--surface-tint)" />
          </div>
          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text)' }}>
              {performanceStats.totalPrs}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              All-time 1RM benchmarks
            </div>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderLeft: '3px solid var(--text-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Active Splits
            </span>
            <Layers size={17} color="var(--text-muted)" />
          </div>
          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text)' }}>
              {activePlans.length} / {plans.length}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
              {currentActivePlan ? currentActivePlan.name.substring(0, 18) + (currentActivePlan.name.length > 18 ? '...' : '') : 'None'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Switcher: Routines, History, Records */}
      <div
        style={{
          display: 'flex',
          backgroundColor: 'var(--surface-card)',
          borderRadius: 'var(--radius-md)',
          padding: '4px',
          marginBottom: '22px',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <button
          onClick={() => setActiveTab('routines')}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            backgroundColor: activeTab === 'routines' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'routines' ? 'var(--on-primary)' : 'var(--text-secondary)',
            transition: 'all 0.2s ease',
          }}
        >
          {t.routines} ({plans.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            backgroundColor: activeTab === 'history' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'history' ? 'var(--on-primary)' : 'var(--text-secondary)',
            transition: 'all 0.2s ease',
          }}
        >
          {t.history} ({history.length})
        </button>

        <button
          onClick={() => setActiveTab('records')}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            backgroundColor: activeTab === 'records' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'records' ? 'var(--on-primary)' : 'var(--text-secondary)',
            transition: 'all 0.2s ease',
          }}
        >
          {t.records} ({records.length})
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : activeTab === 'routines' ? (
        /* ==================== ROUTINES TAB ==================== */
        <div>
          {/* Active Routine Spotlight Card */}
          {currentActivePlan && (
            <div
              className="card"
              style={{
                marginBottom: '26px',
                background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.08), var(--surface))',
                borderColor: 'rgba(204, 255, 0, 0.28)',
                padding: '24px',
              }}
            >
              {/* Header with Active Tag, Active Switcher & Select Dropdown */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '14px',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 900,
                      textTransform: 'uppercase',
                      color: 'var(--primary)',
                      letterSpacing: '1.2px',
                    }}
                  >
                    {t.activeRoutine}
                  </span>
                  {currentActivePlan.is_active && (
                    <span className="status-badge available" style={{ fontSize: '10.5px', fontWeight: 800 }}>
                      Active Split
                    </span>
                  )}
                </div>

                {/* Change Between Active Routines Dropdown */}
                {plans.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ArrowRightLeft size={14} color="var(--primary)" />
                    <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-secondary)' }}>
                      Change Routine:
                    </span>
                    <select
                      value={currentActivePlan.id}
                      onChange={(e) => handleSelectActivePlan(e.target.value)}
                      className="form-select"
                      style={{
                        padding: '6px 36px 6px 12px',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        backgroundColor: 'var(--surface-card)',
                        borderColor: 'var(--primary)',
                        color: 'var(--text)',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        width: 'auto',
                        minHeight: '34px',
                      }}
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.is_active ? '★ (Active)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Segmented Switcher for Active Routines (Pill Tabs) */}
              {activePlans.length > 1 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '16px',
                    flexWrap: 'wrap',
                    padding: '8px 12px',
                    backgroundColor: 'rgba(0, 0, 0, 0.22)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 900, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                    Active Routines:
                  </span>
                  {activePlans.map((ap) => {
                    const isSelected = currentActivePlan.id === ap.id;
                    return (
                      <button
                        key={ap.id}
                        type="button"
                        onClick={() => handleSelectActivePlan(ap.id)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '9999px',
                          border: isSelected ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                          backgroundColor: isSelected ? 'var(--primary)' : 'var(--surface-card)',
                          color: isSelected ? 'var(--on-primary)' : 'var(--text)',
                          fontWeight: 800,
                          fontSize: '12px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 2px 10px rgba(204, 255, 0, 0.25)' : 'none',
                        }}
                      >
                        <span
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            backgroundColor: isSelected ? 'var(--on-primary)' : 'var(--primary)',
                          }}
                        />
                        <span>{ap.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <h2 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '6px' }}>{currentActivePlan.name}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginBottom: '18px' }}>
                Goal:{' '}
                <strong style={{ color: 'var(--text)', textTransform: 'capitalize' }}>
                  {currentActivePlan.goal ? currentActivePlan.goal.replace('_', ' ') : 'General Hypertrophy'}
                </strong>{' '}
                • {currentActivePlan.days?.length || 0} training split days
              </p>

              {/* Days breakdown preview with direct day quick-start */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                  marginBottom: '20px',
                }}
              >
                {(currentActivePlan.days || []).map((day, idx) => (
                  <div
                    key={day.id || idx}
                    style={{
                      backgroundColor: 'var(--surface-card)',
                      borderRadius: 'var(--radius-md)',
                      padding: '14px',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ fontWeight: 800, fontSize: '14.5px', color: 'var(--text)' }}>
                          Day {idx + 1}: {day.label}
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('workouts/active', { plan: currentActivePlan, dayIndex: idx })}
                          className="btn btn-secondary"
                          style={{
                            padding: '4px 10px',
                            fontSize: '11.5px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            flexShrink: 0,
                          }}
                          title={`Start Day ${idx + 1}`}
                        >
                          <Play size={12} fill="currentColor" />
                          <span>Start</span>
                        </button>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {day.exercises?.length || 0} exercises programmed
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '10px' }}>
                      {(day.exercises || []).slice(0, 3).map((pe, peIdx) => (
                        <span
                          key={pe.id || peIdx}
                          style={{
                            fontSize: '10.5px',
                            backgroundColor: 'var(--surface-hover)',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {pe.exercise?.name || 'Exercise'}
                        </span>
                      ))}
                      {(day.exercises || []).length > 3 && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            backgroundColor: 'var(--surface-hover)',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            color: 'var(--text-muted)',
                          }}
                        >
                          +{day.exercises.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action buttons for active routine */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => onNavigate('workouts/active', { plan: currentActivePlan })}
                  className="btn btn-primary"
                  style={{ flex: '1 1 160px', fontWeight: 800 }}
                >
                  <Play size={18} fill="currentColor" />
                  <span>Start Full Workout</span>
                </button>
                <button
                  onClick={() => onNavigate('workouts/plan-builder', { plan: currentActivePlan })}
                  className="btn btn-outline"
                  style={{ flex: '1 1 140px', fontWeight: 700 }}
                >
                  Edit Routine
                </button>
              </div>
            </div>
          )}

          {/* Action Row & Search Filter */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 240px' }}>
              <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  placeholder="Search routines..."
                  value={routineSearch}
                  onChange={(e) => setRoutineSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
                />
              </div>
            </div>

            <button
              onClick={() => onNavigate('workouts/plan-builder')}
              className="btn btn-primary"
              style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 800 }}
            >
              <Plus size={16} />
              <span>{t.createRoutine}</span>
            </button>
          </div>

          {/* All Routines List */}
          <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '14px', letterSpacing: '-0.01em' }}>
            {t.allRoutines}
          </h3>

          {filteredPlans.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
              <Dumbbell size={40} color="var(--outline)" style={{ margin: '0 auto 10px' }} />
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>
                {routineSearch ? 'No routines match your search.' : 'No custom routines created yet. Click "+ Create Routine" above to build your split!'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredPlans.map((plan) => {
                const isActive = plan.is_active;
                const isSelected = currentActivePlan?.id === plan.id;

                return (
                  <div
                    key={plan.id}
                    className="card"
                    style={{
                      padding: '18px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '14px',
                      borderLeft: isSelected ? '4px solid var(--primary)' : isActive ? '3px solid var(--secondary)' : '1px solid var(--border)',
                      backgroundColor: isSelected ? 'rgba(204, 255, 0, 0.04)' : undefined,
                    }}
                  >
                    <div style={{ flex: '1 1 220px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 900, fontSize: '16.5px', color: 'var(--text)' }}>
                          {plan.name}
                        </span>
                        {isActive && (
                          <span className="status-badge available" style={{ fontSize: '10px', padding: '2px 8px' }}>
                            Active
                          </span>
                        )}
                        {isSelected && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 900,
                              backgroundColor: 'rgba(204, 255, 0, 0.18)',
                              color: 'var(--primary)',
                              padding: '2px 7px',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                            }}
                          >
                            Currently Viewing
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Goal: <span style={{ textTransform: 'capitalize' }}>{plan.goal ? plan.goal.replace('_', ' ') : 'Hypertrophy'}</span> • {plan.days?.length || 0} split days • {plan.days?.reduce((acc, d) => acc + (d.exercises?.length || 0), 0) || 0} exercises
                      </div>
                    </div>

                    {/* Action buttons on routine card */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {/* Select / Focus this routine in spotlight */}
                      {!isSelected && (
                        <button
                          type="button"
                          onClick={() => handleSelectActivePlan(plan.id)}
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 800 }}
                          title="View this routine in the active spotlight card above"
                        >
                          <Play size={12} fill="currentColor" />
                          <span>View</span>
                        </button>
                      )}

                      {/* Toggle Active status */}
                      <button
                        type="button"
                        onClick={() => handleTogglePlanActive(plan.id)}
                        className={isActive ? 'btn btn-primary' : 'btn btn-outline'}
                        style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 800 }}
                        title={isActive ? 'Active routine (click to deactivate)' : 'Mark this routine as active'}
                      >
                        <Check size={14} />
                        <span>{isActive ? 'Active' : 'Set Active'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDuplicatePlan(plan)}
                        className="btn-icon"
                        style={{ width: '34px', height: '34px', borderRadius: 'var(--radius-sm)' }}
                        title="Duplicate this routine"
                      >
                        <Copy size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigate('workouts/plan-builder', { plan })}
                        className="btn btn-outline"
                        style={{ padding: '6px 14px', fontSize: '12.5px', fontWeight: 700 }}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => setPlanToDelete(plan)}
                        className="btn-icon"
                        style={{ width: '34px', height: '34px', borderRadius: 'var(--radius-sm)', color: 'var(--error)' }}
                        title="Delete routine"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === 'history' ? (
        /* ==================== HISTORY TAB ==================== */
        <div>
          {/* History Search & Time Filters */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '18px',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                placeholder="Search exercises or notes in history..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
              />
            </div>

            {/* Timeframe Filter Buttons */}
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={() => setHistoryFilterTime('all')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  backgroundColor: historyFilterTime === 'all' ? 'var(--primary)' : 'var(--surface-card)',
                  color: historyFilterTime === 'all' ? 'var(--on-primary)' : 'var(--text-secondary)',
                }}
              >
                All Time
              </button>
              <button
                onClick={() => setHistoryFilterTime('month')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  backgroundColor: historyFilterTime === 'month' ? 'var(--primary)' : 'var(--surface-card)',
                  color: historyFilterTime === 'month' ? 'var(--on-primary)' : 'var(--text-secondary)',
                }}
              >
                This Month
              </button>
              <button
                onClick={() => setHistoryFilterTime('30days')}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  backgroundColor: historyFilterTime === '30days' ? 'var(--primary)' : 'var(--surface-card)',
                  color: historyFilterTime === '30days' ? 'var(--on-primary)' : 'var(--text-secondary)',
                }}
              >
                Last 30 Days
              </button>
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
              <History size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>No workouts recorded</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                {historySearch ? 'No workouts matched your search criteria.' : 'Start a live session and log your sets to automatically record your training history.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {filteredHistory.map((session) => {
                const completedSets = session.sets.filter((s: any) => s.is_completed !== false);
                const totalSets = completedSets.length;
                const totalVolume = completedSets.reduce(
                  (acc: number, s: any) => acc + Number(s.weight_kg || 0) * Number(s.reps || 0),
                  0
                );
                const startDate = new Date(session.started_at);
                const isExpanded = expandedSessionIds.has(session.id);

                // Calculate duration if ended_at exists
                let durationStr = '';
                if (session.ended_at) {
                  const diffMin = Math.round(
                    (new Date(session.ended_at).getTime() - new Date(session.started_at).getTime()) / (1000 * 60)
                  );
                  if (diffMin > 0) durationStr = `${diffMin} mins`;
                }

                // Group sets by exercise for clean preview
                const exerciseGroupsMap = new Map<string, any[]>();
                session.sets.forEach((st: any) => {
                  const exName = st.exercise_name || 'Exercise';
                  if (!exerciseGroupsMap.has(exName)) {
                    exerciseGroupsMap.set(exName, []);
                  }
                  exerciseGroupsMap.get(exName)!.push(st);
                });

                return (
                  <div
                    key={session.id}
                    className="card"
                    style={{
                      padding: '20px',
                      transition: 'border-color 0.2s ease',
                      borderColor: isExpanded ? 'var(--primary)' : 'var(--border)',
                    }}
                  >
                    {/* Header Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '12px',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '9999px',
                            backgroundColor: 'rgba(204, 255, 0, 0.12)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--primary)',
                          }}
                        >
                          <CheckCircle size={18} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 900, fontSize: '16.5px', color: 'var(--text)' }}>
                            Workout Session
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {startDate.toLocaleDateString(undefined, {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}{' '}
                            • {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {/* Repeat Workout Button */}
                        <button
                          type="button"
                          onClick={() => onNavigate('workouts/active', { repeatSession: session })}
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 800 }}
                          title="Repeat this exact workout session"
                        >
                          <Play size={13} fill="currentColor" />
                          <span>Repeat</span>
                        </button>

                        {/* Delete Session Button */}
                        <button
                          type="button"
                          onClick={() => setSessionToDelete(session)}
                          className="btn-icon"
                          style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', color: 'var(--error)' }}
                          title="Delete workout log"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Quick Stats: Sets, Volume, Duration */}
                    <div
                      style={{
                        display: 'flex',
                        gap: '20px',
                        marginBottom: '14px',
                        fontSize: '13.5px',
                        color: 'var(--text-secondary)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        Sets: <strong style={{ color: 'var(--text)' }}>{totalSets}</strong>
                      </div>
                      <div>
                        Volume: <strong style={{ color: 'var(--primary)' }}>{Math.round(totalVolume)} kg</strong>
                      </div>
                      {durationStr && (
                        <div>
                          Duration: <strong style={{ color: 'var(--secondary)' }}>{durationStr}</strong>
                        </div>
                      )}
                    </div>

                    {session.notes && (
                      <div
                        style={{
                          fontSize: '13px',
                          color: 'var(--text-secondary)',
                          fontStyle: 'italic',
                          marginBottom: '12px',
                          padding: '8px 12px',
                          backgroundColor: 'var(--surface-hover)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        "{session.notes}"
                      </div>
                    )}

                    {/* Exercises Tag Summary */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                      {Array.from(exerciseGroupsMap.keys()).map((name, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            backgroundColor: 'var(--surface-hover)',
                            color: 'var(--text)',
                            padding: '3px 8px',
                            borderRadius: '6px',
                          }}
                        >
                          {name} ({exerciseGroupsMap.get(name)!.length} sets)
                        </span>
                      ))}
                    </div>

                    {/* Expand/Collapse Accordion Details */}
                    <button
                      type="button"
                      onClick={() => toggleSessionExpand(session.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        width: '100%',
                        padding: '8px',
                        background: 'transparent',
                        border: '1px dashed var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--text-secondary)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginTop: '4px',
                      }}
                    >
                      <span>{isExpanded ? 'Hide Detailed Set Breakdown' : 'View Full Set Breakdown'}</span>
                      {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>

                    {/* Expanded Set-by-Set View */}
                    {isExpanded && (
                      <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
                        {Array.from(exerciseGroupsMap.entries()).map(([exName, setsArr], exIdx) => (
                          <div key={exIdx} style={{ marginBottom: '16px' }}>
                            <div style={{ fontWeight: 800, fontSize: '14.5px', color: 'var(--primary)', marginBottom: '8px' }}>
                              {exName}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {setsArr.map((st: any, stIdx: number) => (
                                <div
                                  key={st.id || stIdx}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '6px 10px',
                                    backgroundColor: 'var(--surface-card)',
                                    borderRadius: '6px',
                                    fontSize: '12.5px',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontWeight: 800, color: 'var(--text-muted)', width: '45px' }}>
                                      Set {st.set_number || stIdx + 1}
                                    </span>
                                    <span style={{ fontWeight: 700, color: 'var(--text)' }}>
                                      {st.weight_kg} kg × {st.reps} reps
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {st.rpe && (
                                      <span style={{ fontSize: '11px', color: 'var(--secondary)', fontWeight: 700 }}>
                                        RPE {st.rpe}
                                      </span>
                                    )}
                                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                                      Vol: {Math.round(Number(st.weight_kg || 0) * Number(st.reps || 0))} kg
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ==================== RECORDS TAB ==================== */
        <div>
          {/* PR Search & Muscle Filter Row */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  placeholder="Search PR exercises..."
                  value={prSearch}
                  onChange={(e) => setPrSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
                />
              </div>

              {/* Sort Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Sort:</span>
                <select
                  value={prSort}
                  onChange={(e) => setPrSort(e.target.value as any)}
                  className="form-select"
                  style={{ padding: '6px 12px', fontSize: '12.5px', fontWeight: 800, width: 'auto' }}
                >
                  <option value="1rm">Highest 1RM</option>
                  <option value="weight">Heaviest Weight</option>
                  <option value="recent">Most Recent</option>
                </select>
              </div>
            </div>

            {/* Muscle Group Filter Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {muscleGroups.map((mg) => (
                <button
                  key={mg}
                  onClick={() => setPrMuscleFilter(mg)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '9999px',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    backgroundColor: prMuscleFilter === mg ? 'var(--primary)' : 'var(--surface-card)',
                    color: prMuscleFilter === mg ? 'var(--on-primary)' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {mg}
                </button>
              ))}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
              <Trophy size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>No Personal Records found</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                {prSearch || prMuscleFilter !== 'All'
                  ? 'No records match your active filter.'
                  : 'Log heavy sets during workouts to automatically establish your personal records.'}
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                gap: '14px',
              }}
            >
              {filteredRecords.map((pr) => {
                // Check if PR is recent (last 14 days)
                const isRecent =
                  (new Date().getTime() - new Date(pr.dateAchieved).getTime()) / (1000 * 60 * 60 * 24) <= 14;
                const showCalc = activePrCalculatorId === pr.exerciseId;

                // Rep max percentages based on estimated 1RM
                const rm3 = Math.round(pr.maxEstimated1Rm * 0.93 * 10) / 10;
                const rm5 = Math.round(pr.maxEstimated1Rm * 0.87 * 10) / 10;
                const rm8 = Math.round(pr.maxEstimated1Rm * 0.80 * 10) / 10;
                const rm10 = Math.round(pr.maxEstimated1Rm * 0.75 * 10) / 10;

                return (
                  <div
                    key={pr.exerciseId}
                    className="card"
                    style={{
                      background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.06), var(--surface))',
                      borderColor: isRecent ? 'rgba(204, 255, 0, 0.4)' : 'rgba(204, 255, 0, 0.2)',
                      padding: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)' }}>
                          <Trophy size={17} />
                          <span style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                            Personal Record
                          </span>
                        </div>

                        {isRecent && (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 900,
                              backgroundColor: 'var(--primary)',
                              color: 'var(--on-primary)',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                            }}
                          >
                            Recent PR
                          </span>
                        )}
                      </div>

                      <h3 style={{ fontSize: '17px', fontWeight: 900, marginBottom: '6px', color: 'var(--text)' }}>
                        {pr.exerciseName}
                      </h3>

                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                        Set on {new Date(pr.dateAchieved).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        {pr.muscleGroup && ` • ${pr.muscleGroup}`}
                      </div>

                      {/* Numbers Row */}
                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <div>
                          <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--primary)', fontStyle: 'italic', lineHeight: 1 }}>
                            {pr.maxWeightKg} kg
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                            for {pr.repsAtMaxWeight} reps
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--secondary)', lineHeight: 1 }}>
                            {pr.maxEstimated1Rm} kg
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                            Est. 1RM (Epley)
                          </div>
                        </div>
                      </div>

                      {/* Rep Max Percentages Accordion */}
                      {showCalc && (
                        <div
                          style={{
                            backgroundColor: 'var(--surface-card)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '10px',
                            marginBottom: '12px',
                            border: '1px solid var(--border-subtle)',
                            fontSize: '11.5px',
                          }}
                        >
                          <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: '6px' }}>
                            Estimated Rep Max Targets:
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                            <div>3RM (93%): <strong>{rm3} kg</strong></div>
                            <div>5RM (87%): <strong>{rm5} kg</strong></div>
                            <div>8RM (80%): <strong>{rm8} kg</strong></div>
                            <div>10RM (75%): <strong>{rm10} kg</strong></div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Bottom Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
                      <button
                        type="button"
                        onClick={() => setActivePrCalculatorId(showCalc ? null : pr.exerciseId)}
                        className="btn btn-secondary"
                        style={{ flex: 1, padding: '5px 10px', fontSize: '11.5px', fontWeight: 800 }}
                      >
                        {showCalc ? 'Hide Targets' : 'Rep Targets'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigate('workouts/charts', { exerciseId: pr.exerciseId, exerciseName: pr.exerciseName })}
                        className="btn btn-outline"
                        style={{ flex: 1, padding: '5px 10px', fontSize: '11.5px', fontWeight: 800 }}
                      >
                        <TrendingUp size={13} />
                        <span>Progress Chart</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal: Delete Plan */}
      {planToDelete && (
        <div className="modal-overlay" onClick={() => setPlanToDelete(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <h3 style={{ fontSize: '19px', fontWeight: 900, marginBottom: '8px' }}>Delete Routine?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginBottom: '20px' }}>
              Are you sure you want to delete <strong>"{planToDelete.name}"</strong>? This will remove all programmed days and exercises for this routine.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setPlanToDelete(null)} className="btn btn-outline">
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeletePlan}
                className="btn btn-danger"
                style={{ backgroundColor: 'var(--error)', color: '#FFFFFF', fontWeight: 800 }}
              >
                Delete Routine
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete Session */}
      {sessionToDelete && (
        <div className="modal-overlay" onClick={() => setSessionToDelete(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <h3 style={{ fontSize: '19px', fontWeight: 900, marginBottom: '8px' }}>Delete Workout Log?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginBottom: '20px' }}>
              Are you sure you want to delete this workout log from your history? Completed set data for this session will be permanently erased.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setSessionToDelete(null)} className="btn btn-outline">
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteSession}
                className="btn btn-danger"
                style={{ backgroundColor: 'var(--error)', color: '#FFFFFF', fontWeight: 800 }}
              >
                Delete Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
