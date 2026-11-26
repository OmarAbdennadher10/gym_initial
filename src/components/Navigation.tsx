import React, { useState, useEffect } from 'react';
import {
  Home,
  Dumbbell,
  Activity,
  Calendar,
  User,
  Users,
  QrCode,
  Music,
  Award,
  TrendingUp,
  CreditCard,
  Bell,
  Sun,
  Moon,
  Globe,
  LogOut,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { GymLogo } from './GymLogo';
import { LocaleCode } from '../locales/translations';

interface NavigationProps {
  currentTab: string;
  onNavigate: (tab: string, extra?: any) => void;
  unreadCount?: number;
}

export const Navigation: React.FC<NavigationProps> = ({ currentTab, onNavigate, unreadCount = 0 }) => {
  const { theme, toggleTheme, locale, setLocale, t } = useTheme();
  const { profile, signOut, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const mainNavItems = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'machines', label: t.navMachines, icon: Dumbbell },
    { id: 'workouts', label: t.navWorkouts, icon: Activity },
    { id: 'classes', label: t.navClasses, icon: Calendar },
    { id: 'profile', label: t.profile, icon: User },
  ];

  const secondaryNavItems = [
    { id: 'occupancy', label: t.liveOccupancy, icon: Users },
    { id: 'checkin', label: t.receptionTurnstile, icon: QrCode },
    { id: 'playlist', label: t.jukeboxPlaylist, icon: Music },
    { id: 'badges', label: t.streaksAndBadges, icon: Award },
    { id: 'measurements', label: t.bodyMeasurements, icon: TrendingUp },
    { id: 'membership', label: t.membership, icon: CreditCard },
  ];

  const handleMobileNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top sticky header */}
      <header className="top-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Mobile hamburger menu button */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="btn-icon mobile-menu-toggle"
            style={{ width: '36px', height: '36px' }}
            title="Open Menu"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>

          <div className="top-header-brand" style={{ cursor: 'pointer' }} onClick={() => onNavigate('home')}>
            <GymLogo size={34} compact={true} />
          </div>
        </div>

        <div className="top-header-actions">
          {/* Language selector */}
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as LocaleCode)}
              className="form-select pill-select"
              title="Select Language"
              aria-label="Select Language"
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="ar">العربية</option>
            </select>
          </div>

          {/* Theme switcher */}
          <button
            onClick={toggleTheme}
            className="btn-icon"
            style={{ width: '36px', height: '36px' }}
            title={theme === 'dark' ? t.light : t.dark}
          >
            {theme === 'dark' ? <Sun size={18} color="var(--primary)" /> : <Moon size={18} />}
          </button>

          {/* Announcements notification bell */}
          <button
            onClick={() => onNavigate('announcements')}
            className="btn-icon"
            style={{ width: '36px', height: '36px', position: 'relative' }}
            title={t.announcements}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  width: '16px',
                  height: '16px',
                  backgroundColor: 'var(--error)',
                  color: 'white',
                  borderRadius: '50%',
                  fontSize: '10px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {/* Admin Portal Quick Access - Strictly Visible ONLY to Admin */}
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className="btn-icon"
              style={{
                width: '36px',
                height: '36px',
                color: 'var(--primary)',
                backgroundColor: 'rgba(204, 255, 0, 0.08)',
                border: '1px solid rgba(204, 255, 0, 0.3)',
              }}
              title="Open Admin Portal"
              aria-label="Open Admin Portal"
            >
              <Shield size={18} />
            </button>
          )}
        </div>
      </header>

      {/* Slide-out Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="mobile-drawer-overlay"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-header">
              <GymLogo size={38} />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="btn-icon"
                style={{ width: '36px', height: '36px' }}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Profile Bar */}
            <div
              className="mobile-drawer-profile"
              onClick={() => handleMobileNavClick('profile')}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--surface-hover)',
                  border: '1.5px solid var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <User size={20} color="var(--primary)" />
                )}
              </div>
              <div style={{ overflow: 'hidden', minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {profile?.full_name || 'Athlete'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {profile?.role || 'Member'} • View Profile
                </div>
              </div>
            </div>

            {/* Navigation Sections */}
            <div className="mobile-drawer-nav">
              <div className="drawer-section-title">Main Menu</div>
              {mainNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <div
                    key={item.id}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => handleMobileNavClick(item.id)}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                  </div>
                );
              })}

              <div className="drawer-section-title">Club Features</div>
              {secondaryNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <div
                    key={item.id}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => handleMobileNavClick(item.id)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                );
              })}

              <div
                className={`nav-link ${currentTab === 'announcements' ? 'active' : ''}`}
                onClick={() => handleMobileNavClick('announcements')}
                style={{ position: 'relative' }}
              >
                <Bell size={18} />
                <span>{t.announcements}</span>
                {unreadCount > 0 && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      backgroundColor: 'var(--error)',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '10px',
                      fontSize: '11px',
                      fontWeight: 800,
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </div>

              {/* Admin Portal in Drawer (ONLY for authorized administrator) */}
              {isAdmin && (
                <div
                  className={`nav-link ${currentTab === 'admin' ? 'active' : ''}`}
                  onClick={() => handleMobileNavClick('admin')}
                  style={{
                    color: 'var(--primary)',
                    fontWeight: 800,
                    marginTop: '10px',
                    backgroundColor: 'rgba(204, 255, 0, 0.06)',
                    border: '1px solid rgba(204, 255, 0, 0.3)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <Shield size={18} color="var(--primary)" />
                  <span>Admin Portal</span>
                </div>
              )}
            </div>

            {/* Drawer Sign Out */}
            <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)' }}>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                }}
                className="btn btn-outline"
                style={{ width: '100%', color: 'var(--error)', borderColor: 'rgba(229, 56, 75, 0.4)' }}
              >
                <LogOut size={16} />
                <span>{t.signOut}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="desktop-sidebar">
        <div className="sidebar-brand" style={{ cursor: 'pointer' }} onClick={() => onNavigate('home')}>
          <GymLogo size={46} />
        </div>

        <nav className="sidebar-nav">
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)', padding: '6px 14px' }}>
            Main Menu
          </div>
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <div
                key={item.id}
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </div>
            );
          })}

          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)', padding: '16px 14px 6px' }}>
            Club Features
          </div>
          {secondaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <div
                key={item.id}
                className={`nav-link ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </div>
            );
          })}

          {/* Admin Portal in Desktop Sidebar (ONLY for authorized administrator) */}
          {isAdmin && (
            <div style={{ marginTop: '16px', padding: '0 4px' }}>
              <button
                onClick={() => onNavigate('admin')}
                className={`btn btn-outline ${currentTab === 'admin' ? 'active' : ''}`}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: '10px',
                  padding: '9px 12px',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  color: 'var(--primary)',
                  borderColor: 'rgba(204, 255, 0, 0.35)',
                  backgroundColor: 'rgba(204, 255, 0, 0.06)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <Shield size={16} color="var(--primary)" />
                <span>Admin Portal</span>
              </button>
            </div>
          )}
        </nav>

        {/* User bar at bottom of sidebar */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', overflow: 'hidden' }}
            onClick={() => onNavigate('profile')}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: 'var(--surface-hover)',
                border: '1.5px solid var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <User size={20} color="var(--primary)" />
              )}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '13.5px', fontWeight: 700, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {profile?.full_name || 'Athlete'}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {profile?.role || 'Member'}
              </div>
            </div>
          </div>

          <button
            onClick={() => signOut()}
            className="btn-icon"
            style={{ width: '32px', height: '32px' }}
            title={t.signOut}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <div
              key={item.id}
              className={`bottom-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </nav>
    </>
  );
};
