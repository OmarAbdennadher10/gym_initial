import React, { useState, useMemo } from 'react';
import {
  Music,
  ThumbsUp,
  Radio,
  CheckCircle,
  Trash2,
  Plus,
  Flame,
  Search,
  Sparkles,
  Volume2,
  Disc3,
  Award,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { SongRequest } from '../../types';

export const AdminPlaylist: React.FC = () => {
  const { songRequests, updateSongStatus, addOfficialTrack, deleteSongRequest } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'played'>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sorted strictly by likes descending
  const sortedSongs = useMemo(() => {
    return [...songRequests].sort((a, b) => (b.votes_count || 0) - (a.votes_count || 0));
  }, [songRequests]);

  const currentlyPlaying = songRequests.find((s) => s.status === 'playing');

  // Filtered list
  const filteredSongs = useMemo(() => {
    return sortedSongs.filter((song) => {
      if (filterTab === 'active' && song.status === 'played') return false;
      if (filterTab === 'played' && song.status !== 'played') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          song.title.toLowerCase().includes(q) ||
          song.artist.toLowerCase().includes(q) ||
          (song.requester_name && song.requester_name.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [sortedSongs, filterTab, searchQuery]);

  const handleAddTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newArtist.trim()) return;

    await addOfficialTrack(newTitle.trim(), newArtist.trim());
    setNewTitle('');
    setNewArtist('');
    showToast(`Added "${newTitle}" to recommendations leaderboard`);
  };

  const handleSelectForFloor = async (song: SongRequest) => {
    await updateSongStatus(song.id, 'playing');
    showToast(`"${song.title}" selected as current floor sound track`);
  };

  const handleMarkPlayed = async (song: SongRequest) => {
    await updateSongStatus(song.id, 'played');
    showToast(`Marked "${song.title}" as played`);
  };

  const handleDelete = async (songId: string, title: string) => {
    await deleteSongRequest(songId);
    showToast(`Removed "${title}" from recommendations`);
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <Music size={22} color="var(--primary)" />
          <h1 style={{ fontSize: '26px', fontWeight: 900 }}>Music Recommendation Leaderboard</h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
          Members suggest tracks on the music page and vote for songs they want to hear. Browse requests sorted by likes and pick what to play on the gym speakers.
        </p>
      </div>

      {/* Active Floor Track Selection Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, var(--surface-card) 0%, rgba(204, 255, 0, 0.08) 100%)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              backgroundColor: 'var(--surface-hover)',
              border: '2px solid var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(204, 255, 0, 0.25)',
              flexShrink: 0,
            }}
          >
            <Disc3 size={28} color="var(--primary)" />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <Volume2 size={16} color="var(--primary)" />
              <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--primary)', letterSpacing: '1px', textTransform: 'uppercase' }}>
                CURRENT SELECTION ON GYM SPEAKERS
              </span>
            </div>
            <div style={{ fontSize: '22px', fontWeight: 900 }}>
              {currentlyPlaying ? currentlyPlaying.title : (sortedSongs[0] ? `Top Request: ${sortedSongs[0].title}` : 'No Tracks Suggested Yet')}
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              {currentlyPlaying
                ? `${currentlyPlaying.artist} • Suggested by ${currentlyPlaying.requester_name || 'Member'} (${currentlyPlaying.votes_count || 1} likes)`
                : (sortedSongs[0] ? `${sortedSongs[0].artist} • ${sortedSongs[0].votes_count || 0} likes` : 'Members can suggest songs in the athlete app')}
            </div>
          </div>
        </div>

        {currentlyPlaying && (
          <button
            onClick={() => handleMarkPlayed(currentlyPlaying)}
            className="btn btn-outline"
            style={{ fontWeight: 800, padding: '10px 18px', fontSize: '13px' }}
          >
            <CheckCircle size={15} style={{ marginRight: '6px' }} /> Mark Track as Played
          </button>
        )}
      </div>

      {/* Main Grid: Sorted Leaderboard + Suggest New Track */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px' }}>
        {/* Left: Sorted Suggestions Table */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            gridColumn: 'span 2',
          }}
        >
          {/* Header Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={18} color="var(--primary)" />
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>
                Song Requests Leaderboard ({sortedSongs.length})
              </h3>
            </div>

            {/* Filter pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ position: 'relative', width: '200px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search song or artist..."
                  className="input-field"
                  style={{ width: '100%', paddingLeft: '32px', fontSize: '12px', height: '32px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--surface-hover)', padding: '2px', borderRadius: '8px' }}>
                <button
                  type="button"
                  onClick={() => setFilterTab('all')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: filterTab === 'all' ? 'var(--surface-card)' : 'transparent',
                    color: filterTab === 'all' ? 'var(--text)' : 'var(--text-secondary)',
                  }}
                >
                  All ({sortedSongs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab('active')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: filterTab === 'active' ? 'var(--surface-card)' : 'transparent',
                    color: filterTab === 'active' ? 'var(--primary)' : 'var(--text-secondary)',
                  }}
                >
                  Active Requests
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab('played')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: filterTab === 'played' ? 'var(--surface-card)' : 'transparent',
                    color: filterTab === 'played' ? 'var(--text)' : 'var(--text-secondary)',
                  }}
                >
                  Played
                </button>
              </div>
            </div>
          </div>

          {/* Songs List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '540px', overflowY: 'auto' }}>
            {filteredSongs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)', fontSize: '13.5px' }}>
                No song recommendations matching current filter.
              </div>
            ) : (
              filteredSongs.map((song, idx) => {
                const isSelected = song.status === 'playing';
                const isPlayed = song.status === 'played';

                return (
                  <div
                    key={song.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      backgroundColor: isSelected ? 'rgba(204, 255, 0, 0.06)' : 'var(--surface-hover)',
                      border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      gap: '14px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {/* Rank + Song Info */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '220px', flex: 1 }}>
                      {/* Rank Badge */}
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          backgroundColor: idx === 0 ? 'rgba(204, 255, 0, 0.2)' : 'var(--surface-card)',
                          color: idx === 0 ? 'var(--primary)' : idx < 3 ? 'var(--secondary)' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: '13px',
                          flexShrink: 0,
                        }}
                      >
                        #{idx + 1}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text)' }}>
                            {song.title}
                          </span>
                          {idx === 0 && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '2px 7px',
                                borderRadius: '4px',
                                backgroundColor: 'rgba(204, 255, 0, 0.15)',
                                color: 'var(--primary)',
                                fontSize: '10px',
                                fontWeight: 900,
                              }}
                            >
                              <Flame size={10} /> TOP CHOICE
                            </span>
                          )}
                          {isSelected && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '2px 7px',
                                borderRadius: '4px',
                                backgroundColor: 'rgba(34, 197, 94, 0.15)',
                                color: '#22c55e',
                                fontSize: '10px',
                                fontWeight: 900,
                              }}
                            >
                              ON SPEAKERS
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                          {song.artist} • <span style={{ color: 'var(--text-muted)' }}>Suggested by {song.requester_name || 'Member'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Votes Count Badge + Action Controls */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {/* Likes Badge */}
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          backgroundColor: 'rgba(204, 255, 0, 0.12)',
                          color: 'var(--primary)',
                          borderRadius: '20px',
                          fontWeight: 900,
                          fontSize: '13px',
                        }}
                        title="${song.votes_count || 0} athletes liked this track"
                      >
                        <ThumbsUp size={14} fill="currentColor" />
                        <span>{song.votes_count || 0}</span>
                      </div>

                      {/* Select for Gym Sound System */}
                      {!isSelected && !isPlayed && (
                        <button
                          onClick={() => handleSelectForFloor(song)}
                          className="btn btn-primary"
                          style={{ padding: '6px 14px', fontSize: '12px', fontWeight: 800 }}
                          title="Select this track to play on the gym physical sound system"
                        >
                          Select for Floor
                        </button>
                      )}

                      {/* Mark Played */}
                      {!isPlayed && (
                        <button
                          onClick={() => handleMarkPlayed(song)}
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '12px', fontWeight: 700 }}
                          title="Mark this song as played"
                        >
                          Mark Played
                        </button>
                      )}

                      {isPlayed && (
                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 700, padding: '4px 8px' }}>
                          Played
                        </span>
                      )}

                      {/* Delete */}
                      <button
                        onClick={() => handleDelete(song.id, song.title)}
                        className="btn btn-outline"
                        style={{ padding: '6px 8px', color: 'var(--error)', borderColor: 'transparent' }}
                        title="Remove request"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Add Track to Leaderboard */}
        <div
          style={{
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            alignSelf: 'flex-start',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Plus size={20} color="var(--primary)" />
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Suggest Official Gym Track</h3>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            Add an energizing banger to the community playlist. Members will be able to upvote it on the music page.
          </p>

          <form onSubmit={handleAddTrack} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Track Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Can't Be Touched"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="input-field"
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Artist *
              </label>
              <input
                type="text"
                placeholder="e.g. Roy Jones Jr."
                value={newArtist}
                onChange={(e) => setNewArtist(e.target.value)}
                required
                className="input-field"
                style={{ width: '100%' }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '6px', fontWeight: 800, padding: '10px' }}
            >
              Publish to Music Page
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
