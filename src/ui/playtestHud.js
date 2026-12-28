import { METRIC } from '../core/config.js?v=my7ov2bx';
import { icon } from '../core/icons.js?v=my7ov2bx';
import { audio } from '../core/audio.js?v=my7ov2bx';
import { fitResponsiveUiToViewport } from '../core/uiAppearance.js?v=my7ov2bx';
import { renderAppearanceSettingsBody, bindAppearanceSettingsEvents } from './menu.js?v=my7ov2bx';

function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const MM_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];
function toBurmeseNum(n) {
  return String(n).replace(/\d/g, (d) => MM_DIGITS[Number(d)]);
}

export class PlaytestHUD {
  constructor(rootEl, callbacks) {
    this.root = rootEl;
    this.cb = callbacks;
    this.muted = false;
    this.sidebarHidden = false;
    this.appearanceOpen = false;
    this.selectedReserveType = 'K';
    this.layout = {
      sidebarSide: 'right',
      playerCardsPos: 'top',
      cameraBarPos: 'bottom-left',
      showMoveLog: true,
      showTimers: true,
      showCaptured: true,
      showCheckToast: true,
      showTelemetry: true,
      hudScale: 1.0,
      edgePaddingPx: 14
    };

    this.el = document.createElement('div');
    this.el.className = 'hud-overlay hidden';
    this.el.innerHTML = `
      <!-- PLAYER CARDS CONTAINER (Top / Bottom / Sidebar / Hidden via Editor Gameplay UI settings; NO top-center box!) -->
      <header class="hud-players-dock" id="hud-players-dock">
        <div class="hud-player-card red" id="hud-card-red">
          <div class="hud-player-row">
            <span class="side-pip red"></span>
            <strong id="hud-red-name">Player 1</strong>
            <span class="hud-conn-pill hidden" id="hud-red-conn">Connecting…</span>
            <span class="hud-timer" id="hud-red-timer">10:00</span>
          </div>
          <div class="hud-captured" id="hud-cap-red"></div>
        </div>

        <div class="hud-player-card black" id="hud-card-black">
          <div class="hud-player-row">
            <span class="side-pip black"></span>
            <strong id="hud-black-name">AI (Medium)</strong>
            <span class="hud-conn-pill hidden" id="hud-black-conn">Connecting…</span>
            <span class="hud-timer" id="hud-black-timer">10:00</span>
          </div>
          <div class="hud-captured" id="hud-cap-black"></div>
        </div>
      </header>

      <!-- FREE SETUP PHASE BAR -->
      <div class="hud-setup-bar hidden" id="hud-setup-bar">
        <div class="setup-title" id="hud-setup-title">Free Formation Setup — Place pieces behind your pawns (click a placed piece or Undo to adjust)</div>
        <div class="setup-reserve" id="hud-setup-reserve"></div>
        <div class="setup-actions">
          <button class="hud-chip" id="hud-btn-undo-setup" title="Undo last piece placement (Ctrl+Z)">${icon('undo', 12)} Undo</button>
          <button class="hud-chip" id="hud-btn-clear-setup" title="Return all placed pieces to reserve">${icon('refresh', 12)} Clear</button>
          <button class="hud-chip" data-quick-form="myin-set">Myin-set</button>
          <button class="hud-chip" data-quick-form="min-gyi-pone">Min-gyi-pone</button>
          <button class="hud-chip" data-quick-form="sin-set">Sin-set</button>
          <button class="hud-chip" id="hud-btn-save-setup">Save Setup</button>
          <button class="hud-chip accent" id="hud-btn-ready-setup">${icon('check', 13)} Ready / Start</button>
        </div>
      </div>

      <!-- CHECK ALERT POPUP -->
      <div class="hud-check-toast hidden" id="hud-check-toast">
        <span class="check-dot"></span>
        <span id="hud-check-toast-text">CHECK! • ချိန်ထားသည်</span>
      </div>

      <!-- DOCKED REOPEN TAB WHEN SIDEBAR IS HIDDEN -->
      <button class="hud-sidebar-reopen hidden" id="hud-sidebar-reopen" title="Show Game Sidebar (L)">
        ${icon('panelRight', 13)} <span>စစ်တုရင် မှတ်တမ်း</span>
      </button>

      <!-- UNIFIED SIDE UI BAR: MATCH CONTROLS + PLAYER SLOT + BURMESE MOVE LOG -->
      <aside class="hud-movelog" id="hud-movelog-panel">
        <div class="hud-movelog-resizer" id="hud-movelog-resizer" title="Drag to resize sidebar"></div>

        <!-- MATCH STATUS & CONTROLS (Moved cleanly from top-center box into sidebar) -->
        <div class="hud-sidebar-match-head" id="hud-sidebar-match-head">
          <div class="hud-smh-top">
            <div class="hud-mode-title" id="hud-mode-title">SITTUYIN • PLAYTEST</div>
            <button class="icon-btn" id="hud-btn-toggle-sidebar" title="Hide Sidebar (L)">${icon('panelRight', 13)}</button>
          </div>
          <div class="hud-status-badge" id="hud-turn-badge">PLAYER 1 TO MOVE</div>
          <div class="hud-center-btns">
            <button class="hud-chip" id="hud-btn-appearance" title="Player Colors &amp; 3D Model Sets">${icon('palette', 12)} Theme</button>
            <button class="hud-chip" id="hud-btn-mute" title="Mute / Unmute All Audio">${icon('volume', 12)}</button>
            <button class="hud-chip" id="hud-btn-volume" title="Adjust Music & SFX Volume">${icon('sliders', 12)} Vol</button>
            <button class="hud-chip danger" id="hud-btn-exit">EXIT</button>
          </div>
          <div class="hud-volume-panel hidden" id="hud-volume-panel">
            <div class="hud-vol-row">
              <span>Music</span>
              <input type="range" min="0" max="1" step="0.02" id="hud-vol-music" value="0.55" />
              <span class="hud-vol-pct" id="hud-vol-music-pct">55%</span>
            </div>
            <div class="hud-vol-row">
              <span>SFX</span>
              <input type="range" min="0" max="1" step="0.02" id="hud-vol-sfx" value="0.80" />
              <span class="hud-vol-pct" id="hud-vol-sfx-pct">80%</span>
            </div>
          </div>
          <!-- IN-ROOM MULTIPLAYER INVITE PANEL (Shown while waiting for opponent to join) -->
          <div class="hud-room-invite hidden" id="hud-room-invite">
            <div class="hud-ri-title" id="hud-ri-title">Waiting for Opponent…</div>
            <div class="hud-ri-row">
              <span class="hud-ri-lbl">Code</span>
              <input type="text" class="hud-ri-input code" id="hud-ri-code" readonly value="" />
              <button class="hud-chip active" id="hud-ri-copy-code" title="Copy Room Code Only">${icon('copy', 11)} Code</button>
            </div>
            <div class="hud-ri-row" id="hud-ri-link-row">
              <span class="hud-ri-lbl">Link</span>
              <input type="text" class="hud-ri-input" id="hud-ri-link" readonly value="" />
              <button class="hud-chip" id="hud-ri-copy-link" title="Copy Full Invite Link">${icon('copy', 11)} Link</button>
            </div>
          </div>
        </div>

        <!-- OPTIONAL SIDEBAR SLOT FOR PLAYER CARDS WHEN LAYOUT = 'sidebar' -->
        <div class="hud-sidebar-players-slot" id="hud-sidebar-players-slot"></div>

        <!-- BURMESE MOVE LOG SECTION -->
        <div class="hud-movelog-section" id="hud-movelog-section">
          <div class="movelog-head">
            <span>မှတ်တမ်း • Move Log</span>
            <div class="movelog-head-right">
              <span class="countdown-pill hidden" id="hud-countdown-pill">16</span>
            </div>
          </div>
          <div class="movelog-list" id="hud-movelog-list"></div>
        </div>

        <!-- OPTIONAL SIDEBAR SLOT FOR CAMERA BAR WHEN LAYOUT = 'sidebar' -->
        <div class="hud-sidebar-cam-slot" id="hud-sidebar-cam-slot"></div>

        <div class="movelog-actions" id="hud-movelog-actions">
          <button class="hud-chip hidden" id="hud-btn-hint">${icon('sparkles', 12)} Hint</button>
          <button class="hud-chip" id="hud-btn-undo">${icon('undo', 12)} Undo</button>
          <button class="hud-chip" id="hud-btn-restart">${icon('refresh', 12)} Restart</button>
        </div>
        <div class="movelog-actions match-end-actions hidden" id="hud-giveup-row">
          <button class="hud-chip danger" id="hud-btn-resign" title="Give Up (အရှုံးပေးမည်)">Give Up • အရှုံးပေးမည်</button>
        </div>
      </aside>

      <!-- COLLAPSIBLE CAMERA, RINGS & 3D QUALITY BAR (Gear Icon Unfold on Desktop, Tablet & Mobile) -->
      <div class="hud-bottom-left folded" id="hud-camera-bar">
        <button class="hud-chip hud-gear-btn" id="hud-btn-cam-gear" title="Camera, Rings &amp; 3D Quality Settings" aria-expanded="false" aria-label="Toggle View &amp; Quality Settings">
          ${icon('settings', 16)}
        </button>
        <div class="hud-cam-tray" id="hud-cam-tray">
          <button class="hud-chip active" data-hud-cam="perspective3d">3D</button>
          <button class="hud-chip" data-hud-cam="topDown2d">2D Top</button>
          <button class="hud-chip" data-hud-cam="eyeLevel">Eye-Level</button>
          <span class="hud-vsep"></span>
          <button class="hud-chip active" id="hud-btn-rings" title="Toggle Suggestion Rings (H)">${icon('ring', 13)} Rings</button>
          <button class="hud-chip active" id="hud-btn-log-toggle-btm" title="Toggle Game Sidebar (L)">${icon('panelRight', 13)} Panel</button>
          <button class="hud-chip danger hidden" id="hud-btn-resign-btm" title="Request Opponent to Accept Win (Give Up)">Give Up</button>
          <span class="hud-vsep"></span>
          <span class="hud-gfx-group" role="group" aria-label="3D Render Quality">
            <button class="hud-chip" data-hud-gfx="LOW" title="Low 3D Quality — Best FPS for mobile &amp; low-end devices">Low</button>
            <button class="hud-chip active" data-hud-gfx="MID" title="Balanced 3D Quality — Smooth shadows &amp; framerate">Balance</button>
            <button class="hud-chip" data-hud-gfx="HIGH" title="High 3D Quality — Crisp 2K shadows, clearcoat &amp; max DPR">Quality</button>
          </span>
        </div>
      </div>

      <!-- BOTTOM TELEMETRY -->
      <div class="hud-telemetry" id="hud-telemetry">60 FPS | -- MB</div>

      <!-- IN-GAME APPEARANCE / PLAYER SHADER SETTINGS MODAL -->
      <div class="modal-backdrop hidden" id="hud-appearance-modal">
        <div class="modal-box wide">
          <div class="modal-head">
            <h3>${icon('palette', 16)} Player Colors &amp; 3D Model Sets</h3>
            <button class="icon-btn" id="hud-close-appearance">${icon('x')}</button>
          </div>
          <div class="modal-body" id="hud-appearance-body"></div>
        </div>
      </div>

      <!-- GIVE UP REQUEST CONFIRMATION MODAL (Only the other player can accept to win) -->
      <div class="modal-backdrop hidden" id="hud-giveup-modal">
        <div class="modal-box hud-giveup-box">
          <div class="modal-head">
            <h3 id="hud-giveup-title">${icon('crown', 15)} Give Up Request • အရှုံးပေးရန် တောင်းဆိုမှု</h3>
          </div>
          <div class="modal-body">
            <p class="hud-giveup-msg" id="hud-giveup-msg">Opponent wants to give up and concede victory to you. Accept win?</p>
            <div class="hud-giveup-btns">
              <button class="menu-btn primary" id="hud-giveup-accept">${icon('check', 14)} Accept Win • အနိုင်လက်ခံမည်</button>
              <button class="menu-btn" id="hud-giveup-decline">${icon('x', 14)} Decline • ဆက်ကစားမည်</button>
            </div>
          </div>
        </div>
      </div>

      <!-- GAME OVER WINNER / LOSE / DRAW POPUP WITH BANNER PLACEHOLDER -->
      <div class="hud-gameover hidden" id="hud-gameover">
        <div class="gameover-card" id="hud-gameover-card" data-go-edit="card">
          <div class="gameover-banner-wrap" id="hud-gameover-banner" data-go-edit="banner"></div>
          <h2 id="hud-gameover-title" data-go-edit="title">VICTORY</h2>
          <p id="hud-gameover-sub" data-go-edit="subtitle">Player 1 wins the match!</p>
          <div class="gameover-btns" id="hud-gameover-btns" data-go-edit="buttons">
            <button class="menu-btn primary" id="hud-btn-rematch">${icon('refresh', 15)} <span id="hud-btn-rematch-lbl">Rematch</span></button>
            <button class="menu-btn" id="hud-btn-go-exit"><span id="hud-btn-go-exit-lbl">Exit</span></button>
          </div>
        </div>
      </div>
    `;

    this.root.appendChild(this.el);
    this.bindEvents();
  }

