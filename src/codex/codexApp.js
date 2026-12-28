import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { METRIC, PLAYER_SHADER_PRESETS, createDefaultConfig } from '../core/config.js?v=my7ooznw';
import { persistence } from '../core/persistence.js?v=my7ooznw';
import { syncAssetCacheVersion, fetchCachedAssetBuffer } from '../core/assetCache.js?v=my7ooznw';
import { applyCustomCursor, buildScaledCursorDataUrl, loadGoogleFont } from '../core/uiAppearance.js?v=my7ooznw';
import { PieceManager, parsePieceSlotKey } from '../assets/pieces.js?v=my7ooznw';
import { AssetLoaderRegistry } from '../assets/loaders.js?v=my7ooznw';
import { PIECE_CODEX, FAMOUS_BURMESE_STRATEGIES } from './data.js?v=my7ooznw';

class Codex3DViewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.autoSpin = true;
    this.side = 'red';
    this.shader = 'wooden';
    this.activePieceType = 'K';
    this.paused = false;
    this._rafId = 0;
    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.01, 10);
    this.camera.position.set(0, 0.088, 0.195);
    this.camera.lookAt(0, 0.044, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Warm Konbaung studio 3-point lighting
    const key = new THREE.DirectionalLight(0xfff1db, 2.5);
    key.position.set(0.32, 0.52, 0.35);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.05;
    key.shadow.camera.far = 2.0;
    const d = 0.14;
    key.shadow.camera.left = -d; key.shadow.camera.right = d;
    key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xb5d0ff, 0.85);
    fill.position.set(-0.35, 0.25, 0.22);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffcf88, 1.3);
    rim.position.set(0.0, 0.30, -0.40);
    this.scene.add(rim);

    this.scene.add(new THREE.HemisphereLight(0xf6ead8, 0x1c1714, 0.5));

    // Tactile dark circular turntable plinth with subtle gold ring
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.050, 0.010, 48),
      new THREE.MeshPhysicalMaterial({ color: 0x221d1a, roughness: 0.42, metalness: 0.12, clearcoat: 0.45 })
    );
    plinth.position.y = -0.005;
    plinth.receiveShadow = true;
    this.scene.add(plinth);

    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0465, 0.0009, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.88 })
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.0003;
    this.scene.add(goldRing);

    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);

    this.config = createDefaultConfig();
    this.pieceManager = new PieceManager(this.config);
    this.loaders = new AssetLoaderRegistry();

    this.bindPointer();
    this.resize();
    // Use ResizeObserver wrapped in rAF so canvas aspect never stretches and avoids ResizeObserver loop warning
    this._ro = new ResizeObserver(() => requestAnimationFrame(() => this.resize()));
    if (this.canvas.parentElement) this._ro.observe(this.canvas.parentElement);
    window.addEventListener('resize', () => this.resize());

    this._animate = this._animate.bind(this);
    this._rafId = requestAnimationFrame(this._animate);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused && !this._rafId) {
      this._rafId = requestAnimationFrame(this._animate);
    }
  }

  async restoreCustomGlbsFromLocal(onFirstPieceReady = null) {
    try {
      const isProd = document.body?.dataset?.production === 'true';
      if (isProd) {
        document.getElementById('codex-studio-link')?.remove();
      }

      const loadPieceEntriesParallel = async (entries, fetchBufferFn) => {
        // Prioritize the currently visible piece (e.g. King) first, then parse remaining pieces in parallel!
        const firstIdx = entries.findIndex((e) => {
          const p = parsePieceSlotKey(e.slotKey);
          return p && p.type === this.activePieceType && (!p.side || p.side === this.side);
        });
        const parseOne = async (entry) => {
          try {
            const buf = await fetchBufferFn(entry);
            if (!buf) return;
            const file = new File([buf], entry.name, { type: entry.mimeType || 'model/gltf-binary' });
            const { scene, name } = await this.loaders.loadGLBFile(file, entry.slotKey);
            this.pieceManager.setGlbInPreset(entry.presetId, entry.slotKey, scene, name, null);
          } catch (err) {
            console.warn('Codex piece GLB load skipped:', entry.name, err);
          }
        };

        if (firstIdx >= 0) {
          const first = entries.splice(firstIdx, 1)[0];
          await parseOne(first);
          if (this.config.modelPreset) this.pieceManager.activateModelPreset(this.config.modelPreset, null);
          onFirstPieceReady?.();
        } else {
          if (this.config.modelPreset) this.pieceManager.activateModelPreset(this.config.modelPreset, null);
          onFirstPieceReady?.();
        }

        if (entries.length) {
          await Promise.all(entries.map(parseOne));
          if (this.config.modelPreset) this.pieceManager.activateModelPreset(this.config.modelPreset, null);
          this.showPiece(this.activePieceType);
        }
      };

      let loadedAnyFromProd = false;
      if (isProd) {
        try {
          const resp = await fetch('./config.json', { cache: 'no-store' });
          if (resp.ok) {
            const cfg = await resp.json();
            if (cfg.modelPreset) this.config.modelPreset = cfg.modelPreset;
            if (cfg.playerThemes) this.config.playerThemes = cfg.playerThemes;
            if (cfg.pbrOverrides) this.config.pbrOverrides = cfg.pbrOverrides;
            if (cfg.cursor) this.config.cursor = cfg.cursor;
            if (cfg.menuUI) this.config.menuUI = cfg.menuUI;
            if (cfg.codexUI) this.config.codexUI = { ...this.config.codexUI, ...cfg.codexUI };
            if (cfg.presetSplitSides) this.pieceManager.applyPresetSplitSides(cfg.presetSplitSides);
            const prod = cfg.productionAssets;
            if (prod?.customPresets?.length) {
              prod.customPresets.forEach((cp) => {
                this.pieceManager.createCustomModelPreset(cp.name, cp.style || 'heritage', cp.id);
              });
            }
            if (cfg.presetSplitSides) this.pieceManager.applyPresetSplitSides(cfg.presetSplitSides);

            const prodVersion = cfg.exportedAt || 'v1';
            await syncAssetCacheVersion(prodVersion);
            const activePid = this.config.modelPreset || 'heritage-konbaung';
            const files = prod?.files || [];
            // Fetch only UI media & cursor needed by Codex in parallel (reads from shared CacheStorage!)
            const neededMediaIds = new Set([
              this.config.codexUI?.canvasBgImageId,
              this.config.codexUI?.sidebarBgImageId,
              this.config.codexUI?.cardBgImageId,
              ...Object.values(this.config.cursor?.stages || {}).map((s) => s?.imgId)
            ].filter(Boolean));

            let cursorDataUrl = null;
            await Promise.all(files.map(async (item) => {
              if (item.kind === 'ui-media' && item.meta?.id && neededMediaIds.has(item.meta.id)) {
                const { buffer: buf } = await fetchCachedAssetBuffer(item.path, prodVersion);
                if (!buf) return;
                const file = new File([buf], item.name, { type: item.mimeType || 'image/png' });
                codexMediaUrls.set(item.meta.id, URL.createObjectURL(file));
              } else if (item.kind === 'ui-cursor') {
                const { buffer: buf } = await fetchCachedAssetBuffer(item.path, prodVersion);
                if (!buf) return;
                const file = new File([buf], item.name, { type: item.mimeType || 'image/png' });
                cursorDataUrl = await buildScaledCursorDataUrl(file, this.config.cursor?.sizePx || 32);
              }
            }));

            const stageUrls = await buildCodexStageCursors(this.config.cursor);
            applyCustomCursor(this.config.cursor, cursorDataUrl, stageUrls);

            const pieceEntries = files
              .filter((item) => {
                if (item.kind !== 'glb' || item.meta?.presetId !== activePid) return false;
                const p = parsePieceSlotKey(item.meta?.slotKey);
                return Boolean(p && (!p.side || p.side === this.side));
              })
              .map((item) => ({
                presetId: item.meta.presetId,
                slotKey: item.meta.slotKey,
                name: item.name,
                mimeType: item.mimeType,
                path: item.path
              }));

            await loadPieceEntriesParallel(pieceEntries, async (entry) => {
              const { buffer } = await fetchCachedAssetBuffer(entry.path, prodVersion);
              return buffer || null;
            });
            loadedAnyFromProd = true;
          }
        } catch (err) {
          console.warn('Codex production asset load skipped:', err);
        }
      }
      if (loadedAnyFromProd) return;

      const saved = await persistence.loadProjectState();
      if (saved?.config) {
        if (saved.config.modelPreset) this.config.modelPreset = saved.config.modelPreset;
        if (saved.config.playerThemes) this.config.playerThemes = saved.config.playerThemes;
        if (saved.config.pbrOverrides) this.config.pbrOverrides = saved.config.pbrOverrides;
        if (saved.config.cursor) this.config.cursor = saved.config.cursor;
        if (saved.config.menuUI) this.config.menuUI = saved.config.menuUI;
        if (saved.config.codexUI) this.config.codexUI = { ...this.config.codexUI, ...saved.config.codexUI };
      }
      if (saved?.customPresets?.length) {
        saved.customPresets.forEach((cp) => {
          this.pieceManager.createCustomModelPreset(cp.name, cp.style || 'heritage', cp.id);
        });
      }
      if (saved?.config?.presetSplitSides) {
        this.pieceManager.applyPresetSplitSides(saved.config.presetSplitSides);
      }

      const activePid = this.config.modelPreset || 'heritage-konbaung';
      const glbPrefix = `glb::${activePid}::`;
      const neededMediaIds = new Set([
        this.config.codexUI?.canvasBgImageId,
        this.config.codexUI?.sidebarBgImageId,
        this.config.codexUI?.cardBgImageId,
        ...Object.values(this.config.cursor?.stages || {}).map((s) => s?.imgId)
      ].filter(Boolean));

      // Selective IndexedDB read: ONLY active preset piece GLBs + Codex UI media + custom cursor!
      // Skips boards, trays, floors, inactive presets, textures, HDRI, music MP3s & SFX completely!
      const assets = await persistence.loadBinaryAssetsMatching((key) => {
        if (key === 'ui::cursor') return true;
        if (key.startsWith('ui::media::')) {
          const id = key.slice('ui::media::'.length);
          return neededMediaIds.has(id);
        }
        if (key.startsWith(glbPrefix)) {
          const slotKey = key.slice(glbPrefix.length);
          const parsed = parsePieceSlotKey(slotKey);
          return Boolean(parsed && (!parsed.side || parsed.side === this.side));
        }
        return false;
      });

      let cursorDataUrl = null;
      const pieceEntries = [];
      for (const item of assets) {
        if (item.kind === 'glb') {
          const { presetId, slotKey } = item.meta || {};
          if (!presetId || !parsePieceSlotKey(slotKey)) continue;
          pieceEntries.push({ presetId, slotKey, name: item.name, mimeType: item.mimeType, buffer: item.buffer });
        } else if (item.kind === 'ui-media' && item.meta?.id) {
          const file = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          codexMediaUrls.set(item.meta.id, URL.createObjectURL(file));
        } else if (item.kind === 'ui-cursor') {
          const file = new File([item.buffer], item.name, { type: item.mimeType || 'image/png' });
          cursorDataUrl = await buildScaledCursorDataUrl(file, this.config.cursor?.sizePx || 32);
        }
      }

      const stageUrls = await buildCodexStageCursors(this.config.cursor);
      applyCustomCursor(this.config.cursor, cursorDataUrl, stageUrls);

      await loadPieceEntriesParallel(pieceEntries, async (entry) => entry.buffer);
    } catch {
      onFirstPieceReady?.();
    }
  }

  setSide(side) {
    this.side = side;
    this.applyAppearance();
    this.showPiece(this.activePieceType);
  }

  setShader(shader) {
    this.shader = shader;
    this.applyAppearance();
  }

  applyAppearance() {
    const color = this.side === 'red' ? '#9c2020' : '#25211e';
    const pbr = this.side === 'red' ? this.config.pbrOverrides.redPiece : this.config.pbrOverrides.blackPiece;
    const effectiveColor = this.shader === 'metal' && this.side === 'red'
      ? '#cfa144'
      : this.shader === 'marble' && this.side === 'black'
      ? '#e5dac3'
      : this.shader === 'stone' && this.side === 'black'
      ? '#3d6e57'
      : color;
    this.pieceManager.applyPlayerShaderPreset(this.side, this.shader, effectiveColor, pbr, true);
  }

  showPiece(type) {
    this.activePieceType = type;
    while (this.turntable.children.length) {
      this.turntable.remove(this.turntable.children[0]);
    }
    const visual = this.pieceManager.cloneVisualForPiece(type, this.side);
    // Slightly scale Pawn up slightly on display turntable so all pieces frame heroically
    const spec = METRIC.PIECES[type];
    const targetDisplayH = 0.088;
    const ratio = Math.min(1.55, Math.max(0.95, targetDisplayH / (spec?.height || 0.07)));
    visual.scale.setScalar(ratio);
    this.turntable.add(visual);
    this.turntable.rotation.x = 0;
  }

  bindPointer() {
    const wrap = this.canvas.parentElement;
    wrap.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.turntable.rotation.y += dx * 0.012;
      this.turntable.rotation.x = Math.max(-0.45, Math.min(0.45, this.turntable.rotation.x + dy * 0.008));
    });
    const endDrag = () => { this.isDragging = false; };
    wrap.addEventListener('pointerup', endDrag);
    wrap.addEventListener('pointercancel', endDrag);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _animate() {
    if (this.paused) {
      this._rafId = 0;
      return;
    }
    this._rafId = requestAnimationFrame(this._animate);
    if (this.autoSpin && !this.isDragging) {
      this.turntable.rotation.y += 0.0035;
    }
    this.renderer.render(this.scene, this.camera);
  }
}

