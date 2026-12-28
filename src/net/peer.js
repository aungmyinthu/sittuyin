// Serverless P2P Multiplayer via PeerJS (WebRTC) with ?room=XXXXXX Invite Link & Hidden Setup Sync

export class PeerMultiplayer {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.peer = null;
    this.conn = null;
    this.roomId = null;
    this.isHost = false;
    this.localSide = 'red';
    this.connected = false;
    this.localNickname = '';
    this.remoteNickname = '';

    // Hidden simultaneous Free Setup commit/reveal buffers
    this.localSetupCommitted = null;
    this.remoteSetupCommitted = null;
    this.matchFirstTurn = null;
    this._keepAliveTimer = null;
    this._joinRetryTimer = null;
    this._joinRetryCount = 0;
  }

  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  getPeerId(roomCode) {
    return `sittuyin3d-room-${roomCode.toUpperCase()}`;
  }

  hostRoom() {
    if (!window.Peer) {
      this.callbacks.onError?.('PeerJS library not loaded.');
      return null;
    }
    this.disconnect();
    this.roomId = this.generateRoomCode();
    this.isHost = true;
    this.localSide = 'red';
    this.localSetupCommitted = null;
    this.remoteSetupCommitted = null;
    this.matchFirstTurn = null;

    this.callbacks.onStatus?.(`Creating room ${this.roomId}...`);
    this.peer = new window.Peer(this.getPeerId(this.roomId));

    this.peer.on('open', () => {
      const isFile = window.location.protocol === 'file:' || window.location.origin === 'null';
      const inviteUrl = isFile
        ? this.roomId
        : `${window.location.origin}${window.location.pathname}?room=${this.roomId}`;
      this.callbacks.onRoomCreated?.({ roomId: this.roomId, inviteUrl, localSide: this.localSide });
      this.callbacks.onStatus?.(`Waiting for opponent to join room ${this.roomId}...`);
    });

    this.peer.on('connection', (conn) => {
      this.conn = conn;
      this.bindConnection(conn);
    });

    this.peer.on('error', (err) => {
      this.callbacks.onError?.(`PeerJS error: ${err.message || err.type}`);
    });

    return this.roomId;
  }

  joinRoom(roomCode) {
    if (!window.Peer) {
      this.callbacks.onError?.('PeerJS library not loaded.');
      return;
    }
    this.disconnect();
    this.roomId = roomCode.trim().toUpperCase();
    this.isHost = false;
    this.localSide = 'black';
    this.localSetupCommitted = null;
    this.remoteSetupCommitted = null;
    this.matchFirstTurn = null;
    this._joinRetryCount = 0;

    // Immediately let the guest enter the 3D room and wait while connecting!
    this.callbacks.onJoiningRoom?.({ roomId: this.roomId, localSide: this.localSide, isHost: false });
    this.callbacks.onStatus?.(`Connecting to room ${this.roomId}...`);
    this.peer = new window.Peer();

    const attemptConnect = () => {
      if (!this.peer || this.peer.destroyed || this.connected) return;
      try {
        const conn = this.peer.connect(this.getPeerId(this.roomId), { reliable: true });
        this.conn = conn;
        this.bindConnection(conn);
      } catch {}
    };

    this.peer.on('open', () => {
      attemptConnect();
    });

    this.peer.on('error', (err) => {
      // If host hasn't opened the room yet (peer-unavailable), stay in room & auto-retry smoothly!
      if (err?.type === 'peer-unavailable' && !this.connected && this._joinRetryCount < 45) {
        this._joinRetryCount++;
        this.callbacks.onStatus?.(`Waiting for Host in room ${this.roomId}…`);
        clearTimeout(this._joinRetryTimer);
        this._joinRetryTimer = setTimeout(() => attemptConnect(), 2500);
        return;
      }
      this.callbacks.onError?.(`Unable to join room ${this.roomId}: ${err.message || err.type}`);
    });
  }

  bindConnection(conn) {
    conn.on('open', () => {
      clearTimeout(this._joinRetryTimer);
      this._joinRetryTimer = null;
      this.connected = true;
      clearInterval(this._keepAliveTimer);
      this._keepAliveTimer = setInterval(() => {
        if (this.conn && this.connected) {
          try { this.conn.send({ type: 'ping', t: Date.now() }); } catch {}
        }
      }, 20000);
      if (this.localNickname) {
        this.conn.send({ type: 'hello', nickname: this.localNickname });
      }
      // If this player already clicked Ready while waiting in the room before opponent connected, sync it right now!
      if (this.localSetupCommitted) {
        const payload = { type: 'setup-commit', pieces: this.localSetupCommitted };
        if (this.isHost) {
          if (!this.matchFirstTurn) this.matchFirstTurn = Math.random() < 0.5 ? 'red' : 'black';
          payload.firstTurn = this.matchFirstTurn;
        }
        try { this.conn.send(payload); } catch {}
      }
      this.callbacks.onConnected?.({
        roomId: this.roomId,
        localSide: this.localSide,
        isHost: this.isHost
      });
      this.callbacks.onStatus?.(`Connected (${this.localSide.toUpperCase()})`);
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'ping') {
        try { this.conn?.send({ type: 'pong', t: msg.t }); } catch {}
      } else if (msg.type === 'pong') {
        return;
      } else if (msg.type === 'hello') {
        this.remoteNickname = String(msg.nickname || '').trim().slice(0, 24);
        this.callbacks.onRemoteNickname?.(this.remoteNickname);
      } else if (msg.type === 'setup-commit') {
        this.remoteSetupCommitted = msg.pieces;
        if (!this.isHost && (msg.firstTurn === 'red' || msg.firstTurn === 'black')) {
          this.matchFirstTurn = msg.firstTurn;
        }
        this.callbacks.onOpponentSetupReady?.();
        this.checkSimultaneousReveal();
      } else if (msg.type === 'move') {
        this.callbacks.onRemoteMove?.(msg.move);
      } else if (msg.type === 'resign-request') {
        this.callbacks.onRemoteResignRequest?.(msg.fromSide);
      } else if (msg.type === 'resign-response') {
        this.callbacks.onRemoteResignResponse?.({
          accepted: Boolean(msg.accepted),
          losingSide: msg.losingSide
        });
      } else if (msg.type === 'resign') {
        this.callbacks.onRemoteResign?.(msg.side);
      } else if (msg.type === 'restart') {
        this.localSetupCommitted = null;
        this.remoteSetupCommitted = null;
        this.matchFirstTurn = null;
        this.callbacks.onRemoteRestart?.();
      }
    });

    conn.on('close', () => {
      clearInterval(this._keepAliveTimer);
      this._keepAliveTimer = null;
      this.connected = false;
      this.callbacks.onDisconnected?.();
    });
  }

  commitHiddenSetup(piecesList) {
    this.localSetupCommitted = piecesList;
    if (this.isHost) {
      this.matchFirstTurn = Math.random() < 0.5 ? 'red' : 'black';
    }
    if (this.conn && this.connected) {
      const payload = { type: 'setup-commit', pieces: piecesList };
      if (this.isHost) payload.firstTurn = this.matchFirstTurn;
      this.conn.send(payload);
    }
    this.checkSimultaneousReveal();
  }

  checkSimultaneousReveal() {
    if (this.localSetupCommitted && this.remoteSetupCommitted) {
      const redPieces = this.localSide === 'red' ? this.localSetupCommitted : this.remoteSetupCommitted;
      const blackPieces = this.localSide === 'black' ? this.localSetupCommitted : this.remoteSetupCommitted;
      const firstTurn = this.matchFirstTurn === 'black' ? 'black' : 'red';
      this.callbacks.onBothSetupsRevealed?.({ redPieces, blackPieces, firstTurn });
    }
  }

  sendMove(move) {
    if (this.conn && this.connected) {
      this.conn.send({ type: 'move', move });
    }
  }

  setNickname(name) {
    this.localNickname = String(name || '').trim().slice(0, 24);
    if (this.conn && this.connected) {
      this.conn.send({ type: 'hello', nickname: this.localNickname });
    }
  }

  sendResign(side) {
    if (this.conn && this.connected) {
      this.conn.send({ type: 'resign', side });
    }
  }

  sendResignRequest(fromSide) {
    if (this.conn && this.connected) {
      this.conn.send({ type: 'resign-request', fromSide });
      return true;
    }
    return false;
  }

  sendResignResponse(accepted, losingSide) {
    if (this.conn && this.connected) {
      this.conn.send({ type: 'resign-response', accepted: Boolean(accepted), losingSide });
      return true;
    }
    return false;
  }

  sendRestart() {
    this.localSetupCommitted = null;
    this.remoteSetupCommitted = null;
    this.matchFirstTurn = null;
    if (this.conn && this.connected) {
      this.conn.send({ type: 'restart' });
    }
  }

  disconnect() {
    clearTimeout(this._joinRetryTimer);
    this._joinRetryTimer = null;
    clearInterval(this._keepAliveTimer);
    this._keepAliveTimer = null;
    this.connected = false;
    try { this.conn?.close(); } catch {}
    try { this.peer?.destroy(); } catch {}
    this.conn = null;
    this.peer = null;
  }
}
