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

    this.callbacks.onStatus?.(`Connecting to room ${this.roomId}...`);
    this.peer = new window.Peer();

    this.peer.on('open', () => {
      const conn = this.peer.connect(this.getPeerId(this.roomId), { reliable: true });
      this.conn = conn;
      this.bindConnection(conn);
    });

    this.peer.on('error', (err) => {
      this.callbacks.onError?.(`Unable to join room ${this.roomId}: ${err.message || err.type}`);
    });
  }

  bindConnection(conn) {
    conn.on('open', () => {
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

  sendRestart() {
    this.localSetupCommitted = null;
    this.remoteSetupCommitted = null;
    this.matchFirstTurn = null;
    if (this.conn && this.connected) {
      this.conn.send({ type: 'restart' });
    }
  }

  disconnect() {
    clearInterval(this._keepAliveTimer);
    this._keepAliveTimer = null;
    this.connected = false;
    try { this.conn?.close(); } catch {}
    try { this.peer?.destroy(); } catch {}
    this.conn = null;
    this.peer = null;
  }
}
