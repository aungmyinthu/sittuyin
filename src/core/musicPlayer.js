// Background Music Manager:
// 1. Uploaded Local Audio Playlist (.mp3/.wav/.ogg) with Smooth Fade-In / Fade-Out & Volume
// 2. YouTube IFrame Player API (opacity: 0 invisible background player) with Video & Playlist URLs, Fade-In/Out, Mute & Volume

export function parseYouTubeInput(raw) {
  const str = (raw || '').trim();
  if (!str) return null;
  // Raw 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return { videoId: str, listId: null, playlistId: null };
  // Raw playlist ID
  if (/^(PL|RD|UU|OLAK)[a-zA-Z0-9_-]+$/.test(str)) return { videoId: null, listId: str, playlistId: str };
  try {
    const u = new URL(str.startsWith('http') ? str : `https://${str}`);
    const listId = u.searchParams.get('list');
    let videoId = u.searchParams.get('v');
    if (!videoId && u.hostname.includes('youtu.be')) {
      videoId = u.pathname.replace(/^\//, '').split('/')[0] || null;
    }
    if (!videoId && u.pathname.includes('/embed/')) {
      videoId = u.pathname.split('/embed/')[1]?.split('/')[0] || null;
    }
    if (!videoId && u.pathname.includes('/shorts/')) {
      videoId = u.pathname.split('/shorts/')[1]?.split('/')[0] || null;
    }
    if (videoId || listId) return { videoId, listId, playlistId: listId };
  } catch {}
  return null;
}

let ytApiPromise = null;
function loadYouTubeIframeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try { prev?.(); } catch {}
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => reject(new Error('Failed to load YouTube IFrame API'));
    document.head.appendChild(tag);
  });
  return ytApiPromise;
}

export class BackgroundMusicPlayer {
  constructor(config, onChange) {
    this.config = config;
    this.onChange = onChange;

    this.tracks = []; // [{ id, name, url, blob, assetPath }]
    this.currentIndex = -1;
    this.isPlaying = false;
    this.isMuted = false;

    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';
    this.audioEl.crossOrigin = 'anonymous';
    this.audioEl.volume = 0;

    // YouTube IFrame Player (opacity: 0 background container)
    this.ytPlayer = null;
    this.ytReady = false;
    this.ytHostEl = null;
    this.ytCurrentKey = null;
    this.ytLastError = '';
    this._ytCurrentVol = 0;

    this._fadeRaf = null;
    this._endingFadeTriggered = false;

    this.audioEl.addEventListener('timeupdate', () => this._handleTimeUpdate());
    this.audioEl.addEventListener('ended', () => this._handleTrackEnded());
  }

  getSettings() {
    return this.config.music || {
      enabled: true,
      source: 'files',
      youtubeUrl: '',
      youtubeOpacity: 0,
      volume: 0.55,
      fadeInSec: 2.0,
      fadeOutSec: 2.0,
      loop: true,
      shuffle: false,
      autoPlay: false
    };
  }

  isYouTubeMode() {
    const s = this.getSettings();
    return s.source === 'youtube' && Boolean(parseYouTubeInput(s.youtubeUrl));
  }

  hasPlayableSource() {
    const s = this.getSettings();
    if (!s.enabled) return false;
    if (s.source === 'youtube') return Boolean(parseYouTubeInput(s.youtubeUrl));
    return this.tracks.length > 0;
  }

  getTargetVolume() {
    const s = this.getSettings();
    if (!s.enabled || this.isMuted) return 0;
    return Math.max(0, Math.min(1, s.volume ?? 0.55));
  }

  _cancelFade() {
    if (this._fadeRaf) {
      cancelAnimationFrame(this._fadeRaf);
      this._fadeRaf = null;
    }
  }

  _applyDriverVolume(v) {
    const clamped = Math.max(0, Math.min(1, v));
    this.audioEl.volume = clamped;
    this._ytCurrentVol = clamped;
    if (this.ytPlayer && this.ytReady) {
      try {
        if (this.isMuted || clamped <= 0.001) {
          this.ytPlayer.setVolume(0);
        } else {
          this.ytPlayer.unMute?.();
          this.ytPlayer.setVolume(Math.round(clamped * 100));
        }
      } catch {}
    }
  }

