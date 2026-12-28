import {
  THEME_PRESETS,
  METRIC,
  PLAYER_SHADER_PRESETS,
  PLAYER_COLOR_PRESETS
} from '../core/config.js?v=my7ov2bx';
import { icon } from '../core/icons.js?v=my7ov2bx';
import { fitResponsiveUiToViewport } from '../core/uiAppearance.js?v=my7ov2bx';
import { loadStats, resetStats, loadCustomSetups, formatMatchMoveLogTxt } from '../rules/stats.js?v=my7ov2bx';
import { CLASSIC_FORMATIONS } from '../rules/sittuyin.js?v=my7ov2bx';
import { PIECE_CODEX, FAMOUS_BURMESE_STRATEGIES } from '../codex/data.js?v=my7ov2bx';

export function renderAppearanceSettingsBody({ config, modelPresets }) {
  const redCfg = config.playerThemes.red;
  const blkCfg = config.playerThemes.black;

  const sideBlock = (side, title, cfg) => {
    const pKey = side === 'red' ? 'redPiece' : 'blackPiece';
    const pbr = config.pbrOverrides?.[pKey] || {};
    const hue = pbr.hueShiftDeg ?? cfg.hueShiftDeg ?? 0;
    const tint = pbr.tintIntensity ?? cfg.tintIntensity ?? 0.72;
    const mode = pbr.masterMode || 'tint-preserve';
    return `
    <div class="player-theme-box ${side}">
      <div class="ptb-title flex-between">
        <span style="display:inline-flex;align-items:center;gap:6px;"><span class="side-pip ${side}"></span><strong>${title}</strong></span>
      </div>
      <label class="field-lbl-sm">Color &amp; Custom Color Picker</label>
      <div class="swatch-row-player">
        ${PLAYER_COLOR_PRESETS.map((c) => `
          <button class="color-swatch ${cfg.color.toLowerCase() === c.hex.toLowerCase() ? 'active' : ''}"
            data-player-color="${side}:${c.hex}" title="${c.label}" style="background:${c.hex}"></button>
        `).join('')}
      </div>
      <div class="custom-color-bar">
        <label class="custom-color-pill" title="Open Custom Color Picker">
          <input type="color" class="player-color-input" data-player-color-input="${side}" value="${cfg.color}">
          <span>Custom Color</span>
        </label>
        <input type="text" class="hex-input" data-player-hex-input="${side}" value="${cfg.color}" maxlength="7">
        <button class="ed-btn-sm ${mode === 'tint-preserve' ? 'active' : ''}" data-player-mode="${side}" title="Toggle Keep GLB Textures (Hue/Tint) vs Full Replace">
          ${mode === 'tint-preserve' ? 'Keep GLB Tex' : 'Replace Tex'}
        </button>
      </div>
      <div class="player-hue-grid">
        <div class="prop-row">
          <label style="min-width:54px;">Hue (°)</label>
          <div class="slider-wrap">
            <input type="range" min="-180" max="180" step="1" data-player-hue="${side}" value="${hue}">
            <span class="mono-val" data-phue-val="${side}">${Math.round(hue)}°</span>
          </div>
        </div>
        <div class="prop-row">
          <label style="min-width:54px;">Tint Mix</label>
          <div class="slider-wrap">
            <input type="range" min="0" max="1" step="0.02" data-player-tint="${side}" value="${tint}">
            <span class="mono-val" data-ptint-val="${side}">${Math.round(tint * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  `;
  };

  return `
    <label class="field-lbl">Whole 3D Model Set</label>
    <div class="model-preset-grid">
      ${modelPresets.map((mp) => `
        <button class="theme-card ${config.modelPreset === mp.id ? 'active' : ''}" data-pick-model-preset="${mp.id}">
          <strong>${mp.name}</strong>
          <span class="mm-mini">${mp.nameMm || 'Custom GLB Set'}</span>
        </button>
      `).join('')}
    </div>

    <label class="field-lbl">Per-Player Color Theme (Independent)</label>
    <div class="player-theme-grid">
      ${sideBlock('red', 'Player 1 (ပထမကစားသမား)', redCfg)}
      ${sideBlock('black', 'Player 2 (ဒုတိယကစားသမား)', blkCfg)}
    </div>
  `;
}