// ===== PAGE CONTROLLER =====
let activePieceId = 'K';
let langMode = 'both'; // 'both' | 'mm' | 'en'
let viewer = null;
let liveCodexUI = createDefaultConfig().codexUI;
let liveMenuUI = createDefaultConfig().menuUI;
const codexMediaUrls = new Map();
const _urlParams = new URLSearchParams(window.location.search);
const IS_CODEX_EDIT_MODE = _urlParams.get('edit') === '1';
const IS_CODEX_OVERLAY_MODE = _urlParams.get('overlay') === '1' && window.parent && window.parent !== window;
let selectedEditTarget = 'codex:page';

function getEffectivePiece(pieceId) {
  const base = PIECE_CODEX.find((p) => p.id === pieceId) || PIECE_CODEX[0];
  const ov = liveCodexUI?.pieceOverrides?.[base.id] || {};
  return { ...base, ...ov };
}

function getEffectiveStrategies() {
  return FAMOUS_BURMESE_STRATEGIES.map((s) => {
    const ov = liveCodexUI?.strategyOverrides?.[s.id] || {};
    return { ...s, ...ov };
  });
}

function resolveCodexMedia(id) {
  if (!id) return null;
  return codexMediaUrls.get(id) || null;
}

async function buildCodexStageCursors(cursorCfg) {
  const out = {};
  if (!cursorCfg?.stages) return out;
  const sz = cursorCfg.sizePx || 32;
  for (const stageKey of ['default', 'pointer', 'grab', 'grabbing']) {
    const st = cursorCfg.stages[stageKey];
    if (st?.enabled && st.imgId) {
      const url = resolveCodexMedia(st.imgId);
      if (url) {
        try { out[stageKey] = await buildScaledCursorDataUrl(url, sz); } catch {}
      }
    }
  }
  return out;
}

