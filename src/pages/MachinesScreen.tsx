import React, { useEffect, useState } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  AlertTriangle,
  X,
  CheckCircle,
  Dumbbell,
  HelpCircle,
  Layers,
  Send,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Machine, Exercise } from '../types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { generateUUID } from '../lib/uuid';

export const MachinesScreen: React.FC = () => {
  const { t } = useTheme();
  const { user } = useAuth();

  const [machines, setMachines] = useState<Machine[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Selected machine for modal
  const [activeMachine, setActiveMachine] = useState<Machine | null>(null);

  // Report modal state
  const [reportingMachine, setReportingMachine] = useState<Machine | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  const categories = [
    { id: 'all', label: t.allCategories },
    { id: 'chest', label: t.categoryChest },
    { id: 'back', label: t.categoryBack },
    { id: 'legs', label: t.categoryLegs },
    { id: 'shoulders', label: t.categoryShoulders },
    { id: 'arms', label: t.categoryArms },
    { id: 'core', label: t.categoryCore },
    { id: 'cardio', label: t.categoryCardio },
  ];

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // Parallelize machines and exercises with matching schema columns
        const machinesPromise = supabase
          .from('machines')
          .select('id, name, category, muscle_groups, description, how_to_use, status, image_url')
          .order('name');
        const exercisesPromise = supabase
          .from('exercises')
          .select('id, name, muscle_group, machine_id, instructions');

        const [machRes, exRes] = await Promise.all([machinesPromise, exercisesPromise]);
        if (machRes.data) setMachines(machRes.data as Machine[]);
        if (exRes.data) setExercises(exRes.data as Exercise[]);
      } catch (err) {
        console.warn('Machines load note:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    const channel = supabase
      .channel('gym_machines_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'machines' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredMachines = machines.filter((m) => {
    const matchesCategory =
      selectedCategory === 'all' || m.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      searchQuery.trim() === '' ||
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.muscle_groups.some((mg) => mg.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingMachine || !user || !reportNote.trim()) return;

    setSubmittingReport(true);
    try {
      await supabase.from('machine_reports').insert({
        id: generateUUID(),
        machine_id: reportingMachine.id,
        user_id: user.id,
        note: reportNote.trim(),
        status: 'pending',
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportingMachine(null);
        setReportNote('');
        setReportSuccess(false);
      }, 1500);
    } catch (err) {
      alert('Failed to submit report. Please try again.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const activeMachineExercises = activeMachine
    ? exercises.filter((ex) => ex.machine_id === activeMachine.id)
    : [];

  return (
    <div className="page-container">
      {/* Title & View Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 900 }}>{t.machinesCatalog}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Browse gym equipment, targeted muscle groups and instructions.
          </p>
        </div>

        <div style={{ display: 'flex', backgroundColor: 'var(--surface-card)', borderRadius: 'var(--radius-md)', padding: '4px', border: '1px solid var(--border-subtle)' }}>
          <button
            onClick={() => setViewMode('grid')}
            className="btn-icon"
            style={{
              width: '34px',
              height: '34px',
              border: 'none',
              backgroundColor: viewMode === 'grid' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'grid' ? 'var(--on-primary)' : 'var(--text-secondary)',
            }}
            title={t.gridView}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className="btn-icon"
            style={{
              width: '34px',
              height: '34px',
              border: 'none',
              backgroundColor: viewMode === 'list' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'list' ? 'var(--on-primary)' : 'var(--text-secondary)',
            }}
            title={t.listView}
          >
            <List size={17} />
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div style={{ position: 'relative', marginBottom: '16px' }}>
        <Search
          size={18}
          color="var(--text-muted)"
          style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', left: '14px' }}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchMachines}
          className="form-input"
          style={{ paddingLeft: '42px' }}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Category Pills Slider */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '12px',
          marginBottom: '20px',
        }}
      >
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`chip ${selectedCategory === cat.id ? 'active' : ''}`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Machines Display */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : filteredMachines.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <Dumbbell size={48} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{t.noMachinesFound}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Try adjusting your search query or category filter.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
            gap: '16px',
          }}
        >
          {filteredMachines.map((machine) => {
            const isAvailable = machine.status === 'available';
            return (
              <div
                key={machine.id}
                className="card card-interactive"
                onClick={() => setActiveMachine(machine)}
                style={{ padding: '0', display: 'flex', flexDirection: 'column' }}
              >
                {/* Machine Image or Stylized Placeholder */}
                <div
                  style={{
                    height: '160px',
                    backgroundColor: 'var(--surface-card)',
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {machine.image_url ? (
                    <img
                      src={machine.image_url}
                      alt={machine.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ color: 'var(--outline)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Dumbbell size={48} strokeWidth={1.5} />
                    </div>
                  )}

                  <span
                    className={`status-badge ${machine.status}`}
                    style={{ position: 'absolute', top: '12px', right: '12px', fontSize: '10.5px' }}
                  >
                    {isAvailable ? t.machineAvailable : t.machineOutOfOrder}
                  </span>
                </div>

                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.8px' }}>
                      {machine.category}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '4px 0 10px', color: 'var(--text)' }}>
                    {machine.name}
                  </h3>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto' }}>
                    {machine.muscle_groups.slice(0, 3).map((mg, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 600,
                          backgroundColor: 'var(--surface-hover)',
                          color: 'var(--text-secondary)',
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        {mg}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredMachines.map((machine) => {
            const isAvailable = machine.status === 'available';
            return (
              <div
                key={machine.id}
                className="card card-interactive"
                onClick={() => setActiveMachine(machine)}
                style={{
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--surface-card)',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {machine.image_url ? (
                      <img src={machine.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <Dumbbell size={22} color="var(--primary)" />
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800 }}>{machine.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                      {machine.category} • {machine.muscle_groups.join(', ')}
                    </div>
                  </div>
                </div>

                <span className={`status-badge ${machine.status}`} style={{ fontSize: '10px' }}>
                  {isAvailable ? t.machineAvailable : t.machineOutOfOrder}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Machine Detail Modal */}
      {activeMachine && (
        <div className="modal-overlay" onClick={() => setActiveMachine(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--primary)' }}>
                  {activeMachine.category}
                </span>
                <h2 style={{ fontSize: '22px', fontWeight: 900 }}>{activeMachine.name}</h2>
              </div>
              <button onClick={() => setActiveMachine(null)} className="btn-icon" style={{ border: 'none' }}>
                <X size={20} />
              </button>
            </div>

            {activeMachine.image_url && (
              <div style={{ height: '200px', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: '18px' }}>
                <img src={activeMachine.image_url} alt={activeMachine.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}

            {/* Status & Targeted Muscles */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span className={`status-badge ${activeMachine.status}`}>
                  {activeMachine.status === 'available' ? t.machineAvailable : t.machineOutOfOrder}
                </span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                {t.targetMuscles}:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {activeMachine.muscle_groups.map((mg, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      backgroundColor: 'rgba(204, 255, 0, 0.12)',
                      color: 'var(--primary)',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      border: '1px solid rgba(204, 255, 0, 0.3)',
                    }}
                  >
                    {mg}
                  </span>
                ))}
              </div>
            </div>

            {/* Description */}
            {activeMachine.description && (
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, marginBottom: '6px' }}>{t.machineDescription}</h4>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {activeMachine.description}
                </p>
              </div>
            )}

            {/* How to use instructions */}
            {activeMachine.how_to_use && (
              <div style={{ marginBottom: '18px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, marginBottom: '6px' }}>{t.howToUse}</h4>
                <div
                  style={{
                    backgroundColor: 'var(--surface-card)',
                    border: '1px solid var(--border-subtle)',
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '13px',
                    color: 'var(--text)',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {activeMachine.how_to_use}
                </div>
              </div>
            )}

            {/* Linked Exercises */}
            {activeMachineExercises.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, marginBottom: '8px' }}>Compatible Exercises</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {activeMachineExercises.map((ex) => (
                    <div
                      key={ex.id}
                      style={{
                        padding: '10px 12px',
                        backgroundColor: 'var(--surface-hover)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '13px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{ex.name}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{ex.muscle_group}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions: Report Issue */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
              <button
                onClick={() => {
                  setReportingMachine(activeMachine);
                  setActiveMachine(null);
                }}
                className="btn btn-outline"
                style={{ color: 'var(--error)', borderColor: 'rgba(229, 56, 75, 0.4)' }}
              >
                <AlertTriangle size={16} />
                <span>{t.reportIssue}</span>
              </button>
              <button onClick={() => setActiveMachine(null)} className="btn btn-primary">
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Issue Modal */}
      {reportingMachine && (
        <div className="modal-overlay" onClick={() => setReportingMachine(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--error)' }}>
                <AlertTriangle size={22} />
                <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{t.reportIssue}</h3>
              </div>
              <button onClick={() => setReportingMachine(null)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            {reportSuccess ? (
              <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                <CheckCircle size={44} color="var(--success)" style={{ margin: '0 auto 12px' }} />
                <h4 style={{ fontSize: '16px', fontWeight: 800 }}>{t.reportSubmitted}</h4>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit}>
                <div style={{ marginBottom: '14px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  Reporting issue for: <strong style={{ color: 'var(--text)' }}>{reportingMachine.name}</strong>
                </div>

                <div className="form-group">
                  <label className="form-label">{t.reportNote}</label>
                  <textarea
                    rows={4}
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    placeholder="e.g. Broken cable, loose pin, seat tear..."
                    required
                    className="form-textarea"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
                  <button
                    type="button"
                    onClick={() => setReportingMachine(null)}
                    className="btn btn-outline"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport || !reportNote.trim()}
                    className="btn btn-danger"
                  >
                    <Send size={16} />
                    <span>{submittingReport ? t.loading : t.submitReport}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
