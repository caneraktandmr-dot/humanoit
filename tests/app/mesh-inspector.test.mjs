import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  RENDER_MODES,
  applyInspectionMode,
  extractUvBounds,
  getInspectionState,
  inspectFigureMeshes,
  resetInspectionMode,
} from '../../src/app/mesh-inspector.js';

function makeSampleGroup() {
  const group = new THREE.Group();
  const geoA = new THREE.BoxGeometry(1, 1, 1);
  const matA = new THREE.MeshStandardMaterial({ color: '#ff0000', side: THREE.FrontSide });
  const meshA = new THREE.Mesh(geoA, matA);
  meshA.name = 'Torso';

  const geoB = new THREE.PlaneGeometry(1, 1);
  const matB = new THREE.MeshStandardMaterial({ color: '#00ff00', side: THREE.FrontSide });
  const meshB = new THREE.Mesh(geoB, matB);
  meshB.name = 'Cape';

  group.add(meshA, meshB);
  return { group, meshA, meshB, matA, matB };
}

test('inspectFigureMeshes counts vertices, triangles, normals and UV meshes', () => {
  const { group } = makeSampleGroup();
  const stats = inspectFigureMeshes(group);
  assert.equal(stats.meshCount, 2);
  assert.equal(stats.uvMeshes, 2);
  assert.equal(stats.missingNormals, 0);
  assert.ok(stats.totalVertices > 0);
  assert.equal(stats.totalTriangles, 12 + 2);
  assert.equal(RENDER_MODES.length, 4);
});

test('applyInspectionMode switches solid/wireframe/parts and restores originals cleanly', () => {
  const { group, meshA, meshB, matA, matB } = makeSampleGroup();

  applyInspectionMode(group, { mode: 'solid', doubleSided: true });
  assert.notEqual(meshA.material, matA);
  assert.equal(meshA.material.side, THREE.DoubleSide);
  assert.equal(getInspectionState(group).mode, 'solid');

  applyInspectionMode(group, { mode: 'wireframe', doubleSided: false });
  assert.equal(meshA.children.some((c) => c.userData.isInspectorWireframe), true);

  applyInspectionMode(group, { mode: 'parts', doubleSided: false });
  assert.equal(meshA.children.some((c) => c.userData.isInspectorWireframe), false);
  assert.notEqual(meshA.material.color.getHex(), meshB.material.color.getHex());

  resetInspectionMode(group);
  assert.equal(meshA.material, matA);
  assert.equal(meshB.material, matB);
  assert.equal(meshA.material.side, THREE.FrontSide);
  assert.equal(getInspectionState(group).mode, 'rendered');
});

test('extractUvBounds reports unit bounds and out-of-unit UVs', () => {
  const geo = new THREE.PlaneGeometry(1, 1);
  const bounds = extractUvBounds(geo);
  assert.ok(bounds);
  assert.equal(bounds.outOfUnit, false);
  assert.equal(bounds.minU, 0);
  assert.equal(bounds.maxU, 1);
});
