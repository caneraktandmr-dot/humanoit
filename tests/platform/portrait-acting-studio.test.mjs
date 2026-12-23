import test from 'node:test';
import assert from 'node:assert/strict';

import {
  callPortraitActingStudio,
  createMockBlendshapeResponse,
  normalizeBlendshapePayload,
} from '../../services/portrait-acting-studio.mjs';
import {
  createBlendshapePlayer,
  mapFrameToHumanoitExpression,
} from '../../src/face/portrait-acting-adapter.js';

test('normalizeBlendshapePayload unwraps Gradio data and clamps values', () => {
  const raw = {
    data: [
      JSON.stringify({
        fps: 24,
        frames: [
          {
            time: 0,
            blendshapes: { mouthSmileLeft: 1.8, mouthSmileRight: -0.2, jawOpen: 0.42 },
            headPose: { pitch: 3, yaw: -1, roll: 0.5 },
          },
        ],
      }),
    ],
  };

  const out = normalizeBlendshapePayload(raw);
  assert.equal(out.source, 'portrait-acting-studio');
  assert.equal(out.fps, 24);
  assert.equal(out.frames.length, 1);
  assert.equal(out.frames[0].blendshapes.mouthSmileLeft, 1);
  assert.equal(out.frames[0].blendshapes.mouthSmileRight, 0);
  assert.equal(out.frames[0].blendshapes.jawOpen, 0.42);
  assert.deepEqual(out.frames[0].headPose, { pitch: 3, yaw: -1, roll: 0.5 });
});

test('callPortraitActingStudio mock mode returns deterministic blendshape frames', async () => {
  const result = await callPortraitActingStudio(
    { expression: 'smile', durationSec: 0.5, fps: 10 },
    { mock: true },
  );

  assert.equal(result.mock, true);
  assert.equal(result.fps, 10);
  assert.equal(result.frames.length, 5);
  assert.ok(result.frames[2].blendshapes.mouthSmileLeft > 0.5);
});

test('mapFrameToHumanoitExpression and player map ARKit weights to Humanoit controls', () => {
  const sequence = createMockBlendshapeResponse({ expression: 'smile', durationSec: 0.5, fps: 10 });
  const player = createBlendshapePlayer(sequence);

  assert.equal(player.fps, 10);
  assert.equal(player.frameCount, 5);

  const mid = player.getExpressionAt(0.2);
  assert.ok(mid.smile > 0.5);
  assert.equal(mid.jawOpen, 0);

  const mapped = mapFrameToHumanoitExpression({
    blendshapes: { mouthSmileLeft: 0.8, mouthSmileRight: 0.4, browDownLeft: 0.2, browDownRight: 0.6 },
    headPose: { pitch: 1.5 },
  });
  assert.equal(mapped.smile, 0.6);
  assert.equal(mapped.browDown, 0.4);
  assert.equal(mapped.headPose.pitch, 1.5);
});
