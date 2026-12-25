// Modular AI 3D workflow panels adapted from Open3DStudio for future 3DAIGC-API integration.
const CONFIG_KEY = 'humanoit.ai3d.config';
const QUEUE_KEY = 'humanoit.ai3d.queue';

export const AI_WORKFLOWS = [
  {
    id: 'mesh-generation',
    tr: 'Mesh Üret',
    en: 'Mesh Generation',
    endpoint: '/api/v1/mesh-generation',
    descTr: 'Metin veya görsel referanstan 3D mesh oluşturma (text-to-3d / image-to-3d).',
    descEn: 'Generate a 3D mesh from text or an image reference (text-to-3d / image-to-3d).',
    fields: [
      { key: 'mode', label: 'Mod', type: 'select', options: ['text-to-3d', 'image-to-3d'], default: 'text-to-3d' },
      { key: 'prompt', label: 'Prompt', type: 'textarea', default: '' },
      { key: 'targetFaces', label: 'Hedef yüzey', type: 'number', default: 20000, min: 1000, max: 200000 },
      { key: 'seed', label: 'Seed', type: 'number', default: 42, min: 0, max: 999999 },
    ],
  },
  {
    id: 'mesh-painting',
    tr: 'Doku Boyama',
    en: 'Mesh Painting',
    endpoint: '/api/v1/mesh-painting',
    descTr: 'Mevcut modele metin veya referans görsele göre PBR doku üretimi.',
    descEn: 'Synthesize PBR textures onto a mesh from text or image guidance.',
    fields: [
      { key: 'prompt', label: 'Doku tarifi', type: 'textarea', default: '' },
      { key: 'resolution', label: 'Çözünürlük', type: 'select', options: ['1024', '2048', '4096'], default: '2048' },
      { key: 'metallicRoughness', label: 'PBR haritalarını dahil et', type: 'checkbox', default: true },
    ],
  },
  {
    id: 'mesh-segmentation',
    tr: 'Segmentasyon',
    en: 'Segmentation',
    endpoint: '/api/v1/mesh-segmentation',
    descTr: 'Mesh yüzeyini anlamlı parçalara (kafa, gövde, kol, aksesuar vb.) ayırır.',
    descEn: 'Split a mesh into semantic parts (head, torso, limbs, accessories).',
    fields: [
      { key: 'maxParts', label: 'Maks. parça', type: 'number', default: 8, min: 2, max: 64 },
      { key: 'colorize', label: 'Parça rengi önizle', type: 'checkbox', default: true },
    ],
  },
  {
    id: 'part-completion',
    tr: 'Parça Tamamlama',
    en: 'Part Completion',
    endpoint: '/api/v1/part-completion',
    descTr: 'Eksik veya kapalı kalan mesh parçalarını yapay zeka ile tamamlar.',
    descEn: 'Complete missing or occluded mesh geometry with AI assistance.',
    fields: [
      { key: 'regionHint', label: 'Eksik bölge notu', type: 'text', default: '' },
      { key: 'symmetry', label: 'Simetri koru', type: 'checkbox', default: true },
    ],
  },
  {
    id: 'auto-rigging',
    tr: 'Otomatik Rig',
    en: 'Auto Rigging',
    endpoint: '/api/v1/auto-rigging',
    descTr: 'Karakter mesh’ine otomatik iskelet (skeleton) ve ağırlık boyama (skinning) üretir.',
    descEn: 'Generate an automatic skeleton and skin weights for character meshes.',
    fields: [
      { key: 'skeletonType', label: 'İskelet tipi', type: 'select', options: ['humanoid', 'biped', 'generic'], default: 'humanoid' },
      { key: 'exportFormat', label: 'Çıktı formatı', type: 'select', options: ['glb', 'fbx'], default: 'glb' },
    ],
  },
  {
    id: 'mesh-retopology',
    tr: 'Retopoloji',
    en: 'Retopology',
    endpoint: '/api/v1/mesh-retopology',
    descTr: 'Yüksek poligonlu modeli temiz ve oyun dostu topolojiye indirger.',
    descEn: 'Rebuild dense meshes into clean, game-ready topology.',
    fields: [
      { key: 'targetPolys', label: 'Hedef poligon', type: 'number', default: 12000, min: 500, max: 150000 },
      { key: 'topology', label: 'Tip', type: 'select', options: ['quad', 'triangle'], default: 'quad' },
    ],
  },
  {
    id: 'mesh-uv-unwrapping',
    tr: 'UV Açma',
    en: 'UV Unwrapping',
    endpoint: '/api/v1/mesh-uv-unwrapping',
    descTr: 'Otomatik dikiş (seam) kesme ve çakışmayan UV atlas yerleşimi üretir.',
    descEn: 'Generate automatic seams and non-overlapping UV atlas packing.',
    fields: [
      { key: 'atlasSize', label: 'Atlas boyutu', type: 'select', options: ['1024', '2048', '4096'], default: '2048' },
      { key: 'padding', label: 'Ada boşluğu (px)', type: 'number', default: 8, min: 0, max: 64 },
    ],
  },
  {
    id: 'mesh-editing',
    tr: 'Mesh Düzenleme',
    en: 'Mesh Editing',
    endpoint: '/api/v1/mesh-editing',
    descTr: 'Metin veya görsel yönergeyle mevcut 3D modeli hedefli düzenleme.',
    descEn: 'Apply targeted text- or image-guided edits to an existing 3D mesh.',
    fields: [
      { key: 'instruction', label: 'Düzenleme komutu', type: 'textarea', default: '' },
      { key: 'strength', label: 'Etki gücü (0.1–1.0)', type: 'number', default: 0.6, min: 0.1, max: 1.0, step: 0.05 },
    ],
  },
];

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function getAiWorkflow(id) {
  return AI_WORKFLOWS.find((w) => w.id === id) || AI_WORKFLOWS[0];
}

