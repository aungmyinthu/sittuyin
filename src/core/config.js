// Core metric constants, defaults, themes, per-player shader/color presets, whole GLB model presets, lighting, capture & graphics tiers

export const METRIC = {
  SQUARE_SIZE: 0.05,       // 5.0 cm
  GRID_SIZE: 0.40,         // 40.0 cm (8x8)
  BORDER_WIDTH: 0.04,      // 4.0 cm per side
  BOARD_SIZE: 0.48,        // 48.0 cm total
  BOARD_THICKNESS: 0.028,  // 2.8 cm teak slab
  TRAY_WIDTH: 0.092,       // 9.2 cm side board width
  TRAY_LENGTH: 0.44,       // 44.0 cm side board length
  TRAY_THICKNESS: 0.016,   // 1.6 cm side board height
  PIECES: {
    K: { id: 'K', nameEn: 'King',     nameMm: 'မင်းကြီး',  codeMm: 'မင်းကြီး', qty: 1, height: 0.095, baseDia: 0.036 },
    G: { id: 'G', nameEn: 'General',  nameMm: 'စစ်ကဲ',    codeMm: 'စစ်ကဲ',   qty: 1, height: 0.082, baseDia: 0.034 },
    E: { id: 'E', nameEn: 'Elephant', nameMm: 'ဆင်',     codeMm: 'ဆင်',    qty: 2, height: 0.072, baseDia: 0.034 },
    H: { id: 'H', nameEn: 'Horse',    nameMm: 'မြင်း',    codeMm: 'မြင်း',   qty: 2, height: 0.070, baseDia: 0.032 },
    R: { id: 'R', nameEn: 'Chariot',  nameMm: 'ရထား',   codeMm: 'ရထား',  qty: 2, height: 0.065, baseDia: 0.032 },
    P: { id: 'P', nameEn: 'Pawn',     nameMm: 'နယ်',     codeMm: 'နယ်',    qty: 8, height: 0.045, baseDia: 0.026 }
  }
};

// Whole-Preset 3D Model Sets (selectable by players & extendable with custom GLB sets)
export const MODEL_SET_PRESETS = {
  'heritage-konbaung': {
    id: 'heritage-konbaung',
    name: 'Heritage Konbaung',
    nameMm: 'ကုန်းဘောင်ရိုးရာပုံစံ',
    desc: 'Classic turned Burmese teak silhouettes with Pyatthat spire & tusked war elephant.',
    style: 'heritage',
    customGlb: false
  },
  'royal-pagoda': {
    id: 'royal-pagoda',
    name: 'Royal Pagoda Spire',
    nameMm: 'ရွှေနန်းတော်စေတီပုံစံ',
    desc: 'Taller ceremonial multi-tiered Konbaung crowns, stepped plinths & ornate borders.',
    style: 'pagoda',
    customGlb: false
  },
  'modern-sculpted': {
    id: 'modern-sculpted',
    name: 'Modern Sculpted',
    nameMm: 'ခေတ်မီကျစ်လျစ်ပုံစံ',
    desc: 'Clean faceted architectural low-poly silhouettes for high-clarity competitive play.',
    style: 'modern',
    customGlb: false
  }
};

// Per-Player Shader Presets: Wooden, Metal, Marble, Stone
export const PLAYER_SHADER_PRESETS = {
  wooden: {
    id: 'wooden',
    label: 'Wooden (Lacquer)',
    labelMm: 'သစ်သားယွန်းထည်',
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.78,
    clearcoatRoughness: 0.16,
    normalScale: 0.75,
    bumpScale: 0.0014,
    emissiveIntensity: 0.03
  },
  metal: {
    id: 'metal',
    label: 'Metal (Cast Alloy)',
    labelMm: 'သတ္တုရွှေကြေး',
    roughness: 0.24,
    metalness: 0.90,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    normalScale: 0.45,
    bumpScale: 0.0008,
    emissiveIntensity: 0.04
  },
  marble: {
    id: 'marble',
    label: 'Marble (Polished)',
    labelMm: 'ကျောက်ဖြူစကျင်',
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    normalScale: 0.35,
    bumpScale: 0.0006,
    emissiveIntensity: 0.02
  },
  stone: {
    id: 'stone',
    label: 'Stone (Carved)',
    labelMm: 'ထွင်းထုကျောက်သား',
    roughness: 0.82,
    metalness: 0.02,
    clearcoat: 0.04,
    clearcoatRoughness: 0.75,
    normalScale: 1.45,
    bumpScale: 0.0032,
    emissiveIntensity: 0.0
  }
};

// Per-Player Color Swatch Presets (either player can pick any color + shader!)
export const PLAYER_COLOR_PRESETS = [
  { id: 'burmese-crimson', label: 'Burmese Crimson', hex: '#9c2020' },
  { id: 'ebony-lacquer',   label: 'Ebony Lacquer',   hex: '#221e1b' },
  { id: 'royal-gold',      label: 'Royal Gold',      hex: '#cfa144' },
  { id: 'ivory-marble',    label: 'Ivory Cream',     hex: '#e5dac3' },
  { id: 'imperial-jade',   label: 'Burmese Jade',    hex: '#2d7a59' },
  { id: 'antique-bronze',  label: 'Antique Bronze',  hex: '#8c6239' },
  { id: 'sapphire-ink',    label: 'Royal Sapphire',  hex: '#274c78' },
  { id: 'obsidian-slate',  label: 'Basalt Slate',    hex: '#474c57' },
  { id: 'rose-copper',     label: 'Rose Copper',     hex: '#b86852' },
  { id: 'sandstone',       label: 'Bagan Sandstone', hex: '#c29b70' }
];

