/**
 * Main Application Controller — Caderno de Receitas (Bar & Cozinha)
 */

import { renderDrinkIllustration, renderFoodIllustration, inferDrinkVisual } from './illustrations.js';
import { parseAppleNotesText, formatRecipeForAppleNotes, slugify } from './notes-parser.js';
import { discoverSimilarRecipes, fetchCocktailReferencePhoto } from './discovery.js';

const STORAGE_KEYS = {
  CUSTOM_RECIPES: 'receitas_custom_data_v1',
  FAVORITES: 'receitas_favorites_v1',
  THEME: 'receitas_theme_v1',
  VISUAL_MODE: 'receitas_visual_mode_v1',
  GEMINI_KEY: 'receitas_gemini_key_v1',
  GH_REPO: 'receitas_gh_repo_v1',
  GH_TOKEN: 'receitas_gh_token_v1',
  BANNER_DISMISSED: 'receitas_banner_dismissed_v1'
};

const ICLOUD_SOURCE_URL = 'https://www.icloud.com/notes/0b0gbmq7WPiv1X6_Y3_APDFXA';

const state = {
  sourceUrl: ICLOUD_SOURCE_URL,
  isSampleData: true,
  recipes: [],
  favorites: new Set(),
  activeView: 'catalog',       // 'catalog' | 'pantry'
  activeCategory: 'all',       // 'all' | 'drink' | 'food' | 'favorites'
  selectedTag: '',
  searchQuery: '',
  visualMode: 'photo',         // 'photo' | 'illustration'
  pantrySelected: new Set(),
  currentRecipeId: null,
  currentScale: 1,
  detailVisualOverride: null,  // 'photo' | 'illustration' | null
  checkedIngredients: new Set(),
  doneSteps: new Set(),
  discoverType: 'all',
  discoverSourceRecipe: null,
  geminiApiKey: '',
  wakeLockSentinel: null,
  timer: { remaining: 0, running: false, intervalId: null, label: '' }
};

// ============================================================================
// Utilities
// ============================================================================

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function norm(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function formatScaledAmount(amount, scale) {
  if (amount == null || !Number.isFinite(amount)) return '';
  const val = amount * scale;
  if (Math.abs(val - 0.25) < 0.02) return '¼';
  if (Math.abs(val - 0.5) < 0.02) return '½';
  if (Math.abs(val - 0.75) < 0.02) return '¾';
  if (Math.abs(val - 1.5) < 0.02) return '1½';
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
}

let toastTimeout = null;
function showToast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    el.hidden = true;
  }, 2900);
}

// ============================================================================
// Data Loading & Persistence
// ============================================================================

async function loadInitialData() {
  // Restore preferences
  try {
    const savedFavs = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || '[]');
    state.favorites = new Set(savedFavs);
  } catch { /* ignore */ }

  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
  if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }

  state.visualMode = localStorage.getItem(STORAGE_KEYS.VISUAL_MODE) || 'photo';
  state.geminiApiKey = localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || '';

  const savedRepo = localStorage.getItem(STORAGE_KEYS.GH_REPO);
  if (savedRepo && $('#gh-repo-input')) $('#gh-repo-input').value = savedRepo;

  // Always fetch canonical data/recipes.json as the authoritative base
  try {
    const res = await fetch('./data/recipes.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Falha ao carregar recipes.json');
    const data = await res.json();
    state.recipes = Array.isArray(data.recipes) ? data.recipes : [];
    state.isSampleData = Boolean(data.isSampleData);
    state.sourceUrl = data.sourceUrl || ICLOUD_SOURCE_URL;
  } catch (err) {
    console.error(err);
    showToast('Não foi possível carregar data/recipes.json.');
  }
}

function persistLocalRecipes() {
  const payload = {
    sourceUrl: state.sourceUrl || ICLOUD_SOURCE_URL,
    sourceName: "Pasta 'Receitas' — Apple Notes",
    lastSynced: new Date().toISOString(),
    isSampleData: state.isSampleData,
    recipes: state.recipes
  };
  localStorage.setItem(STORAGE_KEYS.CUSTOM_RECIPES, JSON.stringify(payload));
  return payload;
}

function persistFavorites() {
  localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify([...state.favorites]));
}

// ============================================================================
// Rendering: Media, Cards, Tags, Counts
// ============================================================================

function renderMediaBlock(recipe, forceMode = null) {
  const mode = forceMode || (recipe.category === 'drink' ? state.visualMode : 'photo');
  const hasPhoto = Boolean(recipe.image && recipe.image.trim());

  if (mode === 'illustration' || !hasPhoto) {
    const svg = recipe.category === 'drink'
      ? renderDrinkIllustration(recipe)
      : renderFoodIllustration(recipe);
    return `<div class="card-illustration-wrap">${svg}</div>`;
  }

  return `<img src="${escapeHtml(recipe.image)}" alt="${escapeHtml(recipe.title)}" loading="lazy" />`;
}

function updateCounts() {
  const total = state.recipes.length;
  const drinks = state.recipes.filter((r) => r.category === 'drink').length;
  const foods = state.recipes.filter((r) => r.category === 'food').length;
  const favs = state.recipes.filter((r) => state.favorites.has(r.id)).length;

  $('#count-all').textContent = total;
  $('#count-drink').textContent = drinks;
  $('#count-food').textContent = foods;
  $('#count-favorites').textContent = favs;
}

function updateSyncBanner() {
  const banner = $('#sync-banner');
  if (!banner) return;
  const dismissed = sessionStorage.getItem(STORAGE_KEYS.BANNER_DISMISSED) === '1';
  if (!state.isSampleData || dismissed) {
    banner.hidden = true;
  } else {
    banner.hidden = false;
  }
}