  applyLayout(cfg) {
    if (!cfg) return;
    this.layout = { ...this.layout, ...cfg };
    const L = this.layout;

    // Dock side
    this.el.classList.toggle('hud-dock-left', L.sidebarSide === 'left');

    // Player cards placement (re-parent cleanly into sidebar slot or top/bottom dock)
    const playersDock = this.el.querySelector('#hud-players-dock');
    const sidebarPlayersSlot = this.el.querySelector('#hud-sidebar-players-slot');
    const redCard = this.el.querySelector('#hud-card-red');
    const blackCard = this.el.querySelector('#hud-card-black');

    this.el.classList.remove('hud-cards-top', 'hud-cards-bottom', 'hud-cards-sidebar', 'hud-cards-hidden');
    this.el.classList.add(`hud-cards-${L.playerCardsPos || 'top'}`);

    if (L.playerCardsPos === 'sidebar') {
      sidebarPlayersSlot.appendChild(redCard);
      sidebarPlayersSlot.appendChild(blackCard);
      playersDock.classList.add('hidden');
      sidebarPlayersSlot.classList.remove('hidden');
    } else if (L.playerCardsPos === 'hidden') {
      playersDock.classList.add('hidden');
      sidebarPlayersSlot.classList.add('hidden');
    } else {
      playersDock.appendChild(redCard);
      playersDock.appendChild(blackCard);
      playersDock.classList.remove('hidden');
      sidebarPlayersSlot.classList.add('hidden');
    }

    // Camera bar placement
    const camBar = this.el.querySelector('#hud-camera-bar');
    const sidebarCamSlot = this.el.querySelector('#hud-sidebar-cam-slot');
    this.el.classList.remove('hud-cam-bottom-left', 'hud-cam-bottom-center', 'hud-cam-bottom-right', 'hud-cam-sidebar', 'hud-cam-hidden');
    this.el.classList.add(`hud-cam-${L.cameraBarPos || 'bottom-left'}`);

    if (L.cameraBarPos === 'sidebar') {
      sidebarCamSlot.appendChild(camBar);
      camBar.classList.remove('hidden');
      sidebarCamSlot.classList.remove('hidden');
    } else if (L.cameraBarPos === 'hidden') {
      this.el.appendChild(camBar);
      camBar.classList.add('hidden');
      sidebarCamSlot.classList.add('hidden');
    } else {
      this.el.appendChild(camBar);
      camBar.classList.remove('hidden');
      sidebarCamSlot.classList.add('hidden');
    }

    // Individual HUD widget visibility
    this.el.querySelector('#hud-movelog-section')?.classList.toggle('hidden', L.showMoveLog === false);
    this.el.classList.toggle('hud-hide-timers', L.showTimers === false);
    this.el.classList.toggle('hud-hide-captured', L.showCaptured === false);
    this.el.querySelector('#hud-telemetry')?.classList.toggle('hidden', L.showTelemetry === false);
    if (L.showCheckToast === false) {
      this.el.querySelector('#hud-check-toast')?.classList.add('hidden');
    }

    // Scale & edge margin tokens
    const edge = Math.max(6, Math.min(36, Number(L.edgePaddingPx ?? 14)));
    const scale = Math.max(0.75, Math.min(1.3, Number(L.hudScale ?? 1.0)));
    this.el.style.setProperty('--hud-edge', `${edge}px`);
    this.el.style.setProperty('--hud-scale', String(scale));
  }

