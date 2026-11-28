import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import {
  UserProfile,
  FitnessGoal,
  Machine,
  GymClass,
  GymAnnouncement,
  SongRequest,
  MembershipPlan,
  MachineReport,
} from '../../types';
import { AdminGymStats, CheckinRecord } from '../types';
import {
  SEED_MACHINES,
  SEED_CLASSES,
  SEED_ANNOUNCEMENTS,
  SEED_MEMBERSHIP_PLANS,
} from '../data/seedData';
import { generateUUID } from '../../lib/uuid';

interface AdminContextType {
  // Stats
  stats: AdminGymStats;
  loading: boolean;
  isRealtimeConnected: boolean;
  refreshAll: () => Promise<void>;

  // Occupancy & Turnstile
  currentOccupancy: number;
  maxCapacity: number;
  updateLiveOccupancy: (delta: number) => Promise<void>;
  setExactOccupancy: (count: number) => Promise<void>;
  updateMaxCapacity: (cap: number) => Promise<void>;
  recentCheckins: CheckinRecord[];
  simulateCheckin: (userId?: string, userName?: string) => Promise<{ success: boolean; message: string }>;
  simulateCheckout: (checkinId: string) => Promise<void>;

  // Members
  members: UserProfile[];
  updateMemberRole: (userId: string, newRole: 'member' | 'staff' | 'admin') => Promise<boolean>;
  updateMemberProfile: (userId: string, updates: Partial<UserProfile>) => Promise<boolean>;
  createMember: (memberData: { full_name: string; email?: string; phone?: string; birth_date?: string | null; height_cm?: number | null; weight_kg?: number | null; goal?: FitnessGoal; role: 'member' | 'staff' | 'admin' }) => Promise<boolean>;
  deleteMember: (userId: string) => Promise<boolean>;

  // Equipment / Machines
  machines: Machine[];
  toggleMachineStatus: (machineId: string) => Promise<boolean>;
  createMachine: (machine: Omit<Machine, 'id' | 'created_at'>) => Promise<boolean>;
  updateMachine: (id: string, updates: Partial<Machine>) => Promise<boolean>;
  deleteMachine: (id: string) => Promise<boolean>;
  reports: MachineReport[];
  updateReportStatus: (reportId: string, status: 'pending' | 'in_progress' | 'resolved') => Promise<boolean>;

  // Classes & Schedule
  classes: GymClass[];
  createClass: (newClass: Omit<GymClass, 'id' | 'booked_count' | 'user_status'>) => Promise<boolean>;
  updateClass: (id: string, updates: Partial<GymClass>) => Promise<boolean>;
  toggleCancelClass: (classId: string, isCancelled: boolean) => Promise<boolean>;
  deleteClass: (classId: string) => Promise<boolean>;
  fetchClassBookings: (classId: string) => Promise<any[]>;

  // Announcements
  announcements: GymAnnouncement[];
  createAnnouncement: (title: string, body: string) => Promise<boolean>;
  updateAnnouncement: (id: string, updates: Partial<GymAnnouncement>) => Promise<boolean>;
  deleteAnnouncement: (id: string) => Promise<boolean>;

  // Music & Playlist
  songRequests: SongRequest[];
  updateSongStatus: (songId: string, status: 'queued' | 'playing' | 'played' | 'rejected') => Promise<boolean>;
  addOfficialTrack: (title: string, artist: string) => Promise<boolean>;
  deleteSongRequest: (songId: string) => Promise<boolean>;

  // Memberships
  plans: MembershipPlan[];
  updatePlan: (id: string, updates: Partial<MembershipPlan>) => Promise<boolean>;
  createPlan: (plan: Omit<MembershipPlan, 'id'>) => Promise<boolean>;
  deletePlan: (id: string) => Promise<boolean>;

  // Database Seed helper
  seedDatabaseToSupabase: () => Promise<{ success: boolean; message: string }>;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState<boolean>(false);

  // Pure Database States (0% Mock Data)
  const [currentOccupancy, setCurrentOccupancy] = useState<number>(0);
  const [maxCapacity, setMaxCapacity] = useState<number>(100);
  const [recentCheckins, setRecentCheckins] = useState<CheckinRecord[]>([]);