export function bindAppearanceSettingsEvents(container, callbacks, rerender) {
  container.querySelectorAll('[data-pick-model-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onSelectModelPreset?.(btn.dataset.pickModelPreset);
      rerender();
    });
  });

  container.querySelectorAll('[data-pick-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onSelectTheme?.(btn.dataset.pickTheme);
      rerender();
    });
  });

  container.querySelectorAll('[data-player-master-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onTogglePlayerMasterLayer?.(btn.dataset.playerMasterToggle);
      rerender();
    });
  });

  container.querySelectorAll('[data-player-shader]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [side, shader] = btn.dataset.playerShader.split(':');
      callbacks.onUpdatePlayerAppearance?.(side, { shader });
      rerender();
    });
  });

  container.querySelectorAll('[data-player-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [side, color] = btn.dataset.playerColor.split(':');
      callbacks.onUpdatePlayerAppearance?.(side, { color });
      rerender();
    });
  });

  container.querySelectorAll('[data-player-color-input]').forEach((input) => {
    input.addEventListener('input', () => {
      const side = input.dataset.playerColorInput;
      const hx = container.querySelector(`[data-player-hex-input="${side}"]`);
      if (hx) hx.value = input.value;
      callbacks.onUpdatePlayerAppearance?.(side, { color: input.value });
      // Keep Tint Mix slider synced if selecting a color auto-bumped Tint Mix from 0%
      const pKey = side === 'red' ? 'redPiece' : 'blackPiece';
      const curTint = callbacks.getConfig?.()?.pbrOverrides?.[pKey]?.tintIntensity;
      if (typeof curTint === 'number') {
        const ts = container.querySelector(`[data-player-tint="${side}"]`);
        const tv = container.querySelector(`[data-ptint-val="${side}"]`);
        if (ts) ts.value = curTint;
        if (tv) tv.textContent = `${Math.round(curTint * 100)}%`;
      }
    });
  });

  container.querySelectorAll('[data-player-hex-input]').forEach((input) => {
    input.addEventListener('change', () => {
      const v = input.value.trim();
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) return;
      const side = input.dataset.playerHexInput;
      const cp = container.querySelector(`[data-player-color-input="${side}"]`);
      if (cp) cp.value = v;
      callbacks.onUpdatePlayerAppearance?.(side, { color: v });
      rerender();
    });
  });

  container.querySelectorAll('[data-player-hue]').forEach((input) => {
    input.addEventListener('input', () => {
      const side = input.dataset.playerHue;
      const val = parseFloat(input.value);
      const sp = container.querySelector(`[data-phue-val="${side}"]`);
      if (sp) sp.textContent = `${Math.round(val)}°`;
      callbacks.onUpdatePlayerAppearance?.(side, { hueShiftDeg: val });
    });
  });

  container.querySelectorAll('[data-player-tint]').forEach((input) => {
    input.addEventListener('input', () => {
      const side = input.dataset.playerTint;
      const val = parseFloat(input.value);
      const sp = container.querySelector(`[data-ptint-val="${side}"]`);
      if (sp) sp.textContent = `${Math.round(val * 100)}%`;
      callbacks.onUpdatePlayerAppearance?.(side, { tintIntensity: val });
    });
  });

  container.querySelectorAll('[data-player-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const side = btn.dataset.playerMode;
      const cur = callbacks.getConfig().pbrOverrides[side === 'red' ? 'redPiece' : 'blackPiece'].masterMode || 'tint-preserve';
      callbacks.onUpdatePlayerAppearance?.(side, { masterMode: cur === 'tint-preserve' ? 'full-replace' : 'tint-preserve' });
      rerender();
    });
  });
}

export class MainMenuUI {
  constructor(rootEl, callbacks) {
    this.root = rootEl;
    this.cb = callbacks;
    this.isProduction = document.body.dataset.production === 'true';
    this.activeModal = null;
    this.codexPieceIdx = 0;
    this.editMode = false;
    this.previewModal = null;
    this.selectedEditTarget = null;
    this.onSelectEditTarget = null;

    this.el = document.createElement('div');
    this.el.className = 'menu-overlay hidden';
    this.root.appendChild(this.el);
    this.render();
  }

  setEditMode(enabled, selectedTarget = null, onSelect = null, previewModal = null) {
    this.editMode = Boolean(enabled);
    this.selectedEditTarget = selectedTarget;
    this.onSelectEditTarget = onSelect;
    this.previewModal = this.editMode ? (previewModal || null) : null;
    this.el.classList.toggle('ui-edit-active', this.editMode);
    if (this.editMode) this.activeModal = this.previewModal;
    else this.activeModal = null;
    this.render();
  }

  setVisible(visible) {
    this.el.classList.toggle('hidden', !visible);
    if (visible) this.render();
  }

  openModal(name) {
    this.activeModal = name;
    this.render();
  }

  closeModal() {
    this.activeModal = null;
    this.render();
  }