function applyCodexUiAppearance() {
  const c = liveCodexUI || {};
  const m = liveMenuUI || {};
  const root = document.documentElement;

  const mmFallback = '"Noto Sans Myanmar", "Padauk", "Myanmar Text", "Pyidaungsu", "Segoe UI", sans-serif';
  loadGoogleFont('Noto Sans Myanmar');

  const bodyFont = m.bodyFont || m.googleFont || 'System Default';
  const titleFont = m.titleFont || m.googleFont || 'System Default';
  if (bodyFont && bodyFont !== 'System Default') {
    loadGoogleFont(bodyFont);
    root.style.setProperty('--k-font-sans', `"${bodyFont}", ${mmFallback}`);
  } else {
    root.style.setProperty('--k-font-sans', `"Segoe UI", ${mmFallback}`);
  }
  if (titleFont && titleFont !== 'System Default') {
    loadGoogleFont(titleFont);
    root.style.setProperty('--k-font-title', `"${titleFont}", ${mmFallback}`);
  } else {
    root.style.setProperty('--k-font-title', `"Segoe UI", ${mmFallback}`);
  }

  root.style.setProperty('--k-canvas', c.canvasBgColor || '#191919');
  root.style.setProperty('--k-shell', c.sidebarBgColor || '#171717');
  root.style.setProperty('--k-panel', c.cardBgColor || '#1c1c1c');
  root.style.setProperty('--k-fg', c.textColor || '#ededed');
  root.style.setProperty('--k-gold', c.accentGold || '#e0ae53');
  root.style.setProperty('--k-emerald', c.accentEmerald || '#34d399');
  root.style.setProperty('--k-radius-lg', `${c.cardRadiusPx ?? 16}px`);
  root.style.setProperty('--k-card-border-col', c.cardBorderColor || '#303030');
  root.style.setProperty('--k-card-border-w', `${c.cardBorderWidthPx ?? 1}px`);
  root.style.setProperty('--k-canvas-bg-overlay', String(c.canvasBgOverlayOpacity ?? 0.45));

  // Full Codex Sidebar UI styling
  root.style.setProperty('--k-sidebar-w', `${c.sidebarWidthPx ?? 264}px`);
  root.style.setProperty('--k-sidebar-pad', `${c.sidebarPaddingPx ?? 20}px`);
  root.style.setProperty('--k-sb-text', c.sidebarTextColor || '#a3a3a3');
  root.style.setProperty('--k-sb-active-bg', c.sidebarActiveBg || '#2b2b2e');
  root.style.setProperty('--k-sb-active-text', c.sidebarActiveText || '#ededed');
  root.style.setProperty('--k-sb-border', c.sidebarBorderColor || '#303030');
  root.style.setProperty('--k-sb-bg-overlay', String(c.sidebarBgOverlayOpacity ?? 0.56));
  root.style.setProperty('--k-cta-bg', c.ctaBgColor || '#e5e5e5');
  root.style.setProperty('--k-cta-text', c.ctaTextColor || '#171717');
  root.style.setProperty('--k-cta-radius', `${c.ctaRadiusPx ?? 999}px`);

  const cBg = resolveCodexMedia(c.canvasBgImageId);
  const sBg = resolveCodexMedia(c.sidebarBgImageId);
  const cdBg = resolveCodexMedia(c.cardBgImageId);
  root.style.setProperty('--k-canvas-bg-img', cBg ? `url("${cBg}")` : 'none');
  root.style.setProperty('--k-sidebar-bg-img', sBg ? `url("${sBg}")` : 'none');
  root.style.setProperty('--k-card-bg-img', cdBg ? `url("${cdBg}")` : 'none');

  // Text & visibility updates
  const sb = document.getElementById('k-sidebar');
  if (sb) sb.style.display = c.showSidebar === false ? 'none' : '';
  const sbRule = sb?.querySelector('.k-sidebar-rule');
  if (sbRule) sbRule.style.display = c.showSidebarRule === false ? 'none' : '';
  const appShell = document.querySelector('.k-app-shell');
  if (appShell) appShell.style.gridTemplateColumns = c.showSidebar === false ? '1fr' : '';

  const bn = document.querySelector('.k-sidebar .k-brand-name');
  if (bn && c.brandName != null) bn.textContent = c.brandName;
  const bs = document.querySelector('.k-sidebar .k-brand-sub');
  if (bs && c.brandSub != null) bs.textContent = c.brandSub;
  const bdg = document.querySelector('.k-sidebar .k-brand .k-kbd');
  if (bdg && c.brandBadge != null) bdg.textContent = c.brandBadge;
  const playCta = document.querySelector('.k-sidebar-footer .k-btn-primary');
  if (playCta) {
    playCta.style.display = c.showPlayCta === false ? 'none' : '';
    if (c.playBtnText != null) playCta.textContent = c.playBtnText;
  }

  const navCats = document.querySelectorAll('.k-sidebar .k-nav-cat');
  if (navCats[0] && c.navCharsTitle != null) {
    navCats[0].innerHTML = `<span class="k-cat-dot gold"></span>${c.navCharsTitle}`;
  }
  if (navCats[1] && c.navStratTitle != null) {
    navCats[1].innerHTML = `<span class="k-cat-dot emerald"></span>${c.navStratTitle}`;
  }

  const secChars = document.getElementById('section-characters');
  if (secChars) {
    secChars.style.display = c.showCharactersSection === false ? 'none' : '';
    const h2 = secChars.querySelector('.k-sec-title');
    if (h2 && c.charactersTitle) h2.innerHTML = `<span class="k-cat-dot gold"></span>${c.charactersTitle}`;
  }
  const secStrat = document.getElementById('section-strategy');
  if (secStrat) {
    secStrat.style.display = c.showStrategySection === false ? 'none' : '';
    const h2 = secStrat.querySelector('.k-sec-title');
    if (h2 && c.strategyTitle) h2.innerHTML = `<span class="k-cat-dot emerald"></span>${c.strategyTitle}`;
  }

  renderPieceInfo();
  renderStrategies();
  syncCodexEditSelectionVisuals();
}

