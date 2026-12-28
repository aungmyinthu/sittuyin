import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GRAPHICS_PRESETS, CAMERA_PRESETS } from './config.js?v=my7ooznw';

const CAM_EASINGS = {
  linear: (t) => t,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  easeInOutQuint: (t) => (t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2),
  easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))
};

function easeCamera(t, name = 'easeInOutCubic') {
  return (CAM_EASINGS[name] || CAM_EASINGS.easeInOutCubic)(t);
}

export class SittuyinEngine {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.config = config;
    this.isDirty = true;
    this.continuousRender = false; // On-demand rendering when idle, continuous during animations/menu spin
    this.menuAutoRotate = false;

    const gfx = GRAPHICS_PRESETS[config.graphics] || GRAPHICS_PRESETS.MID;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: gfx.antialias,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: true
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = config.lighting.hdri.exposure ?? 1.08;
    this.renderer.shadowMap.enabled = gfx.shadows;
    this.renderer.shadowMap.type =
      gfx.shadowType === 'basic'
        ? THREE.BasicShadowMap
        : gfx.shadowType === 'pcf'
          ? THREE.PCFShadowMap
          : THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(config.lighting.bgColor || '#141414');

    // Dual Cameras (Perspective + Orthographic for Numpad 5 & 2D Top-Down)
    const rect = canvas.getBoundingClientRect();
    const aspect = Math.max(1, rect.width) / Math.max(1, rect.height);
    this.perspCamera = new THREE.PerspectiveCamera(38, aspect, 0.02, 20);
    this.orthoFrustum = 0.58;
    this.orthoCamera = new THREE.OrthographicCamera(
      (-this.orthoFrustum * aspect) / 2,
      (this.orthoFrustum * aspect) / 2,
      this.orthoFrustum / 2,
      -this.orthoFrustum / 2,
      0.01,
      20
    );
    this.isOrtho = false;
    this.camera = this.perspCamera;

    // Camera orbit state
    this.target = new THREE.Vector3(0, 0.01, 0);
    this.perspCamera.position.set(0, 0.44, 0.46);
    this.perspCamera.lookAt(this.target);
    this.syncOrthoToPersp();

    // Smooth camera transition state
    this.camAnim = null;

    // Studio procedural PMREM Environment (upgradable with custom .hdr/.exr)
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.defaultEnvRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.customEnvTexture = null;
    this.customEnvRT = null;
    this.scene.environment = this.defaultEnvRT.texture;

    // 4-Light Rig: Key, Fill, Rim, Ambient/Hemisphere
    this.lights = {};
    this.setupLights();
    this.applyLighting(config.lighting);

    // Subtle viewport ground grid (visible in Editor mode)
    this.gridHelper = new THREE.GridHelper(1.2, 24, 0x3b3b3b, 0x262626);
    this.gridHelper.position.y = -0.036;
    this.scene.add(this.gridHelper);

    // Telemetry
    this.fps = 60;
    this._frameCount = 0;
    this._fpsTimer = performance.now();
    this.onTelemetry = null;
    this.onFrameCallbacks = new Set();

    // Screen-shake state (for High-Arc Strike capture impact)
    this.shakeTime = 0;
    this.shakeIntensity = 0;

