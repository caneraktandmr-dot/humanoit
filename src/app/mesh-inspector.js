// Client-side 3D inspection modes and UV layout viewer adapted from Open3DStudio.
import * as THREE from 'three';

export const RENDER_MODES = [
  { id: 'rendered', tr: 'Orijinal', en: 'Rendered' },
  { id: 'solid', tr: 'Kil (Solid)', en: 'Solid' },
  { id: 'wireframe', tr: 'Tel Kafes', en: 'Wireframe' },
  { id: 'parts', tr: 'Parça Renk', en: 'Parts' },
];

export const PART_PALETTE = [
  '#ff6b6b',
  '#4ecdc4',
  '#45b7d1',
  '#feca57',
  '#ff9ff3',
  '#54a0ff',
  '#5f27cd',
  '#00d2d3',
  '#ff9f43',
  '#10ac84',
  '#ee5a24',
  '#0abde3',
];

const MAX_UV_TRIANGLES = 50000;
const originalState = new WeakMap();
const activeState = new WeakMap();

function collectMeshes(root) {
  const meshes = [];
  if (!root || typeof root.traverse !== 'function') return meshes;
  root.traverse((obj) => {
    if (obj && obj.isMesh && obj.geometry && obj.visible !== false) {
      meshes.push(obj);
    }
  });
  return meshes;
}

function triangleCountOf(geometry) {
  if (!geometry) return 0;
  if (geometry.index) return Math.floor(geometry.index.count / 3);
  const pos = geometry.attributes?.position;
  return pos ? Math.floor(pos.count / 3) : 0;
}

function hasValidNormals(geometry) {
  const normal = geometry?.attributes?.normal;
  if (!normal || !normal.array || normal.count === 0) return false;
  const arr = normal.array;
  const limit = Math.min(arr.length, 300);
  for (let i = 0; i < limit; i++) {
    if (arr[i] !== 0) return true;
  }
  return false;
}

export function inspectFigureMeshes(root) {
  const meshes = collectMeshes(root);
  let totalVertices = 0;
  let totalTriangles = 0;
  let missingNormals = 0;
  let uvMeshes = 0;

  const items = meshes.map((mesh, index) => {
    const g = mesh.geometry;
    const vertices = g.attributes?.position?.count ?? 0;
    const triangles = triangleCountOf(g);
    const hasUv = Boolean(g.attributes?.uv && g.attributes.uv.count > 0);
    const normalsOk = hasValidNormals(g);
    totalVertices += vertices;
    totalTriangles += triangles;
    if (hasUv) uvMeshes += 1;
    if (!normalsOk) missingNormals += 1;
    return {
      index,
      name: mesh.name || `Mesh ${index + 1}`,
      vertices,
      triangles,
      hasUv,
      hasNormals: normalsOk,
      mesh,
    };
  });

  return {
    meshCount: items.length,
    totalVertices,
    totalTriangles,
    uvMeshes,
    missingNormals,
    items,
  };
}

function rememberOriginal(mesh) {
  if (originalState.has(mesh)) return originalState.get(mesh);
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const entry = {
    material: mesh.material,
    sides: mats.map((m) => (m ? m.side : undefined)),
  };
  originalState.set(mesh, entry);
  return entry;
}

function clearWireframeHelpers(mesh) {
  if (!mesh?.children?.length) return;
  const remove = mesh.children.filter((c) => c.userData?.isInspectorWireframe);
  for (const helper of remove) {
    mesh.remove(helper);
    helper.geometry?.dispose?.();
    helper.material?.dispose?.();
  }
}

export function getInspectionState(root) {
  return activeState.get(root) || { mode: 'rendered', doubleSided: false };
}

export function applyInspectionMode(root, { mode = 'rendered', doubleSided = false } = {}) {
  const validMode = RENDER_MODES.some((m) => m.id === mode) ? mode : 'rendered';
  const meshes = collectMeshes(root);
  if (!meshes.length) return { mode: validMode, doubleSided: Boolean(doubleSided), updated: 0 };

  meshes.forEach((mesh, index) => {
    const saved = rememberOriginal(mesh);
    clearWireframeHelpers(mesh);

    if (validMode === 'rendered') {
      mesh.material = saved.material;
      const mats = Array.isArray(saved.material) ? saved.material : [saved.material];
      mats.forEach((m, i) => {
        if (!m) return;
        const nextSide = doubleSided ? THREE.DoubleSide : saved.sides[i];
        if (nextSide !== undefined && m.side !== nextSide) {
          m.side = nextSide;
          m.needsUpdate = true;
        }
      });
      return;
    }

    const side = doubleSided ? THREE.DoubleSide : THREE.FrontSide;
    if (validMode === 'solid') {
      mesh.material = new THREE.MeshStandardMaterial({
        color: '#c9c4bb',
        roughness: 0.72,
        metalness: 0.05,
        side,
      });
    } else if (validMode === 'parts') {
      mesh.material = new THREE.MeshStandardMaterial({
        color: PART_PALETTE[index % PART_PALETTE.length],
        roughness: 0.62,
        metalness: 0.08,
        side,
      });
    } else if (validMode === 'wireframe') {
      mesh.material = new THREE.MeshBasicMaterial({
        color: '#1b202b',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      });
      const wireGeo = new THREE.WireframeGeometry(mesh.geometry);
      const wireMat = new THREE.LineBasicMaterial({
        color: '#edd08a',
        transparent: true,
        opacity: 0.75,
      });
      const helper = new THREE.LineSegments(wireGeo, wireMat);
      helper.userData.isInspectorWireframe = true;
      mesh.add(helper);
    }
  });

  const state = { mode: validMode, doubleSided: Boolean(doubleSided), updated: meshes.length };
  activeState.set(root, state);
  return state;
}

