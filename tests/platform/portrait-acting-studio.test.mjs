import test from 'node:test';
import assert from 'node:assert/strict';

import {
  callPortraitActingStudio,
  createMockBlendshapeResponse,
  normalizeBlendshapePayload,
} from '../../services/portrait-acting-studio.mjs';
import {
  createBlendshapePlayer,
  humanoitExpressionValues,
  mapFrameToHumanoitExpression,
} from '../../src/face/portrait-acting-adapter.js';
import { expressions } from '../../src/head/catalog.js';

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

test('normalizeBlendshapePayload maps the static Space OpenXR track', () => {
  const out = normalizeBlendshapePayload({
    fps: 10,
    frames: [{
      timestampMs: 200,
      openxrBlendshapes: { JawDrop: 0.7, LipCornerPullerL: 0.9, LipCornerPullerR: 0.5, EyesClosedL: 0.4, InnerBrowRaiserL: 0.3 },
    }],
  });
  assert.equal(out.frames[0].time, 0.2);
  assert.equal(out.frames[0].blendshapes.jawOpen, 0.7);
  assert.equal(out.frames[0].blendshapes.mouthSmileLeft, 0.9);
  assert.equal(out.frames[0].blendshapes.mouthSmileRight, 0.5);
  assert.equal(out.frames[0].blendshapes.eyeBlinkLeft, 0.4);
  assert.equal(out.frames[0].blendshapes.browInnerUp, 0.3);
});

test('callPortraitActingStudio live mode GETs the static track JSON', async () => {
  let requested;
  const result = await callPortraitActingStudio({}, {
    fetchImpl: async (url, init) => {
      requested = { url, init };
      return {
        ok: true,
        json: async () => ({ fps: 10, frames: [{ timestampMs: 0, openxrBlendshapes: { JawDrop: 0.2 } }] }),
      };
    },
  });
  assert.equal(requested.init.method, 'GET');
  assert.match(requested.url, /static\.hf\.space\/assets\/track2_web\/tracks\/sample_take_01\/track\.json$/);
  assert.equal(result.mock, false);
  assert.equal(result.frames[0].blendshapes.jawOpen, 0.2);
});

test('humanoitExpressionValues emits only catalog expression keys', () => {
  const values = humanoitExpressionValues({
    smile: 0.8, jawOpen: 0.3, blinkLeft: 1, blinkRight: 0, browUp: 0.5,
    browDown: 0.4, pucker: 0.2, cheekPuff: 0.1,
  });
  const keys = new Set(expressions.map((e) => e.id));
  for (const key of Object.keys(values)) assert.ok(keys.has(key), `unknown expression key: ${key}`);
  assert.equal(values.smile, 0.8);
  assert.equal(values.blink, 0.5);
  assert.equal(values.browRaise, 0.4);
  assert.deepEqual(humanoitExpressionValues({}), {});
});
