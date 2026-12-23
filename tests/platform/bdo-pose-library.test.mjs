import test from 'node:test';
import assert from 'node:assert/strict';

import {
  POSE_ANGLES,
  POSE_CATEGORIES,
  POSE_STYLES,
  STATIC_POSE_LIBRARY,
  filterPoses,
  filterPosesByCategory,
} from '../../src/app/bdo-pose-library.js';

test('STATIC_POSE_LIBRARY has unique ids and valid categories/angles', () => {
  const ids = new Set();
  for (const pose of STATIC_POSE_LIBRARY) {
    assert.ok(pose.id && pose.label && pose.category);
    assert.equal(ids.has(pose.id), false, `duplicate pose id: ${pose.id}`);
    ids.add(pose.id);
    assert.ok(POSE_CATEGORIES.includes(pose.category));
    if (pose.defaultAngle) assert.ok(POSE_ANGLES.includes(pose.defaultAngle));
  }
  assert.ok(STATIC_POSE_LIBRARY.length >= 16);
  assert.deepEqual(POSE_STYLES, ['3D', 'Çizgi']);
});

test('filterPosesByCategory and filterPoses filter accurately', () => {
  assert.equal(filterPosesByCategory('Tümü').length, STATIC_POSE_LIBRARY.length);
  const fashion = filterPosesByCategory('Moda');
  assert.ok(fashion.length >= 3);
  assert.ok(fashion.every((p) => p.category === 'Moda'));

  const sideAction = filterPoses({ category: 'Aksiyon', angle: 'Yan' });
  assert.ok(sideAction.length > 0);
  assert.ok(sideAction.every((p) => p.category === 'Aksiyon' && p.defaultAngle === 'Yan'));
});