  _rampVolume(fromVol, toVol, durationSec, onDone) {
    this._cancelFade();
    const durMs = Math.max(0, (durationSec || 0) * 1000);
    if (durMs <= 16) {
      this._applyDriverVolume(toVol);
      onDone?.();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / durMs);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this._applyDriverVolume(fromVol + (toVol - fromVol) * e);
      if (t < 1) {
        this._fadeRaf = requestAnimationFrame(step);
      } else {
        this._fadeRaf = null;
        onDone?.();
      }
    };
    this._fadeRaf = requestAnimationFrame(step);
  }

  // ===== YOUTUBE OPAQUE-ZERO BACKGROUND PLAYER =====
  _ensureYouTubeHost() {
    if (!this.ytHostEl) {
      const host = document.createElement('div');
      host.id = 'sittuyin-yt-bgm-host';
      host.style.cssText = 'position:fixed;bottom:0;left:0;width:200px;height:200px;opacity:0;pointer-events:none;z-index:-1;overflow:hidden;';
      const inner = document.createElement('div');
      inner.id = 'sittuyin-yt-bgm-player';
      host.appendChild(inner);
      document.body.appendChild(host);
      this.ytHostEl = host;
    }
    this.ytHostEl.style.opacity = String(this.getSettings().youtubeOpacity ?? 0);
  }

  async playYouTube() {
    const s = this.getSettings();
    const parsed = parseYouTubeInput(s.youtubeUrl);
    if (!parsed) return false;

    // Pause local HTML5 audio if playing
    this.audioEl.pause();
    this._ensureYouTubeHost();

    let YT;
    try {
      YT = await loadYouTubeIframeApi();
    } catch (err) {
      console.warn(err);
      return false;
    }

    this.ytLastError = '';
    const key = `${parsed.videoId || ''}|${parsed.listId || ''}`;
    if (this.ytPlayer && this.ytReady) {
      if (this.ytCurrentKey !== key) {
        this.ytCurrentKey = key;
        if (parsed.listId) {
          this.ytPlayer.loadPlaylist({ list: parsed.listId, listType: 'playlist', index: 0 });
          try {
            this.ytPlayer.setLoop?.(s.loop !== false);
            this.ytPlayer.setShuffle?.(Boolean(s.shuffle));
          } catch {}
        } else if (parsed.videoId) {
          this.ytPlayer.loadVideoById(parsed.videoId);
        }
      }
      try {
        this.ytPlayer.setVolume(0);
        this.ytPlayer.playVideo();
        this.isPlaying = true;
        this._rampVolume(0, this.getTargetVolume(), s.fadeInSec ?? 2.0);
        this.onChange?.();
      } catch {}
      return true;
    }

    this.ytCurrentKey = key;
    return new Promise((resolve) => {
      const playerVars = {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        loop: s.loop !== false ? 1 : 0,
        playsinline: 1
      };
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        playerVars.origin = window.location.origin;
      }
      if (parsed.listId) {
        playerVars.listType = 'playlist';
        playerVars.list = parsed.listId;
      } else if (parsed.videoId && s.loop !== false) {
        playerVars.playlist = parsed.videoId;
      }

      this.ytPlayer = new YT.Player('sittuyin-yt-bgm-player', {
        width: '200',
        height: '200',
        videoId: parsed.videoId || undefined,
        playerVars,
        events: {
          onReady: (ev) => {
            this.ytReady = true;
            try {
              ev.target.setVolume(0);
              if (parsed.listId && !parsed.videoId) {
                ev.target.loadPlaylist({ list: parsed.listId, listType: 'playlist', index: 0 });
              } else {
                ev.target.playVideo();
              }
              ev.target.setLoop?.(s.loop !== false);
              ev.target.setShuffle?.(Boolean(s.shuffle));
              this.isPlaying = true;
              this._rampVolume(0, this.getTargetVolume(), s.fadeInSec ?? 2.0);
              this.onChange?.();
            } catch {}
            resolve(true);
          },
          onStateChange: (ev) => {
            // YT.PlayerState.ENDED === 0
            if (ev.data === 0 && this.getSettings().loop !== false) {
              try {
                if (parsed.listId) ev.target.nextVideo?.();
                else ev.target.playVideo?.();
              } catch {}
            }
          },
          onError: (ev) => {
            const code = ev?.data;
            this.isPlaying = false;
            if (code === 101 || code === 150) {
              this.ytLastError = 'Embedding disabled by uploader (YouTube error ' + code + '). Try another playlist or upload .mp3/.ogg files.';
            } else {
              this.ytLastError = 'Unable to play this YouTube link (error ' + code + '). Check the URL or upload .mp3/.ogg files.';
            }
            this.onChange?.();
            resolve(false);
          }
        }
      });
    });
  }

  async startBackgroundPlayback() {
    if (!this.hasPlayableSource() || this.isMuted) return false;
    if (this.isYouTubeMode()) {
      return this.playYouTube();
    }
    const idx = this.currentIndex >= 0 ? this.currentIndex : 0;
    return this.playTrackAt(idx);
  }

  addTrackFromFile(file, forcedId = null) {
    const id = forcedId || `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const url = URL.createObjectURL(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const assetPath = `assets/music/${id}_${safeName}`;
    const track = { id, name: file.name, url, blob: file, assetPath };
    this.tracks.push(track);
    this._syncPlaylistConfig();
    if (this.currentIndex === -1) this.currentIndex = 0;
    this.onChange?.();
    return track;
  }

  removeTrack(id) {
    const idx = this.tracks.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const [removed] = this.tracks.splice(idx, 1);
    if (removed.url) URL.revokeObjectURL(removed.url);

    if (idx === this.currentIndex) {
      this.stopImmediate();
      this.currentIndex = this.tracks.length ? Math.min(idx, this.tracks.length - 1) : -1;
    } else if (idx < this.currentIndex) {
      this.currentIndex--;
    }
    this._syncPlaylistConfig();
    this.onChange?.();
    return removed;
  }

  moveTrack(id, dir) {
    const idx = this.tracks.findIndex((t) => t.id === id);
    const nextIdx = idx + dir;
    if (idx === -1 || nextIdx < 0 || nextIdx >= this.tracks.length) return;
    const [item] = this.tracks.splice(idx, 1);
    this.tracks.splice(nextIdx, 0, item);
    if (this.currentIndex === idx) this.currentIndex = nextIdx;
    else if (this.currentIndex === nextIdx) this.currentIndex = idx;
    this._syncPlaylistConfig();
    this.onChange?.();
  }

  _syncPlaylistConfig() {
    if (!this.config.music) return;
    this.config.music.playlist = this.tracks.map((t) => ({
      id: t.id,
      name: t.name,
      assetPath: t.assetPath
    }));
  }

  getCurrentTrack() {
    if (this.isYouTubeMode()) {
      const p = parseYouTubeInput(this.getSettings().youtubeUrl);
      return p ? { name: p.listId ? `YouTube Playlist (${p.listId.slice(0, 10)}…)` : `YouTube (${p.videoId})` } : null;
    }
    if (this.currentIndex < 0 || this.currentIndex >= this.tracks.length) return null;
    return this.tracks[this.currentIndex];
  }

  async playTrackAt(index) {
    if (this.isYouTubeMode()) return this.playYouTube();
    if (!this.tracks.length) return false;
    try { this.ytPlayer?.pauseVideo?.(); } catch {}

    const safeIdx = ((index % this.tracks.length) + this.tracks.length) % this.tracks.length;
    const s = this.getSettings();

    const startNext = async () => {
      this.currentIndex = safeIdx;
      const track = this.tracks[this.currentIndex];
      this._endingFadeTriggered = false;
      this.audioEl.src = track.url;
      this.audioEl.currentTime = 0;
      this.audioEl.volume = 0;
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this._rampVolume(0, this.getTargetVolume(), s.fadeInSec ?? 2.0);
        this.onChange?.();
      } catch {
        this.isPlaying = false;
        this.onChange?.();
      }
    };

    if (this.isPlaying && !this.audioEl.paused && (s.fadeOutSec || 0) > 0.05) {
      this._rampVolume(this.audioEl.volume, 0, Math.min(s.fadeOutSec, 2.5), () => {
        this.audioEl.pause();
        startNext();
      });
    } else {
      await startNext();
    }
    return true;
  }

  async togglePlay() {
    const s = this.getSettings();
    if (this.isYouTubeMode()) {
      if (this.isPlaying) {
        this.isPlaying = false;
        this.onChange?.();
        this._rampVolume(this._ytCurrentVol, 0, s.fadeOutSec ?? 1.5, () => {
          try { this.ytPlayer?.pauseVideo?.(); } catch {}
        });
      } else {
        await this.playYouTube();
      }
      return;
    }

    if (!this.tracks.length) return;
    if (this.isPlaying && !this.audioEl.paused) {
      this.isPlaying = false;
      this.onChange?.();
      this._rampVolume(this.audioEl.volume, 0, s.fadeOutSec ?? 2.0, () => {
        this.audioEl.pause();
      });
    } else {
      if (this.currentIndex < 0) this.currentIndex = 0;
      const track = this.tracks[this.currentIndex];
      if (!this.audioEl.src || this.audioEl.src !== track.url) {
        await this.playTrackAt(this.currentIndex);
      } else {
        this.audioEl.volume = 0;
        try {
          await this.audioEl.play();
          this.isPlaying = true;
          this._rampVolume(0, this.getTargetVolume(), s.fadeInSec ?? 2.0);
          this.onChange?.();
        } catch {}
      }
    }
  }

  stopImmediate() {
    this._cancelFade();
    this.audioEl.pause();
    this.audioEl.currentTime = 0;
    try { this.ytPlayer?.pauseVideo?.(); } catch {}
    this._applyDriverVolume(0);
    this.isPlaying = false;
    this.onChange?.();
  }

  stopWithFade() {
    const s = this.getSettings();
    this.isPlaying = false;
    this.onChange?.();
    const startVol = this.isYouTubeMode() ? this._ytCurrentVol : this.audioEl.volume;
    this._rampVolume(startVol, 0, s.fadeOutSec ?? 2.0, () => {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      try { this.ytPlayer?.pauseVideo?.(); } catch {}
    });
  }

  nextTrack() {
    if (this.isYouTubeMode()) {
      try { this.ytPlayer?.nextVideo?.(); } catch {}
      return;
    }
    if (!this.tracks.length) return;
    const s = this.getSettings();
    if (s.shuffle && this.tracks.length > 1) {
      let pick = this.currentIndex;
      while (pick === this.currentIndex) pick = Math.floor(Math.random() * this.tracks.length);
      this.playTrackAt(pick);
    } else {
      this.playTrackAt(this.currentIndex + 1);
    }
  }

  prevTrack() {
    if (this.isYouTubeMode()) {
      try { this.ytPlayer?.previousVideo?.(); } catch {}
      return;
    }
    if (!this.tracks.length) return;
    this.playTrackAt(this.currentIndex - 1);
  }

  setVolume(vol) {
    this.config.music.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.isPlaying && !this._fadeRaf) {
      this._applyDriverVolume(this.getTargetVolume());
    }
    this.onChange?.();
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.isPlaying && !this._fadeRaf) {
      this._applyDriverVolume(this.getTargetVolume());
    }
    this.onChange?.();
  }

  _handleTimeUpdate() {
    if (!this.isPlaying || this._endingFadeTriggered) return;
    const dur = this.audioEl.duration;
    const cur = this.audioEl.currentTime;
    const fadeOut = this.getSettings().fadeOutSec || 0;
    if (Number.isFinite(dur) && dur > 1 && fadeOut > 0.1 && (dur - cur) <= fadeOut) {
      this._endingFadeTriggered = true;
      this._rampVolume(this.audioEl.volume, 0, Math.max(0.1, dur - cur));
    }
  }

  _handleTrackEnded() {
    const s = this.getSettings();
    if (!this.tracks.length) {
      this.isPlaying = false;
      this.onChange?.();
      return;
    }
    if (s.loop || this.currentIndex < this.tracks.length - 1 || s.shuffle) {
      this.isPlaying = false;
      this.nextTrack();
    } else {
      this.isPlaying = false;
      this.onChange?.();
    }
  }

  getExportTracks() {
    return this.tracks.map((t) => ({ path: t.assetPath, blob: t.blob }));
  }
}
