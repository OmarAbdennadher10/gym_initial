import React, { useState } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Edit2,
  X,
  CheckCircle,
  Eye,
  Send,
  Calendar,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { GymAnnouncement } from '../../types';

export const AdminAnnouncements: React.FC = () => {
  const { announcements, createAnnouncement, updateAnnouncement, deleteAnnouncement } = useAdmin();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState<GymAnnouncement | null>(null);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    await createAnnouncement(title.trim(), body.trim());
    setTitle('');
    setBody('');
    showToast('Announcement broadcasted to all gym members!');
  };

  const handleDelete = async (id: string, annTitle: string) => {
    if (confirm(`Delete announcement "${annTitle}"?`)) {
      await deleteAnnouncement(id);
      showToast(`Removed announcement`);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnnouncement) return;
    await updateAnnouncement(editingAnnouncement.id, {
      title: editingAnnouncement.title,
      body: editingAnnouncement.body,
    });
    setEditingAnnouncement(null);
    showToast('Announcement updated successfully!');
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
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 900 }}>Broadcast Announcements & Alerts</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          Publish alerts, facility upgrades, schedule alterations, and promotions to the member app.
        </p>
      </div>

      {/* Grid: Composer + Live Device Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
        {/* Composer Form */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
            <Bell size={20} color="var(--primary)" />
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Draft Broadcast Bulletin</h3>
          </div>

          <form onSubmit={handlePublish} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Announcement Headline *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 🛠️ Sauna Maintenance on Thursday Morning"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Detailed Announcement Message *
              </label>
              <textarea
                rows={5}
                required
                placeholder="Write full announcement for athletes..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="input-field"
                style={{ width: '100%' }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ padding: '12px', fontWeight: 800, marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <Send size={16} />
              <span>Broadcast Bulletin to Member App</span>
            </button>
          </form>
        </div>

        {/* Live Athlete App Preview */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Eye size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '16px', fontWeight: 800 }}>Athlete Device Preview</h3>
          </div>

          <div
            style={{
              border: '2px dashed var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '20px',
              backgroundColor: 'var(--surface-hover)',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(204, 255, 0, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bell size={16} color="var(--primary)" />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 800, textTransform: 'uppercase' }}>
                  GYM'AGINE ANNOUNCEMENT
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Just now</div>
              </div>
            </div>

            <h4 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text)' }}>
              {title.trim() || 'Headline will appear here...'}
            </h4>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
              {body.trim() || 'Body message will appear here in the athlete feed and trigger an unread notification badge on the bell icon.'}
            </p>
          </div>
        </div>
      </div>

      {/* Broadcast History List */}
      <div
        style={{
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '20px',
        }}
      >
        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Published Bulletins ({announcements.length})</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {announcements.map((ann) => (
            <div
              key={ann.id}
              style={{
                padding: '16px',
                backgroundColor: 'var(--surface-hover)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '16px',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '15px', fontWeight: 800, marginBottom: '4px' }}>{ann.title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: '6px' }}>
                  {ann.body}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Published {new Date(ann.published_at).toLocaleString()}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => setEditingAnnouncement(ann)}
                  className="btn btn-outline"
                  style={{ padding: '6px 10px' }}
                  title="Edit Announcement"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => handleDelete(ann.id, ann.title)}
                  className="btn btn-outline"
                  style={{ padding: '6px 10px', color: 'var(--error)' }}
                  title="Delete Announcement"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Edit Announcement Modal */}
      {editingAnnouncement && (
        <div className="modal-overlay" onClick={() => setEditingAnnouncement(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Edit Broadcast Announcement</h3>
              <button onClick={() => setEditingAnnouncement(null)} className="btn-icon">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Headline *
                </label>
                <input
                  type="text"
                  required
                  value={editingAnnouncement.title}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, title: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Message Content *
                </label>
                <textarea
                  rows={5}
                  required
                  value={editingAnnouncement.body}
                  onChange={(e) => setEditingAnnouncement({ ...editingAnnouncement, body: e.target.value })}
                  className="input-field"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setEditingAnnouncement(null)} className="btn btn-outline" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, fontWeight: 800 }}>
                  Save & Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
