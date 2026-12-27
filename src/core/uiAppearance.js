// Live Runtime Applicator for Menu UI Styling, Google Fonts, Custom Title Banner, Menu BG Image, and Custom Mouse Cursor

const LOADED_FONTS = new Set();

export const GOOGLE_FONT_PRESETS = [
  'Inter',
  'Cinzel',
  'Playfair Display',
  'Space Grotesk',
  'Padauk',
  'Noto Sans Myanmar',
  'Cormorant Garamond',
  'Syne',
  'Poppins',
  'Lora'
];

export function loadGoogleFont(fontName) {
  const clean = (fontName || '').trim();
  if (!clean || clean === 'System Default') return;
  if (LOADED_FONTS.has(clean)) return;
  LOADED_FONTS.add(clean);

  const familyParam = encodeURIComponent(clean).replace(/%20/g, '+');
  const href = `https://fonts.googleapis.com/css2?family=${familyParam}:wght@300;400;500;600;700;800&display=swap`;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.googleFont = clean;
  document.head.appendChild(link);
}

function hexToRgba(hex, alpha = 0.9) {
  const clean = (hex || '#1c1c1c').replace('#', '');
  if (clean.length !== 6) return `rgba(28, 28, 28, ${alpha})`;
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyMenuUiStyles(menuUI, bgImageUrl = null, resolveMediaUrl = null) {
  if (!menuUI) return;
  const root = document.documentElement;

  // Always load Noto Sans Myanmar as a proper OpenType Unicode fallback for Burmese text
  loadGoogleFont('Noto Sans Myanmar');

  const titleFont = menuUI.titleFont || menuUI.googleFont || 'System Default';
  const bodyFont = menuUI.bodyFont || menuUI.googleFont || 'System Default';

  if (titleFont && titleFont !== 'System Default') {
    loadGoogleFont(titleFont);
    root.style.setProperty('--font-title', `"${titleFont}", "Noto Sans Myanmar", "Padauk", "Myanmar Text", "Pyidaungsu", "Segoe UI", sans-serif`);
  } else {
    root.style.setProperty('--font-title', `"Segoe UI", "Noto Sans Myanmar", "Padauk", "Myanmar Text", "Pyidaungsu", sans-serif`);
  }

  if (bodyFont && bodyFont !== 'System Default') {
    loadGoogleFont(bodyFont);
    const stack = `"${bodyFont}", "Noto Sans Myanmar", "Padauk", "Myanmar Text", "Pyidaungsu", "Segoe UI", sans-serif`;
    root.style.setProperty('--font-body', stack);
    root.style.setProperty('--menu-font', stack);
  } else {
    const stack = `"Segoe UI", "Noto Sans Myanmar", "Padauk", "Myanmar Text", "Pyidaungsu", sans-serif`;
    root.style.setProperty('--font-body', stack);
    root.style.setProperty('--menu-font', stack);
  }

  root.style.setProperty('--menu-font-size', `${menuUI.fontSizePx ?? 13.5}px`);
  root.style.setProperty('--menu-title-size', `${menuUI.titleSizePx ?? 28}px`);
  root.style.setProperty('--menu-font-weight', String(menuUI.fontWeight ?? 500));
  root.style.setProperty('--menu-font-style', menuUI.fontStyle || 'normal');
  root.style.setProperty('--menu-text-decoration', menuUI.textDecoration || 'none');
  root.style.setProperty('--menu-letter-spacing', `${menuUI.letterSpacingPx ?? 0}px`);
  const align = menuUI.textAlign || 'left';
  const justify = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
  root.style.setProperty('--menu-text-align', align);
  root.style.setProperty('--menu-btn-align', align);
  root.style.setProperty('--menu-btn-justify', justify);
  root.style.setProperty('--menu-text-transform', menuUI.textTransform || 'none');
  root.style.setProperty('--menu-text-color', menuUI.textColor || '#ededed');
  const shOn = menuUI.textShadowEnabled !== false;
  const shCss = shOn
    ? `${menuUI.textShadowX ?? 0}px ${menuUI.textShadowY ?? 1}px ${menuUI.textShadowBlur ?? 4}px ${hexToRgba(menuUI.textShadowColor || '#000000', menuUI.textShadowOpacity ?? 0.78)}`
    : 'none';
  root.style.setProperty('--menu-btn-text-shadow', shCss);
  root.style.setProperty('--menu-box-width', `${menuUI.boxWidthPx ?? 410}px`);
  root.style.setProperty('--menu-box-height', menuUI.boxHeightPx > 0 ? `${menuUI.boxHeightPx}px` : 'auto');
  const posX = menuUI.cardPosX || 'left';
  const posY = menuUI.cardPosY || 'center';
  const justifyX = posX === 'center' ? 'center' : posX === 'right' ? 'flex-end' : 'flex-start';
  const alignY = posY === 'top' ? 'flex-start' : posY === 'bottom' ? 'flex-end' : 'center';
  const scrimBg = posX === 'right'
    ? 'linear-gradient(270deg, rgba(14, 12, 10, 0.88) 0%, rgba(14, 12, 10, 0.56) 44%, rgba(14, 12, 10, 0.08) 100%)'
    : posX === 'center'
    ? 'radial-gradient(circle at center, rgba(14, 12, 10, 0.72) 0%, rgba(14, 12, 10, 0.36) 55%, rgba(14, 12, 10, 0.14) 100%)'
    : 'linear-gradient(90deg, rgba(14, 12, 10, 0.88) 0%, rgba(14, 12, 10, 0.56) 44%, rgba(14, 12, 10, 0.08) 100%)';
  root.style.setProperty('--menu-overlay-justify', justifyX);
  root.style.setProperty('--menu-overlay-align', alignY);
  root.style.setProperty('--menu-overlay-pad', `${menuUI.cardEdgePadPx ?? 32}px`);
  root.style.setProperty('--menu-overlay-scrim', scrimBg);
  root.style.setProperty('--menu-card-offset-x', `${menuUI.cardOffsetXPx ?? 0}px`);
  root.style.setProperty('--menu-card-offset-y', `${menuUI.cardOffsetYPx ?? 0}px`);
  const origX = posX === 'center' ? 'center' : posX === 'right' ? 'right' : 'left';
  const origY = posY === 'top' ? 'top' : posY === 'bottom' ? 'bottom' : 'center';
  root.style.setProperty('--menu-card-origin', `${origX} ${origY}`);
  root.style.setProperty('--menu-box-pad', `${menuUI.boxPaddingPx ?? 24}px`);
  root.style.setProperty('--menu-box-pad-t', `${menuUI.boxPadTopPx ?? menuUI.boxPaddingPx ?? 24}px`);
  root.style.setProperty('--menu-box-pad-b', `${menuUI.boxPadBottomPx ?? menuUI.boxPaddingPx ?? 24}px`);
  root.style.setProperty('--menu-box-pad-l', `${menuUI.boxPadLeftPx ?? menuUI.boxPaddingPx ?? 24}px`);
  root.style.setProperty('--menu-box-pad-r', `${menuUI.boxPadRightPx ?? menuUI.boxPaddingPx ?? 24}px`);
  root.style.setProperty('--menu-card-justify', menuUI.boxJustify || 'flex-start');
  root.style.setProperty('--menu-btn-group-w', `${menuUI.btnGroupWidthPct ?? 100}%`);
  root.style.setProperty('--menu-btn-group-py', `${menuUI.btnGroupPadY ?? 0}px`);
  root.style.setProperty('--menu-btn-group-px', `${menuUI.btnGroupPadX ?? 0}px`);
  root.style.setProperty('--menu-btn-group-gap', `${menuUI.btnGroupGapPx ?? 8}px`);
  root.style.setProperty('--menu-btn-group-y', `${menuUI.btnGroupOffsetY ?? 0}px`);
  root.style.setProperty('--menu-btn-pad', `${menuUI.btnPaddingPx ?? 12}px`);
  root.style.setProperty('--menu-btn-pad-x', `${menuUI.btnPaddingXPx ?? 15}px`);
  root.style.setProperty('--menu-radius', `${menuUI.borderRadiusPx ?? 16}px`);
  root.style.setProperty('--menu-btn-radius', `${menuUI.overallRadiusPx ?? Math.round((menuUI.borderRadiusPx ?? 16) * 0.72)}px`);
  root.style.setProperty('--menu-bg', hexToRgba(menuUI.bgColor || '#1c1c1c', menuUI.bgOpacity ?? 0.90));
  root.style.setProperty('--menu-blur', `${menuUI.bgBlurPx ?? 14}px`);
  root.style.setProperty('--menu-border', menuUI.borderColor || '#3a3a3a');
  root.style.setProperty('--menu-border-w', `${menuUI.borderWidthPx ?? 1}px`);
  root.style.setProperty('--menu-banner-w', `${menuUI.bannerWidthPct ?? 100}%`);
  root.style.setProperty('--menu-banner-h', `${menuUI.bannerHeightPx ?? 92}px`);
  root.style.setProperty('--menu-banner-x', `${menuUI.bannerOffsetX ?? 0}px`);
  root.style.setProperty('--menu-banner-y', `${menuUI.bannerOffsetY ?? 0}px`);
  root.style.setProperty('--menu-banner-radius', `${menuUI.bannerRadiusPx ?? 0}px`);
  root.style.setProperty('--menu-banner-mb', `${menuUI.bannerMarginBottomPx ?? 14}px`);
  root.style.setProperty('--menu-banner-fit', menuUI.bannerFit || 'contain');
  root.style.setProperty('--menu-bg-image', bgImageUrl ? `url("${bgImageUrl}")` : 'none');
  root.style.setProperty('--menu-bg-fit', menuUI.menuBgFit || 'cover');
  root.style.setProperty('--menu-bg-overlay', String(menuUI.menuBgOverlayOpacity ?? 0.35));

  // Popup Modal Box Styling (Theme, Play vs AI, Multiplayer, Training, Quick Rules, Stats)
  const ms = menuUI.modalStyle || {};
  const fitToCss = (fit) => (fit === 'fill' ? '100% 100%' : fit === 'contain' ? 'contain' : 'cover');
  const modalBgUrl = ms.bgImageId ? resolveMediaUrl?.(ms.bgImageId) : null;
  const modalBtnNormUrl = ms.btnNormalImgId ? resolveMediaUrl?.(ms.btnNormalImgId) : null;
  const modalBtnHovUrl = ms.btnHoverImgId ? resolveMediaUrl?.(ms.btnHoverImgId) : modalBtnNormUrl;
  const modalSegActUrl = ms.segActiveImgId ? resolveMediaUrl?.(ms.segActiveImgId) : null;
  const modalCardBgUrl = ms.cardBgImgId ? resolveMediaUrl?.(ms.cardBgImgId) : null;

  root.style.setProperty('--modal-bg', hexToRgba(ms.bgColor || '#191919', ms.bgOpacity ?? 0.94));
  root.style.setProperty('--modal-blur', `${ms.bgBlurPx ?? 16}px`);
  root.style.setProperty('--modal-bg-img', modalBgUrl ? `url("${modalBgUrl}")` : 'none');
  root.style.setProperty('--modal-bg-fit', fitToCss(ms.bgFit || 'cover'));
  root.style.setProperty('--modal-bg-overlay', String(ms.bgOverlayOpacity ?? 0.48));
  root.style.setProperty('--modal-border', ms.borderColor || menuUI.borderColor || '#3a3a3a');
  root.style.setProperty('--modal-border-w', `${ms.borderWidthPx ?? 1}px`);
  root.style.setProperty('--modal-radius', `${ms.borderRadiusPx ?? menuUI.borderRadiusPx ?? 16}px`);
  root.style.setProperty('--modal-head-text', ms.headerTextColor || '#f4f4f5');
  root.style.setProperty('--modal-label-text', ms.labelColor || '#b4b4bc');
  root.style.setProperty('--modal-text', ms.textColor || menuUI.textColor || '#ededed');
  root.style.setProperty('--modal-w', `${ms.widthPx ?? 460}px`);
  root.style.setProperty('--modal-wide-w', `${ms.wideWidthPx ?? 680}px`);
  root.style.setProperty('--modal-pad-t', `${ms.padTopPx ?? 16}px`);
  root.style.setProperty('--modal-pad-b', `${ms.padBottomPx ?? 16}px`);
  root.style.setProperty('--modal-pad-l', `${ms.padLeftPx ?? 16}px`);
  root.style.setProperty('--modal-pad-r', `${ms.padRightPx ?? 16}px`);

  // Modal Primary Action Buttons (Start Match, Create Invite Room, etc.)
  root.style.setProperty('--mbtn-img', modalBtnNormUrl ? `url("${modalBtnNormUrl}")` : 'none');
  root.style.setProperty('--mbtn-img-h', modalBtnHovUrl ? `url("${modalBtnHovUrl}")` : 'none');
  root.style.setProperty('--mbtn-img-size', fitToCss(ms.btnImgFit || 'fill'));
  root.style.setProperty('--mbtn-bg', ms.btnBgColor || '#e5e5e5');
  root.style.setProperty('--mbtn-fg', ms.btnTextColor || '#171717');
  root.style.setProperty('--mbtn-bc', ms.btnBorderColor || '#ffffff');
  root.style.setProperty('--mbtn-bw', `${ms.btnBorderWidthPx ?? 0}px`);
  root.style.setProperty('--mbtn-bg-h', ms.btnHoverBgColor || '#f5f5f5');
  root.style.setProperty('--mbtn-fg-h', ms.btnHoverTextColor || '#111111');
  root.style.setProperty('--mbtn-bc-h', ms.btnHoverBorderColor || '#e0ae53');
  root.style.setProperty('--mbtn-rad', `${ms.btnRadiusPx ?? 12}px`);
  root.style.setProperty('--mbtn-py', `${ms.btnPadY ?? 12}px`);
  root.style.setProperty('--mbtn-px', `${ms.btnPadX ?? 16}px`);
  root.style.setProperty('--mbtn-fs', `${ms.btnFontSizePx ?? 14}px`);
  const mShOn = Boolean(ms.btnTextShadowEnabled);
  const mShCss = mShOn
    ? `${ms.btnTextShadowX ?? 0}px ${ms.btnTextShadowY ?? 1}px ${ms.btnTextShadowBlur ?? 4}px ${hexToRgba(ms.btnTextShadowColor || '#000000', ms.btnTextShadowOpacity ?? 0.72)}`
    : 'none';
  root.style.setProperty('--mbtn-text-shadow', mShCss);
  root.style.setProperty('--mreset-bg', ms.resetBtnBgColor || 'rgba(239, 68, 68, 0.14)');
  root.style.setProperty('--mreset-hbg', ms.resetBtnHoverBgColor || 'rgba(239, 68, 68, 0.24)');
  root.style.setProperty('--mreset-fg', ms.resetBtnTextColor || '#fca5a5');
  root.style.setProperty('--mreset-hfg', ms.resetBtnHoverTextColor || '#ffffff');
  root.style.setProperty('--mreset-bw', ms.resetBtnBorderEnabled === false ? '0px' : '1px');
  root.style.setProperty('--mreset-bc', ms.resetBtnBorderColor || 'rgba(239, 68, 68, 0.42)');

  // Modal Segmented Option Tabs (Easy / Medium / Hard, Quick Classic / Free Setup)
  root.style.setProperty('--mseg-act-img', modalSegActUrl ? `url("${modalSegActUrl}")` : 'none');
  root.style.setProperty('--mseg-img-size', fitToCss(ms.segImgFit || 'fill'));
  root.style.setProperty('--mseg-bg', ms.segBgColor || '#1e1e21');
  root.style.setProperty('--mseg-fg', ms.segTextColor || '#a8a8b2');
  root.style.setProperty('--mseg-act-bg', ms.segActiveBgColor || '#3a3a42');
  root.style.setProperty('--mseg-act-fg', ms.segActiveTextColor || '#f2c86b');
  root.style.setProperty('--mseg-bc', ms.segBorderColor || '#38383f');
  root.style.setProperty('--mseg-act-bc', ms.segActiveBorderColor || '#e0ae53');
  root.style.setProperty('--mseg-rad', `${ms.segRadiusPx ?? 8}px`);
  root.style.setProperty('--mseg-py', `${ms.segPadY ?? 7}px`);

  // Modal Inputs & Dropdowns
  root.style.setProperty('--mfield-bg', ms.fieldBgColor || '#1b1b1e');
  root.style.setProperty('--mfield-fg', ms.fieldTextColor || '#ededed');
  root.style.setProperty('--mfield-bc', ms.fieldBorderColor || '#3a3a42');
  root.style.setProperty('--mfield-rad', `${ms.fieldRadiusPx ?? 8}px`);
  root.style.setProperty('--mfield-py', `${ms.fieldPadY ?? 8}px`);

  // Modal Inner Cards (Konbong/Bagan, Drill Cards, Stats Pills, Player Boxes)
  root.style.setProperty('--mcard-img', modalCardBgUrl ? `url("${modalCardBgUrl}")` : 'none');
  root.style.setProperty('--mcard-img-ov', String(ms.cardBgOverlayOpacity ?? 0.45));
  root.style.setProperty('--mcard-bg', ms.cardBgColor || '#202022');
  root.style.setProperty('--mcard-bg-h', ms.cardHoverBgColor || '#28282b');
  root.style.setProperty('--mcard-bc', ms.cardBorderColor || '#34343a');
  root.style.setProperty('--mcard-act-bc', ms.cardActiveBorderColor || '#e0ae53');
  root.style.setProperty('--mcard-rad', `${ms.cardRadiusPx ?? 12}px`);

  document.body.classList.toggle('modal-has-bg-img', Boolean(modalBgUrl));
  document.body.classList.toggle('modal-btn-has-img', Boolean(modalBtnNormUrl || modalBtnHovUrl));
  document.body.classList.toggle('modal-btn-hide-icons', ms.btnShowIcons === false);
  document.body.classList.toggle('modal-seg-has-img', Boolean(modalSegActUrl));
  document.body.classList.toggle('modal-card-has-img', Boolean(modalCardBgUrl));

  // Winner / Lose / Draw Result Popup Card Styling
  const rp = menuUI.resultPopup || {};
  const goBgUrl = rp.cardBgImgId ? resolveMediaUrl?.(rp.cardBgImgId) : null;
  const goBtnNormUrl = rp.btnNormalImgId ? resolveMediaUrl?.(rp.btnNormalImgId) : null;
  const goBtnHovUrl = rp.btnHoverImgId ? resolveMediaUrl?.(rp.btnHoverImgId) : goBtnNormUrl;

  root.style.setProperty('--go-w', `${rp.cardWidthPx ?? 440}px`);
  root.style.setProperty('--go-h', (rp.cardHeightPx ?? 0) > 0 ? `${rp.cardHeightPx}px` : 'auto');
  root.style.setProperty('--go-justify', rp.cardJustify || 'center');
  root.style.setProperty('--go-bg', hexToRgba(rp.cardBgColor || '#191919', rp.cardBgOpacity ?? 0.94));
  root.style.setProperty('--go-blur', `${rp.cardBgBlurPx ?? 16}px`);
  root.style.setProperty('--go-bg-img', goBgUrl ? `url("${goBgUrl}")` : 'none');
  root.style.setProperty('--go-bg-fit', fitToCss(rp.cardBgFit || 'cover'));
  const goOv = Math.max(0, Math.min(0.96, Number(rp.cardBgOverlayOpacity ?? 0.45)));
  const goAng = Number(rp.cardBgGradientAngle ?? 180);
  const goGp = rp.cardBgGradientPreset || 'solid';
  const rgbaD = (a) => `rgba(12, 12, 14, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  let goGradCss = `linear-gradient(${goAng}deg, ${rgbaD(goOv)}, ${rgbaD(goOv)})`;
  if (goGp === 'bottom-dark') {
    goGradCss = `linear-gradient(${goAng}deg, ${rgbaD(goOv * 0.08)} 0%, ${rgbaD(goOv * 0.45)} 48%, ${rgbaD(goOv)} 100%)`;
  } else if (goGp === 'top-dark') {
    goGradCss = `linear-gradient(${goAng}deg, ${rgbaD(goOv)} 0%, ${rgbaD(goOv * 0.45)} 52%, ${rgbaD(goOv * 0.08)} 100%)`;
  } else if (goGp === 'center-band') {
    goGradCss = `linear-gradient(${goAng}deg, ${rgbaD(goOv * 0.12)} 0%, ${rgbaD(goOv)} 50%, ${rgbaD(goOv * 0.12)} 100%)`;
  } else if (goGp === 'left-dark' || goGp === 'right-dark' || goGp === 'diag-br' || goGp === 'diag-bl') {
    goGradCss = `linear-gradient(${goAng}deg, ${rgbaD(goOv)} 0%, ${rgbaD(goOv * 0.35)} 55%, ${rgbaD(goOv * 0.05)} 100%)`;
  } else if (goGp === 'vignette') {
    goGradCss = `radial-gradient(circle at center, ${rgbaD(goOv * 0.12)} 18%, ${rgbaD(goOv)} 100%)`;
  }
  root.style.setProperty('--go-bg-ov', String(goOv));
  root.style.setProperty('--go-bg-grad', goGradCss);
  root.style.setProperty('--go-bc', rp.cardBorderColor || '#3a3a3a');
  root.style.setProperty('--go-bw', `${rp.cardBorderWidthPx ?? 1}px`);
  root.style.setProperty('--go-rad', `${rp.cardRadiusPx ?? 18}px`);
  root.style.setProperty('--go-pt', `${rp.padTopPx ?? 22}px`);
  root.style.setProperty('--go-pb', `${rp.padBottomPx ?? 22}px`);
  root.style.setProperty('--go-pl', `${rp.padLeftPx ?? 22}px`);
  root.style.setProperty('--go-pr', `${rp.padRightPx ?? 22}px`);

  root.style.setProperty('--go-ban-h', `${rp.bannerHeightPx ?? 170}px`);
  root.style.setProperty('--go-ban-fit', rp.bannerFit === 'fill' ? 'fill' : rp.bannerFit === 'contain' ? 'contain' : 'cover');
  root.style.setProperty('--go-ban-rad', `${rp.bannerRadiusPx ?? 12}px`);
  root.style.setProperty('--go-ban-y', `${rp.bannerOffsetY ?? 0}px`);

  root.style.setProperty('--go-title-fs', `${rp.titleSizePx ?? 22}px`);
  const goSh = rp.titleShadowEnabled !== false
    ? `0 2px ${rp.titleShadowBlur ?? 6}px ${hexToRgba(rp.titleShadowColor || '#000000', 0.85)}`
    : 'none';
  root.style.setProperty('--go-title-sh', goSh);
  root.style.setProperty('--go-sub-fs', `${rp.subSizePx ?? 13}px`);
  root.style.setProperty('--go-sub-fg', rp.subColor || '#d6cfc2');

  root.style.setProperty('--go-btn-img', goBtnNormUrl ? `url("${goBtnNormUrl}")` : 'none');
  root.style.setProperty('--go-btn-img-h', goBtnHovUrl ? `url("${goBtnHovUrl}")` : 'none');
  root.style.setProperty('--go-btn-img-size', fitToCss(rp.btnImgFit || 'fill'));
  root.style.setProperty('--go-btn-p-bg', rp.btnPrimaryBg || '#e0ae53');
  root.style.setProperty('--go-btn-p-fg', rp.btnPrimaryText || '#171717');
  root.style.setProperty('--go-btn-s-bg', rp.btnSecondaryBg || '#27272a');
  root.style.setProperty('--go-btn-s-fg', rp.btnSecondaryText || '#ededed');
  root.style.setProperty('--go-btn-rad', `${rp.btnRadiusPx ?? 12}px`);
  root.style.setProperty('--go-btn-py', `${rp.btnPadY ?? 11}px`);
  root.style.setProperty('--go-btn-px', `${rp.btnPadX ?? 16}px`);

  document.body.classList.remove('go-has-bg-img');
  document.body.classList.toggle('go-btn-has-img', Boolean(goBtnNormUrl || goBtnHovUrl));

  requestAnimationFrame(() => fitResponsiveUiToViewport());
}

// Responsive Mobile/Tablet Auto-Fit Engine:
// - Keeps body.is-mobile-ui in sync for BOTH real mobile/tablet devices AND Web & UI Editor Mobile preview
// - Proportionally scales Menu Card, Modals, and Result Cards when viewport height/width is smaller than card size
//   so custom carved frames & buttons NEVER crop off screen on 844x390 phones or tablets!
export function fitResponsiveUiToViewport() {
  const rootEl = document.getElementById('game-ui-root');
  const inEditorMobile = document.body.classList.contains('wui-dev-mobile');
  const inEditorTablet = document.body.classList.contains('wui-dev-tablet');
  const vw = rootEl?.clientWidth || window.innerWidth;
  const vh = rootEl?.clientHeight || window.innerHeight;
  const isCompactMobile = inEditorMobile || (!document.body.classList.contains('in-web-editor') && (window.innerHeight <= 540 || window.innerWidth <= 960));
  const isCompactTablet = inEditorTablet || (!isCompactMobile && !document.body.classList.contains('in-web-editor') && window.innerWidth <= 1180);

  document.body.classList.toggle('is-mobile-ui', isCompactMobile);
  document.body.classList.toggle('is-tablet-ui', isCompactTablet);

  // 1. Auto-Fit Main Menu Card proportionally inside .menu-overlay
  const overlay = document.querySelector('.menu-overlay:not(.hidden)');
  const shell = overlay?.querySelector('.menu-shell');
  const card = shell?.querySelector('.menu-card');
  if (overlay && shell && card) {
    const pad = isCompactMobile ? 12 : 24;
    const availW = Math.max(200, overlay.clientWidth - pad * 2);
    const availH = Math.max(200, overlay.clientHeight - pad * 2);
    const natW = card.offsetWidth || 410;
    const natH = card.offsetHeight || 520;
    const scale = Math.max(0.38, Math.min(1, availW / natW, availH / natH));
    shell.style.setProperty('--menu-auto-scale', scale.toFixed(4));
  }

  // 2. Auto-Fit Result Card (#hud-gameover-card) if taller than compact mobile viewport
  const goWrap = document.querySelector('#hud-gameover:not(.hidden)');
  const goCard = goWrap?.querySelector('#hud-gameover-card');
  if (goWrap && goCard) {
    const availW = Math.max(220, goWrap.clientWidth - 20);
    const availH = Math.max(200, goWrap.clientHeight - 20);
    const natW = goCard.offsetWidth || 440;
    const natH = goCard.offsetHeight || 360;
    const scale = Math.max(0.45, Math.min(1, availW / natW, availH / natH));
    goCard.style.setProperty('--go-auto-scale', scale.toFixed(4));
  }
}

let _responsiveFitInit = false;
export function initResponsiveUiAutoFit() {
  if (_responsiveFitInit) return;
  _responsiveFitInit = true;
  const run = () => requestAnimationFrame(() => fitResponsiveUiToViewport());
  window.addEventListener('resize', run);
  window.addEventListener('orientationchange', () => setTimeout(run, 120));
  const rootEl = document.getElementById('game-ui-root');
  if (rootEl && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(run);
    ro.observe(rootEl);
  }
  run();
}

// Mobile Landscape Orientation Guard (locks landscape where supported + shows rotate prompt on portrait phones)
export function initMobileLandscapeGuard() {
  if (document.getElementById('mobile-rotate-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'mobile-rotate-overlay';
  overlay.className = 'mobile-rotate-overlay';
  overlay.innerHTML = `
    <div class="mro-card">
      <div class="mro-phone-ico" aria-hidden="true"></div>
      <h3>Rotate to Landscape</h3>
      <p>Please turn your phone sideways for the best 3D Sittuyin experience.<br><span class="mm-text">၃D စစ်တုရင်ကို အကောင်းဆုံးကစားရန် ဖုန်းကို အလျားလိုက်လှည့်ပါ။</span></p>
      <button class="menu-btn primary" id="mro-lock-btn" style="justify-content:center;">Switch to Landscape</button>
    </div>
  `;
  document.body.appendChild(overlay);

  const tryLockLandscape = async () => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } catch {}
  };

  overlay.querySelector('#mro-lock-btn')?.addEventListener('click', () => {
    tryLockLandscape();
  });
}

export function applyGameplayHudStyles(gameplayUI, resolveMediaUrl = null) {
  const root = document.documentElement;
  const st = gameplayUI?.style || {};
  const bgUrl = st.bgImageId ? resolveMediaUrl?.(st.bgImageId) : null;
  const btnNormUrl = st.btnNormalImgId ? resolveMediaUrl?.(st.btnNormalImgId) : null;
  const btnHoverUrl = st.btnHoverImgId ? resolveMediaUrl?.(st.btnHoverImgId) : null;

  root.style.setProperty('--hud-bg', hexToRgba(st.bgColor || '#191919', st.bgOpacity ?? 0.88));
  root.style.setProperty('--hud-blur', `${st.bgBlurPx ?? 14}px`);
  root.style.setProperty('--hud-bg-image', bgUrl ? `url("${bgUrl}")` : 'none');
  root.style.setProperty('--hud-bg-fit', st.bgFit || 'cover');
  root.style.setProperty('--hud-bg-overlay', String(st.bgOverlayOpacity ?? 0.45));
  root.style.setProperty('--hud-border-color', st.borderColor || '#3a3a3a');
  root.style.setProperty('--hud-border-w', `${st.borderWidthPx ?? 1}px`);
  root.style.setProperty('--hud-radius', `${st.borderRadiusPx ?? 16}px`);
  root.style.setProperty('--hud-panel-pad', `${st.panelPaddingPx ?? 12}px`);
  root.style.setProperty('--hud-text-color', st.textColor || '#ededed');
  root.style.setProperty('--hud-font-size', `${st.fontSizePx ?? 13}px`);

  root.style.setProperty('--hud-btn-pad-y', `${st.btnPadY ?? 6}px`);
  root.style.setProperty('--hud-btn-pad-x', `${st.btnPadX ?? 11}px`);
  root.style.setProperty('--hud-btn-radius', `${st.btnRadius ?? 999}px`);
  root.style.setProperty('--hud-btn-border-w', `${st.btnBorderWidth ?? 1}px`);
  root.style.setProperty('--hud-btn-border-color', st.btnBorderColor || '#3a3a3d');
  root.style.setProperty('--hud-btn-bg', st.btnBgColor || '#232325');
  root.style.setProperty('--hud-btn-hover-bg', st.btnHoverBgColor || '#2f2f34');
  root.style.setProperty('--hud-btn-text', st.btnTextColor || '#e4e4e7');
  root.style.setProperty('--hud-btn-hover-text', st.btnHoverTextColor || '#ffffff');
  root.style.setProperty('--hud-btn-img-normal', btnNormUrl ? `url("${btnNormUrl}")` : 'none');
  root.style.setProperty('--hud-btn-img-hover', btnHoverUrl ? `url("${btnHoverUrl}")` : (btnNormUrl ? `url("${btnNormUrl}")` : 'none'));

  document.body.classList.toggle('hud-hide-icons', st.btnShowIcons === false);
  document.body.classList.toggle('hud-has-btn-img', Boolean(btnNormUrl || btnHoverUrl));
}

// Built-in crisp SVG cursor data URLs
function makeGoldPointerCursor(size = 32) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
    <path d="M4 3L25 14.5L15.5 17.5L11.5 27.5L4 3Z" fill="#e0ae53" stroke="#171717" stroke-width="2" stroke-linejoin="round"/>
    <path d="M7.5 7.5L19 14L13.6 15.8L11.2 21.8L7.5 7.5Z" fill="#fff2cf" opacity="0.45"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeDotCrosshairCursor(size = 32) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="10" fill="none" stroke="#ededed" stroke-width="1.6" stroke-dasharray="3 2"/>
    <circle cx="16" cy="16" r="2.6" fill="#e0ae53"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Safely scale any image URL or File to <= 96px PNG data URL (browsers ignore CSS cursors > 128px!)
export async function buildScaledCursorDataUrl(fileOrUrl, sizePx = 32) {
  const size = Math.max(16, Math.min(96, Math.round(sizePx || 32)));
  const isString = typeof fileOrUrl === 'string';
  const url = isString ? fileOrUrl : URL.createObjectURL(fileOrUrl);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = 'anonymous';
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const scale = Math.min(size / img.width, size / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return canvas.toDataURL('image/png');
  } finally {
    if (!isString) URL.revokeObjectURL(url);
  }
}

export function applyCustomCursor(cursorCfg, customDataUrl = null, stageDataUrls = {}) {
  const styleId = 'sittuyin-custom-cursor-style';
  let styleEl = document.getElementById(styleId);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  const preset = cursorCfg?.preset || 'default';
  const size = Math.max(16, Math.min(64, cursorCfg?.sizePx || 32));
  const hx = Math.max(0, Math.min(size - 1, cursorCfg?.hotspotX ?? 4));
  const hy = Math.max(0, Math.min(size - 1, cursorCfg?.hotspotY ?? 4));
  const stages = cursorCfg?.stages || {};

  const rules = [];

  // 1. Base / Default stage cursor
  let baseUrl = null;
  let baseHx = hx;
  let baseHy = hy;
  if (preset === 'gold-pointer') {
    baseUrl = makeGoldPointerCursor(size);
    baseHx = Math.round(size * 0.12);
    baseHy = Math.round(size * 0.10);
  } else if (preset === 'dot-crosshair') {
    baseUrl = makeDotCrosshairCursor(size);
    baseHx = Math.round(size / 2);
    baseHy = Math.round(size / 2);
  } else if (preset === 'custom') {
    baseUrl = stageDataUrls.default || customDataUrl || null;
    if (stages.default) {
      baseHx = Math.max(0, Math.min(size - 1, stages.default.hotspotX ?? hx));
      baseHy = Math.max(0, Math.min(size - 1, stages.default.hotspotY ?? hy));
    }
  }

  if (baseUrl && stages.default?.enabled !== false) {
    rules.push(`
      html, body, #app-root, canvas, .menu-overlay, .hud-overlay {
        cursor: url("${baseUrl}") ${baseHx} ${baseHy}, auto !important;
      }
    `);
  }

  // 2. Pointer / Hover Button & Interactive Element stage cursor
  const ptrUrl = stages.pointer?.enabled ? (stageDataUrls.pointer || null) : null;
  if (ptrUrl) {
    const px = Math.max(0, Math.min(size - 1, stages.pointer.hotspotX ?? 8));
    const py = Math.max(0, Math.min(size - 1, stages.pointer.hotspotY ?? 4));
    rules.push(`
      button, a, select, label, [role="button"], .menu-btn, .menu-mini, .ed-btn, .ed-btn-sm, .hud-chip, .piece-pill, .k-btn, .k-nav-link, .seg-btn, .hier-row {
        cursor: url("${ptrUrl}") ${px} ${py}, pointer !important;
      }
    `);
  } else if (baseUrl && stages.default?.enabled !== false) {
    rules.push(`
      button, a, select, label, .menu-btn, .menu-mini, .ed-btn, .hud-chip, .k-btn, .k-nav-link {
        cursor: url("${baseUrl}") ${baseHx} ${baseHy}, pointer !important;
      }
    `);
  }

  // 3. Grab / Orbit / Draggable stage cursor
  const grabUrl = stages.grab?.enabled ? (stageDataUrls.grab || null) : null;
  if (grabUrl) {
    const gx = Math.max(0, Math.min(size - 1, stages.grab.hotspotX ?? Math.round(size / 2)));
    const gy = Math.max(0, Math.min(size - 1, stages.grab.hotspotY ?? Math.round(size / 2)));
    rules.push(`
      canvas, .stage-canvas-wrap, .panel-resizer, .hud-movelog-resizer, .menu-banner-wrap[data-ui-edit="banner"] {
        cursor: url("${grabUrl}") ${gx} ${gy}, grab !important;
      }
    `);
  }

  // 4. Grabbing / Mouse-Down Active stage cursor
  const grabbingUrl = stages.grabbing?.enabled ? (stageDataUrls.grabbing || null) : null;
  if (grabbingUrl) {
    const ax = Math.max(0, Math.min(size - 1, stages.grabbing.hotspotX ?? Math.round(size / 2)));
    const ay = Math.max(0, Math.min(size - 1, stages.grabbing.hotspotY ?? Math.round(size / 2)));
    rules.push(`
      body:active, #app-root:active, canvas:active, button:active, a:active, .menu-btn:active, .hud-chip:active {
        cursor: url("${grabbingUrl}") ${ax} ${ay}, grabbing !important;
      }
    `);
  }

  styleEl.textContent = rules.join('\n');
}
