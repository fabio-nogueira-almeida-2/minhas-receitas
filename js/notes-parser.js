/**
 * Smart Parser & Formatter for Apple Notes (Portuguese / Brazilian recipes).
 * Converts pasted notes or JSON exports from the Apple Notes "Receitas" folder
 * into structured drinks & food recipes with scalable ingredient amounts.
 */

import { inferDrinkVisual } from './illustrations.js';

const DRINK_KEYWORDS = [
  'gin', 'vodka', 'cachaça', 'cachaca', 'rum', 'whisky', 'whiskey', 'bourbon',
  'tequila', 'mezcal', 'campari', 'aperol', 'vermute', 'vermouth', 'licor',
  'tônica', 'tonica', 'coqueteleira', 'taça', 'taca', 'copo rocks', 'angostura',
  'bitters', 'negroni', 'martini', 'caipirinha', 'spritz', 'mojito', 'sour',
  'drink', 'drinque', 'coquetel', 'cocktail', 'prosecco', 'espumante', 'gelo',
  'xarope simples', 'cynar', 'fernet', 'st-germain', 'cointreau', 'triple sec',
  'suco de limão', 'highball', 'fitzgerald', 'moscow mule', 'old fashioned'
];

const SPIRITS = [
  { name: 'Gin', re: /\bgin\b/i },
  { name: 'Vodka', re: /\bvodka\b/i },
  { name: 'Cachaça', re: /\bcacha[çc]a\b/i },
  { name: 'Rum', re: /\brum\b/i },
  { name: 'Whisky', re: /\bwhisk(?:e)?y|bourbon|scotch\b/i },
  { name: 'Tequila', re: /\btequila|mezcal\b/i },
  { name: 'Aperol / Campari', re: /\baperol|campari|vermute\b/i },
  { name: 'Espumante / Vinho', re: /\bprosecco|espumante|champagne|vinho\b/i }
];

export function slugify(text) {
  return String(text || 'receita')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || `receita-${Date.now()}`;
}

export function parseIngredientLine(rawLine) {
  const cleaned = rawLine
    .trim()
    .replace(/^(?:[-•*▪︎✓□]+|\[\s?[xX]?\s?\]|\d+[.)])\s+/, '')
    .replace(/^[-•*]\s*/, '')
    .trim();
  if (!cleaned) return null;

  // Match leading fraction or decimal number, then optional unit with word boundary
  const numMatch = cleaned.match(/^(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|½|¼|¾)\s*(.+)$/);
  if (numMatch) {
    let rawNum = numMatch[1].trim();
    let amount = null;
    if (rawNum === '½') amount = 0.5;
    else if (rawNum === '¼') amount = 0.25;
    else if (rawNum === '¾') amount = 0.75;
    else if (rawNum.includes('/')) {
      const [a, b] = rawNum.split('/').map(Number);
      if (b) amount = a / b;
    } else {
      amount = parseFloat(rawNum.replace(',', '.'));
    }

    let rest = numMatch[2].trim();
    let unit = 'un';
    const unitMatch = rest.match(
      /^(ml|cl|oz|kg|l|g|dashes?|gotas?|colheres?(?:\s+de\s+(?:sopa|ch[áa]|caf[ée]))?|x[íi]caras?(?:\s+de\s+ch[áa])?|dentes?|ramos?|fatias?|rodelas?|gomos?|cubos?|pitadas?|latas?|un(?:idades?)?)\b\s*(?:de\s+)?(.+)$/i
    );
    if (unitMatch) {
      unit = unitMatch[1].trim();
      rest = unitMatch[2].trim();
    } else {
      rest = rest.replace(/^de\s+/i, '').trim();
    }

    if (rest && Number.isFinite(amount)) {
      return { amount, unit, item: rest };
    }
  }

  return { amount: null, unit: '', item: cleaned };
}

function detectCategory(title, fullText) {
  const lower = `${title} ${fullText}`.toLowerCase();
  let score = 0;
  for (const kw of DRINK_KEYWORDS) {
    if (lower.includes(kw)) score += 1;
  }
  // Food counter-signals
  const foodSignals = ['forno', 'panela', 'frigideira', 'arroz', 'macarrão', 'massa', 'carne', 'frango', 'peixe', 'farinha', 'alho', 'cebola', 'azeite', 'sal e pimenta', 'refogue', 'asse'];
  let foodScore = 0;
  for (const fw of foodSignals) {
    if (lower.includes(fw)) foodScore += 1;
  }
  return score >= 2 && score >= foodScore ? 'drink' : 'food';
}

function detectBaseSpirit(text) {
  for (const s of SPIRITS) {
    if (s.re.test(text)) return s.name;
  }
  return '';
}

function extractTags(category, baseSpirit, fullText) {
  const tags = [];
  if (baseSpirit) tags.push(baseSpirit);
  const lower = fullText.toLowerCase();
  if (category === 'drink') {
    if (/lim[ãa]o|laranja|maracuj[áa]|abacaxi|tangerina/.test(lower)) tags.push('Cítrico');
    if (/campari|amargo|cynar|fernet|angostura/.test(lower)) tags.push('Amargo');
    if (/t[ôo]nica|[áa]gua com g[áa]s|hortel[ãa]|gelo|refresc/.test(lower)) tags.push('Refrescante');
    if (/caf[ée]|espresso/.test(lower)) tags.push('Café');
    if (!baseSpirit) tags.push('Sem Álcool');
  } else {
    if (/massa|penne|espaguete|risoto|parmes[ãa]o|manjeric[ãa]o/.test(lower)) tags.push('Italiano');
    if (/peixe|camar[ãa]o|salm[ãa]o|ceviche|polvo/.test(lower)) tags.push('Frutos do Mar');
    if (/carne|fil[ée]|picanha|bacon|frango/.test(lower)) tags.push('Carnes');
    if (/cogumelo|abobrinha|berinjela|salada/.test(lower)) tags.push('Vegetariano');
  }
  tags.push('Apple Notes');
  return [...new Set(tags)].slice(0, 4);
}

