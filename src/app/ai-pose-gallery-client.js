// Read-only, SFW-only MCP client for https://ai-pose-gallery.anhao.app/mcp
// (anhao/ai-pose-gallery-zh). Never redistributes gallery images locally.
export const AI_POSE_GALLERY_MCP_URL = 'https://ai-pose-gallery.anhao.app/mcp';
export const AI_POSE_GALLERY_SITE_URL = 'https://ai-pose-gallery.anhao.app/poses';

export const AI_POSE_ANGLES = [
  { id: '', tr: 'Tümü', en: 'All' },
  { id: 'front', tr: 'Ön', en: 'Front' },
  { id: 'side', tr: 'Yan', en: 'Side' },
  { id: 'back', tr: 'Arka', en: 'Back' },
  { id: 'high', tr: 'Üstten', en: 'High' },
];

export function normalizeRemotePose(item, useDepth = false) {
  if (!item || item.is_nsfw) return null;
  const label = item.name_en || item.name || item.pose_number || item.id;
  const category = item.category_en || item.category || 'Reference';
  const angle = item.angle_en || item.angle || '';
  const thumb = useDepth
    ? item.depth_thumbnail_url || item.thumbnail_url
    : item.thumbnail_url || item.depth_thumbnail_url;
  const imageUrl = useDepth
    ? item.depth_url || item.mannequin_url || item.image_url
    : item.mannequin_url || item.image_url || item.depth_url;

  return {
    id: item.id,
    poseNumber: item.pose_number || '',
    label,
    category,
    angle,
    system: item.system_en || item.system || '',
    description: [category, angle].filter(Boolean).join(' · '),
    thumbnailUrl: thumb || '',
    imageUrl: imageUrl || '',
    mannequinUrl: item.mannequin_url || item.image_url || '',
    depthUrl: item.depth_url || '',
    depthThumbnailUrl: item.depth_thumbnail_url || '',
    mannequinThumbnailUrl: item.thumbnail_url || '',
    pageUrl: item.page_url || AI_POSE_GALLERY_SITE_URL,
    source: 'ai-pose-gallery-zh',
    cameraHint: /upper/i.test(String(item.system_en || '')) ? 'head' : 'body',
  };
}

export async function searchRemotePoses(
  { query = '', angle = '', limit = 12, offset = 0, useDepth = false } = {},
  fetchImpl = globalThis.fetch,
) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch kullanılamıyor.');
  }

  const args = {
    query: String(query || '').trim(),
    limit: Math.max(1, Math.min(24, Number(limit) || 12)),
    offset: Math.max(0, Number(offset) || 0),
    include_nsfw: false,
    use_depth: Boolean(useDepth),
  };
  if (angle) args.angle = angle;

  const res = await fetchImpl(AI_POSE_GALLERY_MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'search_poses',
        arguments: args,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`AI Pose Gallery yanıt vermedi (HTTP ${res.status}).`);
  }

  const rpc = await res.json();
  const rawText = rpc?.result?.content?.[0]?.text;
  if (!rawText) {
    throw new Error('AI Pose Gallery beklenmedik yanıt döndürdü.');
  }

  const payload = JSON.parse(rawText);
  const items = Array.isArray(payload.items)
    ? payload.items.map((item) => normalizeRemotePose(item, useDepth)).filter(Boolean)
    : [];

  return {
    totalMatched: Number(payload.total_matched) || items.length,
    offset: Number(payload.offset) || 0,
    sfwFiltered: Boolean(payload.sfw_filtered),
    items,
  };
}
