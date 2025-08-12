import { newsFiles } from '../news/index.js';

const newsGrid = document.getElementById('newsGrid');
const loadingEl = document.getElementById('loading');
const emptyEl = document.getElementById('empty');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileFilters = document.getElementById('mobileFilters');

const articleModal = document.getElementById('articleModal');
const modalContent = document.getElementById('modalContent');

const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');

let allArticles = [];
let filteredArticles = [];
let currentCategory = 'Все';

let lightboxImages = [];
let lightboxIndex = 0;

function byDateDesc(a, b) {
  return new Date(b.date) - new Date(a.date);
}

function formatDate(iso) {
  try {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch { return iso; }
}

function createBadge(category) {
  const colors = {
    'Кино': 'from-accentViolet to-fuchsia-500',
    'Музыка': 'from-accentPink to-rose-500',
    'Мода': 'from-amber-400 to-accentGold',
    'Скандалы': 'from-red-500 to-orange-500',
    'Прочее': 'from-teal-500 to-cyan-500'
  };
  const grad = colors[category] || 'from-slate-400 to-slate-600';
  return `<span class="inline-flex items-center text-[11px] font-semibold uppercase tracking-wider px-2 py-1 rounded-full bg-gradient-to-tr ${grad} text-white shadow">${category}</span>`;
}

function cardTemplate(article, idx) {
  const cover = (article.images && article.images[0]) ? `./images/${article.images[0]}` : './images/photo1.svg';
  return `
    <article class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm card-hover cursor-pointer group" data-idx="${idx}" data-category="${article.category}">
      <div class="aspect-[16/9] overflow-hidden relative">
        <img src="${cover}" alt="${article.title}" class="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]" />
        <div class="absolute top-3 left-3">${createBadge(article.category)}</div>
      </div>
      <div class="p-4 space-y-2">
        <h3 class="text-lg font-bold leading-snug group-hover:text-accentViolet">${article.title}</h3>
        <p class="text-slate-600">${article.subtitle}</p>
        <div class="text-[12px] text-slate-500">${formatDate(article.date)}</div>
      </div>
    </article>
  `;
}

function bannerInlineTemplate() {
  return `
    <a href="#" class="block col-span-full">
      <img data-src-svg="./images/banner-inline.svg" data-png-width="1600" data-png-height="300" alt="Реклама Альфа-Банка" class="banner-to-png w-full h-32 object-cover rounded-2xl border border-slate-200 shadow-sm" />
    </a>
  `;
}

import { hydrateBannerImgs } from './banner-png.js';

function renderGrid(list) {
  newsGrid.innerHTML = '';
  if (!list.length) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  const parts = [];
  list.forEach((a, i) => {
    // insert inline banner after 4th item (index 3)
    if (i === 4) parts.push(bannerInlineTemplate());
    parts.push(cardTemplate(a, i));
  });
  newsGrid.innerHTML = parts.join('');
  // Ensure inline banner is hydrated to PNG as well
  hydrateBannerImgs();

  // attach card click to open modal
  [...newsGrid.querySelectorAll('article[data-idx]')].forEach(el => {
    el.addEventListener('click', () => openArticleModal(list[Number(el.dataset.idx)]));
  });

  // hover ring follows cursor
  newsGrid.addEventListener('pointermove', e => {
    const card = e.target.closest('.card-hover');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    card.style.setProperty('--mx', mx + 'px');
    card.style.setProperty('--my', my + 'px');
  });
}

function filterByCategory(cat) {
  currentCategory = cat;
  if (cat === 'Все') filteredArticles = [...allArticles];
  else filteredArticles = allArticles.filter(a => a.category === cat);
  renderGrid(filteredArticles);
}

function setupCategoryControls() {
  const allButtons = document.querySelectorAll('.cat-btn');
  allButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      allButtons.forEach(b => b.classList.remove('active'));
      const sameTextBtns = document.querySelectorAll(`.cat-btn[data-category="${btn.dataset.category}"]`);
      sameTextBtns.forEach(b => b.classList.add('active'));
      filterByCategory(btn.dataset.category);
    });
  });
  mobileMenuBtn?.addEventListener('click', () => {
    mobileFilters.classList.toggle('hidden');
  });
}