function syncCodexEditSelectionVisuals() {
  if (!IS_CODEX_EDIT_MODE) return;
  document.querySelectorAll('[data-codex-edit]').forEach((el) => {
    el.classList.toggle('codex-edit-selected', el.dataset.codexEdit === selectedEditTarget);
  });
}

function renderMovePreviewBoard(piece) {
  const mp = piece.movePattern;
  const cells = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const isOrigin = c === 2 && r === 2;
      const isStep = mp.steps.some(([x, y]) => x === c && y === r);
      const isCap = mp.captures.some(([x, y]) => x === c && y === r);
      const isRay = mp.rays.some(([x, y]) => x === c && y === r);
      const isPromo = (mp.promoSquares || []).some(([x, y]) => x === c && y === r);
      const isDiag = mp.showGoldDiag && (c === r || c + r === 4);

      const cls = ['mv-cell'];
      if (isDiag) cls.push('diag-gold');
      if (isOrigin) cls.push('origin');
      if (isStep) cls.push('step');
      if (isCap) cls.push('capture');
      if (isRay) cls.push('ray');
      if (isPromo) cls.push('promo');

      cells.push(`<div class="${cls.join(' ')}">${isOrigin ? piece.shortMm : ''}</div>`);
    }
  }
  return `<div class="move-grid-5" aria-label="${piece.nameEn} movement diagram">${cells.join('')}</div>`;
}

