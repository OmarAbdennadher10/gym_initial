import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  Calendar,
  Radio,
  Music,
  Bell,
  CreditCard,
  LogOut,
  ArrowLeft,
  Sun,
  Moon,
  Menu,
  X,
  Shield,
  Activity,
  Database,
  ExternalLink,
} from 'lucide-react';
import { GymLogo } from '../components/GymLogo';
import { useTheme } from '../context/ThemeContext';
import { useAdmin } from './context/AdminContext';
import { AdminTab } from './types';

// Admin Subpages
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminMembers } from './pages/AdminMembers';
import { AdminMachines } from './pages/AdminMachines';
import { AdminClasses } from './pages/AdminClasses';
import { AdminOccupancy } from './pages/AdminOccupancy';
import { AdminPlaylist } from './pages/AdminPlaylist';
import { AdminAnnouncements } from './pages/AdminAnnouncements';
import { AdminMemberships } from './pages/AdminMemberships';

interface AdminLayoutProps {
  onExitAdmin: () => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ onExitAdmin }) => {
  const { theme, toggleTheme } = useTheme();
  const { currentOccupancy, maxCapacity, isRealtimeConnected } = useAdmin();
  const [currentTab, setCurrentTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
    { id: 'members', label: 'Athletes & Members', icon: Users },
    { id: 'machines', label: 'Equipment & Racks', icon: Dumbbell },
    { id: 'classes', label: 'Studio Schedule', icon: Calendar },
    { id: 'occupancy', label: 'Turnstile & Capacity', icon: Radio },
    { id: 'playlist', label: 'Jukebox Console', icon: Music },
    { id: 'announcements', label: 'Broadcast Bulletins', icon: Bell },
    { id: 'memberships', label: 'Pricing Plans', icon: CreditCard },
  ];

  const handleNavClick = (tab: AdminTab) => {
    setCurrentTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActiveTab = () => {
    switch (currentTab) {
      case 'overview':
        return <AdminDashboard onNavigate={handleNavClick} />;
      case 'members':
        return <AdminMembers />;
      case 'machines':
        return <AdminMachines />;
      case 'classes':
        return <AdminClasses />;
      case 'occupancy':
        return <AdminOccupancy />;
      case 'playlist':
        return <AdminPlaylist />;
      case 'announcements':
        return <AdminAnnouncements />;
      case 'memberships':
        return <AdminMemberships />;
      default:
        return <AdminDashboard onNavigate={handleNavClick} />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      {/* Top Admin Header */}
      <header className="admin-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="btn-icon mobile-menu-toggle"
            style={{ width: '36px', height: '36px' }}
            title="Open Admin Navigation"
          >
            <Menu size={20} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} onClick={() => setCurrentTab('overview')}>
            <GymLogo size={32} compact={true} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontWeight: 900, fontSize: '16px', letterSpacing: '0.5px' }}>GYM CENTER</span>
              <span
                style={{
                  backgroundColor: 'var(--primary)',
                  color: '#000',
                  fontSize: '10.5px',
                  fontWeight: 900,
                  padding: '2px 7px',
                  borderRadius: '4px',
                  letterSpacing: '0.5px',
                }}
              >
                ADMIN
              </span>
            </div>
          </div>
        </div>

        {/* Live Occupancy Ticker + Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Realtime Live Indicator Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              backgroundColor: isRealtimeConnected ? 'rgba(34, 197, 94, 0.12)' : 'rgba(234, 179, 8, 0.12)',
              borderRadius: '20px',
              border: '1px solid ' + (isRealtimeConnected ? 'rgba(34, 197, 94, 0.3)' : 'rgba(234, 179, 8, 0.3)'),
              fontSize: '11px',
              fontWeight: 800,
              color: isRealtimeConnected ? '#22c55e' : '#eab308',
            }}
            title={isRealtimeConnected ? 'PostgreSQL Realtime Stream Active' : 'Connecting to Supabase Realtime...'}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: isRealtimeConnected ? '#22c55e' : '#eab308',
                boxShadow: isRealtimeConnected ? '0 0 8px #22c55e' : '0 0 8px #eab308',
              }}
            />
            <span className="hide-on-mobile">{isRealtimeConnected ? 'REALTIME LIVE' : 'SYNCING...'}</span>
          </div>

          {/* Live Floor Badge */}
          <div
            onClick={() => handleNavClick('occupancy')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              backgroundColor: 'var(--surface-hover)',
              borderRadius: '20px',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 800,
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary)',
                boxShadow: '0 0 8px var(--primary)',
              }}
            />
            <span>{currentOccupancy} / {maxCapacity}<span className="hide-on-compact"> FLOOR</span></span>
          </div>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="btn-icon"
            style={{ width: '36px', height: '36px' }}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={17} color="var(--primary)" /> : <Moon size={17} />}
          </button>

          {/* Return to Member App CTA */}
          <button
            onClick={onExitAdmin}
            className="btn btn-outline"
            style={{
              padding: '7px 14px',
              fontSize: '12.5px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              borderColor: 'var(--border-subtle)',
            }}
            title="Switch back to standard Athlete user view"
          >
            <ArrowLeft size={14} />
            <span className="hide-on-mobile">Exit to Athlete App</span>
          </button>
        </div>
      </header>

      {/* Main Admin Body */}
      <div style={{ display: 'flex', flex: 1 }}>
        {/* Desktop Admin Sidebar */}
        <aside className="admin-sidebar">
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', padding: '0 12px 6px' }}>
            Operations & Control
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <div
                  key={item.id}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id as AdminTab)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '13.5px',
                    backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                    color: isActive ? '#000' : 'var(--text)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={18} color={isActive ? '#000' : 'inherit'} />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>

          {/* Database Info Pill */}
          <div
            style={{
              marginTop: 'auto',
              padding: '12px',
              backgroundColor: 'var(--surface-hover)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: isRealtimeConnected ? '#22c55e' : 'var(--primary)' }}>
              <Database size={13} />
              <span>{isRealtimeConnected ? 'REALTIME STREAM: LIVE' : 'SUPABASE CONNECTING'}</span>
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
              PostgreSQL • 11 Channels
            </div>
          </div>
        </aside>

        {/* Mobile Slide-out Drawer */}
        {mobileMenuOpen && (
          <div className="mobile-drawer-overlay" onClick={() => setMobileMenuOpen(false)}>
            <div className="mobile-drawer" onClick={(e) => e.stopPropagation()} style={{ width: '280px' }}>
              <div className="mobile-drawer-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <GymLogo size={32} compact={true} />
                  <span style={{ fontWeight: 900, fontSize: '16px' }}>ADMIN PORTAL</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="btn-icon">
                  <X size={18} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '16px 0' }}>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`nav-link ${isActive ? 'active' : ''}`}
                      onClick={() => handleNavClick(item.id as AdminTab)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px 16px',
                        fontWeight: 700,
                        fontSize: '14px',
                        backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                        color: isActive ? '#000' : 'var(--text)',
                      }}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExitAdmin();
                  }}
                  className="btn btn-outline"
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <ArrowLeft size={16} />
                  <span>Exit to Athlete App</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Pane */}
        <main className="admin-main">
          {renderActiveTab()}
        </main>
      </div>
    </div>
  );
};