export const GRAPHICS_PRESETS = {
  LOW: {
    id: 'LOW',
    label: 'LOW',
    maxDpr: 1.15,
    shadows: true,
    shadowMapSize: 512,
    shadowType: 'basic',
    antialias: true,
    toneMappingExposure: 1.06,
    useClearcoat: false,
    useEnvMap: true,
    textureScale: 0.65
  },
  MID: {
    id: 'MID',
    label: 'MID',
    maxDpr: 1.25,
    shadows: true,
    shadowMapSize: 1024,
    shadowType: 'pcf',
    antialias: true,
    toneMappingExposure: 1.08,
    useClearcoat: false,
    useEnvMap: true,
    textureScale: 0.75
  },
  HIGH: {
    id: 'HIGH',
    label: 'HIGH',
    maxDpr: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    shadowType: 'pcfsoft',
    antialias: true,
    toneMappingExposure: 1.12,
    useClearcoat: true,
    useEnvMap: true,
    textureScale: 1.0
  }
};

export const THEME_PRESETS = {
  'teak-lacquer': {
    id: 'teak-lacquer',
    name: 'Classic Teak & Lacquer',
    nameMm: 'ရိုးရာကျွန်းနှင့် ယွန်းထည်',
    boardBase: '#6b4326',
    boardDark: '#472a15',
    boardBorder: '#3b2110',
    goldInlay: '#d4a64a',
    kanoteColor: '#c9983e',
    redDefault:   { shader: 'wooden', color: '#9c2020' },
    blackDefault: { shader: 'wooden', color: '#221e1b' },
    boardPbr: { roughness: 0.52, metalness: 0.04, clearcoat: 0.35, clearcoatRoughness: 0.28, normalScale: 1.1, bumpScale: 0.0025 }
  },
  'royal-gold': {
    id: 'royal-gold',
    name: 'Royal Gold & Ivory',
    nameMm: 'ရွှေနန်းတော်နှင့် ဆင်စွယ်',
    boardBase: '#5c3a1e',
    boardDark: '#38210f',
    boardBorder: '#2a1609',
    goldInlay: '#f0c85b',
    kanoteColor: '#e6ba4c',
    redDefault:   { shader: 'metal',  color: '#cfa144' },
    blackDefault: { shader: 'marble', color: '#e5dac3' },
    boardPbr: { roughness: 0.44, metalness: 0.08, clearcoat: 0.48, clearcoatRoughness: 0.22, normalScale: 1.2, bumpScale: 0.003 }
  },
  'dark-obsidian': {
    id: 'dark-obsidian',
    name: 'Dark Obsidian',
    nameMm: 'ကျောက်နက်ရောင်',
    boardBase: '#23262b',
    boardDark: '#16181c',
    boardBorder: '#121316',
    goldInlay: '#b89448',
    kanoteColor: '#94783c',
    redDefault:   { shader: 'marble', color: '#9c2020' },
    blackDefault: { shader: 'metal',  color: '#474c57' },
    boardPbr: { roughness: 0.36, metalness: 0.18, clearcoat: 0.55, clearcoatRoughness: 0.18, normalScale: 0.9, bumpScale: 0.002 }
  },
  'minimalist-matte': {
    id: 'minimalist-matte',
    name: 'Bagan Sandstone',
    nameMm: 'ပုဂံကျောက်သားဒီဇိုင်း',
    boardBase: '#a88b68',
    boardDark: '#876d4f',
    boardBorder: '#6e573e',
    goldInlay: '#52402c',
    kanoteColor: '#695238',
    redDefault:   { shader: 'stone', color: '#b86852' },
    blackDefault: { shader: 'stone', color: '#474c57' },
    boardPbr: { roughness: 0.78, metalness: 0.0, clearcoat: 0.0, clearcoatRoughness: 0.8, normalScale: 0.6, bumpScale: 0.0012 }
  }
};