function renderPieceInfo() {
  const piece = getEffectivePiece(activePieceId);
  const container = document.getElementById('codex-piece-info');
  if (!container) return;

  const showEn = langMode === 'both' || langMode === 'en';
  const showMm = langMode === 'both' || langMode === 'mm';

  container.innerHTML = `
    <div class="piece-head-row">
      <div>
        <h2 class="piece-title-en">${piece.nameEn}<span class="piece-title-mm">${piece.nameMm}</span></h2>
        <p class="piece-role-sub">${showEn ? piece.roleEn : ''}${showEn && showMm ? ' · ' : ''}${showMm ? piece.roleMm : ''}</p>
      </div>
      <span class="k-kbd">${piece.id}</span>
    </div>

    <div class="spec-row">
      <div class="spec-box"><span>Quantity / Side</span><strong>${piece.qty}</strong></div>
      <div class="spec-box"><span>Heritage Height</span><strong>${piece.height}</strong></div>
      <div class="spec-box"><span>Tactical Value</span><strong>${piece.value}</strong></div>
    </div>

    <div class="desc-block">
      ${showEn ? `<p>${piece.descEn}</p>` : ''}
      ${showMm ? `<p class="mm-para">${piece.descMm}</p>` : ''}
    </div>

    <div class="special-rule-note">
      ${showEn ? `<div><strong>Rule Note:</strong> ${piece.specialEn}</div>` : ''}
      ${showMm ? `<div style="${showEn ? 'margin-top:4px;' : ''}">${piece.specialMm}</div>` : ''}
    </div>

    <div class="move-preview-wrap">
      ${renderMovePreviewBoard(piece)}
      <div class="move-legend">
        <h4>Move Preview · ရွှေ့ကွက်ပုံစံ</h4>
        ${showEn ? `<div style="font-size:12.5px;color:var(--k-fg-muted);">${piece.movePattern.summaryEn}</div>` : ''}
        ${showMm ? `<div style="font-size:12px;color:#c5ceda;">${piece.movePattern.summaryMm}</div>` : ''}
        <div class="legend-item"><span class="leg-dot move"></span><span>Legal Move / Slide</span></div>
        <div class="legend-item"><span class="leg-dot cap"></span><span>Diagonal Capture</span></div>
        <div class="legend-item"><span class="leg-dot gold"></span><span>Sit-ke Gold Diagonal</span></div>
      </div>
    </div>
  `;

  // Update stage badge
  const badge = document.getElementById('stage-piece-badge');
  if (badge) badge.textContent = `${piece.nameEn} · ${piece.nameMm} (${piece.height})`;

  // Sync pill & sidebar active states
  document.querySelectorAll('[data-pick-piece]').forEach((el) => {
    el.classList.toggle('active', el.dataset.pickPiece === activePieceId);
  });
}

