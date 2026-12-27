import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

// Compute accurate world bounding box using ONLY Mesh nodes (ignores stray Blender Cameras/Lights/Empties)
export function computeMeshBoundingBox(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const meshBox = new THREE.Box3();
  let foundMesh = false;

  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox && !obj.geometry.boundingBox.isEmpty()) {
        meshBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        box.union(meshBox);
        foundMesh = true;
      }
    }
  });

  if (!foundMesh) box.setFromObject(root);
  return { box, foundMesh };
}

export class AssetLoaderRegistry {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    const isProd = typeof document !== 'undefined' && document.body?.dataset?.production === 'true';
    dracoLoader.setDecoderPath(
      isProd
        ? 'https://cdn.jsdelivr.net/npm/three@0.174.0/examples/jsm/libs/draco/gltf/'
        : 'https://cdn.jsdelivr.net/npm/three@0.174.0/examples/jsm/libs/draco/gltf/'
    );
    this.gltfLoader.setDRACOLoader(dracoLoader);
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    this.rgbeLoader = new RGBELoader();
    this.exrLoader = new EXRLoader();
    this.texLoader = new THREE.TextureLoader();

    this.importedFiles = new Map();
  }

  registerFile(pathKey, file, kind, slot = '') {
    this.importedFiles.set(pathKey, {
      path: pathKey,
      name: file.name,
      blob: file,
      kind,
      slot
    });
  }

  async loadGLBFile(file, targetSlot = 'K') {
    if (MeshoptDecoder && MeshoptDecoder.ready) {
      try { await MeshoptDecoder.ready; } catch {}
    }

    const ext = file.name.split('.').pop().toLowerCase();
    const buffer = await file.arrayBuffer();
    const data = ext === 'gltf' ? new TextDecoder().decode(buffer) : buffer;

    const gltf = await this.gltfLoader.parseAsync(data, '');
    const scene = gltf.scene || (gltf.scenes && gltf.scenes[0]);
    if (!scene) {
      throw new Error('GLB file contains no scene.');
    }

    // Strip stray Cameras and Lights exported from Blender so they don't disrupt scene lighting or bounds
    const toRemove = [];
    scene.traverse((obj) => {
      if (obj.isCamera || obj.isLight) toRemove.push(obj);
    });
    toRemove.forEach((obj) => obj.parent?.remove(obj));

    const { foundMesh } = computeMeshBoundingBox(scene);
    if (!foundMesh) {
      throw new Error('GLB file contains no 3D meshes.');
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const assetPath = `assets/models/${targetSlot}_${safeName}`;
    this.registerFile(assetPath, file, 'model', targetSlot);
    return { scene, name: file.name, assetPath };
  }

  async loadHDRIFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const url = URL.createObjectURL(file);
    try {
      let tex;
      if (ext === 'hdr') {
        tex = await this.rgbeLoader.loadAsync(url);
      } else if (ext === 'exr') {
        tex = await this.exrLoader.loadAsync(url);
      } else {
        tex = await this.texLoader.loadAsync(url);
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const assetPath = `assets/hdri/${safeName}`;
      this.registerFile(assetPath, file, 'hdri', 'environment');
      return { texture: tex, name: file.name, assetPath };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async loadTextureFile(file, isColor = false, slotKey = 'map') {
    const url = URL.createObjectURL(file);
    try {
      const tex = await this.texLoader.loadAsync(url);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.center.set(0.5, 0.5);
      tex.anisotropy = 8;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const assetPath = `assets/textures/${slotKey}_${safeName}`;
      this.registerFile(assetPath, file, 'texture', slotKey);
      return { texture: tex, name: file.name, assetPath };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  getManifest() {
    return Array.from(this.importedFiles.values());
  }
}