export const LIGHTING_PRESETS = {
  'studio-heritage': {
    id: 'studio-heritage',
    label: 'Studio Heritage',
    bgColor: '#141414',
    hdri: { exposure: 1.08, blur: 0.15, yaw: 35, pitch: 0, bgVisible: false },
    key:     { enabled: true, type: 'directional', castShadow: true, color: '#fff1db', intensity: 2.4, azimuthDeg: 47, elevationDeg: 49, distance: 0.95, angleDeg: 46, penumbra: 0.55, pos: [0.45, 0.72, 0.42], target: [0, 0, 0], shadowSoftness: 2.5, shadowBias: -0.0004 },
    fill:    { enabled: true, type: 'directional', castShadow: false, color: '#b7cff5', intensity: 0.85, azimuthDeg: 298, elevationDeg: 35, distance: 0.72, angleDeg: 58, penumbra: 0.70, pos: [-0.52, 0.42, 0.28], target: [0, 0, 0], shadowSoftness: 2.0, shadowBias: -0.0005 },
    rim:     { enabled: true, type: 'directional', castShadow: false, color: '#ffd394', intensity: 1.15, azimuthDeg: 194, elevationDeg: 40, distance: 0.78, angleDeg: 50, penumbra: 0.65, pos: [-0.15, 0.50, -0.58], target: [0, 0, 0], shadowSoftness: 2.0, shadowBias: -0.0005 },
    ambient: { enabled: true, skyColor: '#f7e9d7', groundColor: '#2b1e14', intensity: 0.55 }
  },
  'warm-candlelight': {
    id: 'warm-candlelight',
    label: 'Warm Candlelight',
    bgColor: '#110d0a',
    hdri: { exposure: 0.82, blur: 0.28, yaw: 110, pitch: 0, bgVisible: false },
    key:     { enabled: true, type: 'spot', castShadow: true, color: '#ffae5c', intensity: 3.4, azimuthDeg: 46, elevationDeg: 43, distance: 0.68, angleDeg: 48, penumbra: 0.78, pos: [0.36, 0.46, 0.34], target: [0, 0, 0], shadowSoftness: 3.5, shadowBias: -0.0004 },
    fill:    { enabled: true, type: 'directional', castShadow: false, color: '#6b4a33', intensity: 0.55, azimuthDeg: 299, elevationDeg: 32, distance: 0.60, angleDeg: 60, penumbra: 0.75, pos: [-0.45, 0.32, 0.25], target: [0, 0, 0], shadowSoftness: 2.0, shadowBias: -0.0005 },
    rim:     { enabled: true, type: 'spot', castShadow: false, color: '#ff8a3d', intensity: 1.65, azimuthDeg: 201, elevationDeg: 34, distance: 0.68, angleDeg: 44, penumbra: 0.72, pos: [-0.20, 0.38, -0.52], target: [0, 0, 0], shadowSoftness: 2.0, shadowBias: -0.0005 },
    ambient: { enabled: true, skyColor: '#7a4b2a', groundColor: '#170d06', intensity: 0.42 }
  },
  'neutral-flat': {
    id: 'neutral-flat',
    label: 'Neutral Flat',
    bgColor: '#1c1d20',
    hdri: { exposure: 1.0, blur: 0.0, yaw: 0, pitch: 0, bgVisible: false },
    key:     { enabled: true, type: 'directional', castShadow: true, color: '#ffffff', intensity: 1.75, azimuthDeg: 45, elevationDeg: 60, distance: 0.98, angleDeg: 55, penumbra: 0.5, pos: [0.35, 0.85, 0.35], target: [0, 0, 0], shadowSoftness: 1.5, shadowBias: -0.0003 },
    fill:    { enabled: true, type: 'directional', castShadow: false, color: '#e8eef5', intensity: 1.15, azimuthDeg: 241, elevationDeg: 52, distance: 0.82, angleDeg: 60, penumbra: 0.6, pos: [-0.45, 0.65, -0.25], target: [0, 0, 0], shadowSoftness: 1.5, shadowBias: -0.0005 },
    rim:     { enabled: false, type: 'directional', castShadow: false, color: '#ffffff', intensity: 0.5, azimuthDeg: 180, elevationDeg: 45, distance: 0.78, angleDeg: 50, penumbra: 0.6, pos: [0.0, 0.55, -0.55], target: [0, 0, 0], shadowSoftness: 1.5, shadowBias: -0.0005 },
    ambient: { enabled: true, skyColor: '#ffffff', groundColor: '#4a4a4a', intensity: 0.85 }
  }
};

// Smooth, weighty, gravity-reactive Capture & Move Motion Presets
export const CAPTURE_PRESETS = {
  'slide-off': {
    id: 'slide-off',
    label: 'Classic Slide-Off (Smooth)',
    moveDurationMs: 620,
    attackDurationMs: 760,
    arcHeightCm: 3.0,
    impactDelayMs: 470,
    knockbackDistCm: 6.5,
    tiltAngleDeg: 22,
    easing: 'easeInOutQuint',
    gravityStrength: 1.15,
    pieceWeightKg: 1.6,
    bounceHeightMm: 3.5,
    bounceCount: 2,
    settleWobbleDeg: 2.2
  },
  'heritage-knockback': {
    id: 'heritage-knockback',
    label: 'Heritage Metal Weight (Bounce)',
    moveDurationMs: 660,
    attackDurationMs: 840,
    arcHeightCm: 4.2,
    impactDelayMs: 520,
    knockbackDistCm: 8.5,
    tiltAngleDeg: 86,
    easing: 'easeInOutQuart',
    gravityStrength: 1.35,
    pieceWeightKg: 2.1,
    bounceHeightMm: 4.5,
    bounceCount: 2,
    settleWobbleDeg: 2.8
  },
  'high-arc': {
    id: 'high-arc',
    label: 'High-Arc Heavy Cast (Cinematic)',
    moveDurationMs: 740,
    attackDurationMs: 960,
    arcHeightCm: 9.8,
    impactDelayMs: 650,
    knockbackDistCm: 10.5,
    tiltAngleDeg: 74,
    easing: 'easeInOutCubic',
    gravityStrength: 1.6,
    pieceWeightKg: 2.8,
    bounceHeightMm: 6.0,
    bounceCount: 2,
    settleWobbleDeg: 3.6
  },
  'instant': {
    id: 'instant',
    label: 'Swift Competitive',
    moveDurationMs: 320,
    attackDurationMs: 360,
    arcHeightCm: 1.6,
    impactDelayMs: 200,
    knockbackDistCm: 3.0,
    tiltAngleDeg: 10,
    easing: 'easeOutQuart',
    gravityStrength: 1.4,
    pieceWeightKg: 1.2,
    bounceHeightMm: 2.0,
    bounceCount: 1,
    settleWobbleDeg: 1.2
  }
};

export const CAMERA_PRESETS = {
  perspective3d: {
    id: 'perspective3d',
    label: '3D View',
    ortho: false,
    fov: 38,
    pos: [0.0, 0.44, 0.46],
    target: [0, 0.01, 0]
  },
  topDown2d: {
    id: 'topDown2d',
    label: '2D Top-Down',
    ortho: true,
    fov: 35,
    pos: [0.0, 0.72, 0.0001],
    target: [0, 0, 0]
  },
  playerRed: {
    id: 'playerRed',
    label: 'Red View',
    ortho: false,
    fov: 38,
    pos: [0.0, 0.40, 0.44],
    target: [0, 0.01, -0.01]
  },
  playerBlack: {
    id: 'playerBlack',
    label: 'Black View',
    ortho: false,
    fov: 38,
    pos: [0.0, 0.40, -0.44],
    target: [0, 0.01, 0.01]
  },
  eyeLevel: {
    id: 'eyeLevel',
    label: 'Eye-Level',
    ortho: false,
    fov: 34,
    pos: [0.22, 0.14, 0.42],
    target: [0, 0.04, 0]
  },
  mobileRed: {
    id: 'mobileRed',
    label: 'Mobile Default (P1)',
    ortho: false,
    fov: 42,
    pos: [0.0, 0.46, 0.36],
    target: [0, 0.01, -0.01]
  },
  mobileBlack: {
    id: 'mobileBlack',
    label: 'Mobile Default (P2)',
    ortho: false,
    fov: 42,
    pos: [0.0, 0.46, -0.36],
    target: [0, 0.01, 0.01]
  }
};