  syncResultEditHighlights() {
    const card = this.el.querySelector('#hud-gameover-card');
    if (!card) return;
    card.classList.toggle('go-edit-active', Boolean(this._resultPreviewMode));
    card.classList.toggle('go-edit-selected', Boolean(this._resultPreviewMode && this._resultEditPart === 'card'));
    card.querySelectorAll('[data-go-edit]').forEach((el) => {
      if (el === card) return;
      el.classList.toggle('go-edit-selected', Boolean(this._resultPreviewMode && el.dataset.goEdit === this._resultEditPart));
    });
  }

  renderResultCardContent(kind, { titleOverride = null, subOverride = null } = {}) {
    const rp = this.cb.getResultPopupConfig?.() || {};
    const cardEl = this.el.querySelector('#hud-gameover-card');
    const bannerEl = this.el.querySelector('#hud-gameover-banner');
    const titleEl = this.el.querySelector('#hud-gameover-title');
    const subEl = this.el.querySelector('#hud-gameover-sub');
    const rematchLbl = this.el.querySelector('#hud-btn-rematch-lbl');
    const exitLbl = this.el.querySelector('#hud-btn-go-exit-lbl');

    // Per-card (Winner / Lose / Draw) independent Card BG Image, BG Color, and Border Color
    if (cardEl) {
      const cardBgId = kind === 'win'
        ? (rp.winCardBgImgId || rp.cardBgImgId)
        : kind === 'lose'
          ? (rp.loseCardBgImgId || null)
          : (rp.drawCardBgImgId || null);
      const cardBgUrl = cardBgId ? this.cb.resolveMediaUrl?.(cardBgId) : null;
      const bgHex = kind === 'win'
        ? (rp.winCardBgColor || rp.cardBgColor || '#1c1814')
        : kind === 'lose'
          ? (rp.loseCardBgColor || '#1d1414')
          : (rp.drawCardBgColor || '#181a1e');
      const bcHex = kind === 'win'
        ? (rp.winCardBorderColor || rp.cardBorderColor || '#cfa046')
        : kind === 'lose'
          ? (rp.loseCardBorderColor || '#b94a4a')
          : (rp.drawCardBorderColor || '#6b7280');
      const op = rp.cardBgOpacity ?? 0.94;
      const cleanHex = bgHex.replace('#', '');
      const bgRgba = cleanHex.length === 6
        ? `rgba(${parseInt(cleanHex.slice(0, 2), 16)}, ${parseInt(cleanHex.slice(2, 4), 16)}, ${parseInt(cleanHex.slice(4, 6), 16)}, ${op})`
        : bgHex;

      cardEl.style.setProperty('--go-bg', bgRgba);
      cardEl.style.setProperty('--go-bc', bcHex);
      cardEl.style.setProperty('--go-bg-img', cardBgUrl ? `url("${cardBgUrl}")` : 'none');
      cardEl.classList.toggle('go-card-has-bg-img', Boolean(cardBgUrl));
    }

    const bannerUrl = kind === 'win'
      ? this.cb.getWinBannerUrl?.()
      : kind === 'lose'
        ? this.cb.getLoseBannerUrl?.()
        : this.cb.getDrawBannerUrl?.();

    const phTitle = kind === 'win' ? 'WINNER BANNER' : kind === 'lose' ? 'LOSE BANNER' : 'DRAW BANNER';
    const phHint = kind === 'win'
      ? 'CLICK TO UPLOAD WINNER BANNER'
      : kind === 'lose'
        ? 'CLICK TO UPLOAD LOSE BANNER'
        : 'CLICK TO UPLOAD DRAW BANNER';

    if (bannerEl) {
      if (rp.showBanner === false) {
        bannerEl.className = 'gameover-banner-wrap hidden';
        bannerEl.innerHTML = '';
      } else if (bannerUrl) {
        bannerEl.className = 'gameover-banner-wrap';
        bannerEl.innerHTML = `<img src="${bannerUrl}" alt="${phTitle}" class="gameover-banner-img" />`;
      } else {
        bannerEl.className = 'gameover-banner-wrap gameover-banner-placeholder';
        bannerEl.innerHTML = `
          <div class="banner-ph-frame">
            <span class="banner-ph-title" style="font-size:17px;">${phTitle}</span>
            <span class="banner-ph-hint">${phHint}</span>
          </div>
        `;
      }
    }

    if (titleEl) {
      const defTitle = kind === 'win'
        ? (rp.winTitle || 'VICTORY • အနိုင်ရသည်')
        : kind === 'lose'
          ? (rp.loseTitle || 'DEFEAT • ရှုံးနိမ့်သည်')
          : (rp.drawTitle || 'DRAW • သရေကျသည်');
      const titleCol = kind === 'win'
        ? (rp.winTitleColor || '#f6d58b')
        : kind === 'lose'
          ? (rp.loseTitleColor || '#fca5a5')
          : (rp.drawTitleColor || '#e4e4e7');
      titleEl.textContent = titleOverride ?? defTitle;
      titleEl.style.color = titleCol;
    }

    if (subEl) {
      const defSub = kind === 'win'
        ? (rp.winSub || 'Checkmate! You locked the opponent King.')
        : kind === 'lose'
          ? (rp.loseSub || 'Your King was locked. Challenge again for a rematch!')
          : (rp.drawSub || 'Match ended in a draw (သရေကျသည်).');
      const subCol = kind === 'win'
        ? (rp.winSubColor || rp.subColor || '#f3e5c3')
        : kind === 'lose'
          ? (rp.loseSubColor || '#e6c5c5')
          : (rp.drawSubColor || '#d4d4d8');
      subEl.textContent = subOverride ?? defSub;
      subEl.style.color = subCol;
    }

    if (rematchLbl) rematchLbl.textContent = rp.rematchLabel || 'Rematch';
    if (exitLbl) exitLbl.textContent = rp.exitLabel || 'Exit';
  }