  render() {
    const cfg = this.cb.getConfig?.() || {};
    const ui = cfg.menuUI || {};
    const lbl = ui.labels || {};
    const vis = ui.visibleItems || {};
    const isVis = (k) => vis[k] !== false;
    const bannerUrl = this.cb.getBannerUrl?.() || null;
    const btnImages = this.cb.getButtonImages?.() || {};
    const resolveMedia = (id) => (id ? this.cb.resolveMediaUrl?.(id) || null : null);
    const imgMode = ui.buttonImageMode || 'bg-cover';
    const selCls = (id) => (this.editMode && this.selectedEditTarget === id ? ' ui-edit-selected' : '');

    const hexRgba = (hex, alpha = 1) => {
      if (!hex) return '';
      const clean = hex.replace('#', '');
      if (clean.length !== 6) return hex;
      const n = parseInt(clean, 16);
      return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    };

    const buildButtonCss = (key, st, fallbackImg) => {
      const vars = [];
      const norm = st?.normal || {};
      const hov = st?.hover || {};
      const act = st?.active || {};
      const normImg = resolveMedia(norm.imgId) || fallbackImg || null;
      const hovImg = resolveMedia(hov.imgId) || normImg || null;
      const actImg = resolveMedia(act.imgId) || hovImg || normImg || null;

      if (st?.padY != null) vars.push(`--b-py:${st.padY}px`);
      if (st?.padX != null) vars.push(`--b-px:${st.padX}px`);
      if (st?.radius != null) vars.push(`--b-rad:${st.radius}px`);
      if (st?.borderWidth != null) vars.push(`--b-bw:${st.borderWidth}px`);
      if (st?.textAlign) {
        const j = st.textAlign === 'center' ? 'center' : st.textAlign === 'right' ? 'flex-end' : 'flex-start';
        vars.push(`--b-align:${st.textAlign}`);
        vars.push(`--b-justify:${j}`);
      }

      if (norm.bg) vars.push(`--b-bg:${hexRgba(norm.bg, norm.bgOpacity ?? 1)}`);
      if (norm.text) vars.push(`--b-fg:${norm.text}`);
      if (norm.border) vars.push(`--b-bc:${norm.border}`);

      if (hov.bg) vars.push(`--b-bg-h:${hexRgba(hov.bg, hov.bgOpacity ?? 1)}`);
      if (hov.text) vars.push(`--b-fg-h:${hov.text}`);
      if (hov.border) vars.push(`--b-bc-h:${hov.border}`);

      if (act.bg) vars.push(`--b-bg-a:${hexRgba(act.bg, act.bgOpacity ?? 1)}`);
      if (act.text) vars.push(`--b-fg-a:${act.text}`);
      if (act.border) vars.push(`--b-bc-a:${act.border}`);

      if (normImg) vars.push(`--b-img:url('${normImg}')`);
      if (hovImg) vars.push(`--b-img-h:url('${hovImg}')`);
      if (actImg) vars.push(`--b-img-a:url('${actImg}')`);

      if (st?.imgFit) {
        const sizeVal =
          st.imgFit === 'fill' ? '100% 100%' :
          st.imgFit === 'contain' ? 'contain' :
          st.imgFit === 'scale' ? `${st.imgScalePct ?? 100}% auto` :
          'cover';
        vars.push(`--b-img-size:${sizeVal}`);
      }
      if (st?.imgPosX != null || st?.imgPosY != null) {
        vars.push(`--b-img-pos:${st.imgPosX ?? 50}% ${st.imgPosY ?? 50}%`);
      }

      return {
        styleStr: vars.join(';'),
        normImg,
        hovImg,
        hasAnyImg: Boolean(normImg || hovImg || actImg),
        hoverFx: st?.hoverEffect || 'lift'
      };
    };

    const renderBtnContent = (key, defaultIconName, text, extraClass = '') => {
      const st = ui.buttonStyles?.[key] || {};
      const showIcon = st.showIcon !== false;
      const icoName = st.iconName || defaultIconName;
      const icoHtml = showIcon && icoName && icoName !== 'none' ? icon(icoName, 17) : '';
      const css = buildButtonCss(key, st, btnImages[key]);
      const fxCls = `hover-fx-${css.hoverFx}`;
      const localImgMode = st.imageMode || imgMode;

      if (!css.hasAnyImg) {
        return { cls: `${extraClass} custom-styled-btn ${fxCls}`, style: css.styleStr, inner: `${icoHtml}<strong>${text}</strong>` };
      }
      if (localImgMode === 'image-only') {
        return {
          cls: `${extraClass} custom-styled-btn ${fxCls} has-btn-img btn-img-only`,
          style: css.styleStr,
          inner: `<span class="btn-state-img-layer" aria-label="${text}"></span>`
        };
      }
      if (localImgMode === 'icon-left') {
        return {
          cls: `${extraClass} custom-styled-btn ${fxCls} has-btn-img btn-img-icon`,
          style: css.styleStr,
          inner: `<img class="btn-custom-thumb" src="${css.normImg}" alt="" /><strong>${text}</strong>`
        };
      }
      return {
        cls: `${extraClass} custom-styled-btn ${fxCls} has-btn-img btn-img-bg`,
        style: css.styleStr,
        inner: `${icoHtml}<strong>${text}</strong>`
      };
    };

    const renderMiniContent = (key, defaultIconName, text) => {
      const st = ui.buttonStyles?.[key] || {};
      const showIcon = st.showIcon !== false;
      const icoName = st.iconName || defaultIconName;
      const icoHtml = showIcon && icoName && icoName !== 'none' ? icon(icoName, 15) : '';
      const css = buildButtonCss(key, st, btnImages[key]);
      const fxCls = `hover-fx-${css.hoverFx}`;
      const localImgMode = st.imageMode || imgMode;

      if (!css.hasAnyImg) {
        return { cls: `custom-styled-btn ${fxCls}`, style: css.styleStr, inner: `${icoHtml} <span>${text}</span>` };
      }
      if (localImgMode === 'image-only') {
        return {
          cls: `custom-styled-btn ${fxCls} has-btn-img btn-img-only`,
          style: css.styleStr,
          inner: `<span class="btn-state-img-layer" aria-label="${text}"></span>`
        };
      }
      if (localImgMode === 'icon-left') {
        return {
          cls: `custom-styled-btn ${fxCls} has-btn-img btn-img-icon`,
          style: css.styleStr,
          inner: `<img class="btn-custom-thumb sm" src="${css.normImg}" alt="" /><span>${text}</span>`
        };
      }
      return {
        cls: `custom-styled-btn ${fxCls} has-btn-img btn-img-bg`,
        style: css.styleStr,
        inner: `${icoHtml} <span>${text}</span>`
      };
    };

    const bannerHandleHtml = (this.editMode && this.selectedEditTarget === 'banner')
      ? `<div class="banner-resize-handle" id="banner-resize-handle" title="Drag to resize banner"></div>`
      : '';

    const bannerMarkup = ui.useBannerImage !== false
      ? (bannerUrl
          ? `<div class="menu-banner-wrap${selCls('banner')}" data-ui-edit="banner" data-edit-label="Title Banner (Drag to Move)">
               <img class="menu-banner-img" src="${bannerUrl}" alt="${ui.titleText || 'Sittuyin'}" />
               ${bannerHandleHtml}
             </div>`
          : `<div class="menu-banner-wrap menu-banner-placeholder${selCls('banner')}" data-ui-edit="banner" data-edit-label="Title Banner (Drag to Move)" title="Click to upload your Game Title Banner">
               <div class="banner-ph-frame">
                 <span class="banner-ph-title">${ui.titleText || 'SITTUYIN'}</span>
                 ${ui.titleMmText ? `<span class="banner-ph-mm">${ui.titleMmText}</span>` : ''}
                 <span class="banner-ph-hint">TITLE BANNER PLACEHOLDER • UPLOAD IMAGE IN WEB &amp; UI EDITOR</span>
               </div>
               ${bannerHandleHtml}
             </div>`)
      : `<div class="menu-header${selCls('banner')}" data-ui-edit="banner" data-edit-label="Title Text">
           <h1 class="menu-title">${ui.titleText || 'SITTUYIN'}${ui.titleMmText ? `<span class="mm-sub">${ui.titleMmText}</span>` : ''}</h1>
         </div>`;

    const pve = renderBtnContent('pve', 'cpu', lbl.pve || 'Play vs AI', 'primary');
    const pvp = renderBtnContent('pvp', 'users', lbl.pvp || 'Multiplayer PvP');
    const trn = renderBtnContent('training', 'sparkles', lbl.training || 'Training & Formations');
    const cdx = renderMiniContent('codex', 'box', lbl.codex || '3D Piece Codex');
    const str = renderMiniContent('strategy', 'book', lbl.strategy || 'Burmese Strategy');
    const thm = renderMiniContent('theme', 'palette', lbl.theme || 'Shaders & Theme');
    const gde = renderMiniContent('guide', 'book', lbl.guide || 'Quick Rules');
    const sts = renderMiniContent('stats', 'trophy', lbl.stats || 'Stats');

    const codexRowItems = [];
    if (isVis('codex')) {
      if (window.__SITTUYIN_STANDALONE__) {
        codexRowItems.push(`<button class="menu-mini ${cdx.cls}${selCls('btn:codex')}" style="${cdx.style}" data-menu="codex-inline" data-ui-edit="btn:codex" data-edit-label="3D Piece Codex">${cdx.inner}</button>`);
      } else {
        codexRowItems.push(`<button class="menu-mini ${cdx.cls}${selCls('btn:codex')}" style="${cdx.style}" data-menu="codex-overlay" data-ui-edit="btn:codex" data-edit-label="3D Piece Codex">${cdx.inner}</button>`);
      }
    }
    if (isVis('strategy')) {
      if (window.__SITTUYIN_STANDALONE__) {
        codexRowItems.push(`<button class="menu-mini ${str.cls}${selCls('btn:strategy')}" style="${str.style}" data-menu="strategy-inline" data-ui-edit="btn:strategy" data-edit-label="Burmese Strategy">${str.inner}</button>`);
      } else {
        codexRowItems.push(`<button class="menu-mini ${str.cls}${selCls('btn:strategy')}" style="${str.style}" data-menu="strategy-overlay" data-ui-edit="btn:strategy" data-edit-label="Burmese Strategy">${str.inner}</button>`);
      }
    }

    const utilityItems = [];
    if (isVis('theme')) utilityItems.push(`<button class="menu-mini ${thm.cls}${selCls('btn:theme')}" style="${thm.style}" data-menu="theme" data-ui-edit="btn:theme" data-edit-label="Shaders & Theme">${thm.inner}</button>`);
    if (isVis('guide')) utilityItems.push(`<button class="menu-mini ${gde.cls}${selCls('btn:guide')}" style="${gde.style}" data-menu="guide" data-ui-edit="btn:guide" data-edit-label="Quick Rules">${gde.inner}</button>`);
    if (isVis('stats')) utilityItems.push(`<button class="menu-mini ${sts.cls}${selCls('btn:stats')}" style="${sts.style}" data-menu="stats" data-ui-edit="btn:stats" data-edit-label="Stats">${sts.inner}</button>`);

    this.el.innerHTML = `
      <div class="menu-shell">
        <div class="menu-card${selCls('menu-card')}" data-ui-edit="menu-card" data-edit-label="Menu Card & BG">
          ${bannerMarkup}

          <div class="menu-actions">
            ${isVis('pve') ? `
              <button class="menu-btn ${pve.cls}${selCls('btn:pve')}" style="${pve.style}" data-menu="pve" data-ui-edit="btn:pve" data-edit-label="Play vs AI">
                ${pve.inner}
              </button>
            ` : ''}
            ${isVis('pvp') ? `
              <button class="menu-btn ${pvp.cls}${selCls('btn:pvp')}" style="${pvp.style}" data-menu="pvp" data-ui-edit="btn:pvp" data-edit-label="Multiplayer PvP">
                ${pvp.inner}
              </button>
            ` : ''}
            ${isVis('training') ? `
              <button class="menu-btn ${trn.cls}${selCls('btn:training')}" style="${trn.style}" data-menu="training" data-ui-edit="btn:training" data-edit-label="Training Button">
                ${trn.inner}
              </button>
            ` : ''}
            ${codexRowItems.length ? `<div class="menu-grid-${codexRowItems.length}">${codexRowItems.join('')}</div>` : ''}
            ${utilityItems.length ? `<div class="menu-grid-${utilityItems.length}">${utilityItems.join('')}</div>` : ''}
          </div>
        </div>
      </div>
      ${this.activeModal ? `<div class="modal-backdrop" id="menu-modal-backdrop">${this.renderModalContent()}</div>` : ''}
    `;

    this.bindEvents();
    requestAnimationFrame(() => fitResponsiveUiToViewport());
  }