function renderTagStrip() {
  const strip = $('#tag-strip');
  if (!strip) return;

  const relevant = state.recipes.filter((r) => {
    if (state.activeCategory === 'drink') return r.category === 'drink';
    if (state.activeCategory === 'food') return r.category === 'food';
    if (state.activeCategory === 'favorites') return state.favorites.has(r.id);
    return true;
  });

  const tagCounts = new Map();
  relevant.forEach((r) => {
    (r.tags || []).forEach((t) => {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    });
  });

  const sortedTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t)
    .slice(0, 12);

  if (state.selectedTag && !sortedTags.includes(state.selectedTag)) {
    state.selectedTag = '';
  }

  strip.innerHTML = sortedTags
    .map((tag) => {
      const active = state.selectedTag === tag ? 'is-active' : '';
      return `<button type="button" class="tag-chip ${active}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
    })
    .join('');
}

function getFilteredRecipes() {
  const q = norm(state.searchQuery);
  return state.recipes.filter((r) => {
    if (state.activeCategory === 'drink' && r.category !== 'drink') return false;
    if (state.activeCategory === 'food' && r.category !== 'food') return false;
    if (state.activeCategory === 'favorites' && !state.favorites.has(r.id)) return false;
    if (state.selectedTag && !(r.tags || []).includes(state.selectedTag)) return false;

    if (q) {
      const haystack = norm([
        r.title,
        r.subcategory,
        r.description,
        r.baseSpirit,
        ...(r.tags || []),
        ...(r.ingredients || []).map((i) => i.item)
      ].join(' '));
      return haystack.includes(q);
    }
    return true;
  });
}

function buildRecipeCardHtml(recipe, matchLabel = '') {
  const isFav = state.favorites.has(recipe.id);
  const isFood = recipe.category === 'food';
  const tagsHtml = (recipe.tags || [])
    .slice(0, 3)
    .map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`)
    .join('');

  return `
    <article class="recipe-card" data-recipe-id="${escapeHtml(recipe.id)}" tabindex="0" role="button" aria-label="Abrir receita ${escapeHtml(recipe.title)}">
      <div class="card-media">
        ${renderMediaBlock(recipe)}
        <div class="card-top-overlay">
          <span class="cat-badge ${isFood ? 'is-food' : ''}">${isFood ? 'Comida' : 'Bebida'}</span>
          <button type="button" class="card-fav-btn ${isFav ? 'is-fav' : ''}" data-fav-id="${escapeHtml(recipe.id)}" aria-label="Favoritar ${escapeHtml(recipe.title)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
        ${matchLabel ? `<span class="card-match-badge">${escapeHtml(matchLabel)}</span>` : ''}
      </div>
      <div class="card-body">
        <div class="card-eyebrow">
          <span>${escapeHtml(recipe.subcategory || (isFood ? 'Cozinha' : 'Coquetelaria'))}</span>
          <span>${escapeHtml(recipe.prepTime || '')}</span>
        </div>
        <h3 class="card-title">${escapeHtml(recipe.title)}</h3>
        <p class="card-desc">${escapeHtml(recipe.description || '')}</p>
        <div class="card-footer">
          <div class="card-tags">${tagsHtml}</div>
          <button type="button" class="card-similar-trigger" data-similar-id="${escapeHtml(recipe.id)}">Parecidas &rarr;</button>
        </div>
      </div>
    </article>
  `;
}

function renderCatalog() {
  updateCounts();
  renderTagStrip();

  const grid = $('#recipe-grid');
  const empty = $('#empty-state');
  const list = getFilteredRecipes();

  if (list.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
  } else {
    empty.hidden = true;
    grid.innerHTML = list.map((r) => buildRecipeCardHtml(r)).join('');
  }

  // Sync visual toggle buttons
  $$('.vtoggle-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.visual === state.visualMode);
  });
}

// ============================================================================
// Pantry ("Tenho em Casa") View
// ============================================================================

const COMMON_PANTRY_ITEMS = [
  'Gin', 'Campari', 'Vermute', 'Whisky', 'Bourbon', 'Jack Daniel’s', 'Vodka', 'Cachaça', 'Pisco', 'Ouzo', 'Tônica',
  'Limão', 'Laranja', 'Maracujá', 'Gengibre', 'Café', 'Hortelã', 'Manjericão', 'Alecrim',
  'Carne', 'Carne seca', 'Bacon', 'Frango', 'Porco', 'Gorgonzola', 'Parmesão', 'Batata',
  'Tomate', 'Pimentão', 'Abobrinha', 'Repolho', 'Milho', 'Farinha', 'Azeite', 'Vinagre de maçã'
];

function renderPantryView() {
  const chipsContainer = $('#pantry-chips');
  const clearBtn = $('#btn-clear-pantry');
  const header = $('#pantry-results-header');
  const grid = $('#pantry-grid');

  // Merge common pantry staples with ingredients actually found in user recipes
  const dynamicItems = new Set(COMMON_PANTRY_ITEMS);
  state.recipes.forEach((r) => {
    if (r.baseSpirit) dynamicItems.add(r.baseSpirit);
  });

  chipsContainer.innerHTML = [...dynamicItems]
    .map((item) => {
      const sel = state.pantrySelected.has(item) ? 'is-selected' : '';
      return `<button type="button" class="pantry-chip ${sel}" data-pantry-item="${escapeHtml(item)}">${escapeHtml(item)}</button>`;
    })
    .join('');

  clearBtn.hidden = state.pantrySelected.size === 0;

  if (state.pantrySelected.size === 0) {
    header.textContent = 'Selecione 1 ou mais ingredientes acima para descobrir quais das suas receitas combinam.';
    grid.innerHTML = state.recipes.slice(0, 6).map((r) => buildRecipeCardHtml(r)).join('');
    return;
  }

  const chosen = [...state.pantrySelected].map(norm);
  const scored = state.recipes
    .map((r) => {
      const ingText = norm([r.title, r.baseSpirit, ...(r.ingredients || []).map((i) => i.item)].join(' '));
      const hits = chosen.filter((c) => ingText.includes(c)).length;
      return { recipe: r, hits };
    })
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  if (scored.length === 0) {
    header.innerHTML = 'Nenhuma receita da sua lista usa esses ingredientes. <button type="button" class="text-link" id="btn-pantry-discover-inline">Buscar receitas fora da lista com eles &rarr;</button>';
    grid.innerHTML = '';
    const inlineBtn = $('#btn-pantry-discover-inline');
    if (inlineBtn) {
      inlineBtn.addEventListener('click', () => {
        openDiscoverModal({
          query: `Receitas usando ${[...state.pantrySelected].join(', ')}`,
          typeFilter: 'all'
        });
      });
    }
    return;
  }

  header.textContent = `${scored.length} receita(s) da sua lista combinam com sua seleção:`;
  grid.innerHTML = scored
    .map(({ recipe, hits }) => {
      const label = hits === chosen.length ? 'Combinação perfeita' : `${hits}/${chosen.length} ingredientes`;
      return buildRecipeCardHtml(recipe, label);
    })
    .join('');
}

// ============================================================================
// Recipe Detail Modal (Interactive Bar & Kitchen Mode)
// ============================================================================

function extractDurationSeconds(stepText) {
  const m = stepText.match(/(\d+)\s*(seg(?:undos?)?|s\b|min(?:utos?)?)/i);
  if (!m) return null;
  const val = parseInt(m[1], 10);
  if (!val || val <= 0) return null;
  const isSec = m[2].toLowerCase().startsWith('s');
  return { seconds: isSec ? val : val * 60, label: `${val} ${isSec ? 'seg' : 'min'}` };
}