  setResultPreview(mode, selectedPart = 'banner', onSelectPart = null) {
    this._resultPreviewMode = mode || null;
    this._resultEditPart = selectedPart || 'banner';
    this._onSelectResultPart = onSelectPart || null;
    const go = this.el.querySelector('#hud-gameover');

    if (this._resultPreviewMode) {
      this.el.classList.remove('hidden');
      this.el.classList.add('result-preview-only');
      go?.classList.remove('hidden');
      this.renderResultCardContent(this._resultPreviewMode);
      this.syncResultEditHighlights();
      requestAnimationFrame(() => fitResponsiveUiToViewport());
    } else {
      this.el.classList.remove('result-preview-only');
      this.syncResultEditHighlights();
      go?.classList.add('hidden');
    }
  }

  setVisible(visible) {
    if (!visible) this.setResultPreview(null);
    this.el.classList.toggle('hidden', !visible);
    if (!visible) this.closeAppearanceModal();
  }

  toggleSidebar(forceState = null) {
    this.sidebarHidden = forceState !== null ? Boolean(forceState) : !this.sidebarHidden;
    this.el.querySelector('#hud-movelog-panel').classList.toggle('sidebar-hidden', this.sidebarHidden);
    this.el.querySelector('#hud-sidebar-reopen').classList.toggle('hidden', !this.sidebarHidden);
    this.el.querySelector('#hud-btn-log-toggle-btm').classList.toggle('active', !this.sidebarHidden);
  }

  openAppearanceModal() {
    this.appearanceOpen = true;
    const modal = this.el.querySelector('#hud-appearance-modal');
    modal.classList.remove('hidden');
    this.renderAppearanceBody();
  }

  closeAppearanceModal() {
    this.appearanceOpen = false;
    this.el.querySelector('#hud-appearance-modal')?.classList.add('hidden');
  }

  renderAppearanceBody() {
    const body = this.el.querySelector('#hud-appearance-body');
    if (!body) return;
    body.innerHTML = renderAppearanceSettingsBody({
      config: this.cb.getConfig(),
      modelPresets: this.cb.getModelPresets()
    });
    bindAppearanceSettingsEvents(body, this.cb, () => this.renderAppearanceBody());
  }

