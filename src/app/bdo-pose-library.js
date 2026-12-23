/**
 * Static pose catalog for the Humanoit pose switcher panel.
 * Modeled after multi-category, multi-angle reference galleries (e.g. WaveSpeed AI Pose Gallery).
 * Designed so a dynamic pose library can later append entries using the same shape.
 */
export const POSE_CATEGORIES = [
  'Tümü',
  'Temel',
  'Portre',
  'Moda',
  'Yaşam Tarzı',
  'Aksiyon',
  'Çift',
];

export const POSE_ANGLES = ['Ön', '3/4', 'Yan', 'Arka'];
export const POSE_STYLES = ['3D', 'Çizgi'];

export const STATIC_POSE_LIBRARY = [
  {
    id: 'neutral',
    label: 'Nötr Duruş',
    category: 'Temel',
    description: 'Dengeli temel referans duruşu (T/A-pose yakın).',
    cameraHint: 'body',
    defaultAngle: 'Ön',
  },
  {
    id: 'relaxed',
    label: 'Rahat Duruş',
    category: 'Temel',
    description: 'Ağırlık tek bacakta, doğal omuz düşüşü.',
    cameraHint: 'body',
    defaultAngle: '3/4',
  },
  {
    id: 'hands-on-hips',
    label: 'Eller Belde',
    category: 'Temel',
    description: 'Kıyafet ve oran kontrolü için klasik duruş.',
    cameraHint: 'body',
    defaultAngle: 'Ön',
  },
  {
    id: 'portrait-3q',
    label: 'Portre (3/4)',
    category: 'Portre',
    description: 'Hafif dönük omuz ve baş açısıyla yüz çekimi.',
    cameraHint: 'head',
    defaultAngle: '3/4',
  },
  {
    id: 'close-look',
    label: 'Yakın Bakış',
    category: 'Portre',
    description: 'Göz ve mimik kontrolü için düz ön duruş.',
    cameraHint: 'head',
    defaultAngle: 'Ön',
  },
  {
    id: 'over-shoulder',
    label: 'Omuz Üstü Bakış',
    category: 'Portre',
    description: 'Sırt dönük, baş kameraya çevrili dramatik açı.',
    cameraHint: 'head',
    defaultAngle: 'Arka',
  },
  {
    id: 'runway-stride',
    label: 'Podyum Yürüyüşü',
    category: 'Moda',
    description: 'Uzun adım, dik duruş ve belirgin omuz hattı.',
    cameraHint: 'body',
    defaultAngle: 'Ön',
  },
  {
    id: 'editorial-lean',
    label: 'Editoryal Eğim',
    category: 'Moda',
    description: 'Asimetrik kalça/omuz dengesiyle katalog duruşu.',
    cameraHint: 'body',
    defaultAngle: '3/4',
  },
  {
    id: 'coat-turn',
    label: 'Palto Dönüşü',
    category: 'Moda',
    description: 'Etek/palto hareketini öne çıkaran yan dönüş.',
    cameraHint: 'body',
    defaultAngle: 'Yan',
  },
  {
    id: 'coffee-sit',
    label: 'Kafe Oturuşu',
    category: 'Yaşam Tarzı',
    description: 'Doğal oturma ve öne hafif eğilimli sohbet pozu.',
    cameraHint: 'body',
    defaultAngle: '3/4',
  },
  {
    id: 'window-gaze',
    label: 'Uzaklara Bakış',
    category: 'Yaşam Tarzı',
    description: 'Yan profilden sakin ve düşünceli günlük duruş.',
    cameraHint: 'body',
    defaultAngle: 'Yan',
  },
  {
    id: 'casual-pocket',
    label: 'Eller Cepte',
    category: 'Yaşam Tarzı',
    description: 'Gündelik şehir çekimi için rahat duruş.',
    cameraHint: 'body',
    defaultAngle: 'Ön',
  },
  {
    id: 'heroic',
    label: 'Kahraman',
    category: 'Aksiyon',
    description: 'Dik omuz, hafif açık kollar, güçlü silüet.',
    cameraHint: 'body',
    defaultAngle: '3/4',
  },
  {
    id: 'combat-ready',
    label: 'Savaş Hazır',
    category: 'Aksiyon',
    description: 'Öne eğik ağırlık merkezi, tetikte kollar.',
    cameraHint: 'body',
    defaultAngle: '3/4',
  },
  {
    id: 'walk-step',
    label: 'Yürüyüş Adımı',
    category: 'Aksiyon',
    description: 'Tek adım önde dondurulmuş hareket anı.',
    cameraHint: 'body',
    defaultAngle: 'Yan',
  },
  {
    id: 'sprint-launch',
    label: 'Koşu Çıkışı',
    category: 'Aksiyon',
    description: 'Dinamik öne eğim ve yüksek enerji çizgisi.',
    cameraHint: 'body',
    defaultAngle: 'Yan',
  },
  {
    id: 'duo-side-by-side',
    label: 'Yan Yana İkili',
    category: 'Çift',
    description: 'İki karakterin aynı kadrajda dengeli duruşu.',
    cameraHint: 'body',
    defaultAngle: 'Ön',
  },
  {
    id: 'duo-facing',
    label: 'Karşılıklı İkili',
    category: 'Çift',
    description: 'Birbirine dönük diyalog/etkileşim kompozisyonu.',
    cameraHint: 'body',
    defaultAngle: 'Yan',
  },
];

// Dynamic poses reference real motion clips already shipped with the editor.
// Entries whose clip is not installed (e.g. Dance) fall back to Idle in the
// editor bridge; see the humanoit:pose-select listener in src/app/editor.js.
export const DYNAMIC_POSE_LIBRARY = [
  { id: 'dyn-idle', label: 'Nefes Alan Idle', category: 'Temel', clip: 'Idle', dynamic: true, description: 'Duran canlı nefes ve bakış animasyonu.', cameraHint: 'body', defaultAngle: 'Ön' },
  { id: 'dyn-dance', label: 'Dans', category: 'Aksiyon', clip: 'Dance', dynamic: true, description: 'Yerleşik dans hareketi (kuruluysa).', cameraHint: 'body', defaultAngle: 'Ön' },
  { id: 'dyn-sitting', label: 'Oturma', category: 'Yaşam Tarzı', clip: 'Sitting', dynamic: true, description: 'Yakalanmış oturma pozu (kuruluysa).', cameraHint: 'body', defaultAngle: '3/4' },
];

/**
 * Preview used by the editor bridge for static poses: the built-in Idle clip
 * frozen at a pose-specific phase. WaveSpeed-style reference poses are
 * composition guides until dedicated mocap is added per pose.
 */
export function posePreview(pose) {
  if (pose?.clip) return { clip: pose.clip, dynamic: Boolean(pose.dynamic), time: 0 };
  const index = STATIC_POSE_LIBRARY.findIndex((entry) => entry.id === pose?.id);
  const slot = index < 0 ? 0 : index;
  return { clip: 'Idle', dynamic: false, time: Number((1.5 + slot * 2.37).toFixed(2)) };
}

export function filterPosesByCategory(category = 'Tümü', library = STATIC_POSE_LIBRARY) {
  if (!category || category === 'Tümü') return [...library];
  return library.filter((pose) => pose.category === category);
}

export function filterPoses({ category = 'Tümü', angle = '' } = {}, library = STATIC_POSE_LIBRARY) {
  let out = filterPosesByCategory(category, library);
  if (angle) {
    out = out.filter((pose) => !pose.defaultAngle || pose.defaultAngle === angle);
  }
  return out;
}
