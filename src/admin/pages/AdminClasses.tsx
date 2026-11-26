import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  User,
  Users,
  Plus,
  Trash2,
  Edit2,
  X,
  AlertCircle,
  CheckCircle,
  Eye,
  MapPin,
  CalendarDays,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { GymClass } from '../../types';

export const AdminClasses: React.FC = () => {
  const { classes, createClass, updateClass, toggleCancelClass, deleteClass, fetchClassBookings } = useAdmin();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedClassBookings, setSelectedClassBookings] = useState<{ gymClass: GymClass; bookings: any[] } | null>(null);
  const [editingClass, setEditingClass] = useState<GymClass | null>(null);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [trainerName, setTrainerName] = useState('');
  const [category, setCategory] = useState('crossfit');
  const [room, setRoom] = useState('Main Arena / Studio A');
  const [startsAt, setStartsAt] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [capacity, setCapacity] = useState(16);
  const [description, setDescription] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !trainerName.trim()) return;

    await createClass({
      title: title.trim(),
      trainer_name: trainerName.trim(),
      category: category.trim(),
      room: room.trim(),
      starts_at: new Date(startsAt).toISOString(),
      duration_minutes: Number(durationMinutes),
      capacity: Number(capacity),
      description: description.trim() || null,
      is_cancelled: false,
    });

    setTitle('');
    setTrainerName('');
    setDescription('');
    setIsAddModalOpen(false);
    showToast('Studio session added to gym calendar');
  };

  const handleToggleCancel = async (c: GymClass) => {
    await toggleCancelClass(c.id, !c.is_cancelled);
    showToast(c.is_cancelled ? `Reactivated "${c.title}"` : `Cancelled "${c.title}"`);
  };

  const handleDelete = async (id: string, classTitle: string) => {
    if (confirm(`Delete session "${classTitle}" completely?`)) {
      await deleteClass(id);
      showToast(`Deleted "${classTitle}"`);
    }
  };

  const handleInspectBookings = async (gymClass: GymClass) => {
    setLoadingBookings(true);
    setSelectedClassBookings({ gymClass, bookings: [] });
    const b = await fetchClassBookings(gymClass.id);
    setSelectedClassBookings({ gymClass, bookings: b });
    setLoadingBookings(false);
  };

  const handleSaveEditClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;
    await updateClass(editingClass.id, {
      title: editingClass.title,
      trainer_name: editingClass.trainer_name,
      room: editingClass.room,
      starts_at: editingClass.starts_at,
      duration_minutes: Number(editingClass.duration_minutes),
      capacity: Number(editingClass.capacity),
      description: editingClass.description,
    });
    setEditingClass(null);
    showToast(`Updated class "${editingClass.title}"`);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 900 }}>Studio Classes & Sessions</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Schedule group fitness, manage coaches, inspect attendee rosters, and handle session status.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
        >
          <Plus size={16} />
          <span>Schedule New Session</span>
        </button>
      </div>

      {/* Class Schedule Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
          gap: '16px',
        }}
      >
        {classes.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-muted)', backgroundColor: 'var(--surface-card)', borderRadius: 'var(--radius-md)' }}>
            No studio classes scheduled. Click "Schedule New Session" to create one.
          </div>
        ) : (
          classes.map((c) => {
            const dateObj = new Date(c.starts_at);
            const isFull = (c.booked_count || 0) >= c.capacity;
            return (
              <div
                key={c.id}
                style={{
                  backgroundColor: 'var(--surface-card)',
                  border: c.is_cancelled ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  opacity: c.is_cancelled ? 0.75 : 1,
                  position: 'relative',
                }}
              >
                {/* Header badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 800,
                      backgroundColor: 'rgba(204, 255, 0, 0.1)',
                      color: 'var(--primary)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {c.category}
                  </span>

                  {c.is_cancelled ? (
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '2px 8px', borderRadius: '10px' }}>
                      CANCELLED
                    </span>
                  ) : (
                    <span style={{ fontSize: '11.5px', color: isFull ? 'var(--error)' : 'var(--text-muted)', fontWeight: 700 }}>
                      {c.booked_count || 0} / {c.capacity} Enrolled
                    </span>
                  )}
                </div>

                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '6px' }}>{c.title}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <User size={14} color="var(--primary)" />
                    <span>{c.trainer_name}</span>
                  </div>
                </div>

                {/* Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={13} />
                    <span>
                      {dateObj.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} at{' '}
                      {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({c.duration_minutes}m)
                    </span>
                  </div>
                  {c.room && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MapPin size={13} />
                      <span>{c.room}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleInspectBookings(c)}
                    className="btn btn-outline"
                    style={{ flex: 1, padding: '6px 0', fontSize: '12px', fontWeight: 700 }}
                  >
                    <Eye size={13} style={{ marginRight: '4px' }} /> Attendees
                  </button>

                  <button
                    onClick={() => handleToggleCancel(c)}
                    className="btn btn-outline"
                    style={{
                      padding: '6px 10px',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: c.is_cancelled ? 'var(--primary)' : 'var(--error)',
                      borderColor: c.is_cancelled ? 'var(--primary)' : 'rgba(239, 68, 68, 0.3)',
                    }}
                  >
                    {c.is_cancelled ? 'Reactivate' : 'Cancel'}
                  </button>

                  <button
                    onClick={() => handleDelete(c.id, c.title)}
                    className="btn btn-outline"
                    style={{ padding: '6px 10px', color: 'var(--error)' }}
                    title="Delete Class"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Class Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Schedule Studio Class</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Class Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Iron Engine CrossFit WOD"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Coach / Trainer *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Coach Amine"
                    value={trainerName}
                    onChange={(e) => setTrainerName(e.target.value)}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input-field"
                    style={{ width: '100%' }}
                  >
                    <option value="crossfit">CrossFit</option>
                    <option value="spinning">Spinning / RPM</option>
                    <option value="boxing">Boxing & Combat</option>
                    <option value="yoga">Yoga & Mobility</option>
                    <option value="hiit">HIIT BootCamp</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Date & Time *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min="15"
                    max="180"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Max Capacity
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Studio Room
                  </label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Description / WOD Plan
                </label>
                <textarea
                  rows={2}
                  placeholder="Workout structure and equipment required..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, fontWeight: 800 }}>
                  Publish Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Bookings / Roster Modal */}
      {selectedClassBookings && (
        <div className="modal-overlay" onClick={() => setSelectedClassBookings(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Class Attendee Roster</h3>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {selectedClassBookings.gymClass.title} • {selectedClassBookings.gymClass.trainer_name}
                </div>
              </div>
              <button onClick={() => setSelectedClassBookings(null)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            {loadingBookings ? (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                <div className="spinner" />
              </div>
            ) : selectedClassBookings.bookings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13.5px' }}>
                No athletes have booked spots for this session yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '350px', overflowY: 'auto' }}>
                {selectedClassBookings.bookings.map((b: any, idx: number) => (
                  <div
                    key={b.id || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      backgroundColor: 'var(--surface-hover)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                        {b.profiles?.full_name || `Athlete #${b.user_id?.slice(0, 8)}`}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Booked {new Date(b.created_at).toLocaleDateString()}
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        backgroundColor: b.status === 'booked' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                        color: b.status === 'booked' ? '#22c55e' : '#eab308',
                        textTransform: 'uppercase',
                      }}
                    >
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* Edit Class Modal */}
      {editingClass && (
        <div className="modal-overlay" onClick={() => setEditingClass(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Edit Studio Session</h3>
              <button onClick={() => setEditingClass(null)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditClass} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Class Title *
                </label>
                <input
                  type="text"
                  required
                  value={editingClass.title}
                  onChange={(e) => setEditingClass({ ...editingClass, title: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Trainer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingClass.trainer_name}
                    onChange={(e) => setEditingClass({ ...editingClass, trainer_name: e.target.value })}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Studio / Room
                  </label>
                  <input
                    type="text"
                    value={editingClass.room || ''}
                    onChange={(e) => setEditingClass({ ...editingClass, room: e.target.value })}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Starts At *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={new Date(editingClass.starts_at).toISOString().slice(0, 16)}
                  onChange={(e) => setEditingClass({ ...editingClass, starts_at: new Date(e.target.value).toISOString() })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={editingClass.duration_minutes || 60}
                    onChange={(e) => setEditingClass({ ...editingClass, duration_minutes: Number(e.target.value) })}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Capacity
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editingClass.capacity}
                    onChange={(e) => setEditingClass({ ...editingClass, capacity: Number(e.target.value) })}
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setEditingClass(null)} className="btn btn-outline" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, fontWeight: 800 }}>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
