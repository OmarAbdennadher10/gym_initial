import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  MapPin,
  CheckCircle,
  AlertCircle,
  X,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { GymClass, ClassBooking } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const ClassesScreen: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [classes, setClasses] = useState<GymClass[]>([]);
  const [myBookings, setMyBookings] = useState<ClassBooking[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeTab, setActiveTab] = useState<'schedule' | 'my_bookings'>('schedule');
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const categories = ['all', 'crossfit', 'spinning', 'yoga', 'hiit', 'boxing'];

  const loadClassesAndBookings = async () => {
    setLoading(true);
    try {
      // 1 & 2. Fetch classes and user bookings in parallel via Promise.all with matching schema columns
      const classesPromise = supabase
        .from('classes')
        .select(`
          id, title, trainer_name, room, starts_at, capacity, is_cancelled, description,
          class_bookings (id, class_id, user_id, status)
        `)
        .order('starts_at', { ascending: true });

      const bookingsPromise = user
        ? supabase
            .from('class_bookings')
            .select(`
              id, class_id, user_id, status, created_at,
              classes (id, title, trainer_name, room, starts_at, capacity)
            `)
            .eq('user_id', user.id)
            .neq('status', 'cancelled')
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] });

      const [classRes, bookingsRes] = await Promise.all([classesPromise, bookingsPromise]);
      const classData = classRes.data;
      const bookingsData = bookingsRes.data;

      if (classData) {
        const formatted: GymClass[] = classData.map((c: any) => {
          const bookings = c.class_bookings || [];
          const activeBooked = bookings.filter((b: any) => b.status === 'booked').length;
          const userBooking = user
            ? bookings.find((b: any) => b.user_id === user.id && b.status !== 'cancelled')
            : null;

          return {
            ...c,
            booked_count: activeBooked,
            user_status: userBooking ? userBooking.status : 'none',
          };
        });
        setClasses(formatted);
      }

      if (bookingsData) {
        setMyBookings(bookingsData as ClassBooking[]);
      }
    } catch (err) {
      console.warn('Error loading classes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClassesAndBookings();

    const channel = supabase
      .channel('gym_classes_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'classes' }, () => {
        loadClassesAndBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'class_bookings' }, () => {
        loadClassesAndBookings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleBookClass = async (gymClass: GymClass) => {
    if (!user) {
      alert('Please sign in to book a studio class.');
      return;
    }

    // Save previous snapshot for rollback
    const prevClasses = [...classes];
    const prevMyBookings = [...myBookings];

    const isFull = (gymClass.booked_count || 0) >= gymClass.capacity;
    const optimisticStatus: 'booked' | 'waitlisted' = isFull ? 'waitlisted' : 'booked';

    // Optimistic UI state update
    setClasses((prev) =>
      prev.map((c) =>
        c.id === gymClass.id
          ? {
              ...c,
              booked_count: optimisticStatus === 'booked' ? (c.booked_count || 0) + 1 : (c.booked_count || 0),
              user_status: optimisticStatus,
            }
          : c
      )
    );

    setActionLoadingId(gymClass.id);
    try {
      // Try stored procedure first
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('book_gym_class', {
        p_class_id: gymClass.id,
      });

      if (rpcErr) {
        // Fallback: direct insert
        await supabase.from('class_bookings').upsert(
          {
            class_id: gymClass.id,
            user_id: user.id,
            status: optimisticStatus,
          },
          { onConflict: 'class_id,user_id' }
        );
      }

      await loadClassesAndBookings();
    } catch (err: any) {
      // Rollback to prior snapshot on network or DB failure
      setClasses(prevClasses);
      setMyBookings(prevMyBookings);
      alert(err.message || 'Could not complete booking.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelBooking = async (classId: string, startsAtStr: string) => {
    if (!user) return;

    // Check 2 hour free cancellation policy
    const startsAt = new Date(startsAtStr);
    const diffHours = (startsAt.getTime() - Date.now()) / (1000 * 60 * 60);

    if (diffHours < 2 && diffHours > 0) {
      const confirmNotice = confirm(
        'Warning: Free cancellations are usually made 2+ hours in advance. Do you still wish to cancel?'
      );
      if (!confirmNotice) return;
    }

    // Save previous snapshot for rollback
    const prevClasses = [...classes];
    const prevMyBookings = [...myBookings];

    // Optimistic UI state update
    setClasses((prev) =>
      prev.map((c) =>
        c.id === classId
          ? {
              ...c,
              booked_count: Math.max(0, (c.booked_count || 0) - (c.user_status === 'booked' ? 1 : 0)),
              user_status: 'none',
            }
          : c
      )
    );
    setMyBookings((prev) => prev.filter((b) => b.class_id !== classId));

    setActionLoadingId(classId);
    try {
      // Try stored procedure
      const { error: rpcErr } = await supabase.rpc('cancel_gym_class_booking', {
        p_class_id: classId,
      });

      if (rpcErr) {
        // Fallback: update status to cancelled
        await supabase
          .from('class_bookings')
          .update({ status: 'cancelled' })
          .eq('class_id', classId)
          .eq('user_id', user.id);
      }

      await loadClassesAndBookings();
    } catch (err: any) {
      // Rollback on failure
      setClasses(prevClasses);
      setMyBookings(prevMyBookings);
      alert(err.message || 'Could not cancel booking.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredClasses = classes.filter((c) => {
    if (selectedCategory === 'all') return true;
    return c.category.toLowerCase().includes(selectedCategory.toLowerCase()) ||
      c.title.toLowerCase().includes(selectedCategory.toLowerCase());
  });

  return (
    <div className="page-container">
      {/* Title */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 900 }}>{t.studioClasses}</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          Reserve your spot in elite coach-led sessions. Free cancellation up to 2 hours prior.
        </p>
      </div>

      {/* Tabs Switcher: Schedule vs My Bookings */}
      <div
        style={{
          display: 'flex',
          backgroundColor: 'var(--surface-card)',
          borderRadius: 'var(--radius-md)',
          padding: '4px',
          marginBottom: '20px',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <button
          onClick={() => setActiveTab('schedule')}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            backgroundColor: activeTab === 'schedule' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'schedule' ? 'var(--on-primary)' : 'var(--text-secondary)',
          }}
        >
          {t.classSchedule}
        </button>

        <button
          onClick={() => setActiveTab('my_bookings')}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            fontWeight: 800,
            fontSize: '13.5px',
            cursor: 'pointer',
            backgroundColor: activeTab === 'my_bookings' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'my_bookings' ? 'var(--on-primary)' : 'var(--text-secondary)',
          }}
        >
          {t.myBookings} ({myBookings.length})
        </button>
      </div>

      {activeTab === 'schedule' && (
        <>
          {/* Category Filter Chips */}
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '20px' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`chip ${selectedCategory === cat ? 'active' : ''}`}
                style={{ textTransform: 'capitalize' }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Classes Cards */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
              <div className="spinner" />
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
              <Calendar size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>No classes scheduled</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                Check back soon or select another category filter.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
              {filteredClasses.map((gc) => {
                const isBooked = gc.user_status === 'booked';
                const isWaitlisted = gc.user_status === 'waitlisted';
                const bookedCount = gc.booked_count || 0;
                const capacity = gc.capacity || 20;
                const isFull = bookedCount >= capacity;
                const startsAt = new Date(gc.starts_at);

                return (
                  <div key={gc.id} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '1px' }}>
                        {gc.category}
                      </span>
                      {isBooked ? (
                        <span className="status-badge active" style={{ fontSize: '10px' }}>
                          {t.bookedStatus}
                        </span>
                      ) : isWaitlisted ? (
                        <span className="status-badge waitlisted" style={{ fontSize: '10px' }}>
                          {t.waitlistStatus}
                        </span>
                      ) : isFull ? (
                        <span className="status-badge full" style={{ fontSize: '10px' }}>
                          Class Full
                        </span>
                      ) : (
                        <span className="status-badge available" style={{ fontSize: '10px' }}>
                          Available
                        </span>
                      )}
                    </div>

                    <h3 style={{ fontSize: '19px', fontWeight: 900, marginBottom: '6px' }}>{gc.title}</h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={16} color="var(--primary)" />
                        <span>
                          {startsAt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at{' '}
                          <strong style={{ color: 'var(--text)' }}>
                            {startsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </strong>{' '}
                          ({gc.duration_minutes} min)
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <User size={16} color="var(--secondary)" />
                        <span>Coach {gc.trainer_name}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapPin size={16} color="var(--outline)" />
                        <span>{gc.room || 'Main Studio'}</span>
                      </div>
                    </div>

                    {/* Capacity meter */}
                    <div style={{ marginTop: 'auto', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', color: 'var(--text-muted)' }}>
                        <span>Capacity</span>
                        <span>
                          {bookedCount} / {capacity} spots
                        </span>
                      </div>
                      <div style={{ height: '6px', backgroundColor: 'var(--surface-hover)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${Math.min(100, (bookedCount / capacity) * 100)}%`,
                            backgroundColor: isFull ? 'var(--error)' : 'var(--primary)',
                            borderRadius: '3px',
                          }}
                        />
                      </div>
                    </div>

                    {/* Booking Buttons */}
                    {isBooked || isWaitlisted ? (
                      <button
                        onClick={() => handleCancelBooking(gc.id, gc.starts_at)}
                        disabled={actionLoadingId === gc.id}
                        className="btn btn-outline"
                        style={{ color: 'var(--error)', borderColor: 'rgba(229, 56, 75, 0.4)' }}
                      >
                        {actionLoadingId === gc.id ? t.loading : isBooked ? t.cancelBooking : t.leaveWaitlist}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleBookClass(gc)}
                        disabled={actionLoadingId === gc.id}
                        className={`btn ${isFull ? 'btn-secondary' : 'btn-primary'}`}
                      >
                        {actionLoadingId === gc.id
                          ? t.loading
                          : isFull
                          ? t.joinWaitlist
                          : t.confirmSpot}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* My Bookings Tab */}
      {activeTab === 'my_bookings' && (
        <div>
          {myBookings.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
              <Calendar size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>No active class bookings</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                Browse the studio schedule to book your spot.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {myBookings.map((bk) => {
                const c = bk.classes;
                if (!c) return null;
                const startsAt = new Date(c.starts_at);

                return (
                  <div key={bk.id} className="card" style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span className={`status-badge ${bk.status}`}>
                        {bk.status === 'booked' ? t.bookedStatus : t.waitlistStatus}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Booked {new Date(bk.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '18px', fontWeight: 900, marginBottom: '6px' }}>{c.title}</h3>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                      {startsAt.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} at{' '}
                      <strong>{startsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong> • Coach {c.trainer_name} • {c.room || 'Studio'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => handleCancelBooking(c.id, c.starts_at)}
                        disabled={actionLoadingId === c.id}
                        className="btn btn-outline"
                        style={{ color: 'var(--error)', borderColor: 'rgba(229, 56, 75, 0.4)', padding: '8px 14px' }}
                      >
                        {actionLoadingId === c.id ? t.loading : t.cancelBooking}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