function renderFormationMiniBoard(strat) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  if (!strat.endgameMode) {
    // Fixed starting Sittuyin Pawns for both sides
    for (let c = 0; c < 8; c++) {
      board[c < 4 ? 2 : 3][c] = { type: 'P', side: 'red', label: 'န' };
      board[c < 4 ? 4 : 5][c] = { type: 'P', side: 'black', label: 'န' };
    }
  } else {
    board[6][4] = { type: 'K', side: 'black', label: 'မ' };
  }

  const shortMap = { K: 'မ', G: 'စ', E: 'ဆ', H: 'မင', R: 'ရ', P: 'န' };
  strat.redPieces.forEach((p) => {
    board[p.row][p.col] = { type: p.type, side: 'red', label: shortMap[p.type] || p.type, hl: p.hl };
  });

  const squares = [];
  for (let r = 7; r >= 0; r--) {
    for (let c = 0; c < 8; c++) {
      const isSitke = c === r || c + r === 7;
      const cell = board[r][c];
      squares.push(`
        <div class="fb-sq ${isSitke ? 'sitke' : ''}">
          ${cell ? `<span class="fb-piece ${cell.side} ${cell.hl ? 'hl' : ''}">${cell.label}</span>` : ''}
        </div>
      `);
    }
  }
  return `<div class="formation-board-8" aria-label="${strat.nameEn} 8x8 formation">${squares.join('')}</div>`;
}

function renderStrategies() {
  const grid = document.getElementById('codex-strategy-grid');
  if (!grid) return;
  const showEn = langMode === 'both' || langMode === 'en';
  const showMm = langMode === 'both' || langMode === 'mm';

  const list = getEffectiveStrategies().filter((s) => IS_CODEX_EDIT_MODE || !s.hidden);

  grid.innerHTML = list.map((s) => `
    <article class="k-surface k-surface-hover strategy-card ${s.hidden ? 'codex-hidden-card' : ''}" id="strat-${s.id}" data-codex-edit="codex:strategy:${s.id}" data-edit-label="Strategy: ${s.nameEn}" style="${s.hidden ? 'opacity:0.4;' : ''}">
      <div class="strat-top">
        <div>
          <span class="strat-tag">${s.tag}${s.hidden ? ' (HIDDEN)' : ''}</span>
          <h3 class="strat-card-title">${s.nameMm}</h3>
          <p class="strat-card-sub">${s.nameEn}</p>
        </div>
      </div>

      <div class="strat-body-split">
        ${renderFormationMiniBoard(s)}
        <div class="strat-text">
          ${showMm ? `<p class="mm-para">${s.descMm}</p>` : ''}
          ${showEn ? `<p>${s.descEn}</p>` : ''}
        </div>
      </div>

      <ul class="strat-bullets">
        ${s.keyPoints.map((pt) => `<li>${pt}</li>`).join('')}
      </ul>

      <div class="strat-footer">
        <span class="k-mono" style="font-size:11.5px;color:var(--k-fg-faint);">Formation: ${s.id}</span>
        <a class="k-btn k-btn-secondary k-btn-sm" href="./index.html?mode=training&drill=${s.drillId}">
          Practice in 3D →
        </a>
      </div>
    </article>
  `).join('');

  if (IS_CODEX_EDIT_MODE) bindCodexEditClicks(grid);
}

