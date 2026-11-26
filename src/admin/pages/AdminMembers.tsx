import { isUserBirthday } from '../../lib/birthday';
import { Cake } from 'lucide-react';
import React, { useState } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Shield,
  UserCheck,
  Phone,
  QrCode,
  Edit2,
  Trash2,
  X,
  CheckCircle,
  Filter,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { UserProfile, UserRole, FitnessGoal } from '../../types';

export const AdminMembers: React.FC = () => {
  const { members, updateMemberRole, updateMemberProfile, createMember, deleteMember, simulateCheckin } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // New member form
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBirthDate, setNewBirthDate] = useState('');
  const [newHeightCm, setNewHeightCm] = useState('');
  const [newWeightKg, setNewWeightKg] = useState('');
  const [newGoal, setNewGoal] = useState<FitnessGoal>('build_muscle');
  const [newRole, setNewRole] = useState<UserRole>('member');

  // Filtered members
  const filtered = members.filter((m) => {
    const matchesSearch =
      m.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.phone && m.phone.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRole = roleFilter === 'all' || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim()) return;
    await createMember({
      full_name: newFullName.trim(),
      phone: newPhone.trim(),
      birth_date: newBirthDate ? newBirthDate.trim() : null,
      height_cm: newHeightCm ? parseFloat(newHeightCm) : null,
      weight_kg: newWeightKg ? parseFloat(newWeightKg) : null,
      goal: newGoal,
      role: newRole,
    });
    setNewFullName('');
    setNewPhone('');
    setNewBirthDate('');
    setNewHeightCm('');
    setNewWeightKg('');
    setNewGoal('build_muscle');
    setNewRole('member');
    setIsAddModalOpen(false);
    showNotice('New member registered successfully');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    await updateMemberProfile(editingMember.id, {
      full_name: editingMember.full_name,
      phone: editingMember.phone,
      birth_date: editingMember.birth_date || null,
      role: editingMember.role,
    });
    setEditingMember(null);
    showNotice('Member profile updated');
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    await updateMemberRole(userId, role);
    showNotice(`Role updated to ${role.toUpperCase()}`);
  };

  const handleDirectCheckin = async (m: UserProfile) => {
    const res = await simulateCheckin(m.id, m.full_name);
    showNotice(res.message);
  };

  const handleDeleteMember = async (id: string, name: string) => {
    if (confirm(`Remove athlete "${name}" from gym directory?`)) {
      await deleteMember(id);
      showNotice(`Removed member "${name}"`);
    }
  };

  const showNotice = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(null), 3500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Toast */}
      {actionSuccess && (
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
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Header & Registration CTA */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 900 }}>Athletes & Members</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Manage gym subscriptions, roles, permissions, and turnstile access ({members.length} registered).
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
        >
          <UserPlus size={16} />
          <span>Register Athlete</span>
        </button>
      </div>

      {/* Search and Filters */}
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
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search member by full name or phone number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field"
            style={{ width: '100%', paddingLeft: '38px', fontSize: '13.5px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Filter size={15} color="var(--text-muted)" style={{ marginRight: '4px' }} />
          {(['all', 'member', 'staff', 'admin'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`btn btn-outline ${roleFilter === r ? 'active' : ''}`}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 700,
                textTransform: 'capitalize',
                backgroundColor: roleFilter === r ? 'var(--primary)' : 'transparent',
                color: roleFilter === r ? '#000' : 'var(--text)',
                borderColor: roleFilter === r ? 'var(--primary)' : 'var(--border-subtle)',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Members Table */}
      <div
        style={{
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--surface-hover)' }}>
                <th style={{ padding: '14px 18px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Athlete</th>
                <th style={{ padding: '14px 18px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Phone Contact</th>
                <th style={{ padding: '14px 18px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Role Privilege</th>
                <th style={{ padding: '14px 18px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Fitness Goal</th>
                <th style={{ padding: '14px 18px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Joined</th>
                <th style={{ padding: '14px 18px', fontWeight: 800, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No athletes found matching your search.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr
                    key={m.id}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    {/* Name & Avatar */}
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--surface-hover)',
                            border: '1.5px solid var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '13px',
                            overflow: 'hidden',
                            flexShrink: 0,
                          }}
                        >
                          {m.avatar_url ? (
                            <img src={m.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            m.full_name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 800, color: 'var(--text)' }}>{m.full_name}</span>
                            {isUserBirthday(m.birth_date) && (
                              <span
                                style={{
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  backgroundColor: 'rgba(204, 255, 0, 0.16)',
                                  border: '1px solid rgba(204, 255, 0, 0.4)',
                                  color: 'var(--primary)',
                                  fontSize: '10px',
                                  fontWeight: 900,
                                }}
                              >
                                🎂 Birthday Today
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {m.birth_date ? `Born: ${m.birth_date}` : `ID: ${m.id.slice(0, 8)}...`}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Phone */}
                    <td style={{ padding: '14px 18px', color: 'var(--text-secondary)' }}>
                      {m.phone ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Phone size={13} color="var(--text-muted)" />
                          <span>{m.phone}</span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Not provided</span>
                      )}
                    </td>

                    {/* Role Dropdown / Badge */}
                    <td style={{ padding: '14px 18px' }}>
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value as UserRole)}
                        className="form-select-sm"
                        style={{
                          backgroundColor:
                            m.role === 'admin'
                              ? 'rgba(239, 68, 68, 0.15)'
                              : m.role === 'staff'
                              ? 'rgba(56, 189, 248, 0.15)'
                              : 'rgba(204, 255, 0, 0.12)',
                          color:
                            m.role === 'admin'
                              ? '#ef4444'
                              : m.role === 'staff'
                              ? '#38bdf8'
                              : 'var(--primary)',
                          border:
                            m.role === 'admin'
                              ? '1px solid rgba(239, 68, 68, 0.35)'
                              : m.role === 'staff'
                              ? '1px solid rgba(56, 189, 248, 0.35)'
                              : '1px solid rgba(204, 255, 0, 0.35)',
                          borderRadius: '8px',
                          padding: '4px 26px 4px 10px',
                          fontWeight: 800,
                          fontSize: '11px',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="member">MEMBER</option>
                        <option value="staff">STAFF</option>
                        <option value="admin">ADMIN</option>
                      </select>
                    </td>

                    {/* Goal */}
                    <td style={{ padding: '14px 18px', textTransform: 'capitalize', color: 'var(--text-secondary)' }}>
                      {m.goal ? m.goal.replace('_', ' ') : 'General'}
                    </td>

                    {/* Joined Date */}
                    <td style={{ padding: '14px 18px', color: 'var(--text-muted)', fontSize: '12px' }}>
                      {new Date(m.created_at).toLocaleDateString()}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleDirectCheckin(m)}
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '11.5px', fontWeight: 700 }}
                          title="Authorize Turnstile Pass"
                        >
                          <QrCode size={13} style={{ marginRight: '4px' }} /> Scan In
                        </button>
                        <button
                          onClick={() => setEditingMember(m)}
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '11.5px' }}
                          title="Edit Profile"
                        >
                          <Edit2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Register New Athlete</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateMember} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Walid Ghrissi"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+216 20 000 000"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={newBirthDate}
                  onChange={(e) => setNewBirthDate(e.target.value)}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    value={newHeightCm}
                    onChange={(e) => setNewHeightCm(e.target.value)}
                    placeholder="180"
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newWeightKg}
                    onChange={(e) => setNewWeightKg(e.target.value)}
                    placeholder="75.0"
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Fitness Target / Goal
                </label>
                <select
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value as FitnessGoal)}
                  className="input-field"
                  style={{ width: '100%' }}
                >
                  <option value="build_muscle">💪 Build Muscle & Strength</option>
                  <option value="lose_fat">🔥 Lose Fat & Definition</option>
                  <option value="maintain">⚡ Maintain General Fitness</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Initial Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="input-field"
                  style={{ width: '100%' }}
                >
                  <option value="member">Athlete Member</option>
                  <option value="staff">Club Staff / Coach</option>
                  <option value="admin">System Administrator</option>
                </select>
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
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="modal-overlay" onClick={() => setEditingMember(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Edit Member Profile</h3>
              <button onClick={() => setEditingMember(null)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editingMember.full_name}
                  onChange={(e) => setEditingMember({ ...editingMember, full_name: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={editingMember.phone || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={editingMember.birth_date || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, birth_date: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    value={editingMember.height_cm ?? ''}
                    onChange={(e) => setEditingMember({ ...editingMember, height_cm: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="180"
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editingMember.weight_kg ?? ''}
                    onChange={(e) => setEditingMember({ ...editingMember, weight_kg: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="75.0"
                    className="input-field"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Fitness Target / Goal
                </label>
                <select
                  value={editingMember.goal || 'maintain'}
                  onChange={(e) => setEditingMember({ ...editingMember, goal: e.target.value as FitnessGoal })}
                  className="input-field"
                  style={{ width: '100%' }}
                >
                  <option value="build_muscle">💪 Build Muscle & Strength</option>
                  <option value="lose_fat">🔥 Lose Fat & Definition</option>
                  <option value="maintain">⚡ Maintain General Fitness</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Access Role
                </label>
                <select
                  value={editingMember.role}
                  onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value as UserRole })}
                  className="input-field"
                  style={{ width: '100%' }}
                >
                  <option value="member">Athlete Member</option>
                  <option value="staff">Club Staff / Coach</option>
                  <option value="admin">System Administrator</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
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