  bindEvents() {
    this.el.querySelector('#hud-btn-exit').addEventListener('click', () => this.cb.onExit?.());
    this.el.querySelector('#hud-btn-go-exit').addEventListener('click', (e) => {
      if (this._resultPreviewMode) { e.preventDefault(); e.stopPropagation(); this._onSelectResultPart?.('buttons'); return; }
      this.cb.onExit?.();
    });
    this.el.querySelector('#hud-btn-undo').addEventListener('click', () => this.cb.onUndo?.());
    this.el.querySelector('#hud-btn-restart').addEventListener('click', () => this.cb.onRestart?.());
    this.el.querySelector('#hud-btn-rematch').addEventListener('click', (e) => {
      if (this._resultPreviewMode) { e.preventDefault(); e.stopPropagation(); this._onSelectResultPart?.('buttons'); return; }
      this.cb.onRestart?.();
    });

    // Interactive click-to-edit on Result Card elements during Web & UI Editor preview
    this.el.querySelector('#hud-gameover-card')?.addEventListener('click', (e) => {
      if (!this._resultPreviewMode) return;
      const target = e.target.closest('[data-go-edit]');
      const part = target?.dataset?.goEdit || 'card';
      e.preventDefault();
      e.stopPropagation();
      this._resultEditPart = part;
      this.syncResultEditHighlights();
      this._onSelectResultPart?.(part);
    });
    this.el.querySelector('#hud-btn-resign').addEventListener('click', () => this.cb.onResign?.());
    this.el.querySelector('#hud-btn-resign-btm')?.addEventListener('click', () => this.cb.onResign?.());
    this.el.querySelector('#hud-giveup-accept')?.addEventListener('click', () => {
      this.hideGiveUpModal();
      this.cb.onRespondGiveUp?.(true);
    });
    this.el.querySelector('#hud-giveup-decline')?.addEventListener('click', () => {
      this.hideGiveUpModal();
      this.cb.onRespondGiveUp?.(false);
    });

    const copyFromInput = (inputId, btnId) => {
      const inp = this.el.querySelector(inputId);
      const btn = this.el.querySelector(btnId);
      if (!inp?.value) return;
      navigator.clipboard?.writeText(inp.value).catch(() => {
        inp.select();
        try { document.execCommand('copy'); } catch {}
      });
      if (btn) {
        const prev = btn.innerHTML;
        btn.textContent = 'Copied ✓';
        setTimeout(() => { btn.innerHTML = prev; }, 1500);
      }
    };
    this.el.querySelector('#hud-ri-copy-code')?.addEventListener('click', () => copyFromInput('#hud-ri-code', '#hud-ri-copy-code'));
    this.el.querySelector('#hud-ri-copy-link')?.addEventListener('click', () => copyFromInput('#hud-ri-link', '#hud-ri-copy-link'));
    this.el.querySelector('#hud-ri-code')?.addEventListener('click', (e) => e.currentTarget.select());
    this.el.querySelector('#hud-ri-link')?.addEventListener('click', (e) => e.currentTarget.select());
    this.el.querySelector('#hud-btn-hint').addEventListener('click', () => this.cb.onRequestHint?.());
    this.el.querySelector('#hud-btn-rings').addEventListener('click', () => this.cb.onToggleRings?.());

    // Resizable Game Sidebar (supports both right-docked and left-docked layouts)
    this.initMoveLogResizer();

    // Toggle sidebar hide/show controls
    this.el.querySelector('#hud-btn-toggle-sidebar').addEventListener('click', () => this.toggleSidebar(true));
    this.el.querySelector('#hud-sidebar-reopen').addEventListener('click', () => this.toggleSidebar(false));
    this.el.querySelector('#hud-btn-log-toggle-btm').addEventListener('click', () => this.toggleSidebar());

    // In-game Appearance / Player Shader modal
    this.el.querySelector('#hud-btn-appearance').addEventListener('click', () => this.openAppearanceModal());
    this.el.querySelector('#hud-close-appearance').addEventListener('click', () => this.closeAppearanceModal());
    this.el.querySelector('#hud-appearance-modal').addEventListener('click', (e) => {
      if (e.target.id === 'hud-appearance-modal') this.closeAppearanceModal();
    });

    this.el.querySelector('#hud-btn-mute').addEventListener('click', () => {
      this.muted = !this.muted;
      if (this.cb.onToggleMute) this.cb.onToggleMute(this.muted);
      else audio.setMuted(this.muted);
      const muteBtn = this.el.querySelector('#hud-btn-mute');
      muteBtn.innerHTML = this.muted ? icon('volumeOff', 12) : icon('volume', 12);
      muteBtn.classList.toggle('danger', this.muted);
    });

    const volPanel = this.el.querySelector('#hud-volume-panel');
    const volBtn = this.el.querySelector('#hud-btn-volume');
    volBtn?.addEventListener('click', () => {
      const open = volPanel.classList.toggle('hidden');
      volBtn.classList.toggle('active', !open);
      this.syncAudioControls();
    });

    const musSlider = this.el.querySelector('#hud-vol-music');
    const sfxSlider = this.el.querySelector('#hud-vol-sfx');
    musSlider?.addEventListener('input', () => {
      const v = parseFloat(musSlider.value);
      this.el.querySelector('#hud-vol-music-pct').textContent = `${Math.round(v * 100)}%`;
      this.cb.onSetMusicVolume?.(v);
    });
    sfxSlider?.addEventListener('input', () => {
      const v = parseFloat(sfxSlider.value);
      this.el.querySelector('#hud-vol-sfx-pct').textContent = `${Math.round(v * 100)}%`;
      this.cb.onSetSfxVolume?.(v);
    });

    // Bottom-left Settings Gear Unfold Toggle (Desktop, Tablet & Mobile)
    const camBar = this.el.querySelector('#hud-camera-bar');
    const gearBtn = this.el.querySelector('#hud-btn-cam-gear');
    gearBtn?.addEventListener('click', () => {
      if (!camBar) return;
      const isFolded = camBar.classList.toggle('folded');
      gearBtn.classList.toggle('active', !isFolded);
      gearBtn.setAttribute('aria-expanded', String(!isFolded));
    });

    this.el.querySelectorAll('[data-hud-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.el.querySelectorAll('[data-hud-cam]').forEach((b) => b.classList.toggle('active', b === btn));
        this.cb.onCameraPreset?.(btn.dataset.hudCam);
      });
    });

    this.el.querySelectorAll('[data-hud-gfx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.hudGfx;
        this.syncGraphicsTier(tier);
        this.cb.onGraphicsChanged?.(tier);
      });
    });

    this.el.querySelectorAll('[data-quick-form]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onQuickFormation?.(btn.dataset.quickForm));
    });

    this.el.querySelector('#hud-btn-undo-setup')?.addEventListener('click', () => this.cb.onUndoSetup?.());
    this.el.querySelector('#hud-btn-clear-setup')?.addEventListener('click', () => this.cb.onClearSetup?.());
    this.el.querySelector('#hud-btn-save-setup').addEventListener('click', () => this.cb.onSaveCustomSetup?.());
    this.el.querySelector('#hud-btn-ready-setup').addEventListener('click', () => this.cb.onConfirmSetup?.());

    // Keyboard shortcuts in Playtest mode: 'L' toggles sidebar, Ctrl+Z undoes move or setup placement
    window.addEventListener('keydown', (e) => {
      if (this.el.classList.contains('hidden')) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        this.toggleSidebar();
      } else if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        this.cb.onUndo?.();
      }
    });
  }

  initMoveLogResizer() {
    const panel = this.el.querySelector('#hud-movelog-panel');
    const handle = this.el.querySelector('#hud-movelog-resizer');
    if (!panel || !handle) return;

    const savedW = parseInt(localStorage.getItem('sittuyin_hud_log_w') || '', 10);
    if (savedW >= 210 && savedW <= 460) {
      panel.style.width = `${savedW}px`;
    }

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.classList.add('dragging');
      const startX = e.clientX;
      const startW = panel.getBoundingClientRect().width;
      const isLeft = this.layout.sidebarSide === 'left';

      const onMove = (ev) => {
        const dx = isLeft ? (ev.clientX - startX) : (startX - ev.clientX);
        const next = Math.round(Math.max(210, Math.min(460, startW + dx)));
        panel.style.width = `${next}px`;
      };
      const onUp = () => {
        handle.classList.remove('dragging');
        const cur = Math.round(panel.getBoundingClientRect().width);
        localStorage.setItem('sittuyin_hud_log_w', String(cur));
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  syncAudioControls() {
    const st = this.cb.getAudioState?.();
    if (!st) return;
    this.muted = Boolean(st.muted);
    const muteBtn = this.el.querySelector('#hud-btn-mute');
    if (muteBtn) {
      muteBtn.innerHTML = this.muted ? icon('volumeOff', 12) : icon('volume', 12);
      muteBtn.classList.toggle('danger', this.muted);
    }
    const musSlider = this.el.querySelector('#hud-vol-music');
    const sfxSlider = this.el.querySelector('#hud-vol-sfx');
    if (musSlider) {
      musSlider.value = st.musicVol;
      const pct = this.el.querySelector('#hud-vol-music-pct');
      if (pct) pct.textContent = `${Math.round(st.musicVol * 100)}%`;
    }
    if (sfxSlider) {
      sfxSlider.value = st.sfxVol;
      const pct = this.el.querySelector('#hud-vol-sfx-pct');
      if (pct) pct.textContent = `${Math.round(st.sfxVol * 100)}%`;
    }
  }

  syncRingsButton(visible) {
    const btn = this.el.querySelector('#hud-btn-rings');
    if (!btn) return;
    btn.classList.toggle('active', visible);
    btn.innerHTML = `${icon('ring', 13)} ${visible ? 'Rings' : 'Rings Off'}`;
  }

  syncGraphicsTier(tierId) {
    const norm = (tierId || 'MID').toUpperCase();
    this.el.querySelectorAll('[data-hud-gfx]').forEach((b) => {
      b.classList.toggle('active', b.dataset.hudGfx === norm);
    });
  }

  updateTelemetry(stats) {
    const el = this.el.querySelector('#hud-telemetry');
    if (!el) return;
    const mem = stats.memMb != null ? `${stats.memMb} MB` : 'N/A';
    el.textContent = `${stats.fps} FPS | ${mem}`;
  }

  updateClocks(redSec, blackSec) {
    const r = this.el.querySelector('#hud-red-timer');
    const b = this.el.querySelector('#hud-black-timer');
    if (r) r.textContent = formatClock(redSec);
    if (b) b.textContent = formatClock(blackSec);
  }

  setHintVisible(visible, pulse = false) {
    const btn = this.el.querySelector('#hud-btn-hint');
    if (!btn) return;
    btn.classList.toggle('hidden', !visible);
    btn.classList.toggle('hud-hint-pulse', Boolean(visible && pulse));
  }

  showGiveUpModal({ title, message, acceptLabel = 'Accept Win • အနိုင်လက်ခံမည်', declineLabel = 'Decline • ဆက်ကစားမည်' }) {
    const modal = this.el.querySelector('#hud-giveup-modal');
    if (!modal) return;
    const tEl = this.el.querySelector('#hud-giveup-title');
    const mEl = this.el.querySelector('#hud-giveup-msg');
    const aEl = this.el.querySelector('#hud-giveup-accept');
    const dEl = this.el.querySelector('#hud-giveup-decline');
    if (tEl && title) tEl.innerHTML = `${icon('crown', 15)} ${title}`;
    if (mEl && message) mEl.textContent = message;
    if (aEl) aEl.innerHTML = `${icon('check', 14)} ${acceptLabel}`;
    if (dEl) dEl.innerHTML = `${icon('x', 14)} ${declineLabel}`;
    modal.classList.remove('hidden');
  }

  hideGiveUpModal() {
    this.el.querySelector('#hud-giveup-modal')?.classList.add('hidden');
  }

  showNoticeToast(text, durationMs = 3000) {
    const toast = this.el.querySelector('#hud-check-toast');
    const txt = this.el.querySelector('#hud-check-toast-text');
    if (!toast || !txt) return;
    txt.textContent = text;
    toast.classList.remove('hidden');
    clearTimeout(this._noticeTimer);
    this._noticeTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, durationMs);
  }

  syncState(state, matchInfo) {
    const {
      title,
      redLabel,
      blackLabel,
      showHint,
      localSetupSide,
      waitingForOpponentSetup,
      opponentConnected,
      roomId,
      inviteUrl,
      pendingGiveUpBy
    } = matchInfo;
    this.el.querySelector('#hud-mode-title').textContent = title || 'SITTUYIN • PLAYTEST';
    this.el.querySelector('#hud-red-name').textContent = redLabel || 'Player 1';
    this.el.querySelector('#hud-black-name').textContent = blackLabel || 'Player 2';
    this.el.querySelector('#hud-btn-hint').classList.toggle('hidden', !showHint);

    // Top-corner Connecting pill on the waiting opponent's Player Card in Online Multiplayer
    const redConn = this.el.querySelector('#hud-red-conn');
    const blackConn = this.el.querySelector('#hud-black-conn');
    const waitingRemote = matchInfo.matchType === 'pvp-online' && opponentConnected === false;
    if (redConn) {
      const showRedWait = waitingRemote && localSetupSide === 'black';
      redConn.classList.toggle('hidden', !showRedWait);
      if (showRedWait) redConn.textContent = 'Connecting…';
    }
    if (blackConn) {
      const showBlkWait = waitingRemote && localSetupSide === 'red';
      blackConn.classList.toggle('hidden', !showBlkWait);
      if (showBlkWait) blackConn.textContent = 'Connecting…';
    }

    // In-room Invite Copy Box (Code Only + Full Link) while waiting for opponent to join
    const riBox = this.el.querySelector('#hud-room-invite');
    if (riBox) {
      const showInvite = waitingRemote && Boolean(roomId);
      riBox.classList.toggle('hidden', !showInvite);
      if (showInvite) {
        const riTitle = this.el.querySelector('#hud-ri-title');
        const riCode = this.el.querySelector('#hud-ri-code');
        const riLink = this.el.querySelector('#hud-ri-link');
        const riLinkRow = this.el.querySelector('#hud-ri-link-row');
        if (riTitle) {
          riTitle.textContent = localSetupSide === 'red'
            ? 'Waiting in Room — Share Code or Link'
            : `Waiting in Room ${roomId} — Connecting to Host…`;
        }
        if (riCode) riCode.value = roomId;
        if (riLinkRow) riLinkRow.classList.toggle('hidden', !inviteUrl);
        if (riLink && inviteUrl) riLink.value = inviteUrl;
      }
    }

    this.el.querySelector('#hud-card-red').classList.toggle('active-turn', state.phase === 'playing' && state.turn === 'red');
    this.el.querySelector('#hud-card-black').classList.toggle('active-turn', state.phase === 'playing' && state.turn === 'black');

    const badge = this.el.querySelector('#hud-turn-badge');
    const checkToast = this.el.querySelector('#hud-check-toast');
    const checkToastText = this.el.querySelector('#hud-check-toast-text');
    const isPve = matchInfo.matchType === 'pve' || matchInfo.matchType === 'training';
    const isOnline = matchInfo.matchType === 'pvp-online';
    const turnPlayerLabel = state.turn === 'red'
      ? (isOnline ? (localSetupSide === 'red' ? 'YOUR TURN' : (redLabel || 'PLAYER 1').toUpperCase()) : 'PLAYER 1')
      : (isPve ? 'AI' : (isOnline ? (localSetupSide === 'black' ? 'YOUR TURN' : (blackLabel || 'PLAYER 2').toUpperCase()) : 'PLAYER 2'));
    const winnerPlayerLabel = state.winner === 'red' ? 'PLAYER 1' : (isPve ? 'AI' : 'PLAYER 2');
    if (state.phase === 'setup') {
      if (waitingRemote) {
        badge.textContent = localSetupSide === 'red'
          ? 'WAITING FOR PLAYER 2 • SETUP READY'
          : 'CONNECTING TO HOST • SETUP READY';
      } else {
        badge.textContent = waitingForOpponentSetup ? 'WAITING FOR OPPONENT SETUP...' : 'FREE FORMATION SETUP';
      }
      badge.className = 'hud-status-badge setup';
      checkToast?.classList.add('hidden');
    } else if (state.status === 'check') {
      badge.textContent = `${state.turn === 'red' ? 'PLAYER 1' : (isPve ? 'AI' : 'PLAYER 2')} IN CHECK!`;
      badge.className = 'hud-status-badge check';
      if (checkToast && checkToastText && this.layout.showCheckToast !== false) {
        const kingSideMm = state.turn === 'red' ? 'ပထမကစားသမား မင်းကြီး' : 'ဒုတိယကစားသမား မင်းကြီး';
        checkToastText.textContent = `CHECK! • ${state.turn === 'red' ? 'PLAYER 1' : 'PLAYER 2'} KING IN CHECK (${kingSideMm} ချိန်ထားသည်)`;
        checkToast.classList.remove('hidden');
      }
    } else if (state.status === 'checkmate') {
      badge.textContent = `CHECKMATE • ${winnerPlayerLabel} WINS`;
      badge.className = 'hud-status-badge check';
      checkToast?.classList.add('hidden');
    } else if (state.status === 'resign') {
      badge.textContent = `RESIGNED • ${winnerPlayerLabel} WINS`;
      badge.className = 'hud-status-badge check';
      checkToast?.classList.add('hidden');
    } else if (state.status === 'stalemate' || state.status === 'draw-countdown' || state.status === 'draw-agreed') {
      badge.textContent = 'DRAW • သရေကျသည်';
      badge.className = 'hud-status-badge';
      checkToast?.classList.add('hidden');
    } else {
      const isOpening = (state.moveHistory?.length || 0) === 0;
      if (isOnline && turnPlayerLabel === 'YOUR TURN') {
        badge.textContent = isOpening ? 'FIRST MOVE • YOUR TURN' : 'YOUR TURN';
      } else {
        badge.textContent = isOpening ? `FIRST MOVE • ${turnPlayerLabel}` : `${turnPlayerLabel} TO MOVE`;
      }
      badge.className = `hud-status-badge ${state.turn}`;
      checkToast?.classList.add('hidden');
    }

    // Captured trays with full Burmese piece names
    const renderCap = (list) => list.map((p) => `<span class="cap-tag" title="${METRIC.PIECES[p.type].nameEn}">${METRIC.PIECES[p.type].nameMm}</span>`).join('');
    this.el.querySelector('#hud-cap-red').innerHTML = renderCap(state.captured.black || []);
    this.el.querySelector('#hud-cap-black').innerHTML = renderCap(state.captured.red || []);

    const cdPill = this.el.querySelector('#hud-countdown-pill');
    if (state.countdown) {
      cdPill.classList.remove('hidden');
      cdPill.textContent = `Countdown: ${state.countdown.remaining}/${state.countdown.limit}`;
    } else {
      cdPill.classList.add('hidden');
    }

    // Burmese Move Log with full Burmese piece names & Burmese move numbers
    const logEl = this.el.querySelector('#hud-movelog-list');
    if (state.moveHistory.length === 0) {
      logEl.innerHTML = `<div class="muted" style="padding:8px 4px;">ကစားကွက် မရှိသေးပါ (No moves yet)</div>`;
    } else {
      logEl.innerHTML = state.moveHistory.map((m) => `
        <div class="move-entry ${m.side}">
          <span class="mv-num">${toBurmeseNum(m.moveNumber)}.</span>
          <span class="mv-not">${m.notation}</span>
        </div>
      `).join('');
    }
    logEl.scrollTop = logEl.scrollHeight;

    const setupBar = this.el.querySelector('#hud-setup-bar');
    if (state.phase === 'setup') {
      setupBar.classList.remove('hidden');
      const side = localSetupSide || 'red';
      const reserve = state.setupReserve[side] || [];
      if (matchInfo.selectedReserveType && reserve.includes(matchInfo.selectedReserveType)) {
        this.selectedReserveType = matchInfo.selectedReserveType;
      } else if (reserve.length && !reserve.includes(this.selectedReserveType)) {
        this.selectedReserveType = reserve[0];
      }
      const resEl = this.el.querySelector('#hud-setup-reserve');
      if (reserve.length === 0) {
        resEl.innerHTML = `<span class="muted">All 8 major pieces placed! Click any piece or Undo to adjust, or press Ready to begin.</span>`;
      } else {
        const unique = [...new Set(reserve)];
        resEl.innerHTML = unique.map((t) => {
          const cnt = reserve.filter((x) => x === t).length;
          const spec = METRIC.PIECES[t];
          return `<button class="reserve-chip ${this.selectedReserveType === t ? 'active' : ''}" data-res-type="${t}">${spec.nameMm} (${spec.nameEn}) ×${cnt}</button>`;
        }).join('');
        resEl.querySelectorAll('[data-res-type]').forEach((b) => {
          b.addEventListener('click', () => {
            this.selectedReserveType = b.dataset.resType;
            this.cb.onSelectReserveType?.(this.selectedReserveType);
            this.syncState(state, matchInfo);
          });
        });
      }
      const undoBtn = this.el.querySelector('#hud-btn-undo-setup');
      if (undoBtn) undoBtn.disabled = !matchInfo.canUndoSetup || Boolean(waitingForOpponentSetup);
      const clearBtn = this.el.querySelector('#hud-btn-clear-setup');
      if (clearBtn) clearBtn.disabled = reserve.length >= 8 || Boolean(waitingForOpponentSetup);
      const readyBtn = this.el.querySelector('#hud-btn-ready-setup');
      readyBtn.disabled = reserve.length > 0 || waitingForOpponentSetup;
    } else {
      setupBar.classList.add('hidden');
    }

    const go = this.el.querySelector('#hud-gameover');
    const isEnded = ['checkmate', 'resign', 'stalemate', 'draw-countdown', 'draw-agreed'].includes(state.status);
    const actionsRow = this.el.querySelector('#hud-movelog-actions');
    const undoBtn = this.el.querySelector('#hud-btn-undo');
    const restartBtn = this.el.querySelector('#hud-btn-restart');
    const isOnlinePvp = matchInfo.matchType === 'pvp-online';

    // Hide Undo & Restart in Online Multiplayer so matches cannot be unilaterally undone or reset mid-game
    if (undoBtn) undoBtn.classList.toggle('hidden', isOnlinePvp);
    if (restartBtn) restartBtn.classList.toggle('hidden', isOnlinePvp);
    if (actionsRow) actionsRow.classList.toggle('hidden', isOnlinePvp && !showHint);

    const giveUpRow = this.el.querySelector('#hud-giveup-row');
    const resignBtn = this.el.querySelector('#hud-btn-resign');
    const resignBtnBtm = this.el.querySelector('#hud-btn-resign-btm');

    // Show "Give Up" throughout active play — in BOTH sidebar and bottom-left Gear tray (always reachable on Mobile!)
    const showGiveUp = state.phase === 'playing' && !isEnded;
    const isPendingLocalGiveUp = Boolean(pendingGiveUpBy && (matchInfo.matchType !== 'pvp-online' || pendingGiveUpBy === localSetupSide));

    if (giveUpRow) giveUpRow.classList.toggle('hidden', !showGiveUp);
    if (resignBtn) {
      resignBtn.disabled = !showGiveUp || isPendingLocalGiveUp;
      resignBtn.textContent = isPendingLocalGiveUp
        ? 'Waiting for Opponent to Accept…'
        : 'Give Up • အရှုံးပေးမည်';
    }
    if (resignBtnBtm) {
      resignBtnBtm.classList.toggle('hidden', !showGiveUp);
      resignBtnBtm.disabled = !showGiveUp || isPendingLocalGiveUp;
      resignBtnBtm.textContent = isPendingLocalGiveUp ? 'Waiting…' : 'Give Up';
    }

    if (isEnded) {
      go.classList.remove('hidden');
      const isWinOrResign = state.status === 'checkmate' || state.status === 'resign';
      const isLossForHuman = isWinOrResign && matchInfo.matchType !== 'local' && matchInfo.matchType !== 'pvp-local' && state.winner && localSetupSide && state.winner !== localSetupSide;
      const kind = !isWinOrResign ? 'draw' : (isLossForHuman ? 'lose' : 'win');
      const rp = this.cb.getResultPopupConfig?.() || {};

      const winnerEn = state.winner === 'red' ? (redLabel || 'Player 1') : (blackLabel || 'Player 2');
      let titleText = null;
      let subText = null;
      if (kind === 'win') {
        titleText = rp.winTitle || `${winnerEn.toUpperCase()} WINS • ချုပ်မိပြီ`;
        subText = state.status === 'resign'
          ? `Opponent gave up. ${winnerEn} wins the match!`
          : `Checkmate! ${winnerEn} locked the King in ${state.moveHistory.length} moves.`;
      } else if (kind === 'lose') {
        titleText = rp.loseTitle || 'DEFEAT • ရှုံးနိမ့်သည်';
        subText = state.status === 'resign'
          ? `You gave up. ${winnerEn} wins the match.`
          : `Checkmate! ${winnerEn} locked your King in ${state.moveHistory.length} moves.`;
      } else {
        titleText = rp.drawTitle || 'DRAW • သရေကျသည်';
        subText = state.status === 'draw-agreed'
          ? 'Match ended in an agreed draw (သရေသတ်မှတ်ပြီး).'
          : state.status === 'draw-countdown'
            ? 'Endgame move countdown expired.'
            : 'Stalemate — no legal moves remaining.';
      }
      this.renderResultCardContent(kind, { titleOverride: titleText, subOverride: subText });
      requestAnimationFrame(() => fitResponsiveUiToViewport());
    } else if (!this._resultPreviewMode) {
      go.classList.add('hidden');
    }
  }
}