export function createDefaultPbrBlock(overrides = {}) {
  return {
    shaderPreset: 'wooden',
    color: '#ffffff',
    tintIntensity: 0.75,
    hueShiftDeg: 0,
    saturation: 1.0,
    brightness: 1.0,
    masterMode: 'tint-preserve', // 'tint-preserve' (keep GLB textures + Hue/Tint/Finish) | 'full-replace'
    overwriteGlbMaterials: false,
    uvTileU: 1.0,
    uvTileV: 1.0,
    uvOffsetX: 0.0,
    uvOffsetY: 0.0,
    uvRotationDeg: 0.0,
    uvWrap: 'repeat', // 'repeat' | 'mirror' | 'clamp'
    roughness: 0.5,
    metalness: 0.05,
    normalScale: 0.85,
    bumpScale: 0.0018,
    aoIntensity: 1.0,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    emissive: '#000000',
    emissiveIntensity: 0.0,
    ...overrides
  };
}

export function createDefaultConfig() {
  return {
    version: '1.1.0',
    theme: 'teak-lacquer',
    modelPreset: 'heritage-konbaung',
    presetSplitSides: {},
    deletedPresets: [],
    graphics: 'MID',
    showSuggestionRings: true,
    cameraPreset: 'perspective3d',
    menuSpinSpeed: 0.45, // -2.0 .. +2.0 (0 = stopped)
    menuUI: {
      titleText: 'SITTUYIN',
      titleMmText: 'စစ်တုရင်',
      useBannerImage: true,
      bannerWidthPct: 100,
      bannerHeightPx: 92,
      bannerOffsetX: 0,
      bannerOffsetY: 0,
      bannerRadiusPx: 0,
      bannerMarginBottomPx: 14,
      bannerFit: 'contain',
      labels: {
        pve: 'Play vs AI',
        pvp: 'Multiplayer PvP',
        training: 'Training & Formations',
        codex: '3D Piece Codex',
        strategy: 'Burmese Strategy',
        theme: 'Shaders & Theme',
        guide: 'Quick Rules',
        stats: 'Stats',
        editor: '3D Studio Editor',
        webEditor: 'Web & UI Editor'
      },
      visibleItems: {
        pve: true,
        pvp: true,
        training: true,
        codex: true,
        strategy: true,
        theme: true,
        guide: true,
        stats: true
      },
      buttonImageMode: 'bg-cover', // 'bg-cover' | 'icon-left' | 'image-only'
      menuBgFit: 'cover',          // 'cover' | 'contain'
      menuBgOverlayOpacity: 0.35,
      borderWidthPx: 1,
      mediaRefs: {
        titleBanner: null,
        menuBg: null,
        winBanner: null,
        loseBanner: null,
        drawBanner: null,
        loadingGif: null
      },
      buttonStyles: {}, // { [key]: { showIcon, iconName, padY, padX, radius, borderWidth, fontSize, fontWeight, hoverEffect, normal:{bg,bgOpacity,text,border,imgId}, hover:{bg,bgOpacity,text,border,imgId}, active:{bg,bgOpacity,text,border,imgId} } }
      googleFont: 'Inter',
      titleFont: 'Cinzel',
      bodyFont: 'Inter',
      fontSizePx: 13.5,
      titleSizePx: 28,
      fontWeight: 500,
      fontStyle: 'normal',       // 'normal' | 'italic'
      textDecoration: 'none',    // 'none' | 'underline' | 'overline' | 'line-through'
      letterSpacingPx: 0,
      textAlign: 'left',
      textTransform: 'none',
      textColor: '#ededed',
      textShadowEnabled: true,
      textShadowColor: '#000000',
      textShadowOpacity: 0.78,
      textShadowX: 0,
      textShadowY: 1,
      textShadowBlur: 4,
      boxWidthPx: 410,
      boxHeightPx: 0,           // 0 = auto, or explicit min-height (px)
      cardPosX: 'left',         // 'left' | 'center' | 'right'
      cardPosY: 'center',       // 'top' | 'center' | 'bottom'
      cardEdgePadPx: 32,
      cardOffsetXPx: 0,
      cardOffsetYPx: 0,
      boxPaddingPx: 24,
      boxPadTopPx: 24,
      boxPadBottomPx: 24,
      boxPadLeftPx: 24,
      boxPadRightPx: 24,
      boxJustify: 'flex-start', // 'flex-start' | 'center' | 'space-between' | 'flex-end'
      btnGroupWidthPct: 100,
      btnGroupPadY: 0,
      btnGroupPadX: 0,
      btnGroupGapPx: 8,
      btnGroupOffsetY: 0,
      btnPaddingPx: 12,
      btnPaddingXPx: 15,
      borderRadiusPx: 16,
      overallRadiusPx: 16,
      bgColor: '#1c1c1c',
      bgOpacity: 0.90,
      bgBlurPx: 14,
      borderColor: '#3a3a3a',
      modalStyle: {
        bgColor: '#191919',
        bgOpacity: 0.94,
        bgBlurPx: 16,
        bgImageId: null,
        bgFit: 'cover',            // 'cover' | 'contain' | 'fill'
        bgOverlayOpacity: 0.48,
        borderColor: '#3a3a3a',
        borderWidthPx: 1,
        borderRadiusPx: 16,
        headerTextColor: '#f4f4f5',
        labelColor: '#b4b4bc',
        textColor: '#ededed',
        widthPx: 460,
        wideWidthPx: 680,
        padTopPx: 16,
        padBottomPx: 16,
        padLeftPx: 16,
        padRightPx: 16,
        // Primary Action Buttons inside Modals (Start Match, Create Invite Room, etc.)
        btnNormalImgId: null,
        btnHoverImgId: null,
        btnImgFit: 'fill',         // 'fill' | 'cover' | 'contain'
        btnBgColor: '#e5e5e5',
        btnTextColor: '#171717',
        btnBorderColor: '#ffffff',
        btnBorderWidthPx: 0,
        btnHoverBgColor: '#f5f5f5',
        btnHoverTextColor: '#111111',
        btnHoverBorderColor: '#e0ae53',
        btnRadiusPx: 12,
        btnPadY: 12,
        btnPadX: 16,
        btnFontSizePx: 14,
        btnShowIcons: true,
        btnTextShadowEnabled: false,
        btnTextShadowColor: '#000000',
        btnTextShadowOpacity: 0.72,
        btnTextShadowX: 0,
        btnTextShadowY: 1,
        btnTextShadowBlur: 4,
        resetBtnBgColor: '#3b1c1e',
        resetBtnHoverBgColor: '#5c2427',
        resetBtnTextColor: '#fca5a5',
        resetBtnHoverTextColor: '#ffffff',
        resetBtnBorderEnabled: true,
        resetBtnBorderColor: '#ef4444',
        // Segmented Tabs inside Modals (Easy/Medium/Hard, Quick Classic/Free Setup)
        segActiveImgId: null,
        segImgFit: 'fill',
        segBgColor: '#1e1e21',
        segTextColor: '#a8a8b2',
        segActiveBgColor: '#3a3a42',
        segActiveTextColor: '#f2c86b',
        segBorderColor: '#38383f',
        segActiveBorderColor: '#e0ae53',
        segRadiusPx: 8,
        segPadY: 7,
        // Inputs & Select Dropdowns (Player 1 Formation, Room Code)
        fieldBgColor: '#1b1b1e',
        fieldTextColor: '#ededed',
        fieldBorderColor: '#3a3a42',
        fieldRadiusPx: 8,
        fieldPadY: 8,
        // Inner Cards (Konbong/Bagan, Drill Cards, Stats Pills, Player Boxes)
        cardBgImgId: null,
        cardBgOverlayOpacity: 0.45,
        cardBgColor: '#202022',
        cardHoverBgColor: '#28282b',
        cardBorderColor: '#34343a',
        cardActiveBorderColor: '#e0ae53',
        cardRadiusPx: 12
      },
      resultPopup: {
        cardWidthPx: 440,
        cardHeightPx: 0,           // 0 = Auto, or explicit min-height (px)
        cardJustify: 'center',     // 'flex-start' | 'center' | 'space-between' | 'flex-end'
        cardBgColor: '#191919',
        cardBgOpacity: 0.94,
        cardBgBlurPx: 16,
        cardBgImgId: null,
        winCardBgImgId: null,
        loseCardBgImgId: null,
        drawCardBgImgId: null,
        winCardBgColor: '#1c1814',
        loseCardBgColor: '#1d1414',
        drawCardBgColor: '#181a1e',
        winCardBorderColor: '#cfa046',
        loseCardBorderColor: '#b94a4a',
        drawCardBorderColor: '#6b7280',
        cardBgFit: 'cover',
        cardBgOverlayOpacity: 0.45,
        cardBgGradientPreset: 'solid', // 'solid' | 'bottom-dark' | 'top-dark' | 'center-band' | 'left-dark' | 'right-dark' | 'diag-br' | 'diag-bl' | 'vignette'
        cardBgGradientAngle: 180,
        cardBorderColor: '#3a3a3a',
        cardBorderWidthPx: 1,
        cardRadiusPx: 18,
        padTopPx: 22,
        padBottomPx: 22,
        padLeftPx: 22,
        padRightPx: 22,
        showBanner: true,
        bannerHeightPx: 170,
        bannerFit: 'cover',
        bannerRadiusPx: 12,
        bannerOffsetY: 0,
        titleSizePx: 22,
        titleShadowEnabled: true,
        titleShadowColor: '#000000',
        titleShadowBlur: 6,
        winTitle: 'VICTORY • အနိုင်ရသည်',
        winTitleColor: '#f6d58b',
        winSub: 'Checkmate! You locked the opponent King.',
        loseTitle: 'DEFEAT • ရှုံးနိမ့်သည်',
        loseTitleColor: '#fca5a5',
        loseSub: 'Your King was locked. Challenge again for a rematch!',
        drawTitle: 'DRAW • သရေကျသည်',
        drawTitleColor: '#e4e4e7',
        drawSub: 'Match ended in a draw (သရေကျသည်).',
        subSizePx: 13,
        subColor: '#d6cfc2',
        winSubColor: '#f3e5c3',
        loseSubColor: '#e6c5c5',
        drawSubColor: '#d4d4d8',
        rematchLabel: 'Rematch',
        exitLabel: 'Exit',
        btnNormalImgId: null,
        btnHoverImgId: null,
        btnImgFit: 'fill',
        btnPrimaryBg: '#e0ae53',
        btnPrimaryText: '#171717',
        btnSecondaryBg: '#27272a',
        btnSecondaryText: '#ededed',
        btnRadiusPx: 12,
        btnPadY: 11,
        btnPadX: 16
      }
    },
    loadingUI: {
      mode: 'code',               // 'code' | 'gif'
      codePreset: 'gold-progress', // 'gold-progress' | 'ring-spinner' | 'pulse-dots' | 'bar-sweep' | 'orbit-dual' | 'custom-code'
      customHtml: '<div class="custom-loader-ring"></div>',
      customCss: '.custom-loader-ring { width: 44px; height: 44px; border: 3px solid rgba(255,255,255,0.16); border-top-color: #e5e5e5; border-radius: 50%; animation: sittuyin-spin 0.8s linear infinite; }',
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
      textColor: '#f4e4be'
    },
    codexUI: {
      brandName: 'Sittuyin 3D',
      brandSub: 'မြန်မာ့စစ်တုရင် လမ်းညွှန်',
      brandBadge: '3D',
      playBtnText: 'Play 3D Sittuyin',
      charactersTitle: 'Chess Characters · စစ်တုရင် အကောင်များ',
      strategyTitle: 'Famous Burmese Chess Strategies · နာမည်ကြီး မြန်မာ့စစ်တုရင် နည်းဗျူဟာများ',
      showSidebar: true,
      showSidebarRule: true,
      showPlayCta: true,
      sidebarWidthPx: 264,
      sidebarPaddingPx: 18,
      sidebarTextColor: '#ededed',
      sidebarActiveBg: '#2b2b2e',
      sidebarActiveText: '#ffffff',
      sidebarBorderColor: '#303030',
      sidebarBgOverlayOpacity: 0.55,
      ctaBgColor: '#e5e5e5',
      ctaTextColor: '#171717',
      ctaRadiusPx: 999,
      navCharsTitle: 'Chess Characters (အကောင်များ)',
      navStratTitle: 'Burmese Strategy (နည်းဗျူဟာ)',
      showCharactersSection: true,
      showStrategySection: true,
      canvasBgColor: '#191919',
      canvasBgImageId: null,
      canvasBgOverlayOpacity: 0.45,
      sidebarBgColor: '#171717',
      sidebarBgImageId: null,
      cardBgColor: '#1c1c1c',
      cardBgImageId: null,
      cardBorderColor: '#303030',
      cardBorderWidthPx: 1,
      cardRadiusPx: 16,
      textColor: '#ededed',
      accentGold: '#e0ae53',
      accentEmerald: '#34d399',
      pieceOverrides: {},
      strategyOverrides: {}
    },
    cursor: {
      preset: 'default', // 'default' | 'gold-pointer' | 'dot-crosshair' | 'custom'
      sizePx: 32,
      hotspotX: 4,
      hotspotY: 4,
      stages: {
        default:  { enabled: true,  imgId: null, hotspotX: 4,  hotspotY: 4 },
        pointer:  { enabled: false, imgId: null, hotspotX: 8,  hotspotY: 4 },
        grab:     { enabled: false, imgId: null, hotspotX: 16, hotspotY: 16 },
        grabbing: { enabled: false, imgId: null, hotspotX: 16, hotspotY: 16 }
      }
    },
    presetNameOverrides: {}, // { [presetId]: customDisplayName }
    music: {
      enabled: true,
      source: 'files', // 'files' | 'youtube'
      youtubeUrl: '',
      youtubeOpacity: 0,
      volume: 0.55,
      fadeInSec: 2.0,
      fadeOutSec: 2.0,
      loop: true,
      shuffle: false,
      autoPlay: false,
      playlist: [] // [{ id, name, assetPath }]
    },
    soundFX: {
      volume: 0.80,
      fadeMusicOnResult: true,
      slots: {
        moveLand: null,
        captureHit: null,
        checkAlert: null,
        winAudio: null,
        loseAudio: null,
        drawAudio: null
      }
    },
    gameplayUI: {
      sidebarSide: 'right',        // 'right' | 'left'
      playerCardsPos: 'top',       // 'top' | 'sidebar' | 'bottom' | 'hidden'
      cameraBarPos: 'bottom-left', // 'bottom-left' | 'bottom-center' | 'bottom-right' | 'sidebar' | 'hidden'
      showMoveLog: true,
      showTimers: true,
      showCaptured: true,
      showCheckToast: true,
      showTelemetry: true,
      hudScale: 1.0,
      edgePaddingPx: 14,
      style: {
        useCustomStyle: true,
        bgColor: '#191919',
        bgOpacity: 0.88,
        bgBlurPx: 14,
        bgImageId: null,
        bgFit: 'cover',
        bgOverlayOpacity: 0.45,
        borderColor: '#3a3a3a',
        borderWidthPx: 1,
        borderRadiusPx: 16,
        panelPaddingPx: 12,
        textColor: '#ededed',
        fontSizePx: 13,
        btnShowIcons: true,
        btnPadY: 6,
        btnPadX: 11,
        btnRadius: 999,
        btnBorderWidth: 1,
        btnBorderColor: '#3a3a3d',
        btnBgColor: '#232325',
        btnHoverBgColor: '#2f2f34',
        btnTextColor: '#e4e4e7',
        btnHoverTextColor: '#ffffff',
        btnNormalImgId: null,
        btnHoverImgId: null
      }
    },
    mediaLibrary: [], // [{ id, name, mimeType }]
    cameraSettings: {
      defaultMatchPreset: 'playerRed',
      defaultMobileMatchPreset: 'mobileRed',
      defaultMobileBlackPreset: 'mobileBlack',
      transitionDurationMs: 700,
      transitionEasing: 'easeInOutCubic',
      orbitSpeed: 1.0,
      panSpeed: 1.0,
      zoomSpeed: 1.0,
      presets: structuredClone(CAMERA_PRESETS)
    },
    gridCalibration: {
      gridWidthCm: 40.0,       // 8 squares × 5.0 cm
      gridDepthCm: 40.0,
      lockAspect: true,
      offsetXCm: 0.0,
      offsetZCm: 0.0,
      surfaceYCm: 0.0,
      rotationDeg: 0,
      pieceScale: 1.0,
      showOverlay: false
    },
    presetGridCalibrations: {}, // { [presetId]: { gridWidthCm, gridDepthCm, lockAspect, offsetXCm, offsetZCm, surfaceYCm, rotationDeg, pieceScale, showOverlay } }
    lightingPreset: 'studio-heritage',
    lighting: structuredClone(LIGHTING_PRESETS['studio-heritage']),
    capturePreset: 'heritage-knockback',
    capture: structuredClone(CAPTURE_PRESETS['heritage-knockback']),
    playerThemes: {
      red:   { shader: 'wooden', color: '#9c2020', hueShiftDeg: 0, saturation: 1.0, brightness: 1.0, tintIntensity: 0.72, masterMode: 'tint-preserve', masterEnabled: false },
      black: { shader: 'wooden', color: '#221e1b', hueShiftDeg: 0, saturation: 1.0, brightness: 1.0, tintIntensity: 0.72, masterMode: 'tint-preserve', masterEnabled: false }
    },
    floorSurface: {
      mode: 'plane', // 'plane' (PBR Table/Carpet/Floor Plane) | 'glb' (Custom GLB Table/Carpet) | 'off'
      widthM: 1.5,
      depthM: 1.5,
      yOffsetCm: -3.65
    },
    masterLayers: {
      board: false,
      sideBoards: false,
      floorSurface: false,
      redPiece: false,
      blackPiece: false
    },
    presetMasterLayers: {}, // { [presetId]: { board, sideBoards, floorSurface, redPiece, blackPiece } }
    pbrOverrides: {
      board: createDefaultPbrBlock({
        shaderPreset: 'wooden',
        color: '#ffffff',
        overwriteGlbMaterials: false,
        roughness: 0.52,
        metalness: 0.04,
        normalScale: 1.1,
        bumpScale: 0.0025,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28
      }),
      sideBoards: createDefaultPbrBlock({
        shaderPreset: 'wooden',
        color: '#3b2414',
        overwriteGlbMaterials: false,
        roughness: 0.48,
        metalness: 0.05,
        normalScale: 0.8,
        bumpScale: 0.0015,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28
      }),
      floorSurface: createDefaultPbrBlock({
        shaderPreset: 'wooden',
        color: '#2c231c',
        tintIntensity: 0.85,
        overwriteGlbMaterials: false,
        uvTileU: 3.0,
        uvTileV: 3.0,
        roughness: 0.72,
        metalness: 0.03,
        normalScale: 0.9,
        bumpScale: 0.002,
        clearcoat: 0.12,
        clearcoatRoughness: 0.55
      }),
      redPiece: createDefaultPbrBlock({
        shaderPreset: 'wooden',
        color: '#9c2020',
        overwriteGlbMaterials: false,
        roughness: 0.34,
        metalness: 0.05,
        normalScale: 0.75,
        bumpScale: 0.0014,
        clearcoat: 0.78,
        clearcoatRoughness: 0.16,
        emissive: '#140202',
        emissiveIntensity: 0.03
      }),
      blackPiece: createDefaultPbrBlock({
        shaderPreset: 'wooden',
        color: '#221e1b',
        overwriteGlbMaterials: false,
        roughness: 0.34,
        metalness: 0.05,
        normalScale: 0.75,
        bumpScale: 0.0014,
        clearcoat: 0.78,
        clearcoatRoughness: 0.16,
        emissive: '#080605',
        emissiveIntensity: 0.03
      })
    },
    pivotOffsets: {
      K: [0, 0, 0],
      G: [0, 0, 0],
      E: [0, 0, 0],
      H: [0, 0, 0],
      R: [0, 0, 0],
      P: [0, 0, 0],
      board: [0, 0, 0],
      trayLeft: [0, 0, 0],
      trayRight: [0, 0, 0],
      floorSurface: [0, 0, 0]
    },
    pieceScales: {
      K: 1.0,
      G: 1.0,
      E: 1.0,
      H: 1.0,
      R: 1.0,
      P: 1.0
    },
    pieceRotations: {
      red:   { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0 },
      black: { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0 }
    },
    presetTransforms: {}, // { [presetId]: { pieceScales, pieceRotations, pivotOffsets } }
    customAssets: {
      hdri: null,
      models: {},
      textures: {}
    }
  };
}