export function parseSingleNoteBlock(blockText) {
  const lines = blockText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return null;

  const title = lines[0].replace(/^#+\s*/, '').replace(/^\*+|\*+$/g, '').trim();
  const bodyLines = lines.slice(1);

  let mode = 'auto';
  const rawIngredients = [];
  const rawSteps = [];
  let tips = '';

  for (const line of bodyLines) {
    if (/^(ingredientes?|insumos?)[:\s]*$/i.test(line)) {
      mode = 'ingredients';
      continue;
    }
    if (/^(modo de preparo|preparo|passo a passo|como fazer|instru[çc][õo]es?)[:\s]*$/i.test(line)) {
      mode = 'steps';
      continue;
    }
    if (/^(dica|obs|observa[çc][ãa]o|notas?)[:\s]/i.test(line)) {
      tips = line.replace(/^(dica|obs|observa[çc][ãa]o|notas?)[:\s]+/i, '').trim();
      continue;
    }

    if (mode === 'ingredients') {
      rawIngredients.push(line);
    } else if (mode === 'steps') {
      rawSteps.push(line.replace(/^\d+[.)]\s*/, ''));
    } else {
      // Auto heuristic: lines starting with bullet/number+unit are ingredients; longer sentences are steps
      if (/^[-•*]/.test(line) || /^\d+\s*(ml|g|kg|un|l|dashes|colher|x[íi]cara)/i.test(line) || line.length < 48) {
        rawIngredients.push(line);
      } else {
        rawSteps.push(line.replace(/^\d+[.)]\s*/, ''));
      }
    }
  }

  const fullText = bodyLines.join(' ');
  const category = detectCategory(title, fullText);
  const baseSpirit = category === 'drink' ? detectBaseSpirit(fullText) : '';
  const ingredients = rawIngredients.map(parseIngredientLine).filter(Boolean);
  const steps = rawSteps.length
    ? rawSteps
    : ['Misture os ingredientes conforme sua anotação original no Apple Notes e sirva.'];

  const timeMatch = fullText.match(/(\d+)\s*(min(?:utos?)?|h(?:oras?)?)/i);
  const prepTime = timeMatch ? `${timeMatch[1]} ${timeMatch[2].toLowerCase().startsWith('h') ? 'h' : 'min'}` : (category === 'drink' ? '4 min' : '25 min');

  const recipe = {
    id: `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    category,
    subcategory: category === 'drink' ? (baseSpirit ? `Drinks com ${baseSpirit}` : 'Drinks do Caderno') : 'Receitas da Cozinha',
    baseSpirit,
    flavorProfile: extractTags(category, baseSpirit, fullText).map((t) => t.toLowerCase()),
    description: tips || (ingredients.length
      ? `Preparada com ${ingredients.slice(0, 3).map((i) => i.item).join(', ')}.`
      : 'Receita importada da sua pasta no Apple Notes.'),
    prepTime,
    servings: category === 'drink' ? 1 : 2,
    servingLabel: category === 'drink' ? 'dose' : 'porções',
    difficulty: 'Fácil',
    tags: extractTags(category, baseSpirit, fullText),
    image: '',
    cocktailDbQuery: category === 'drink' ? title : '',
    visual: category === 'drink' ? inferDrinkVisual(title, ingredients) : null,
    ingredients: ingredients.length ? ingredients : [{ amount: null, unit: '', item: 'Veja os detalhes no modo de preparo' }],
    steps,
    tips
  };

  return recipe;
}

export function parseAppleNotesText(rawInput) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return [];

  // Support importing an existing recipes.json directly
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : parsed.recipes;
      if (Array.isArray(list) && list.length) {
        return list.map((r) => ({
          ...r,
          id: r.id || slugify(r.title),
          visual: r.category === 'drink' ? (r.visual || inferDrinkVisual(r.title, r.ingredients)) : r.visual
        }));
      }
    } catch {
      // Fall through to plain-text parsing
    }
  }

  // Split multiple notes by horizontal rule (---, ===) or markdown H1 (# )
  const blocks = trimmed
    .split(/\n\s*(?:---|===|\*\*\*)\s*\n|^# (?=.+)/m)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map(parseSingleNoteBlock).filter(Boolean);
}

export function formatRecipeForAppleNotes(recipe) {
  const ings = (recipe.ingredients || [])
    .map((i) => {
      if (typeof i === 'string') return `- ${i}`;
      const qty = i.amount != null ? `${i.amount}${i.unit ? ' ' + i.unit : ''} ` : '';
      return `- ${qty}${i.item}${i.note ? ` (${i.note})` : ''}`;
    })
    .join('\n');

  const steps = (recipe.steps || [])
    .map((s, idx) => `${idx + 1}. ${s}`)
    .join('\n');

  return [
    recipe.title,
    '',
    'Ingredientes:',
    ings,
    '',
    'Modo de preparo:',
    steps,
    recipe.tips ? `\nDica: ${recipe.tips}` : ''
  ].filter((line) => line !== undefined).join('\n').trim();
}
