import * as THREE from 'three';

const TEX_SLOTS = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'aoMap'];

function snapshotTextureUv(tex) {
  if (!tex) return null;
  return {
    repeatX: tex.repeat?.x ?? 1,
    repeatY: tex.repeat?.y ?? 1,
    offsetX: tex.offset?.x ?? 0,
    offsetY: tex.offset?.y ?? 0,
    rotation: tex.rotation ?? 0,
    wrapS: tex.wrapS ?? THREE.RepeatWrapping,
    wrapT: tex.wrapT ?? THREE.RepeatWrapping
  };
}

function snapshotMaterial(mat) {
  const texBackups = {};
  const uvBackups = {};
  TEX_SLOTS.forEach((slot) => {
    texBackups[slot] = mat[slot] || null;
    uvBackups[slot] = snapshotTextureUv(mat[slot]);
  });
  return {
    color: mat.color ? mat.color.clone() : new THREE.Color('#ffffff'),
    roughness: mat.roughness ?? 0.5,
    metalness: mat.metalness ?? 0.0,
    normalScaleX: mat.normalScale?.x ?? 1.0,
    normalScaleY: mat.normalScale?.y ?? 1.0,
    bumpScale: mat.bumpScale ?? 0.001,
    aoMapIntensity: mat.aoMapIntensity ?? 1.0,
    clearcoat: 'clearcoat' in mat ? mat.clearcoat : 0,
    clearcoatRoughness: 'clearcoatRoughness' in mat ? mat.clearcoatRoughness : 0.2,
    emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color('#000000'),
    emissiveIntensity: mat.emissiveIntensity ?? 1.0,
    texBackups,
    uvBackups
  };
}

// Capture all native materials on an imported GLB WITHOUT altering or replacing them!
// Stores ONLY JSON-safe integer indices in obj.userData so Three.js Object3D.clone(true) NEVER corrupts Material references!
export function captureGlbMaterials(root) {
  const matToIdx = new Map();
  const materials = [];
  const snapshots = new WeakMap();

  const registerMat = (m) => {
    if (!m) return -1;
    if (matToIdx.has(m)) return matToIdx.get(m);
    const idx = materials.length;
    matToIdx.set(m, idx);
    materials.push(m);
    snapshots.set(m, snapshotMaterial(m));
    return idx;
  };

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (Array.isArray(obj.material)) {
      obj.userData.glbMatIndices = obj.material.map(registerMat);
      obj.userData.glbMatIsArray = true;
    } else {
      obj.userData.glbMatIndex = registerMat(obj.material);
      obj.userData.glbMatIsArray = false;
    }
    obj.userData.isCustomGlb = true;
  });

  // Read initial UI values from the first native material (non-destructive read only!)
  const first = materials[0] || null;
  const firstTex = first ? (first.map || first.normalMap || first.roughnessMap || null) : null;

  const uiState = {
    selectedMatIndex: -1, // -1 = All Materials on this GLB, >=0 = specific material
    color: first?.color ? `#${first.color.getHexString()}` : '#ffffff',
    roughness: first?.roughness ?? 0.5,
    metalness: first?.metalness ?? 0.0,
    normalScale: first?.normalScale?.x ?? 1.0,
    bumpScale: first?.bumpScale ?? 0.001,
    aoIntensity: first?.aoMapIntensity ?? 1.0,
    clearcoat: first && 'clearcoat' in first ? first.clearcoat : 0.0,
    clearcoatRoughness: first && 'clearcoatRoughness' in first ? first.clearcoatRoughness : 0.2,
    emissive: first?.emissive ? `#${first.emissive.getHexString()}` : '#000000',
    emissiveIntensity: first?.emissiveIntensity ?? 1.0,
    uvTileU: firstTex?.repeat?.x ?? 1.0,
    uvTileV: firstTex?.repeat?.y ?? 1.0,
    uvOffsetX: firstTex?.offset?.x ?? 0.0,
    uvOffsetY: firstTex?.offset?.y ?? 0.0,
    uvRotationDeg: firstTex ? Math.round(THREE.MathUtils.radToDeg(firstTex.rotation || 0)) : 0,
    uvWrap: firstTex?.wrapS === THREE.MirroredRepeatWrapping
      ? 'mirror'
      : firstTex?.wrapS === THREE.ClampToEdgeWrapping
      ? 'clamp'
      : 'repeat',
    customTexNames: {}
  };

  return {
    materials,
    snapshots,
    uiState,
    masterOverlayCache: new Map() // `${overlayKey}:${matIdx}` -> cloned Material with Hue/Sat/Val/Tint shader hook
  };
}

