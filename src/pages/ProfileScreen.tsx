import { isUserBirthday, getBirthdayMotivationalQuote, triggerBirthdayConfetti } from '../lib/birthday';
import { BirthdayModal } from '../components/BirthdayModal';
import { Cake, PartyPopper, Scale, Ruler } from 'lucide-react';
import React, { useState } from 'react';
import {
  User,
  Camera,
  Calendar,
  CreditCard,
  History,
  Award,
  Globe,
  Sun,
  Moon,
  LogOut,
  Edit2,
  Check,
  X,
  Phone,
  Flame,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LocaleCode } from '../locales/translations';

interface ProfileScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigate }) => {
  const { user, profile, updateProfile, uploadAvatar, signOut } = useAuth();
  const { theme, toggleTheme, locale, setLocale, t } = useTheme();

  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [heightCm, setHeightCm] = useState(profile?.height_cm?.toString() || '');
  const [weightKg, setWeightKg] = useState(profile?.weight_kg?.toString() || '');
  const [birthDate, setBirthDate] = useState(profile?.birth_date || '');
  const [goal, setGoal] = useState(profile?.goal || 'maintain');
  const [savingProfile, setSavingProfile] = useState(false);
  const [showBirthdayModal, setShowBirthdayModal] = useState(false);

  const isBirthday = isUserBirthday(profile?.birth_date);
  const birthdayQuote = getBirthdayMotivationalQuote(user?.id);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const { error } = await uploadAvatar(file);
      if (error) alert('Failed to upload avatar: ' + error.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        birth_date: birthDate.trim() || null,
        height_cm: heightCm ? parseFloat(heightCm) : null,
        weight_kg: weightKg ? parseFloat(weightKg) : null,
        goal: goal as any,
      });
      setShowEditModal(false);
    } catch (err: any) {
      alert(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      {/* Profile Header Card */}
      <div
        className="card"
        style={{
          padding: '32px 24px',
          textAlign: 'center',
          background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.08), var(--surface))',
          borderColor: 'rgba(204, 255, 0, 0.25)',
          marginBottom: '24px',
          position: 'relative',
        }}
      >
        <button
          onClick={() => {
            setFullName(profile?.full_name || '');
            setPhone(profile?.phone || '');
            setHeightCm(profile?.height_cm?.toString() || '');
            setWeightKg(profile?.weight_kg?.toString() || '');
            setBirthDate(profile?.birth_date || '');
            setGoal(profile?.goal || 'maintain');
            setShowEditModal(true);
          }}
          className="btn-icon"
          style={{ position: 'absolute', top: '16px', right: '16px' }}
          title={t.editProfile}
        >
          <Edit2 size={16} />
        </button>

        {/* Avatar with Camera upload trigger */}
        <div style={{ position: 'relative', width: '96px', height: '96px', margin: '0 auto 16px' }}>
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              border: '3px solid var(--primary)',
              backgroundColor: 'var(--surface-hover)',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <User size={48} color="var(--primary)" />
            )}
          </div>

          <label
            htmlFor="avatar-upload"
            style={{
              position: 'absolute',
              bottom: '0',
              right: '0',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg)',
              cursor: 'pointer',
            }}
            title="Upload photo"
          >
            {uploadingAvatar ? <div className="spinner" style={{ width: '16px', height: '16px' }} /> : <Camera size={16} />}
          </label>
          <input
            id="avatar-upload"
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleAvatarChange}
          />
        </div>

        <h2 style={{ fontSize: '24px', fontWeight: 900 }}>{profile?.full_name || 'GYM Athlete'}</h2>
        <div style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginTop: '2px' }}>
          {user?.email}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: '10px' }}>
          <span className="status-badge available" style={{ fontSize: '11px', textTransform: 'capitalize' }}>
            {profile?.role || 'Member'}
          </span>
          {profile?.goal && (
            <span
              style={{
                backgroundColor: 'rgba(201, 138, 27, 0.15)',
                color: 'var(--secondary)',
                padding: '4px 10px',
                borderRadius: '16px',
                fontSize: '11px',
                fontWeight: 800,
                textTransform: 'capitalize',
              }}
            >
              Goal: {profile.goal.replace('_', ' ')}
            </span>
          )}
        </div>

        {/* Physical Metrics Display */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          {profile?.height_cm && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Ruler size={14} color="var(--primary)" />
              <span style={{ fontWeight: 600 }}>{profile.height_cm} cm</span>
            </div>
          )}
          {profile?.weight_kg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Scale size={14} color="var(--primary)" />
              <span style={{ fontWeight: 600 }}>{profile.weight_kg} kg</span>
            </div>
          )}
        </div>

        {/* Date of Birth Display */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <Cake size={15} color="var(--primary)" />
          <span>Birthday: {profile?.birth_date ? profile.birth_date : 'Not set'}</span>
          {isBirthday && (
            <span className="status-badge available" style={{ fontSize: '10.5px', fontWeight: 800 }}>
              🎂 Birthday Today!
            </span>
          )}
          <button
            onClick={() => {
              triggerBirthdayConfetti();
              setShowBirthdayModal(true);
            }}
            className="btn btn-outline"
            style={{ padding: '3px 10px', fontSize: '11px', fontWeight: 800, marginLeft: '6px' }}
            title="Preview Birthday Celebration"
          >
            <PartyPopper size={12} style={{ marginRight: '4px' }} />
            {isBirthday ? 'Celebrate 🎊' : 'Preview Greeting'}
          </button>
        </div>
      </div>

      {/* Membership Card Shortcut */}
      <div
        className="card card-interactive"
        onClick={() => onNavigate('membership')}
        style={{
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: 'rgba(204, 255, 0, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
              flexShrink: 0,
            }}
          >
            <CreditCard size={20} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '16px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.membership}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Manage active membership plan & renewal
            </div>
          </div>
        </div>
        <span className="status-badge active" style={{ fontSize: '11px', flexShrink: 0 }}>Active</span>
      </div>

      {/* Payment History Shortcut */}
      <div
        className="card card-interactive"
        onClick={() => onNavigate('membership/payments')}
        style={{
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: 'rgba(201, 138, 27, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--secondary)',
              flexShrink: 0,
            }}
          >
            <History size={20} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '16px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.paymentHistory}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              View transaction invoices & payment receipts
            </div>
          </div>
        </div>
      </div>

      {/* Preferences Section: Language & Theme */}
      <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '16px' }}>App Settings</h3>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Globe size={18} color="var(--primary)" />
            <span style={{ fontWeight: 700, fontSize: '14.5px' }}>{t.language}</span>
          </div>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            className="form-select"
            style={{ width: 'auto', padding: '6px 36px 6px 14px', fontSize: '13px', minHeight: '36px' }}
          >
            <option value="en">English (EN)</option>
            <option value="fr">Français (FR)</option>
            <option value="ar">العربية (AR)</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {theme === 'dark' ? <Moon size={18} color="var(--primary)" /> : <Sun size={18} color="var(--secondary)" />}
            <span style={{ fontWeight: 700, fontSize: '14.5px' }}>{t.themeMode}</span>
          </div>
          <button
            onClick={toggleTheme}
            className="btn btn-outline"
            style={{ padding: '6px 14px', fontSize: '13px' }}
          >
            {theme === 'dark' ? t.dark : t.light}
          </button>
        </div>
      </div>

      {/* Sign Out CTA */}
      <button
        onClick={() => signOut()}
        className="btn btn-outline"
        style={{ width: '100%', padding: '14px', color: 'var(--error)', borderColor: 'rgba(229, 56, 75, 0.4)' }}
      >
        <LogOut size={18} />
        <span>{t.signOut}</span>
      </button>

      {/* Birthday Celebration Modal */}
      <BirthdayModal
        isOpen={showBirthdayModal}
        onClose={() => setShowBirthdayModal(false)}
        userName={profile?.full_name ? profile.full_name.split(' ')[0] : 'Athlete'}
        quote={birthdayQuote}
        onStartWorkout={() => onNavigate('workouts/active')}
      />

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 900 }}>{t.editProfile}</h3>
              <button onClick={() => setShowEditModal(false)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">{t.fullName}</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t.phone}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+216 ..."
                  className="form-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">{t.height}</label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="180"
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t.weight} (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="75.0"
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth (YYYY-MM-DD)</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t.fitnessGoal}</label>
                <select
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as any)}
                  className="form-select"
                >
                  <option value="lose_fat">{t.loseFat}</option>
                  <option value="build_muscle">{t.buildMuscle}</option>
                  <option value="maintain">{t.maintainWeight}</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-outline"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn btn-primary"
                >
                  <Check size={16} />
                  <span>{savingProfile ? t.loading : t.save}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
