import * as THREE from 'three';
import { METRIC, PLAYER_SHADER_PRESETS, MODEL_SET_PRESETS } from '../core/config.js?v=my7ooznw';
import { squareToWorld, getGridCalibration } from './board.js?v=my7ooznw';
import {
  getProceduralShaderTextures,
  ensureCleanUVs,
  applyPbrAndUvToMaterial
} from './textures.js?v=my7ooznw';
import { computeMeshBoundingBox } from './loaders.js?v=my7ooznw';
import {
  captureGlbMaterials,
  resolveNativeMaterial,
  resolveMasterOverlayMaterial,
  syncAllCachedOverlaysForKey
} from './materialLayers.js?v=my7ooznw';

function createLathe(points2D, segments = 20) {
  const pts = points2D.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return ensureCleanUVs(geo);
}

// Procedural low-poly heritage Burmese Sittuyin piece builders supporting 3 distinct whole-set styles:
// 'heritage' (Konbaung Classic), 'pagoda' (Royal Pagoda Spire), 'modern' (Modern Sculpted)
function buildPiecePrototype(type, style = 'heritage') {
  const spec = METRIC.PIECES[type];
  const h = style === 'pagoda' ? spec.height * 1.09 : spec.height;
  const r = spec.baseDia / 2;
  const segs = style === 'modern' ? 8 : 20;
  const group = new THREE.Group();
  group.name = `Proto_${style}_${type}`;

  const addMesh = (geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
    ensureCleanUVs(geo);
    const m = new THREE.Mesh(geo);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  if (type === 'P') {
    const profile = style === 'pagoda'
      ? [[0,0],[r,0],[r,h*0.10],[r*0.84,h*0.18],[r*0.92,h*0.26],[r*0.56,h*0.40],[r*0.72,h*0.52],[r*0.44,h*0.64],[r*0.56,h*0.76],[r*0.24,h*0.90],[0,h]]
      : style === 'modern'
      ? [[0,0],[r*0.95,0],[r*0.88,h*0.16],[r*0.54,h*0.58],[r*0.60,h*0.72],[r*0.46,h*0.92],[0,h]]
      : [[0,0],[r,0],[r,h*0.09],[r*0.86,h*0.16],[r*0.92,h*0.22],[r*0.60,h*0.32],[r*0.45,h*0.50],[r*0.64,h*0.60],[r*0.42,h*0.68],[r*0.56,h*0.80],[r*0.34,h*0.93],[0,h]];
    addMesh(createLathe(profile, segs));
  } else if (type === 'K') {
    const profile = style === 'pagoda'
      ? [[0,0],[r,0],[r,h*0.08],[r*0.85,h*0.14],[r*0.96,h*0.20],[r*0.62,h*0.32],[r*0.82,h*0.42],[r*0.52,h*0.50],[r*0.74,h*0.58],[r*0.44,h*0.66],[r*0.60,h*0.74],[r*0.32,h*0.82],[r*0.16,h*0.91],[0,h]]
      : style === 'modern'
      ? [[0,0],[r,0],[r*0.92,h*0.15],[r*0.62,h*0.55],[r*0.76,h*0.74],[r*0.40,h*0.88],[0,h]]
      : [[0,0],[r,0],[r,h*0.07],[r*0.88,h*0.12],[r*0.95,h*0.16],[r*0.68,h*0.24],[r*0.52,h*0.42],[r*0.78,h*0.50],[r*0.56,h*0.56],[r*0.72,h*0.64],[r*0.46,h*0.70],[r*0.58,h*0.76],[r*0.28,h*0.82],[r*0.14,h*0.90],[r*0.07,h*0.95],[0,h]];
    addMesh(createLathe(profile, segs));

    const petalCount = style === 'pagoda' ? 6 : 4;
    const petalGeo = new THREE.ConeGeometry(r * 0.22, h * 0.14, 4);
    for (let i = 0; i < petalCount; i++) {
      const ang = (i * Math.PI * 2) / petalCount;
      addMesh(petalGeo, [Math.sin(ang) * r * 0.52, h * 0.56, Math.cos(ang) * r * 0.52], [0.22 * Math.cos(ang), ang, -0.22 * Math.sin(ang)]);
    }
  } else if (type === 'G') {
    const profile = style === 'modern'
      ? [[0,0],[r,0],[r*0.9,h*0.16],[r*0.56,h*0.52],[r*0.72,h*0.68],[r*0.28,h*0.92],[0,h]]
      : [[0,0],[r,0],[r,h*0.08],[r*0.84,h*0.14],[r*0.90,h*0.19],[r*0.60,h*0.28],[r*0.48,h*0.46],[r*0.76,h*0.54],[r*0.68,h*0.62],[r*0.42,h*0.76],[r*0.20,h*0.89],[0,h]];
    addMesh(createLathe(profile, segs));
    addMesh(new THREE.OctahedronGeometry(r * 0.26, 0), [0, h * 0.61, r * 0.55], [0.2, 0, 0], [0.7, 1.35, 0.45]);
    if (style === 'pagoda') {
      addMesh(new THREE.TorusGeometry(r * 0.62, r * 0.08, 8, 20), [0, h * 0.54, 0], [Math.PI / 2, 0, 0]);
    }
  } else if (type === 'E') {
    const baseProfile = [[0,0],[r,0],[r,h*0.09],[r*0.86,h*0.16],[r*0.90,h*0.22],[r*0.64,h*0.30],[r*0.62,h*0.40],[0,h*0.42]];
    addMesh(createLathe(baseProfile, segs));
    addMesh(new THREE.DodecahedronGeometry(r * 0.74, style === 'modern' ? 0 : 1), [0, h * 0.62, r * 0.06], [0, 0, 0], [0.92, 0.95, 1.05]);
    addMesh(new THREE.ConeGeometry(r * 0.44, h * (style === 'pagoda' ? 0.34 : 0.26), style === 'modern' ? 4 : 8), [0, h * 0.87, -r * 0.02]);
    const earGeo = new THREE.BoxGeometry(r * 0.16, h * 0.28, r * 0.52);
    addMesh(earGeo, [-r * 0.68, h * 0.61, -r * 0.08], [0.1, -0.35, 0.18]);
    addMesh(earGeo, [ r * 0.68, h * 0.61, -r * 0.08], [0.1,  0.35, -0.18]);
    addMesh(new THREE.CylinderGeometry(r * 0.22, r * 0.15, h * 0.28, 10), [0, h * 0.49, r * 0.62], [0.58, 0, 0]);
    addMesh(new THREE.CylinderGeometry(r * 0.15, r * 0.10, h * 0.18, 10), [0, h * 0.34, r * 0.72], [-0.45, 0, 0]);
    const tuskGeo = new THREE.ConeGeometry(r * 0.08, h * 0.22, 7);
    addMesh(tuskGeo, [-r * 0.30, h * 0.48, r * 0.66], [1.18, -0.15, 0]);
    addMesh(tuskGeo, [ r * 0.30, h * 0.48, r * 0.66], [1.18,  0.15, 0]);
  } else if (type === 'H') {
    const baseProfile = [[0,0],[r,0],[r,h*0.09],[r*0.85,h*0.16],[r*0.88,h*0.22],[r*0.60,h*0.30],[0,h*0.32]];
    addMesh(createLathe(baseProfile, segs));

    const shape = new THREE.Shape();
    shape.moveTo(-r * 0.48, h * 0.26);
    shape.lineTo( r * 0.44, h * 0.26);
    shape.quadraticCurveTo(r * 0.56, h * 0.48, r * 0.32, h * 0.62);
    shape.lineTo( r * 0.86, h * 0.56);
    shape.lineTo( r * 0.90, h * 0.66);
    shape.lineTo( r * 0.40, h * 0.82);
    shape.lineTo( r * 0.22, h * 0.99);
    shape.lineTo( r * 0.02, h * 0.87);
    shape.quadraticCurveTo(-r * 0.58, h * 0.86, -r * 0.64, h * 0.55);
    shape.quadraticCurveTo(-r * 0.62, h * 0.38, -r * 0.48, h * 0.26);

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: r * 0.56,
      bevelEnabled: true,
      bevelThickness: r * 0.14,
      bevelSize: r * 0.10,
      bevelSegments: style === 'modern' ? 1 : 2,
      curveSegments: style === 'modern' ? 4 : 8
    });
    extrudeGeo.translate(0, 0, -r * 0.28);
    extrudeGeo.rotateY(-Math.PI / 2);
    extrudeGeo.computeVertexNormals();
    addMesh(extrudeGeo);
  } else if (type === 'R') {
    const baseProfile = [[0,0],[r,0],[r,h*0.09],[r*0.88,h*0.17],[r*0.72,h*0.24],[0,h*0.25]];
    addMesh(createLathe(baseProfile, segs));
    addMesh(new THREE.BoxGeometry(r * 1.08, h * 0.34, r * 1.18), [0, h * 0.41, 0]);
    addMesh(new THREE.ConeGeometry(r * 0.96, h * 0.22, 4), [0, h * 0.69, 0], [0, Math.PI / 4, 0]);
    addMesh(new THREE.ConeGeometry(r * 0.54, h * (style === 'pagoda' ? 0.28 : 0.20), 4), [0, h * 0.88, 0], [0, Math.PI / 4, 0]);
    const wheelGeo = new THREE.CylinderGeometry(r * 0.42, r * 0.42, r * 0.14, style === 'modern' ? 8 : 14);
    wheelGeo.rotateZ(Math.PI / 2);
    addMesh(wheelGeo, [-r * 0.64, h * 0.30, 0]);
    addMesh(wheelGeo, [ r * 0.64, h * 0.30, 0]);
  }

  return group;
}

