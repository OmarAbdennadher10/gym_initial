import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, BUCKETS } from '../lib/supabase';
import { UserProfile, FitnessGoal } from '../types';
import { generateUUID } from '../lib/uuid';

export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'admin@gymcenter.com').toLowerCase().trim();

export interface ExtraSignUpData {
  birth_date?: string | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  goal?: FitnessGoal;
  target_weight_kg?: number | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; code?: string }>;
  signUp: (email: string, password: string, fullName: string, phone?: string, extra?: ExtraSignUpData) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  resendConfirmation: (email: string) => Promise<{ error: Error | null }>;
  signInAsDemo: () => void;
  signInAsAdmin: () => void;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ error: Error | null }>;
  uploadAvatar: (file: File) => Promise<{ url: string | null; error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USER: any = {
  id: '00000000-0000-0000-0000-000000000002',
  email: 'athlete@gymcenter.com',
  user_metadata: { full_name: 'Amine Athlete' },
};

const DEMO_PROFILE: UserProfile = {
  id: '00000000-0000-0000-0000-000000000002',
  full_name: 'Amine Athlete',
  phone: '+216 20 123 456',
  birth_date: '1998-05-15',
  height_cm: 182,
  weight_kg: 78.5,
  goal: 'build_muscle',
  role: 'member',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const DEMO_ADMIN_USER: any = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'admin@gymcenter.com',
  user_metadata: { full_name: 'Club Administrator' },
};

const DEMO_ADMIN_PROFILE: UserProfile = {
  id: '00000000-0000-0000-0000-000000000001',
  full_name: 'Club Administrator',
  phone: '+216 22 111 222',
  birth_date: '1990-01-01',
  height_cm: 185,
  goal: 'maintain',
  role: 'admin',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const isAdmin = Boolean(
    (profile && profile.role === 'admin') ||
    (user && user.email && (
      user.email.toLowerCase().trim() === ADMIN_EMAIL ||
      user.email.toLowerCase().trim() === 'admin@gymcenter.com'
    ))
  );

  const fetchProfile = async (userId: string) => {
    try {
      const isCurrentAdmin = (user?.email || '').toLowerCase().trim() === ADMIN_EMAIL;
      const isDemo = userId.startsWith('00000000-');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        let loadedProfile = data as UserProfile;
        if (isCurrentAdmin && loadedProfile.role !== 'admin') {
          loadedProfile.role = 'admin';
        }

        // Load latest body weight measurement for this specific user
        try {
          const { data: bm } = await supabase
            .from('body_measurements')
            .select('weight_kg')
            .eq('user_id', userId)
            .not('weight_kg', 'is', null)
            .order('measured_on', { ascending: false })
            .limit(1);
          if (bm && bm.length > 0 && bm[0].weight_kg) {
            loadedProfile.weight_kg = bm[0].weight_kg;
          } else if (user?.user_metadata?.weight_kg) {
            loadedProfile.weight_kg = Number(user.user_metadata.weight_kg);
          }
        } catch (_) {}

        // Apply demo override ONLY if this is an explicit demo account
        if (isDemo) {
          try {
            const override = localStorage.getItem(`gym_demo_profile_override_${userId}`);
            if (override) {
              loadedProfile = { ...loadedProfile, ...JSON.parse(override) };
            }
          } catch (_) {}
        }

        setProfile(loadedProfile);
      } else {
        // Fallback profile strictly built from THIS user's own auth metadata
        let defaultProf: UserProfile = {
          id: userId,
          full_name: isCurrentAdmin
            ? 'Club Administrator'
            : (user?.user_metadata?.full_name || 'GYM Athlete'),
          phone: user?.user_metadata?.phone || null,
          birth_date: user?.user_metadata?.birth_date || null,
          height_cm: user?.user_metadata?.height_cm ? Number(user.user_metadata.height_cm) : null,
          weight_kg: user?.user_metadata?.weight_kg ? Number(user.user_metadata.weight_kg) : null,
          goal: (user?.user_metadata?.goal as FitnessGoal) || 'maintain',
          role: isCurrentAdmin ? 'admin' : 'member',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        if (isDemo) {
          try {
            const override = localStorage.getItem(`gym_demo_profile_override_${userId}`);
            if (override) {
              defaultProf = { ...defaultProf, ...JSON.parse(override) };
            }
          } catch (_) {}
        } else {
          // If real user is logged in, auto-persist their profile to Supabase
          try {
            await supabase.from('profiles').upsert({
              id: userId,
              full_name: defaultProf.full_name,
              phone: defaultProf.phone,
              birth_date: defaultProf.birth_date,
              height_cm: defaultProf.height_cm,
              goal: defaultProf.goal,
              role: defaultProf.role,
              updated_at: new Date().toISOString(),
            });
          } catch (_) {}
        }

        setProfile(defaultProf);
      }
    } catch (err) {
      console.warn('Error loading profile:', err);
    }
  };

  useEffect(() => {
    // Check if demo session is active in localStorage
    const demoSession = localStorage.getItem('gym_demo_session');
    if (demoSession === 'admin') {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session && session.user && (session.user.email?.toLowerCase() === ADMIN_EMAIL || session.user.email?.toLowerCase() === 'admin@gymcenter.com')) {
          setSession(session);
          setUser(session.user);
          await fetchProfile(session.user.id);
        } else {
          const { data } = await supabase.auth.signInWithPassword({
            email: ADMIN_EMAIL,
            password: 'AdminPassword123!',
          });
          if (data?.session) {
            setSession(data.session);
            setUser(data.user);
            await fetchProfile(data.user.id);
          } else {
            setUser(DEMO_ADMIN_USER);
            setProfile(DEMO_ADMIN_PROFILE);
          }
        }
        setLoading(false);
      });
      return;
    } else if (demoSession === 'true' || demoSession === 'athlete') {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session && session.user) {
          setSession(session);
          setUser(session.user);
          await fetchProfile(session.user.id);
        } else {
          const { data } = await supabase.auth.signInWithPassword({
            email: 'athlete@gymcenter.com',
            password: 'AthletePassword123!',
          });
          if (data?.session) {
            setSession(data.session);
            setUser(data.user);
            await fetchProfile(data.user.id);
          } else {
            setUser(DEMO_USER);
            setProfile(DEMO_PROFILE);
          }
        }
        setLoading(false);
      });
      return;
    }

    // Check "Stay logged in" preference across browser restarts
    const stayLoggedIn = localStorage.getItem('gym_stay_logged_in') !== 'false';
    const hasTabSession = sessionStorage.getItem('gym_tab_active') === 'true';
    if (!stayLoggedIn && !hasTabSession && !demoSession) {
      supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    sessionStorage.setItem('gym_tab_active', 'true');

    // 1. Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    // 2. Auth state subscription
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        if (!localStorage.getItem('gym_demo_session')) {
          setProfile(null);
        }
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      localStorage.removeItem('gym_demo_session');
      const cleanEmail = email.trim();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        return { error, code: (error as any).code };
      }

      if (data.user) {
        localStorage.removeItem('gym_demo_session');
        if (data.session) {
          setSession(data.session);
        }
        setUser(data.user);
        await fetchProfile(data.user.id);
        setLoading(false);
      }
      return { error: null };
    } catch (err: any) {
      return { error: err, code: err?.code };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    phone?: string,
    extra?: ExtraSignUpData
  ) => {
    try {
      const cleanEmail = email.trim();
      const metaData: Record<string, any> = {
        full_name: fullName.trim(),
        phone: phone ? phone.trim() : '',
      };
      if (extra?.birth_date) metaData.birth_date = extra.birth_date;
      if (extra?.height_cm) metaData.height_cm = extra.height_cm;
      if (extra?.weight_kg) metaData.weight_kg = extra.weight_kg;
      if (extra?.goal) metaData.goal = extra.goal;
      if (extra?.target_weight_kg) metaData.target_weight_kg = extra.target_weight_kg;

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: metaData,
        },
      });

      if (error) {
        return { error };
      }

      const needsEmailConfirmation = !!(data.user && !data.session);

      if (data.user && data.session) {
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName.trim(),
            phone: phone ? phone.trim() : null,
            birth_date: extra?.birth_date || null,
            height_cm: extra?.height_cm || null,
            goal: extra?.goal || 'maintain',
            role: 'member',
            updated_at: new Date().toISOString(),
          });
        } catch (_) {}

        if (extra?.weight_kg) {
          try {
            await supabase.from('body_measurements').insert({
              id: generateUUID(),
              user_id: data.user.id,
              measured_on: new Date().toISOString().substring(0, 10),
              weight_kg: extra.weight_kg,
              created_at: new Date().toISOString(),
            });
          } catch (_) {}
        }

        localStorage.removeItem('gym_demo_session');
        setSession(data.session);
        setUser(data.user);
        await fetchProfile(data.user.id);
        setLoading(false);
      }

      return { error: null, needsEmailConfirmation };
    } catch (err: any) {
      return { error: err };
    }
  };

  const resendConfirmation = async (email: string) => {
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      return { error };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signInAsDemo = async () => {
    setLoading(true);
    localStorage.setItem('gym_demo_session', 'athlete');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: 'athlete@gymcenter.com',
        password: 'AthletePassword123!',
      });
      if (!error && data?.session) {
        setSession(data.session);
        setUser(data.user);
        await fetchProfile(data.user.id);
      } else {
        setUser(DEMO_USER);
        setProfile(DEMO_PROFILE);
      }
    } catch (_) {
      setUser(DEMO_USER);
      setProfile(DEMO_PROFILE);
    } finally {
      setLoading(false);
    }
  };

  const signInAsAdmin = async () => {
    setLoading(true);
    localStorage.setItem('gym_demo_session', 'admin');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password: 'AdminPassword123!',
      });
      if (!error && data?.session) {
        setSession(data.session);
        setUser(data.user);
        await fetchProfile(data.user.id);
      } else {
        setUser(DEMO_ADMIN_USER);
        setProfile(DEMO_ADMIN_PROFILE);
      }
    } catch (_) {
      setUser(DEMO_ADMIN_USER);
      setProfile(DEMO_ADMIN_PROFILE);
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    localStorage.removeItem('gym_demo_session');
    localStorage.removeItem('gym_stay_logged_in');
    localStorage.removeItem('gym_demo_profile_override');
    sessionStorage.clear();

    // Cleanly remove any user-scoped or demo override keys
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (
          k &&
          (k.startsWith('gym_demo_profile_override') ||
            k.startsWith('gym_user_') ||
            k.startsWith('gym_selected_active_plan') ||
            k.startsWith('gym_pending_signup') ||
            k.startsWith('gym_bday_popup') ||
            k.startsWith('gym_bday_notif'))
        ) {
          localStorage.removeItem(k);
        }
      }
    } catch (_) {}

    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      return { error };
    } catch (err: any) {
      return { error: err };
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return { error: new Error('Not logged in') };
    try {
      const isDemo = Boolean(localStorage.getItem('gym_demo_session')) || user.id.startsWith('00000000-');
      if (isDemo) {
        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        try {
          const key = `gym_demo_profile_override_${user.id}`;
          const stored = localStorage.getItem(key);
          const existing = stored ? JSON.parse(stored) : {};
          localStorage.setItem(key, JSON.stringify({ ...existing, ...updates }));
        } catch (_) {}
        return { error: null };
      }

      const { weight_kg, ...profileFields } = updates;
      if (weight_kg !== undefined && weight_kg !== null) {
        try {
          await supabase.from('body_measurements').insert({
            id: generateUUID(),
            user_id: user.id,
            measured_on: new Date().toISOString().substring(0, 10),
            weight_kg: Number(weight_kg),
            created_at: new Date().toISOString(),
          });
        } catch (_) {}
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          ...profileFields,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) return { error };
      await fetchProfile(user.id);
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return { url: null, error: new Error('Not logged in') };
    try {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${user.id}/avatar_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKETS.avatars)
        .upload(fileName, file, { upsert: true });

      if (uploadError) return { url: null, error: uploadError };

      const { data: { publicUrl } } = supabase.storage
        .from(BUCKETS.avatars)
        .getPublicUrl(fileName);

      await updateProfile({ avatar_url: publicUrl });
      return { url: publicUrl, error: null };
    } catch (err: any) {
      return { url: null, error: err };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin,
        signIn,
        signUp,
        signOut,
        resetPassword,
        resendConfirmation,
        signInAsDemo,
        signInAsAdmin,
        updateProfile,
        uploadAvatar,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