export function createDefaultMasterLayers() {
  return {
    board: false,
    sideBoards: false,
    floorSurface: false,
    redPiece: false,
    blackPiece: false
  };
}

export function getMasterLayersForPreset(config, presetId) {
  const pid = presetId || config?.modelPreset || 'heritage-konbaung';
  if (!config.presetMasterLayers || typeof config.presetMasterLayers !== 'object') {
    config.presetMasterLayers = {};
  }
  // One-time migration for older saved projects that had global masterLayers
  if (
    Object.keys(config.presetMasterLayers).length === 0 &&
    config.masterLayers &&
    Object.values(config.masterLayers).some(Boolean)
  ) {
    const activeId = config.modelPreset || 'heritage-konbaung';
    config.presetMasterLayers[activeId] = {
      ...createDefaultMasterLayers(),
      ...config.masterLayers
    };
  }
  if (!config.presetMasterLayers[pid]) {
    config.presetMasterLayers[pid] = createDefaultMasterLayers();
  }
  return config.presetMasterLayers[pid];
}

export function syncActivePresetMasterLayers(config, presetId) {
  const ml = getMasterLayersForPreset(config, presetId);
  config.masterLayers = {
    board: Boolean(ml.board),
    sideBoards: Boolean(ml.sideBoards),
    floorSurface: Boolean(ml.floorSurface),
    redPiece: Boolean(ml.redPiece),
    blackPiece: Boolean(ml.blackPiece)
  };
  if (config.pbrOverrides) {
    for (const key of ['board', 'sideBoards', 'floorSurface', 'redPiece', 'blackPiece']) {
      if (config.pbrOverrides[key]) {
        config.pbrOverrides[key].overwriteGlbMaterials = Boolean(ml[key]);
      }
    }
  }
  if (config.playerThemes?.red) config.playerThemes.red.masterEnabled = Boolean(ml.redPiece);
  if (config.playerThemes?.black) config.playerThemes.black.masterEnabled = Boolean(ml.blackPiece);
  return config.masterLayers;
}