export function parsePieceSlotKey(slotKey) {
  if (!slotKey || typeof slotKey !== 'string') return null;
  if (METRIC.PIECES[slotKey]) return { side: null, type: slotKey };
  const m = /^(red|black)_([KGEHRP])$/.exec(slotKey);
  if (m && METRIC.PIECES[m[2]]) return { side: m[1], type: m[2] };
  return null;
}

export class PieceManager {
  constructor(config) {
    this.root = new THREE.Group();
    this.root.name = 'SittuyinPieces';

    this.overwriteGlb = {
      red: Boolean(config.masterLayers?.redPiece),
      black: Boolean(config.masterLayers?.blackPiece)
    };
    this.lastSidePbr = {
      red: config.pbrOverrides?.redPiece || {},
      black: config.pbrOverrides?.blackPiece || {}
    };
    this.lastSideMasterMode = {
      red: config.pbrOverrides?.redPiece?.masterMode || 'tint-preserve',
      black: config.pbrOverrides?.blackPiece?.masterMode || 'tint-preserve'
    };
    this.lastUseClearcoat = true;
    this.customTextures = { red: {}, black: {} };
    this.shaderTypes = {
      red: config.playerThemes?.red?.shader || 'wooden',
      black: config.playerThemes?.black?.shader || 'wooden'
    };

    this.materials = {
      red: this.createPieceMaterial(config.pbrOverrides.redPiece, this.shaderTypes.red),
      black: this.createPieceMaterial(config.pbrOverrides.blackPiece, this.shaderTypes.black)
    };

    // Whole-Preset Model Sets library (built-in + user-created custom GLB presets)
    this.modelPresets = new Map();
    const nameOverrides = config.presetNameOverrides || {};
    const splitOverrides = config.presetSplitSides || {};
    const deletedSet = new Set(config.deletedPresets || []);
    const builtInList = Object.values(MODEL_SET_PRESETS);
    builtInList.forEach((meta) => {
      if (deletedSet.has(meta.id) && deletedSet.size < builtInList.length) return;
      this.modelPresets.set(meta.id, {
        ...meta,
        name: nameOverrides[meta.id] || meta.name,
        splitSideModels: Boolean(splitOverrides[meta.id]),
        pieceProtos: this.buildStylePrototypes(meta.style),
        sidePieceProtos: { red: {}, black: {} },
        boardGlb: null,
        boardImageTex: null,
        boardImageName: null,
        trayLeftGlb: null,
        trayRightGlb: null,
        floorGlb: null,
        floorImageTex: null,
        floorImageName: null,
        glbRecords: {}, // slotKey -> { materials, snapshots, uiState } (Layer 1 Base GLB materials)
        slotNames: {}
      });
    });

    this.activeModelPresetId = this.modelPresets.has(config.modelPreset)
      ? config.modelPreset
      : (this.modelPresets.keys().next().value || 'heritage-konbaung');
    this.pivotOffsets = {
      K: [0, 0, 0], G: [0, 0, 0], E: [0, 0, 0],
      H: [0, 0, 0], R: [0, 0, 0], P: [0, 0, 0]
    };
    this.pieceScales = {
      K: 1.0, G: 1.0, E: 1.0, H: 1.0, R: 1.0, P: 1.0,
      ...(config.pieceScales || {})
    };
    this.pieceRotations = {
      red:   { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0, ...(config.pieceRotations?.red || {}) },
      black: { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0, ...(config.pieceRotations?.black || {}) }
    };

    this.pieces = new Map();
    this.pivotHelper = new THREE.AxesHelper(0.045);
    this.pivotHelper.visible = false;
    this.root.add(this.pivotHelper);
  }