// Attach lightweight GPU Hue / Saturation / Brightness / Luma-Preserving Tint transform
// Preserves 100% of the uploaded GLB's own Albedo, Normal, Roughness, Metalness & AO textures!
function attachHueTintShader(mat) {
  const uniforms = {
    uMasterEnabled: { value: 1.0 },
    uMasterHue: { value: 0.0 },
    uMasterSat: { value: 1.0 },
    uMasterVal: { value: 1.0 },
    uMasterTint: { value: new THREE.Color('#ffffff') },
    uMasterTintMix: { value: 0.72 }
  };
  mat.userData._masterUniforms = uniforms;
  mat.customProgramCacheKey = () => 'sittuyin-master-hue-tint-v2';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uMasterEnabled;
uniform float uMasterHue;
uniform float uMasterSat;
uniform float uMasterVal;
uniform vec3 uMasterTint;
uniform float uMasterTintMix;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
if (uMasterEnabled > 0.5) {
  vec3 mcLin = max(diffuseColor.rgb, vec3(0.0));
  vec3 mc = pow(mcLin, vec3(1.0 / 2.2));
  vec4 mK = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 mp = mix(vec4(mc.bg, mK.wz), vec4(mc.gb, mK.xy), step(mc.b, mc.g));
  vec4 mq = mix(vec4(mp.xyw, mc.r), vec4(mc.r, mp.yzx), step(mp.x, mc.r));
  float md = mq.x - min(mq.w, mq.y);
  float me = 1.0e-10;
  vec3 mHsv = vec3(abs(mq.z + (mq.w - mq.y) / (6.0 * md + me)), md / (mq.x + me), mq.x);
  mHsv.x = fract(mHsv.x + uMasterHue);
  mHsv.y = clamp(mHsv.y * uMasterSat, 0.0, 1.5);
  mHsv.z = clamp(mHsv.z * uMasterVal, 0.0, 2.0);
  vec4 mK2 = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 mp2 = abs(fract(mHsv.xxx + mK2.xyz) * 6.0 - mK2.www);
  vec3 mShiftedSrgb = mHsv.z * mix(mK2.xxx, clamp(mp2 - mK2.xxx, 0.0, 1.0), mHsv.y);
  vec3 mShiftedLin = pow(max(mShiftedSrgb, vec3(0.0)), vec3(2.2));
  float mLumaSrgb = dot(mShiftedSrgb, vec3(0.299, 0.587, 0.114));
  float mTone = mix(0.28, 1.15, clamp(mLumaSrgb, 0.0, 1.0));
  vec3 mTintSrgb = pow(max(uMasterTint, vec3(0.0)), vec3(1.0 / 2.2));
  vec3 mTintedSrgb = mix(mShiftedSrgb * mTintSrgb * 1.15, mTintSrgb * mTone, 0.72);
  vec3 mTintedLin = pow(max(mTintedSrgb, vec3(0.0)), vec3(2.2));
  diffuseColor.rgb = mix(mShiftedLin, mTintedLin, clamp(uMasterTintMix, 0.0, 1.0));
}`
      );
  };
  mat.needsUpdate = true;
  return mat;
}

export function syncMasterOverlayMaterial(overlayMat, nativeMat, pbr, useClearcoat = true) {
  if (!overlayMat || !nativeMat || !pbr) return;

  // Keep every Layer-1 GLB texture intact (and reflect any Layer-1 edits!)
  TEX_SLOTS.forEach((slot) => {
    if (overlayMat[slot] !== nativeMat[slot]) {
      overlayMat[slot] = nativeMat[slot];
      overlayMat.needsUpdate = true;
    }
  });
  if (overlayMat.color && nativeMat.color) {
    overlayMat.color.copy(nativeMat.color);
  }

  // Apply Master Hue / Saturation / Brightness / Color Tint uniforms
  const u = overlayMat.userData._masterUniforms;
  if (u) {
    u.uMasterEnabled.value = 1.0;
    u.uMasterHue.value = ((pbr.hueShiftDeg || 0) / 360.0);
    u.uMasterSat.value = pbr.saturation ?? 1.0;
    u.uMasterVal.value = pbr.brightness ?? 1.0;
    u.uMasterTint.value.set(pbr.color || '#ffffff');
    u.uMasterTintMix.value = pbr.tintIntensity ?? 0.72;
  }

  // Apply Master Material Finish (Wooden / Metal / Marble / Stone roughness, metalness, clearcoat)
  if ('roughness' in overlayMat) overlayMat.roughness = pbr.roughness ?? nativeMat.roughness ?? 0.5;
  if ('metalness' in overlayMat) overlayMat.metalness = pbr.metalness ?? nativeMat.metalness ?? 0.05;
  if ('clearcoat' in overlayMat) {
    overlayMat.clearcoat = useClearcoat ? (pbr.clearcoat ?? 0) : 0;
    overlayMat.clearcoatRoughness = pbr.clearcoatRoughness ?? 0.2;
  }
  if (overlayMat.normalScale && pbr.normalScale != null) {
    overlayMat.normalScale.set(pbr.normalScale, pbr.normalScale);
  }
}

export function resolveMasterOverlayMaterial(mesh, record, overlayKey, pbr, useClearcoat = true) {
  if (!record || !record.materials || !mesh?.userData) return mesh?.material;
  if (!record.masterOverlayCache) record.masterOverlayCache = new Map();

  const getForIndex = (idx) => {
    const nativeMat = record.materials[idx];
    if (!nativeMat) return mesh.material;
    const cacheKey = `${overlayKey}:${idx}`;
    let overlayMat = record.masterOverlayCache.get(cacheKey);
    if (!overlayMat) {
      overlayMat = attachHueTintShader(nativeMat.clone());
      record.masterOverlayCache.set(cacheKey, overlayMat);
    }
    syncMasterOverlayMaterial(overlayMat, nativeMat, pbr, useClearcoat);
    return overlayMat;
  };

  if (mesh.userData.glbMatIsArray && Array.isArray(mesh.userData.glbMatIndices)) {
    return mesh.userData.glbMatIndices.map(getForIndex);
  }
  const idx = mesh.userData.glbMatIndex;
  if (typeof idx === 'number') return getForIndex(idx);
  return mesh.material;
}

export function syncAllCachedOverlaysForKey(record, overlayKey, pbr, useClearcoat = true) {
  if (!record || !record.masterOverlayCache) return;
  record.materials.forEach((nativeMat, idx) => {
    const overlayMat = record.masterOverlayCache.get(`${overlayKey}:${idx}`);
    if (overlayMat) {
      syncMasterOverlayMaterial(overlayMat, nativeMat, pbr, useClearcoat);
    }
  });
}

export function resolveNativeMaterial(mesh, record) {
  if (!record || !record.materials || !mesh?.userData) return mesh?.material;
  if (mesh.userData.glbMatIsArray && Array.isArray(mesh.userData.glbMatIndices)) {
    return mesh.userData.glbMatIndices.map((idx) => record.materials[idx] || mesh.material);
  }
  const idx = mesh.userData.glbMatIndex;
  if (typeof idx === 'number' && record.materials[idx]) {
    return record.materials[idx];
  }
  return mesh.material;
}

export function getTargetGlbMaterials(record) {
  if (!record || !record.materials.length) return [];
  const idx = record.uiState.selectedMatIndex;
  if (idx >= 0 && record.materials[idx]) return [record.materials[idx]];
  return record.materials;
}

// Read live values of currently selected material into uiState (when switching sub-material dropdown)
export function syncUiStateFromMaterial(record) {
  const mats = getTargetGlbMaterials(record);
  const m = mats[0];
  if (!m) return;
  const t = m.map || m.normalMap || m.roughnessMap || m.metalnessMap || m.bumpMap || m.aoMap || null;
  const u = record.uiState;
  if (m.color) u.color = `#${m.color.getHexString()}`;
  u.roughness = m.roughness ?? 0.5;
  u.metalness = m.metalness ?? 0.0;
  u.normalScale = m.normalScale?.x ?? 1.0;
  u.bumpScale = m.bumpScale ?? 0.001;
  u.aoIntensity = m.aoMapIntensity ?? 1.0;
  u.clearcoat = 'clearcoat' in m ? m.clearcoat : 0.0;
  u.clearcoatRoughness = 'clearcoatRoughness' in m ? m.clearcoatRoughness : 0.2;
  if (m.emissive) u.emissive = `#${m.emissive.getHexString()}`;
  u.emissiveIntensity = m.emissiveIntensity ?? 1.0;
  if (t) {
    u.uvTileU = Number((t.repeat?.x ?? 1).toFixed(2));
    u.uvTileV = Number((t.repeat?.y ?? 1).toFixed(2));
    u.uvOffsetX = Number((t.offset?.x ?? 0).toFixed(2));
    u.uvOffsetY = Number((t.offset?.y ?? 0).toFixed(2));
    u.uvRotationDeg = Math.round(THREE.MathUtils.radToDeg(t.rotation || 0));
    u.uvWrap = t.wrapS === THREE.MirroredRepeatWrapping
      ? 'mirror'
      : t.wrapS === THREE.ClampToEdgeWrapping
      ? 'clamp'
      : 'repeat';
  }
}