  renderModalContent() {
    if (this.activeModal === 'pve') {
      return `
        <div class="modal-box">
          <div class="modal-head"><h3>${icon('cpu', 16)} Match vs Offline AI</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body">
            <label class="field-lbl">AI Difficulty</label>
            <div class="seg-row" id="pve-diff-row">
              <button class="seg-btn diff-easy" data-diff="easy">Easy</button>
              <button class="seg-btn diff-medium active" data-diff="medium">Medium</button>
              <button class="seg-btn diff-hard" data-diff="hard">Hard</button>
            </div>
            <label class="field-lbl">Opening Setup</label>
            <div class="seg-row" id="pve-setup-row">
              <button class="seg-btn active" data-setup="quick">Quick Classic</button>
              <button class="seg-btn" data-setup="free">Free Setup Phase</button>
            </div>
            <label class="field-lbl">Player 1 Formation (Quick Classic)</label>
            <select class="ed-select full-width" id="pve-formation">
              ${Object.values(CLASSIC_FORMATIONS).map((f) => `<option value="${f.id}">${f.nameEn} — ${f.nameMm}</option>`).join('')}
            </select>
            <button class="menu-btn primary full-width mt-12" id="start-pve-btn">${icon('play', 16)} Start Match</button>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'pvp') {
      const savedNick = (this.cb.getNickname?.() || '').trim();
      const safeNick = savedNick.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
      return `
        <div class="modal-box">
          <div class="modal-head"><h3>${icon('users', 16)} Multiplayer PvP</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body">
            <div class="pvp-section" style="margin-bottom:10px;">
              <label class="field-lbl" style="margin-top:0;">Player Nickname</label>
              <div class="join-row">
                <input type="text" id="pvp-nickname-input" class="ed-input" placeholder="Enter your nickname..." maxlength="24" value="${safeNick}">
                <button class="ed-btn accent-play" id="pvp-set-nick-btn">Set as Nickname</button>
              </div>
              <div class="muted" id="pvp-nick-status" style="font-size:11px;margin-top:5px;">
                ${safeNick ? `Active nickname: <strong style="color:#f6d58b;">${safeNick}</strong>` : 'Set a nickname to display on your player card in matches.'}
              </div>
            </div>
            <div class="pvp-divider">ONLINE MULTIPLAYER</div>
            <div class="pvp-section">
              <button class="menu-btn primary full-width" id="pvp-host-btn">${icon('globe', 16)} Create Invite Room (Player 1)</button>
              <div id="pvp-invite-area" class="invite-box hidden"></div>
            </div>
            <div class="pvp-divider">OR JOIN WITH ROOM PIN</div>
            <div class="pvp-pin-group">
              <label class="field-lbl" for="pvp-join-code" style="margin-top:0;">Enter 6-Character Room Code (or paste Invite Link)</label>
              <div class="pvp-pin-row">
                <input
                  type="text"
                  id="pvp-join-code"
                  class="ed-input pvp-pin-input"
                  placeholder="E.G. K7M4P9"
                  maxlength="64"
                  inputmode="text"
                  autocapitalize="characters"
                  autocomplete="off"
                  autocorrect="off"
                  spellcheck="false"
                >
                <button class="ed-btn accent-play pvp-join-btn" id="pvp-join-btn">Join Room</button>
              </div>
            </div>
            <div class="pvp-divider">OR OFFLINE PASS &amp; PLAY</div>
            <button class="menu-btn full-width" id="pvp-local-btn">${icon('play', 15)} Local 2-Player Match (Same Device)</button>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'training') {
      const customSetups = loadCustomSetups();
      return `
        <div class="modal-box">
          <div class="modal-head"><h3>${icon('sparkles', 16)} Training Mode & Drills</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body">
            <p class="muted">Practice classic Burmese formations, save custom setups, use AI Move Hints, Undo freely, or drill Sittuyin endgame countdowns.</p>
            <div class="drill-grid">
              <button class="drill-card" data-train="free-sandbox">
                <strong>Free Setup Sandbox</strong>
                <span>Arrange your pieces freely, save custom setups & test vs AI with Hints.</span>
              </button>
              <button class="drill-card" data-train="myin-set">
                <strong>Myin-set (မြင်းစစ်)</strong>
                <span>Horse vanguard opening vs Min-gyi-pone with Move Hints enabled.</span>
              </button>
              <button class="drill-card" data-train="min-gyi-pone">
                <strong>Min-gyi-pone (မင်းကြီးပုန်း)</strong>
                <span>Hidden King citadel formation drill.</span>
              </button>
              <button class="drill-card" data-train="endgame-16">
                <strong>Endgame Countdown Drill (16 Moves)</strong>
                <span>Mate the bare Black King with Chariot + General within 16 moves.</span>
              </button>
            </div>
            ${customSetups.length ? `
              <label class="field-lbl mt-12">Saved Custom Setups</label>
              <div class="saved-setups">
                ${customSetups.map((s) => `<button class="ed-btn-sm" data-custom-setup="${s.id}">${s.name}</button>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'theme') {
      const config = this.cb.getConfig();
      const modelPresets = this.cb.getModelPresets();
      return `
        <div class="modal-box wide">
          <div class="modal-head"><h3>${icon('palette', 16)} Player Colors &amp; 3D Model Sets</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body" id="menu-appearance-body">
            ${renderAppearanceSettingsBody({ config, modelPresets })}
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'stats') {
      const st = loadStats();
      const total = st.wins + st.losses + st.draws;
      const wr = total ? Math.round((st.wins / total) * 100) : 0;
      return `
        <div class="modal-box">
          <div class="modal-head"><h3>${icon('trophy', 16)} Player Stats (Local)</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body">
            <div class="stats-summary">
              <div class="stat-pill"><span>Wins</span><strong>${st.wins}</strong></div>
              <div class="stat-pill"><span>Losses</span><strong>${st.losses}</strong></div>
              <div class="stat-pill"><span>Draws</span><strong>${st.draws}</strong></div>
              <div class="stat-pill"><span>Win Rate</span><strong>${wr}%</strong></div>
            </div>
            <div class="history-list">
              ${st.history.length ? st.history.map((h, idx) => {
                const log = Array.isArray(h.moveLog) ? h.moveLog : [];
                return `
                <div class="hist-item" data-hist-item="${idx}">
                  <div class="hist-row hist-row-head" data-toggle-hist="${idx}" title="Click to expand/fold match move log">
                    <span class="hist-chevron" aria-hidden="true">▸</span>
                    <span class="hist-res ${h.result}">${h.result.toUpperCase()}</span>
                    <span class="hist-match-lbl">${h.mode} vs ${h.opponent}</span>
                    <span class="muted hist-meta">${h.moves} moves • ${h.date}</span>
                    <button class="hist-dl-btn" data-download-log="${idx}" title="Download Move Log as .txt">${icon('download', 12)} .txt</button>
                  </div>
                  <div class="hist-moves-drawer hidden" data-hist-drawer="${idx}">
                    ${log.length ? log.map((m, mi) => `
                      <div class="hist-move-line ${m.side || ''}">
                        <span class="hist-mv-num">${m.moveNumber ?? (mi + 1)}.</span>
                        <span class="hist-mv-side">${m.side === 'red' ? 'P1' : 'P2'}</span>
                        <span class="hist-mv-txt">${m.notation || ''}</span>
                      </div>
                    `).join('') : '<div class="muted hist-empty-log">No detailed moves saved for this older match. New matches record every move automatically.</div>'}
                  </div>
                </div>
              `;
              }).join('') : '<div class="muted">No completed matches recorded yet.</div>'}
            </div>
            <button class="menu-btn full-width mt-12 modal-reset-btn" id="reset-stats-btn">${icon('refresh', 14)} Reset Stats</button>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'guide') {
      return `
        <div class="modal-box wide">
          <div class="modal-head"><h3>${icon('book', 16)} How to Play Sittuyin — စစ်တုရင်ကစားနည်း</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body guide-body">
            <div class="guide-block">
              <h4>1. Free Formation Setup • စစ်ခင်းကျင်းခြင်း</h4>
              <p>Pawns begin fixed on the 3rd/4th ranks (a3–d3, e4–h4 for Red). Before the first move, each player places their 8 major pieces behind their pawns (Chariots on the back rank) using classic formations like <strong>Myin-set (မြင်းစစ်)</strong> or <strong>Min-gyi-pone (မင်းကြီးပုန်း)</strong>.</p>
              <p class="mm-text">နယ် (၈) ကောင်ကို သတ်မှတ်နေရာတွင် တင်ထားပြီး ကျန်အဓိကအကောင် (၈) ကောင်ကို မိမိစိတ်ကြိုက် စစ်ခင်းကျင်း၍ စတင်ကစားရပါသည်။ ရထားများကို နောက်ဆုံးတန်းတွင် ထားရပါသည်။</p>
            </div>
            <div class="guide-block">
              <h4>2. Piece Movement • အကောင်များရွှေ့နည်း</h4>
              <div class="piece-guide-grid">
                <div><strong>${METRIC.PIECES.K.nameEn} (${METRIC.PIECES.K.nameMm})</strong>: 1 square any direction (no castling).</div>
                <div><strong>${METRIC.PIECES.G.nameEn} (${METRIC.PIECES.G.nameMm})</strong>: 1 square diagonally (4 squares).</div>
                <div><strong>${METRIC.PIECES.E.nameEn} (${METRIC.PIECES.E.nameMm})</strong>: 1 square diagonally OR 1 square straight forward (5 squares).</div>
                <div><strong>${METRIC.PIECES.H.nameEn} (${METRIC.PIECES.H.nameMm})</strong>: Standard L-shape jump.</div>
                <div><strong>${METRIC.PIECES.R.nameEn} (${METRIC.PIECES.R.nameMm})</strong>: Any distance orthogonally (Rook).</div>
                <div><strong>${METRIC.PIECES.P.nameEn} (${METRIC.PIECES.P.nameMm})</strong>: 1 square straight forward; captures 1 square diagonally forward.</div>
              </div>
            </div>
            <div class="guide-block">
              <h4>3. Sit-ke Diagonal Promotion & Endgame Counting • စစ်ကဲကွက်တက်ခြင်း</h4>
              <p>When you have <strong>no General (စစ်ကဲ)</strong> left on the board, a Pawn reaching the opponent's half of the gold <strong>X-diagonal (Sit-ke lines)</strong> promotes into a General. When a side is reduced to a bare King, a traditional countdown begins: <strong>16 moves</strong> (vs Chariot), <strong>44 moves</strong> (vs Elephant), or <strong>64 moves</strong>.</p>
              <p class="mm-text">မိမိဘက်တွင် စစ်ကဲမရှိတော့သောအခါ ရွှေမျဉ်းကြောင်း (စစ်ကဲမျဉ်း) ပေါ်ရောက်ရှိသော နယ်သည် စစ်ကဲအဖြစ် ရာထူးတက်နိုင်ပါသည်။ မင်းကြီးတစ်ပါးတည်းကျန်ပါက ရထားပါလျှင် ၁၆ ကွက်အတွင်း ချုပ်ရပါသည်။</p>
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'codex-inline') {
      const piece = PIECE_CODEX[this.codexPieceIdx] || PIECE_CODEX[0];
      return `
        <div class="modal-box wide">
          <div class="modal-head"><h3>${icon('box', 16)} 3D Piece Codex • စစ်တုရင် အကောင်များ</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body">
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
              ${PIECE_CODEX.map((p, idx) => `
                <button class="hud-chip ${idx === this.codexPieceIdx ? 'active' : ''}" data-inline-codex-idx="${idx}">${p.nameEn} · ${p.nameMm}</button>
              `).join('')}
            </div>
            <div class="guide-block">
              <h4>${piece.nameEn} — ${piece.nameMm} (${piece.roleEn})</h4>
              <p>${piece.descEn}</p>
              <p class="mm-text">${piece.descMm}</p>
              <p><strong>Movement:</strong> ${piece.moveSummaryEn}</p>
              <p class="mm-text">${piece.moveSummaryMm}</p>
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'strategy-inline') {
      return `
        <div class="modal-box wide">
          <div class="modal-head"><h3>${icon('book', 16)} Famous Burmese Sittuyin Strategies • နည်းဗျူဟာများ</h3><button class="icon-btn" data-close-modal>${icon('x')}</button></div>
          <div class="modal-body">
            ${FAMOUS_BURMESE_STRATEGIES.map((s) => `
              <div class="guide-block">
                <h4>${s.nameEn} — ${s.nameMm}</h4>
                <p>${s.summaryEn}</p>
                <p class="mm-text">${s.summaryMm}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return '';
  }

  showInviteLink(inviteUrl, roomId) {
    const area = this.el.querySelector('#pvp-invite-area');
    if (!area) return;
    area.classList.remove('hidden');
    const copyHelper = (text, btn) => {
      navigator.clipboard?.writeText(text).catch(() => {});
      if (!btn) return;
      const prev = btn.innerHTML;
      btn.textContent = 'Copied ✓';
      setTimeout(() => { btn.innerHTML = prev; }, 1600);
    };
    area.innerHTML = `
      <div class="invite-code">Room Ready • Share Code or Link, then Enter Match</div>
      <div class="invite-copy-field">
        <span class="invite-field-lbl">Room Code Only</span>
        <div class="join-row">
          <input type="text" class="ed-input invite-code-box" readonly value="${roomId}" id="pvp-code-val">
          <button class="ed-btn accent-play" id="pvp-copy-code-btn">${icon('copy', 13)} Copy Code</button>
        </div>
      </div>
      <div class="invite-copy-field">
        <span class="invite-field-lbl">Direct Invite Link</span>
        <div class="join-row">
          <input type="text" class="ed-input" readonly value="${inviteUrl}" id="pvp-url-val">
          <button class="ed-btn" id="pvp-copy-link-btn">${icon('copy', 13)} Copy Link</button>
        </div>
      </div>
      <button class="menu-btn primary full-width mt-12" id="pvp-enter-match-btn">${icon('play', 16)} Enter Match</button>
    `;
    area.querySelector('#pvp-copy-code-btn')?.addEventListener('click', (e) => copyHelper(roomId, e.currentTarget));
    area.querySelector('#pvp-copy-link-btn')?.addEventListener('click', (e) => copyHelper(inviteUrl, e.currentTarget));
    area.querySelector('#pvp-code-val')?.addEventListener('click', (e) => e.currentTarget.select());
    area.querySelector('#pvp-url-val')?.addEventListener('click', (e) => e.currentTarget.select());
    area.querySelector('#pvp-enter-match-btn')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onEnterHostedRoom?.({ roomId, inviteUrl });
    });
  }

  bindEvents() {
    if (this.editMode) {
      // Interactive Web & UI Editing: clicking any highlighted element selects it instead of navigating
      this.el.querySelectorAll('[data-ui-edit]').forEach((node) => {
        node.addEventListener('click', (e) => {
          if (e.target.closest('#banner-resize-handle')) return;
          e.preventDefault();
          e.stopPropagation();
          this.selectedEditTarget = node.dataset.uiEdit;
          this.onSelectEditTarget?.(this.selectedEditTarget);
          this.render();
        });
      });

      // Interactive Drag-to-Reposition & Drag-to-Resize on the selected Title Banner!
      const bannerEl = this.el.querySelector('.menu-banner-wrap[data-ui-edit="banner"]');
      const resizeHandle = this.el.querySelector('#banner-resize-handle');
      const cfg = this.cb.getConfig?.();
      const ui = cfg?.menuUI;

      if (bannerEl && ui && this.selectedEditTarget === 'banner') {
        bannerEl.style.cursor = 'move';
        bannerEl.addEventListener('pointerdown', (e) => {
          if (e.target.closest('#banner-resize-handle')) return;
          e.preventDefault();
          e.stopPropagation();
          const startX = e.clientX;
          const startY = e.clientY;
          const origX = ui.bannerOffsetX ?? 0;
          const origY = ui.bannerOffsetY ?? 0;

          const onMove = (ev) => {
            ui.bannerOffsetX = Math.round(Math.max(-180, Math.min(180, origX + (ev.clientX - startX))));
            ui.bannerOffsetY = Math.round(Math.max(-180, Math.min(180, origY + (ev.clientY - startY))));
            document.documentElement.style.setProperty('--menu-banner-x', `${ui.bannerOffsetX}px`);
            document.documentElement.style.setProperty('--menu-banner-y', `${ui.bannerOffsetY}px`);
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            this.cb.onBannerTransformChanged?.();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        });
      }

      if (resizeHandle && bannerEl && ui) {
        resizeHandle.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const startX = e.clientX;
          const startY = e.clientY;
          const cardW = bannerEl.parentElement?.getBoundingClientRect().width || 360;
          const origPct = ui.bannerWidthPct ?? 100;
          const origH = ui.bannerHeightPx ?? 92;

          const onMove = (ev) => {
            const dxPct = ((ev.clientX - startX) / Math.max(120, cardW)) * 100;
            ui.bannerWidthPct = Math.round(Math.max(20, Math.min(150, origPct + dxPct * 1.6)));
            ui.bannerHeightPx = Math.round(Math.max(30, Math.min(320, origH + (ev.clientY - startY))));
            document.documentElement.style.setProperty('--menu-banner-w', `${ui.bannerWidthPct}%`);
            document.documentElement.style.setProperty('--menu-banner-h', `${ui.bannerHeightPx}px`);
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            this.cb.onBannerTransformChanged?.();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        });
      }
      if (this.previewModal) {
        // Allow interactive preview inside the modal (e.g. live color/preset testing in Theme modal)
        const appBody = this.el.querySelector('#menu-appearance-body');
        if (appBody) {
          bindAppearanceSettingsEvents(appBody, this.cb, () => this.render());
        }
        this.el.querySelectorAll('[data-toggle-hist]').forEach((row) => {
          row.addEventListener('click', (e) => {
            if (e.target.closest('[data-download-log]')) return;
            const idx = row.dataset.toggleHist;
            const item = this.el.querySelector(`[data-hist-item="${idx}"]`);
            const drawer = this.el.querySelector(`[data-hist-drawer="${idx}"]`);
            if (!item || !drawer) return;
            const willOpen = drawer.classList.contains('hidden');
            drawer.classList.toggle('hidden', !willOpen);
            item.classList.toggle('expanded', willOpen);
          });
        });
        this.el.querySelectorAll('[data-close-modal]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.onSelectEditTarget?.('menu-card');
          });
        });
      }
      return;
    }

    this.el.querySelectorAll('[data-menu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.menu;
        if (act === 'editor') this.cb.onReturnToEditor?.();
        else if (act === 'webEditor') this.cb.onOpenWebEditor?.();
        else if (act === 'codex-overlay') this.cb.onOpenCodex?.('characters');
        else if (act === 'strategy-overlay') this.cb.onOpenCodex?.('strategy');
        else this.openModal(act);
      });
    });

    this.el.querySelectorAll('[data-inline-codex-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.codexPieceIdx = parseInt(btn.dataset.inlineCodexIdx, 10) || 0;
        this.render();
      });
    });

    this.el.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeModal());
    });

    const backdrop = this.el.querySelector('#menu-modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this.closeModal();
      });
    }

    let selDiff = 'medium';
    let selSetup = 'quick';
    this.el.querySelectorAll('#pve-diff-row [data-diff]').forEach((b) => {
      b.addEventListener('click', () => {
        selDiff = b.dataset.diff;
        this.el.querySelectorAll('#pve-diff-row [data-diff]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });
    this.el.querySelectorAll('#pve-setup-row [data-setup]').forEach((b) => {
      b.addEventListener('click', () => {
        selSetup = b.dataset.setup;
        this.el.querySelectorAll('#pve-setup-row [data-setup]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });
    this.el.querySelector('#start-pve-btn')?.addEventListener('click', () => {
      const form = this.el.querySelector('#pve-formation')?.value || 'myin-set';
      this.closeModal();
      this.cb.onStartMatch?.({ mode: 'pve', difficulty: selDiff, freeSetup: selSetup === 'free', formation: form });
    });

    const applyNick = () => {
      const inp = this.el.querySelector('#pvp-nickname-input');
      if (!inp) return;
      const clean = inp.value.trim().slice(0, 24);
      this.cb.onSetNickname?.(clean);
      const stEl = this.el.querySelector('#pvp-nick-status');
      if (stEl) {
        const safe = clean.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
        stEl.innerHTML = clean
          ? `Nickname saved: <strong style="color:#6ee7b7;">${safe} ✓</strong>`
          : 'Nickname cleared — using default (Player 1 / Player 2).';
      }
    };
    this.el.querySelector('#pvp-set-nick-btn')?.addEventListener('click', applyNick);
    this.el.querySelector('#pvp-nickname-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyNick();
      }
    });

    this.el.querySelector('#pvp-host-btn')?.addEventListener('click', () => this.cb.onHostPvP?.());

    const normalizePin = (raw) => {
      const txt = String(raw || '').trim();
      const urlMatch = /[?&]room=([A-Za-z0-9]{4,12})/i.exec(txt);
      const picked = urlMatch ? urlMatch[1] : txt.replace(/[^A-Za-z0-9]/g, '');
      return picked.toUpperCase().slice(0, 8);
    };
    const joinInput = this.el.querySelector('#pvp-join-code');
    joinInput?.addEventListener('input', () => {
      // Allow pasting full invite links seamlessly, or typing room PIN directly in uppercase
      const v = joinInput.value;
      if (v.includes('room=')) {
        joinInput.value = normalizePin(v);
      } else {
        const clean = v.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
        if (clean !== v) joinInput.value = clean;
      }
    });
    const submitJoin = () => {
      const code = normalizePin(joinInput?.value);
      if (!code || code.length < 4) {
        joinInput?.focus();
        return;
      }
      this.closeModal();
      this.cb.onJoinPvP?.(code);
    };
    this.el.querySelector('#pvp-join-btn')?.addEventListener('click', submitJoin);
    joinInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitJoin();
      }
    });
    this.el.querySelector('#pvp-local-btn')?.addEventListener('click', () => {
      this.closeModal();
      this.cb.onStartMatch?.({ mode: 'local', freeSetup: false, formation: 'myin-set' });
    });

    this.el.querySelectorAll('[data-train]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const drill = btn.dataset.train;
        this.closeModal();
        this.cb.onStartTraining?.(drill);
      });
    });
    this.el.querySelectorAll('[data-custom-setup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = loadCustomSetups().find((s) => s.id === btn.dataset.customSetup);
        if (found) {
          this.closeModal();
          this.cb.onStartTraining?.('custom', found.red);
        }
      });
    });

    const appBody = this.el.querySelector('#menu-appearance-body');
    if (appBody) {
      bindAppearanceSettingsEvents(appBody, this.cb, () => this.render());
    }

    this.el.querySelectorAll('[data-toggle-hist]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-download-log]')) return;
        const idx = row.dataset.toggleHist;
        const item = this.el.querySelector(`[data-hist-item="${idx}"]`);
        const drawer = this.el.querySelector(`[data-hist-drawer="${idx}"]`);
        if (!item || !drawer) return;
        const willOpen = drawer.classList.contains('hidden');
        drawer.classList.toggle('hidden', !willOpen);
        item.classList.toggle('expanded', willOpen);
      });
    });

    this.el.querySelectorAll('[data-download-log]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.downloadLog, 10);
        const st = loadStats();
        const entry = st.history?.[idx];
        if (!entry) return;
        const content = formatMatchMoveLogTxt(entry);
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sittuyin-match-${idx + 1}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    });

    this.el.querySelector('#reset-stats-btn')?.addEventListener('click', () => {
      resetStats();
      this.render();
    });
  }
}
