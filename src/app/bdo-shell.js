// Floating theme switcher, cinematic photo mode, and static pose library panel.
import {
  DYNAMIC_POSE_LIBRARY,
  POSE_ANGLES,
  POSE_CATEGORIES,
  POSE_STYLES,
  STATIC_POSE_LIBRARY,
  filterPosesByCategory,
  posePreview,
} from './bdo-pose-library.js';

const STORAGE_KEY = 'humanoit.bdo.theme';
const POSE_STORAGE_KEY = 'humanoit.bdo.pose';
const LANG_STORAGE_KEY = 'humanoit.bdo.lang';
// The floating shell is translated; pose names/descriptions stay as authored.
const STRINGS = {
  tr: { photo: 'Fotoğraf Modu (F9)', poses: 'Pozlar', library: 'Poz Kütüphanesi', dynamic: 'Dinamik (oynat)', static: 'Statik', share: 'Linki Kopyala', lang: 'EN' },
  en: { photo: 'Photo Mode (F9)', poses: 'Poses', library: 'Pose Library', dynamic: 'Dynamic (play)', static: 'Static', share: 'Copy Link', lang: 'TR' },
};
function readLanguage() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
}
function poseThumb(pose, index) {
  const sway = ((index * 37) % 11) - 5;
  const arm = pose.cameraHint === 'head' ? 4 : 10 + (index % 3) * 4;
  const headR = pose.cameraHint === 'head' ? 9 : 5;
  return `<svg class="bdo-pose-thumb" viewBox="0 0 48 48" aria-hidden="true"><circle cx="${24 + sway / 3}" cy="${headR + 6}" r="${headR}" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M24 18 L${24 + sway} 34 M24 22 L${24 - arm} 30 M24 22 L${24 + arm} ${30 - (index % 4)} M${24 + sway} 34 L${20 + sway} 44 M${24 + sway} 34 L${28 + sway} 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}
const THEMES = [
  { id: 'gold', label: 'Obsidyen Altın' },
  { id: 'silver', label: 'Gümüş Gece' },
  { id: 'crimson', label: 'Kızıl Şafak' },
];

function applyTheme(themeId) {
  const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'gold';
  if (valid === 'gold') {
    document.documentElement.removeAttribute('data-bdo-theme');
  } else {
    document.documentElement.setAttribute('data-bdo-theme', valid);
  }
  try {
    localStorage.setItem(STORAGE_KEY, valid);
  } catch {
    // ignore storage failures
  }
  return valid;
}

function initBdoShell() {
  const saved = (() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'gold';
    } catch {
      return 'gold';
    }
  })();
  let currentTheme = applyTheme(saved);
  let lang = readLanguage();
  const t = () => STRINGS[lang];

  const bar = document.createElement('div');
  bar.className = 'bdo-shell-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Görünüm kontrolleri');

  const themeButtons = THEMES.map((theme) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bdo-shell-btn';
    btn.setAttribute('aria-pressed', String(theme.id === currentTheme));
    btn.innerHTML = `<span class="bdo-swatch ${theme.id}"></span><span>${theme.label}</span>`;
    btn.addEventListener('click', () => {
      currentTheme = applyTheme(theme.id);
      themeButtons.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(THEMES[i].id === currentTheme));
      });
    });
    bar.appendChild(btn);
    return btn;
  });

  const photoBtn = document.createElement('button');
  photoBtn.type = 'button';
  photoBtn.className = 'bdo-shell-btn';
  photoBtn.setAttribute('aria-pressed', 'false');
  photoBtn.textContent = t().photo;

  const togglePhoto = () => {
    const next = document.documentElement.getAttribute('data-bdo-photo') !== 'on';
    if (next) {
      document.documentElement.setAttribute('data-bdo-photo', 'on');
    } else {
      document.documentElement.removeAttribute('data-bdo-photo');
    }
    photoBtn.setAttribute('aria-pressed', String(next));
  };

  photoBtn.addEventListener('click', togglePhoto);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'F9') {
      event.preventDefault();
      togglePhoto();
    }
  });

  bar.appendChild(photoBtn);

  const poseToggleBtn = document.createElement('button');
  poseToggleBtn.type = 'button';
  poseToggleBtn.className = 'bdo-shell-btn';
  poseToggleBtn.setAttribute('aria-pressed', 'false');
  poseToggleBtn.textContent = t().poses;

  const posePanel = document.createElement('section');
  posePanel.className = 'bdo-pose-panel';
  posePanel.hidden = true;
  posePanel.setAttribute('aria-label', 'Statik poz kütüphanesi');

  const panelHead = document.createElement('div');
  panelHead.className = 'bdo-pose-head';
  panelHead.innerHTML =
    `<strong class="bdo-pose-title">${t().library}</strong><span style="display:inline-flex;gap:6px;align-items:center">` +
    '<a href="https://wavespeed.ai/free-tools/ai-pose-gallery" target="_blank" rel="noopener noreferrer" class="bdo-pose-tag" style="text-decoration:none">WaveSpeed Referans</a>' +
    `<span class="bdo-pose-tag bdo-static-tag">${t().static}</span></span>`;
  posePanel.appendChild(panelHead);

  const filterRow = document.createElement('div');
  filterRow.className = 'bdo-pose-filters';
  posePanel.appendChild(filterRow);

  const metaRow = document.createElement('div');
  metaRow.className = 'bdo-pose-filters';
  metaRow.style.marginTop = '-4px';
  posePanel.appendChild(metaRow);

  const grid = document.createElement('div');
  grid.className = 'bdo-pose-grid';
  posePanel.appendChild(grid);

  let activeCategory = 'Tümü';
  let activeAngle = POSE_ANGLES[0];
  let activeStyle = POSE_STYLES[0];
  let activePoseId = (() => {
    try {
      return localStorage.getItem(POSE_STORAGE_KEY) || STATIC_POSE_LIBRARY[0].id;
    } catch {
      return STATIC_POSE_LIBRARY[0].id;
    }
  })();

  const emitSelection = (pose) => {
    window.dispatchEvent(
      new CustomEvent('humanoit:pose-select', {
        detail: { ...pose, angle: activeAngle, style: activeStyle, preview: posePreview(pose) },
      }),
    );
  };

  POSE_ANGLES.forEach((angle) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'bdo-shell-btn';
    chip.dataset.angle = angle;
    chip.textContent = angle;
    chip.setAttribute('aria-pressed', String(angle === activeAngle));
    chip.addEventListener('click', () => {
      activeAngle = angle;
      metaRow.querySelectorAll('[data-angle]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.angle === activeAngle));
      });
      const current = STATIC_POSE_LIBRARY.find((p) => p.id === activePoseId);
      if (current) emitSelection(current);
    });
    metaRow.appendChild(chip);
  });

  POSE_STYLES.forEach((style) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'bdo-shell-btn';
    chip.dataset.style = style;
    chip.textContent = style;
    chip.setAttribute('aria-pressed', String(style === activeStyle));
    chip.addEventListener('click', () => {
      activeStyle = style;
      metaRow.querySelectorAll('[data-style]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.style === activeStyle));
      });
      const current = STATIC_POSE_LIBRARY.find((p) => p.id === activePoseId);
      if (current) emitSelection(current);
    });
    metaRow.appendChild(chip);
  });

  const renderGrid = () => {
    grid.innerHTML = '';
    for (const pose of filterPosesByCategory(activeCategory)) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'bdo-pose-card';
      card.setAttribute('aria-pressed', String(pose.id === activePoseId));
      card.innerHTML = `${poseThumb(pose, STATIC_POSE_LIBRARY.indexOf(pose))}<span class="bdo-pose-name">${pose.label}</span><span class="bdo-pose-desc">${pose.description}</span>`;
      card.addEventListener('click', () => {
        activePoseId = pose.id;
        try {
          localStorage.setItem(POSE_STORAGE_KEY, pose.id);
        } catch {
          // ignore storage failures
        }
        renderGrid();
        emitSelection(pose);
      });
      grid.appendChild(card);
    }
  };

  POSE_CATEGORIES.forEach((cat) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'bdo-shell-btn';
    chip.textContent = cat;
    chip.setAttribute('aria-pressed', String(cat === activeCategory));
    chip.addEventListener('click', () => {
      activeCategory = cat;
      filterRow.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.textContent === activeCategory));
      });
      renderGrid();
    });
    filterRow.appendChild(chip);
  });

  renderGrid();

  const dynamicRow = document.createElement('div');
  dynamicRow.className = 'bdo-pose-filters';
  dynamicRow.style.marginTop = '8px';
  const dynamicTitle = document.createElement('span');
  dynamicTitle.className = 'bdo-pose-tag';
  dynamicTitle.textContent = t().dynamic;
  dynamicRow.appendChild(dynamicTitle);
  for (const pose of DYNAMIC_POSE_LIBRARY) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bdo-shell-btn';
    btn.textContent = pose.label;
    btn.addEventListener('click', () => emitSelection(pose));
    dynamicRow.appendChild(btn);
  }
  posePanel.appendChild(dynamicRow);

  poseToggleBtn.addEventListener('click', () => {
    const open = posePanel.hidden;
    posePanel.hidden = !open;
    poseToggleBtn.setAttribute('aria-pressed', String(open));
  });

  const langBtn = document.createElement('button');
  langBtn.type = 'button';
  langBtn.className = 'bdo-shell-btn';
  langBtn.textContent = t().lang;
  langBtn.addEventListener('click', () => {
    lang = lang === 'tr' ? 'en' : 'tr';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage failures
    }
    document.documentElement.lang = lang;
    photoBtn.textContent = t().photo;
    poseToggleBtn.textContent = t().poses;
    langBtn.textContent = t().lang;
    shareBtn.textContent = t().share;
    const title = posePanel.querySelector('.bdo-pose-title');
    if (title) title.textContent = t().library;
    const staticTag = posePanel.querySelector('.bdo-static-tag');
    if (staticTag) staticTag.textContent = t().static;
    dynamicTitle.textContent = t().dynamic;
  });

  const shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.className = 'bdo-shell-btn';
  shareBtn.textContent = t().share;
  shareBtn.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('humanoit:share-character'));
  });

  bar.appendChild(poseToggleBtn);
  bar.appendChild(langBtn);
  bar.appendChild(shareBtn);
  document.body.appendChild(posePanel);
  document.body.appendChild(bar);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBdoShell, { once: true });
} else {
  initBdoShell();
}
