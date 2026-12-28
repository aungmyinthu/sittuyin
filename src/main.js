import * as THREE from 'three';
import {
  createDefaultConfig,
  THEME_PRESETS,
  GRAPHICS_PRESETS,
  getMasterLayersForPreset,
  syncActivePresetMasterLayers,
  getGridCalibrationForPreset,
  syncActivePresetGridCalibration,
  getTransformForPreset,
  syncActivePresetTransform
} from './core/config.js?v=my7ov2bx';
import { persistence } from './core/persistence.js?v=my7ov2bx';
import { syncAssetCacheVersion, fetchCachedAssetBuffer } from './core/assetCache.js?v=my7ov2bx';
import { SittuyinEngine } from './core/engine.js?v=my7ov2bx';
import { audio } from './core/audio.js?v=my7ov2bx';
import { BackgroundMusicPlayer } from './core/musicPlayer.js?v=my7ov2bx';
import { applyMenuUiStyles, applyGameplayHudStyles, applyCustomCursor, buildScaledCursorDataUrl, initMobileLandscapeGuard, initResponsiveUiAutoFit, fitResponsiveUiToViewport } from './core/uiAppearance.js?v=my7ov2bx';
import { renderLoadingOverlayContent, setLoadingOverlayProgress } from './core/loadingOverlay.js?v=my7ov2bx';
import { SittuyinBoard, worldToSquare } from './assets/board.js?v=my7ov2bx';
import { PieceManager } from './assets/pieces.js?v=my7ov2bx';
import { AssetLoaderRegistry } from './assets/loaders.js?v=my7ov2bx';
import { applySavedGlbUiState, setGlbTextureSlot } from './assets/materialLayers.js?v=my7ov2bx';
import { CaptureAnimationController } from './animation/capture.js?v=my7ov2bx';
import {
  createInitialGameState,
  createEndgameDrillState,
  cloneState,
  clearMajorPiecesForSide,
  applyFormationToState,
  getValidSetupSquares,
  placeSetupPiece,
  removeSetupPiece,
  getLegalMovesForSquare,
  applyMove,
  findKing,
  isInCheck
} from './rules/sittuyin.js?v=my7ov2bx';
import { recordMatchResult, saveCustomSetup } from './rules/stats.js?v=my7ov2bx';
import { chooseBestMove } from './ai/aiEngine.js?v=my7ov2bx';
import { PeerMultiplayer } from './net/peer.js?v=my7ov2bx';
import { MainMenuUI } from './ui/menu.js?v=my7ov2bx';
import { PlaytestHUD } from './ui/playtestHud.js?v=my7ov2bx';

const IS_PRODUCTION = document.body.dataset.production === 'true';

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function deepMergeConfig(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(saved)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMergeConfig(out[k], v);
    } else if (v !== undefined) {
      out[k] = structuredClone(v);
    }
  }
  return out;
}

async function loadInitialConfig() {
  const cfg = createDefaultConfig();
  const applyDeviceGfx = (c) => {
    try {
      const savedTier = localStorage.getItem('sittuyin_gfx_tier');
      if (savedTier && GRAPHICS_PRESETS[savedTier]) c.graphics = savedTier;
    } catch {}
    return c;
  };
  if (window.__SITTUYIN_INLINE_CONFIG__) {
    return { config: applyDeviceGfx(deepMergeConfig(cfg, window.__SITTUYIN_INLINE_CONFIG__)), savedSnapshot: null };
  }
  if (IS_PRODUCTION) {
    try {
      const resp = await fetch('./config.json', { cache: 'no-store' });
      if (resp.ok) {
        const loaded = await resp.json();
        return { config: applyDeviceGfx(deepMergeConfig(cfg, loaded)), savedSnapshot: null };
      }
    } catch {}
    return { config: applyDeviceGfx(cfg), savedSnapshot: null };
  }

  const savedSnapshot = await persistence.loadProjectState();
  if (savedSnapshot?.config) {
    const merged = deepMergeConfig(cfg, savedSnapshot.config);
    // Upgrade legacy default loading overlay ('Loading' + old code presets) to Gold Progress Bar + 'Loading Sittuyin'
    if (
      merged.loadingUI?.mode === 'code' &&
      merged.loadingUI.codePreset !== 'custom-code' &&
      (!merged.loadingUI.text || merged.loadingUI.text === 'Loading')
    ) {
      merged.loadingUI.codePreset = 'gold-progress';
      merged.loadingUI.text = 'Loading Sittuyin';
      merged.loadingUI.accentColor = '#e0ae53';
    }
    return { config: applyDeviceGfx(merged), savedSnapshot };
  }
  return { config: applyDeviceGfx(cfg), savedSnapshot: null };
}

class SittuyinStudioApp {
  constructor(config, { deferSceneReveal = false, initialMode = 'editor' } = {}) {
    this.config = config;
    syncActivePresetMasterLayers(this.config, this.config.modelPreset);
    syncActivePresetGridCalibration(this.config, this.config.modelPreset);
    syncActivePresetTransform(this.config, this.config.modelPreset);
    this.appMode = IS_PRODUCTION ? 'menu' : initialMode;
    this.returnModeOnExit = IS_PRODUCTION ? 'menu' : 'editor';
    this._loadingCoverEl = null;
    this._prodAssetVersion = config.exportedAt || 'v1';
    this._loadedProdPresets = new Set();
    this._deferredProdPresets = new Map();
    this._presetLoadPromises = new Map();
    this.turnIdleSec = 0;
    this.pveHintVisible = false;
    this.playerNickname = '';
    try { this.playerNickname = (localStorage.getItem('sittuyin_player_nickname') || '').trim().slice(0, 24); } catch {}

    this.match = {
      type: 'pve',
      difficulty: 'medium',
      localSide: 'red',
      showHint: false,
      title: 'SITTUYIN • PLAYTEST',
      redLabel: 'Player 1',
      blackLabel: 'AI (Medium)',
      waitingForOpponentSetup: false,
      resultRecorded: false
    };

    this.gameState = createInitialGameState({ startInSetup: false, redFormation: 'myin-set', blackFormation: 'min-gyi-pone' });
    this.undoStates = [];
    this.selectedSquare = null;
    this.legalMoves = [];
    this.selectedReserveType = 'K';

    this.clocks = { red: 600, black: 600 };
    this._clockInterval = null;

    // 3D Core Setup
    const canvas = document.getElementById('webgl-canvas');
    this.engine = new SittuyinEngine(canvas, this.config);
    const theme = THEME_PRESETS[this.config.theme] || THEME_PRESETS['teak-lacquer'];
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;

    this.board = new SittuyinBoard(theme, gfx.textureScale);
    this.engine.scene.add(this.board.root);

    this.pieceManager = new PieceManager(this.config);
    this.engine.scene.add(this.pieceManager.root);
    this.pieceManager.syncFromGameState(this.gameState);

    if (deferSceneReveal) {
      // Never flash default procedural 3D models before custom GLBs restore on refresh
      this.board.root.visible = false;
      this.pieceManager.root.visible = false;
      this.showSceneLoadingCover();
    }

    this.loaders = new AssetLoaderRegistry();
    this.captureAnim = new CaptureAnimationController(this.engine, this.pieceManager, this.config);
    this.musicPlayer = new BackgroundMusicPlayer(this.config, () => {
      if (this.appMode === 'menu') this.menuUI?.render();
    });

    // Live UI asset URLs/Blobs (restored from IndexedDB & bundled on Export .ZIP / Standalone .HTML)
    this.bannerUrl = window.__SITTUYIN_INLINE_ASSETS__?.titleBanner || null;
    this.bannerBlob = null;
    this.menuBgUrl = window.__SITTUYIN_INLINE_ASSETS__?.menuBg || null;
    this.menuBgBlob = null;
    this.winBannerUrl = window.__SITTUYIN_INLINE_ASSETS__?.winBanner || null;
    this.winBannerBlob = null;
    this.drawBannerUrl = window.__SITTUYIN_INLINE_ASSETS__?.drawBanner || null;
    this.drawBannerBlob = null;
    this.loadingGifUrl = null;
    this.loadingGifBlob = null;
    this.buttonImageUrls = {};
    this.buttonImageBlobs = {};
    this.mediaLibrary = new Map(); // id -> { id, name, url, blob, mimeType }
    this.customCursorDataUrl = window.__SITTUYIN_INLINE_ASSETS__?.cursor || null;
    this.customCursorBlob = null;
    this.cursorStageDataUrls = {};

    applyMenuUiStyles(this.config.menuUI, this.menuBgUrl, (id) => this.resolveMediaUrl(id));
    applyGameplayHudStyles(this.config.gameplayUI, (id) => this.resolveMediaUrl(id));
    applyCustomCursor(this.config.cursor, this.customCursorDataUrl, this.cursorStageDataUrls);
    initMobileLandscapeGuard();
    initResponsiveUiAutoFit();
    audio.setVolume(this.config.soundFX?.volume ?? 0.8);

    this.board.applyFloorSurfaceConfig(this.config.floorSurface);
    this.applyConfigPbr();
    this.board.applyGridCalibration(this.config.gridCalibration);
    this.pieceManager.repositionAllBoardPieces();
    this.board.setShowRings(this.config.showSuggestionRings);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.aiWorker = null;
    this._aiReqId = 0;
    this.initAIWorker();

    this.peer = new PeerMultiplayer({
      onRoomCreated: ({ roomId, inviteUrl }) => {
        // Show Room Code, Invite Link & "Enter Match" button inside the Multiplayer modal first!
        this.menuUI.showInviteLink(inviteUrl, roomId);
      },
      onJoiningRoom: ({ roomId, localSide }) => {
        // Guest enters the 3D game room immediately while connecting (even if waiting for Host!)
        this.menuUI.closeModal();
        this.enterOnlinePvPRoom({ roomId, localSide: localSide || 'black', inviteUrl: '', connected: false });
      },
      onConnected: ({ roomId, localSide }) => {
        this.menuUI.closeModal();
        if (this.appMode === 'playtest' && this.match?.type === 'pvp-online' && this.match.roomId === roomId) {
          // Already waiting in the room — upgrade seamlessly to Connected without clearing placed setup pieces!
          this.match.opponentConnected = true;
          this.refreshOnlinePlayerLabels();
          this.hud.syncState(this.gameState, this.getHudMatchInfo());
          if (window.innerWidth <= 960 || window.innerHeight <= 540) {
            this.hud.toggleSidebar(true);
          }
          this.hud.showNoticeToast('Opponent connected! Ready to play.', 2600);
          audio.playSelect();
        } else {
          this.startOnlinePvPMatch(roomId, localSide);
        }
      },
      onOpponentSetupReady: () => {
        this.hud.syncState(this.gameState, this.getHudMatchInfo());
      },
      onBothSetupsRevealed: ({ redPieces, blackPieces, firstTurn }) => {
        applyFormationToState(this.gameState, 'red', redPieces);
        applyFormationToState(this.gameState, 'black', blackPieces);
        this.gameState.phase = 'playing';
        this.gameState.turn = firstTurn === 'black' ? 'black' : 'red';
        this.match.firstTurn = this.gameState.turn;
        this.match.waitingForOpponentSetup = false;
        this.match.opponentConnected = true;
        this.pieceManager.syncFromGameState(this.gameState);
        this.board.clearOverlays();
        this.hud.syncState(this.gameState, this.getHudMatchInfo());
        audio.playFanfare();
        this.engine.requestRender();
      },
      onRemoteMove: (move) => this.executeMove(move, { fromRemote: true }),
      onRemoteNickname: (remoteNick) => {
        if (!remoteNick || this.match?.type !== 'pvp-online') return;
        this.refreshOnlinePlayerLabels();
        this.hud.syncState(this.gameState, this.getHudMatchInfo());
      },
      onRemoteResignRequest: (fromSide) => this.handleIncomingGiveUpRequest(fromSide),
      onRemoteResignResponse: ({ accepted, losingSide }) => this.handleGiveUpResponse({ accepted, losingSide }),
      onRemoteResign: (side) => this.finalizeResign(side),
      onRemoteRestart: () => this.startOnlinePvPMatch(this.peer.roomId, this.peer.localSide),
      onDisconnected: () => {
        if (this.match?.type === 'pvp-online') {
          this.match.opponentConnected = false;
          this.match.pendingGiveUpBy = null;
          this.hud.hideGiveUpModal();
          this.refreshOnlinePlayerLabels();
          this.hud.syncState(this.gameState, this.getHudMatchInfo());
          this.hud.showNoticeToast('Opponent disconnected from room.', 4000);
        }
      },
      onError: (msg) => {
        if (this.appMode === 'playtest' && this.match?.type === 'pvp-online') {
          this.hud.showNoticeToast(msg, 4000);
        } else {
          alert(msg);
        }
      }
    });

    const appearanceCallbacks = {
      getConfig: () => this.config,
      getModelPresets: () => this.pieceManager.listModelPresets(),
      onSelectTheme: (themeId) => this.applyTheme(themeId),
      onSelectModelPreset: (presetId) => this.selectModelPreset(presetId),
      onUpdatePlayerAppearance: (side, patch) => this.updatePlayerAppearance(side, patch),
      onTogglePlayerMasterLayer: (side) => this.togglePlayerMasterLayer(side)
    };

    const gameUiRoot = document.getElementById('game-ui-root');
    this.menuUI = new MainMenuUI(gameUiRoot, {
      ...appearanceCallbacks,
      getBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.titleBanner) || this.bannerUrl,
      getButtonImages: () => this.buttonImageUrls,
      resolveMediaUrl: (id) => this.resolveMediaUrl(id),
      getMusicPlayer: () => this.musicPlayer,
      onReturnToEditor: () => this.switchAppMode('editor'),
      onOpenWebEditor: () => this.switchAppMode('web-editor'),
      onOpenCodex: (tab) => this.openCodexOverlay(tab),
      onBannerTransformChanged: () => {
        this.applyMenuAppearance();
        this.webUiEditor?.renderInspector();
        this.schedulePersist();
      },
      onStartMatch: (opts) => this.startMatch(opts),
      onStartTraining: (drill, customList) => this.startTraining(drill, customList),
      getNickname: () => this.playerNickname,
      onSetNickname: (nick) => this.setPlayerNickname(nick),
      onHostPvP: () => {
        this.peer.setNickname(this.playerNickname);
        this.peer.hostRoom();
      },
      onEnterHostedRoom: ({ roomId, inviteUrl }) => {
        this.enterOnlinePvPRoom({
          roomId,
          localSide: 'red',
          inviteUrl,
          connected: Boolean(this.peer?.connected)
        });
      },
      onJoinPvP: (code) => {
        this.peer.setNickname(this.playerNickname);
        this.peer.joinRoom(code);
      }
    });
    if (this.playerNickname) this.peer.setNickname(this.playerNickname);

