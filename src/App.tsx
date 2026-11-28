import { isUserBirthday } from './lib/birthday';
import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth, ADMIN_EMAIL } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Navigation } from './components/Navigation';
import { GymLogo } from './components/GymLogo';
import { supabase } from './lib/supabase';

// Pages
import { AuthScreens } from './pages/AuthScreens';
import { HomeDashboard } from './pages/HomeDashboard';
import { MachinesScreen } from './pages/MachinesScreen';
import { WorkoutsHomeScreen } from './pages/WorkoutsHomeScreen';
import { ActiveWorkoutScreen } from './pages/ActiveWorkoutScreen';
import { PlanBuilderScreen } from './pages/PlanBuilderScreen';
import { ExerciseProgressChartScreen } from './pages/ExerciseProgressChartScreen';
import { ClassesScreen } from './pages/ClassesScreen';
import { OccupancyScreen } from './pages/OccupancyScreen';
import { CheckinScannerScreen } from './pages/CheckinScannerScreen';
import { PlaylistScreen } from './pages/PlaylistScreen';
import { BadgesScreen } from './pages/BadgesScreen';
import { MeasurementsScreen } from './pages/MeasurementsScreen';
import { ProfileScreen } from './pages/ProfileScreen';
import { MembershipScreen } from './pages/MembershipScreen';
import { PaymentHistoryScreen } from './pages/PaymentHistoryScreen';
import { AnnouncementsScreen } from './pages/AnnouncementsScreen';

// Admin Portal
import { AdminProvider } from './admin/context/AdminContext';
import { AdminLayout } from './admin/AdminLayout';

import { ShieldAlert } from 'lucide-react';
import { InstallPwaPrompt } from './components/InstallPwaPrompt';

const MainShell: React.FC = () => {
  const { user, loading, isAdmin, profile } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [routeExtra, setRouteExtra] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Check unread announcements
  const refreshUnreadAnnouncements = async () => {
    try {
      const { data } = await supabase.from('announcements').select('id');
      if (data) {
        const stored = localStorage.getItem(user ? `gym_read_announcements_${user.id}` : 'gym_read_announcements_guest');
        const readIds: string[] = stored ? JSON.parse(stored) : [];
        let unread = data.filter((a) => !readIds.includes(a.id)).length;
        if (isUserBirthday(profile?.birth_date)) {
          const todayStr = new Date().toISOString().substring(0, 10);
          const bdayRead = localStorage.getItem(`gym_bday_notif_read_${user?.id}_${todayStr}`);
          if (!bdayRead) {
            unread += 1;
          }
        }
        setUnreadCount(unread);
      }
    } catch (_) {}
  };

  useEffect(() => {
    refreshUnreadAnnouncements();
    const channel = supabase
      .channel('app_announcements_badge')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
        refreshUnreadAnnouncements();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentTab]);

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#admin' || window.location.search.includes('admin')) {
        setCurrentTab('admin');
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const navigateTo = (tab: string, extra?: any) => {
    if (tab === 'admin') {
      window.location.hash = 'admin';
    } else if (currentTab === 'admin') {
      window.location.hash = '';
    }
    setCurrentTab(tab);
    setRouteExtra(extra || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg)',
          gap: '16px',
        }}
      >
        <GymLogo size={64} />
        <div className="spinner" />
      </div>
    );
  }

  if (!user) {
    return <AuthScreens />;
  }

  // Dedicated full-screen executive Admin Portal (Restricted to Authorized Admin)
  if (currentTab === 'admin') {
    if (!isAdmin) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--bg)',
            color: 'var(--text)',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '2px solid rgba(239, 68, 68, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px',
            }}
          >
            <ShieldAlert size={38} color="#ef4444" />
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '8px' }}>
            Access Restricted
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', maxWidth: '440px', lineHeight: 1.5, marginBottom: '24px' }}>
            The Gym Command Center is restricted strictly to the designated administrator account (<strong style={{ color: 'var(--text)' }}>{ADMIN_EMAIL}</strong>). Your current athlete account ({profile?.full_name || user?.email || 'Member'}) does not have administrative privileges.
          </p>
          <button
            onClick={() => navigateTo('home')}
            className="btn btn-primary"
            style={{ padding: '12px 28px', fontWeight: 800, fontSize: '14px' }}
          >
            Return to Athlete Dashboard
          </button>
        </div>
      );
    }

    return (
      <AdminProvider>
        <AdminLayout onExitAdmin={() => navigateTo('home')} />
      </AdminProvider>
    );
  }

  const renderCurrentPage = () => {
    switch (currentTab) {
      case 'home':
        return <HomeDashboard onNavigate={navigateTo} />;
      case 'machines':
        return <MachinesScreen />;
      case 'workouts':
        return <WorkoutsHomeScreen onNavigate={navigateTo} />;
      case 'workouts/active':
        return (
          <ActiveWorkoutScreen
            onNavigate={navigateTo}
            initialPlan={routeExtra?.plan}
            initialDayIndex={routeExtra?.dayIndex}
            repeatSession={routeExtra?.repeatSession}
            isFreestyle={routeExtra?.isFreestyle}
          />
        );
      case 'workouts/plan-builder':
        return <PlanBuilderScreen onNavigate={navigateTo} existingPlan={routeExtra?.plan} />;
      case 'workouts/charts':
        return (
          <ExerciseProgressChartScreen
            exerciseId={routeExtra?.exerciseId || ''}
            exerciseName={routeExtra?.exerciseName}
            onNavigate={navigateTo}
          />
        );
      case 'classes':
        return <ClassesScreen />;
      case 'occupancy':
        return <OccupancyScreen onNavigate={navigateTo} />;
      case 'checkin':
        return <CheckinScannerScreen onNavigate={navigateTo} />;
      case 'playlist':
        return <PlaylistScreen onNavigate={navigateTo} />;
      case 'badges':
        return <BadgesScreen onNavigate={navigateTo} />;
      case 'measurements':
        return <MeasurementsScreen onNavigate={navigateTo} />;
      case 'profile':
        return <ProfileScreen onNavigate={navigateTo} />;
      case 'membership':
        return <MembershipScreen onNavigate={navigateTo} />;
      case 'membership/payments':
        return <PaymentHistoryScreen onNavigate={navigateTo} />;
      case 'announcements':
        return (
          <AnnouncementsScreen
            onNavigate={navigateTo}
            onAnnouncementsRead={refreshUnreadAnnouncements}
          />
        );
      default:
        return <HomeDashboard onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="app-layout">
      <Navigation currentTab={currentTab} onNavigate={navigateTo} unreadCount={unreadCount} />
      <main className="main-content">{renderCurrentPage()}</main>
      <InstallPwaPrompt />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
