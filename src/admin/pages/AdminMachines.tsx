import React, { useState } from 'react';
import {
  Dumbbell,
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  Trash2,
  Edit2,
  X,
  Wrench,
  Layers,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { Machine, MachineStatus } from '../../types';

export const AdminMachines: React.FC = () => {
  const {
    machines,
    toggleMachineStatus,
    createMachine,
    updateMachine,
    deleteMachine,
    reports,
    updateReportStatus,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState<'inventory' | 'reports'>('inventory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState<Machine | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // New machine state
  const [name, setName] = useState('');
  const [category, setCategory] = useState('chest');
  const [muscles, setMuscles] = useState('');
  const [description, setDescription] = useState('');
  const [howToUse, setHowToUse] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [initialStatus, setInitialStatus] = useState<MachineStatus>('available');

  const filteredMachines = machines.filter((m) => {
    const matchesCategory = selectedCategory === 'all' || m.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.muscle_groups.some((mg) => mg.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleToggle = async (mach: Machine) => {
    await toggleMachineStatus(mach.id);
    const nextStatus = mach.status === 'available' ? 'Under Maintenance' : 'Operational';
    showToast(`${mach.name} set to ${nextStatus}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await createMachine({
      name: name.trim(),
      category: category.trim(),
      muscle_groups: muscles.split(',').map((s) => s.trim()).filter(Boolean),
      description: description.trim() || null,
      how_to_use: howToUse.trim() || null,
      image_url: imageUrl.trim() || null,
      status: initialStatus,
    });

    setName('');
    setMuscles('');
    setDescription('');
    setHowToUse('');
    setImageUrl('');
    setIsAddModalOpen(false);
    showToast('Equipment added to gym floor inventory');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMachine) return;

    await updateMachine(editingMachine.id, {
      name: editingMachine.name,
      category: editingMachine.category,
      muscle_groups: editingMachine.muscle_groups,
      description: editingMachine.description,
      how_to_use: editingMachine.how_to_use,
      status: editingMachine.status,
    });

    setEditingMachine(null);
    showToast('Equipment specifications updated');
  };

  const handleDelete = async (id: string, machName: string) => {
    if (confirm(`Remove "${machName}" from gym inventory?`)) {
      await deleteMachine(id);
      showToast(`Removed "${machName}"`);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const operationalCount = machines.filter((m) => m.status === 'available').length;
  const maintenanceCount = machines.filter((m) => m.status === 'out_of_order').length;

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
          <h1 style={{ fontSize: '26px', fontWeight: 900 }}>Equipment & Machinery</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Control status, report repairs, and manage training stations ({operationalCount} operational, {maintenanceCount} in maintenance).
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
        >
          <Plus size={16} />
          <span>Add Equipment</span>
        </button>
      </div>

      {/* Sub Tabs: Inventory vs Reports */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '8px' }}>
        <button
          onClick={() => setActiveTab('inventory')}
          className={`btn btn-outline ${activeTab === 'inventory' ? 'active' : ''}`}
          style={{
            padding: '8px 16px',
            fontWeight: 800,
            fontSize: '13px',
            backgroundColor: activeTab === 'inventory' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'inventory' ? '#000' : 'var(--text)',
            borderColor: activeTab === 'inventory' ? 'var(--primary)' : 'var(--border-subtle)',
          }}
        >
          <Dumbbell size={15} style={{ marginRight: '6px' }} /> Floor Inventory ({machines.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`btn btn-outline ${activeTab === 'reports' ? 'active' : ''}`}
          style={{
            padding: '8px 16px',
            fontWeight: 800,
            fontSize: '13px',
            backgroundColor: activeTab === 'reports' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'reports' ? '#000' : 'var(--text)',
            borderColor: activeTab === 'reports' ? 'var(--primary)' : 'var(--border-subtle)',
          }}
        >
          <Wrench size={15} style={{ marginRight: '6px' }} /> Member Issue Reports ({reports.length})
        </button>
      </div>

      {activeTab === 'inventory' ? (
        <>
          {/* Search & Category Filter */}
          <div
            style={{
              backgroundColor: 'var(--surface-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search machine name or muscle group..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field"
                style={{ width: '100%', paddingLeft: '38px', fontSize: '13.5px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', maxWidth: '100%' }}>
              {['all', 'chest', 'back', 'legs', 'arms', 'cardio', 'core'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`btn btn-outline ${selectedCategory === cat ? 'active' : ''}`}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    backgroundColor: selectedCategory === cat ? 'var(--primary)' : 'transparent',
                    color: selectedCategory === cat ? '#000' : 'var(--text)',
                    borderColor: selectedCategory === cat ? 'var(--primary)' : 'var(--border-subtle)',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Machine Cards Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
              gap: '16px',
            }}
          >
            {filteredMachines.map((m) => {
              const isAvailable = m.status === 'available';
              return (
                <div
                  key={m.id}
                  style={{
                    backgroundColor: 'var(--surface-card)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'border-color 0.2s ease',
                  }}
                >
                  {/* Image header */}
                  <div style={{ height: '140px', backgroundColor: 'var(--surface-hover)', position: 'relative', overflow: 'hidden' }}>
                    {m.image_url ? (
                      <img src={m.image_url} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                        <Dumbbell size={40} />
                      </div>
                    )}

                    {/* Status Pill */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '10px',
                        right: '10px',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 800,
                        backgroundColor: isAvailable ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)',
                        color: '#fff',
                        backdropFilter: 'blur(6px)',
                      }}
                    >
                      {isAvailable ? 'OPERATIONAL' : 'OUT OF ORDER'}
                    </div>

                    {/* Category pill */}
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '10px',
                        left: '10px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: 'var(--primary)',
                        textTransform: 'uppercase',
                      }}
                    >
                      {m.category}
                    </div>
                  </div>

                  {/* Body */}
                  <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, lineHeight: 1.3 }}>{m.name}</h3>

                    {/* Muscles */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {m.muscle_groups.slice(0, 3).map((mg, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            backgroundColor: 'var(--surface-hover)',
                            borderRadius: '4px',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {mg}
                        </span>
                      ))}
                      {m.muscle_groups.length > 3 && (
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', alignSelf: 'center' }}>
                          +{m.muscle_groups.length - 3} more
                        </span>
                      )}
                    </div>

                    {m.description && (
                      <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {m.description}
                      </p>
                    )}

                    {/* Action Bar */}
                    <div style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleToggle(m)}
                        className={`btn ${isAvailable ? 'btn-outline' : 'btn-primary'}`}
                        style={{
                          flex: 1,
                          fontSize: '12px',
                          fontWeight: 800,
                          padding: '7px 0',
                          borderColor: isAvailable ? 'rgba(239, 68, 68, 0.4)' : 'var(--primary)',
                          color: isAvailable ? '#ef4444' : '#000',
                        }}
                      >
                        {isAvailable ? 'Flag Maintenance' : 'Mark Available'}
                      </button>

                      <button
                        onClick={() => setEditingMachine(m)}
                        className="btn btn-outline"
                        style={{ padding: '7px 10px' }}
                        title="Edit Machine"
                      >
                        <Edit2 size={13} />
                      </button>

                      <button
                        onClick={() => handleDelete(m.id, m.name)}
                        className="btn btn-outline"
                        style={{ padding: '7px 10px', color: 'var(--error)' }}
                        title="Delete Equipment"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Member Issue Reports View */
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '20px',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '16px' }}>Member Feedback & Maintenance Tickets</h2>
          {reports.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              No equipment issue reports submitted by athletes. Everything is running smoothly!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reports.map((r) => {
                const mach = machines.find((m) => m.id === r.machine_id);
                return (
                  <div
                    key={r.id}
                    style={{
                      padding: '14px 18px',
                      backgroundColor: 'var(--surface-hover)',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text)' }}>
                        {mach ? mach.name : `Machine #${r.machine_id.slice(0, 8)}`}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0' }}>
                        "{r.note}"
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Reported on {new Date(r.created_at).toLocaleString()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <select
                        value={r.status}
                        onChange={(e) => updateReportStatus(r.id, e.target.value as any)}
                        className="form-select-sm"
                        style={{
                          padding: '6px 30px 6px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--surface-card)',
                          color: 'var(--text)',
                          fontWeight: 700,
                          fontSize: '12px',
                        }}
                      >
                        <option value="pending">Pending Inspection</option>
                        <option value="in_progress">Technician Assigned</option>
                        <option value="resolved">Resolved & Fixed</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Machine Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Add Gym Equipment</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Machine Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hammer Strength Leg Extension"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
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
                    <option value="chest">Chest</option>
                    <option value="back">Back</option>
                    <option value="legs">Legs</option>
                    <option value="shoulders">Shoulders</option>
                    <option value="arms">Arms</option>
                    <option value="cardio">Cardio</option>
                    <option value="core">Core</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Initial Status
                  </label>
                  <select
                    value={initialStatus}
                    onChange={(e) => setInitialStatus(e.target.value as MachineStatus)}
                    className="input-field"
                    style={{ width: '100%' }}
                  >
                    <option value="available">Operational / Available</option>
                    <option value="out_of_order">Under Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Target Muscle Groups (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Quadriceps, Patellar Tendon"
                  value={muscles}
                  onChange={(e) => setMuscles(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Image URL (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Setup & Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="How athletes should adjust seats and execute movement..."
                  value={howToUse}
                  onChange={(e) => setHowToUse(e.target.value)}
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
                  Add to Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Machine Modal */}
      {editingMachine && (
        <div className="modal-overlay" onClick={() => setEditingMachine(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Edit Equipment</h3>
              <button onClick={() => setEditingMachine(null)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Machine Name
                </label>
                <input
                  type="text"
                  required
                  value={editingMachine.name}
                  onChange={(e) => setEditingMachine({ ...editingMachine, name: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Category
                  </label>
                  <select
                    value={editingMachine.category}
                    onChange={(e) => setEditingMachine({ ...editingMachine, category: e.target.value })}
                    className="input-field"
                    style={{ width: '100%' }}
                  >
                    <option value="chest">Chest</option>
                    <option value="back">Back</option>
                    <option value="legs">Legs</option>
                    <option value="shoulders">Shoulders</option>
                    <option value="arms">Arms</option>
                    <option value="cardio">Cardio</option>
                    <option value="core">Core</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Operational Status
                  </label>
                  <select
                    value={editingMachine.status}
                    onChange={(e) => setEditingMachine({ ...editingMachine, status: e.target.value as MachineStatus })}
                    className="input-field"
                    style={{ width: '100%' }}
                  >
                    <option value="available">Operational</option>
                    <option value="out_of_order">Under Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Instructions
                </label>
                <textarea
                  rows={2}
                  value={editingMachine.how_to_use || ''}
                  onChange={(e) => setEditingMachine({ ...editingMachine, how_to_use: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditingMachine(null)}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, fontWeight: 800 }}>
                  Save Updates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