async function openRecipeDetail(recipeId) {
  const recipe = state.recipes.find((r) => r.id === recipeId);
  if (!recipe) return;

  state.currentRecipeId = recipe.id;
  state.currentScale = 1;
  state.detailVisualOverride = recipe.category === 'drink' ? state.visualMode : 'photo';
  state.checkedIngredients.clear();
  state.doneSteps.clear();

  renderRecipeDetailBody(recipe);

  const modal = $('#recipe-modal');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';

  // Update URL hash so individual recipes are directly shareable
  history.replaceState(null, '', `#receita=${encodeURIComponent(recipe.id)}`);

  // If it's a drink with no local photo yet, try fetching a live CocktailDB reference photo
  if (recipe.category === 'drink' && !recipe.image && (recipe.cocktailDbQuery || recipe.title)) {
    const livePhoto = await fetchCocktailReferencePhoto(recipe.cocktailDbQuery || recipe.title);
    if (livePhoto && state.currentRecipeId === recipe.id) {
      recipe.image = livePhoto;
      renderRecipeDetailBody(recipe);
      renderCatalog();
    }
  }
}

function renderRecipeDetailBody(recipe) {
  const isFood = recipe.category === 'food';
  const badge = $('#detail-category-badge');
  badge.textContent = isFood ? 'Comida' : 'Bebida';
  badge.classList.toggle('is-food', isFood);
  $('#detail-time-badge').textContent = recipe.prepTime || '';

  const favBtn = $('#btn-detail-fav');
  favBtn.classList.toggle('is-active', state.favorites.has(recipe.id));

  const effectiveVisual = state.detailVisualOverride || 'photo';
  const hasPhoto = Boolean(recipe.image);

  const servingsScaled = recipe.servings ? formatScaledAmount(recipe.servings, state.currentScale) : '1';
  const servingLabel = recipe.servingLabel || (isFood ? 'porções' : 'dose');

  const ingredientsHtml = (recipe.ingredients || [])
    .map((ing, idx) => {
      const checked = state.checkedIngredients.has(idx);
      const qtyStr = ing.amount != null ? `${formatScaledAmount(ing.amount, state.currentScale)}${ing.unit ? ' ' + ing.unit : ''}` : '';
      return `
        <li class="ingredient-item ${checked ? 'is-checked' : ''}" data-ing-idx="${idx}">
          <input type="checkbox" ${checked ? 'checked' : ''} aria-label="Marcar ${escapeHtml(ing.item)}" />
          <div class="ing-text">
            ${qtyStr ? `<span class="ing-qty">${escapeHtml(qtyStr)}</span>` : ''}
            <span>${escapeHtml(ing.item)}</span>
            ${ing.note ? `<span class="ing-note"> &mdash; ${escapeHtml(ing.note)}</span>` : ''}
          </div>
        </li>
      `;
    })
    .join('');

  const stepsHtml = (recipe.steps || [])
    .map((step, idx) => {
      const done = state.doneSteps.has(idx);
      const timerInfo = extractDurationSeconds(step);
      return `
        <li class="step-row ${done ? 'is-done' : ''}" data-step-idx="${idx}">
          <span class="step-num">${done ? '✓' : idx + 1}</span>
          <div class="step-content">
            <div>${escapeHtml(step)}</div>
            ${timerInfo ? `<button type="button" class="step-timer-btn" data-timer-sec="${timerInfo.seconds}" data-timer-label="${escapeHtml(recipe.title)} (${timerInfo.label})">⏱ Iniciar timer ${timerInfo.label}</button>` : ''}
          </div>
        </li>
      `;
    })
    .join('');

  const scaleOptions = [0.5, 1, 2, 3, 4]
    .map((sc) => `<button type="button" class="scale-btn ${state.currentScale === sc ? 'is-active' : ''}" data-scale="${sc}">${sc === 0.5 ? '½x' : `${sc}x`}</button>`)
    .join('');

  const visualSwitchHtml = !isFood
    ? `
      <div class="detail-visual-switch">
        <button type="button" class="${effectiveVisual === 'photo' && hasPhoto ? 'is-active' : ''}" data-dvis="photo" ${!hasPhoto ? 'title="Foto de referência indisponível para este drink"' : ''}>Foto</button>
        <button type="button" class="${effectiveVisual === 'illustration' || !hasPhoto ? 'is-active' : ''}" data-dvis="illustration">Ilustração</button>
      </div>`
    : '';

  const refTablesHtml = (recipe.referenceTables || [])
    .map((tbl) => `
      <div class="detail-section">
        <div class="detail-section-header">
          <h3>${escapeHtml(tbl.title)}</h3>
          ${tbl.subtitle ? `<span class="meta-dot">${escapeHtml(tbl.subtitle)}</span>` : ''}
        </div>
        <div class="ref-table-grid">
          ${(tbl.rows || []).map((row) => `
            <div class="ref-cell">
              <span class="ref-cell-label">${escapeHtml(row.label)}</span>
              <span class="ref-cell-value">${escapeHtml(row.value)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `)
    .join('');

  const referencesHtml = (recipe.references || []).length
    ? `
      <div class="detail-section">
        <div class="detail-section-header">
          <h3>Referências Salvas</h3>
        </div>
        <div class="ref-links-list">
          ${recipe.references.map((ref) => `
            <a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">
              ${escapeHtml(ref.label)} &nearr;
            </a>
          `).join('')}
        </div>
      </div>
    `
    : '';

  const ingredientsHeading = recipe.ingredientsHeading || 'Ingredientes';
  const stepsHeading = recipe.stepsHeading || 'Modo de Preparo';

  $('#detail-body').innerHTML = `
    <div class="detail-hero">
      ${renderMediaBlock(recipe, effectiveVisual)}
      ${visualSwitchHtml}
    </div>

    <h2 id="detail-title" class="detail-title">${escapeHtml(recipe.title)}</h2>
    <p class="detail-desc">${escapeHtml(recipe.description || '')}</p>

    <div class="detail-meta-strip">
      <div class="meta-box"><span>Preparo</span><strong>${escapeHtml(recipe.prepTime || 'Rápido')}</strong></div>
      <div class="meta-box"><span>Rendimento</span><strong>${escapeHtml(servingsScaled)} ${escapeHtml(servingLabel)}</strong></div>
      ${recipe.baseSpirit ? `<div class="meta-box"><span>Base</span><strong>${escapeHtml(recipe.baseSpirit)}</strong></div>` : ''}
      ${recipe.pitTemp ? `<div class="meta-box"><span>Temperatura do Pit</span><strong>${escapeHtml(recipe.pitTemp)}</strong></div>` : ''}
      ${recipe.difficulty ? `<div class="meta-box"><span>Nível</span><strong>${escapeHtml(recipe.difficulty)}</strong></div>` : ''}
    </div>

    ${refTablesHtml}

    <div class="detail-section">
      <div class="detail-section-header">
        <h3>${escapeHtml(ingredientsHeading)}</h3>
        <div class="scaler-bar" aria-label="Multiplicador de porções">${scaleOptions}</div>
      </div>
      <ul class="ingredient-list">${ingredientsHtml}</ul>
    </div>

    <div class="detail-section">
      <div class="detail-section-header">
        <h3>${escapeHtml(stepsHeading)}</h3>
        <span class="meta-dot">Toque no passo para concluir</span>
      </div>
      <ol class="steps-list">${stepsHtml}</ol>
    </div>

    ${recipe.tips ? `<div class="detail-tip"><strong>Dica:</strong> ${escapeHtml(recipe.tips)}</div>` : ''}

    ${referencesHtml}

    <div class="detail-footer-cta">
      <button type="button" class="btn btn-primary" id="btn-detail-find-similar">
        Pesquisar parecidas fora da minha lista
      </button>
      <button type="button" class="btn btn-outline" id="btn-detail-copy-notes">
        Copiar receita
      </button>
    </div>
  `;
}

// ============================================================================
// Discover Similar Recipes Modal (Outside User's Lists)
// ============================================================================

function updateAiConfigStatus() {
  const tag = $('#ai-status-tag');
  const clearBtn = $('#btn-clear-gemini-key');
  const input = $('#gemini-key-input');
  if (state.geminiApiKey) {
    tag.textContent = 'Gemini IA Ativada (PT-BR)';
    clearBtn.hidden = false;
    input.value = state.geminiApiKey;
  } else {
    tag.textContent = 'Modo Inteligente PT-BR + APIs';
    clearBtn.hidden = true;
    input.value = '';
  }
}

async function openDiscoverModal({ query = '', typeFilter = 'all', sourceRecipe = null } = {}) {
  state.discoverType = typeFilter;
  state.discoverSourceRecipe = sourceRecipe;

  $$('.pill-choice').forEach((p) => p.classList.toggle('is-active', p.dataset.dtype === typeFilter));
  $('#discover-query').value = query || (sourceRecipe ? `Parecido com ${sourceRecipe.title}` : '');
  updateAiConfigStatus();

  // Close recipe modal if open underneath
  closeModal('recipe-modal', false);

  const modal = $('#discover-modal');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';

  await runDiscoverySearch();
}

async function runDiscoverySearch() {
  const query = $('#discover-query').value.trim();
  const resultsEl = $('#discover-results');
  const engineBar = $('#discover-engine-bar');

  resultsEl.innerHTML = `
    <div class="discover-loading">
      <div class="spinner"></div>
      <div>Buscando receitas parecidas fora da sua lista...</div>
    </div>
  `;
  engineBar.textContent = '';

  const { engineLabel, results } = await discoverSimilarRecipes({
    query,
    typeFilter: state.discoverType,
    sourceRecipe: state.discoverSourceRecipe,
    myRecipes: state.recipes,
    geminiApiKey: state.geminiApiKey
  });

  engineBar.innerHTML = `
    <span>${escapeHtml(engineLabel)}</span>
    <span><strong>${results.length}</strong> sugestões novas</span>
  `;

  if (!results.length) {
    resultsEl.innerHTML = `
      <div class="empty-state">
        <h3>Todas as sugestões próximas já estão na sua lista!</h3>
        <p>Tente pesquisar outro ingrediente, destilado ou ative a IA Gemini (ícone de engrenagem acima) para gerar criações inéditas em português.</p>
      </div>
    `;
    return;
  }

  resultsEl.innerHTML = results
    .map((item, idx) => {
      const mediaHtml = item.image
        ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
        : item.category === 'drink'
        ? renderDrinkIllustration(item)
        : renderFoodIllustration(item);

      const ingsSummary = (item.ingredients || [])
        .map((i) => `${i.amount ? `${i.amount}${i.unit ? ' ' + i.unit : ''} ` : ''}${i.item}`)
        .join(' · ');

      const stepsMini = (item.steps || [])
        .slice(0, 3)
        .map((s) => `<li>${escapeHtml(s)}</li>`)
        .join('');

      const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(`receita ${item.title}`)}`;

      return `
        <article class="discover-card" data-disc-idx="${idx}">
          <div class="discover-card-media">${mediaHtml}</div>
          <div>
            <div class="discover-card-title-row">
              <h3>${escapeHtml(item.title)}</h3>
              <span class="cat-badge ${item.category === 'food' ? 'is-food' : ''}">${item.category === 'food' ? 'Comida' : 'Bebida'} &middot; ${escapeHtml(item.prepTime || 'Rápido')}</span>
            </div>
            <p class="discover-reason">${escapeHtml(item.whySimilar || '')}</p>
            <p class="discover-ingredients-mini"><strong>Ingredientes:</strong> ${escapeHtml(ingsSummary)}</p>
            <ol class="discover-steps-mini">${stepsMini}</ol>
            <div class="discover-card-actions">
              <button type="button" class="btn btn-sm btn-primary" data-add-disc="${idx}">+ Adicionar na minha lista</button>
              <button type="button" class="btn btn-sm btn-outline" data-copy-disc="${idx}">Copiar para Apple Notes</button>
              <a href="${googleUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">Ver na Web &nearr;</a>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  // Store last results on container for action handlers
  resultsEl._lastResults = results;
}

// ============================================================================
// Apple Notes Hub, Importer & GitHub Publisher
// ============================================================================

function syncSourceUrlUi() {
  const url = state.sourceUrl || ICLOUD_SOURCE_URL;
  const input = $('#notes-link-input');
  if (input) input.value = url;
  const modalLink = $('#btn-modal-open-icloud');
  if (modalLink) modalLink.href = url;
}

function openNotesModal(defaultTab = 'paste') {
  syncSourceUrlUi();
  const modal = $('#notes-modal');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  switchNotesTab(defaultTab);
}

async function importFromLink(rawUrl) {
  const url = (rawUrl || '').trim();
  const feedback = $('#link-import-feedback');
  if (!url) return;

  // Save as the active source URL across the app
  state.sourceUrl = url;
  syncSourceUrlUi();
  persistLocalRecipes();

  feedback.hidden = false;
  feedback.classList.remove('is-error');

  // iCloud Notes links always require Apple Account authentication & block cross-origin browser reads
  if (/icloud\.com\/notes\//i.test(url)) {
    feedback.innerHTML =
      'Link do Apple Notes salvo como fonte oficial! Como o iCloud exige login da sua Conta Apple e bloqueia leitura direta por outros sites, clique em <strong>Abrir no iCloud</strong> acima, copie suas notas e toque em <strong>Colar da Área de Transferência</strong> logo abaixo (ou use o Atalho iOS na aba ao lado).';
    showToast('Link do Apple Notes salvo! Use "Abrir no iCloud" + "Colar".');
    return;
  }

  feedback.textContent = 'Buscando receitas no link informado...';
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const parsed = parseAppleNotesText(text);
    if (!parsed.length) {
      feedback.classList.add('is-error');
      feedback.textContent = 'O link respondeu, mas não encontrei receitas em texto/JSON estruturado. Tente copiar o texto e colar abaixo.';
      return;
    }
    importNotesContent(text);
    feedback.textContent = `Importado direto do link! ${parsed.length} receita(s) carregada(s).`;
  } catch {
    feedback.classList.add('is-error');
    feedback.textContent = 'Este link bloqueia leitura direta pelo navegador (login ou CORS). Abra o link, copie o conteúdo e toque em "Colar da Área de Transferência" abaixo.';
  }
}

async function pasteFromClipboardAndImport() {
  const feedback = $('#import-feedback');
  if (!navigator.clipboard?.readText) {
    feedback.hidden = false;
    feedback.classList.add('is-error');
    feedback.textContent = 'Seu navegador bloqueou a leitura automática. Cole manualmente (Cmd+V / Ctrl+V) na caixa acima e clique em "Importar receitas agora".';
    return;
  }

  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      showToast('A área de transferência está vazia.');
      return;
    }
    $('#notes-paste-area').value = text;
    importNotesContent(text);
  } catch {
    feedback.hidden = false;
    feedback.classList.add('is-error');
    feedback.textContent = 'Permissão de leitura negada. Cole manualmente na caixa acima e clique em "Importar receitas agora".';
  }
}

function switchNotesTab(tabName) {
  $$('.sub-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.ntab === tabName));
  $$('.ntab-panel').forEach((p) => {
    p.hidden = p.id !== `ntab-${tabName}`;
  });
}

function importNotesContent(rawText) {
  const feedback = $('#import-feedback');
  const parsed = parseAppleNotesText(rawText);

  if (!parsed.length) {
    feedback.hidden = false;
    feedback.classList.add('is-error');
    feedback.textContent = 'Não consegui identificar uma receita válida. Coloque o título na primeira linha e os ingredientes/preparo abaixo.';
    return;
  }

  const mode = $('input[name="import-mode"]:checked')?.value || 'merge';
  if (mode === 'replace') {
    state.recipes = parsed;
    state.isSampleData = false;
  } else {
    // Merge deduplicating by normalized title
    const existingNames = new Set(state.recipes.map((r) => norm(r.title)));
    const newItems = parsed.filter((r) => !existingNames.has(norm(r.title)));
    state.recipes = [...newItems, ...state.recipes];
    state.isSampleData = false;
  }

  persistLocalRecipes();
  updateSyncBanner();
  renderCatalog();
  if (state.activeView === 'pantry') renderPantryView();

  feedback.hidden = false;
  feedback.classList.remove('is-error');
  feedback.textContent = `Pronto! ${parsed.length} receita(s) importada(s) do Apple Notes (${parsed.filter((r) => r.category === 'drink').length} bebida(s) e ${parsed.filter((r) => r.category === 'food').length} comida(s)).`;
  showToast(`${parsed.length} receita(s) importada(s) com sucesso!`);
}

function downloadRecipesJson() {
  const payload = persistLocalRecipes();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'recipes.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('recipes.json baixado!');
}

async function pushRecipesToGitHub() {
  const repo = $('#gh-repo-input').value.trim();
  const token = $('#gh-token-input').value.trim();
  const feedback = $('#gh-push-feedback');

  if (!repo || !repo.includes('/') || !token) {
    feedback.hidden = false;
    feedback.classList.add('is-error');
    feedback.textContent = 'Informe o repositório (ex.: usuario/minhas-receitas) e seu token do GitHub.';
    return;
  }

  localStorage.setItem(STORAGE_KEYS.GH_REPO, repo);
  feedback.hidden = false;
  feedback.classList.remove('is-error');
  feedback.textContent = 'Publicando data/recipes.json no GitHub...';

  try {
    const apiBase = `https://api.github.com/repos/${repo}/contents/data/recipes.json`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };

    // Fetch current SHA if file exists
    let sha;
    const getRes = await fetch(apiBase, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }

    const payload = persistLocalRecipes();
    const jsonStr = JSON.stringify(payload, null, 2);
    const base64Content = btoa(unescape(encodeURIComponent(jsonStr)));

    const putRes = await fetch(apiBase, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: 'Atualizar receitas sincronizadas do Apple Notes',
        content: base64Content,
        ...(sha ? { sha } : {})
      })
    });

    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `HTTP ${putRes.status}`);
    }

    feedback.textContent = 'Publicado com sucesso no GitHub! O GitHub Pages será atualizado em ~30 segundos.';
    showToast('Receitas publicadas no GitHub Pages!');
  } catch (err) {
    feedback.classList.add('is-error');
    feedback.textContent = `Erro ao publicar no GitHub: ${err.message}`;
  }
}