function bindCodexEditClicks(rootEl = document) {
  rootEl.querySelectorAll('[data-codex-edit]').forEach((el) => {
    if (el.dataset.codexBound) return;
    el.dataset.codexBound = '1';
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-pick-piece]') || e.target.closest('#btn-toggle-spin') || e.target.closest('.k-lang-btn')) return;
      e.preventDefault();
      e.stopPropagation();
      selectedEditTarget = el.dataset.codexEdit;
      syncCodexEditSelectionVisuals();
      window.parent?.postMessage({ type: 'codex-select', target: selectedEditTarget, pieceId: activePieceId }, '*');
    });
  });
}

function initCodexPage() {
  // Build piece pills
  const pillBar = document.getElementById('codex-piece-pills');
  pillBar.innerHTML = PIECE_CODEX.map((p) => `
    <button class="piece-pill ${p.id === activePieceId ? 'active' : ''}" data-pick-piece="${p.id}">
      <span>${p.nameEn}</span>
      <span class="mm-tag">${p.nameMm}</span>
    </button>
  `).join('');

  // Build sidebar piece links
  const sidePieceLinks = document.getElementById('sidebar-piece-links');
  sidePieceLinks.innerHTML = PIECE_CODEX.map((p) => `
    <button class="k-nav-link ${p.id === activePieceId ? 'active' : ''}" data-pick-piece="${p.id}">
      <span>${p.nameEn}</span>
      <span class="k-nav-mm">${p.nameMm}</span>
    </button>
  `).join('');

  // Build sidebar strategy links
  const sideStratLinks = document.getElementById('sidebar-strategy-links');
  sideStratLinks.innerHTML = FAMOUS_BURMESE_STRATEGIES.map((s) => `
    <a class="k-nav-link" href="#strat-${s.id}" data-close-drawer>
      <span>${s.nameMm.split(' (')[0]}</span>
    </a>
  `).join('');

  // Initialize 3D Spinning Viewer — wait for custom GLBs from IndexedDB BEFORE showing first piece (no default model flash!)
  const canvas = document.getElementById('codex-3d-canvas');
  viewer = new Codex3DViewer(canvas);
  viewer.applyAppearance();
  let notifiedOverlayReady = false;
  const finishReady = () => {
    liveCodexUI = { ...liveCodexUI, ...(viewer.config.codexUI || {}) };
    liveMenuUI = { ...liveMenuUI, ...(viewer.config.menuUI || {}) };
    applyCodexUiAppearance();
    viewer.resize();
    viewer.showPiece(activePieceId);
    if (IS_CODEX_OVERLAY_MODE && !notifiedOverlayReady) {
      notifiedOverlayReady = true;
      window.parent.postMessage({ type: 'codex-overlay-ready' }, '*');
    }
  };
  viewer.restoreCustomGlbsFromLocal(finishReady).then(finishReady);

  // Instant 0ms Pause / Resume bridge when running inside index.html fullscreen overlay
  if (IS_CODEX_OVERLAY_MODE) {
    window.addEventListener('message', (e) => {
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'codex-pause') {
        viewer?.setPaused(true);
      } else if (msg.type === 'codex-resume') {
        viewer?.setPaused(false);
        if (msg.codexUI) liveCodexUI = { ...liveCodexUI, ...msg.codexUI };
        if (msg.menuUI) liveMenuUI = { ...liveMenuUI, ...msg.menuUI };
        if (msg.mediaMap) {
          Object.entries(msg.mediaMap).forEach(([id, url]) => codexMediaUrls.set(id, url));
        }
        if (msg.cursor) {
          buildCodexStageCursors(msg.cursor).then((stUrls) => applyCustomCursor(msg.cursor, null, stUrls));
        }
        applyCodexUiAppearance();
        requestAnimationFrame(() => viewer?.resize());
        if (msg.tab === 'strategy') {
          document.getElementById('section-strategy')?.scrollIntoView({ behavior: 'auto', block: 'start' });
        } else if (msg.tab === 'characters') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    });
  }

  if (IS_CODEX_EDIT_MODE) {
    document.body.classList.add('codex-edit-active');
    // Keep navigation links from leaving the Web & UI Editor iframe during interactive preview
    document.querySelectorAll('#codex-back-menu-btn, #codex-close-btn, #codex-sidebar-menu-btn, #codex-mobile-menu-link, #codex-mobile-close-btn').forEach((a) => {
      a.addEventListener('click', (e) => e.preventDefault());
    });
    document.getElementById('k-sidebar')?.setAttribute('data-codex-edit', 'codex:sidebar');
    document.getElementById('k-sidebar')?.setAttribute('data-edit-label', 'Sidebar & Brand');
    document.querySelector('.k-main')?.setAttribute('data-codex-edit', 'codex:page');
    document.querySelector('.k-main')?.setAttribute('data-edit-label', 'Page BG & Cards');
    document.querySelector('#section-characters .k-sec-head')?.setAttribute('data-codex-edit', 'codex:headings');
    document.querySelector('#section-characters .k-sec-head')?.setAttribute('data-edit-label', 'Section Headings');
    document.querySelector('#section-strategy .k-sec-head')?.setAttribute('data-codex-edit', 'codex:headings');
    document.querySelector('#section-strategy .k-sec-head')?.setAttribute('data-edit-label', 'Section Headings');
    document.getElementById('codex-piece-info')?.setAttribute('data-codex-edit', 'codex:piece');
    document.getElementById('codex-piece-info')?.setAttribute('data-edit-label', 'Piece Description');
    bindCodexEditClicks(document);

    window.addEventListener('message', (e) => {
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'codex-apply') {
        if (msg.codexUI) liveCodexUI = { ...liveCodexUI, ...msg.codexUI };
        if (msg.menuUI) liveMenuUI = { ...liveMenuUI, ...msg.menuUI };
        if (msg.mediaMap) {
          Object.entries(msg.mediaMap).forEach(([id, url]) => codexMediaUrls.set(id, url));
        }
        if (msg.cursor) {
          buildCodexStageCursors(msg.cursor).then((stUrls) => applyCustomCursor(msg.cursor, null, stUrls));
        }
        if (msg.selectedTarget) selectedEditTarget = msg.selectedTarget;
        if (msg.pieceId && msg.pieceId !== activePieceId) {
          activePieceId = msg.pieceId;
          viewer?.showPiece(activePieceId);
        }
        applyCodexUiAppearance();
      }
    });
    window.parent?.postMessage({ type: 'codex-ready' }, '*');
  }

  // Select piece bindings
  const selectPiece = (id) => {
    activePieceId = id;
    viewer.showPiece(id);
    renderPieceInfo();
    requestAnimationFrame(() => viewer.resize());
    closeMobileDrawer();
  };

  document.querySelectorAll('[data-pick-piece]').forEach((el) => {
    el.addEventListener('click', () => {
      selectPiece(el.dataset.pickPiece);
      document.getElementById('section-characters')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 3D Stage control (Spin toggle only)
  const spinBtn = document.getElementById('btn-toggle-spin');
  spinBtn?.addEventListener('click', () => {
    viewer.autoSpin = !viewer.autoSpin;
    spinBtn.classList.toggle('active', viewer.autoSpin);
    spinBtn.textContent = viewer.autoSpin ? 'Spin: ON' : 'Spin: OFF';
  });

  // Language switcher (Bilingual / Burmese / English)
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      langMode = btn.dataset.lang;
      document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b === btn));
      renderPieceInfo();
      renderStrategies();
    });
  });

  // Mobile Drawer
  const sidebar = document.getElementById('k-sidebar');
  const backdrop = document.getElementById('k-drawer-backdrop');
  const closeMobileDrawer = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  };
  document.getElementById('k-mobile-menu-btn')?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    backdrop?.classList.toggle('open');
  });
  backdrop?.addEventListener('click', closeMobileDrawer);
  document.querySelectorAll('[data-close-drawer]').forEach((a) => {
    a.addEventListener('click', closeMobileDrawer);
  });

  renderPieceInfo();
  renderStrategies();

  // Guarantee Main Menu / Close links ALWAYS open Main Menu instantaneously
  if (!IS_CODEX_EDIT_MODE) {
    document.querySelectorAll('a[href*="mode=menu"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        if (IS_CODEX_OVERLAY_MODE) {
          e.preventDefault();
          window.parent.postMessage({ type: 'codex-overlay-close' }, '*');
          return;
        }
        try { sessionStorage.setItem('sittuyin_target_mode', 'menu'); } catch {}
      });
    });
    document.getElementById('codex-studio-link')?.addEventListener('click', (e) => {
      if (IS_CODEX_OVERLAY_MODE) {
        e.preventDefault();
        window.parent.postMessage({ type: 'codex-overlay-close', action: { mode: 'editor' } }, '*');
        return;
      }
      try { sessionStorage.setItem('sittuyin_target_mode', 'editor'); } catch {}
    });
    // Also intercept "Practice Formation in 3D" strategy links for instant 0ms launch inside overlay
    document.addEventListener('click', (e) => {
      if (!IS_CODEX_OVERLAY_MODE) return;
      const link = e.target.closest('a[href*="mode=training"]');
      if (!link) return;
      e.preventDefault();
      const u = new URL(link.href, window.location.href);
      const drill = u.searchParams.get('drill') || 'myin-set';
      window.parent.postMessage({ type: 'codex-overlay-close', action: { mode: 'training', drill } }, '*');
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (IS_CODEX_OVERLAY_MODE) {
          window.parent.postMessage({ type: 'codex-overlay-close' }, '*');
          return;
        }
        try { sessionStorage.setItem('sittuyin_target_mode', 'menu'); } catch {}
        window.location.href = './index.html?mode=menu#menu';
      }
    });
  }

  // Deep-link support (?tab=strategy or #section-strategy)
  const params = new URLSearchParams(window.location.search);
  if (params.get('tab') === 'strategy' || window.location.hash === '#section-strategy') {
    setTimeout(() => {
      document.getElementById('section-strategy')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  }
}

initCodexPage();