// Apply a SINGLE user-edited property to the GLB's own material(s) without touching anything else!
export function applySingleGlbProp(record, key, value) {
  const mats = getTargetGlbMaterials(record);
  if (!mats.length) return;
  record.uiState[key] = value;

  const isUvKey = ['uvTileU', 'uvTileV', 'uvOffsetX', 'uvOffsetY', 'uvRotationDeg', 'uvWrap'].includes(key);

  mats.forEach((m) => {
    if (isUvKey) {
      const u = record.uiState;
      const wrapMode =
        u.uvWrap === 'mirror'
          ? THREE.MirroredRepeatWrapping
          : u.uvWrap === 'clamp'
          ? THREE.ClampToEdgeWrapping
          : THREE.RepeatWrapping;
      TEX_SLOTS.forEach((slot) => {
        const tex = m[slot];
        if (!tex) return;
        tex.wrapS = wrapMode;
        tex.wrapT = wrapMode;
        tex.center.set(0.5, 0.5);
        tex.repeat.set(u.uvTileU || 1, u.uvTileV || 1);
        tex.offset.set(u.uvOffsetX || 0, u.uvOffsetY || 0);
        tex.rotation = THREE.MathUtils.degToRad(u.uvRotationDeg || 0);
        tex.needsUpdate = true;
      });
    } else if (key === 'color' && m.color) {
      m.color.set(value);
    } else if (key === 'roughness' && 'roughness' in m) {
      m.roughness = value;
    } else if (key === 'metalness' && 'metalness' in m) {
      m.metalness = value;
    } else if (key === 'normalScale' && m.normalScale) {
      m.normalScale.set(value, value);
    } else if (key === 'bumpScale' && 'bumpScale' in m) {
      m.bumpScale = value;
    } else if (key === 'aoIntensity' && 'aoMapIntensity' in m) {
      m.aoMapIntensity = value;
    } else if (key === 'clearcoat' && 'clearcoat' in m) {
      m.clearcoat = value;
    } else if (key === 'clearcoatRoughness' && 'clearcoatRoughness' in m) {
      m.clearcoatRoughness = value;
    } else if (key === 'emissive' && m.emissive) {
      m.emissive.set(value);
    } else if (key === 'emissiveIntensity' && 'emissiveIntensity' in m) {
      m.emissiveIntensity = value;
    }
    m.needsUpdate = true;
  });
}