function openArticleModal(article) {
  const gallery = (article.images || []).map((img, i) => `
    <button class="group relative overflow-hidden rounded-xl border border-slate-200" data-lightbox-index="${i}">
      <img src="./images/${img}" alt="${article.title} — фото ${i+1}" class="w-full h-32 object-cover group-hover:scale-[1.03] transition"/>
    </button>
  `).join('');

  const paragraphs = (article.content || []).map(p => `<p class="leading-7 text-[17px] text-slate-700">${p}</p>`).join('');

  modalContent.innerHTML = `
    <header class="space-y-3">
      <div>${createBadge(article.category)}</div>
      <h2 class="text-2xl md:text-3xl font-black leading-tight">${article.title}</h2>
      <p class="text-slate-600">${article.subtitle}</p>
      <div class="text-[12px] text-slate-500">${formatDate(article.date)}</div>
    </header>
    ${(article.images && article.images.length) ? `
      <div class="grid grid-cols-2 md:grid-cols-3 gap-3">${gallery}</div>
    ` : ''}
    <div class="prose prose-slate max-w-none">${paragraphs}</div>
  `;

  // Setup lightbox
  lightboxImages = (article.images || []).map(img => `./images/${img}`);
  [...modalContent.querySelectorAll('[data-lightbox-index]')].forEach(btn => {
    btn.addEventListener('click', () => {
      lightboxIndex = Number(btn.getAttribute('data-lightbox-index')) || 0;
      openLightbox(lightboxIndex);
    });
  });

  articleModal.classList.remove('hidden');
}

function openLightbox(index) {
  if (!lightboxImages.length) return;
  lightboxImage.src = lightboxImages[index];
  lightbox.classList.remove('hidden');
}

function closeOverlays() {
  articleModal.classList.add('hidden');
  lightbox.classList.add('hidden');
}

function setupOverlays() {
  document.addEventListener('click', (e) => {
    const closeTarget = e.target.closest('[data-close]');
    if (closeTarget) {
      const which = closeTarget.getAttribute('data-close');
      if (which === 'modal') articleModal.classList.add('hidden');
      if (which === 'lightbox') lightbox.classList.add('hidden');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeOverlays();
    if (!lightbox.classList.contains('hidden')) {
      if (e.key === 'ArrowRight') navigateLightbox(1);
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
    }
  });
  // Lightbox navigation
  document.querySelector('.lightbox-btn.next')?.addEventListener('click', () => navigateLightbox(1));
  document.querySelector('.lightbox-btn.prev')?.addEventListener('click', () => navigateLightbox(-1));
}

function navigateLightbox(step) {
  if (!lightboxImages.length) return;
  lightboxIndex = (lightboxIndex + step + lightboxImages.length) % lightboxImages.length;
  openLightbox(lightboxIndex);
}

async function loadAll() {
  try {
    // Try JSON module imports first
    const imports = newsFiles.map(name => import(new URL(`../news/${name}`, import.meta.url), { assert: { type: 'json' } }));
    const modules = await Promise.all(imports);
    allArticles = modules.map(m => m.default).sort(byDateDesc);
  } catch (err) {
    // Fallback: import JS bundle with all news
    try {
      const bundle = await import(new URL('../news/fallback-bundle.js', import.meta.url));
      allArticles = (bundle.allNews || []).sort(byDateDesc);
    } catch (e2) {
      console.error('Ошибка загрузки новостей:', err, e2);
      loadingEl.textContent = 'Не удалось загрузить новости. Откройте сайт в современном браузере или через локальный сервер.';
      return;
    }
  }

  filteredArticles = [...allArticles];
  loadingEl.classList.add('hidden');
  renderGrid(filteredArticles);
}

setupCategoryControls();
setupOverlays();
loadAll();