export function createDefaultGridCalibration() {
  return {
    gridWidthCm: 40.0,
    gridDepthCm: 40.0,
    lockAspect: true,
    offsetXCm: 0.0,
    offsetZCm: 0.0,
    surfaceYCm: 0.0,
    rotationDeg: 0,
    pieceScale: 1.0,
    showOverlay: false
  };
}

export function getGridCalibrationForPreset(config, presetId) {
  const pid = presetId || config?.modelPreset || 'heritage-konbaung';
  if (!config.presetGridCalibrations || typeof config.presetGridCalibrations !== 'object') {
    config.presetGridCalibrations = {};
  }
  // One-time migration for older saved projects with global gridCalibration
  if (Object.keys(config.presetGridCalibrations).length === 0 && config.gridCalibration) {
    const g = config.gridCalibration;
    const isCustom = (
      g.gridWidthCm !== 40.0 || g.gridDepthCm !== 40.0 ||
      g.offsetXCm !== 0.0 || g.offsetZCm !== 0.0 ||
      g.surfaceYCm !== 0.0 || g.rotationDeg !== 0 ||
      g.pieceScale !== 1.0
    );
    if (isCustom) {
      const activeId = config.modelPreset || 'heritage-konbaung';
      config.presetGridCalibrations[activeId] = {
        ...createDefaultGridCalibration(),
        ...g
      };
    }
  }
  if (!config.presetGridCalibrations[pid]) {
    config.presetGridCalibrations[pid] = createDefaultGridCalibration();
  }
  return config.presetGridCalibrations[pid];
}