// Replace or restore a single texture slot on a GLB's own material(s)
export function setGlbTextureSlot(record, slot, texture, fileName = null) {
  const mats = getTargetGlbMaterials(record);
  if (!mats.length) return;
  const u = record.uiState;

  mats.forEach((m) => {
    const snap = record.snapshots.get(m);
    if (texture) {
      texture.flipY = false; // glTF 2.0 UV convention!
      texture.wrapS = u.uvWrap === 'mirror' ? THREE.MirroredRepeatWrapping : u.uvWrap === 'clamp' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      texture.wrapT = texture.wrapS;
      texture.center.set(0.5, 0.5);
      texture.repeat.set(u.uvTileU || 1, u.uvTileV || 1);
      texture.offset.set(u.uvOffsetX || 0, u.uvOffsetY || 0);
      texture.rotation = THREE.MathUtils.degToRad(u.uvRotationDeg || 0);
      texture.needsUpdate = true;
      m[slot] = texture;
    } else if (snap) {
      m[slot] = snap.texBackups[slot] || null;
    }
    m.needsUpdate = true;
  });

  if (texture && fileName) {
    u.customTexNames[slot] = fileName;
  } else {
    delete u.customTexNames[slot];
  }
}

// Restore every native texture, shader value, and UV back to the original uploaded GLB
export function resetGlbMaterialsToOriginal(record) {
  if (!record) return;
  record.materials.forEach((m) => {
    const snap = record.snapshots.get(m);
    if (!snap) return;
    if (m.color) m.color.copy(snap.color);
    if ('roughness' in m) m.roughness = snap.roughness;
    if ('metalness' in m) m.metalness = snap.metalness;
    if (m.normalScale) m.normalScale.set(snap.normalScaleX, snap.normalScaleY);
    if ('bumpScale' in m) m.bumpScale = snap.bumpScale;
    if ('aoMapIntensity' in m) m.aoMapIntensity = snap.aoMapIntensity;
    if ('clearcoat' in m) m.clearcoat = snap.clearcoat;
    if ('clearcoatRoughness' in m) m.clearcoatRoughness = snap.clearcoatRoughness;
    if (m.emissive) m.emissive.copy(snap.emissive);
    if ('emissiveIntensity' in m) m.emissiveIntensity = snap.emissiveIntensity;

    TEX_SLOTS.forEach((slot) => {
      const origTex = snap.texBackups[slot];
      m[slot] = origTex;
      const uv = snap.uvBackups[slot];
      if (origTex && uv) {
        origTex.repeat.set(uv.repeatX, uv.repeatY);
        origTex.offset.set(uv.offsetX, uv.offsetY);
        origTex.rotation = uv.rotation;
        origTex.wrapS = uv.wrapS;
        origTex.wrapT = uv.wrapT;
        origTex.needsUpdate = true;
      }
    });
    m.needsUpdate = true;
  });
  record.uiState.customTexNames = {};
  syncUiStateFromMaterial(record);
}

// Re-apply saved Per-GLB shader & UV edits after reloading a GLB from IndexedDB
export function applySavedGlbUiState(record, savedUi) {
  if (!record || !savedUi) return;
  const origUi = record.uiState;
  if (typeof savedUi.selectedMatIndex === 'number') {
    origUi.selectedMatIndex = savedUi.selectedMatIndex;
  }
  const propKeys = [
    'color', 'roughness', 'metalness', 'normalScale', 'bumpScale',
    'aoIntensity', 'clearcoat', 'clearcoatRoughness', 'emissive', 'emissiveIntensity',
    'uvTileU', 'uvTileV', 'uvOffsetX', 'uvOffsetY', 'uvRotationDeg', 'uvWrap'
  ];
  propKeys.forEach((k) => {
    if (savedUi[k] !== undefined && savedUi[k] !== origUi[k]) {
      applySingleGlbProp(record, k, savedUi[k]);
    }
  });
}