    this.resize();
    this._loop = this._loop.bind(this);
    this._rafId = requestAnimationFrame(this._loop);
  }

  setupLights() {
    const makePair = (name, defaultShadow) => {
      const dir = new THREE.DirectionalLight(0xffffff, 1);
      dir.name = `${name}_Dir`;
      dir.castShadow = defaultShadow;
      dir.shadow.mapSize.set(1024, 1024);
      dir.shadow.camera.near = 0.05;
      dir.shadow.camera.far = 3.5;
      const d = 0.55;
      dir.shadow.camera.left = -d;
      dir.shadow.camera.right = d;
      dir.shadow.camera.top = d;
      dir.shadow.camera.bottom = -d;
      dir.shadow.bias = -0.0004;
      dir.shadow.radius = 2.5;
      this.scene.add(dir);
      this.scene.add(dir.target);

      const spot = new THREE.SpotLight(0xffffff, 1, 5.0, Math.PI / 4, 0.55, 1.0);
      spot.name = `${name}_Spot`;
      spot.castShadow = defaultShadow;
      spot.shadow.mapSize.set(1024, 1024);
      spot.shadow.camera.near = 0.05;
      spot.shadow.camera.far = 4.0;
      spot.shadow.bias = -0.0004;
      spot.shadow.radius = 2.5;
      spot.visible = false;
      this.scene.add(spot);
      this.scene.add(spot.target);

      return { dir, spot };
    };

    this.lights.key = makePair('KeyLight', true);
    this.lights.fill = makePair('FillLight', false);
    this.lights.rim = makePair('RimLight', false);
    this.lights.ambient = new THREE.HemisphereLight(0xf7e9d7, 0x2b1e14, 0.55);
    this.lights.ambient.name = 'AmbientHemiLight';
    this.scene.add(this.lights.ambient);
  }

  applyLighting(lightingCfg) {
    if (!lightingCfg) return;
    this.config.lighting = lightingCfg;
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;

    const applyRigLight = (pair, spec) => {
      const isSpot = spec.type === 'spot';
      const enabled = Boolean(spec.enabled);
      const wantShadow = gfx.shadows && (spec.castShadow ?? false);

      // Compute position from spherical Direction (Azimuth / Elevation / Distance) if defined
      let px = spec.pos?.[0] ?? 0.4;
      let py = spec.pos?.[1] ?? 0.6;
      let pz = spec.pos?.[2] ?? 0.4;
      const tx = spec.target?.[0] ?? 0;
      const ty = spec.target?.[1] ?? 0;
      const tz = spec.target?.[2] ?? 0;
      if (spec.azimuthDeg !== undefined && spec.elevationDeg !== undefined && spec.distance !== undefined) {
        const az = THREE.MathUtils.degToRad(spec.azimuthDeg);
        const el = THREE.MathUtils.degToRad(Math.max(3, Math.min(89, spec.elevationDeg)));
        const dist = Math.max(0.15, spec.distance);
        const horiz = Math.cos(el) * dist;
        px = tx + Math.sin(az) * horiz;
        py = ty + Math.sin(el) * dist;
        pz = tz + Math.cos(az) * horiz;
        spec.pos = [Number(px.toFixed(3)), Number(py.toFixed(3)), Number(pz.toFixed(3))];
      }

      pair.dir.visible = enabled && !isSpot;
      pair.spot.visible = enabled && isSpot;

      // Update Directional Light (spread controls shadow frustum extent)
      pair.dir.color.set(spec.color);
      pair.dir.intensity = spec.intensity;
      pair.dir.position.set(px, py, pz);
      pair.dir.target.position.set(tx, ty, tz);
      pair.dir.castShadow = wantShadow && !isSpot;
      const spreadFrac = Math.max(0.28, ((spec.angleDeg ?? 46) / 45) * 0.55);
      pair.dir.shadow.camera.left = -spreadFrac;
      pair.dir.shadow.camera.right = spreadFrac;
      pair.dir.shadow.camera.top = spreadFrac;
      pair.dir.shadow.camera.bottom = -spreadFrac;
      pair.dir.shadow.camera.updateProjectionMatrix();
      pair.dir.shadow.radius = spec.shadowSoftness ?? 2.5;
      pair.dir.shadow.bias = spec.shadowBias ?? -0.0004;

      // Update Spot Light (spread = cone angleDeg, softness = penumbra)
      pair.spot.color.set(spec.color);
      pair.spot.intensity = spec.intensity * 1.4;
      pair.spot.position.set(px, py, pz);
      pair.spot.target.position.set(tx, ty, tz);
      pair.spot.angle = THREE.MathUtils.degToRad(Math.max(8, Math.min(86, spec.angleDeg ?? 46)));
      pair.spot.penumbra = Math.max(0, Math.min(1, spec.penumbra ?? 0.55));
      pair.spot.distance = Math.max(2.5, (spec.distance ?? 1.0) * 4.5);
      pair.spot.castShadow = wantShadow && isSpot;
      pair.spot.shadow.radius = spec.shadowSoftness ?? 2.5;
      pair.spot.shadow.bias = spec.shadowBias ?? -0.0004;
    };

    applyRigLight(this.lights.key, lightingCfg.key);
    applyRigLight(this.lights.fill, lightingCfg.fill);
    applyRigLight(this.lights.rim, lightingCfg.rim);

    const amb = lightingCfg.ambient;
    this.lights.ambient.visible = Boolean(amb.enabled);
    this.lights.ambient.color.set(amb.skyColor || '#ffffff');
    this.lights.ambient.groundColor.set(amb.groundColor || '#222222');
    this.lights.ambient.intensity = amb.intensity;

    // HDRI & Background settings
    const hdri = lightingCfg.hdri || {};
    this.renderer.toneMappingExposure = hdri.exposure ?? 1.08;
    const yawRad = THREE.MathUtils.degToRad(hdri.yaw || 0);
    const pitchRad = THREE.MathUtils.degToRad(hdri.pitch || 0);
    if (this.scene.environmentRotation) {
      this.scene.environmentRotation.set(pitchRad, yawRad, 0);
    }
    if (this.scene.backgroundRotation) {
      this.scene.backgroundRotation.set(pitchRad, yawRad, 0);
    }
    this.scene.backgroundBlurriness = hdri.blur ?? 0.15;

    const envTex = this.customEnvRT ? this.customEnvRT.texture : this.defaultEnvRT.texture;
    this.scene.environment = gfx.useEnvMap ? envTex : null;

    if (hdri.bgVisible && this.customEnvTexture) {
      this.scene.background = this.customEnvTexture;
    } else if (hdri.bgVisible) {
      this.scene.background = envTex;
    } else {
      this.scene.background = new THREE.Color(lightingCfg.bgColor || '#141414');
    }

    this.requestRender();
  }

  setCustomEnvironment(equirectTexture) {
    if (this.customEnvRT) {
      this.customEnvRT.dispose();
      this.customEnvRT = null;
    }
    if (this.customEnvTexture) {
      this.customEnvTexture.dispose();
      this.customEnvTexture = null;
    }
    equirectTexture.mapping = THREE.EquirectangularReflectionMapping;
    this.customEnvTexture = equirectTexture;
    this.customEnvRT = this.pmrem.fromEquirectangular(equirectTexture);
    this.applyLighting(this.config.lighting);
  }

  applyGraphicsPreset(tierId) {
    const gfx = GRAPHICS_PRESETS[tierId] || GRAPHICS_PRESETS.MID;
    this.config.graphics = gfx.id;
    const dpr = Math.min(window.devicePixelRatio || 1, gfx.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = gfx.shadows;
    const desiredShadowType =
      gfx.shadowType === 'basic'
        ? THREE.BasicShadowMap
        : gfx.shadowType === 'pcf'
          ? THREE.PCFShadowMap
          : THREE.PCFSoftShadowMap;
    const shadowTypeChanged = this.renderer.shadowMap.type !== desiredShadowType;
    if (shadowTypeChanged) {
      this.renderer.shadowMap.type = desiredShadowType;
      this.scene.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => { if (m) m.needsUpdate = true; });
      });
    }
    [this.lights.key, this.lights.fill, this.lights.rim].forEach((pair) => {
      [pair.dir, pair.spot].forEach((l) => {
        if (l.shadow.mapSize.width !== gfx.shadowMapSize || shadowTypeChanged) {
          l.shadow.mapSize.set(gfx.shadowMapSize, gfx.shadowMapSize);
          if (l.shadow.map) {
            l.shadow.map.dispose();
            l.shadow.map = null;
          }
        }
      });
    });
    this.renderer.shadowMap.needsUpdate = true;
    this.applyLighting(this.config.lighting);
    this.resize();
    this.requestRender();
    return gfx;
  }

  syncOrthoToPersp() {
    const dist = this.perspCamera.position.distanceTo(this.target);
    const fovRad = THREE.MathUtils.degToRad(this.perspCamera.fov);
    this.orthoFrustum = Math.max(0.18, 2 * dist * Math.tan(fovRad / 2));
    const aspect = this.perspCamera.aspect;
    this.orthoCamera.left = (-this.orthoFrustum * aspect) / 2;
    this.orthoCamera.right = (this.orthoFrustum * aspect) / 2;
    this.orthoCamera.top = this.orthoFrustum / 2;
    this.orthoCamera.bottom = -this.orthoFrustum / 2;
    this.orthoCamera.position.copy(this.perspCamera.position);
    this.orthoCamera.quaternion.copy(this.perspCamera.quaternion);
    this.orthoCamera.updateProjectionMatrix();
  }

  setOrthographic(useOrtho) {
    if (this.isOrtho === useOrtho) return;
    if (useOrtho) {
      this.syncOrthoToPersp();
      this.isOrtho = true;
      this.camera = this.orthoCamera;
    } else {
      this.perspCamera.position.copy(this.orthoCamera.position);
      this.perspCamera.lookAt(this.target);
      this.isOrtho = false;
      this.camera = this.perspCamera;
    }
    this.requestRender();
  }

  toggleProjection() {
    this.setOrthographic(!this.isOrtho);
    return this.isOrtho;
  }

  // Smooth configurable camera transition
  transitionTo(posArr, targetArr, options = {}) {
    const camCfg = this.config.cameraSettings || {};
    const duration = Math.max(80, options.durationMs ?? camCfg.transitionDurationMs ?? 680);
    const easing = options.easing ?? camCfg.transitionEasing ?? 'easeInOutCubic';
    const endPos = new THREE.Vector3(...posArr);
    const endTarget = new THREE.Vector3(...targetArr);
    const endFov = options.fov ?? this.perspCamera.fov;
    const endOrtho = options.ortho ?? false;

    // Switch projection cleanly at start if leaving ortho
    if (this.isOrtho && !endOrtho) {
      this.setOrthographic(false);
    }

    this.camAnim = {
      startTime: performance.now(),
      duration,
      easing,
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.target.clone(),
      endTarget,
      startFov: this.perspCamera.fov,
      endFov,
      endOrtho
    };
    this.requestRender();
  }

  getCameraPreset(presetId) {
    return this.config.cameraSettings?.presets?.[presetId] || CAMERA_PRESETS[presetId] || null;
  }

  captureCurrentCameraState() {
    const p = this.perspCamera.position;
    const t = this.target;
    return {
      pos: [Number(p.x.toFixed(3)), Number(p.y.toFixed(3)), Number(p.z.toFixed(3))],
      target: [Number(t.x.toFixed(3)), Number(t.y.toFixed(3)), Number(t.z.toFixed(3))],
      fov: Math.round(this.perspCamera.fov),
      ortho: this.isOrtho
    };
  }

  transitionToPreset(presetId) {
    const preset = this.getCameraPreset(presetId);
    if (!preset) return;
    this.config.cameraPreset = presetId;
    const camCfg = this.config.cameraSettings || {};
    this.transitionTo(preset.pos, preset.target, {
      fov: preset.fov,
      ortho: preset.ortho,
      durationMs: camCfg.transitionDurationMs ?? 700,
      easing: camCfg.transitionEasing ?? 'easeInOutCubic'
    });
  }

  focusObject(obj) {
    if (!obj) {
      this.transitionToPreset('perspective3d');
      return;
    }
    const box = new THREE.Box3().setFromObject(obj);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.08);
    const dir = this.camera.position.clone().sub(this.target).normalize();
    if (dir.lengthSq() < 0.001) dir.set(0, 0.65, 0.75).normalize();
    const dist = Math.max(0.18, maxDim * 2.4);
    const nextPos = center.clone().addScaledVector(dir, dist);
    this.transitionTo([nextPos.x, nextPos.y, nextPos.z], [center.x, center.y, center.z], {
      ortho: this.isOrtho,
      durationMs: 520
    });
  }

  triggerScreenShake(intensity = 0.006, durationSec = 0.16) {
    this.shakeIntensity = intensity;
    this.shakeTime = durationSec;
    this.requestRender();
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    const gfx = GRAPHICS_PRESETS[this.config.graphics] || GRAPHICS_PRESETS.MID;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, gfx.maxDpr));
    this.renderer.setSize(w, h, false);

    const aspect = w / h;
    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();

    this.orthoCamera.left = (-this.orthoFrustum * aspect) / 2;
    this.orthoCamera.right = (this.orthoFrustum * aspect) / 2;
    this.orthoCamera.top = this.orthoFrustum / 2;
    this.orthoCamera.bottom = -this.orthoFrustum / 2;
    this.orthoCamera.updateProjectionMatrix();
    this.requestRender();
  }

  requestRender() {
    this.isDirty = true;
  }

  getMemoryStats() {
    let memMb = null;
    if (performance && performance.memory && performance.memory.usedJSHeapSize) {
      memMb = Math.round(performance.memory.usedJSHeapSize / (1024 * 1024));
    }
    const info = this.renderer.info;
    return {
      fps: this.fps,
      memMb,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures
    };
  }

  _loop(now) {
    this._rafId = requestAnimationFrame(this._loop);

    let needsDraw = this.isDirty || this.continuousRender || this.menuAutoRotate;

    // Update smooth camera transition
    if (this.camAnim) {
      const elapsed = now - this.camAnim.startTime;
      const t = Math.min(1, elapsed / this.camAnim.duration);
      const e = easeCamera(t, this.camAnim.easing);
      const pos = new THREE.Vector3().lerpVectors(this.camAnim.startPos, this.camAnim.endPos, e);
      this.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, e);
      this.perspCamera.position.copy(pos);
      this.perspCamera.fov = THREE.MathUtils.lerp(this.camAnim.startFov, this.camAnim.endFov, e);
      this.perspCamera.updateProjectionMatrix();
      this.perspCamera.lookAt(this.target);
      this.syncOrthoToPersp();
      needsDraw = true;
      if (t >= 1) {
        const endOrtho = this.camAnim.endOrtho;
        this.camAnim = null;
        this.setOrthographic(endOrtho);
      }
    }

    // Gentle live rotating backdrop on Main Menu (controllable speed!)
    if (this.menuAutoRotate && !this.camAnim) {
      const speed = this.config.menuSpinSpeed ?? 0.45;
      if (Math.abs(speed) > 0.0001) {
        const angle = 0.005 * speed;
        const offset = this.camera.position.clone().sub(this.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        this.camera.position.copy(this.target).add(offset);
        this.camera.lookAt(this.target);
        if (this.isOrtho) this.syncOrthoToPersp();
        needsDraw = true;
      }
    }

    // Subtle capture impact shake
    let shakeOffset = null;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - 0.016);
      const mag = this.shakeIntensity * (this.shakeTime / 0.16);
      shakeOffset = new THREE.Vector3((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag, 0);
      this.camera.position.add(shakeOffset);
      needsDraw = true;
    }

    // Per-frame hooks (animations, axis gizmo, etc.)
    for (const cb of this.onFrameCallbacks) {
      if (cb(now)) needsDraw = true;
    }

    if (needsDraw) {
      this.renderer.render(this.scene, this.camera);
      this.isDirty = false;
    }

    if (shakeOffset) {
      this.camera.position.sub(shakeOffset);
    }

    // Telemetry sampling every 500ms
    this._frameCount++;
    if (now - this._fpsTimer >= 500) {
      this.fps = Math.min(144, Math.round((this._frameCount * 1000) / (now - this._fpsTimer)));
      this._frameCount = 0;
      this._fpsTimer = now;
      if (this.onTelemetry) this.onTelemetry(this.getMemoryStats());
    }
  }

  dispose() {
    cancelAnimationFrame(this._rafId);
    this.defaultEnvRT?.dispose();
    this.customEnvRT?.dispose();
    this.customEnvTexture?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
