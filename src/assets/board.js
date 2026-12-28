import * as THREE from 'three';
import { METRIC, PLAYER_SHADER_PRESETS } from '../core/config.js?v=my7ov2bx';
import {
  generateBoardTextureSet,
  getProceduralShaderTextures,
  ensureCleanUVs,
  applyPbrAndUvToMaterial
} from './textures.js?v=my7ov2bx';
import { computeMeshBoundingBox } from './loaders.js?v=my7ov2bx';
import {
  captureGlbMaterials,
  resolveNativeMaterial,
  resolveMasterOverlayMaterial,
  syncAllCachedOverlaysForKey
} from './materialLayers.js?v=my7ov2bx';

// Dynamic calibrated grid parameters (synced with config.gridCalibration)
const _gridCal = {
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

export function getGridCalibration() {
  return _gridCal;
}

export function setGridCalibration(patch) {
  Object.assign(_gridCal, patch);
  if (_gridCal.lockAspect && patch.gridWidthCm !== undefined && patch.gridDepthCm === undefined) {
    _gridCal.gridDepthCm = _gridCal.gridWidthCm;
  }
}

export function squareToWorld(col, row, yOffset = 0) {
  const sqX = (_gridCal.gridWidthCm * 0.01) / 8;
  const sqZ = (_gridCal.gridDepthCm * 0.01) / 8;
  let lx = (col - 3.5) * sqX;
  let lz = (3.5 - row) * sqZ;

  if (_gridCal.rotationDeg) {
    const rad = THREE.MathUtils.degToRad(_gridCal.rotationDeg);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const rx = lx * c - lz * s;
    const rz = lx * s + lz * c;
    lx = rx;
    lz = rz;
  }

  return new THREE.Vector3(
    lx + _gridCal.offsetXCm * 0.01,
    _gridCal.surfaceYCm * 0.01 + yOffset,
    lz + _gridCal.offsetZCm * 0.01
  );
}

export function worldToSquare(x, z) {
  let lx = x - _gridCal.offsetXCm * 0.01;
  let lz = z - _gridCal.offsetZCm * 0.01;

  if (_gridCal.rotationDeg) {
    const rad = THREE.MathUtils.degToRad(-_gridCal.rotationDeg);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const rx = lx * c - lz * s;
    const rz = lx * s + lz * c;
    lx = rx;
    lz = rz;
  }

  const sqX = (_gridCal.gridWidthCm * 0.01) / 8;
  const sqZ = (_gridCal.gridDepthCm * 0.01) / 8;
  const col = Math.floor(lx / sqX + 4);
  const row = Math.floor(4 - lz / sqZ);
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  return { col, row };
}

export class SittuyinBoard {
  constructor(theme, textureScale = 1.0) {
    this.root = new THREE.Group();
    this.root.name = 'SittuyinBoard';
    this.root.userData = { entityType: 'board', id: 'board', label: 'Sittuyin Board (48×48 cm)' };

    this.meshContainer = new THREE.Group();
    this.meshContainer.name = 'BoardMeshContainer';
    this.root.add(this.meshContainer);

    this.textures = generateBoardTextureSet(theme, textureScale);
    this.customBoardTextures = {}; // slot -> THREE.Texture
    this.customSideBoardTextures = {};
    this.customFloorTextures = {};
    this.overwriteBoardGlbMat = false;
    this.overwriteSideGlbMat = false;
    this.overwriteFloorGlbMat = false;
    this.lastBoardPbr = null;
    this.lastSidePbr = null;
    this.lastFloorPbr = null;
    this.lastUseClearcoat = true;
    this.glbRecords = { board: null, trayLeft: null, trayRight: null, floorSurface: null };
    this.floorMode = 'plane'; // 'plane' | 'glb' | 'off'
    this.floorGlbCache = null;

    // Main Board Top Surface PBR Material
    this.surfaceMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      map: this.textures.map,
      normalMap: this.textures.normalMap,
      normalScale: new THREE.Vector2(theme.boardPbr.normalScale, theme.boardPbr.normalScale),
      bumpMap: this.textures.bumpMap,
      bumpScale: theme.boardPbr.bumpScale,
      roughnessMap: this.textures.roughnessMap,
      roughness: theme.boardPbr.roughness,
      metalness: theme.boardPbr.metalness,
      clearcoat: theme.boardPbr.clearcoat,
      clearcoatRoughness: theme.boardPbr.clearcoatRoughness,
      envMapIntensity: 0.95
    });

    this.sideMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(theme.boardBorder),
      roughness: 0.56,
      metalness: 0.04,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35
    });

    // Side Boards (Two captured-piece boards beside the chess board) PBR Material
    const woodPack = getProceduralShaderTextures('wooden');
    this.sideBoardMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#3b2414'),
      map: woodPack.map.clone(),
      normalMap: woodPack.normalMap.clone(),
      bumpMap: woodPack.bumpMap.clone(),
      roughnessMap: woodPack.roughnessMap.clone(),
      normalScale: new THREE.Vector2(0.8, 0.8),
      bumpScale: 0.0015,
      roughness: 0.48,
      metalness: 0.05,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.9
    });
    ['map', 'normalMap', 'bumpMap', 'roughnessMap'].forEach((k) => {
      if (this.sideBoardMaterial[k]) this.sideBoardMaterial[k].needsUpdate = true;
    });

    // Under-Board Floor / Table / Carpet PBR Material
    this.floorMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#2c231c'),
      map: woodPack.map.clone(),
      normalMap: woodPack.normalMap.clone(),
      bumpMap: woodPack.bumpMap.clone(),
      roughnessMap: woodPack.roughnessMap.clone(),
      normalScale: new THREE.Vector2(0.9, 0.9),
      bumpScale: 0.002,
      roughness: 0.72,
      metalness: 0.03,
      clearcoat: 0.12,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.85
    });
    ['map', 'normalMap', 'bumpMap', 'roughnessMap'].forEach((k) => {
      if (this.floorMaterial[k]) {
        this.floorMaterial[k].repeat.set(3, 3);
        this.floorMaterial[k].needsUpdate = true;
      }
    });

    this.buildProceduralBoard();

    // Two Replaceable Side Boards (Left = Red Captured Tray, Right = Black Captured Tray)
    this.trayLeftRoot = new THREE.Group();
    this.trayLeftRoot.name = 'LeftSideBoard';
    this.trayLeftRoot.position.set(-0.315, -METRIC.BOARD_THICKNESS, 0);
    this.trayLeftRoot.userData = { entityType: 'trayLeft', id: 'trayLeft', label: 'Left Side Board (Red Tray)' };

    this.trayLeftMesh = new THREE.Group();
    this.trayLeftRoot.add(this.trayLeftMesh);
    this.root.add(this.trayLeftRoot);

    this.trayRightRoot = new THREE.Group();
    this.trayRightRoot.name = 'RightSideBoard';
    this.trayRightRoot.position.set(0.315, -METRIC.BOARD_THICKNESS, 0);
    this.trayRightRoot.userData = { entityType: 'trayRight', id: 'trayRight', label: 'Right Side Board (Black Tray)' };

    this.trayRightMesh = new THREE.Group();
    this.trayRightRoot.add(this.trayRightMesh);
    this.root.add(this.trayRightRoot);

    this.buildProceduralTray('left');
    this.buildProceduralTray('right');

    // Suggestion Rings & Square Overlays group
    this.overlaysGroup = new THREE.Group();
    this.overlaysGroup.name = 'BoardOverlays';
    this.root.add(this.overlaysGroup);

    this.ringsGroup = new THREE.Group();
    this.ringsGroup.name = 'SuggestionRings';
    this.overlaysGroup.add(this.ringsGroup);

    this.highlightsGroup = new THREE.Group();
    this.highlightsGroup.name = 'SquareHighlights';
    this.overlaysGroup.add(this.highlightsGroup);

    this.showRings = true;
    this.ringGeometries = {
      move: new THREE.RingGeometry(0.011, 0.0165, 28),
      capture: new THREE.RingGeometry(0.0175, 0.0225, 32),
      square: new THREE.PlaneGeometry(METRIC.SQUARE_SIZE * 0.94, METRIC.SQUARE_SIZE * 0.94)
    };
    this.ringGeometries.move.rotateX(-Math.PI / 2);
    this.ringGeometries.capture.rotateX(-Math.PI / 2);
    this.ringGeometries.square.rotateX(-Math.PI / 2);

    // Stencil-masked against chess pieces (pieces write stencil=1) + depthTest:false so rings ALWAYS
    // appear crisply above sculpted/uneven custom GLB boards & gold diagonals without bleeding over pieces!
    const ringMat = (color, opacity) => new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthTest: false,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.NotEqualStencilFunc
    });

    this.ringMaterials = {
      move: ringMat(0x39d98a, 0.88),
      capture: ringMat(0xff4d5a, 0.92),
      promote: ringMat(0xf5c451, 0.94),
      selected: ringMat(0xf5b942, 0.30),
      lastMove: ringMat(0x5aa7ff, 0.22),
      check: ringMat(0xff2b3a, 0.42),
      setupValid: ringMat(0x38bdf8, 0.22)
    };

    const tableGeo = new THREE.PlaneGeometry(3.2, 3.2);
    tableGeo.rotateX(-Math.PI / 2);
    this.tableMat = new THREE.ShadowMaterial({ opacity: 0.36 });
    this.tableShadowMesh = new THREE.Mesh(tableGeo, this.tableMat);
    this.tableShadowMesh.position.y = -METRIC.BOARD_THICKNESS - 0.0082;
    this.tableShadowMesh.receiveShadow = true;
    this.root.add(this.tableShadowMesh);

    // Replaceable Under-Board Floor / Table / Carpet (Normal PBR Plane OR Custom GLB Table!)
    this.envFloorRoot = new THREE.Group();
    this.envFloorRoot.name = 'FloorTableCarpet';
    this.envFloorRoot.position.set(0, -0.0365, 0);
    this.envFloorRoot.userData = { entityType: 'floorSurface', id: 'floorSurface', label: 'Floor / Table / Carpet' };
    this.envFloorMesh = new THREE.Group();
    this.envFloorRoot.add(this.envFloorMesh);
    this.root.add(this.envFloorRoot);
    this.buildProceduralFloorPlane(1.5, 1.5);

    // 3D Grid Alignment Calibration Preview Overlay (for aligning custom GLB chess boards)
    this.alignmentOverlayGroup = this.buildAlignmentOverlay();
    this.alignmentOverlayGroup.visible = false;
    this.root.add(this.alignmentOverlayGroup);
  }

  buildAlignmentOverlay() {
    const group = new THREE.Group();
    group.name = 'GridAlignmentOverlay';

    const size = 1024;
    const pad = 64;
    const gridPx = size - pad * 2;
    const sq = gridPx / 8;

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        ctx.fillStyle = isLight ? 'rgba(56, 232, 255, 0.14)' : 'rgba(255, 209, 92, 0.08)';
        ctx.fillRect(pad + c * sq, pad + r * sq, sq, sq);

        const cx = pad + (c + 0.5) * sq;
        const cy = pad + (r + 0.5) * sq;
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy);
        ctx.lineTo(cx + 10, cy);
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx, cy + 10);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#38e8ff';
        ctx.fill();
      }
    }

    // Crisp 8x8 cyan grid lines
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      const p = pad + i * sq;
      ctx.beginPath();
      ctx.moveTo(p, pad);
      ctx.lineTo(p, pad + gridPx);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pad, p);
      ctx.lineTo(pad + gridPx, p);
      ctx.stroke();
    }

    // Outer white frame & gold Sit-ke diagonals
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, gridPx, gridPx);

    ctx.strokeStyle = '#ffd15c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad + gridPx, pad + gridPx);
    ctx.moveTo(pad + gridPx, pad);
    ctx.lineTo(pad, pad + gridPx);
    ctx.stroke();

    // File (a-h) and Rank (1-8) labels around the 8x8 border
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    ctx.font = 'bold 26px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    files.forEach((f, c) => {
      const x = pad + (c + 0.5) * sq;
      ctx.fillStyle = '#38e8ff';
      ctx.fillText(f, x, size - pad * 0.48);
      ctx.fillText(f, x, pad * 0.48);
    });
    for (let r = 0; r < 8; r++) {
      const y = pad + (r + 0.5) * sq;
      const rankNum = 8 - r;
      ctx.fillStyle = '#ffd15c';
      ctx.fillText(String(rankNum), pad * 0.48, y);
      ctx.fillText(String(rankNum), size - pad * 0.48, y);
    }

    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText('▲ PLAYER 1 (RANK 1) ▲', size * 0.5, size - 14);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('▼ PLAYER 2 (RANK 8) ▼', size * 0.5, 16);

    this.alignmentOverlayTex = new THREE.CanvasTexture(canvas);
    this.alignmentOverlayTex.colorSpace = THREE.SRGBColorSpace;
    this.alignmentOverlayTex.anisotropy = 8;
    this.alignmentOverlayTex.needsUpdate = true;

    const planeRatio = size / gridPx;
    const planeGeo = new THREE.PlaneGeometry(planeRatio, planeRatio);
    planeGeo.rotateX(-Math.PI / 2);
    const planeMat = new THREE.MeshBasicMaterial({
      map: this.alignmentOverlayTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    planeMesh.position.y = 0.0014;
    planeMesh.renderOrder = 10;
    group.add(planeMesh);

    this._syncAlignmentOverlayTransform(group);
    return group;
  }

  _syncAlignmentOverlayTransform(group = this.alignmentOverlayGroup) {
    if (!group) return;
    const cal = getGridCalibration();
    group.position.set(
      cal.offsetXCm * 0.01,
      cal.surfaceYCm * 0.01,
      cal.offsetZCm * 0.01
    );
    group.rotation.set(0, -THREE.MathUtils.degToRad(cal.rotationDeg || 0), 0);
    group.scale.set(cal.gridWidthCm * 0.01, 1, cal.gridDepthCm * 0.01);
  }

  applyGridCalibration(cal) {
    setGridCalibration(cal);
    this._syncAlignmentOverlayTransform();
    this.alignmentOverlayGroup.visible = Boolean(cal.showOverlay);
  }

  setAlignmentOverlayVisible(visible) {
    setGridCalibration({ showOverlay: Boolean(visible) });
    this.alignmentOverlayGroup.visible = Boolean(visible);
  }

  autoFitGridToBoardMesh() {
    const { box, foundMesh } = computeMeshBoundingBox(this.meshContainer);
    if (!foundMesh) return null;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const gridWidthCm = Number(Math.max(16, Math.min(80, size.x * 100 * 0.8333)).toFixed(2));
    const gridDepthCm = Number(Math.max(16, Math.min(80, size.z * 100 * 0.8333)).toFixed(2));
    return {
      gridWidthCm,
      gridDepthCm,
      offsetXCm: Number((center.x * 100).toFixed(2)),
      offsetZCm: Number((center.z * 100).toFixed(2)),
      surfaceYCm: Number((box.max.y * 100).toFixed(2))
    };
  }

  buildProceduralBoard(style = 'heritage') {
    this.clearContainer(this.meshContainer);

    const size = METRIC.BOARD_SIZE;
    const thick = style === 'pagoda' ? METRIC.BOARD_THICKNESS * 1.25 : METRIC.BOARD_THICKNESS;

    const topGeo = ensureCleanUVs(new THREE.BoxGeometry(size, thick, size));
    const materials = [
      this.sideMaterial,
      this.sideMaterial,
      this.surfaceMaterial,
      this.sideMaterial,
      this.sideMaterial,
      this.sideMaterial
    ];
    const mainSlab = new THREE.Mesh(topGeo, materials);
    mainSlab.position.y = -thick / 2;
    mainSlab.castShadow = true;
    mainSlab.receiveShadow = true;
    mainSlab.userData = { entityType: 'board', id: 'board', clickableBoard: true, isProcedural: true };
    this.meshContainer.add(mainSlab);

    const plinthW = style === 'pagoda' ? size + 0.024 : size + 0.016;
    const plinthGeo = ensureCleanUVs(new THREE.BoxGeometry(plinthW, 0.008, plinthW));
    const plinth = new THREE.Mesh(plinthGeo, this.sideMaterial);
    plinth.position.y = -thick - 0.004;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinth.userData = { isProcedural: true };
    this.meshContainer.add(plinth);

    if (style !== 'modern') {
      const cornerGeo = new THREE.BoxGeometry(0.022, thick + 0.002, 0.022);
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xc89b44,
        roughness: 0.32,
        metalness: 0.82
      });
      const half = size / 2 - 0.009;
      [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(([cx, cz]) => {
        const cap = new THREE.Mesh(cornerGeo, brassMat);
        cap.position.set(cx, -thick / 2 - 0.0015, cz);
        cap.castShadow = true;
        cap.userData = { isProcedural: true };
        this.meshContainer.add(cap);
      });
    }
  }

  buildProceduralTray(side, style = 'heritage') {
    const container = side === 'left' ? this.trayLeftMesh : this.trayRightMesh;
    const entityType = side === 'left' ? 'trayLeft' : 'trayRight';
    this.clearContainer(container);

    const w = METRIC.TRAY_WIDTH;
    const l = METRIC.TRAY_LENGTH;
    const h = METRIC.TRAY_THICKNESS;

    // Base tray slab
    const baseGeo = ensureCleanUVs(new THREE.BoxGeometry(w, h * 0.65, l));
    const base = new THREE.Mesh(baseGeo, this.sideBoardMaterial);
    base.position.y = h * 0.325;
    base.castShadow = true;
    base.receiveShadow = true;
    base.userData = { entityType, id: entityType, isProcedural: true };
    container.add(base);

    // Raised heritage rim rails around the side board
    const railH = style === 'modern' ? h * 0.35 : h * 0.55;
    const railT = 0.006;
    const longRailGeo = ensureCleanUVs(new THREE.BoxGeometry(railT, railH, l));
    const shortRailGeo = ensureCleanUVs(new THREE.BoxGeometry(w, railH, railT));

    [-w / 2 + railT / 2, w / 2 - railT / 2].forEach((rx) => {
      const m = new THREE.Mesh(longRailGeo, this.sideBoardMaterial);
      m.position.set(rx, h * 0.65 + railH * 0.5, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { entityType, id: entityType, isProcedural: true };
      container.add(m);
    });
    [-l / 2 + railT / 2, l / 2 - railT / 2].forEach((rz) => {
      const m = new THREE.Mesh(shortRailGeo, this.sideBoardMaterial);
      m.position.set(0, h * 0.65 + railH * 0.5, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { entityType, id: entityType, isProcedural: true };
      container.add(m);
    });
  }

  clearContainer(container) {
    while (container.children.length > 0) {
      const child = container.children[0];
      container.remove(child);
      child.traverse?.((obj) => {
        if (obj.isMesh && obj.userData?.isProcedural && obj.geometry) {
          obj.geometry.dispose();
        }
      });
    }
  }

  replaceWithGLB(sceneRoot, overwriteMat = this.overwriteBoardGlbMat, existingRecord = null) {
    this.clearContainer(this.meshContainer);
    const clone = sceneRoot.clone(true);
    const wrapper = new THREE.Group();
    wrapper.name = 'CustomBoardGLBWrapper';
    wrapper.add(clone);

    const { box } = computeMeshBoundingBox(wrapper);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxHoriz = Math.max(size.x, size.z);
    const safeSpan = maxHoriz > 1e-5 ? maxHoriz : (size.y > 1e-5 ? size.y : 1);
    const scale = METRIC.BOARD_SIZE / safeSpan;
    wrapper.scale.setScalar(scale);

    const { box: box2 } = computeMeshBoundingBox(wrapper);
    const center2 = new THREE.Vector3();
    box2.getCenter(center2);
    wrapper.position.x -= center2.x;
    wrapper.position.z -= center2.z;
    wrapper.position.y -= box2.max.y;

    // Capture untouched native GLB materials (Layer 1) WITHOUT modifying them
    const record = existingRecord || captureGlbMaterials(wrapper);
    this.glbRecords.board = record;

    wrapper.traverse((obj) => {
      if (obj.isMesh) {
        ensureCleanUVs(obj.geometry, true);
        obj.material = this._pickBoardGlbMaterial(obj, record, overwriteMat);
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = {
          ...obj.userData,
          entityType: 'board',
          id: 'board',
          clickableBoard: true,
          isCustomGlb: true
        };
      }
    });
    this.meshContainer.add(wrapper);
    return record;
  }

  _pickBoardGlbMaterial(obj, record, masterEnabled) {
    if (!masterEnabled) return resolveNativeMaterial(obj, record);
    if (this.lastBoardPbr?.masterMode === 'full-replace') return this.surfaceMaterial;
    return resolveMasterOverlayMaterial(obj, record, 'board', this.lastBoardPbr || {}, this.lastUseClearcoat);
  }

  _pickSideGlbMaterial(obj, record, sideKey, masterEnabled) {
    if (!masterEnabled) return resolveNativeMaterial(obj, record);
    if (this.lastSidePbr?.masterMode === 'full-replace') return this.sideBoardMaterial;
    return resolveMasterOverlayMaterial(obj, record, sideKey, this.lastSidePbr || {}, this.lastUseClearcoat);
  }

  replaceTrayWithGLB(side, sceneRoot, overwriteMat = this.overwriteSideGlbMat, existingRecord = null) {
    const container = side === 'left' ? this.trayLeftMesh : this.trayRightMesh;
    const entityType = side === 'left' ? 'trayLeft' : 'trayRight';
    this.clearContainer(container);

    const clone = sceneRoot.clone(true);
    const wrapper = new THREE.Group();
    wrapper.name = `CustomTrayGLB_${side}`;
    wrapper.add(clone);

    const { box } = computeMeshBoundingBox(wrapper);
    const size = new THREE.Vector3();
    box.getSize(size);

    const longest = Math.max(size.z, size.x);
    const safeSpan = longest > 1e-5 ? longest : (size.y > 1e-5 ? size.y : 1);
    const scale = METRIC.TRAY_LENGTH / safeSpan;
    wrapper.scale.setScalar(scale);

    const { box: box2 } = computeMeshBoundingBox(wrapper);
    const center2 = new THREE.Vector3();
    box2.getCenter(center2);
    wrapper.position.x -= center2.x;
    wrapper.position.z -= center2.z;
    wrapper.position.y -= box2.min.y;

    const record = existingRecord || captureGlbMaterials(wrapper);
    this.glbRecords[entityType] = record;

    wrapper.traverse((obj) => {
      if (obj.isMesh) {
        ensureCleanUVs(obj.geometry, true);
        obj.material = this._pickSideGlbMaterial(obj, record, entityType, overwriteMat);
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = {
          ...obj.userData,
          entityType,
          id: entityType,
          isCustomGlb: true
        };
      }
    });
    container.add(wrapper);
    return record;
  }

  buildProceduralFloorPlane(widthM = 1.5, depthM = 1.5) {
    this.clearContainer(this.envFloorMesh);
    const geo = ensureCleanUVs(new THREE.PlaneGeometry(widthM, depthM));
    geo.rotateX(-Math.PI / 2);
    const plane = new THREE.Mesh(geo, this.floorMaterial);
    plane.receiveShadow = true;
    plane.userData = { entityType: 'floorSurface', id: 'floorSurface', isProcedural: true };
    this.envFloorMesh.add(plane);
    this.tableShadowMesh.visible = false;
  }

  _pickFloorGlbMaterial(obj, record, masterEnabled) {
    if (!masterEnabled) return resolveNativeMaterial(obj, record);
    if (this.lastFloorPbr?.masterMode === 'full-replace') return this.floorMaterial;
    return resolveMasterOverlayMaterial(obj, record, 'floorSurface', this.lastFloorPbr || {}, this.lastUseClearcoat);
  }

  replaceFloorWithGLB(sceneRoot, overwriteMat = this.overwriteFloorGlbMat, existingRecord = null) {
    this.floorGlbCache = sceneRoot;
    this.clearContainer(this.envFloorMesh);
    const clone = sceneRoot.clone(true);
    const wrapper = new THREE.Group();
    wrapper.name = 'CustomFloorTableGLB';
    wrapper.add(clone);

    const { box } = computeMeshBoundingBox(wrapper);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxHoriz = Math.max(size.x, size.z);
    const safeSpan = maxHoriz > 1e-5 ? maxHoriz : 1;
    // Default table/carpet footprint ~1.4m wide so chess board + both trays sit nicely centered on top
    const scale = 1.4 / safeSpan;
    wrapper.scale.setScalar(scale);

    const { box: box2 } = computeMeshBoundingBox(wrapper);
    const center2 = new THREE.Vector3();
    box2.getCenter(center2);
    wrapper.position.x -= center2.x;
    wrapper.position.z -= center2.z;
    wrapper.position.y -= box2.max.y;

    const record = existingRecord || captureGlbMaterials(wrapper);
    this.glbRecords.floorSurface = record;

    wrapper.traverse((obj) => {
      if (obj.isMesh) {
        ensureCleanUVs(obj.geometry, true);
        obj.material = this._pickFloorGlbMaterial(obj, record, overwriteMat);
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = {
          ...obj.userData,
          entityType: 'floorSurface',
          id: 'floorSurface',
          isCustomGlb: true
        };
      }
    });
    this.envFloorMesh.add(wrapper);
    this.floorMode = 'glb';
    this.envFloorRoot.visible = true;
    this.tableShadowMesh.visible = false;
    return record;
  }

  applyFloorSurfaceConfig(cfg) {
    if (!cfg) return;
    this.floorMode = cfg.mode || 'plane';
    this.envFloorRoot.position.y = (cfg.yOffsetCm ?? -3.65) * 0.01;
    if (this.floorMode === 'off') {
      this.envFloorRoot.visible = false;
      this.tableShadowMesh.visible = true;
    } else if (this.floorMode === 'glb' && this.floorGlbCache) {
      this.envFloorRoot.visible = true;
      this.tableShadowMesh.visible = false;
      this.replaceFloorWithGLB(this.floorGlbCache, this.overwriteFloorGlbMat, this.glbRecords.floorSurface);
    } else {
      this.envFloorRoot.visible = true;
      this.tableShadowMesh.visible = false;
      this.buildProceduralFloorPlane(cfg.widthM || 1.5, cfg.depthM || 1.5);
    }
  }

  setOverwriteGlbMaterials(target, overwrite) {
    if (target === 'board') {
      this.overwriteBoardGlbMat = Boolean(overwrite);
      this.meshContainer.traverse((obj) => {
        if (obj.isMesh && obj.userData.isCustomGlb) {
          obj.material = this._pickBoardGlbMaterial(obj, this.glbRecords.board, this.overwriteBoardGlbMat);
        }
      });
    } else if (target === 'sideBoards') {
      this.overwriteSideGlbMat = Boolean(overwrite);
      [
        { c: this.trayLeftMesh, rec: this.glbRecords.trayLeft, key: 'trayLeft' },
        { c: this.trayRightMesh, rec: this.glbRecords.trayRight, key: 'trayRight' }
      ].forEach(({ c, rec, key }) => {
        c.traverse((obj) => {
          if (obj.isMesh && obj.userData.isCustomGlb) {
            obj.material = this._pickSideGlbMaterial(obj, rec, key, this.overwriteSideGlbMat);
          }
        });
      });
    } else if (target === 'floorSurface') {
      this.overwriteFloorGlbMat = Boolean(overwrite);
      this.envFloorMesh.traverse((obj) => {
        if (obj.isMesh && obj.userData.isCustomGlb) {
          obj.material = this._pickFloorGlbMaterial(obj, this.glbRecords.floorSurface, this.overwriteFloorGlbMat);
        }
      });
    }
  }

  applyShaderPresetToTarget(target, shaderType) {
    const pack = getProceduralShaderTextures(shaderType);
    const mat = target === 'board' ? this.surfaceMaterial : target === 'floorSurface' ? this.floorMaterial : this.sideBoardMaterial;
    const customStore = target === 'board' ? this.customBoardTextures : target === 'floorSurface' ? this.customFloorTextures : this.customSideBoardTextures;

    if (target === 'sideBoards' || target === 'floorSurface') {
      if (!customStore.map) mat.map = pack.map.clone();
      if (!customStore.normalMap) mat.normalMap = pack.normalMap.clone();
      if (!customStore.bumpMap) mat.bumpMap = pack.bumpMap.clone();
      if (!customStore.roughnessMap) mat.roughnessMap = pack.roughnessMap.clone();
    } else {
      if (!customStore.normalMap) mat.normalMap = shaderType === 'wooden' ? this.textures.normalMap : pack.normalMap.clone();
      if (!customStore.roughnessMap) mat.roughnessMap = shaderType === 'wooden' ? this.textures.roughnessMap : pack.roughnessMap.clone();
    }
    ['map', 'normalMap', 'bumpMap', 'roughnessMap'].forEach((k) => {
      if (mat[k]) mat[k].needsUpdate = true;
    });
    mat.needsUpdate = true;
  }

  setCustomTexture(target, slot, texture, { disposeOld = true } = {}) {
    const mat = target === 'board' ? this.surfaceMaterial : target === 'floorSurface' ? this.floorMaterial : this.sideBoardMaterial;
    const store = target === 'board' ? this.customBoardTextures : target === 'floorSurface' ? this.customFloorTextures : this.customSideBoardTextures;
    if (disposeOld && store[slot] && store[slot] !== texture) {
      store[slot].dispose();
    }
    if (texture) {
      store[slot] = texture;
      mat[slot] = texture;
    } else {
      delete store[slot];
      if (target === 'board') {
        mat[slot] = this.textures[slot] || null;
      } else {
        const pack = getProceduralShaderTextures('wooden');
        mat[slot] = pack[slot] ? pack[slot].clone() : null;
      }
    }
    mat.needsUpdate = true;
  }

  applyPresetBoardImage(texture) {
    this.setCustomTexture('board', 'map', texture || null, { disposeOld: false });
    if (texture) {
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.repeat.set(1, 1);
      texture.offset.set(0, 0);
      texture.needsUpdate = true;
      this.surfaceMaterial.color.set('#ffffff');
      this.surfaceMaterial.needsUpdate = true;
    }
  }

  applyPresetFloorImage(texture) {
    this.setCustomTexture('floorSurface', 'map', texture || null, { disposeOld: false });
    if (texture) {
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.repeat.set(1, 1);
      texture.offset.set(0, 0);
      texture.needsUpdate = true;
      this.floorMaterial.color.set('#ffffff');
      this.floorMaterial.needsUpdate = true;
    }
  }

  applyTheme(theme, textureScale = 1.0) {
    const oldTextures = this.textures;
    this.textures = generateBoardTextureSet(theme, textureScale);

    if (!this.customBoardTextures.map) this.surfaceMaterial.map = this.textures.map;
    if (!this.customBoardTextures.normalMap) this.surfaceMaterial.normalMap = this.textures.normalMap;
    if (!this.customBoardTextures.bumpMap) this.surfaceMaterial.bumpMap = this.textures.bumpMap;
    if (!this.customBoardTextures.roughnessMap) this.surfaceMaterial.roughnessMap = this.textures.roughnessMap;

    this.surfaceMaterial.roughness = theme.boardPbr.roughness;
    this.surfaceMaterial.metalness = theme.boardPbr.metalness;
    this.surfaceMaterial.clearcoat = theme.boardPbr.clearcoat;
    this.surfaceMaterial.clearcoatRoughness = theme.boardPbr.clearcoatRoughness;
    this.surfaceMaterial.normalScale.set(theme.boardPbr.normalScale, theme.boardPbr.normalScale);
    this.surfaceMaterial.bumpScale = theme.boardPbr.bumpScale;
    this.surfaceMaterial.needsUpdate = true;

    this.sideMaterial.color.set(theme.boardBorder);
    this.sideMaterial.needsUpdate = true;

    if (!this.customSideBoardTextures.map) {
      this.sideBoardMaterial.color.set(theme.boardBorder);
      this.sideBoardMaterial.needsUpdate = true;
    }

    if (oldTextures) oldTextures.dispose();
  }

  applyPbr(pbr, useClearcoat = true) {
    this.lastBoardPbr = pbr;
    this.lastUseClearcoat = useClearcoat;
    applyPbrAndUvToMaterial(this.surfaceMaterial, pbr, useClearcoat);
    this.setOverwriteGlbMaterials('board', pbr.overwriteGlbMaterials ?? false);
    if (this.glbRecords.board) {
      syncAllCachedOverlaysForKey(this.glbRecords.board, 'board', pbr, useClearcoat);
    }
  }

  applySideBoardsPbr(pbr, useClearcoat = true) {
    this.lastSidePbr = pbr;
    this.lastUseClearcoat = useClearcoat;
    applyPbrAndUvToMaterial(this.sideBoardMaterial, pbr, useClearcoat);
    this.setOverwriteGlbMaterials('sideBoards', pbr.overwriteGlbMaterials ?? false);
    if (this.glbRecords.trayLeft) syncAllCachedOverlaysForKey(this.glbRecords.trayLeft, 'trayLeft', pbr, useClearcoat);
    if (this.glbRecords.trayRight) syncAllCachedOverlaysForKey(this.glbRecords.trayRight, 'trayRight', pbr, useClearcoat);
  }

  applyFloorPbr(pbr, useClearcoat = true) {
    if (!pbr) return;
    this.lastFloorPbr = pbr;
    this.lastUseClearcoat = useClearcoat;
    applyPbrAndUvToMaterial(this.floorMaterial, pbr, useClearcoat);
    this.setOverwriteGlbMaterials('floorSurface', pbr.overwriteGlbMaterials ?? false);
    if (this.glbRecords.floorSurface) {
      syncAllCachedOverlaysForKey(this.glbRecords.floorSurface, 'floorSurface', pbr, useClearcoat);
    }
  }

  setPivotOffset(offsetCm, target = 'board') {
    const c =
      target === 'trayLeft'
        ? this.trayLeftMesh
        : target === 'trayRight'
        ? this.trayRightMesh
        : target === 'floorSurface'
        ? this.envFloorMesh
        : this.meshContainer;
    c.position.set(
      (offsetCm[0] || 0) * 0.01,
      (offsetCm[1] || 0) * 0.01,
      (offsetCm[2] || 0) * 0.01
    );
  }

  setShowRings(visible) {
    this.showRings = Boolean(visible);
    this.ringsGroup.visible = this.showRings;
  }

  clearOverlays() {
    while (this.ringsGroup.children.length) this.ringsGroup.remove(this.ringsGroup.children[0]);
    while (this.highlightsGroup.children.length) this.highlightsGroup.remove(this.highlightsGroup.children[0]);
  }

  renderLegalMoves(moves = [], options = {}) {
    this.clearOverlays();

    const cal = getGridCalibration();
    const scaleX = (cal.gridWidthCm * 0.01 / 8) / METRIC.SQUARE_SIZE;
    const scaleZ = (cal.gridDepthCm * 0.01 / 8) / METRIC.SQUARE_SIZE;
    const rotY = -THREE.MathUtils.degToRad(cal.rotationDeg || 0);

    const placeSqMesh = (mesh, col, row, yOff, order = 1) => {
      mesh.position.copy(squareToWorld(col, row, yOff));
      mesh.rotation.y = rotY;
      mesh.scale.set(scaleX, 1, scaleZ);
      mesh.renderOrder = order;
      return mesh;
    };

    if (options.lastMove) {
      [options.lastMove.from, options.lastMove.to].forEach((sq) => {
        if (!sq) return;
        const m = placeSqMesh(new THREE.Mesh(this.ringGeometries.square, this.ringMaterials.lastMove), sq.col, sq.row, 0.0005, 1);
        this.highlightsGroup.add(m);
      });
    }

    if (options.selectedSquare) {
      const m = placeSqMesh(new THREE.Mesh(this.ringGeometries.square, this.ringMaterials.selected), options.selectedSquare.col, options.selectedSquare.row, 0.0007, 1);
      this.highlightsGroup.add(m);
    }

    if (options.checkSquare) {
      const m = placeSqMesh(new THREE.Mesh(this.ringGeometries.square, this.ringMaterials.check), options.checkSquare.col, options.checkSquare.row, 0.0008, 1);
      this.highlightsGroup.add(m);
    }

    if (options.setupValidSquares) {
      options.setupValidSquares.forEach((sq) => {
        const m = placeSqMesh(new THREE.Mesh(this.ringGeometries.square, this.ringMaterials.setupValid), sq.col, sq.row, 0.0006, 1);
        this.ringsGroup.add(m);
      });
    }

    moves.forEach((mv) => {
      const mat = mv.isPromotion
        ? this.ringMaterials.promote
        : mv.capture
        ? this.ringMaterials.capture
        : this.ringMaterials.move;
      const geo = mv.capture ? this.ringGeometries.capture : this.ringGeometries.move;
      const ring = placeSqMesh(new THREE.Mesh(geo, mat), mv.to.col, mv.to.row, 0.0012, 2);
      ring.userData.targetSquare = { col: mv.to.col, row: mv.to.row };
      this.ringsGroup.add(ring);
    });

    this.ringsGroup.visible = this.showRings;
  }

  getBoardRayTargets() {
    const targets = [];
    this.meshContainer.traverse((obj) => {
      if (obj.isMesh) targets.push(obj);
    });
    return targets;
  }

  getSideBoardRayTargets() {
    const targets = [];
    [this.trayLeftMesh, this.trayRightMesh].forEach((c) => {
      c.traverse((obj) => {
        if (obj.isMesh) targets.push(obj);
      });
    });
    return targets;
  }

  getFloorRayTargets() {
    const targets = [];
    if (this.envFloorRoot.visible) {
      this.envFloorMesh.traverse((obj) => {
        if (obj.isMesh) targets.push(obj);
      });
    }
    return targets;
  }

  dispose() {
    this.textures?.dispose();
    this.surfaceMaterial.dispose();
    this.sideMaterial.dispose();
    this.sideBoardMaterial.dispose();
    Object.values(this.ringGeometries).forEach((g) => g.dispose());
    Object.values(this.ringMaterials).forEach((m) => m.dispose());
  }
}