  buildStylePrototypes(style) {
    const map = {};
    Object.keys(METRIC.PIECES).forEach((type) => {
      map[type] = buildPiecePrototype(type, style);
    });
    return map;
  }

  createPieceMaterial(pbrSpec, shaderType = 'wooden') {
    const pack = getProceduralShaderTextures(shaderType);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(pbrSpec.color || '#8f1d1d'),
      map: pack.map.clone(),
      normalMap: pack.normalMap.clone(),
      bumpMap: pack.bumpMap.clone(),
      roughnessMap: pack.roughnessMap.clone(),
      normalScale: new THREE.Vector2(pbrSpec.normalScale ?? 0.75, pbrSpec.normalScale ?? 0.75),
      bumpScale: pbrSpec.bumpScale ?? 0.0014,
      roughness: pbrSpec.roughness ?? 0.34,
      metalness: pbrSpec.metalness ?? 0.05,
      clearcoat: pbrSpec.clearcoat ?? 0.78,
      clearcoatRoughness: pbrSpec.clearcoatRoughness ?? 0.16,
      emissive: new THREE.Color(pbrSpec.emissive || '#000000'),
      emissiveIntensity: pbrSpec.emissiveIntensity ?? 0.03,
      envMapIntensity: 1.05
    });
    ['map', 'normalMap', 'bumpMap', 'roughnessMap'].forEach((k) => {
      if (mat[k]) mat[k].needsUpdate = true;
    });
    return mat;
  }

  getActiveModelPreset() {
    return this.modelPresets.get(this.activeModelPresetId) || this.modelPresets.values().next().value;
  }

  deleteModelPreset(presetId) {
    if (this.modelPresets.size <= 1) return null;
    const preset = this.modelPresets.get(presetId);
    if (!preset) return null;
    if (preset.boardImageTex) { try { preset.boardImageTex.dispose(); } catch {} }
    if (preset.floorImageTex) { try { preset.floorImageTex.dispose(); } catch {} }
    this.modelPresets.delete(presetId);
    const nextId = this.modelPresets.keys().next().value;
    if (this.activeModelPresetId === presetId) {
      this.activeModelPresetId = nextId;
    }
    return { deleted: preset, nextId };
  }

  listModelPresets() {
    return Array.from(this.modelPresets.values());
  }

  renameModelPreset(presetId, newName) {
    const trimmed = String(newName || '').trim();
    if (!trimmed) return null;
    const preset = this.modelPresets.get(presetId);
    if (!preset) return null;
    preset.name = trimmed;
    return preset;
  }

  applyPresetNameOverrides(overrides = {}) {
    if (!overrides || typeof overrides !== 'object') return;
    for (const [id, name] of Object.entries(overrides)) {
      const trimmed = String(name || '').trim();
      if (trimmed && this.modelPresets.has(id)) {
        this.modelPresets.get(id).name = trimmed;
      }
    }
  }

  setPresetSplitSides(presetId, enabled) {
    const preset = this.modelPresets.get(presetId);
    if (!preset) return false;
    preset.splitSideModels = Boolean(enabled);
    if (preset.id === this.activeModelPresetId) {
      for (const entry of this.pieces.values()) {
        this.rebuildPieceVisual(entry);
      }
    }
    return true;
  }

  applyPresetSplitSides(splitMap = {}) {
    if (!splitMap || typeof splitMap !== 'object') return;
    for (const [id, enabled] of Object.entries(splitMap)) {
      if (this.modelPresets.has(id)) {
        this.modelPresets.get(id).splitSideModels = Boolean(enabled);
      }
    }
  }

  createCustomModelPreset(name, baseStyle = 'heritage', forcedId = null) {
    const id = forcedId || `custom-set-${Date.now().toString(36)}`;
    if (this.modelPresets.has(id)) return this.modelPresets.get(id);
    const entry = {
      id,
      name: name || 'Custom GLB Set',
      nameMm: 'စိတ်ကြိုက် 3D အစုံ',
      desc: 'User-authored whole GLB preset (Board, Side Boards & all 6 Pieces).',
      style: baseStyle,
      customGlb: true,
      splitSideModels: false,
      pieceProtos: this.buildStylePrototypes(baseStyle),
      sidePieceProtos: { red: {}, black: {} },
      boardGlb: null,
      boardImageTex: null,
      boardImageName: null,
      trayLeftGlb: null,
      trayRightGlb: null,
      floorGlb: null,
      floorImageTex: null,
      floorImageName: null,
      glbRecords: {},
      slotNames: {}
    };
    this.modelPresets.set(id, entry);
    return entry;
  }

  exportPresetsSnapshot() {
    const customPresets = [];
    const perGlbUiEdits = {};
    for (const p of this.modelPresets.values()) {
      if (p.customGlb) {
        customPresets.push({ id: p.id, name: p.name, style: p.style });
      }
      if (p.glbRecords) {
        for (const [slotKey, rec] of Object.entries(p.glbRecords)) {
          if (rec?.uiState) {
            perGlbUiEdits[`${p.id}::${slotKey}`] = structuredClone(rec.uiState);
          }
        }
      }
    }
    return { customPresets, perGlbUiEdits };
  }

  activateModelPreset(presetId, board) {
    const preset = this.modelPresets.get(presetId);
    if (!preset) return false;
    this.activeModelPresetId = presetId;

    // Rebuild all live pieces using the preset's prototypes
    for (const entry of this.pieces.values()) {
      this.rebuildPieceVisual(entry);
    }

    // Also update Board, Side Boards & Under-Board Floor/Carpet from the whole preset!
    if (board) {
      if (preset.boardGlb) {
        board.applyPresetBoardImage(null);
        board.replaceWithGLB(preset.boardGlb, board.overwriteBoardGlbMat, preset.glbRecords?.board || null);
      } else {
        board.glbRecords.board = null;
        board.buildProceduralBoard(preset.style);
        board.applyPresetBoardImage(preset.boardImageTex || null);
      }

      if (preset.trayLeftGlb) {
        board.replaceTrayWithGLB('left', preset.trayLeftGlb, board.overwriteSideGlbMat, preset.glbRecords?.trayLeft || null);
      } else {
        board.glbRecords.trayLeft = null;
        board.buildProceduralTray('left', preset.style);
      }

      if (preset.trayRightGlb) {
        board.replaceTrayWithGLB('right', preset.trayRightGlb, board.overwriteSideGlbMat, preset.glbRecords?.trayRight || null);
      } else {
        board.glbRecords.trayRight = null;
        board.buildProceduralTray('right', preset.style);
      }

      if (preset.floorGlb) {
        board.applyPresetFloorImage(null);
        board.replaceFloorWithGLB(preset.floorGlb, board.overwriteFloorGlbMat, preset.glbRecords?.floorSurface || null);
      } else {
        board.floorGlbCache = null;
        board.glbRecords.floorSurface = null;
        board.applyPresetFloorImage(preset.floorImageTex || null);
      }
    }
    return true;
  }

  getGlbMaterialRecord(slotKey) {
    const preset = this.getActiveModelPreset();
    return preset?.glbRecords?.[slotKey] || null;
  }

  // Assign a custom GLB into a slot of any specified Model Preset WITHOUT touching its native textures/shader!
  setGlbInPreset(presetId, slotKey, glbScene, fileName, board) {
    const preset = this.modelPresets.get(presetId) || this.getActiveModelPreset();
    const isActive = preset.id === this.activeModelPresetId;
    if (!preset.slotNames) preset.slotNames = {};
    if (!preset.glbRecords) preset.glbRecords = {};
    preset.slotNames[slotKey] = fileName;

    if (slotKey === 'board') {
      preset.boardGlb = glbScene;
      if (preset.boardImageTex) { try { preset.boardImageTex.dispose(); } catch {} }
      preset.boardImageTex = null;
      preset.boardImageName = null;
      preset.glbRecords.board = isActive
        ? (board?.replaceWithGLB(glbScene) || null)
        : captureGlbMaterials(glbScene);
      return preset.glbRecords.board;
    }
    if (slotKey === 'trayLeft') {
      preset.trayLeftGlb = glbScene;
      preset.glbRecords.trayLeft = isActive
        ? (board?.replaceTrayWithGLB('left', glbScene) || null)
        : captureGlbMaterials(glbScene);
      return preset.glbRecords.trayLeft;
    }
    if (slotKey === 'trayRight') {
      preset.trayRightGlb = glbScene;
      preset.glbRecords.trayRight = isActive
        ? (board?.replaceTrayWithGLB('right', glbScene) || null)
        : captureGlbMaterials(glbScene);
      return preset.glbRecords.trayRight;
    }
    if (slotKey === 'floorSurface') {
      preset.floorGlb = glbScene;
      if (preset.floorImageTex) { try { preset.floorImageTex.dispose(); } catch {} }
      preset.floorImageTex = null;
      preset.floorImageName = null;
      preset.glbRecords.floorSurface = isActive
        ? (board?.replaceFloorWithGLB(glbScene) || null)
        : captureGlbMaterials(glbScene);
      return preset.glbRecords.floorSurface;
    }

    // Piece prototype normalization (supports both shared 'K'..'P' and per-side 'red_K'..'black_P' slots)
    const parsed = parsePieceSlotKey(slotKey);
    if (!parsed) return null;
    const spec = METRIC.PIECES[parsed.type];
    if (!spec) return null;
    const clone = glbScene.clone(true);
    const wrapper = new THREE.Group();
    wrapper.name = `CustomPieceGLB_${slotKey}`;
    wrapper.add(clone);

    const { box } = computeMeshBoundingBox(wrapper);
    const size = new THREE.Vector3();
    box.getSize(size);
    const safeH = size.y > 1e-5 ? size.y : Math.max(size.x, size.z, 1);
    const scale = spec.height / safeH;
    wrapper.scale.setScalar(scale);

    const { box: box2 } = computeMeshBoundingBox(wrapper);
    const center2 = new THREE.Vector3();
    box2.getCenter(center2);
    wrapper.position.x -= center2.x;
    wrapper.position.z -= center2.z;
    wrapper.position.y -= box2.min.y;

    const record = captureGlbMaterials(wrapper);
    preset.glbRecords[slotKey] = record;

    wrapper.traverse((obj) => {
      if (obj.isMesh) {
        ensureCleanUVs(obj.geometry, true);
        obj.userData.isCustomGlb = true;
      }
    });

    const outer = new THREE.Group();
    outer.add(wrapper);
    if (parsed.side) {
      if (!preset.sidePieceProtos) preset.sidePieceProtos = { red: {}, black: {} };
      preset.sidePieceProtos[parsed.side][parsed.type] = outer;
      preset.splitSideModels = true;
    } else {
      preset.pieceProtos[parsed.type] = outer;
    }

    if (isActive) {
      for (const entry of this.pieces.values()) {
        if (entry.type === parsed.type && (!parsed.side || entry.side === parsed.side)) {
          this.rebuildPieceVisual(entry);
        }
      }
    }
    return record;
  }

  setImageInPreset(presetId, slotKey, texture, fileName, board) {
    const preset = this.modelPresets.get(presetId) || this.getActiveModelPreset();
    if (!preset) return;
    const isActive = preset.id === this.activeModelPresetId;
    if (slotKey === 'board') {
      if (preset.boardImageTex && preset.boardImageTex !== texture) { try { preset.boardImageTex.dispose(); } catch {} }
      preset.boardGlb = null;
      if (preset.glbRecords) delete preset.glbRecords.board;
      if (preset.slotNames) delete preset.slotNames.board;
      preset.boardImageTex = texture;
      preset.boardImageName = fileName;
      if (isActive && board) {
        board.glbRecords.board = null;
        board.buildProceduralBoard(preset.style);
        board.applyPresetBoardImage(texture);
      }
    } else if (slotKey === 'floorSurface') {
      if (preset.floorImageTex && preset.floorImageTex !== texture) { try { preset.floorImageTex.dispose(); } catch {} }
      preset.floorGlb = null;
      if (preset.glbRecords) delete preset.glbRecords.floorSurface;
      if (preset.slotNames) delete preset.slotNames.floorSurface;
      preset.floorImageTex = texture;
      preset.floorImageName = fileName;
      if (isActive && board) {
        board.floorGlbCache = null;
        board.glbRecords.floorSurface = null;
        board.applyPresetFloorImage(texture);
      }
    }
  }

  clearImageInActivePreset(slotKey, board) {
    const preset = this.getActiveModelPreset();
    if (!preset) return;
    if (slotKey === 'board') {
      if (preset.boardImageTex) { try { preset.boardImageTex.dispose(); } catch {} }
      preset.boardImageTex = null;
      preset.boardImageName = null;
      if (board && !preset.boardGlb) board.applyPresetBoardImage(null);
    } else if (slotKey === 'floorSurface') {
      if (preset.floorImageTex) { try { preset.floorImageTex.dispose(); } catch {} }
      preset.floorImageTex = null;
      preset.floorImageName = null;
      if (board && !preset.floorGlb) board.applyPresetFloorImage(null);
    }
  }

  setGlbInActivePreset(slotKey, glbScene, fileName, board) {
    return this.setGlbInPreset(this.activeModelPresetId, slotKey, glbScene, fileName, board);
  }

  clearGlbInActivePreset(slotKey, board) {
    const preset = this.getActiveModelPreset();
    if (preset.slotNames) delete preset.slotNames[slotKey];
    if (preset.glbRecords) delete preset.glbRecords[slotKey];

    if (slotKey === 'board') {
      preset.boardGlb = null;
      if (board) {
        board.glbRecords.board = null;
        board.buildProceduralBoard(preset.style);
      }
      return;
    }
    if (slotKey === 'trayLeft') {
      preset.trayLeftGlb = null;
      if (board) {
        board.glbRecords.trayLeft = null;
        board.buildProceduralTray('left', preset.style);
      }
      return;
    }
    if (slotKey === 'trayRight') {
      preset.trayRightGlb = null;
      if (board) {
        board.glbRecords.trayRight = null;
        board.buildProceduralTray('right', preset.style);
      }
      return;
    }
    if (slotKey === 'floorSurface') {
      preset.floorGlb = null;
      if (board) {
        board.floorGlbCache = null;
        board.glbRecords.floorSurface = null;
        board.buildProceduralFloorPlane();
      }
      return;
    }

    const parsed = parsePieceSlotKey(slotKey);
    if (parsed) {
      if (parsed.side) {
        if (preset.sidePieceProtos?.[parsed.side]) {
          delete preset.sidePieceProtos[parsed.side][parsed.type];
        }
        for (const entry of this.pieces.values()) {
          if (entry.type === parsed.type && entry.side === parsed.side) this.rebuildPieceVisual(entry);
        }
      } else {
        preset.pieceProtos[parsed.type] = buildPiecePrototype(parsed.type, preset.style);
        for (const entry of this.pieces.values()) {
          if (entry.type === parsed.type) this.rebuildPieceVisual(entry);
        }
      }
    }
  }

  cloneVisualForPiece(type, side) {
    const preset = this.getActiveModelPreset();
    const sideSlotKey = `${side}_${type}`;
    const useSideProto = Boolean(preset.splitSideModels && preset.sidePieceProtos?.[side]?.[type]);
    const proto = useSideProto ? preset.sidePieceProtos[side][type] : preset.pieceProtos[type];
    const visual = proto.clone(true);
    const mat = this.materials[side];
    const masterEnabled = Boolean(this.overwriteGlb[side]);
    const glbRecord = useSideProto
      ? (preset.glbRecords?.[sideSlotKey] || null)
      : (preset.glbRecords?.[type] || null);
    const sidePbr = this.lastSidePbr[side] || {};

    visual.traverse((obj) => {
      if (obj.isMesh) {
        if (!obj.userData.isCustomGlb) {
          // Procedural piece: always uses Red/Black side material
          obj.material = mat;
        } else if (masterEnabled) {
          // Layer 2 (Master Override Layer ON):
          // Default 'tint-preserve' keeps 100% of custom GLB textures + applies Master Hue/Sat/Val/Tint/Finish!
          // Optional 'full-replace' swaps to procedural Master material.
          if (sidePbr.masterMode === 'full-replace') {
            obj.material = mat;
          } else {
            obj.material = resolveMasterOverlayMaterial(obj, glbRecord, side, sidePbr, this.lastUseClearcoat);
          }
        } else {
          // Layer 1 (Base GLB Layer): renders untouched uploaded GLB + any per-GLB edits!
          obj.material = resolveNativeMaterial(obj, glbRecord);
        }
        // Write stencil=1 on piece pixels so depthTest:false move/capture rings stay masked cleanly behind 3D pieces
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          m.stencilWrite = true;
          m.stencilRef = 1;
          m.stencilFunc = THREE.AlwaysStencilFunc;
          m.stencilZPass = THREE.ReplaceStencilOp;
        });
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return visual;
  }

  rebuildPieceVisual(entry) {
    if (entry.visual) entry.anchor.remove(entry.visual);
    const visual = this.cloneVisualForPiece(entry.type, entry.side);
    const offset = this.pivotOffsets[entry.type] || [0, 0, 0];
    visual.position.set(offset[0] * 0.01, offset[1] * 0.01, offset[2] * 0.01);
    const rotDeg = this.pieceRotations?.[entry.side]?.[entry.type] ?? 0;
    visual.rotation.y = THREE.MathUtils.degToRad(rotDeg);
    visual.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.pieceId = entry.id;
        obj.userData.entityType = 'piece';
      }
    });
    entry.visual = visual;
    entry.anchor.add(visual);
  }

  setOverwriteGlbMaterials(side, overwrite) {
    this.overwriteGlb[side] = Boolean(overwrite);
    for (const entry of this.pieces.values()) {
      if (entry.side === side) this.rebuildPieceVisual(entry);
    }
  }

  // Apply one of the 4 Player Shader Presets (wooden | metal | marble | stone) + optional Color
  applyPlayerShaderPreset(side, shaderType, colorHex = null, pbrTargetObj = null, useClearcoat = true) {
    const shaderSpec = PLAYER_SHADER_PRESETS[shaderType] || PLAYER_SHADER_PRESETS.wooden;
    this.shaderTypes[side] = shaderSpec.id;
    const mat = this.materials[side];
    const custom = this.customTextures[side];
    const pack = getProceduralShaderTextures(shaderSpec.id);

    if (!custom.map) mat.map = pack.map.clone();
    if (!custom.normalMap) mat.normalMap = pack.normalMap.clone();
    if (!custom.bumpMap) mat.bumpMap = pack.bumpMap.clone();
    if (!custom.roughnessMap) mat.roughnessMap = pack.roughnessMap.clone();
    ['map', 'normalMap', 'bumpMap', 'roughnessMap'].forEach((k) => {
      if (mat[k]) mat[k].needsUpdate = true;
    });

    if (pbrTargetObj) {
      pbrTargetObj.shaderPreset = shaderSpec.id;
      if (colorHex) pbrTargetObj.color = colorHex;
      pbrTargetObj.roughness = shaderSpec.roughness;
      pbrTargetObj.metalness = shaderSpec.metalness;
      pbrTargetObj.clearcoat = shaderSpec.clearcoat;
      pbrTargetObj.clearcoatRoughness = shaderSpec.clearcoatRoughness;
      pbrTargetObj.normalScale = shaderSpec.normalScale;
      pbrTargetObj.bumpScale = shaderSpec.bumpScale;
      pbrTargetObj.emissiveIntensity = shaderSpec.emissiveIntensity;
      applyPbrAndUvToMaterial(mat, pbrTargetObj, useClearcoat);
    } else {
      if (colorHex) mat.color.set(colorHex);
      mat.roughness = shaderSpec.roughness;
      mat.metalness = shaderSpec.metalness;
      mat.clearcoat = useClearcoat ? shaderSpec.clearcoat : 0;
      mat.clearcoatRoughness = shaderSpec.clearcoatRoughness;
      mat.normalScale.set(shaderSpec.normalScale, shaderSpec.normalScale);
      mat.bumpScale = shaderSpec.bumpScale;
      mat.needsUpdate = true;
    }
  }

  setCustomTexture(side, slot, texture) {
    const mat = this.materials[side];
    const store = this.customTextures[side];
    if (store[slot] && store[slot] !== texture) {
      store[slot].dispose();
    }
    if (texture) {
      store[slot] = texture;
      mat[slot] = texture;
    } else {
      delete store[slot];
      const pack = getProceduralShaderTextures(this.shaderTypes[side] || 'wooden');
      mat[slot] = pack[slot] ? pack[slot].clone() : null;
      if (mat[slot]) mat[slot].needsUpdate = true;
    }
    mat.needsUpdate = true;
  }

  applyPbr(side, pbr, useClearcoat = true) {
    if (!pbr) return;
    const prevMode = this.lastSideMasterMode[side];
    const nextMode = pbr.masterMode || 'tint-preserve';
    this.lastSidePbr[side] = pbr;
    this.lastSideMasterMode[side] = nextMode;
    this.lastUseClearcoat = useClearcoat;

    applyPbrAndUvToMaterial(this.materials[side], pbr, useClearcoat);

    const wantMaster = Boolean(pbr.overwriteGlbMaterials);
    let needsRebuild = this.overwriteGlb[side] !== wantMaster || prevMode !== nextMode;

    // Self-heal: if Master tint overlay should be active, verify custom GLB pieces actually hold overlay materials
    if (!needsRebuild && wantMaster && nextMode !== 'full-replace') {
      for (const entry of this.pieces.values()) {
        if (entry.side !== side || !entry.visual) continue;
        entry.visual.traverse((obj) => {
          if (needsRebuild || !obj.isMesh || !obj.userData?.isCustomGlb) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          if (mats.some((m) => m && !m.userData?._masterUniforms)) {
            needsRebuild = true;
          }
        });
        if (needsRebuild) break;
      }
    }

    if (needsRebuild) {
      this.setOverwriteGlbMaterials(side, wantMaster);
    }

    // Live-update GPU Hue/Sat/Val/Tint & finish on all cached custom GLB overlay materials for this side!
    const preset = this.getActiveModelPreset();
    if (preset?.glbRecords) {
      Object.values(preset.glbRecords).forEach((rec) => {
        if (rec) syncAllCachedOverlaysForKey(rec, side, pbr, useClearcoat);
      });
    }
  }

  syncFromGameState(gameState) {
    const aliveIds = new Set();

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const cell = gameState.board[row][col];
        if (!cell) continue;
        aliveIds.add(cell.id);
        let entry = this.pieces.get(cell.id);
        if (!entry || entry.type !== cell.type) {
          if (entry) {
            this.root.remove(entry.anchor);
            this.pieces.delete(cell.id);
          }
          entry = this.createPieceInstance(cell);
        }
        const cal = getGridCalibration();
        const rotOffset = -THREE.MathUtils.degToRad(cal.rotationDeg || 0);
        const effScale = this.getEffectivePieceScale(cell.type, false);

        entry.col = col;
        entry.row = row;
        entry.captured = false;
        entry.anchor.visible = true;
        entry.anchor.position.copy(squareToWorld(col, row, 0));
        entry.anchor.rotation.set(0, (cell.side === 'red' ? Math.PI : 0) + rotOffset, 0);
        entry.anchor.scale.setScalar(effScale);
      }
    }

    const placeTray = (list, side) => {
      const trayX = side === 'red' ? -0.315 : 0.315;
      const trayTopY = -METRIC.BOARD_THICKNESS + METRIC.TRAY_THICKNESS * 0.65;
      list.forEach((p, i) => {
        aliveIds.add(p.id);
        let entry = this.pieces.get(p.id);
        if (!entry) entry = this.createPieceInstance(p);
        entry.captured = true;
        entry.col = -1;
        entry.row = -1;
        entry.anchor.visible = true;
        const rowIdx = Math.floor(i / 2);
        const colIdx = i % 2;
        const x = trayX + (colIdx - 0.5) * 0.036;
        const z = -0.155 + rowIdx * 0.044;
        entry.anchor.position.set(x, trayTopY, z);
        entry.anchor.rotation.set(0, side === 'red' ? Math.PI : 0, 0);
        entry.anchor.scale.setScalar(this.getEffectivePieceScale(p.type, true));
      });
    };

    placeTray(gameState.captured.red || [], 'red');
    placeTray(gameState.captured.black || [], 'black');

    for (const [id, entry] of this.pieces.entries()) {
      if (!aliveIds.has(id)) {
        this.root.remove(entry.anchor);
        this.pieces.delete(id);
      }
    }
  }

  createPieceInstance(pieceData) {
    const anchor = new THREE.Group();
    const spec = METRIC.PIECES[pieceData.type];
    anchor.name = `${pieceData.side}_${spec.nameEn}_${pieceData.id}`;
    anchor.userData = {
      entityType: 'piece',
      id: pieceData.id,
      pieceType: pieceData.type,
      side: pieceData.side,
      label: `${pieceData.side === 'red' ? 'Player 1' : 'Player 2'} ${spec.nameEn} (${spec.nameMm})`
    };

    const entry = {
      id: pieceData.id,
      type: pieceData.type,
      side: pieceData.side,
      anchor,
      visual: null,
      col: pieceData.col ?? -1,
      row: pieceData.row ?? -1,
      captured: false
    };
    this.rebuildPieceVisual(entry);
    this.root.add(anchor);
    this.pieces.set(pieceData.id, entry);
    return entry;
  }

  getEffectivePieceScale(type, captured = false) {
    const globalScale = getGridCalibration().pieceScale || 1.0;
    const typeScale = this.pieceScales[type] ?? 1.0;
    return globalScale * typeScale * (captured ? 0.82 : 1.0);
  }

  setPieceUniformScale(type, scaleVal) {
    if (!METRIC.PIECES[type]) return;
    const clamped = Math.max(0.02, Math.min(10.0, Number(scaleVal) || 1.0));
    this.pieceScales[type] = clamped;
    for (const entry of this.pieces.values()) {
      if (entry.type !== type) continue;
      entry.anchor.scale.setScalar(this.getEffectivePieceScale(type, entry.captured));
    }
  }

  setPieceFacingRotation(side, type, deg) {
    if ((side !== 'red' && side !== 'black') || !METRIC.PIECES[type]) return;
    const norm = ((Math.round(Number(deg) || 0) % 360) + 360) % 360;
    if (!this.pieceRotations[side]) this.pieceRotations[side] = { K: 0, G: 0, E: 0, H: 0, R: 0, P: 0 };
    this.pieceRotations[side][type] = norm;
    const rad = THREE.MathUtils.degToRad(norm);
    for (const entry of this.pieces.values()) {
      if (entry.side === side && entry.type === type && entry.visual) {
        entry.visual.rotation.y = rad;
      }
    }
  }

  applyPieceRotations(rotMap) {
    if (!rotMap) return;
    for (const side of ['red', 'black']) {
      if (!rotMap[side]) continue;
      for (const [type, deg] of Object.entries(rotMap[side])) {
        this.setPieceFacingRotation(side, type, deg);
      }
    }
  }

  repositionAllBoardPieces() {
    const cal = getGridCalibration();
    const rotOffset = -THREE.MathUtils.degToRad(cal.rotationDeg || 0);
    for (const entry of this.pieces.values()) {
      if (entry.captured) {
        entry.anchor.scale.setScalar(this.getEffectivePieceScale(entry.type, true));
        continue;
      }
      if (entry.col < 0 || entry.row < 0) continue;
      entry.anchor.position.copy(squareToWorld(entry.col, entry.row, 0));
      entry.anchor.rotation.set(0, (entry.side === 'red' ? Math.PI : 0) + rotOffset, 0);
      entry.anchor.scale.setScalar(this.getEffectivePieceScale(entry.type, false));
    }
  }

  getPieceById(id) {
    return this.pieces.get(id) || null;
  }

  getRaycastMeshes() {
    const meshes = [];
    for (const entry of this.pieces.values()) {
      if (!entry.anchor.visible || !entry.visual) continue;
      entry.visual.traverse((obj) => {
        if (obj.isMesh) meshes.push(obj);
      });
    }
    return meshes;
  }

  setPivotOffsetForType(type, offsetCm) {
    this.pivotOffsets[type] = [...offsetCm];
    for (const entry of this.pieces.values()) {
      if (entry.type === type && entry.visual) {
        entry.visual.position.set(offsetCm[0] * 0.01, offsetCm[1] * 0.01, offsetCm[2] * 0.01);
      }
    }
  }

  applyPivotPreset(pieceEntry, preset) {
    if (!pieceEntry || !pieceEntry.visual) return [0, 0, 0];
    const box = new THREE.Box3().setFromObject(pieceEntry.visual);
    const localPos = pieceEntry.visual.position.clone();
    const anchorPos = pieceEntry.anchor.position;
    const minY = box.min.y - anchorPos.y - localPos.y;
    const maxY = box.max.y - anchorPos.y - localPos.y;
    const midY = (minY + maxY) * 0.5;
    let offsetCm = [0, 0, 0];
    if (preset === 'bottom-center') offsetCm = [0, -minY * 100, 0];
    else if (preset === 'geometry-center') offsetCm = [0, -midY * 100, 0];
    else if (preset === 'top-center') offsetCm = [0, -maxY * 100, 0];
    this.setPivotOffsetForType(pieceEntry.type, offsetCm.map((n) => Number(n.toFixed(2))));
    return this.pivotOffsets[pieceEntry.type];
  }

  dispose() {
    this.materials.red.dispose();
    this.materials.black.dispose();
  }
}