export function syncActivePresetGridCalibration(config, presetId) {
  const cal = getGridCalibrationForPreset(config, presetId);
  config.gridCalibration = {
    ...createDefaultGridCalibration(),
    ...cal
  };
  return config.gridCalibration;
}

export function createDefaultPresetTransform() {
  return {
    pieceScales: { K: 1.0, G: 1.0, E: 1.0, H: 1.0, R: 1.0, P: 1.0 },
    pieceRotations: {
      red:   { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0 },
      black: { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0 }
    },
    pivotOffsets: {
      K: [0, 0, 0], G: [0, 0, 0], E: [0, 0, 0],
      H: [0, 0, 0], R: [0, 0, 0], P: [0, 0, 0],
      board: [0, 0, 0], trayLeft: [0, 0, 0], trayRight: [0, 0, 0], floorSurface: [0, 0, 0]
    }
  };
}

export function getTransformForPreset(config, presetId) {
  const pid = presetId || config?.modelPreset || 'heritage-konbaung';
  if (!config.presetTransforms || typeof config.presetTransforms !== 'object') {
    config.presetTransforms = {};
  }
  // One-time migration for older saved projects with global pieceScales / pieceRotations / pivotOffsets
  if (Object.keys(config.presetTransforms).length === 0) {
    const hasCustomScale = Object.values(config.pieceScales || {}).some((v) => v !== 1.0);
    const hasCustomRot = ['red', 'black'].some((s) => Object.values(config.pieceRotations?.[s] || {}).some((v) => v !== 0));
    const hasCustomPivot = Object.values(config.pivotOffsets || {}).some((arr) => Array.isArray(arr) && arr.some((v) => v !== 0));
    if (hasCustomScale || hasCustomRot || hasCustomPivot) {
      const activeId = config.modelPreset || 'heritage-konbaung';
      const def = createDefaultPresetTransform();
      config.presetTransforms[activeId] = {
        pieceScales: { ...def.pieceScales, ...(config.pieceScales || {}) },
        pieceRotations: {
          red: { ...def.pieceRotations.red, ...(config.pieceRotations?.red || {}) },
          black: { ...def.pieceRotations.black, ...(config.pieceRotations?.black || {}) }
        },
        pivotOffsets: structuredClone({ ...def.pivotOffsets, ...(config.pivotOffsets || {}) })
      };
    }
  }
  if (!config.presetTransforms[pid]) {
    config.presetTransforms[pid] = createDefaultPresetTransform();
  }
  const t = config.presetTransforms[pid];
  const def = createDefaultPresetTransform();
  if (!t.pieceScales) t.pieceScales = def.pieceScales;
  if (!t.pieceRotations) t.pieceRotations = def.pieceRotations;
  if (!t.pieceRotations.red) t.pieceRotations.red = def.pieceRotations.red;
  if (!t.pieceRotations.black) t.pieceRotations.black = def.pieceRotations.black;
  if (!t.pivotOffsets) t.pivotOffsets = def.pivotOffsets;
  return t;
}

export function syncActivePresetTransform(config, presetId) {
  const t = getTransformForPreset(config, presetId);
  config.pieceScales = { ...t.pieceScales };
  config.pieceRotations = {
    red: { ...t.pieceRotations.red },
    black: { ...t.pieceRotations.black }
  };
  config.pivotOffsets = structuredClone(t.pivotOffsets);
  return t;
}
