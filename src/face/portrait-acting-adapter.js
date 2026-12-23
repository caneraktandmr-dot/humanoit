/**
 * Maps normalized Portrait Acting Studio blendshape frames to Humanoit's
 * high-level face expression controls.
 */

function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function avg(...values) {
  const sum = values.reduce((acc, v) => acc + clamp01(v), 0);
  return values.length ? Number((sum / values.length).toFixed(4)) : 0;
}

/**
 * Convert one normalized frame ({ blendshapes, headPose }) into Humanoit
 * expression weights.
 */
export function mapFrameToHumanoitExpression(frame) {
  const b = frame?.blendshapes && typeof frame.blendshapes === 'object' ? frame.blendshapes : {};
  const pose = frame?.headPose && typeof frame.headPose === 'object' ? frame.headPose : {};

  return {
    smile: avg(b.mouthSmileLeft, b.mouthSmileRight),
    jawOpen: clamp01(b.jawOpen),
    blinkLeft: clamp01(b.eyeBlinkLeft),
    blinkRight: clamp01(b.eyeBlinkRight),
    browUp: clamp01(b.browInnerUp),
    browDown: avg(b.browDownLeft, b.browDownRight),
    pucker: clamp01(b.mouthPucker),
    cheekPuff: clamp01(b.cheekPuff),
    headPose: {
      pitch: Number.isFinite(Number(pose.pitch)) ? Number(pose.pitch) : 0,
      yaw: Number.isFinite(Number(pose.yaw)) ? Number(pose.yaw) : 0,
      roll: Number.isFinite(Number(pose.roll)) ? Number(pose.roll) : 0,
    },
  };
}

/**
 * Convert adapter expression weights into Humanoit's catalog expression keys
 * (src/head/catalog.js: expressions / expressionPresets values).
 */
export function humanoitExpressionValues(mapped = {}) {
  const values = {};
  const put = (key, value) => {
    const v = clamp01(value);
    if (v > 0.001) values[key] = Number(v.toFixed(4));
  };
  put('smile', mapped.smile);
  put('jawOpen', mapped.jawOpen);
  put('blink', avg(mapped.blinkLeft, mapped.blinkRight));
  put('browRaise', clamp01(mapped.browUp) * 0.8);
  put('browInner', clamp01(mapped.browUp) * 0.5);
  put('browDown', mapped.browDown);
  put('frown', clamp01(mapped.browDown) * 0.5);
  put('funnel', mapped.pucker);
  put('puff', mapped.cheekPuff);
  return values;
}

/**
 * Lightweight frame player for a normalized blendshape sequence.
 */
export function createBlendshapePlayer(sequence) {
  const frames = Array.isArray(sequence?.frames) ? sequence.frames : [];
  const fps = Number(sequence?.fps) > 0 ? Number(sequence.fps) : 30;
  const duration = frames.length ? Number(frames[frames.length - 1].time ?? (frames.length - 1) / fps) : 0;

  return {
    fps,
    frameCount: frames.length,
    duration,
    getExpressionAt(timeSec) {
      if (!frames.length) return mapFrameToHumanoitExpression({});
      const t = Math.max(0, Number(timeSec) || 0);
      const index = Math.min(frames.length - 1, Math.max(0, Math.round(t * fps)));
      return mapFrameToHumanoitExpression(frames[index]);
    },
  };
}
