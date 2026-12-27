// Customizable Loading Screen Renderer (Code Animation Presets, Custom HTML/CSS Code, or Uploaded GIF/Image)

function hexToRgba(hex, alpha = 0.96) {
  const clean = (hex || '#141414').replace('#', '');
  if (clean.length !== 6) return `rgba(20, 20, 20, ${alpha})`;
  const num = parseInt(clean, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

export const LOADING_CODE_PRESETS = [
  { id: 'gold-progress', label: 'White Bar + Gold Gradient' },
  { id: 'ring-spinner',  label: 'Minimal Ring' },
  { id: 'pulse-dots',    label: 'Pulse Dots' },
  { id: 'bar-sweep',     label: 'Progress Sweep' },
  { id: 'orbit-dual',    label: 'Dual Orbit' },
  { id: 'custom-code',   label: 'Custom HTML/CSS' }
];

export function setLoadingOverlayProgress(el, pct) {
  if (!el) return;
  const fill = el.querySelector('[data-ldr-fill]');
  if (!fill) return;
  const clamped = Math.max(4, Math.min(100, Math.round(pct)));
  fill.classList.add('is-determinate');
  fill.style.width = `${clamped}%`;
}

export function renderLoadingOverlayContent(el, loadingCfg, gifUrl = null, bgImageUrl = null) {
  const cfg = {
    mode: 'code',
    codePreset: 'gold-progress',
    customHtml: '<div class="custom-loader-ring"></div>',
    customCss: '',
    text: 'Loading Sittuyin',
    showText: true,
    sizePx: 48,
    bgColor: '#141414',
    bgOpacity: 0.96,
    bgImageId: null,
    bgFit: 'cover',
    bgImageOverlayOpacity: 0.45,
    barTrackColor: '#ffffff',
    barTrackOpacity: 0.94,
    barFillStart: '#9c6a17',
    barFillMid: '#ffe699',
    barFillEnd: '#e0ae53',
    barWidthPx: 260,
    barHeightPx: 9,
    accentColor: '#e0ae53',
    textColor: '#f4e4be',
    ...(loadingCfg || {})
  };

  const bgRgba = hexToRgba(cfg.bgColor, cfg.bgOpacity ?? 0.96);
  if (bgImageUrl) {
    const ov = Math.max(0, Math.min(0.95, Number(cfg.bgImageOverlayOpacity ?? 0.45)));
    el.style.backgroundColor = cfg.bgColor || '#141414';
    el.style.backgroundImage = `linear-gradient(180deg, rgba(12, 12, 14, ${ov}), rgba(12, 12, 14, ${ov})), url("${bgImageUrl}")`;
    el.style.backgroundSize = `100% 100%, ${cfg.bgFit === 'contain' ? 'contain' : 'cover'}`;
    el.style.backgroundPosition = 'center';
    el.style.backgroundRepeat = 'no-repeat';
  } else {
    el.style.backgroundImage = 'none';
    el.style.background = bgRgba;
  }

  el.style.setProperty('--ldr-accent', cfg.accentColor || '#e0ae53');
  el.style.setProperty('--ldr-text', cfg.textColor || '#f4e4be');
  el.style.setProperty('--ldr-size', `${Math.max(20, Math.min(240, cfg.sizePx || 48))}px`);
  el.style.setProperty('--ldr-bar-track', hexToRgba(cfg.barTrackColor || '#ffffff', cfg.barTrackOpacity ?? 0.94));
  el.style.setProperty('--ldr-bar-fill-start', cfg.barFillStart || '#9c6a17');
  el.style.setProperty('--ldr-bar-fill-mid', cfg.barFillMid || '#ffe699');
  el.style.setProperty('--ldr-bar-fill-end', cfg.barFillEnd || '#e0ae53');
  el.style.setProperty('--ldr-bar-w', `${Math.max(120, Math.min(560, cfg.barWidthPx || 260))}px`);
  el.style.setProperty('--ldr-bar-h', `${Math.max(4, Math.min(28, cfg.barHeightPx || 9))}px`);

  // Inject custom CSS if using custom-code mode
  const styleId = 'sittuyin-custom-loader-style';
  let styleEl = document.getElementById(styleId);
  if (cfg.mode === 'code' && cfg.codePreset === 'custom-code' && cfg.customCss) {
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = cfg.customCss;
  } else if (styleEl) {
    styleEl.textContent = '';
  }

  let visualHtml = '';
  if (cfg.mode === 'gif' && gifUrl) {
    visualHtml = `<img class="ldr-gif-img" src="${gifUrl}" alt="Loading Sittuyin" />`;
  } else if (cfg.mode === 'gif' && !gifUrl) {
    visualHtml = `<div class="ldr-gif-placeholder">Upload GIF / Image</div>`;
  } else if (cfg.codePreset === 'ring-spinner') {
    visualHtml = `<div class="ldr-ring"></div>`;
  } else if (cfg.codePreset === 'pulse-dots') {
    visualHtml = `<div class="ldr-dots"><span></span><span></span><span></span></div>`;
  } else if (cfg.codePreset === 'bar-sweep') {
    visualHtml = `<div class="ldr-bar"><div class="ldr-bar-fill"></div></div>`;
  } else if (cfg.codePreset === 'orbit-dual') {
    visualHtml = `<div class="ldr-orbit"></div>`;
  } else if (cfg.codePreset === 'custom-code') {
    visualHtml = `<div class="ldr-custom-slot">${cfg.customHtml || ''}</div>`;
  } else {
    visualHtml = `<div class="ldr-gold-track"><div class="ldr-gold-fill" data-ldr-fill></div></div>`;
  }

  const labelText = (cfg.text ?? 'Loading Sittuyin').trim();
  const textHtml = cfg.showText !== false && labelText
    ? `<div class="ldr-label">${labelText}</div>`
    : '';

  el.innerHTML = `
    <div class="ldr-stack">
      ${visualHtml}
      ${textHtml}
    </div>
  `;
}