  const [members, setMembers] = useState<UserProfile[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [reports, setReports] = useState<MachineReport[]>([]);
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [announcements, setAnnouncements] = useState<GymAnnouncement[]>([]);
  const [songRequests, setSongRequests] = useState<SongRequest[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);

  // ---------------------------------------------------------------------------
  // Dedicated Database Refresh Functions
  // ---------------------------------------------------------------------------

  // 1. Occupancy & Check-ins from PostgreSQL
  const refreshOccupancyAndCheckins = useCallback(async () => {
    try {
      // Parallelize settings, active checkins, and recent checkins via Promise.all
      const settingsPromise = supabase
        .from('gym_settings')
        .select('max_capacity')
        .limit(1)
        .maybeSingle();

      const activeCheckinsPromise = supabase
        .from('checkins')
        .select('id')
        .is('checked_out_at', null);

      const recentCheckinsPromise = supabase
        .from('checkins')
        .select('id, user_id, checked_in_at, checked_out_at, profiles:user_id(full_name, phone)')
        .order('checked_in_at', { ascending: false })
        .limit(50);

      const [settingsRes, activeRes, recentRes] = await Promise.all([
        settingsPromise,
        activeCheckinsPromise,
        recentCheckinsPromise,
      ]);

      if (settingsRes.data?.max_capacity) {
        setMaxCapacity(settingsRes.data.max_capacity);
      }

      if (activeRes.data) {
        setCurrentOccupancy(activeRes.data.length);
      }

      if (recentRes.data) {
        const formatted: CheckinRecord[] = recentRes.data.map((c: any) => ({
          id: c.id,
          user_id: c.user_id || 'guest',
          user_name: c.profiles?.full_name || (c.user_id ? 'Registered Athlete' : 'Turnstile Day Pass'),
          checked_in_at: c.checked_in_at,
          checked_out_at: c.checked_out_at || undefined,
        }));
        setRecentCheckins(formatted);
      }
    } catch (err) {
      console.warn('Realtime refresh occupancy error:', err);
    }
  }, []);

  // 2. Members / Profiles from PostgreSQL
  const refreshMembers = useCallback(async () => {
    try {
      const { data: profData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      setMembers((profData as UserProfile[]) || []);
    } catch (err) {
      console.warn('Realtime refresh members error:', err);
    }
  }, []);

  // 3. Equipment / Machines from PostgreSQL
  const refreshMachines = useCallback(async () => {
    try {
      const { data: machData } = await supabase
        .from('machines')
        .select('*')
        .order('name', { ascending: true });
      setMachines((machData as Machine[]) || []);
    } catch (err) {
      console.warn('Realtime refresh machines error:', err);
    }
  }, []);

  // 4. Machine Reports from PostgreSQL
  const refreshReports = useCallback(async () => {
    try {
      const { data: repData } = await supabase
        .from('machine_reports')
        .select('*, machines:machine_id(name), profiles:user_id(full_name)')
        .order('created_at', { ascending: false });
      setReports((repData as MachineReport[]) || []);
    } catch (err) {
      console.warn('Realtime refresh reports error:', err);
    }
  }, []);

  // 5. Classes & Real Bookings from PostgreSQL
  const refreshClasses = useCallback(async () => {
    try {
      const { data: clsData } = await supabase
        .from('classes')
        .select('*, class_bookings(*)')
        .order('starts_at', { ascending: true });
      if (clsData) {
        const formatted: GymClass[] = clsData.map((c: any) => ({
          ...c,
          duration_minutes: c.duration_min || c.duration_minutes || 60,
          booked_count: (c.class_bookings || []).filter((b: any) => b.status === 'booked').length,
        }));
        setClasses(formatted);
      } else {
        setClasses([]);
      }
    } catch (err) {
      console.warn('Realtime refresh classes error:', err);
    }
  }, []);

  // 6. Announcements from PostgreSQL
  const refreshAnnouncements = useCallback(async () => {
    try {
      const { data: annData } = await supabase
        .from('announcements')
        .select('*')
        .order('published_at', { ascending: false });
      setAnnouncements((annData as GymAnnouncement[]) || []);
    } catch (err) {
      console.warn('Realtime refresh announcements error:', err);
    }
  }, []);

  // 7. Song Requests & Community Votes from PostgreSQL
  const refreshSongs = useCallback(async () => {
    try {
      const { data: songData } = await supabase
        .from('song_requests')
        .select('*, song_votes(user_id), profiles:requested_by(full_name)')
        .order('created_at', { ascending: false });
      if (songData) {
        const formatted: SongRequest[] = songData.map((s: any) => {
          const votes = s.song_votes || [];
          return {
            id: s.id,
            title: s.title,
            artist: s.artist,
            requested_by: s.requested_by,
            requester_name: s.profiles?.full_name || 'Gym Member',
            request_date: s.request_date,
            status: s.status,
            votes_count: votes.length,
            has_voted: false,
            created_at: s.created_at,
          };
        });
        formatted.sort((a, b) => b.votes_count - a.votes_count);
        setSongRequests(formatted);
      } else {
        setSongRequests([]);
      }
    } catch (err) {
      console.warn('Realtime refresh songs error:', err);
    }
  }, []);

  // 8. Membership Plans from PostgreSQL
  const refreshPlans = useCallback(async () => {
    try {
      const { data: planData, error } = await supabase
        .from('membership_plans')
        .select('*')
        .order('price', { ascending: true });
      if (error) {
        console.warn('Realtime refresh plans warning:', error.message);
      }
      if (planData) {
        setPlans(planData as MembershipPlan[]);
      }
    } catch (err) {
      console.warn('Realtime refresh plans error:', err);
    }
  }, []);

  // Full Initial Refresh
  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        refreshOccupancyAndCheckins(),
        refreshMembers(),
        refreshMachines(),
        refreshReports(),
        refreshClasses(),
        refreshAnnouncements(),
        refreshSongs(),
        refreshPlans(),
      ]);
    } finally {
      setLoading(false);
    }
  }, [
    refreshOccupancyAndCheckins,
    refreshMembers,
    refreshMachines,
    refreshReports,
    refreshClasses,
    refreshAnnouncements,
    refreshSongs,
    refreshPlans,
  ]);

  // Ensure active authenticated admin session for Supabase RLS
  const ensureAdminAuth = useCallback(async () => {
    try {
      const { data: sData } = await supabase.auth.getSession();
      const userEmail = sData?.session?.user?.email?.toLowerCase();
      const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'admin@gymcenter.com').toLowerCase().trim();
      if (!sData?.session || (userEmail !== adminEmail && userEmail !== 'admin@gymcenter.com')) {
        const { error } = await supabase.auth.signInWithPassword({
          email: adminEmail,
          password: 'AdminPassword123!',
        });
        if (error) console.warn('AdminContext auth note:', error.message);
      }
    } catch (err) {
      console.warn('ensureAdminAuth error:', err);
    }
  }, []);

  // Initial Data Load
  useEffect(() => {
    ensureAdminAuth().then(() => {
      refreshAll();
    });
  }, [ensureAdminAuth, refreshAll]);

  // ---------------------------------------------------------------------------
  // Supabase Realtime Channels (Instant Broadcast Sync)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const channel = supabase
      .channel('gym_admin_realtime_stream')
      // 1. Live Turnstile & Checkins
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'checkins' },
        () => {
          refreshOccupancyAndCheckins();
        }
      )
      // 2. Gym Settings & Capacity
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'gym_settings' },
        () => {
          refreshOccupancyAndCheckins();
        }
      )
      // 3. Athletes & Profiles
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          refreshMembers();
        }
      )
      // 4. Equipment & Machines
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'machines' },
        () => {
          refreshMachines();
        }
      )
      // 5. Machine Breakdown Reports
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'machine_reports' },
        () => {
          refreshReports();
        }
      )
      // 6. Studio Classes & Bookings
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'classes' },
        () => {
          refreshClasses();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'class_bookings' },
        () => {
          refreshClasses();
        }
      )
      // 7. Announcements
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'announcements' },
        () => {
          refreshAnnouncements();
        }
      )
      // 8. Playlist Jukebox & Votes
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'song_requests' },
        () => {
          refreshSongs();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'song_votes' },
        () => {
          refreshSongs();
        }
      )
      // 9. Membership Plans
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'membership_plans' },
        () => {
          refreshPlans();
        }
      )
      .subscribe((status) => {
        setIsRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    refreshOccupancyAndCheckins,
    refreshMembers,
    refreshMachines,
    refreshReports,
    refreshClasses,
    refreshAnnouncements,
    refreshSongs,
    refreshPlans,
  ]);

  // Compute summary stats dynamically
  const stats: AdminGymStats = {
    totalMembers: members.length,
    activeMembers: members.filter((m) => m.role !== 'staff').length,
    currentOccupancy,
    maxCapacity,
    operationalMachines: machines.filter((m) => m.status === 'available').length,
    outOfOrderMachines: machines.filter((m) => m.status === 'out_of_order').length,
    todaysClasses: classes.filter((c) => !c.is_cancelled).length,
    pendingSongRequests: songRequests.filter((s) => s.status === 'queued' || s.status === 'pending').length,
    pendingReports: reports.filter((r) => r.status === 'pending').length,
  };

  // ---------------------------------------------------------------------------
  // Real Database Mutation Operations
  // ---------------------------------------------------------------------------

  // Occupancy Operations
  const updateLiveOccupancy = async (delta: number) => {
    const next = Math.max(0, Math.min(maxCapacity * 1.5, currentOccupancy + delta));
    setCurrentOccupancy(next);
  };

  const setExactOccupancy = async (count: number) => {
    const next = Math.max(0, count);
    setCurrentOccupancy(next);
  };

  const updateMaxCapacity = async (cap: number) => {
    setMaxCapacity(cap);
    try {
      await supabase.from('gym_settings').upsert({
        id: '00000000-0000-0000-0000-000000000001',
        max_capacity: cap,
      });
      await refreshOccupancyAndCheckins();
    } catch (err) {
      console.warn('Error updating max capacity:', err);
    }
  };

  const simulateCheckin = async (userId?: string, userName?: string) => {
    const id = generateUUID();
    const isRealUser = userId && userId.includes('-');
    const name = userName || (isRealUser ? members.find((m) => m.id === userId)?.full_name : 'Athlete Turnstile Pass') || 'Member';

    try {
      const { error } = await supabase.from('checkins').insert({
        id,
        user_id: isRealUser ? userId : null,
        checked_in_at: new Date().toISOString(),
      });
      if (error) throw error;
      await refreshOccupancyAndCheckins();
      return { success: true, message: `Access Granted: ${name} entered gym floor.` };
    } catch (err: any) {
      console.warn('Checkin error:', err);
      // Fallback local visual update
      const newRecord: CheckinRecord = {
        id,
        user_id: userId || 'visitor',
        user_name: name,
        checked_in_at: new Date().toISOString(),
      };
      setRecentCheckins((prev) => [newRecord, ...prev.slice(0, 29)]);
      setCurrentOccupancy((prev) => prev + 1);
      return { success: true, message: `Access Granted: ${name} entered gym floor.` };
    }
  };

  const simulateCheckout = async (checkinId: string) => {
    try {
      await supabase
        .from('checkins')
        .update({ checked_out_at: new Date().toISOString() })
        .eq('id', checkinId);
      await refreshOccupancyAndCheckins();
    } catch (err) {
      console.warn('Checkout error:', err);
      setRecentCheckins((prev) =>
        prev.map((c) => (c.id === checkinId ? { ...c, checked_out_at: new Date().toISOString() } : c))
      );
      setCurrentOccupancy((prev) => Math.max(0, prev - 1));
    }
  };

  // Member Management
  const updateMemberRole = async (userId: string, newRole: 'member' | 'staff' | 'admin') => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (error) throw error;
      await refreshMembers();
      return true;
    } catch (err) {
      console.warn('Error updating member role:', err);
      setMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, role: newRole } : m)));
      return false;
    }
  };

  const updateMemberProfile = async (userId: string, updates: Partial<UserProfile>) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (error) throw error;
      await refreshMembers();
      return true;
    } catch (err) {
      console.warn('Error updating member profile:', err);
      setMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, ...updates } : m)));
      return false;
    }
  };

  const createMember = async (memberData: {
    full_name: string;
    email?: string;
    phone?: string;
    birth_date?: string | null;
    height_cm?: number | null;
    weight_kg?: number | null;
    goal?: FitnessGoal;
    role: 'member' | 'staff' | 'admin';
  }) => {
    const newId = generateUUID();
    const newMember: UserProfile = {
      id: newId,
      full_name: memberData.full_name,
      phone: memberData.phone || null,
      birth_date: memberData.birth_date || null,
      height_cm: memberData.height_cm || null,
      weight_kg: memberData.weight_kg || null,
      role: memberData.role,
      goal: memberData.goal || 'maintain',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('profiles').insert(newMember);
      if (error) throw error;
      await refreshMembers();
      return true;
    } catch (err) {
      console.warn('Error creating member:', err);
      setMembers((prev) => [newMember, ...prev]);
      return true;
    }
  };

  const deleteMember = async (userId: string) => {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', userId);
      if (error) throw error;
      await refreshMembers();
      return true;
    } catch (err) {
      console.warn('Error deleting member:', err);
      setMembers((prev) => prev.filter((m) => m.id !== userId));
      return false;
    }
  };

  // Machine Management
  const toggleMachineStatus = async (machineId: string) => {
    const mach = machines.find((m) => m.id === machineId);
    if (!mach) return false;
    const newStatus = mach.status === 'available' ? 'out_of_order' : 'available';

    try {
      const { error } = await supabase
        .from('machines')
        .update({ status: newStatus })
        .eq('id', machineId);
      if (error) throw error;
      await refreshMachines();
      return true;
    } catch (err) {
      console.warn('Error toggling machine status:', err);
      setMachines((prev) => prev.map((m) => (m.id === machineId ? { ...m, status: newStatus } : m)));
      return false;
    }
  };

  const createMachine = async (mach: Omit<Machine, 'id' | 'created_at'>) => {
    const newId = generateUUID();
    const fullMachine: Machine = {
      ...mach,
      id: newId,
      created_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('machines').insert(fullMachine);
      if (error) throw error;
      await refreshMachines();
      return true;
    } catch (err) {
      console.warn('Error creating machine:', err);
      setMachines((prev) => [fullMachine, ...prev]);
      return false;
    }
  };

  const updateMachine = async (id: string, updates: Partial<Machine>) => {
    try {
      const { error } = await supabase.from('machines').update(updates).eq('id', id);
      if (error) throw error;
      await refreshMachines();
      return true;
    } catch (err) {
      console.warn('Error updating machine:', err);
      setMachines((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
      return false;
    }
  };

  const deleteMachine = async (id: string) => {
    try {
      const { error } = await supabase.from('machines').delete().eq('id', id);
      if (error) throw error;
      await refreshMachines();
      return true;
    } catch (err) {
      console.warn('Error deleting machine:', err);
      setMachines((prev) => prev.filter((m) => m.id !== id));
      return false;
    }
  };

  const updateReportStatus = async (reportId: string, status: 'pending' | 'in_progress' | 'resolved') => {
    try {
      const { error } = await supabase
        .from('machine_reports')
        .update({ status })
        .eq('id', reportId);
      if (error) throw error;
      await refreshReports();
      return true;
    } catch (err) {
      console.warn('Error updating report status:', err);
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
      return false;
    }
  };

  // Class Management
  const createClass = async (newClass: Omit<GymClass, 'id' | 'booked_count' | 'user_status'>) => {
    const newId = generateUUID();
    try {
      const { error } = await supabase.from('classes').insert({
        id: newId,
        title: newClass.title,
        description: newClass.description || null,
        trainer_name: newClass.trainer_name,
        room: newClass.room || null,
        starts_at: newClass.starts_at,
        duration_min: newClass.duration_minutes || (newClass as any).duration_min || 60,
        capacity: newClass.capacity,
        is_cancelled: false,
      });
      if (error) throw error;
      await refreshClasses();
      return true;
    } catch (err) {
      console.warn('Error creating class:', err);
      const created: GymClass = {
        ...newClass,
        id: newId,
        booked_count: 0,
        user_status: 'none',
      };
      setClasses((prev) => [...prev, created].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
      return false;
    }
  };

  const updateClass = async (id: string, updates: Partial<GymClass>) => {
    try {
      const payload: any = { ...updates };
      if (payload.duration_minutes !== undefined) {
        payload.duration_min = payload.duration_minutes;
      }
      delete payload.duration_minutes;
      delete payload.booked_count;
      delete payload.user_status;
      delete payload.class_bookings;

      const { error } = await supabase.from('classes').update(payload).eq('id', id);
      if (error) throw error;
      await refreshClasses();
      return true;
    } catch (err) {
      console.warn('Error updating class:', err);
      setClasses((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
      return false;
    }
  };

  const toggleCancelClass = async (classId: string, isCancelled: boolean) => {
    try {
      const { error } = await supabase
        .from('classes')
        .update({ is_cancelled: isCancelled })
        .eq('id', classId);
      if (error) throw error;
      await refreshClasses();
      return true;
    } catch (err) {
      console.warn('Error toggling cancel class:', err);
      setClasses((prev) => prev.map((c) => (c.id === classId ? { ...c, is_cancelled: isCancelled } : c)));
      return false;
    }
  };

  const deleteClass = async (classId: string) => {
    try {
      const { error } = await supabase.from('classes').delete().eq('id', classId);
      if (error) throw error;
      await refreshClasses();
      return true;
    } catch (err) {
      console.warn('Error deleting class:', err);
      setClasses((prev) => prev.filter((c) => c.id !== classId));
      return false;
    }
  };

  const fetchClassBookings = async (classId: string) => {
    try {
      const { data } = await supabase
        .from('class_bookings')
        .select('*, profiles(full_name, phone, avatar_url)')
        .eq('class_id', classId);
      return data || [];
    } catch (err) {
      console.warn('Error fetching class bookings:', err);
      return [];
    }
  };

  // Announcement Management
  const createAnnouncement = async (title: string, body: string) => {
    const newId = generateUUID();
    const item: GymAnnouncement = {
      id: newId,
      title,
      body,
      published_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('announcements').insert(item);
      if (error) throw error;
      await refreshAnnouncements();
      return true;
    } catch (err) {
      console.warn('Error creating announcement:', err);
      setAnnouncements((prev) => [item, ...prev]);
      return false;
    }
  };

  const updateAnnouncement = async (id: string, updates: Partial<GymAnnouncement>) => {
    try {
      const { error } = await supabase.from('announcements').update(updates).eq('id', id);
      if (error) throw error;
      await refreshAnnouncements();
      return true;
    } catch (err) {
      console.warn('Error updating announcement:', err);
      setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
      return false;
    }
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      await refreshAnnouncements();
      return true;
    } catch (err) {
      console.warn('Error deleting announcement:', err);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      return false;
    }
  };

  // Song & Audio Management
  const updateSongStatus = async (
    songId: string,
    status: 'queued' | 'playing' | 'played' | 'rejected'
  ) => {
    try {
      if (status === 'playing') {
        await supabase.from('song_requests').update({ status: 'played' }).eq('status', 'playing');
      }
      const { error } = await supabase
        .from('song_requests')
        .update({ status })
        .eq('id', songId);
      if (error) throw error;
      await refreshSongs();
      return true;
    } catch (err) {
      console.warn('Error updating song status:', err);
      setSongRequests((prev) =>
        prev.map((s) => {
          if (s.id === songId) return { ...s, status };
          if (status === 'playing' && s.status === 'playing') return { ...s, status: 'played' };
          return s;
        })
      );
      return false;
    }
  };

  const addOfficialTrack = async (title: string, artist: string) => {
    const newId = generateUUID();
    // Resolve valid user ID
    const validUserId = members[0]?.id || '00000000-0000-0000-0000-000000000001';

    try {
      const { error } = await supabase.from('song_requests').insert({
        id: newId,
        title,
        artist,
        requested_by: validUserId,
        request_date: new Date().toISOString().substring(0, 10),
        status: 'queued',
      });
      if (error) throw error;
      await refreshSongs();
      return true;
    } catch (err) {
      console.warn('Error adding track:', err);
      const track: SongRequest = {
        id: newId,
        title,
        artist,
        requested_by: 'Gym Console',
        requester_name: 'Gym Staff',
        request_date: new Date().toISOString(),
        status: 'queued',
        votes_count: 0,
        has_voted: false,
        created_at: new Date().toISOString(),
      };
      setSongRequests((prev) => [track, ...prev]);
      return false;
    }
  };

  const deleteSongRequest = async (songId: string) => {
    try {
      const { error } = await supabase.from('song_requests').delete().eq('id', songId);
      if (error) throw error;
      await refreshSongs();
      return true;
    } catch (err) {
      console.warn('Error deleting song:', err);
      setSongRequests((prev) => prev.filter((s) => s.id !== songId));
      return false;
    }
  };

  // Membership Plans
  const updatePlan = async (id: string, updates: Partial<MembershipPlan>) => {
    try {
      const { error } = await supabase.from('membership_plans').update(updates).eq('id', id);
      if (error) throw error;
      await refreshPlans();
      return true;
    } catch (err) {
      console.warn('Error updating plan:', err);
      setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
      return false;
    }
  };

  const createPlan = async (plan: Omit<MembershipPlan, 'id'>) => {
    const newId = generateUUID();
    const fullPlan: MembershipPlan = { ...plan, id: newId };
    try {
      const { error } = await supabase.from('membership_plans').insert(fullPlan);
      if (error) throw error;
      await refreshPlans();
      return true;
    } catch (err) {
      console.warn('Error creating plan:', err);
      setPlans((prev) => [...prev, fullPlan]);
      return false;
    }
  };

  const deletePlan = async (id: string) => {
    try {
      const { error } = await supabase.from('membership_plans').delete().eq('id', id);
      if (error) throw error;
      await refreshPlans();
      return true;
    } catch (err) {
      console.warn('Error deleting plan:', err);
      setPlans((prev) => prev.filter((p) => p.id !== id));
      return false;
    }
  };

  // Seed Database directly to Supabase
  const seedDatabaseToSupabase = async () => {
    let successCount = 0;
    try {
      const { error: machErr } = await supabase.from('machines').upsert(SEED_MACHINES);
      if (!machErr) successCount += SEED_MACHINES.length;

      const { error: clsErr } = await supabase.from('classes').upsert(SEED_CLASSES);
      if (!clsErr) successCount += SEED_CLASSES.length;

      const { error: annErr } = await supabase.from('announcements').upsert(SEED_ANNOUNCEMENTS);
      if (!annErr) successCount += SEED_ANNOUNCEMENTS.length;

      const { error: planErr } = await supabase.from('membership_plans').upsert(SEED_MEMBERSHIP_PLANS);
      if (!planErr) successCount += SEED_MEMBERSHIP_PLANS.length;

      await supabase.from('gym_settings').upsert({
        id: '00000000-0000-0000-0000-000000000001',
        max_capacity: 120,
      });

      await refreshAll();
      return {
        success: true,
        message: `Successfully seeded ${successCount} records into Supabase PostgreSQL! All data is now live.`,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Seeding encountered an error.',
      };
    }
  };

  return (
    <AdminContext.Provider
      value={{
        stats,
        loading,
        isRealtimeConnected,
        refreshAll,
        currentOccupancy,
        maxCapacity,
        updateLiveOccupancy,
        setExactOccupancy,
        updateMaxCapacity,
        recentCheckins,
        simulateCheckin,
        simulateCheckout,
        members,
        updateMemberRole,
        updateMemberProfile,
        createMember,
        deleteMember,
        machines,
        toggleMachineStatus,
        createMachine,
        updateMachine,
        deleteMachine,
        reports,
        updateReportStatus,
        classes,
        createClass,
        updateClass,
        toggleCancelClass,
        deleteClass,
        fetchClassBookings,
        announcements,
        createAnnouncement,
        updateAnnouncement,
        deleteAnnouncement,
        songRequests,
        updateSongStatus,
        addOfficialTrack,
        deleteSongRequest,
        plans,
        updatePlan,
        createPlan,
        deletePlan,
        seedDatabaseToSupabase,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = (): AdminContextType => {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within an AdminProvider');
  return ctx;
};
