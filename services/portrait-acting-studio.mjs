/**
 * Portrait Acting Studio endpoint adapter.
 *
 * Calls the configured Hugging Face Space (or returns a deterministic mock
 * payload for offline testing) and normalizes the output into a single
 * face/blendshape sequence contract that Humanoit's face tools can consume.
 */

export const DEFAULT_SPACE_URL =
  'https://rafaelcaricio-portrait-acting-studio.hf.space';
export const DEFAULT_API_PATH = '/api/predict';
export const DEFAULT_FPS = 30;

function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return Number(n.toFixed(6));
}

function normalizeHeadPose(rawPose) {
  const src = rawPose && typeof rawPose === 'object' ? rawPose : {};
  const toNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return {
    pitch: toNum(src.pitch ?? src.rx ?? 0),
    yaw: toNum(src.yaw ?? src.ry ?? 0),
    roll: toNum(src.roll ?? src.rz ?? 0),
  };
}

function normalizeBlendshapeMap(rawMap) {
  const out = {};
  if (!rawMap || typeof rawMap !== 'object') return out;
  for (const [key, value] of Object.entries(rawMap)) {
    if (!key) continue;
    out[key] = clamp01(value);
  }
  return out;
}

function unwrapGradioPayload(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  if (Array.isArray(raw.data) && raw.data.length > 0) {
    const first = raw.data[0];
    if (typeof first === 'string') {
      try {
        return JSON.parse(first);
      } catch {
        return first;
      }
    }
    return first;
  }
  return raw;
}

/**
 * Normalize a raw Space/Gradio response into:
 * { source, fps, mock, frames: [{ time, blendshapes, headPose }] }
 */
export function normalizeBlendshapePayload(raw, options = {}) {
  const unwrapped = unwrapGradioPayload(raw);
  const fps =
    Number.isFinite(Number(unwrapped?.fps)) && Number(unwrapped.fps) > 0
      ? Number(unwrapped.fps)
      : Number(options.fps) > 0
        ? Number(options.fps)
        : DEFAULT_FPS;

  let rawFrames = [];
  if (Array.isArray(unwrapped?.frames)) {
    rawFrames = unwrapped.frames;
  } else if (Array.isArray(unwrapped)) {
    rawFrames = unwrapped;
  } else if (unwrapped?.blendshapes && typeof unwrapped.blendshapes === 'object') {
    rawFrames = [unwrapped];
  }

  const frames = rawFrames.map((frame, index) => {
    const time = Number.isFinite(Number(frame?.time))
      ? Number(frame.time)
      : Number((index / fps).toFixed(4));
    return {
      time,
      blendshapes: normalizeBlendshapeMap(frame?.blendshapes ?? frame),
      headPose: normalizeHeadPose(frame?.headPose ?? frame?.head_pose),
    };
  });

  return {
    source: 'portrait-acting-studio',
    fps,
    mock: Boolean(options.mock ?? unwrapped?.mock ?? false),
    frames,
  };
}

/**
 * Deterministic mock sequence for local/offline integration testing.
 */
export function createMockBlendshapeResponse({
  expression = 'neutral',
  durationSec = 1,
  fps = DEFAULT_FPS,
} = {}) {
  const safeFps = Number(fps) > 0 ? Number(fps) : DEFAULT_FPS;
  const safeDuration = Number(durationSec) > 0 ? Number(durationSec) : 1;
  const frameCount = Math.max(1, Math.round(safeDuration * safeFps));

  const frames = [];
  for (let i = 0; i < frameCount; i += 1) {
    const t = frameCount === 1 ? 1 : i / (frameCount - 1);
    const wave = Number(Math.sin(Math.PI * t).toFixed(4));

    const blendshapes = {
      jawOpen: expression === 'talk' ? Number((0.45 * wave).toFixed(4)) : 0,
      mouthSmileLeft: expression === 'smile' ? wave : Number((0.15 * wave).toFixed(4)),
      mouthSmileRight: expression === 'smile' ? wave : Number((0.15 * wave).toFixed(4)),
      eyeBlinkLeft: i === Math.floor(frameCount * 0.5) ? 0.9 : 0,
      eyeBlinkRight: i === Math.floor(frameCount * 0.5) ? 0.9 : 0,
      browInnerUp: expression === 'surprise' ? wave : Number((0.1 * wave).toFixed(4)),
      browDownLeft: expression === 'angry' ? wave : 0,
      browDownRight: expression === 'angry' ? wave : 0,
      mouthPucker: 0,
      cheekPuff: 0,
    };

    frames.push({
      time: Number((i / safeFps).toFixed(4)),
      blendshapes,
      headPose: {
        pitch: Number((2 * wave).toFixed(3)),
        yaw: 0,
        roll: 0,
      },
    });
  }

  return normalizeBlendshapePayload({ fps: safeFps, frames }, { mock: true, fps: safeFps });
}

/**
 * Call the Portrait Acting Studio endpoint and return normalized blendshapes.
 */
export async function callPortraitActingStudio(input = {}, options = {}) {
  const useMock =
    Boolean(options.mock) ||
    String(process.env.PORTRAIT_ACTING_STUDIO_MOCK || '').toLowerCase() === 'true';

  if (useMock) {
    return createMockBlendshapeResponse({
      expression: input.expression,
      durationSec: input.durationSec,
      fps: input.fps,
    });
  }

  const baseUrl = String(
    options.baseUrl || process.env.PORTRAIT_ACTING_STUDIO_URL || DEFAULT_SPACE_URL,
  ).replace(/\/+$/, '');
  const apiPath = String(
    options.apiPath || process.env.PORTRAIT_ACTING_STUDIO_API || DEFAULT_API_PATH,
  );
  const endpoint = `${baseUrl}${apiPath.startsWith('/') ? apiPath : `/${apiPath}`}`;
  const token = options.token || process.env.PORTRAIT_ACTING_STUDIO_TOKEN || '';
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  if (typeof fetchImpl !== 'function') {
    throw new Error('Fetch implementation is not available.');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const body = JSON.stringify({
    data: [input.image ?? null, input.audio ?? null, input.expression ?? 'neutral'],
  });

  const controller = new AbortController();
  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 30000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Portrait Acting Studio HTTP ${response.status}`);
    }

    const raw = await response.json();
    return normalizeBlendshapePayload(raw, { mock: false, fps: input.fps });
  } finally {
    clearTimeout(timer);
  }
}