// ============================================================================
// Timer & Screen Wake Lock
// ============================================================================

function startTimer(seconds, label) {
  stopTimer();
  state.timer = { remaining: seconds, running: true, label, intervalId: null };
  $('#timer-label').textContent = label;
  $('#btn-timer-toggle').textContent = 'Pausar';
  $('#timer-pill').hidden = false;
  updateTimerDisplay();

  state.timer.intervalId = setInterval(() => {
    if (!state.timer.running) return;
    state.timer.remaining -= 1;
    updateTimerDisplay();
    if (state.timer.remaining <= 0) {
      stopTimer();
      showToast(`Tempo concluído: ${label}!`);
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  }, 1000);
}

function updateTimerDisplay() {
  const s = Math.max(0, state.timer.remaining);
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  $('#timer-clock').textContent = `${mins}:${secs}`;
}

function stopTimer() {
  if (state.timer.intervalId) clearInterval(state.timer.intervalId);
  state.timer = { remaining: 0, running: false, intervalId: null, label: '' };
  $('#timer-pill').hidden = true;
}

async function toggleWakeLock() {
  const btn = $('#btn-detail-wakelock');
  if (state.wakeLockSentinel) {
    await state.wakeLockSentinel.release();
    state.wakeLockSentinel = null;
    btn.classList.remove('is-active');
    showToast('Modo tela acesa desativado.');
    return;
  }

  if (!('wakeLock' in navigator)) {
    showToast('Seu navegador não suporta travamento de tela automático.');
    return;
  }

  try {
    state.wakeLockSentinel = await navigator.wakeLock.request('screen');
    btn.classList.add('is-active');
    showToast('Tela mantida ligada enquanto você prepara!');
  } catch {
    showToast('Não foi possível ativar o modo tela acesa agora.');
  }
}

// ============================================================================
// Modal Helpers & View Switching
// ============================================================================

function closeModal(id, restoreScroll = true) {
  const el = document.getElementById(id);
  if (!el || el.hidden) return;
  el.hidden = true;

  if (id === 'recipe-modal') {
    state.currentRecipeId = null;
    if (window.location.hash.startsWith('#receita=')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  if (restoreScroll && $$('.modal-backdrop:not([hidden])').length === 0) {
    document.body.style.overflow = '';
  }
}

// ============================================================================
// Dedicated American BBQ Pitmaster Section
// ============================================================================

const BBQ_TEMPERATURES = [
  { cut: 'Brisket', temp: '96 °C', group: 'bovino', groupLabel: 'Bovino', note: 'Grelha de cima · sonda entrando macia' },
  { cut: 'Costela Bovina', temp: '94 °C', group: 'bovino', groupLabel: 'Bovino', note: 'Início perto da Firebox embaixo' },
  { cut: 'Cupim (corte)', temp: '92 °C', group: 'bovino', groupLabel: 'Bovino', note: 'Ponto firme para fatiar' },
  { cut: 'Cupim (desfiar)', temp: '97 °C', group: 'bovino', groupLabel: 'Bovino', note: 'Desmanchando para puxar' },
  { cut: 'Maminha', temp: '96 °C a 98 °C', group: 'bovino', groupLabel: 'Bovino', note: 'Low & slow até ficar amanteigada' },
  { cut: 'Costela de Porco', temp: '96 °C', group: 'suino', groupLabel: 'Suíno', note: 'Grelha do meio · início perto da Firebox' },
  { cut: 'Pulled Pork', temp: '96 °C a 98 °C', group: 'suino', groupLabel: 'Suíno', note: 'Grelha do meio · ponto de desfiar' },
  { cut: 'Frango (peito)', temp: '76 °C', group: 'aves', groupLabel: 'Frango', note: 'Sempre na grelha de baixo' },
  { cut: 'Frango (coxa)', temp: '82 °C', group: 'aves', groupLabel: 'Frango', note: 'Sempre na grelha de baixo' },
  { cut: 'Hambúrguer', temp: 'máx. 70 °C', group: 'burger', groupLabel: 'Burger', note: 'Não ultrapassar para manter suculência' }
];

let bbqTempGroup = 'all';
let bbqSpritzVol = 300;

function renderBbqTemps() {
  const grid = $('#bbq-temp-grid');
  if (!grid) return;
  const list = bbqTempGroup === 'all'
    ? BBQ_TEMPERATURES
    : BBQ_TEMPERATURES.filter((t) => t.group === bbqTempGroup);

  grid.innerHTML = list
    .map((item) => `
      <div class="bbq-temp-card">
        <span class="bbq-temp-group">${escapeHtml(item.groupLabel)}</span>
        <span class="bbq-temp-cut">${escapeHtml(item.cut)}</span>
        <span class="bbq-temp-val">${escapeHtml(item.temp)}</span>
        <span class="bbq-temp-note">${escapeHtml(item.note)}</span>
      </div>
    `)
    .join('');
}

function renderBbqSpritz() {
  const container = $('#bbq-spritz-cards');
  if (!container) return;
  const vol = bbqSpritzVol;
  const vinegar = Math.round(vol / 3);
  const appleJuice = vol - vinegar;
  const half = Math.round(vol / 2);

  container.innerHTML = `
    <div class="spritz-card">
      <h4>Opção 1 — Spritz Clássico de Maçã (1/3 + 2/3)</h4>
      <div class="spritz-formula-row">
        <span>Vinagre de maçã (1/3)</span>
        <strong>${vinegar} ml</strong>
      </div>
      <div class="spritz-formula-row">
        <span>Suco de maçã (2/3)</span>
        <strong>${appleJuice} ml</strong>
      </div>
    </div>
    <div class="spritz-card">
      <h4>Opção 2 — Coca-Cola Diluída (50% + 50%)</h4>
      <div class="spritz-formula-row">
        <span>Coca-Cola</span>
        <strong>${half} ml</strong>
      </div>
      <div class="spritz-formula-row">
        <span>Água filtrada</span>
        <strong>${vol - half} ml</strong>
      </div>
    </div>
  `;
}

function renderBbqView() {
  renderBbqTemps();
  renderBbqSpritz();

  const bbqGrid = $('#bbq-recipe-grid');
  if (!bbqGrid) return;
  const bbqRecipes = state.recipes.filter((r) => {
    const blob = norm([r.title, r.subcategory, ...(r.tags || [])].join(' '));
    return blob.includes('bbq') || blob.includes('churrasco') || blob.includes('defumad') || blob.includes('pit smoker');
  });

  bbqGrid.innerHTML = bbqRecipes.map((r) => buildRecipeCardHtml(r)).join('');
}

function switchView(viewName) {
  state.activeView = viewName;
  const mainHero = $('#main-hero');
  if (mainHero) mainHero.hidden = viewName === 'bbq';

  $('#view-catalog').hidden = viewName !== 'catalog';
  $('#view-bbq').hidden = viewName !== 'bbq';
  $('#view-pantry').hidden = viewName !== 'pantry';

  $$('.desktop-nav .nav-link[data-view]').forEach((b) => b.classList.toggle('is-active', b.dataset.view === viewName));
  $$('.mobile-bottom-nav .mnav-btn[data-view]').forEach((b) => b.classList.toggle('is-active', b.dataset.view === viewName));

  if (viewName === 'pantry') renderPantryView();
  if (viewName === 'bbq') renderBbqView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function shareContent({ title, text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch { /* user cancelled or unsupported */ }
  }
  try {
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
    showToast('Copiado para a área de transferência!');
  } catch {
    showToast('Copie o link da barra do navegador para compartilhar.');
  }
}

// ============================================================================
// Event Binding
// ============================================================================

function bindEvents() {
  // Theme toggle
  $('#btn-toggle-theme').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem(STORAGE_KEYS.THEME, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
    }
  });

  // Navigation (Desktop + Mobile Bottom Nav)
  $$('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  $$('[data-action="open-discover"]').forEach((btn) => {
    btn.addEventListener('click', () => openDiscoverModal({ typeFilter: 'all' }));
  });

  $('#btn-hero-discover').addEventListener('click', () => openDiscoverModal({ typeFilter: 'all' }));
  $('#btn-empty-discover').addEventListener('click', () => openDiscoverModal({ query: state.searchQuery, typeFilter: state.activeCategory === 'drink' || state.activeCategory === 'food' ? state.activeCategory : 'all' }));
  $('#btn-reset-filters').addEventListener('click', () => {
    state.searchQuery = '';
    state.selectedTag = '';
    state.activeCategory = 'all';
    $('#search-input').value = '';
    $('#search-clear').hidden = true;
    $$('.cat-tab').forEach((t) => t.classList.toggle('is-active', t.dataset.cat === 'all'));
    renderCatalog();
  });

  // Search
  const searchInput = $('#search-input');
  const searchClear = $('#search-clear');
  searchInput.addEventListener('input', () => {
    state.searchQuery = searchInput.value;
    searchClear.hidden = !state.searchQuery;
    renderCatalog();
  });
  searchClear.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    searchClear.hidden = true;
    renderCatalog();
    searchInput.focus();
  });

  // Category Tabs
  $$('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeCategory = tab.dataset.cat;
      state.selectedTag = '';
      $$('.cat-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderCatalog();
    });
  });

  // Visual Mode Toggle (Photo vs Illustration)
  $$('.vtoggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.visualMode = btn.dataset.visual;
      localStorage.setItem(STORAGE_KEYS.VISUAL_MODE, state.visualMode);
      renderCatalog();
      if (state.activeView === 'pantry') renderPantryView();
    });
  });

  // Tag Strip Delegation
  $('#tag-strip').addEventListener('click', (e) => {
    const chip = e.target.closest('.tag-chip');
    if (!chip) return;
    const tag = chip.dataset.tag;
    state.selectedTag = state.selectedTag === tag ? '' : tag;
    renderCatalog();
  });

  // Recipe Grid & Pantry Grid Delegation
  const handleGridClick = (e) => {
    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      e.stopPropagation();
      const id = favBtn.dataset.favId;
      if (state.favorites.has(id)) state.favorites.delete(id);
      else state.favorites.add(id);
      persistFavorites();
      renderCatalog();
      if (state.activeView === 'pantry') renderPantryView();
      return;
    }

    const simBtn = e.target.closest('[data-similar-id]');
    if (simBtn) {
      e.stopPropagation();
      const recipe = state.recipes.find((r) => r.id === simBtn.dataset.similarId);
      if (recipe) {
        openDiscoverModal({
          query: `Parecido com ${recipe.title}`,
          typeFilter: recipe.category,
          sourceRecipe: recipe
        });
      }
      return;
    }

    const card = e.target.closest('.recipe-card');
    if (card) {
      openRecipeDetail(card.dataset.recipeId);
    }
  };

  $('#recipe-grid').addEventListener('click', handleGridClick);
  $('#pantry-grid').addEventListener('click', handleGridClick);
  $('#bbq-recipe-grid').addEventListener('click', handleGridClick);

  $('#brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('catalog');
  });

  // Dedicated American BBQ Controls
  $('#bbq-temp-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bbq-group]');
    if (!btn) return;
    bbqTempGroup = btn.dataset.bbqGroup;
    $$('#bbq-temp-filters .pill-choice').forEach((p) => p.classList.toggle('is-active', p === btn));
    renderBbqTemps();
  });

  $('#bbq-spritz-volumes').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-spritz-vol]');
    if (!btn) return;
    bbqSpritzVol = parseInt(btn.dataset.spritzVol, 10);
    $$('#bbq-spritz-volumes .scale-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderBbqSpritz();
  });

  $('#btn-bbq-discover').addEventListener('click', () => {
    openDiscoverModal({
      query: 'Receitas de American BBQ no pit smoker (cortes defumados, rubs, molhos e acompanhamentos)',
      typeFilter: 'food'
    });
  });

  $('#btn-bbq-wakelock').addEventListener('click', async () => {
    await toggleWakeLock();
    const btn = $('#btn-bbq-wakelock');
    btn.textContent = state.wakeLockSentinel ? 'Tela ligada no Pit ✓' : 'Manter tela ligada no Pit';
  });

  // Pantry Chips
  $('#pantry-chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.pantry-chip');
    if (!chip) return;
    const item = chip.dataset.pantryItem;
    if (state.pantrySelected.has(item)) state.pantrySelected.delete(item);
    else state.pantrySelected.add(item);
    renderPantryView();
  });

  $('#btn-clear-pantry').addEventListener('click', () => {
    state.pantrySelected.clear();
    renderPantryView();
  });

  // Recipe Detail Modal Interactions
  $('#detail-body').addEventListener('click', (e) => {
    const recipe = state.recipes.find((r) => r.id === state.currentRecipeId);
    if (!recipe) return;

    const dvis = e.target.closest('[data-dvis]');
    if (dvis) {
      state.detailVisualOverride = dvis.dataset.dvis;
      renderRecipeDetailBody(recipe);
      return;
    }

    const scaleBtn = e.target.closest('[data-scale]');
    if (scaleBtn) {
      state.currentScale = parseFloat(scaleBtn.dataset.scale);
      renderRecipeDetailBody(recipe);
      return;
    }

    const timerBtn = e.target.closest('[data-timer-sec]');
    if (timerBtn) {
      e.stopPropagation();
      startTimer(parseInt(timerBtn.dataset.timerSec, 10), timerBtn.dataset.timerLabel);
      return;
    }

    const ingItem = e.target.closest('[data-ing-idx]');
    if (ingItem) {
      const idx = parseInt(ingItem.dataset.ingIdx, 10);
      if (state.checkedIngredients.has(idx)) state.checkedIngredients.delete(idx);
      else state.checkedIngredients.add(idx);
      renderRecipeDetailBody(recipe);
      return;
    }

    const stepRow = e.target.closest('[data-step-idx]');
    if (stepRow) {
      const idx = parseInt(stepRow.dataset.stepIdx, 10);
      if (state.doneSteps.has(idx)) state.doneSteps.delete(idx);
      else state.doneSteps.add(idx);
      renderRecipeDetailBody(recipe);
      return;
    }

    if (e.target.closest('#btn-detail-find-similar')) {
      openDiscoverModal({
        query: `Parecido com ${recipe.title}`,
        typeFilter: recipe.category,
        sourceRecipe: recipe
      });
      return;
    }

    if (e.target.closest('#btn-detail-copy-notes')) {
      navigator.clipboard.writeText(formatRecipeForAppleNotes(recipe))
        .then(() => showToast('Receita copiada no formato Apple Notes!'))
        .catch(() => showToast('Não foi possível copiar automaticamente.'));
    }
  });

  $('#btn-detail-wakelock').addEventListener('click', toggleWakeLock);
  $('#btn-detail-fav').addEventListener('click', () => {
    if (!state.currentRecipeId) return;
    if (state.favorites.has(state.currentRecipeId)) state.favorites.delete(state.currentRecipeId);
    else state.favorites.add(state.currentRecipeId);
    persistFavorites();
    const recipe = state.recipes.find((r) => r.id === state.currentRecipeId);
    if (recipe) renderRecipeDetailBody(recipe);
    renderCatalog();
  });

  $('#btn-detail-share').addEventListener('click', () => {
    const recipe = state.recipes.find((r) => r.id === state.currentRecipeId);
    if (!recipe) return;
    shareContent({
      title: recipe.title,
      text: `${recipe.title}\n\n${formatRecipeForAppleNotes(recipe)}`,
      url: window.location.href
    });
  });

  // Discover Modal Controls
  $('#btn-toggle-ai-config').addEventListener('click', () => {
    const panel = $('#ai-config-panel');
    panel.hidden = !panel.hidden;
  });

  $('#btn-save-gemini-key').addEventListener('click', () => {
    const key = $('#gemini-key-input').value.trim();
    if (!key) return;
    state.geminiApiKey = key;
    localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, key);
    updateAiConfigStatus();
    showToast('Chave Gemini IA salva somente no seu navegador!');
    runDiscoverySearch();
  });

  $('#btn-clear-gemini-key').addEventListener('click', () => {
    state.geminiApiKey = '';
    localStorage.removeItem(STORAGE_KEYS.GEMINI_KEY);
    updateAiConfigStatus();
    showToast('Chave Gemini removida.');
  });

  $$('.pill-choice').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.discoverType = pill.dataset.dtype;
      $$('.pill-choice').forEach((p) => p.classList.toggle('is-active', p === pill));
      runDiscoverySearch();
    });
  });

  $('#discover-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.discoverSourceRecipe = null;
    runDiscoverySearch();
  });

  $('#discover-quick-prompts').addEventListener('click', (e) => {
    const chip = e.target.closest('.quick-chip');
    if (!chip) return;
    state.discoverSourceRecipe = null;
    $('#discover-query').value = chip.dataset.prompt;
    runDiscoverySearch();
  });

  $('#discover-results').addEventListener('click', (e) => {
    const results = $('#discover-results')._lastResults || [];
    const addBtn = e.target.closest('[data-add-disc]');
    if (addBtn) {
      const item = results[parseInt(addBtn.dataset.addDisc, 10)];
      if (!item) return;
      const newRecipe = {
        id: `${slugify(item.title)}-${Math.random().toString(36).slice(2, 5)}`,
        title: item.title,
        category: item.category === 'food' ? 'food' : 'drink',
        subcategory: item.category === 'food' ? 'Descobertas da Cozinha' : `Descobertas (${item.baseSpirit || 'Bar'})`,
        baseSpirit: item.baseSpirit || '',
        description: item.whySimilar || '',
        prepTime: item.prepTime || '5 min',
        servings: item.category === 'food' ? 2 : 1,
        servingLabel: item.category === 'food' ? 'porções' : 'dose',
        difficulty: 'Fácil',
        tags: [item.baseSpirit, 'Nova Descoberta'].filter(Boolean),
        image: item.image || '',
        cocktailDbQuery: item.cocktailDbQuery || '',
        visual: item.category === 'drink' ? (item.visual || inferDrinkVisual(item.title, item.ingredients)) : null,
        ingredients: item.ingredients || [],
        steps: item.steps || [],
        tips: item.tips || ''
      };
      state.recipes.unshift(newRecipe);
      persistLocalRecipes();
      renderCatalog();
      addBtn.textContent = 'Salva na lista ✓';
      addBtn.disabled = true;
      showToast(`"${newRecipe.title}" adicionada às suas receitas!`);
      return;
    }

    const copyBtn = e.target.closest('[data-copy-disc]');
    if (copyBtn) {
      const item = results[parseInt(copyBtn.dataset.copyDisc, 10)];
      if (!item) return;
      navigator.clipboard.writeText(formatRecipeForAppleNotes(item))
        .then(() => showToast('Copiada! Cole direto na sua pasta do Apple Notes.'))
        .catch(() => showToast('Erro ao copiar.'));
    }
  });

  // Footer Share
  $('#btn-footer-share').addEventListener('click', () => {
    shareContent({
      title: 'Caderno de Receitas — Bebidas & Comidas',
      text: 'Confira meu caderno interativo de receitas de drinks e comidas!',
      url: window.location.origin + window.location.pathname
    });
  });

  // Timer controls
  $('#btn-timer-toggle').addEventListener('click', () => {
    state.timer.running = !state.timer.running;
    $('#btn-timer-toggle').textContent = state.timer.running ? 'Pausar' : 'Retomar';
  });
  $('#btn-timer-stop').addEventListener('click', stopTimer);

  // Close Modals (buttons, backdrop click, Escape key)
  $$('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  $$('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $$('.modal-backdrop:not([hidden])').forEach((m) => closeModal(m.id));
    }
  });
}

// ============================================================================
// Bootstrap
// ============================================================================

async function hydrateDrinkReferencePhotos() {
  const missing = state.recipes.filter(
    (r) => r.category === 'drink' && !r.image && r.cocktailDbQuery
  );
  let updated = false;
  for (const recipe of missing) {
    const photo = await fetchCocktailReferencePhoto(recipe.cocktailDbQuery);
    if (photo && !recipe.image) {
      recipe.image = photo;
      updated = true;
    }
  }
  if (updated && state.visualMode === 'photo') {
    if (state.activeView === 'catalog') renderCatalog();
    else if (state.activeView === 'pantry') renderPantryView();
  }
}

async function init() {
  await loadInitialData();
  bindEvents();
  syncSourceUrlUi();
  updateSyncBanner();
  renderCatalog();
  hydrateDrinkReferencePhotos();

  // Deep-link handling (#bbq or #receita=<id>)
  if (window.location.hash === '#bbq') {
    switchView('bbq');
  } else if (window.location.hash.startsWith('#receita=')) {
    const id = decodeURIComponent(window.location.hash.replace('#receita=', ''));
    if (state.recipes.some((r) => r.id === id)) {
      openRecipeDetail(id);
    }
  }

  // Register PWA Service Worker
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