export function defaultParamsForWorkflow(id) {
  const wf = getAiWorkflow(id);
  const out = {};
  for (const field of wf.fields) out[field.key] = field.default;
  return out;
}

export function loadAi3dConfig() {
  const saved = safeReadJson(CONFIG_KEY, null);
  return {
    endpoint: String(saved?.endpoint || 'http://localhost:7842').trim(),
    apiKey: String(saved?.apiKey || ''),
  };
}

export function saveAi3dConfig(config) {
  const next = {
    endpoint: String(config?.endpoint || '').trim().replace(/\/+$/, ''),
    apiKey: String(config?.apiKey || ''),
  };
  safeWriteJson(CONFIG_KEY, next);
  return next;
}

export function listAiJobs() {
  const rows = safeReadJson(QUEUE_KEY, []);
  return Array.isArray(rows) ? rows : [];
}

export function enqueueAiJob(workflowId, params = {}, meta = {}) {
  const wf = getAiWorkflow(workflowId);
  const job = {
    id: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    workflowId: wf.id,
    endpoint: wf.endpoint,
    title: wf.tr,
    params: { ...defaultParamsForWorkflow(wf.id), ...params },
    characterName: String(meta.characterName || 'Character'),
    status: 'queued',
    createdAt: new Date().toISOString(),
  };
  const next = [job, ...listAiJobs()].slice(0, 40);
  safeWriteJson(QUEUE_KEY, next);
  return job;
}

export function updateAiJobStatus(jobId, status, note = '') {
  const next = listAiJobs().map((job) =>
    job.id === jobId ? { ...job, status, note: String(note || job.note || '') } : job,
  );
  safeWriteJson(QUEUE_KEY, next);
  return next.find((j) => j.id === jobId) || null;
}

export function removeAiJob(jobId) {
  const next = listAiJobs().filter((j) => j.id !== jobId);
  safeWriteJson(QUEUE_KEY, next);
  return next;
}

export async function pingAi3dBackend(config, fetchImpl = globalThis.fetch) {
  const base = String(config?.endpoint || '').trim().replace(/\/+$/, '');
  if (!base) return { ok: false, message: 'Endpoint boş.' };
  if (typeof fetchImpl !== 'function') return { ok: false, message: 'fetch kullanılamıyor.' };
  const headers = {};
  if (config?.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  try {
    const res = await fetchImpl(`${base}/health`, { method: 'GET', headers });
    if (!res.ok) return { ok: false, status: res.status, message: `HTTP ${res.status}` };
    return { ok: true, status: res.status, message: '3DAIGC-API bağlantısı hazır.' };
  } catch (err) {
    return { ok: false, message: err?.message || 'Bağlantı kurulamadı (backend çevrimdışı).' };
  }
}

export async function submitAiJobToBackend(job, config, fetchImpl = globalThis.fetch) {
  const base = String(config?.endpoint || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('3DAIGC-API endpoint ayarlanmadı.');
  if (typeof fetchImpl !== 'function') throw new Error('fetch kullanılamıyor.');
  const headers = { 'Content-Type': 'application/json' };
  if (config?.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  const res = await fetchImpl(`${base}${job.endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      workflow: job.workflowId,
      characterName: job.characterName,
      params: job.params,
    }),
  });
  if (!res.ok) {
    throw new Error(`3DAIGC-API hatası (HTTP ${res.status})`);
  }
  const data = await res.json().catch(() => ({}));
  return data;
}
