import React, { useState, useEffect } from 'react';
import {
  Music,
  Plus,
  ThumbsUp,
  Volume2,
  ArrowLeft,
  X,
  Send,
  Radio,
  Flame,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { SongRequest } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { generateUUID } from '../lib/uuid';

interface PlaylistScreenProps {
  onNavigate: (tab: string, extra?: any) => void;
}

export const PlaylistScreen: React.FC<PlaylistScreenProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { t } = useTheme();

  const [songs, setSongs] = useState<SongRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Request Modal State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [submittingSong, setSubmittingSong] = useState(false);
  const [todayRequestsCount, setTodayRequestsCount] = useState(0);

  const defaultTracks: SongRequest[] = [];

  const loadTodaySongs = async () => {
    setLoading(true);
    try {
      let formatted: SongRequest[] = [];

      try {
        const { data: songData } = await supabase
          .from('song_requests')
          .select(`
            *,
            song_votes (user_id),
            profiles:requested_by (full_name)
          `)
          .order('created_at', { ascending: false });

        if (songData && songData.length > 0) {
          formatted = songData.map((s: any) => {
            const votes = s.song_votes || [];
            const userVoted = user ? votes.some((v: any) => v.user_id === user.id) : false;

            return {
              id: s.id,
              title: s.title,
              artist: s.artist,
              requested_by: s.requested_by,
              requester_name: s.profiles?.full_name || 'Gym Member',
              request_date: s.request_date,
              status: s.status,
              votes_count: votes.length,
              has_voted: userVoted,
              created_at: s.created_at,
            };
          });
        }
      } catch (err) {
        console.warn('Supabase playlist fetch issue:', err);
      }

      // Sort: Playing first, then by votes descending
      formatted.sort((a, b) => {
        if (a.status === 'playing' && b.status !== 'playing') return -1;
        if (b.status === 'playing' && a.status !== 'playing') return 1;
        if (a.status === 'played' && b.status !== 'played') return 1;
        if (b.status === 'played' && a.status !== 'played') return -1;
        return b.votes_count - a.votes_count;
      });

      setSongs(formatted);

      // Count user requests today
      if (user) {
        const myReqs = formatted.filter((s) => s.requested_by === user.id);
        setTodayRequestsCount(myReqs.length);
      }
    } catch (err) {
      console.warn('Error loading playlist:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTodaySongs();

    // Realtime changes on song_requests and song_votes
    const channel = supabase
      .channel('public:song_requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'song_requests' }, () => {
        loadTodaySongs();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'song_votes' }, () => {
        loadTodaySongs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleVoteToggle = async (song: SongRequest) => {
    if (!user) {
      alert('Please sign in to vote on tracks.');
      return;
    }

    const isDemo = localStorage.getItem('gym_demo_session') === 'true' || user.id === 'demo-athlete-1';

    // Save snapshot for optimistic rollback
    const prevSongs = [...songs];

    // Optimistic UI update first
    const nextVoted = !song.has_voted;
    setSongs((prev) =>
      prev.map((s) => {
        if (s.id === song.id) {
          return {
            ...s,
            has_voted: nextVoted,
            votes_count: nextVoted ? s.votes_count + 1 : Math.max(0, s.votes_count - 1),
          };
        }
        return s;
      })
    );

    // Save vote to local storage for persistence on demo/default tracks
    try {
      const storedVotes: string[] = JSON.parse(localStorage.getItem(user ? `gym_voted_songs_${user.id}` : 'gym_voted_songs_guest') || '[]');
      const updatedVotes = nextVoted
        ? Array.from(new Set([...storedVotes, song.id]))
        : storedVotes.filter((id) => id !== song.id);
      localStorage.setItem(user ? `gym_voted_songs_${user.id}` : 'gym_voted_songs_guest',  JSON.stringify(updatedVotes));
    } catch (_) {}

    if (isDemo || song.id.startsWith('default-') || song.id.startsWith('demo-')) {
      return;
    }

    try {
      if (song.has_voted) {
        const { error } = await supabase
          .from('song_votes')
          .delete()
          .eq('song_id', song.id)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('song_votes').insert({
          song_id: song.id,
          user_id: user.id,
        });
        if (error) throw error;
      }
    } catch (err) {
      console.warn('Vote toggle sync note, rolling back UI:', err);
      // Rollback to prior snapshot on failure
      setSongs(prevSongs);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !songTitle.trim() || !songArtist.trim()) return;

    if (todayRequestsCount >= 3) {
      alert('You have reached your daily request limit (3 songs per day).');
      return;
    }

    setSubmittingSong(true);
    const todayStr = new Date().toISOString().substring(0, 10);
    const isDemo = localStorage.getItem('gym_demo_session') === 'true' || user.id === 'demo-athlete-1';

    if (isDemo) {
      const demoSong: SongRequest = {
        id: `demo-song-${Date.now()}`,
        title: songTitle.trim(),
        artist: songArtist.trim(),
        requested_by: user.id,
        requester_name: user.user_metadata?.full_name || 'Demo Athlete',
        request_date: todayStr,
        status: 'pending',
        votes_count: 1,
        has_voted: true,
        created_at: new Date().toISOString(),
      };
      try {
        const stored = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_songs' : `gym_user_songs_${user?.id}`) || '[]');
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_songs' : `gym_user_songs_${user?.id}`,  JSON.stringify([demoSong, ...stored]));
      } catch (_) {}

      setShowRequestModal(false);
      setSongTitle('');
      setSongArtist('');
      setSubmittingSong(false);
      loadTodaySongs();
      return;
    }

    try {
      const newSongId = generateUUID();
      const { data: created, error } = await supabase
        .from('song_requests')
        .insert({
          id: newSongId,
          title: songTitle.trim(),
          artist: songArtist.trim(),
          requested_by: user.id,
          request_date: todayStr,
          status: 'pending',
        })
        .select()
        .single();

      if (error || !created) throw error;

      // Auto vote own track (song_votes uses composite key without id column)
      try {
        await supabase.from('song_votes').insert({
          song_id: created?.id || newSongId,
          user_id: user.id,
        });
      } catch (voteErr) {
        console.warn('Auto vote track notice:', voteErr);
      }

      setShowRequestModal(false);
      setSongTitle('');
      setSongArtist('');
      loadTodaySongs();
    } catch (err: any) {
      console.warn('Supabase song insert error, saving locally:', err);
      const fallbackSong: SongRequest = {
        id: `demo-song-${Date.now()}`,
        title: songTitle.trim(),
        artist: songArtist.trim(),
        requested_by: user.id,
        requester_name: user.user_metadata?.full_name || 'Gym Athlete',
        request_date: todayStr,
        status: 'pending',
        votes_count: 1,
        has_voted: true,
        created_at: new Date().toISOString(),
      };
      try {
        const stored = JSON.parse(localStorage.getItem(user?.id?.startsWith('00000000-') ? 'gym_demo_songs' : `gym_user_songs_${user?.id}`) || '[]');
        localStorage.setItem(user?.id?.startsWith('00000000-') ? 'gym_demo_songs' : `gym_user_songs_${user?.id}`,  JSON.stringify([fallbackSong, ...stored]));
      } catch (_) {}

      setShowRequestModal(false);
      setSongTitle('');
      setSongArtist('');
      loadTodaySongs();
    } finally {
      setSubmittingSong(false);
    }
  };

  const nowPlayingSong = songs.find((s) => s.status === 'playing') || songs[0];

  return (
    <div className="page-container">
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button onClick={() => onNavigate('home')} className="btn-icon" style={{ border: 'none' }}>
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ fontSize: '22px', fontWeight: 900 }}>{t.jukeboxPlaylist}</h1>
        <button
          onClick={() => setShowRequestModal(true)}
          className="btn btn-primary"
          style={{ padding: '8px 14px', fontSize: '13px' }}
        >
          <Plus size={16} />
          <span>{t.requestSong}</span>
        </button>
      </div>

      {/* Now Playing Live Card */}
      {nowPlayingSong && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, rgba(204, 255, 0, 0.08), var(--surface))',
            borderColor: 'rgba(204, 255, 0, 0.25)',
            padding: '24px',
            marginBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
              <Radio size={18} className="animate-pulse" />
              <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>
                {t.nowPlaying} on Gym Floor
              </span>
            </div>

            {/* Stylized equalizer bars */}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '18px' }}>
              <span style={{ width: '3px', height: '14px', backgroundColor: 'var(--primary)', borderRadius: '1px' }} />
              <span style={{ width: '3px', height: '18px', backgroundColor: 'var(--primary)', borderRadius: '1px' }} />
              <span style={{ width: '3px', height: '10px', backgroundColor: 'var(--primary)', borderRadius: '1px' }} />
              <span style={{ width: '3px', height: '16px', backgroundColor: 'var(--primary)', borderRadius: '1px' }} />
            </div>
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 900, marginBottom: '4px' }}>
            {nowPlayingSong.title}
          </h2>
          <p style={{ color: 'var(--secondary)', fontSize: '15px', fontWeight: 700 }}>
            {nowPlayingSong.artist}
          </p>

          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px' }}>
            Requested by {nowPlayingSong.requester_name} • {nowPlayingSong.votes_count} community votes
          </div>
        </div>
      )}

      {/* Song Queue List */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{t.songRequests}</h3>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          {3 - todayRequestsCount} requests remaining today
        </span>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <div className="spinner" />
        </div>
      ) : songs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <Music size={44} color="var(--outline)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Queue is empty</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Be the first to request an energizing banger for the gym sound system today!
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {songs.map((song, idx) => (
            <div
              key={song.id}
              className="card"
              style={{
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderLeft: song.status === 'playing' ? '4px solid var(--primary)' : undefined,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 900,
                    color: idx < 3 ? 'var(--primary)' : 'var(--text-muted)',
                    width: '24px',
                    flexShrink: 0,
                  }}
                >
                  #{idx + 1}
                </span>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: '15px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {song.title}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {song.artist} • <span style={{ color: 'var(--text-muted)' }}>{song.requester_name}</span>
                  </div>
                </div>
              </div>

              {/* Upvote Button with Count */}
              <button
                onClick={() => handleVoteToggle(song)}
                className="btn btn-outline"
                style={{
                  padding: '8px 12px',
                  gap: '6px',
                  backgroundColor: song.has_voted ? 'var(--primary-subtle)' : 'transparent',
                  borderColor: song.has_voted ? 'var(--primary)' : 'var(--border)',
                  color: song.has_voted ? 'var(--primary)' : 'var(--text)',
                  flexShrink: 0,
                }}
              >
                <ThumbsUp size={16} fill={song.has_voted ? 'currentColor' : 'none'} />
                <span style={{ fontWeight: 800, fontSize: '13px' }}>{song.votes_count}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Request Song Modal */}
      {showRequestModal && (
        <div className="modal-overlay" onClick={() => setShowRequestModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
                <Music size={22} />
                <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{t.requestSong}</h3>
              </div>
              <button onClick={() => setShowRequestModal(false)} className="btn-icon" style={{ border: 'none' }}>
                <X size={18} />
              </button>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginBottom: '20px' }}>
              Pick a track to play over the gym sound system. Upvote other members' suggestions to move them up the queue!
            </p>

            <form onSubmit={handleRequestSubmit}>
              <div className="form-group">
                <label className="form-label">{t.songTitle}</label>
                <input
                  type="text"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  placeholder="e.g. Can't Be Touched"
                  required
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t.songArtist}</label>
                <input
                  type="text"
                  value={songArtist}
                  onChange={(e) => setSongArtist(e.target.value)}
                  placeholder="e.g. Roy Jones Jr."
                  required
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="btn btn-outline"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingSong || !songTitle.trim() || !songArtist.trim()}
                  className="btn btn-primary"
                >
                  <Send size={16} />
                  <span>{submittingSong ? t.loading : 'Submit Request'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