    this.codexOverlayEl = null;
    this.codexOverlayIframe = null;
    this.codexOverlayLoadingEl = null;
    this.codexOverlayOpen = false;
    this.codexOverlayReady = false;
    this.codexOverlayDirty = false;

    window.addEventListener('message', (e) => {
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'codex-overlay-ready') {
        this.codexOverlayReady = true;
        this.codexOverlayLoadingEl?.classList.add('hidden');
        this.syncCodexOverlayState();
      } else if (msg.type === 'codex-overlay-close') {
        this.closeCodexOverlay(msg.action || null);
      }
    });

    // Press Esc on Main Menu to close an open modal/Codex first, or return straight to 3D Studio Editor
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.appMode !== 'menu') return;
      if (this.codexOverlayOpen) {
        e.preventDefault();
        this.closeCodexOverlay();
        return;
      }
      if (this.menuUI?.activeModal) {
        e.preventDefault();
        this.menuUI.closeModal();
        return;
      }
      if (!IS_PRODUCTION) {
        e.preventDefault();
        this.switchAppMode('editor');
      }
    });

    this.hud = new PlaytestHUD(gameUiRoot, {
      ...appearanceCallbacks,
      getWinBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.winBanner) || this.winBannerUrl,
      getLoseBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.loseBanner) || null,
      getDrawBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.drawBanner) || this.drawBannerUrl,
      resolveMediaUrl: (id) => this.resolveMediaUrl(id),
      getResultPopupConfig: () => this.config.menuUI?.resultPopup || {},
      getAudioState: () => ({
        muted: this.musicPlayer.isMuted && audio.muted,
        musicVol: this.config.music?.volume ?? 0.55,
        sfxVol: this.config.soundFX?.volume ?? 0.80
      }),
      onToggleMute: (muted) => {
        audio.setMuted(muted);
        this.musicPlayer.setMuted(muted);
      },
      onSetMusicVolume: (vol) => {
        this.musicPlayer.setVolume(vol);
        this.schedulePersist();
      },
      onSetSfxVolume: (vol) => {
        if (!this.config.soundFX) this.config.soundFX = { volume: 0.8, fadeMusicOnResult: true, slots: {} };
        this.config.soundFX.volume = vol;
        audio.setVolume(vol);
        this.schedulePersist();
      },
      onExit: () => {
        audio.stopResultAudio();
        this.hud.hideGiveUpModal();
        this.peer.disconnect();
        this.switchAppMode(this.returnModeOnExit);
      },
      onUndo: () => this.undoPlaytestMove(),
      onRestart: () => this.restartCurrentMatch(),
      onResign: () => this.handleResign(),
      onRespondGiveUp: (accepted) => this.respondToGiveUpModal(accepted),
      onOfferDraw: () => this.handleOfferDraw(),
      onRequestHint: () => this.requestAIHint(),
      onToggleRings: () => this.toggleSuggestionRings(),
      onCameraPreset: (presetId) => this.engine.transitionToPreset(presetId),
      onGraphicsChanged: (tierId) => this.applyGraphicsTier(tierId),
      onQuickFormation: (formId) => this.applyQuickSetupFormation(formId),
      onUndoSetup: () => this.undoSetupPlacement(),
      onClearSetup: () => this.clearLocalSetup(),
      onSaveCustomSetup: () => this.saveCurrentSetup(),
      onConfirmSetup: () => this.confirmLocalSetup(),
      onSelectReserveType: (t) => {
        this.selectedReserveType = t;
        this.refreshSetupHighlights();
      }
    });

    this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
    this.controls = null;
    this.editorUI = null;
    this.webUiEditor = null;

    this.bindViewportClicks();
    this.bindResizeAndTelemetry();
    this.startClockLoop();
  }

  async initEditorIfAvailable() {
    if (IS_PRODUCTION) return;
    const editorShell = document.getElementById('editor-shell');
    if (!editorShell) return;

    const [{ BlenderControls }, { EditorUI }, { WebUiEditor }] = await Promise.all([
      import('./editor/blenderControls.js'),
      import('./editor/editorUI.js'),
      import('./editor/webUiEditor.js')
    ]);

    this.controls = new BlenderControls(this.engine, {
      onSelectionChanged: (obj) => {
        this.editorUI?.refreshHierarchy();
        this.editorUI?.refreshTransformInspector();
        if (obj?.userData) {
          const et = obj.userData.entityType;
          let slotKey = null;
          if (et === 'piece') {
            const sideSlot = obj.userData.side ? `${obj.userData.side}_${obj.userData.pieceType}` : null;
            slotKey = (sideSlot && this.pieceManager.getGlbMaterialRecord(sideSlot)) ? sideSlot : obj.userData.pieceType;
          } else if (et === 'board' || et === 'trayLeft' || et === 'trayRight' || et === 'floorSurface') {
            slotKey = et;
          }
          if (slotKey && this.pieceManager.getGlbMaterialRecord(slotKey)) {
            this.editorUI?.pbrPanel?.focusGlbSlot(slotKey);
          }
        }
      },
      onTransformChanged: () => this.editorUI?.refreshTransformInspector(),
      onPieceUniformScaleFromGizmo: (pieceType, effScale) => {
        const globalScale = this.config.gridCalibration?.pieceScale || 1.0;
        const relScale = Math.max(0.02, Math.min(10.0, effScale / globalScale));
        this.setPieceUniformScale(pieceType, relScale);
      },
      onPieceUniformScaleReset: (pieceType) => {
        this.setPieceUniformScale(pieceType, 1.0);
        this.editorUI?.refreshTransformInspector();
      },
      onToolChanged: (tool) => this.editorUI?.syncToolHighlight(tool),
      onModalTransform: (modal) => this.editorUI?.updateModalBanner(modal),
      onToggleLeftPanel: () => this.editorUI?.toggleLeftPanel(),
      onToggleRightPanel: () => this.editorUI?.toggleRightPanel(),
      onToggleRings: () => this.toggleSuggestionRings(),
      onPlaytestUndo: () => this.undoPlaytestMove(),
      onStatus: (m) => this.editorUI?.setStatus(m)
    });

    this.editorUI = new EditorUI(editorShell, {
      config: this.config,
      engine: this.engine,
      board: this.board,
      pieceManager: this.pieceManager,
      controls: this.controls,
      loaders: this.loaders,
      captureAnim: this.captureAnim,
      musicPlayer: this.musicPlayer,
      onSwitchMode: (mode) => {
        if (mode === 'playtest') {
          this.returnModeOnExit = 'editor';
          this.startMatch({ mode: 'pve', difficulty: 'medium', freeSetup: false, formation: 'myin-set' });
        } else {
          this.switchAppMode(mode);
        }
      },
      onToggleRings: () => this.toggleSuggestionRings(),
      onGraphicsChanged: (tier) => this.applyGraphicsTier(tier),
      onSelectModelPreset: (presetId) => this.selectModelPreset(presetId),
      onDeleteModelPreset: (presetId) => this.deleteModelPreset(presetId),
      onGridCalibrationChanged: (cal) => this.applyGridCalibration(cal),
      onFloorSurfaceChanged: (patch) => this.applyFloorSurfaceConfig(patch),
      onPieceUniformScaleChanged: (type, scale) => this.setPieceUniformScale(type, scale),
      onPieceFacingRotationChanged: (side, type, deg) => this.setPieceFacingRotation(side, type, deg),
      onMenuUiChanged: () => this.applyMenuAppearance(),
      onCursorChanged: (dataUrl, file) => this.updateCustomCursor(dataUrl, file),
      onBannerChanged: (file) => this.updateBannerImage(file),
      onMenuBgChanged: (file) => this.updateMenuBgImage(file),
      onWinBannerChanged: (file) => this.updateWinBannerImage(file),
      onDrawBannerChanged: (file) => this.updateDrawBannerImage(file),
      onGameplayUiChanged: () => {
        this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
        applyGameplayHudStyles(this.config.gameplayUI, (id) => this.resolveMediaUrl(id));
      },
      onImportConfigJson: (loaded) => this.importConfigJson(loaded),
      onMusicStateChanged: () => { if (this.appMode === 'menu') this.menuUI.render(); },
      getExtraExportAssets: () => this.getExtraUiExportAssets(),
      getExportSnapshot: () => this.getPersistenceSnapshot(),
      onClearUnusedMediaId: (mediaId) => this.purgeUnusedMediaIdFromMemory(mediaId),
      onAfterCleanUnusedAssets: () => this.afterCleanUnusedAssets(),
      onPersist: () => this.schedulePersist(),
      onResetProject: () => this.resetSavedProject()
    });

    this.engine.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.appMode === 'editor' && !this.controls.modalTransform) {
        this.editorUI.contextMenu.open(e.clientX, e.clientY, Boolean(this.controls.selectedObject));
      }
    });

    const webEditorShell = document.getElementById('web-ui-editor-shell');
    if (webEditorShell) {
      this.webUiEditor = new WebUiEditor(webEditorShell, {
        config: this.config,
        menuUI: this.menuUI,
        hud: this.hud,
        musicPlayer: this.musicPlayer,
        listMediaLibrary: () => this.listMediaLibrary(),
        resolveMediaUrl: (id) => this.resolveMediaUrl(id),
        onAddMediaFile: (file) => this.addMediaFile(file),
        onDeleteMediaFile: (id) => this.deleteMediaFile(id),
        onAssignMediaRef: (slot, mediaId) => this.assignMediaRef(slot, mediaId),
        getBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.titleBanner) || this.bannerUrl,
        getMenuBgUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.menuBg) || this.menuBgUrl,
        getWinBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.winBanner) || this.winBannerUrl,
        getDrawBannerUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.drawBanner) || this.drawBannerUrl,
        getLoadingGifUrl: () => this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.loadingGif) || this.loadingGifUrl,
        getButtonImages: () => this.buttonImageUrls,
        onSwitchMode: (mode) => {
          if (mode === 'playtest') {
            this.returnModeOnExit = 'web-editor';
            this.startMatch({ mode: 'pve', difficulty: 'medium', freeSetup: false, formation: 'myin-set' });
          } else {
            this.switchAppMode(mode);
          }
        },
        onOpenExportModal: () => this.editorUI?.openExportModal?.(),
        onViewportResize: () => this.engine.resize(),
        onMenuUiChanged: () => this.applyMenuAppearance(),
        onGameplayUiChanged: () => {
          this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
          applyGameplayHudStyles(this.config.gameplayUI, (id) => this.resolveMediaUrl(id));
        },
        onBannerChanged: (f) => this.updateBannerImage(f),
        onMenuBgChanged: (f) => this.updateMenuBgImage(f),
        onWinBannerChanged: (f) => this.updateWinBannerImage(f),
        onDrawBannerChanged: (f) => this.updateDrawBannerImage(f),
        onLoadingGifChanged: (f) => this.updateLoadingGifImage(f),
        onButtonImageChanged: (k, f) => this.updateButtonImage(k, f),
        onCursorChanged: (dataUrl, f) => this.updateCustomCursor(dataUrl, f),
        onPersist: () => this.schedulePersist()
      });
    }
  }

  initAIWorker() {
    this._workerFailed = false;
    try {
      this.aiWorker = new Worker(new URL('./ai/ai.worker.js', import.meta.url), { type: 'module' });
      this.aiWorker.onmessage = (e) => {
        const { type, move, requestId } = e.data || {};
        if (type === 'bestMove' && move) {
          this._handleAIResult(move, requestId);
        }
      };
      this.aiWorker.onerror = (err) => {
        console.warn('AI Worker runtime error — switching to direct inline AI engine:', err?.message || err);
        this._workerFailed = true;
        try { this.aiWorker?.terminate(); } catch {}
        this.aiWorker = null;
      };
    } catch (err) {
      console.warn('AI Worker unavailable — using direct inline AI engine:', err);
      this._workerFailed = true;
      this.aiWorker = null;
    }
  }

  _handleAIResult(move, requestId) {
    if (!move) return;
    if (requestId === this._hintReqId) {
      this.selectedSquare = { ...move.from };
      this.legalMoves = [move];
      this.renderPlaytestOverlays();
      audio.playSelect();
    } else if (requestId === this._aiReqId && this.appMode === 'playtest' && this.gameState.phase === 'playing') {
      this.executeMove(move);
    }
  }

  showSceneLoadingCover() {
    const host = document.getElementById('viewport-host');
    if (!host) return;
    if (!this._loadingCoverEl) {
      const div = document.createElement('div');
      div.className = 'asset-loading-cover';
      host.appendChild(div);
      this._loadingCoverEl = div;
    }
    const lBgUrl = this.config.loadingUI?.bgImageId ? this.resolveMediaUrl(this.config.loadingUI.bgImageId) : null;
    renderLoadingOverlayContent(this._loadingCoverEl, this.config.loadingUI, this.loadingGifUrl, lBgUrl);
  }

  revealSceneAfterLoad() {
    this.board.root.visible = true;
    this.pieceManager.root.visible = true;
    if (this._loadingCoverEl) {
      this._loadingCoverEl.remove();
      this._loadingCoverEl = null;
    }
    this.engine.requestRender();
  }

  applyConfigPbr() {
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;
    this.board.applyPbr(this.config.pbrOverrides.board, gfx.useClearcoat);
    this.board.applySideBoardsPbr(this.config.pbrOverrides.sideBoards, gfx.useClearcoat);
    this.board.applyFloorPbr(this.config.pbrOverrides.floorSurface, gfx.useClearcoat);
    this.pieceManager.applyPbr('red', this.config.pbrOverrides.redPiece, gfx.useClearcoat);
    this.pieceManager.applyPbr('black', this.config.pbrOverrides.blackPiece, gfx.useClearcoat);
    const activePreset = this.pieceManager.getActiveModelPreset();
    if (activePreset && !activePreset.boardGlb && activePreset.boardImageTex) {
      this.board.applyPresetBoardImage(activePreset.boardImageTex);
    }
    if (activePreset && !activePreset.floorGlb && activePreset.floorImageTex) {
      this.board.applyPresetFloorImage(activePreset.floorImageTex);
    }
  }

  applyFloorSurfaceConfig(patch) {
    this.config.floorSurface = { ...this.config.floorSurface, ...patch };
    this.board.applyFloorSurfaceConfig(this.config.floorSurface);
    this.applyConfigPbr();
    this.engine.requestRender();
    this.schedulePersist();
  }

  async addMediaFile(file, forcedId = null, persist = true) {
    if (!file) return null;
    const id = forcedId || `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const prev = this.mediaLibrary.get(id);
    if (prev?.url) URL.revokeObjectURL(prev.url);
    const url = URL.createObjectURL(file);
    const rec = { id, name: file.name, url, blob: file, mimeType: file.type || 'image/png' };
    this.mediaLibrary.set(id, rec);
    if (!Array.isArray(this.config.mediaLibrary)) this.config.mediaLibrary = [];
    if (!this.config.mediaLibrary.some((m) => m.id === id)) {
      this.config.mediaLibrary.push({ id, name: file.name, mimeType: rec.mimeType });
    }
    if (persist && !IS_PRODUCTION) {
      await persistence.saveBinaryAsset(`media::${id}`, { file, kind: 'ui-media', meta: { id } });
    }
    return rec;
  }

  resolveMediaUrl(id) {
    if (!id) return null;
    return this.mediaLibrary.get(id)?.url || null;
  }

  listMediaLibrary() {
    return Array.from(this.mediaLibrary.values());
  }

  purgeUnusedMediaIdFromMemory(mediaId) {
    if (!mediaId) return;
    const rec = this.mediaLibrary.get(mediaId);
    if (rec?.url && rec.url.startsWith('blob:')) {
      try { URL.revokeObjectURL(rec.url); } catch {}
    }
    this.mediaLibrary.delete(mediaId);
    if (Array.isArray(this.config.mediaLibrary)) {
      this.config.mediaLibrary = this.config.mediaLibrary.filter((m) => m.id !== mediaId);
    }
  }

  afterCleanUnusedAssets() {
    this.webUiEditor?.renderInspector();
    this.menuUI?.render();
    this.schedulePersist();
  }

  async deleteMediaFile(mediaId) {
    if (!mediaId) return false;
    const rec = this.mediaLibrary.get(mediaId);
    if (rec?.url && rec.url.startsWith('blob:')) {
      try { URL.revokeObjectURL(rec.url); } catch {}
    }
    this.mediaLibrary.delete(mediaId);
    if (Array.isArray(this.config.mediaLibrary)) {
      this.config.mediaLibrary = this.config.mediaLibrary.filter((m) => m.id !== mediaId);
    }
    if (!IS_PRODUCTION) {
      await persistence.deleteBinaryAsset(`media::${mediaId}`);
    }

    // Clear any references pointing to this deleted mediaId across Menu, Buttons, HUD, Codex & Cursors
    const refs = this.config.menuUI?.mediaRefs;
    if (refs) {
      Object.keys(refs).forEach((k) => { if (refs[k] === mediaId) refs[k] = null; });
    }
    const bStyles = this.config.menuUI?.buttonStyles;
    if (bStyles) {
      Object.values(bStyles).forEach((st) => {
        ['normal', 'hover', 'active'].forEach((s) => {
          if (st?.[s]?.imgId === mediaId) st[s].imgId = null;
        });
      });
    }
    const hStyle = this.config.gameplayUI?.style;
    if (hStyle) {
      ['bgImageId', 'btnNormalImgId', 'btnHoverImgId'].forEach((k) => {
        if (hStyle[k] === mediaId) hStyle[k] = null;
      });
    }
    const cdx = this.config.codexUI;
    if (cdx) {
      ['canvasBgImageId', 'sidebarBgImageId', 'cardBgImageId'].forEach((k) => {
        if (cdx[k] === mediaId) cdx[k] = null;
      });
    }
    const cStages = this.config.cursor?.stages;
    if (cStages) {
      Object.values(cStages).forEach((st) => {
        if (st?.imgId === mediaId) st.imgId = null;
      });
    }
    const rPop = this.config.menuUI?.resultPopup;
    if (rPop) {
      ['cardBgImgId', 'winCardBgImgId', 'loseCardBgImgId', 'drawCardBgImgId', 'btnNormalImgId', 'btnHoverImgId'].forEach((k) => {
        if (rPop[k] === mediaId) rPop[k] = null;
      });
    }

    this.applyMenuAppearance();
    this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
    await this.refreshCustomCursors();
    this.webUiEditor?.pushCodexStateToIframe?.();
    this.schedulePersist();
    return true;
  }

  assignMediaRef(slot, mediaId) {
    if (!this.config.menuUI.mediaRefs) this.config.menuUI.mediaRefs = {};
    this.config.menuUI.mediaRefs[slot] = mediaId || null;
    if (slot === 'menuBg') {
      applyMenuUiStyles(this.config.menuUI, this.resolveMediaUrl(mediaId) || this.menuBgUrl, (id) => this.resolveMediaUrl(id));
    }
    if (slot === 'titleBanner' || slot === 'menuBg') {
      this.menuUI.render();
    }
    if (slot === 'winBanner' || slot === 'loseBanner' || slot === 'drawBanner') {
      if (this.appMode === 'playtest') this.hud.syncState(this.gameState, this.getHudMatchInfo());
      if (this.appMode === 'web-editor') this.webUiEditor?.syncStagePreview?.();
    }
    if (slot === 'loadingGif' && this._loadingCoverEl) {
      const lBgUrl = this.config.loadingUI?.bgImageId ? this.resolveMediaUrl(this.config.loadingUI.bgImageId) : null;
      renderLoadingOverlayContent(this._loadingCoverEl, this.config.loadingUI, this.resolveMediaUrl(mediaId) || this.loadingGifUrl, lBgUrl);
    }
  }

  applyMenuAppearance() {
    const resolvedBg = this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.menuBg) || this.menuBgUrl;
    applyMenuUiStyles(this.config.menuUI, resolvedBg, (id) => this.resolveMediaUrl(id));
    applyGameplayHudStyles(this.config.gameplayUI, (id) => this.resolveMediaUrl(id));
    this.menuUI.render();
    if (this.appMode === 'playtest') {
      this.hud.syncState(this.gameState, this.getHudMatchInfo());
    } else if (this.appMode === 'web-editor' && this.webUiEditor?.activePage === 'results') {
      this.webUiEditor.syncStagePreview();
    }
  }

  updateBannerImage(file) {
    if (this.bannerUrl && this.bannerUrl.startsWith('blob:')) URL.revokeObjectURL(this.bannerUrl);
    if (file) {
      this.bannerBlob = file;
      this.bannerUrl = URL.createObjectURL(file);
      this.config.customAssets.titleBanner = `assets/ui/banner_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    } else {
      this.bannerBlob = null;
      this.bannerUrl = null;
      delete this.config.customAssets.titleBanner;
    }
    this.menuUI.render();
  }

  updateWinBannerImage(file) {
    if (this.winBannerUrl && this.winBannerUrl.startsWith('blob:')) URL.revokeObjectURL(this.winBannerUrl);
    if (file) {
      this.winBannerBlob = file;
      this.winBannerUrl = URL.createObjectURL(file);
      this.config.customAssets.winBanner = `assets/ui/winbanner_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    } else {
      this.winBannerBlob = null;
      this.winBannerUrl = null;
      delete this.config.customAssets.winBanner;
    }
    if (this.appMode === 'playtest') this.hud.syncState(this.gameState, this.getHudMatchInfo());
  }

  updateDrawBannerImage(file) {
    if (this.drawBannerUrl && this.drawBannerUrl.startsWith('blob:')) URL.revokeObjectURL(this.drawBannerUrl);
    if (file) {
      this.drawBannerBlob = file;
      this.drawBannerUrl = URL.createObjectURL(file);
      this.config.customAssets.drawBanner = `assets/ui/drawbanner_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    } else {
      this.drawBannerBlob = null;
      this.drawBannerUrl = null;
      delete this.config.customAssets.drawBanner;
    }
    if (this.appMode === 'playtest') this.hud.syncState(this.gameState, this.getHudMatchInfo());
  }

  updateMenuBgImage(file) {
    if (this.menuBgUrl && this.menuBgUrl.startsWith('blob:')) URL.revokeObjectURL(this.menuBgUrl);
    if (file) {
      this.menuBgBlob = file;
      this.menuBgUrl = URL.createObjectURL(file);
      this.config.customAssets.menuBg = `assets/ui/menubg_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    } else {
      this.menuBgBlob = null;
      this.menuBgUrl = null;
      delete this.config.customAssets.menuBg;
    }
    applyMenuUiStyles(this.config.menuUI, this.menuBgUrl, (id) => this.resolveMediaUrl(id));
    this.menuUI.render();
  }

  updateLoadingGifImage(file) {
    if (this.loadingGifUrl && this.loadingGifUrl.startsWith('blob:')) URL.revokeObjectURL(this.loadingGifUrl);
    if (file) {
      this.loadingGifBlob = file;
      this.loadingGifUrl = URL.createObjectURL(file);
      this.config.customAssets.loadingGif = `assets/ui/loading_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    } else {
      this.loadingGifBlob = null;
      this.loadingGifUrl = null;
      delete this.config.customAssets.loadingGif;
    }
    if (this._loadingCoverEl) {
      const lBgUrl = this.config.loadingUI?.bgImageId ? this.resolveMediaUrl(this.config.loadingUI.bgImageId) : null;
    renderLoadingOverlayContent(this._loadingCoverEl, this.config.loadingUI, this.loadingGifUrl, lBgUrl);
    }
  }

  updateButtonImage(key, file) {
    if (this.buttonImageUrls[key] && this.buttonImageUrls[key].startsWith('blob:')) {
      URL.revokeObjectURL(this.buttonImageUrls[key]);
    }
    if (file) {
      this.buttonImageBlobs[key] = file;
      this.buttonImageUrls[key] = URL.createObjectURL(file);
    } else {
      delete this.buttonImageBlobs[key];
      delete this.buttonImageUrls[key];
    }
    this.menuUI.render();
  }

  async refreshCustomCursors() {
    const cur = this.config.cursor || {};
    const sizePx = cur.sizePx || 32;
    const stages = cur.stages || {};
    const stageDataUrls = {};
    for (const stageKey of ['default', 'pointer', 'grab', 'grabbing']) {
      const st = stages[stageKey];
      if (st?.enabled && st.imgId) {
        const mediaUrl = this.resolveMediaUrl(st.imgId);
        if (mediaUrl) {
          try {
            stageDataUrls[stageKey] = await buildScaledCursorDataUrl(mediaUrl, sizePx);
          } catch {}
        }
      }
    }
    this.cursorStageDataUrls = stageDataUrls;
    applyCustomCursor(this.config.cursor, this.customCursorDataUrl, this.cursorStageDataUrls);
  }

  updateCustomCursor(dataUrl, file) {
    if (dataUrl !== undefined) this.customCursorDataUrl = dataUrl;
    if (file !== undefined) {
      this.customCursorBlob = file;
      if (file) this.config.customAssets.cursor = `assets/ui/cursor_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      else delete this.config.customAssets.cursor;
    }
    this.refreshCustomCursors();
  }

  getExtraUiExportAssets() {
    const out = [];
    if (this.bannerBlob && this.config.customAssets.titleBanner) {
      out.push({ key: 'titleBanner', path: this.config.customAssets.titleBanner, blob: this.bannerBlob });
    }
    if (this.menuBgBlob && this.config.customAssets.menuBg) {
      out.push({ key: 'menuBg', path: this.config.customAssets.menuBg, blob: this.menuBgBlob });
    }
    if (this.winBannerBlob && this.config.customAssets.winBanner) {
      out.push({ key: 'winBanner', path: this.config.customAssets.winBanner, blob: this.winBannerBlob });
    }
    if (this.drawBannerBlob && this.config.customAssets.drawBanner) {
      out.push({ key: 'drawBanner', path: this.config.customAssets.drawBanner, blob: this.drawBannerBlob });
    }
    if (this.customCursorBlob && this.config.customAssets.cursor) {
      out.push({ key: 'cursor', path: this.config.customAssets.cursor, blob: this.customCursorBlob });
    }
    audio.getExportSounds().forEach((s) => out.push(s));
    return out;
  }

  importConfigJson(loaded) {
    if (!loaded || typeof loaded !== 'object') return;
    const merged = deepMergeConfig(createDefaultConfig(), loaded);
    Object.keys(this.config).forEach((k) => delete this.config[k]);
    Object.assign(this.config, merged);

    this.engine.applyGraphicsPreset(this.config.graphics);
    this.engine.applyLighting(this.config.lighting);
    this.board.applyFloorSurfaceConfig(this.config.floorSurface);
    this.board.applyGridCalibration(this.config.gridCalibration);
    Object.entries(this.config.pivotOffsets || {}).forEach(([k, off]) => {
      if (k === 'board' || k === 'trayLeft' || k === 'trayRight' || k === 'floorSurface') this.board.setPivotOffset(off, k);
      else this.pieceManager.setPivotOffsetForType(k, off);
    });
    Object.entries(this.config.pieceScales || {}).forEach(([type, sc]) => {
      this.pieceManager.setPieceUniformScale(type, sc);
    });
    this.pieceManager.applyPieceRotations(this.config.pieceRotations);
    this.applyConfigPbr();
    this.pieceManager.repositionAllBoardPieces();
    this.board.setShowRings(this.config.showSuggestionRings);
    this.pieceManager.applyPresetNameOverrides(this.config.presetNameOverrides);
    this.pieceManager.applyPresetSplitSides(this.config.presetSplitSides);
    syncActivePresetMasterLayers(this.config, this.config.modelPreset);
    syncActivePresetGridCalibration(this.config, this.config.modelPreset);
    syncActivePresetTransform(this.config, this.config.modelPreset);
    this.applyActivePresetTransformsToScene();
    this.board.applyGridCalibration(this.config.gridCalibration);
    this.pieceManager.repositionAllBoardPieces();
    this.applyConfigPbr();
    applyMenuUiStyles(this.config.menuUI, this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.menuBg) || this.menuBgUrl, (id) => this.resolveMediaUrl(id));
    applyGameplayHudStyles(this.config.gameplayUI, (id) => this.resolveMediaUrl(id));
    this.refreshCustomCursors();
    this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
    audio.setVolume(this.config.soundFX?.volume ?? 0.8);
    setLoadingOverlayProgress(this._loadingCoverEl, 100);
    this.editorUI?.syncAllFromRestoredConfig();
    this.hud.syncRingsButton(this.config.showSuggestionRings);
    this.engine.requestRender();
    this.schedulePersist();
  }

  getPersistenceSnapshot() {
    const presetsSnap = this.pieceManager.exportPresetsSnapshot();
    return {
      config: structuredClone(this.config),
      customPresets: presetsSnap.customPresets,
      perGlbUiEdits: presetsSnap.perGlbUiEdits,
      savedAt: Date.now()
    };
  }

  schedulePersist() {
    if (IS_PRODUCTION || this._restoring || this._resetting) return;
    this.editorUI?.setSaveIndicator('Saving…');
    this.webUiEditor?.setSaveIndicator('Saving…');
    persistence.scheduleSaveState(
      () => this.getPersistenceSnapshot(),
      () => {
        this.editorUI?.setSaveIndicator('Local Saved ✓');
        this.webUiEditor?.setSaveIndicator('Local Saved ✓');
      },
      260
    );
  }

  async resetSavedProject() {
    this._resetting = true;
    await persistence.clearAll();
    window.location.reload();
  }

  async hydrateAssetsList(assets, { customPresets = [], perGlbUiEdits = {}, baseProgress = 15 } = {}) {
    // 1. Recreate any custom Whole Model Presets & apply any user-edited preset names
    if (customPresets?.length) {
      customPresets.forEach((cp) => {
        this.pieceManager.createCustomModelPreset(cp.name, cp.style || 'heritage', cp.id);
      });
    }
    this.pieceManager.applyPresetNameOverrides(this.config.presetNameOverrides);
    this.pieceManager.applyPresetSplitSides(this.config.presetSplitSides);

    let glbCount = 0;
    let texCount = 0;
    let hdriRestored = false;

    setLoadingOverlayProgress(this._loadingCoverEl, baseProgress);
    // 2. Load GLBs in parallel (2-3x faster boot!) so native materials exist before applying per-GLB textures & edits
    const glbItems = assets.filter((a) => a.kind === 'glb' && a.meta?.presetId && a.meta?.slotKey);
    let doneGlbs = 0;
    const glbSpan = Math.max(15, 85 - baseProgress);
    const parsedGlbs = await Promise.all(glbItems.map(async (item) => {
      try {
        const file = new File([item.buffer], item.name, { type: item.mimeType || 'model/gltf-binary' });
        const { presetId, slotKey } = item.meta;
        const { scene, name } = await this.loaders.loadGLBFile(file, slotKey);
        doneGlbs++;
        setLoadingOverlayProgress(this._loadingCoverEl, baseProgress + Math.round((doneGlbs / Math.max(1, glbItems.length)) * glbSpan));
        return { presetId, slotKey, scene, name };
      } catch (err) {
        doneGlbs++;
        console.warn('Failed to restore GLB:', item.name, err);
        return null;
      }
    }));
    setLoadingOverlayProgress(this._loadingCoverEl, 88);
    for (const g of parsedGlbs) {
      if (!g) continue;
      this.pieceManager.setGlbInPreset(g.presetId, g.slotKey, g.scene, g.name, this.board);
      glbCount++;
    }

    // 2b. Load per-preset custom Board & Floor/Carpet images (.png/.jpg/.webp) in parallel
    const presetImgItems = assets.filter((a) => a.kind === 'preset-image' && a.meta?.presetId && a.meta?.slotKey);
    const parsedPresetImgs = await Promise.all(presetImgItems.map(async (item) => {
      try {
        const file = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
        const { presetId, slotKey } = item.meta;
        const { texture, name } = await this.loaders.loadTextureFile(file, true, `preset_${presetId}_${slotKey}`);
        return { presetId, slotKey, texture, name };
      } catch (err) {
        console.warn('Failed to restore preset image:', item.name, err);
        return null;
      }
    }));
    for (const pImg of parsedPresetImgs) {
      if (!pImg) continue;
      this.pieceManager.setImageInPreset(pImg.presetId, pImg.slotKey, pImg.texture, pImg.name, this.board);
      texCount++;
    }

    // Activate saved Whole Model Preset (rebuilds board/trays/floor/pieces with this preset's own Master Layer, Grid & Transform state)
    const activePresetId = this.config.modelPreset || 'heritage-konbaung';
    const ml = syncActivePresetMasterLayers(this.config, activePresetId);
    syncActivePresetGridCalibration(this.config, activePresetId);
    syncActivePresetTransform(this.config, activePresetId);
    this.board.overwriteBoardGlbMat = Boolean(ml.board);
    this.board.overwriteSideGlbMat = Boolean(ml.sideBoards);
    this.board.overwriteFloorGlbMat = Boolean(ml.floorSurface);
    this.pieceManager.overwriteGlb.red = Boolean(ml.redPiece);
    this.pieceManager.overwriteGlb.black = Boolean(ml.blackPiece);
    this.pieceManager.activateModelPreset(activePresetId, this.board);

    // Restore saved Per-GLB Layer 1 shader & UV edits
    for (const [compoundKey, savedUi] of Object.entries(perGlbUiEdits || {})) {
      const [presetId, slotKey] = compoundKey.split('::');
      const preset = this.pieceManager.modelPresets.get(presetId);
      const rec = preset?.glbRecords?.[slotKey];
      if (rec) applySavedGlbUiState(rec, savedUi);
    }

    // 3. Restore saved HDRI environment
    for (const item of assets.filter((a) => a.kind === 'hdri')) {
      try {
        const file = new File([item.buffer], item.name, { type: item.mimeType });
        const { texture, name } = await this.loaders.loadHDRIFile(file);
        this.engine.setCustomEnvironment(texture);
        if (this.editorUI?.lightingPanel) this.editorUI.lightingPanel.hdriName = name;
        hdriRestored = true;
      } catch (err) {
        console.warn('Failed to restore HDRI:', item.name, err);
      }
    }

    // 4. Restore saved custom PBR textures in parallel (both Per-GLB and Master Layer)
    const texItems = assets.filter((a) => a.kind === 'texture');
    const parsedTexs = await Promise.all(texItems.map(async (item) => {
      try {
        const file = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
        const { scope, target, presetId, slotKey, slot, isColor } = item.meta || {};
        const { texture, name } = await this.loaders.loadTextureFile(file, Boolean(isColor), `${scope}_${target || slotKey}_${slot}`);
        return { scope, target, presetId, slotKey, slot, texture, name };
      } catch (err) {
        console.warn('Failed to restore texture:', item.name, err);
        return null;
      }
    }));
    for (const t of parsedTexs) {
      if (!t) continue;
      if (t.scope === 'glb') {
        const preset = this.pieceManager.modelPresets.get(t.presetId);
        const rec = preset?.glbRecords?.[t.slotKey];
        if (rec) setGlbTextureSlot(rec, t.slot, t.texture, t.name);
      } else if (t.scope === 'master') {
        if (t.target === 'board' || t.target === 'sideBoards' || t.target === 'floorSurface') {
          this.board.setCustomTexture(t.target, t.slot, t.texture);
        } else if (t.target === 'redPiece' || t.target === 'blackPiece') {
          this.pieceManager.setCustomTexture(t.target === 'redPiece' ? 'red' : 'black', t.slot, t.texture);
        }
        if (this.editorUI?.pbrPanel) {
          this.editorUI.pbrPanel.loadedMasterNames[`${t.target}.${t.slot}`] = t.name;
        }
      }
      texCount++;
    }

    // 5. Restore UI Banner, Winner/Draw Banners, Menu BG, Custom Cursor & SFX / Win-Lose-Draw Audio
    let musicCount = 0;
    for (const item of assets) {
      try {
        if (item.kind === 'ui-banner') {
          const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          this.updateBannerImage(f);
          if (this.editorUI?.uiStudioPanel) this.editorUI.uiStudioPanel.bannerFileName = item.name;
        } else if (item.kind === 'ui-bg') {
          const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          this.updateMenuBgImage(f);
          if (this.editorUI?.uiStudioPanel) this.editorUI.uiStudioPanel.menuBgFileName = item.name;
        } else if (item.kind === 'ui-win-banner') {
          const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          this.updateWinBannerImage(f);
          if (this.editorUI?.uiStudioPanel) this.editorUI.uiStudioPanel.winBannerFileName = item.name;
        } else if (item.kind === 'ui-draw-banner') {
          const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          this.updateDrawBannerImage(f);
          if (this.editorUI?.uiStudioPanel) this.editorUI.uiStudioPanel.drawBannerFileName = item.name;
        } else if (item.kind === 'ui-loading-gif') {
          const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/gif' });
          this.updateLoadingGifImage(f);
        } else if (item.kind === 'ui-media') {
          const id = item.meta?.id;
          if (id) {
            const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
            await this.addMediaFile(f, id, false);
          }
        } else if (item.kind === 'ui-btn') {
          const key = item.meta?.key;
          if (key) {
            const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
            this.updateButtonImage(key, f);
          }
        } else if (item.kind === 'sfx') {
          const slot = item.meta?.slot;
          if (slot) {
            const f = new File([item.buffer], item.name, { type: item.mimeType || 'audio/mpeg' });
            audio.setCustomSound(slot, f);
          }
        } else if (item.kind === 'ui-cursor') {
          const f = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          const dataUrl = await buildScaledCursorDataUrl(f, this.config.cursor?.sizePx || 32);
          this.updateCustomCursor(dataUrl, f);
          if (this.editorUI?.uiStudioPanel) {
            this.editorUI.uiStudioPanel.cursorFileName = item.name;
            this.editorUI.uiStudioPanel.customCursorFile = f;
          }
        }
      } catch (err) {
        console.warn('Failed to restore UI/audio asset:', item.name, err);
      }
    }

    // 6. Restore Background Music Playlist in exact saved order
    const musicById = new Map();
    assets.filter((a) => a.kind === 'music').forEach((a) => {
      if (a.meta?.id) musicById.set(a.meta.id, a);
    });
    const savedOrder = (this.config.music?.playlist || []).map((p) => p.id);
    const orderedIds = [...savedOrder, ...Array.from(musicById.keys()).filter((id) => !savedOrder.includes(id))];
    for (const id of orderedIds) {
      const item = musicById.get(id);
      if (!item) continue;
      const f = new File([item.buffer], item.name, { type: item.mimeType || 'audio/mpeg' });
      this.musicPlayer.addTrackFromFile(f, id);
      musicCount++;
    }

    applyMenuUiStyles(this.config.menuUI, this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.menuBg) || this.menuBgUrl, (id) => this.resolveMediaUrl(id));
    applyGameplayHudStyles(this.config.gameplayUI, (id) => this.resolveMediaUrl(id));
    await this.refreshCustomCursors();
    this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
    audio.setVolume(this.config.soundFX?.volume ?? 0.8);

    // 7. Apply pivot offsets, piece scales, graphics tier, lighting, floor, PBR & grid calibration
    Object.entries(this.config.pivotOffsets || {}).forEach(([k, off]) => {
      if (k === 'board' || k === 'trayLeft' || k === 'trayRight' || k === 'floorSurface') this.board.setPivotOffset(off, k);
      else this.pieceManager.setPivotOffsetForType(k, off);
    });
    Object.entries(this.config.pieceScales || {}).forEach(([type, sc]) => {
      this.pieceManager.setPieceUniformScale(type, sc);
    });
    this.pieceManager.applyPieceRotations(this.config.pieceRotations);

    this.engine.applyGraphicsPreset(this.config.graphics);
    this.engine.applyLighting(this.config.lighting);
    this.board.applyFloorSurfaceConfig(this.config.floorSurface);
    this.board.applyGridCalibration(this.config.gridCalibration);
    this.applyConfigPbr();
    this.pieceManager.repositionAllBoardPieces();
    this.board.setShowRings(this.config.showSuggestionRings);

    setLoadingOverlayProgress(this._loadingCoverEl, 100);
    this.editorUI?.syncAllFromRestoredConfig();
    this.hud.syncRingsButton(this.config.showSuggestionRings);
    this.menuUI.render();
    this.engine.requestRender();

    return { glbCount, texCount, hdriRestored, musicCount };
  }

  async fetchProductionEntryBuffer(entry) {
    const inlineFiles = window.__SITTUYIN_INLINE_FILES__ || null;
    if (inlineFiles && inlineFiles[entry.path]?.b64) {
      return { buffer: base64ToUint8Array(inlineFiles[entry.path].b64).buffer, fromCache: true };
    }
    return fetchCachedAssetBuffer(entry.path, this._prodAssetVersion);
  }

  async loadProductionAssets() {
    const prod = this.config.productionAssets;
    if (!prod || !Array.isArray(prod.files) || prod.files.length === 0) {
      this.revealSceneAfterLoad();
      return;
    }
    this._restoring = true;
    try {
      this._prodAssetVersion = this.config.exportedAt || 'v1';
      await syncAssetCacheVersion(this._prodAssetVersion);

      const activePresetId = this.config.modelPreset || 'heritage-konbaung';
      const immediateEntries = [];
      this._deferredProdPresets = new Map();

      // Active-preset-first: load active 3D set + ALL UI/HDRI/Audio now, defer inactive 3D sets until selected!
      for (const entry of prod.files) {
        const entryPresetId = entry.meta?.presetId;
        const isPresetScoped = (
          entry.kind === 'glb' ||
          entry.kind === 'preset-image' ||
          (entry.kind === 'texture' && entry.meta?.scope === 'glb')
        );
        if (isPresetScoped && entryPresetId && entryPresetId !== activePresetId) {
          if (!this._deferredProdPresets.has(entryPresetId)) this._deferredProdPresets.set(entryPresetId, []);
          this._deferredProdPresets.get(entryPresetId).push(entry);
        } else {
          immediateEntries.push(entry);
        }
      }

      let downloaded = 0;
      const totalFiles = immediateEntries.length;
      setLoadingOverlayProgress(this._loadingCoverEl, 8);

      const results = await Promise.all(immediateEntries.map(async (entry) => {
        try {
          const { buffer } = await this.fetchProductionEntryBuffer(entry);
          downloaded++;
          setLoadingOverlayProgress(this._loadingCoverEl, 8 + Math.round((downloaded / Math.max(1, totalFiles)) * 42));
          if (!buffer) return null;
          return {
            name: entry.name,
            mimeType: entry.mimeType,
            kind: entry.kind,
            meta: entry.meta || {},
            buffer
          };
        } catch (err) {
          downloaded++;
          console.warn('Production asset failed to load:', entry.path, err);
          return null;
        }
      }));

      const loadedAssets = results.filter(Boolean);
      await this.hydrateAssetsList(loadedAssets, {
        customPresets: prod.customPresets || [],
        perGlbUiEdits: prod.perGlbUiEdits || {},
        baseProgress: 50
      });
      this._loadedProdPresets.add(activePresetId);
    } finally {
      this._restoring = false;
      this.revealSceneAfterLoad();
    }
  }

  async ensureProductionPresetLoaded(presetId) {
    if (!IS_PRODUCTION || this._loadedProdPresets.has(presetId)) return true;
    const entries = this._deferredProdPresets.get(presetId);
    if (!entries || entries.length === 0) {
      this._loadedProdPresets.add(presetId);
      return true;
    }
    if (this._presetLoadPromises.has(presetId)) {
      return this._presetLoadPromises.get(presetId);
    }

    const promise = (async () => {
      this.showSceneLoadingCover();
      setLoadingOverlayProgress(this._loadingCoverEl, 10);
      try {
        let fetched = 0;
        const fetchedEntries = await Promise.all(entries.map(async (entry) => {
          try {
            const { buffer } = await this.fetchProductionEntryBuffer(entry);
            fetched++;
            setLoadingOverlayProgress(this._loadingCoverEl, 10 + Math.round((fetched / Math.max(1, entries.length)) * 45));
            if (!buffer) return null;
            return { ...entry, buffer };
          } catch (err) {
            fetched++;
            console.warn('Deferred preset asset failed:', entry.path, err);
            return null;
          }
        }));

        const valid = fetchedEntries.filter(Boolean);
        const glbItems = valid.filter((a) => a.kind === 'glb' && a.meta?.slotKey);
        let parsedCount = 0;
        const parsedGlbs = await Promise.all(glbItems.map(async (item) => {
          try {
            const file = new File([item.buffer], item.name, { type: item.mimeType || 'model/gltf-binary' });
            const { scene, name } = await this.loaders.loadGLBFile(file, item.meta.slotKey);
            parsedCount++;
            setLoadingOverlayProgress(this._loadingCoverEl, 55 + Math.round((parsedCount / Math.max(1, glbItems.length)) * 35));
            return { presetId: item.meta.presetId, slotKey: item.meta.slotKey, scene, name };
          } catch (err) {
            parsedCount++;
            console.warn('Deferred GLB parse failed:', item.name, err);
            return null;
          }
        }));
        for (const g of parsedGlbs) {
          if (g) this.pieceManager.setGlbInPreset(g.presetId, g.slotKey, g.scene, g.name, this.board);
        }

        const imgItems = valid.filter((a) => a.kind === 'preset-image' && a.meta?.slotKey);
        await Promise.all(imgItems.map(async (item) => {
          try {
            const file = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
            const { texture, name } = await this.loaders.loadTextureFile(file, true, `preset_${presetId}_${item.meta.slotKey}`);
            this.pieceManager.setImageInPreset(presetId, item.meta.slotKey, texture, name, this.board);
          } catch {}
        }));

        const texItems = valid.filter((a) => a.kind === 'texture' && a.meta?.scope === 'glb');
        await Promise.all(texItems.map(async (item) => {
          try {
            const file = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
            const { slotKey, slot, isColor } = item.meta || {};
            const { texture, name } = await this.loaders.loadTextureFile(file, Boolean(isColor), `glb_${slotKey}_${slot}`);
            const preset = this.pieceManager.modelPresets.get(presetId);
            const rec = preset?.glbRecords?.[slotKey];
            if (rec) setGlbTextureSlot(rec, slot, texture, name);
          } catch {}
        }));

        const perGlbUiEdits = this.config.productionAssets?.perGlbUiEdits || {};
        for (const [compoundKey, savedUi] of Object.entries(perGlbUiEdits)) {
          const [pid, slotKey] = compoundKey.split('::');
          if (pid !== presetId) continue;
          const preset = this.pieceManager.modelPresets.get(presetId);
          const rec = preset?.glbRecords?.[slotKey];
          if (rec) applySavedGlbUiState(rec, savedUi);
        }

        setLoadingOverlayProgress(this._loadingCoverEl, 100);
        this._loadedProdPresets.add(presetId);
        return true;
      } finally {
        this._presetLoadPromises.delete(presetId);
        this.revealSceneAfterLoad();
      }
    })();

    this._presetLoadPromises.set(presetId, promise);
    return promise;
  }

  async restoreSavedAssets(savedSnapshot) {
    if (IS_PRODUCTION) {
      await this.loadProductionAssets();
      return;
    }
    this._restoring = true;
    try {
      const assets = await persistence.loadAllBinaryAssets();
      const { glbCount, texCount, hdriRestored, musicCount } = await this.hydrateAssetsList(assets, {
        customPresets: savedSnapshot?.customPresets || [],
        perGlbUiEdits: savedSnapshot?.perGlbUiEdits || {}
      });
      if (savedSnapshot || glbCount || texCount || hdriRestored || musicCount) {
        this.editorUI?.setStatus(`Restored saved local project (${glbCount} GLB, ${texCount} tex, ${musicCount} music${hdriRestored ? ', custom HDRI' : ''})`);
      }
    } finally {
      this._restoring = false;
      this.revealSceneAfterLoad();
    }
  }

  applyActivePresetTransformsToScene() {
    Object.entries(this.config.pivotOffsets || {}).forEach(([k, off]) => {
      if (k === 'board' || k === 'trayLeft' || k === 'trayRight' || k === 'floorSurface') {
        this.board.setPivotOffset(off, k);
      } else {
        this.pieceManager.setPivotOffsetForType(k, off);
      }
    });
    Object.entries(this.config.pieceScales || {}).forEach(([type, sc]) => {
      this.pieceManager.setPieceUniformScale(type, sc);
    });
    this.pieceManager.applyPieceRotations(this.config.pieceRotations);
  }

  // Whole-Preset 3D Model Set switch (loads THAT preset's own Master Layers, Grid Calibration & Transforms!)
  selectModelPreset(presetId) {
    if (!this.pieceManager.modelPresets.has(presetId)) return;
    if (IS_PRODUCTION && this._deferredProdPresets?.has(presetId) && !this._loadedProdPresets.has(presetId)) {
      this.config.modelPreset = presetId;
      this.ensureProductionPresetLoaded(presetId).then(() => {
        this._activateModelPresetNow(presetId);
        if (this.menuUI?.activeModal === 'theme') this.menuUI.openModal('theme');
      });
      return;
    }
    this._activateModelPresetNow(presetId);
  }

  _activateModelPresetNow(presetId) {
    if (!this.pieceManager.modelPresets.has(presetId)) return;
    const ml = syncActivePresetMasterLayers(this.config, presetId);
    const cal = syncActivePresetGridCalibration(this.config, presetId);
    syncActivePresetTransform(this.config, presetId);

    this.board.overwriteBoardGlbMat = Boolean(ml.board);
    this.board.overwriteSideGlbMat = Boolean(ml.sideBoards);
    this.board.overwriteFloorGlbMat = Boolean(ml.floorSurface);
    this.pieceManager.overwriteGlb.red = Boolean(ml.redPiece);
    this.pieceManager.overwriteGlb.black = Boolean(ml.blackPiece);

    // Sync pieceManager transform tables BEFORE rebuilding visuals so newly cloned visuals get this preset's exact pivot & rotation immediately
    this.applyActivePresetTransformsToScene();

    if (this.pieceManager.activateModelPreset(presetId, this.board)) {
      this.config.modelPreset = presetId;
      this.codexOverlayDirty = true;
      this.board.applyGridCalibration(cal);
      this.board.setAlignmentOverlayVisible(this.appMode === 'editor' && Boolean(cal.showOverlay));
      this.applyConfigPbr();
      this.applyActivePresetTransformsToScene();
      this.pieceManager.repositionAllBoardPieces();
      this.editorUI?.renderGlbLibrary();
      this.editorUI?.refreshTransformInspector();
      this.editorUI?.renderGridAlignInspector();
      this.editorUI?.syncGridOverlayButton(cal.showOverlay);
      this.editorUI?.pbrPanel?.render();
      this.engine.requestRender();
      this.schedulePersist();
    }
  }

  async deleteModelPreset(presetId) {
    const res = this.pieceManager.deleteModelPreset(presetId);
    if (!res) return false;
    const { deleted, nextId } = res;

    if (!deleted.customGlb) {
      if (!Array.isArray(this.config.deletedPresets)) this.config.deletedPresets = [];
      if (!this.config.deletedPresets.includes(presetId)) this.config.deletedPresets.push(presetId);
    }

    // Clean up all per-preset config entries & persisted binary assets
    delete this.config.presetNameOverrides?.[presetId];
    delete this.config.presetSplitSides?.[presetId];
    delete this.config.presetMasterLayers?.[presetId];
    delete this.config.presetGridCalibrations?.[presetId];
    delete this.config.presetTransforms?.[presetId];
    if (this.config.customAssets?.models) {
      Object.keys(this.config.customAssets.models).forEach((k) => {
        if (k.startsWith(`${presetId}.`)) delete this.config.customAssets.models[k];
      });
    }
    if (!IS_PRODUCTION) {
      await persistence.deleteBinaryAssetsByPrefix(`glb::${presetId}::`);
      await persistence.deleteBinaryAssetsByPrefix(`tex::glb::${presetId}::`);
      await persistence.deleteBinaryAssetsByPrefix(`img::${presetId}::`);
    }

    this.selectModelPreset(nextId);
    return true;
  }

  togglePlayerMasterLayer(side) {
    const pKey = side === 'red' ? 'redPiece' : 'blackPiece';
    const presetId = this.pieceManager.activeModelPresetId || this.config.modelPreset || 'heritage-konbaung';
    const presetMl = getMasterLayersForPreset(this.config, presetId);
    const next = !Boolean(presetMl[pKey]);
    presetMl[pKey] = next;
    syncActivePresetMasterLayers(this.config, presetId);
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;
    this.pieceManager.applyPbr(side, this.config.pbrOverrides[pKey], gfx.useClearcoat);
    this.editorUI?.pbrPanel?.render();
    this.engine.requestRender();
    this.schedulePersist();
  }

  // Independent per-player Color, Hue, Tint & GLB Blend Mode update (auto-enables Master Overlay for this side)
  updatePlayerAppearance(side, { shader, color, hueShiftDeg, tintIntensity, masterMode }) {
    const pKey = side === 'red' ? 'redPiece' : 'blackPiece';
    const presetId = this.pieceManager.activeModelPresetId || this.config.modelPreset || 'heritage-konbaung';
    const presetMl = getMasterLayersForPreset(this.config, presetId);
    if (!presetMl[pKey]) {
      presetMl[pKey] = true;
      syncActivePresetMasterLayers(this.config, presetId);
    }

    const pbr = this.config.pbrOverrides[pKey];
    pbr.overwriteGlbMaterials = true;
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;

    if (shader) {
      this.config.playerThemes[side].shader = shader;
      this.pieceManager.applyPlayerShaderPreset(side, shader, color || this.config.playerThemes[side].color, pbr, gfx.useClearcoat);
    }
    if (color !== undefined) {
      this.config.playerThemes[side].color = color;
      pbr.color = color;
      // Ensure picking a color swatch or custom color is always immediately visible if Tint Mix was at 0%
      if (tintIntensity === undefined && (pbr.tintIntensity ?? 0) < 0.15) {
        pbr.tintIntensity = 0.72;
        this.config.playerThemes[side].tintIntensity = 0.72;
      }
    }
    if (hueShiftDeg !== undefined) {
      this.config.playerThemes[side].hueShiftDeg = hueShiftDeg;
      pbr.hueShiftDeg = hueShiftDeg;
    }
    if (tintIntensity !== undefined) {
      this.config.playerThemes[side].tintIntensity = tintIntensity;
      pbr.tintIntensity = tintIntensity;
    }
    if (masterMode !== undefined) {
      this.config.playerThemes[side].masterMode = masterMode;
      pbr.masterMode = masterMode;
    }
    this.pieceManager.applyPbr(side, pbr, gfx.useClearcoat);
    this.editorUI?.pbrPanel?.render();
    this.engine.requestRender();
    this.schedulePersist();
  }

  applyTheme(themeId) {
    const theme = THEME_PRESETS[themeId];
    if (!theme) return;
    this.config.theme = themeId;
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;
    this.board.applyTheme(theme, gfx.textureScale);
    this.editorUI?.pbrPanel?.syncAllFromTheme(theme);
    this.applyConfigPbr();
    this.engine.requestRender();
    this.schedulePersist();
  }

  applyGraphicsTier(tierId) {
    const tier = GRAPHICS_PRESETS[tierId] ? tierId : 'MID';
    this.config.graphics = tier;
    try { localStorage.setItem('sittuyin_gfx_tier', tier); } catch {}
    const gfx = this.engine.applyGraphicsPreset(tier);
    const theme = THEME_PRESETS[this.config.theme] || THEME_PRESETS['teak-lacquer'];
    this.board.applyTheme(theme, gfx.textureScale);
    this.applyConfigPbr();
    this.hud?.syncGraphicsTier(tier);
    this.editorUI?.syncAllFromRestoredConfig?.();
    this.engine.requestRender();
    this.schedulePersist();
  }

  setPieceUniformScale(pieceType, scaleVal) {
    const clamped = Math.max(0.02, Math.min(10.0, Number(scaleVal) || 1.0));
    const presetId = this.pieceManager.activeModelPresetId || this.config.modelPreset || 'heritage-konbaung';
    const tf = getTransformForPreset(this.config, presetId);
    tf.pieceScales[pieceType] = clamped;
    syncActivePresetTransform(this.config, presetId);
    this.pieceManager.setPieceUniformScale(pieceType, clamped);
    this.engine.requestRender();
    this.schedulePersist();
  }

  setPieceFacingRotation(side, pieceType, deg) {
    if ((side !== 'red' && side !== 'black') || !pieceType) return;
    const norm = ((Math.round(Number(deg) || 0) % 360) + 360) % 360;
    const presetId = this.pieceManager.activeModelPresetId || this.config.modelPreset || 'heritage-konbaung';
    const tf = getTransformForPreset(this.config, presetId);
    tf.pieceRotations[side][pieceType] = norm;
    syncActivePresetTransform(this.config, presetId);
    this.pieceManager.setPieceFacingRotation(side, pieceType, norm);
    this.engine.requestRender();
    this.schedulePersist();
  }

  applyGridCalibration(cal) {
    const presetId = this.pieceManager.activeModelPresetId || this.config.modelPreset || 'heritage-konbaung';
    const presetCal = getGridCalibrationForPreset(this.config, presetId);
    Object.assign(presetCal, cal);
    syncActivePresetGridCalibration(this.config, presetId);
    this.board.applyGridCalibration(this.config.gridCalibration);
    this.pieceManager.repositionAllBoardPieces();
    this.engine.requestRender();
    this.schedulePersist();
  }

  toggleSuggestionRings() {
    this.config.showSuggestionRings = !this.config.showSuggestionRings;
    this.board.setShowRings(this.config.showSuggestionRings);
    this.editorUI?.syncRingsButton(this.config.showSuggestionRings);
    this.hud.syncRingsButton(this.config.showSuggestionRings);
    this.engine.requestRender();
    this.schedulePersist();
  }

  switchAppMode(mode) {
    this.appMode = mode;
    const isEditor = mode === 'editor' && !IS_PRODUCTION;
    const isWebEditor = mode === 'web-editor' && !IS_PRODUCTION;
    const isMenu = mode === 'menu';
    const isPlaytest = mode === 'playtest';

    document.body.classList.toggle('in-web-editor', isWebEditor);
    this.editorUI?.setVisible(isEditor);
    this.webUiEditor?.setVisible(isWebEditor);
    if (!isWebEditor) {
      this.menuUI.setEditMode(false);
      this.menuUI.setVisible(isMenu);
      this.hud.setVisible(isPlaytest);
    }
    if (isPlaytest && (window.innerWidth <= 960 || window.innerHeight <= 540)) {
      // Keep sidebar open while Host is waiting in room so Code & Link copy boxes are visible immediately on mobile
      const waitingHost = this.match?.type === 'pvp-online' && this.match.opponentConnected === false && this.match.localSide === 'red';
      this.hud.toggleSidebar(!waitingHost);
    }
    this.controls?.setMode(isEditor ? 'editor' : mode);

    this.engine.gridHelper.visible = isEditor;
    this.engine.menuAutoRotate = isMenu || isWebEditor;

    const host = document.getElementById('viewport-host');
    if (isEditor || isWebEditor) {
      host.className = 'viewport-in-editor';
      this.board.clearOverlays();
      this.board.setAlignmentOverlayVisible(isEditor && Boolean(this.config.gridCalibration?.showOverlay));
      this.pieceManager.syncFromGameState(this.gameState);
      if (isEditor) this.editorUI?.refreshHierarchy();
    } else {
      host.className = 'viewport-fullscreen';
      this.board.setAlignmentOverlayVisible(false);
      if (isMenu) {
        this.board.clearOverlays();
        this.engine.transitionToPreset('perspective3d');
      }
    }

    setTimeout(() => {
      this.engine.resize();
      fitResponsiveUiToViewport();
    }, 30);
    this.engine.requestRender();
  }

  // ===== INSTANT PERSISTENT CODEX OVERLAY (ZERO PAGE RELOAD BETWEEN MENU & CODEX) =====
  syncCodexOverlayState(tab = null) {
    if (!this.codexOverlayIframe?.contentWindow) return;
    const mediaMap = {};
    (this.listMediaLibrary?.() || []).forEach((m) => { mediaMap[m.id] = m.url; });
    this.codexOverlayIframe.contentWindow.postMessage({
      type: 'codex-resume',
      tab,
      codexUI: this.config.codexUI,
      menuUI: this.config.menuUI,
      cursor: this.config.cursor,
      mediaMap
    }, '*');
  }

  openCodexOverlay(tab = 'characters') {
    if (!this.codexOverlayEl) {
      const wrap = document.createElement('div');
      wrap.id = 'codex-live-overlay';
      wrap.className = 'codex-live-overlay';
      wrap.innerHTML = `
        <div class="codex-live-loading" id="codex-live-loading"></div>
        <iframe id="codex-live-iframe" class="codex-live-iframe" title="Sittuyin 3D Piece Codex & Strategy"></iframe>
      `;
      document.body.appendChild(wrap);
      this.codexOverlayEl = wrap;
      this.codexOverlayLoadingEl = wrap.querySelector('#codex-live-loading');
      const lBgUrl = this.config.loadingUI?.bgImageId ? this.resolveMediaUrl(this.config.loadingUI.bgImageId) : null;
      renderLoadingOverlayContent(this.codexOverlayLoadingEl, this.config.loadingUI, this.resolveMediaUrl(this.config.menuUI?.mediaRefs?.loadingGif) || this.loadingGifUrl, lBgUrl);
      this.codexOverlayIframe = wrap.querySelector('#codex-live-iframe');
      this.codexOverlayReady = false;
      this.codexOverlayDirty = false;
      this.codexOverlayIframe.src = `./codex.html?overlay=1&tab=${encodeURIComponent(tab)}`;
    } else if (this.codexOverlayDirty) {
      // Model preset changed in Studio since last open — reload iframe once with new active preset
      this.codexOverlayDirty = false;
      this.codexOverlayReady = false;
      this.codexOverlayLoadingEl?.classList.remove('hidden');
      this.codexOverlayEl.classList.remove('hidden');
      this.codexOverlayIframe.src = `./codex.html?overlay=1&tab=${encodeURIComponent(tab)}&r=${Date.now()}`;
    } else {
      // Instant 0ms reopen!
      this.codexOverlayEl.classList.remove('hidden');
      if (this.codexOverlayReady) {
        this.codexOverlayLoadingEl?.classList.add('hidden');
        this.syncCodexOverlayState(tab);
      }
    }

    this.codexOverlayOpen = true;
    this.engine.menuAutoRotate = false;
  }

  closeCodexOverlay(action = null) {
    if (!this.codexOverlayEl) return;
    this.codexOverlayEl.classList.add('hidden');
    this.codexOverlayOpen = false;
    try {
      this.codexOverlayIframe?.contentWindow?.postMessage({ type: 'codex-pause' }, '*');
    } catch {}
    window.focus();

    if (action?.mode === 'training') {
      this.startTraining(action.drill || 'myin-set');
    } else if (action?.mode === 'editor' && !IS_PRODUCTION) {
      this.switchAppMode('editor');
    } else {
      this.engine.menuAutoRotate = this.appMode === 'menu' || this.appMode === 'web-editor';
      this.engine.requestRender();
    }
  }

  setPlayerNickname(nick) {
    this.playerNickname = String(nick || '').trim().slice(0, 24);
    try { localStorage.setItem('sittuyin_player_nickname', this.playerNickname); } catch {}
    this.peer?.setNickname(this.playerNickname);
  }

  // ===== MATCH & TRAINING LIFECYCLE =====

  startMatch({ mode = 'pve', difficulty = 'medium', freeSetup = false, formation = 'myin-set' }) {
    this.returnModeOnExit = this.appMode === 'editor' ? 'editor' : 'menu';
    const p1Name = this.playerNickname || 'Player 1';
    this.match = {
      type: mode,
      difficulty,
      localSide: 'red',
      showHint: false,
      title: mode === 'pve' ? `SITTUYIN • PvE (${difficulty.toUpperCase()})` : 'SITTUYIN • LOCAL 2P',
      redLabel: p1Name,
      blackLabel: mode === 'pve' ? `AI (${difficulty})` : 'Player 2',
      firstTurn: Math.random() < 0.5 ? 'red' : 'black',
      waitingForOpponentSetup: false,
      resultRecorded: false,
      startOpts: { mode, difficulty, freeSetup, formation }
    };

    this.gameState = createInitialGameState({
      startInSetup: freeSetup,
      redFormation: formation,
      blackFormation: difficulty === 'hard' ? 'min-gyi-pone' : 'myin-set'
    });
    if (freeSetup) {
      applyFormationToState(this.gameState, 'black', 'min-gyi-pone');
      this.selectedReserveType = 'K';
    } else {
      this.gameState.turn = this.match.firstTurn;
    }

    this.resetSessionCommon();
    this.switchAppMode('playtest');
    this.engine.transitionToPreset(this.getMatchCameraPresetId('red'));
    if (freeSetup) {
      this.refreshSetupHighlights();
    } else if (mode === 'pve' && this.gameState.turn === 'black') {
      // AI won the random first-move coin flip — let camera settle slightly before opening move
      setTimeout(() => {
        if (
          this.appMode === 'playtest' &&
          this.match.type === 'pve' &&
          this.gameState.phase === 'playing' &&
          this.gameState.turn === 'black' &&
          this.gameState.moveHistory.length === 0
        ) {
          this.requestAIMove();
        }
      }, 650);
    }
  }

  getMatchCameraPresetId(side = 'red') {
    const isMobileView = document.body.classList.contains('is-mobile-ui') ||
      (window.innerWidth <= 960 && window.innerHeight <= 540);
    const camCfg = this.config.cameraSettings || {};
    if (isMobileView) {
      return side === 'black'
        ? (camCfg.defaultMobileBlackPreset || 'mobileBlack')
        : (camCfg.defaultMobileMatchPreset || 'mobileRed');
    }
    return side === 'black'
      ? 'playerBlack'
      : (camCfg.defaultMatchPreset || 'playerRed');
  }

  refreshOnlinePlayerLabels() {
    if (!this.match || this.match.type !== 'pvp-online') return;
    const localSide = this.match.localSide || 'red';
    const myNick = this.playerNickname
      ? `${this.playerNickname} (${localSide === 'red' ? 'P1' : 'P2'})`
      : (localSide === 'red' ? 'You (Player 1)' : 'You (Player 2)');
    const oppDefault = localSide === 'red' ? 'Player 2' : 'Player 1';
    const oppNick = this.match.opponentConnected
      ? (this.peer?.remoteNickname
          ? `${this.peer.remoteNickname} (${localSide === 'red' ? 'P2' : 'P1'})`
          : `Opponent (${oppDefault})`)
      : `${oppDefault}`;
    this.match.redLabel = localSide === 'red' ? myNick : oppNick;
    this.match.blackLabel = localSide === 'black' ? myNick : oppNick;
  }

  enterOnlinePvPRoom({ roomId, localSide = 'red', inviteUrl = '', connected = false }) {
    this.returnModeOnExit = 'menu';
    this.match = {
      type: 'pvp-online',
      difficulty: 'pvp',
      localSide,
      roomId,
      inviteUrl,
      opponentConnected: Boolean(connected),
      pendingGiveUpBy: null,
      incomingGiveUpSide: null,
      showHint: false,
      title: `SITTUYIN • ROOM ${roomId}`,
      redLabel: 'Player 1',
      blackLabel: 'Player 2',
      waitingForOpponentSetup: false,
      resultRecorded: false
    };
    this.refreshOnlinePlayerLabels();

    this.gameState = createInitialGameState({ startInSetup: true });
    this.selectedReserveType = 'K';
    this.resetSessionCommon();
    this.switchAppMode('playtest');
    this.engine.transitionToPreset(this.getMatchCameraPresetId(localSide));
    this.refreshSetupHighlights();
  }

  startOnlinePvPMatch(roomId, localSide) {
    this.enterOnlinePvPRoom({
      roomId,
      localSide,
      inviteUrl: this.match?.inviteUrl || '',
      connected: true
    });
  }

  startTraining(drill, customRedList = null) {
    this.returnModeOnExit = 'menu';
    this.match = {
      type: 'training',
      difficulty: 'medium',
      localSide: 'red',
      showHint: true,
      title: `SITTUYIN • TRAINING (${drill.toUpperCase()})`,
      redLabel: 'Player 1 (Training)',
      blackLabel: 'AI Sparring',
      waitingForOpponentSetup: false,
      resultRecorded: false,
      drill,
      customRedList
    };

    if (drill === 'endgame-16') {
      this.gameState = createEndgameDrillState();
    } else if (drill === 'free-sandbox') {
      this.gameState = createInitialGameState({ startInSetup: true });
      applyFormationToState(this.gameState, 'black', 'myin-set');
      this.selectedReserveType = 'K';
    } else if (drill === 'custom' && customRedList) {
      this.gameState = createInitialGameState({ startInSetup: false, redFormation: 'myin-set', blackFormation: 'min-gyi-pone' });
      applyFormationToState(this.gameState, 'red', customRedList);
    } else {
      this.gameState = createInitialGameState({ startInSetup: false, redFormation: drill, blackFormation: 'min-gyi-pone' });
    }

    this.resetSessionCommon();
    this.switchAppMode('playtest');
    this.engine.transitionToPreset(this.getMatchCameraPresetId('red'));
    if (this.gameState.phase === 'setup') this.refreshSetupHighlights();
  }

  resetSessionCommon() {
    audio.stopResultAudio();
    this.undoStates = [];
    this.setupUndoStates = [];
    this.selectedSquare = null;
    this.legalMoves = [];
    this.turnIdleSec = 0;
    this.pveHintVisible = false;
    this.playerNickname = '';
    try { this.playerNickname = (localStorage.getItem('sittuyin_player_nickname') || '').trim().slice(0, 24); } catch {}
    this.clocks = { red: 600, black: 600 };
    this.pieceManager.syncFromGameState(this.gameState);
    this.board.clearOverlays();
    this.hud.applyLayout(this.config.gameplayUI);
    this.hud.syncGraphicsTier(this.config.graphics);
    this.hud.syncAudioControls();
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.hud.updateClocks(this.clocks.red, this.clocks.black);

    // Auto-start background music once the game starts (supports both Uploaded MP3s & Hidden Opacity-0 YouTube!)
    if (
      this.config.music?.enabled !== false &&
      this.musicPlayer.hasPlayableSource() &&
      !this.musicPlayer.isPlaying &&
      !this.musicPlayer.isMuted
    ) {
      this.musicPlayer.startBackgroundPlayback();
    }
  }

  playMatchEndAudio() {
    if (this.config.soundFX?.fadeMusicOnResult !== false && this.musicPlayer?.isPlaying) {
      this.musicPlayer.stopWithFade();
    }
    let result = 'draw';
    if (this.gameState.winner && this.gameState.winner !== 'draw') {
      if (this.match.type === 'pvp-local') result = 'win';
      else result = this.gameState.winner === this.match.localSide ? 'win' : 'loss';
    }
    audio.playResultAudio(result);
  }

  restartCurrentMatch() {
    if (this.match.type === 'pvp-online') {
      this.peer.sendRestart();
      this.startOnlinePvPMatch(this.peer.roomId, this.peer.localSide);
    } else if (this.match.type === 'training') {
      this.startTraining(this.match.drill, this.match.customRedList);
    } else if (this.match.startOpts) {
      this.startMatch(this.match.startOpts);
    } else {
      this.startMatch({ mode: 'pve', difficulty: 'medium', freeSetup: false, formation: 'myin-set' });
    }
  }

  getHudMatchInfo() {
    return {
      matchType: this.match.type,
      title: this.match.title,
      redLabel: this.match.redLabel,
      blackLabel: this.match.blackLabel,
      showHint: this.match.showHint || (this.match.type === 'pve' && this.pveHintVisible),
      localSetupSide: this.match.localSide,
      waitingForOpponentSetup: this.match.waitingForOpponentSetup,
      opponentConnected: this.match.opponentConnected,
      roomId: this.match.roomId || null,
      inviteUrl: this.match.inviteUrl || '',
      pendingGiveUpBy: this.match.pendingGiveUpBy || null,
      canUndoSetup: (this.setupUndoStates?.length || 0) > 0,
      selectedReserveType: this.selectedReserveType
    };
  }

  refreshSetupHighlights() {
    if (this.gameState.phase !== 'setup') return;
    const side = this.match.localSide;
    const reserve = this.gameState.setupReserve[side];
    if (!reserve.length) {
      this.board.clearOverlays();
      this.engine.requestRender();
      return;
    }
    if (!reserve.includes(this.selectedReserveType)) this.selectedReserveType = reserve[0];
    const valid = getValidSetupSquares(this.gameState, side, this.selectedReserveType);
    this.board.renderLegalMoves([], { setupValidSquares: valid });
    this.engine.requestRender();
  }

  pushSetupUndoSnapshot() {
    if (!Array.isArray(this.setupUndoStates)) this.setupUndoStates = [];
    this.setupUndoStates.push({
      state: cloneState(this.gameState),
      selectedReserveType: this.selectedReserveType
    });
    if (this.setupUndoStates.length > 40) this.setupUndoStates.shift();
  }

  undoSetupPlacement() {
    if (this.gameState.phase !== 'setup' || this.match.waitingForOpponentSetup) return;
    if (!this.setupUndoStates?.length) return;
    const prev = this.setupUndoStates.pop();
    this.gameState = prev.state;
    const side = this.match.localSide;
    const reserve = this.gameState.setupReserve[side] || [];
    this.selectedReserveType = reserve.includes(prev.selectedReserveType)
      ? prev.selectedReserveType
      : (reserve[0] || 'K');
    this.pieceManager.syncFromGameState(this.gameState);
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.refreshSetupHighlights();
    audio.playSelect();
    this.engine.requestRender();
  }

  clearLocalSetup() {
    if (this.gameState.phase !== 'setup' || this.match.waitingForOpponentSetup) return;
    const side = this.match.localSide;
    if ((this.gameState.setupReserve[side]?.length || 0) >= 8) return;
    this.pushSetupUndoSnapshot();
    clearMajorPiecesForSide(this.gameState, side);
    this.selectedReserveType = 'K';
    this.pieceManager.syncFromGameState(this.gameState);
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.refreshSetupHighlights();
    audio.playSelect();
    this.engine.requestRender();
  }

  applyQuickSetupFormation(formId) {
    if (this.gameState.phase !== 'setup' || this.match.waitingForOpponentSetup) return;
    this.pushSetupUndoSnapshot();
    applyFormationToState(this.gameState, this.match.localSide, formId);
    this.pieceManager.syncFromGameState(this.gameState);
    this.board.clearOverlays();
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    audio.playWoodKnock(0.8);
    this.engine.requestRender();
  }

  saveCurrentSetup() {
    const side = this.match.localSide;
    const list = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.gameState.board[r][c];
        if (p && p.side === side && p.type !== 'P') list.push({ type: p.type, col: c, row: r });
      }
    }
    if (list.length < 8) {
      alert('Place all 8 major pieces before saving a custom setup.');
      return;
    }
    const name = prompt('Name your custom Sittuyin setup:', 'My Custom Formation');
    if (name) {
      saveCustomSetup(name.trim(), list);
      alert(`Saved "${name.trim()}" to Training Mode!`);
    }
  }

  confirmLocalSetup() {
    const side = this.match.localSide;
    if (this.gameState.setupReserve[side].length > 0) return;

    if (this.match.type === 'pvp-online') {
      const piecesList = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.gameState.board[r][c];
          if (p && p.side === side && p.type !== 'P') piecesList.push({ type: p.type, col: c, row: r });
        }
      }
      this.match.waitingForOpponentSetup = true;
      this.peer.commitHiddenSetup(piecesList);
      this.hud.syncState(this.gameState, this.getHudMatchInfo());
    } else {
      this.gameState.phase = 'playing';
      this.gameState.turn = this.match.firstTurn || 'red';
      this.board.clearOverlays();
      this.hud.syncState(this.gameState, this.getHudMatchInfo());
      audio.playFanfare();
      this.engine.requestRender();
      if (this.match.type === 'pve' && this.gameState.turn === 'black') {
        setTimeout(() => {
          if (
            this.appMode === 'playtest' &&
            this.match.type === 'pve' &&
            this.gameState.phase === 'playing' &&
            this.gameState.turn === 'black' &&
            this.gameState.moveHistory.length === 0
          ) {
            this.requestAIMove();
          }
        }, 550);
      }
    }
  }

  renderPlaytestOverlays() {
    const checkSide = isInCheck(this.gameState.board, this.gameState.turn) ? this.gameState.turn : null;
    const checkSquare = checkSide ? findKing(this.gameState.board, checkSide) : null;
    this.board.renderLegalMoves(this.legalMoves, {
      selectedSquare: this.selectedSquare,
      lastMove: this.gameState.lastMove,
      checkSquare
    });
    this.engine.requestRender();
  }

  // Clicking "Give Up" requests the OTHER player to accept victory — only their acceptance ends the match!
  handleResign() {
    if (this.gameState.phase !== 'playing') return;
    if (['checkmate', 'stalemate', 'draw-countdown', 'resign', 'draw-agreed'].includes(this.gameState.status)) return;

    if (this.match.type === 'pvp-online') {
      if (!this.peer?.connected) {
        this.hud.showNoticeToast('Wait until opponent is connected.', 2500);
        return;
      }
      const mySide = this.match.localSide || 'red';
      if (this.match.pendingGiveUpBy === mySide) return;
      this.match.pendingGiveUpBy = mySide;
      this.peer.sendResignRequest(mySide);
      this.hud.syncState(this.gameState, this.getHudMatchInfo());
      this.hud.showNoticeToast('Give Up request sent — waiting for opponent to accept win…', 3200);
      return;
    }

    if (this.match.type === 'local' || this.match.type === 'pvp-local') {
      const losingSide = this.gameState.turn;
      const requesterName = losingSide === 'red' ? (this.match.redLabel || 'Player 1') : (this.match.blackLabel || 'Player 2');
      const winnerName = losingSide === 'red' ? (this.match.blackLabel || 'Player 2') : (this.match.redLabel || 'Player 1');
      this.match.incomingGiveUpSide = losingSide;
      this.hud.showGiveUpModal({
        title: 'Give Up Request • အရှုံးပေးရန် တောင်းဆိုမှု',
        message: `${requesterName} wants to give up. ${winnerName}, do you accept the win?`,
        acceptLabel: `Accept Win (${winnerName})`,
        declineLabel: 'Decline • ဆက်ကစားမည်'
      });
      return;
    }

    // PvE / Training: confirm before conceding victory to AI
    this.match.incomingGiveUpSide = this.match.localSide || 'red';
    this.hud.showGiveUpModal({
      title: 'Give Up Match • အရှုံးပေးမည်လား',
      message: `Concede victory to ${this.match.blackLabel || 'AI'}?`,
      acceptLabel: 'Confirm Give Up',
      declineLabel: 'Keep Playing'
    });
  }

  handleIncomingGiveUpRequest(fromSide) {
    if (['checkmate', 'stalemate', 'draw-countdown', 'resign', 'draw-agreed'].includes(this.gameState.status)) return;
    // Ensure phase is playing if both sides already finished setup
    if (this.gameState.phase !== 'playing') this.gameState.phase = 'playing';
    const losingSide = (fromSide === 'red' || fromSide === 'black')
      ? fromSide
      : (this.match.localSide === 'red' ? 'black' : 'red');
    this.match.incomingGiveUpSide = losingSide;
    const oppName = losingSide === 'red' ? (this.match.redLabel || 'Player 1') : (this.match.blackLabel || 'Player 2');
    this.hud.showGiveUpModal({
      title: 'Give Up Request • အရှုံးပေးရန် တောင်းဆိုမှု',
      message: `${oppName} wants to give up and concede victory to you. Only you can accept to win this match.`,
      acceptLabel: 'Accept Win • အနိုင်လက်ခံမည်',
      declineLabel: 'Decline • ဆက်ကစားမည်'
    });
    audio.playCheck();
  }

  respondToGiveUpModal(accepted) {
    const losingSide = this.match.incomingGiveUpSide;
    this.match.incomingGiveUpSide = null;
    if (!losingSide) return;

    if (this.match.type === 'pvp-online') {
      this.peer.sendResignResponse(Boolean(accepted), losingSide);
      if (accepted) {
        this.finalizeResign(losingSide);
      } else {
        this.hud.showNoticeToast('Declined Give Up request — match continues!', 2600);
      }
      return;
    }

    if (accepted) {
      this.finalizeResign(losingSide);
    }
  }

  handleGiveUpResponse({ accepted, losingSide }) {
    this.match.pendingGiveUpBy = null;
    if (accepted) {
      this.finalizeResign(losingSide || this.match.localSide || 'red');
    } else {
      this.hud.syncState(this.gameState, this.getHudMatchInfo());
      this.hud.showNoticeToast('Opponent declined your Give Up request — keep playing!', 3200);
    }
  }

  finalizeResign(losingSide) {
    if (['checkmate', 'stalemate', 'draw-countdown', 'resign', 'draw-agreed'].includes(this.gameState.status)) return;
    if (this.gameState.phase !== 'playing') this.gameState.phase = 'playing';
    const resignedSide = (losingSide === 'red' || losingSide === 'black') ? losingSide : (this.match.localSide || 'red');
    const winnerSide = resignedSide === 'red' ? 'black' : 'red';
    this.match.pendingGiveUpBy = null;
    this.match.incomingGiveUpSide = null;
    this.hud.hideGiveUpModal();
    this.gameState.status = 'resign';
    this.gameState.winner = winnerSide;
    this.selectedSquare = null;
    this.legalMoves = [];
    this.board.clearOverlays();
    this.recordCompletedMatch();
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.playMatchEndAudio();
    this.engine.requestRender();
  }

  handleOfferDraw() {
    if (this.gameState.phase !== 'playing') return;
    if (['checkmate', 'stalemate', 'draw-countdown', 'resign', 'draw-agreed'].includes(this.gameState.status)) return;
    this.gameState.status = 'draw-agreed';
    this.gameState.winner = 'draw';
    this.selectedSquare = null;
    this.legalMoves = [];
    this.board.clearOverlays();
    this.recordCompletedMatch();
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.playMatchEndAudio();
    this.engine.requestRender();
  }

  handlePlaytestSquareClick(col, row) {
    if (this.captureAnim.isAnimating()) return;
    if (['checkmate', 'stalemate', 'draw-countdown', 'resign', 'draw-agreed'].includes(this.gameState.status)) return;

    if (this.gameState.phase === 'setup') {
      if (this.match.waitingForOpponentSetup) return;
      const side = this.match.localSide;
      const existing = this.gameState.board[row]?.[col];
      // Clicking an already-placed major piece of your own side picks it back up into reserve!
      if (existing && existing.side === side && existing.type !== 'P') {
        this.pushSetupUndoSnapshot();
        const removedType = removeSetupPiece(this.gameState, side, col, row);
        if (removedType) {
          this.selectedReserveType = removedType;
          audio.playSelect();
          this.pieceManager.syncFromGameState(this.gameState);
          this.hud.syncState(this.gameState, this.getHudMatchInfo());
          this.refreshSetupHighlights();
          this.engine.requestRender();
        }
        return;
      }
      // Snapshot before placing so Undo works for every single piece including the 8th piece (last Chariot)
      const snapState = cloneState(this.gameState);
      const snapType = this.selectedReserveType;
      if (placeSetupPiece(this.gameState, side, this.selectedReserveType, col, row)) {
        if (!Array.isArray(this.setupUndoStates)) this.setupUndoStates = [];
        this.setupUndoStates.push({ state: snapState, selectedReserveType: snapType });
        if (this.setupUndoStates.length > 40) this.setupUndoStates.shift();
        const remaining = this.gameState.setupReserve[side] || [];
        if (remaining.length && !remaining.includes(this.selectedReserveType)) {
          this.selectedReserveType = remaining[0];
        }
        audio.playWoodKnock(0.9);
        this.pieceManager.syncFromGameState(this.gameState);
        this.hud.syncState(this.gameState, this.getHudMatchInfo());
        this.refreshSetupHighlights();
        this.engine.requestRender();
      }
      return;
    }

    if ((this.match.type === 'pve' || this.match.type === 'training') && this.gameState.turn !== 'red') return;
    if (this.match.type === 'pvp-online' && this.gameState.turn !== this.match.localSide) return;

    if (this.selectedSquare) {
      const matched = this.legalMoves.find((m) => m.to.col === col && m.to.row === row);
      if (matched) {
        this.executeMove(matched);
        return;
      }
    }

    const cell = this.gameState.board[row][col];
    if (cell && cell.side === this.gameState.turn) {
      this.selectedSquare = { col, row };
      this.legalMoves = getLegalMovesForSquare(this.gameState, col, row);
      audio.playSelect();
      this.renderPlaytestOverlays();
    } else {
      this.selectedSquare = null;
      this.legalMoves = [];
      this.renderPlaytestOverlays();
    }
  }

  executeMove(move, { fromRemote = false } = {}) {
    // Finish any in-flight animation cleanly before applying a newly arrived move so pieces never desync
    if (this.captureAnim.isAnimating()) {
      this.captureAnim.flushAll();
    }
    if (this.match.type !== 'pvp-online') {
      this.undoStates.push(cloneState(this.gameState));
      if (this.undoStates.length > 80) this.undoStates.shift();
    }

    const attackerData = this.gameState.board[move.from.row][move.from.col];
    const victimData = move.inPlacePromotion ? null : this.gameState.board[move.to.row][move.to.col];
    const attackerEntry = attackerData ? this.pieceManager.getPieceById(attackerData.id) : null;
    const victimEntry = victimData ? this.pieceManager.getPieceById(victimData.id) : null;
    const trayIdx = victimData ? (this.gameState.captured[victimData.side]?.length || 0) : 0;

    const outcome = applyMove(this.gameState, move);
    if (!outcome) return;

    if (this.match.type === 'pvp-online' && !fromRemote) {
      this.peer.sendMove({
        from: move.from,
        to: move.to,
        piece: attackerData ? { type: attackerData.type, side: attackerData.side } : null,
        capture: victimData ? { type: victimData.type, side: victimData.side } : null,
        isPromotion: Boolean(move.isPromotion),
        inPlacePromotion: Boolean(move.inPlacePromotion)
      });
    }

    this.selectedSquare = null;
    this.legalMoves = [];
    this.turnIdleSec = 0;
    this.pveHintVisible = false;
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.renderPlaytestOverlays();

    this.captureAnim.animateMove({
      attackerEntry,
      victimEntry,
      toCol: move.to.col,
      toRow: move.to.row,
      traySlotIndex: trayIdx,
      onComplete: () => {
        this.pieceManager.syncFromGameState(this.gameState);
        this.hud.syncState(this.gameState, this.getHudMatchInfo());
        this.renderPlaytestOverlays();
        this.engine.requestRender();

        if (outcome.isMate) {
          this.recordCompletedMatch();
          this.playMatchEndAudio();
        } else if (this.gameState.status === 'stalemate' || this.gameState.status === 'draw-countdown') {
          this.recordCompletedMatch();
          this.playMatchEndAudio();
        } else if (outcome.oppInCheck) {
          audio.playCheck();
        } else if (move.isPromotion) {
          audio.playFanfare();
        }

        if (
          (this.match.type === 'pve' || this.match.type === 'training') &&
          this.gameState.turn === 'black' &&
          (this.gameState.status === 'active' || this.gameState.status === 'check')
        ) {
          this.requestAIMove();
        }
      }
    });
  }

  requestAIMove() {
    this._aiReqId++;
    const reqId = this._aiReqId;
    const stateSnap = { board: this.gameState.board, turn: this.gameState.turn };
    const diff = this.match.difficulty;

    setTimeout(() => {
      if (this.aiWorker && !this._workerFailed) {
        try {
          this.aiWorker.postMessage({
            type: 'chooseMove',
            state: stateSnap,
            difficulty: diff,
            requestId: reqId
          });
          return;
        } catch {
          this._workerFailed = true;
        }
      }
      // Guaranteed direct fallback (works in Standalone file:// HTML even when Blob Workers are blocked)
      const mv = chooseBestMove(stateSnap, diff);
      this._handleAIResult(mv, reqId);
    }, 320);
  }

  requestAIHint() {
    if (this.gameState.phase !== 'playing') return;
    this.turnIdleSec = 0;
    if (this.match.type === 'pve') {
      this.pveHintVisible = false;
      this.hud.setHintVisible(false, false);
    }
    this._hintReqId = ++this._aiReqId;
    const reqId = this._hintReqId;
    const stateSnap = { board: this.gameState.board, turn: this.gameState.turn };

    if (this.aiWorker && !this._workerFailed) {
      try {
        this.aiWorker.postMessage({
          type: 'chooseMove',
          state: stateSnap,
          difficulty: 'medium',
          requestId: reqId
        });
        return;
      } catch {
        this._workerFailed = true;
      }
    }
    setTimeout(() => {
      const mv = chooseBestMove(stateSnap, 'medium');
      this._handleAIResult(mv, reqId);
    }, 40);
  }

  undoPlaytestMove() {
    if (this.gameState.phase === 'setup') {
      this.undoSetupPlacement();
      return;
    }
    if (this.match.type === 'pvp-online' || this.captureAnim.isAnimating()) return;
    if (this.undoStates.length === 0) return;
    let prev = this.undoStates.pop();
    if ((this.match.type === 'pve' || this.match.type === 'training') && prev.turn === 'black' && this.undoStates.length > 0) {
      prev = this.undoStates.pop();
    }
    this.gameState = prev;
    this.selectedSquare = null;
    this.legalMoves = [];
    this.turnIdleSec = 0;
    this.pveHintVisible = false;
    this.playerNickname = '';
    try { this.playerNickname = (localStorage.getItem('sittuyin_player_nickname') || '').trim().slice(0, 24); } catch {}
    this.pieceManager.syncFromGameState(this.gameState);
    this.hud.syncState(this.gameState, this.getHudMatchInfo());
    this.renderPlaytestOverlays();
    if (
      (this.match.type === 'pve' || this.match.type === 'training') &&
      this.gameState.turn === 'black' &&
      (this.gameState.status === 'active' || this.gameState.status === 'check')
    ) {
      this.requestAIMove();
    }
  }

  recordCompletedMatch() {
    if (this.match.resultRecorded) return;
    this.match.resultRecorded = true;
    let result = 'draw';
    if (this.gameState.winner === this.match.localSide) result = 'win';
    else if (this.gameState.winner && this.gameState.winner !== 'draw') result = 'loss';

    recordMatchResult({
      mode: this.match.type.toUpperCase(),
      opponent: this.match.localSide === 'red' ? this.match.blackLabel : this.match.redLabel,
      result,
      moves: this.gameState.moveHistory.length,
      moveLog: (this.gameState.moveHistory || []).map((m) => ({
        moveNumber: m.moveNumber,
        side: m.side,
        notation: m.notation
      }))
    });
  }

  bindViewportClicks() {
    const canvas = this.engine.canvas;
    let downPos = null;

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) downPos = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0 || !downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist > 6) return;
      if (this.appMode === 'menu') return;
      if (this.controls?.modalTransform) return;
      if (this.controls?.gizmo?.dragging) return;
      if (this.controls && (this.controls.toolMode === 'pan' || this.controls.toolMode === 'zoom' || e.altKey)) return;

      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.engine.camera);

      if (this.appMode === 'editor') {
        const hitPieces = this.raycaster.intersectObjects(this.pieceManager.getRaycastMeshes(), false);
        if (hitPieces.length > 0) {
          const entry = this.pieceManager.getPieceById(hitPieces[0].object.userData.pieceId);
          if (entry) {
            this.controls.selectObject(entry.anchor);
            return;
          }
        }
        const hitSideBoards = this.raycaster.intersectObjects(this.board.getSideBoardRayTargets(), false);
        if (hitSideBoards.length > 0) {
          const et = hitSideBoards[0].object.userData.entityType;
          this.controls.selectObject(et === 'trayLeft' ? this.board.trayLeftRoot : this.board.trayRightRoot);
          return;
        }
        const hitBoard = this.raycaster.intersectObjects(this.board.getBoardRayTargets(), false);
        if (hitBoard.length > 0) {
          this.controls.selectObject(this.board.root);
          return;
        }
        const hitFloor = this.raycaster.intersectObjects(this.board.getFloorRayTargets(), false);
        if (hitFloor.length > 0) {
          this.controls.selectObject(this.board.envFloorRoot);
        } else {
          this.controls.selectObject(null);
        }
      } else if (this.appMode === 'playtest') {
        const hitPieces = this.raycaster.intersectObjects(this.pieceManager.getRaycastMeshes(), false);
        if (hitPieces.length > 0) {
          const entry = this.pieceManager.getPieceById(hitPieces[0].object.userData.pieceId);
          if (entry && !entry.captured && entry.col >= 0) {
            this.handlePlaytestSquareClick(entry.col, entry.row);
            return;
          }
        }
        // Check direct clicks on visible suggestion rings first
        if (this.board.ringsGroup.visible && this.board.ringsGroup.children.length > 0) {
          const hitRings = this.raycaster.intersectObjects(this.board.ringsGroup.children, false);
          if (hitRings.length > 0) {
            const tSq = hitRings[0].object.userData?.targetSquare;
            if (tSq) {
              this.handlePlaytestSquareClick(tSq.col, tSq.row);
              return;
            }
          }
        }
        const hitBoard = this.raycaster.intersectObjects(this.board.getBoardRayTargets(), false);
        if (hitBoard.length > 0) {
          const pt = hitBoard[0].point;
          const sq = worldToSquare(pt.x, pt.z);
          if (sq) {
            this.handlePlaytestSquareClick(sq.col, sq.row);
            return;
          }
        }
        // Mathematical plane fallback so clicks on uneven/hollow custom GLB boards never miss a square
        const surfaceY = (this.config.gridCalibration?.surfaceYCm || 0) * 0.01;
        const planeHit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -surfaceY), planeHit)) {
          const sq = worldToSquare(planeHit.x, planeHit.z);
          if (sq) this.handlePlaytestSquareClick(sq.col, sq.row);
        }
      }
    });
  }

  bindResizeAndTelemetry() {
    window.addEventListener('resize', () => this.engine.resize());
    this.engine.onTelemetry = (stats) => {
      this.editorUI?.updateTelemetry(stats);
      this.hud.updateTelemetry(stats);
    };
  }

  startClockLoop() {
    this._clockInterval = setInterval(() => {
      if (this.appMode !== 'playtest' || this.gameState.phase !== 'playing') return;
      if (this.gameState.status !== 'active' && this.gameState.status !== 'check') return;
      this.clocks[this.gameState.turn] = Math.max(0, this.clocks[this.gameState.turn] - 1);
      this.hud.updateClocks(this.clocks.red, this.clocks.black);

      // In PvE mode, reveal a pulsing Hint button if the human player thinks for > 10 seconds
      if (this.match.type === 'pve' && this.gameState.turn === 'red' && !this.captureAnim.isAnimating()) {
        this.turnIdleSec = (this.turnIdleSec || 0) + 1;
        if (this.turnIdleSec >= 10 && !this.pveHintVisible) {
          this.pveHintVisible = true;
          this.hud.setHintVisible(true, true);
        }
      } else if (this.match.type === 'pve' && this.pveHintVisible) {
        this.turnIdleSec = 0;
        this.pveHintVisible = false;
        this.hud.setHintVisible(false, false);
      }
    }, 1000);
  }
}

(async () => {
  const params = new URLSearchParams(window.location.search);
  const roomCode = params.get('room');
  const modeParam = params.get('mode');
  const drillParam = params.get('drill');
  const hashMenu = window.location.hash === '#menu';
  let ssMode = null;
  try {
    ssMode = sessionStorage.getItem('sittuyin_target_mode');
    if (ssMode) sessionStorage.removeItem('sittuyin_target_mode');
  } catch {}

  const wantMenu = Boolean(
    IS_PRODUCTION ||
    roomCode ||
    modeParam === 'game' ||
    modeParam === 'menu' ||
    hashMenu ||
    (ssMode === 'menu' && modeParam !== 'editor')
  );
  const initialMode = wantMenu
    ? 'menu'
    : (modeParam === 'training' || modeParam === 'playtest')
      ? 'playtest'
      : 'editor';

  // Hide editor shells immediately before loading saved assets so 3D Editor NEVER flashes when opening Main Menu
  if (initialMode !== 'editor') {
    document.getElementById('editor-shell')?.classList.add('hidden');
    document.getElementById('web-ui-editor-shell')?.classList.add('hidden');
    const hostEl = document.getElementById('viewport-host');
    if (hostEl) hostEl.className = 'viewport-fullscreen';
  }

  const { config, savedSnapshot } = await loadInitialConfig();
  const hasProdCustomAssets = IS_PRODUCTION && (config.productionAssets?.files?.length || 0) > 0;
  const hasSavedCustomModels = !IS_PRODUCTION && Boolean(
    savedSnapshot && (
      Object.keys(savedSnapshot.config?.customAssets?.models || {}).length > 0 ||
      savedSnapshot.customPresets?.length > 0
    )
  );
  const deferReveal = hasProdCustomAssets || hasSavedCustomModels;
  const app = new SittuyinStudioApp(config, { deferSceneReveal: deferReveal, initialMode });
  await app.initEditorIfAvailable();

  if (initialMode === 'menu') {
    app.switchAppMode('menu');
  }

  try {
    await app.restoreSavedAssets(savedSnapshot);
  } catch (err) {
    console.warn('Asset restoration encountered an error:', err);
    app.revealSceneAfterLoad();
  }
  if (!deferReveal) app.revealSceneAfterLoad();

  // Flush latest state right before tab closes or reloads
  window.addEventListener('beforeunload', () => {
    if (!IS_PRODUCTION && !app._restoring && !app._resetting) {
      persistence.saveProjectState(app.getPersistenceSnapshot());
    }
  });

  if (roomCode) {
    app.switchAppMode('menu');
    app.peer.joinRoom(roomCode);
  } else if (modeParam === 'training') {
    app.startTraining(drillParam || 'myin-set');
  } else if (wantMenu) {
    app.switchAppMode('menu');
  } else if (modeParam === 'playtest') {
    app.startMatch({ mode: 'pve', difficulty: 'medium', freeSetup: false, formation: 'myin-set' });
  } else {
    app.switchAppMode('editor');
  }

  window.__sittuyinApp = app;
})();