export function resetInspectionMode(root) {
  return applyInspectionMode(root, { mode: 'rendered', doubleSided: false });
}

export function extractUvBounds(geometry) {
  const uv = geometry?.attributes?.uv;
  if (!uv || uv.count === 0) return null;
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const outOfUnit = minU < -0.001 || maxU > 1.001 || minV < -0.001 || maxV > 1.001;
  return { minU, maxU, minV, maxV, outOfUnit, count: uv.count };
}

function isDrawableImageSource(img) {
  if (!img || !img.width || !img.height) return false;
  if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) return img.complete !== false;
  if (typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement) return true;
  if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) return true;
  if (typeof OffscreenCanvas !== 'undefined' && img instanceof OffscreenCanvas) return true;
  if (typeof SVGImageElement !== 'undefined' && img instanceof SVGImageElement) return true;
  if (typeof VideoFrame !== 'undefined' && img instanceof VideoFrame) return true;
  return false;
}

export function renderUvLayout(canvas, mesh, options = {}) {
  if (!canvas || !mesh?.geometry) return { drawnTriangles: 0, totalTriangles: 0, bounds: null };
  const g = mesh.geometry;
  const uv = g.attributes?.uv;
  if (!uv || uv.count === 0) return { drawnTriangles: 0, totalTriangles: 0, bounds: null };

  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return { drawnTriangles: 0, totalTriangles: 0, bounds: null };

  const size = Math.max(256, Math.min(1024, Number(options.size) || 440));
  const zoom = Math.max(0.5, Math.min(4, Number(options.zoom) || 1));
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }

  ctx2d.fillStyle = '#0a0d13';
  ctx2d.fillRect(0, 0, size, size);

  const pad = 16;
  const drawSize = (size - pad * 2) * zoom;
  const offsetX = (size - drawSize) / 2;
  const offsetY = (size - drawSize) / 2;

  // Optional diffuse texture preview behind UV wireframe
  if (options.showTexture) {
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const img = mat?.map?.image;
    if (isDrawableImageSource(img)) {
      try {
        ctx2d.save();
        ctx2d.globalAlpha = 0.45;
        ctx2d.drawImage(img, offsetX, offsetY, drawSize, drawSize);
        ctx2d.restore();
      } catch {
        ctx2d.restore();
      }
    }
  }

  // Unit [0..1] grid
  ctx2d.strokeStyle = 'rgba(212, 178, 106, 0.16)';
  ctx2d.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const x = offsetX + t * drawSize;
    const y = offsetY + t * drawSize;
    ctx2d.beginPath();
    ctx2d.moveTo(x, offsetY);
    ctx2d.lineTo(x, offsetY + drawSize);
    ctx2d.stroke();
    ctx2d.beginPath();
    ctx2d.moveTo(offsetX, y);
    ctx2d.lineTo(offsetX + drawSize, y);
    ctx2d.stroke();
  }

  const index = g.index;
  const totalTriangles = triangleCountOf(g);
  const step = Math.max(1, Math.ceil(totalTriangles / MAX_UV_TRIANGLES));
  let drawnTriangles = 0;

  ctx2d.strokeStyle = options.strokeColor || 'rgba(237, 208, 138, 0.68)';
  ctx2d.lineWidth = 0.7;
  ctx2d.beginPath();

  const toX = (u) => offsetX + u * drawSize;
  const toY = (v) => offsetY + (1 - v) * drawSize;

  for (let tri = 0; tri < totalTriangles; tri += step) {
    const base = tri * 3;
    const i0 = index ? index.getX(base) : base;
    const i1 = index ? index.getX(base + 1) : base + 1;
    const i2 = index ? index.getX(base + 2) : base + 2;
    const x0 = toX(uv.getX(i0));
    const y0 = toY(uv.getY(i0));
    const x1 = toX(uv.getX(i1));
    const y1 = toY(uv.getY(i1));
    const x2 = toX(uv.getX(i2));
    const y2 = toY(uv.getY(i2));
    ctx2d.moveTo(x0, y0);
    ctx2d.lineTo(x1, y1);
    ctx2d.lineTo(x2, y2);
    ctx2d.lineTo(x0, y0);
    drawnTriangles += 1;
  }
  ctx2d.stroke();

  return {
    drawnTriangles,
    totalTriangles,
    sampled: step > 1,
    bounds: extractUvBounds(g),
  };
}
