/**
 * Similar Recipe Discovery Engine (Portuguese)
 * Finds drinks and foods similar to a chosen recipe or craving that are NOT
 * already in the user's own recipe list.
 *
 * Supports:
 * 1. Google Gemini AI in Portuguese (when optional user API key is configured)
 * 2. Built-in PT-BR semantic similarity engine (works immediately with zero setup)
 * 3. Live reference photo lookup & supplemental matches via TheCocktailDB API
 */

import { inferDrinkVisual } from './illustrations.js';

const CURATED_EXTERNAL_CATALOG = [
  {
    title: 'Boulevardier',
    category: 'drink',
    baseSpirit: 'Whisky',
    prepTime: '3 min',
    cocktailDbQuery: 'Boulevardier',
    keywords: ['negroni', 'amargo', 'campari', 'vermute', 'clássico', 'italiano', 'whisky', 'bourbon', 'encorpado', 'aperitivo', 'laranja'],
    whyTemplate: 'Irmão direto do Negroni: troca o gin por bourbon, trazendo notas amadeiradas e baunilha sobre o amargor do Campari.',
    ingredients: [
      { amount: 45, unit: 'ml', item: 'Bourbon ou Rye Whisky' },
      { amount: 30, unit: 'ml', item: 'Campari' },
      { amount: 30, unit: 'ml', item: 'Vermute tinto doce' },
      { amount: 1, unit: 'un', item: 'Casca de laranja' }
    ],
    steps: [
      'Mexa o bourbon, o Campari e o vermute tinto em um mixing glass com gelo por 20 segundos.',
      'Coe para um copo Rocks com um cubo grande de gelo.',
      'Torça a casca de laranja sobre o drink para perfumar e sirva.'
    ],
    tips: 'Excelente opção para noites mais frescas quando você quer a estrutura do Negroni com mais maciez.'
  },
  {
    title: 'Rabo de Galo Clássico',
    category: 'drink',
    baseSpirit: 'Cachaça',
    prepTime: '3 min',
    keywords: ['negroni', 'cachaça', 'brasileiro', 'vermute', 'amargo', 'cynar', 'aperitivo', 'clássico', 'caipirinha'],
    whyTemplate: 'O grande aperitivo clássico brasileiro: mistura cachaça artesanal, vermute tinto e um toque herbáceo de Cynar.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Cachaça envelhecida em amburana ou carvalho' },
      { amount: 25, unit: 'ml', item: 'Vermute tinto' },
      { amount: 10, unit: 'ml', item: 'Cynar (licor de alcachofra)' },
      { amount: 1, unit: 'un', item: 'Casca de limão tahiti' }
    ],
    steps: [
      'Misture a cachaça, o vermute e o Cynar em copo baixo com cubo de gelo grande.',
      'Mexa delicadamente por 15 segundos para integrar e gelar.',
      'Perfume com a casca de limão tahiti.'
    ],
    tips: 'Substituindo parte do vermute por Fernet ou Campari, você cria variações paulistanas incríveis.'
  },
  {
    title: 'Gin Basil Smash',
    category: 'drink',
    baseSpirit: 'Gin',
    prepTime: '4 min',
    cocktailDbQuery: 'Gin Basil Smash',
    keywords: ['gin', 'cítrico', 'refrescante', 'fitzgerald', 'tônica', 'botânico', 'manjericão', 'limão', 'herbáceo', 'verão', 'sour'],
    whyTemplate: 'Mantém a base cítrica e vibrante do Fitzgerald e do Gin Tônica, elevando o frescor com folhas de manjericão fresco maceradas.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Gin seco' },
      { amount: 25, unit: 'ml', item: 'Suco de limão siciliano' },
      { amount: 20, unit: 'ml', item: 'Xarope de açúcar simples' },
      { amount: 10, unit: 'folhas', item: 'Manjericão fresco bem verde' }
    ],
    steps: [
      'Macere levemente as folhas de manjericão no fundo da coqueteleira com o xarope.',
      'Adicione o gin, o suco de limão siciliano e bastante gelo.',
      'Bata forte por 15 segundos para extrair a cor verde vibrante e faça dupla coagem para copo Rocks com gelo.'
    ],
    tips: 'Use bastante manjericão fresco — a cor esmeralda natural deixa o visual impressionante.'
  },
  {
    title: 'Bee’s Knees',
    category: 'drink',
    baseSpirit: 'Gin',
    prepTime: '4 min',
    cocktailDbQuery: 'Bees Knees',
    keywords: ['gin', 'cítrico', 'sour', 'fitzgerald', 'mel', 'limão', 'clássico', 'coupe', 'equilibrado'],
    whyTemplate: 'Na mesma família do Fitzgerald, mas troca o xarope simples por xarope de mel, trazendo aroma floral e textura sedosa.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Gin London Dry' },
      { amount: 25, unit: 'ml', item: 'Suco de limão siciliano fresco' },
      { amount: 20, unit: 'ml', item: 'Xarope de mel (2 partes mel + 1 água morna)' },
      { amount: 1, unit: 'un', item: 'Twist de limão siciliano' }
    ],
    steps: [
      'Misture todos os ingredientes na coqueteleira com bastante gelo.',
      'Bata vigorosamente por 15 segundos até gelar completamente.',
      'Faça dupla coagem para uma taça Coupe gelada e decore com twist de limão.'
    ],
    tips: 'Diluir o mel antes em água morna evita que ele endureça ao encostar no gelo.'
  },
  {
    title: 'Macunaíma',
    category: 'drink',
    baseSpirit: 'Cachaça',
    prepTime: '4 min',
    keywords: ['cachaça', 'brasileiro', 'cítrico', 'caipirinha', 'fernet', 'sour', 'refrescante', 'limão'],
    whyTemplate: 'Clássico moderno brasileiro que une cachaça branca, limão tahiti e um toque surpreendente de Fernet-Branca.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Cachaça branca artesanal' },
      { amount: 20, unit: 'ml', item: 'Suco de limão tahiti' },
      { amount: 15, unit: 'ml', item: 'Xarope de açúcar simples' },
      { amount: 7, unit: 'ml', item: 'Fernet-Branca' }
    ],
    steps: [
      'Coloque todos os ingredientes na coqueteleira com gelo.',
      'Bata bem por 12 segundos até criar uma espuma leve na superfície.',
      'Coe para um copo americano ou copo baixo gelado (tradicionalmente sem gelo).'
    ],
    tips: 'O toque mínimo de Fernet não deixa o drink amargo — ele adiciona frescor mentolado e complexidade.'
  },
  {
    title: 'Penicillin',
    category: 'drink',
    baseSpirit: 'Whisky',
    prepTime: '5 min',
    cocktailDbQuery: 'Penicillin',
    keywords: ['gengibre', 'whisky', 'moscow mule', 'mel', 'cítrico', 'picante', 'sour', 'defumado'],
    whyTemplate: 'Se você gosta do toque picante de gengibre com limão do Moscow Mule, o Penicillin traz essa combinação em versão sofisticada com whisky e mel.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Blended Scotch Whisky' },
      { amount: 20, unit: 'ml', item: 'Suco de limão siciliano' },
      { amount: 20, unit: 'ml', item: 'Xarope de mel com gengibre' },
      { amount: 7, unit: 'ml', item: 'Whisky defumado (Islay) para flutuar no topo' }
    ],
    steps: [
      'Bata o blended whisky, o suco de limão e o xarope de mel com gengibre na coqueteleira com gelo.',
      'Coe para um copo Rocks com gelo grande.',
      'Despeje lentamente o whisky defumado sobre as costas de uma colher para formar uma camada aromática no topo.'
    ],
    tips: 'Finalize com um pedacinho de gengibre cristalizado no palito.'
  },
  {
    title: 'Carajillo 43 Batido',
    category: 'drink',
    baseSpirit: 'Licor',
    prepTime: '3 min',
    keywords: ['café', 'espresso', 'espresso martini', 'digestivo', 'doce', 'cremoso', 'aveludado'],
    whyTemplate: 'Alternativa irresistível ao Espresso Martini com apenas 2 ingredientes: café espresso quente batido com Licor 43 e muito gelo.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Licor 43 (notas de baunilha e cítricos)' },
      { amount: 45, unit: 'ml', item: 'Café espresso recém-extraído' },
      { amount: 6, unit: 'cubos', item: 'Gelo firme' }
    ],
    steps: [
      'Despeje o Licor 43 e o espresso na coqueteleira com bastante gelo.',
      'Bata com energia por 15 segundos até espumar bem.',
      'Coe para um copo baixo com gelo novo e sirva imediatamente.'
    ],
    tips: 'A espuma natural do café com o Licor 43 lembra uma sobremesa leve com notas de baunilha.'
  },
  {
    title: 'Aperol Spritz Clássico',
    category: 'drink',
    baseSpirit: 'Aperol',
    prepTime: '2 min',
    cocktailDbQuery: 'Aperol Spritz',
    keywords: ['aperitivo', 'refrescante', 'amargo', 'negroni', 'tônica', 'laranja', 'espumante', 'verão', 'leve'],
    whyTemplate: 'Mais leve e borbulhante que o Negroni, mantendo a paleta cítrica-amarga italiana na taça grande com laranja.',
    ingredients: [
      { amount: 90, unit: 'ml', item: 'Prosecco ou espumante brut bem gelado' },
      { amount: 60, unit: 'ml', item: 'Aperol' },
      { amount: 30, unit: 'ml', item: 'Água com gás' },
      { amount: 1, unit: 'rodela', item: 'Laranja Bahia' }
    ],
    steps: [
      'Encha uma taça de vinho grande com bastante gelo.',
      'Adicione primeiro o espumante, depois o Aperol e por último a água com gás.',
      'Dê apenas uma volta suave com a colher e decore com a rodela de laranja.'
    ],
    tips: 'Colocar o espumante antes do Aperol ajuda a misturar sem perder o perlage.'
  },
  {
    title: 'Paloma Refrescante',
    category: 'drink',
    baseSpirit: 'Tequila',
    prepTime: '3 min',
    cocktailDbQuery: 'Paloma',
    keywords: ['refrescante', 'cítrico', 'tônica', 'verão', 'tequila', 'toranja', 'grapefruit', 'leve', 'highball'],
    whyTemplate: 'Tão refrescante quanto um Gin Tônica, combinando tequila 100% agave, limão e notas cítricas de grapefruit.',
    ingredients: [
      { amount: 50, unit: 'ml', item: 'Tequila Blanco (100% agave)' },
      { amount: 15, unit: 'ml', item: 'Suco de limão tahiti' },
      { amount: 120, unit: 'ml', item: 'Refrigerante de grapefruit (ou suco de toranja + água com gás)' },
      { amount: 1, unit: 'pitada', item: 'Sal fino na borda do copo' }
    ],
    steps: [
      'Passe limão em metade da borda de um copo alto e encoste em sal fino.',
      'Encha o copo com gelo, adicione a tequila e o suco de limão.',
      'Complete com grapefruit e mexa suavemente.'
    ],
    tips: 'O toque de sal na borda realça o dulçor natural da toranja e corta a acidez.'
  },
  {
    title: 'French 75',
    category: 'drink',
    baseSpirit: 'Gin',
    prepTime: '4 min',
    cocktailDbQuery: 'French 75',
    keywords: ['gin', 'cítrico', 'fitzgerald', 'espumante', 'festa', 'elegante', 'limão', 'sour', 'clássico'],
    whyTemplate: 'Combina a base cítrica de gin e limão siciliano do Fitzgerald com a elegância festiva do espumante brut.',
    ingredients: [
      { amount: 30, unit: 'ml', item: 'Gin seco' },
      { amount: 15, unit: 'ml', item: 'Suco de limão siciliano' },
      { amount: 15, unit: 'ml', item: 'Xarope simples' },
      { amount: 90, unit: 'ml', item: 'Espumante brut ou Champagne gelado' }
    ],
    steps: [
      'Bata o gin, o suco de limão e o xarope na coqueteleira com gelo por 10 segundos.',
      'Coe para uma taça flute ou Coupe gelada.',
      'Complete delicadamente com o espumante e finalize com casca de limão siciliano.'
    ],
    tips: 'Ótimo drink de boas-vindas para jantares especiais.'
  },
  {
    title: 'Risoto de Limão Siciliano & Parmesão',
    category: 'food',
    prepTime: '30 min',
    keywords: ['risoto', 'italiano', 'cremoso', 'vegetariano', 'limão', 'jantar', 'parmesão', 'conforto'],
    whyTemplate: 'Usa a mesma técnica cremosa do seu Risoto de Cogumelos, mas com perfil vibrante e cítrico que harmoniza com drinks de gin.',
    ingredients: [
      { amount: 180, unit: 'g', item: 'Arroz arbóreo ou carnaroli' },
      { amount: 800, unit: 'ml', item: 'Caldo de legumes quente' },
      { amount: 1, unit: 'un', item: 'Limão siciliano (raspas e metade do suco)' },
      { amount: 60, unit: 'g', item: 'Parmesão ralado + 40 g de manteiga gelada' }
    ],
    steps: [
      'Refogue meia cebola picada no azeite, toste o arroz por 2 min e deglaceie com 80 ml de vinho branco.',
      'Cozinhe adicionando caldo quente aos poucos por cerca de 16 min até ficar al dente.',
      'Fora do fogo, incorpore a manteiga gelada, o parmesão, o suco e as raspas de limão siciliano.'
    ],
    tips: 'Fica espetacular servido com camarões grelhados ou vieiras por cima.'
  },
  {
    title: 'Pasta al Limone Cremosa',
    category: 'food',
    prepTime: '18 min',
    keywords: ['massa', 'penne', 'italiano', 'cremoso', 'rápido', 'jantar', 'limão', 'parmesão'],
    whyTemplate: 'Tão rápida e aveludada quanto o Penne alla Vodka, pronta em menos de 20 minutos usando emulsão de manteiga, limão siciliano e parmesão.',
    ingredients: [
      { amount: 220, unit: 'g', item: 'Espaguete ou fettuccine grano duro' },
      { amount: 50, unit: 'g', item: 'Manteiga sem sal' },
      { amount: 60, unit: 'g', item: 'Queijo parmesão ralado bem fino' },
      { amount: 1, unit: 'un', item: 'Limão siciliano (raspas e suco) + pimenta-do-reino moída na hora' }
    ],
    steps: [
      'Cozinhe a massa al dente reservando 1 xícara da água do cozimento.',
      'Derreta a manteiga em fogo baixo com as raspas de limão e adicione meia xícara da água da massa.',
      'Transfira a massa para a frigideira, junte o parmesão aos poucos mexendo vigorosamente e finalize com o suco de limão.'
    ],
    tips: 'Adicione folhas de manjericão ou pimenta-do-reino moída grossa no prato.'
  },
  {
    title: 'Tiradito de Salmão com Maracujá',
    category: 'food',
    prepTime: '15 min',
    keywords: ['ceviche', 'peixe', 'entrada', 'refrescante', 'cítrico', 'fresco', 'drinks', 'petisco'],
    whyTemplate: 'Prima peruana do seu Ceviche Clássico: lâminas finas de peixe com molho cítrico de limão, maracujá e toque de azeite de gergelim.',
    ingredients: [
      { amount: 300, unit: 'g', item: 'Salmão fresco (ou peixe branco) fatiado em lâminas finas' },
      { amount: 3, unit: 'colheres', item: 'Suco de limão tahiti' },
      { amount: 2, unit: 'colheres', item: 'Polpa de maracujá peneirada' },
      { amount: 1, unit: 'colher de chá', item: 'Azeite extravirgem, flor de sal, cebolinha e pimenta dedo-de-moça' }
    ],
    steps: [
      'Disponha as lâminas de peixe bem geladas em um prato raso frio.',
      'Emulsione o suco de limão, o maracujá, o azeite e a flor de sal.',
      'Regue o peixe na hora de servir e finalize com pimenta fatiada fina e cebolinha.'
    ],
    tips: 'Entrada perfeita para servir junto com um Gin Tônica ou Paloma.'
  },
  {
    title: 'Bruschetta de Burrata & Tomate Confit',
    category: 'food',
    prepTime: '20 min',
    keywords: ['entrada', 'italiano', 'drinks', 'petisco', 'tomate', 'manjericão', 'vegetariano', 'rápido'],
    whyTemplate: 'Acompanhamento de bar e bistrô que harmoniza perfeitamente com Negroni, Aperol Spritz e vinhos brancos.',
    ingredients: [
      { amount: 4, unit: 'fatias', item: 'Pão italiano de fermentação natural' },
      { amount: 1, unit: 'un', item: 'Burrata fresca cremosa' },
      { amount: 200, unit: 'g', item: 'Tomates-cereja confitados no azeite com alho' },
      { amount: 1, unit: 'punhado', item: 'Folhas de manjericão fresco, sal maldon e pimenta' }
    ],
    steps: [
      'Confitar os tomates-cereja em frigideira baixa com azeite, 1 dente de alho amassado e sal por 12 min em fogo brando.',
      'Toste as fatias de pão italiano com um fio de azeite até dourarem.',
      'Abra a burrata sobre o pão quente, cubra com os tomates confitados e finalize com manjericão.'
    ],
    tips: 'Um fio de redução de aceto balsâmico ou raspas de limão siciliano finaliza o prato com perfeição.'
  },
  {
    title: 'Gnocchi Dourado na Manteiga & Sálvia',
    category: 'food',
    prepTime: '20 min',
    keywords: ['massa', 'italiano', 'cogumelos', 'cremoso', 'jantar', 'rápido', 'vegetariano', 'conforto'],
    whyTemplate: 'Mesmo conforto aromático do Risoto de Cogumelos e do Penne alla Vodka, mas pronto em 15 minutos com casquinha dourada.',
    ingredients: [
      { amount: 400, unit: 'g', item: 'Gnocchi de batata fresco' },
      { amount: 50, unit: 'g', item: 'Manteiga sem sal' },
      { amount: 10, unit: 'folhas', item: 'Sálvia fresca' },
      { amount: 50, unit: 'g', item: 'Parmesão ralado + noz-moscada a gosto' }
    ],
    steps: [
      'Cozinhe o gnocchi em água salgada fervente até subir à superfície e escorra.',
      'Derreta a manteiga em frigideira larga até começar a ficar levemente âmbar (beurre noisette) com as folhas de sálvia.',
      'Salteie o gnocchi por 3 min até criar crostinha dourada e finalize com parmesão.'
    ],
    tips: 'Cogumelos salteados ou nozes tostadas por cima deixam o prato ainda mais especial.'
  }
];

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAlreadyInList(candidateTitle, myRecipes) {
  const normCand = normalizeText(candidateTitle);
  if (!normCand) return true;
  const candWords = normCand.split(' ').filter((w) => w.length > 2);

  return (myRecipes || []).some((r) => {
    const normOwn = normalizeText(r.title);
    if (normOwn === normCand) return true;
    if (normOwn.includes(normCand) || normCand.includes(normOwn)) return true;
    const ownWords = normOwn.split(' ').filter((w) => w.length > 2);
    if (candWords.length && ownWords.length) {
      const overlap = candWords.filter((w) => ownWords.includes(w)).length;
      if (overlap >= Math.min(candWords.length, ownWords.length) && overlap >= 2) return true;
    }
    return false;
  });
}

/**
 * Live photo lookup on TheCocktailDB for classic drinks lacking a local photo.
 */
const photoCache = new Map();
export async function fetchCocktailReferencePhoto(queryName) {
  if (!queryName) return null;
  const key = queryName.toLowerCase().trim();
  if (photoCache.has(key)) return photoCache.get(key);

  try {
    const res = await fetch(
      `https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${encodeURIComponent(queryName)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const match = data?.drinks?.[0];
    const url = match?.strDrinkThumb || null;
    photoCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

/**
 * Layer 1: Generative AI recommendations in Portuguese via Google Gemini API
 */
async function discoverWithGemini({ query, typeFilter, sourceRecipe, myRecipes, apiKey }) {
  const existingTitles = myRecipes.map((r) => r.title).join(', ');
  const typeInstruction =
    typeFilter === 'drink'
      ? 'Apenas BEBIDAS/DRINKS (category: "drink").'
      : typeFilter === 'food'
      ? 'Apenas COMIDAS/PRATOS (category: "food").'
      : 'Pode misturar bebidas e comidas conforme fizer mais sentido para o pedido.';

  const contextBlock = sourceRecipe
    ? `Receita de referência do usuário: "${sourceRecipe.title}" (${sourceRecipe.category === 'drink' ? 'Bebida' : 'Comida'}), ingredientes: ${(sourceRecipe.ingredients || []).map((i) => i.item).join(', ')}.`
    : '';

  const prompt = `Você é um sommelier, bartender e chef brasileiro.
Responda SOMENTE com JSON válido (sem markdown), seguindo exatamente este formato:
{
  "suggestions": [
    {
      "title": "Nome da receita em português",
      "category": "drink" ou "food",
      "baseSpirit": "Gin / Vodka / Cachaça / Rum / Whisky / Sem Álcool / vazio se comida",
      "prepTime": "ex: 4 min ou 25 min",
      "whySimilar": "1 frase em português explicando por que combina com o pedido",
      "cocktailDbQuery": "Nome clássico em inglês se for drink famoso (ou vazio)",
      "ingredients": [{"amount": 50, "unit": "ml", "item": "nome do ingrediente"}],
      "steps": ["Passo 1 claro em português", "Passo 2", "Passo 3"],
      "tips": "1 dica rápida de preparo"
    }
  ]
}

Pedido do usuário: "${query}"
${contextBlock}
Tipo desejado: ${typeInstruction}
REGRA OBRIGATÓRIA: NÃO sugira nenhuma receita que já esteja nesta lista do usuário: [${existingTitles}].
Retorne exatamente 4 sugestões inéditas, deliciosas e fáceis de fazer em casa, todas em português do Brasil.`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.75,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 120)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  const items = Array.isArray(parsed?.suggestions) ? parsed.suggestions : [];

  const filtered = items
    .filter((item) => item?.title && !isAlreadyInList(item.title, myRecipes))
    .slice(0, 4);

  // Enrich drinks with live CocktailDB photos where possible
  const enriched = await Promise.all(
    filtered.map(async (item) => {
      const visual = item.category === 'drink' ? inferDrinkVisual(item.title, item.ingredients) : null;
      const photo = item.category === 'drink' && item.cocktailDbQuery
        ? await fetchCocktailReferencePhoto(item.cocktailDbQuery)
        : null;
      return { ...item, visual, image: photo || '', sourceEngine: 'Gemini IA (PT-BR)' };
    })
  );

  return enriched;
}

/**
 * Layer 2 + 3: Local PT-BR Semantic Similarity Engine + Live TheCocktailDB enrichment
 */
async function discoverWithLocalAndPublicApis({ query, typeFilter, sourceRecipe, myRecipes }) {
  const searchTokens = normalizeText(
    [
      query,
      sourceRecipe?.title,
      sourceRecipe?.baseSpirit,
      ...(sourceRecipe?.tags || []),
      ...(sourceRecipe?.flavorProfile || []),
      ...(sourceRecipe?.ingredients || []).map((i) => i.item)
    ]
      .filter(Boolean)
      .join(' ')
  )
    .split(' ')
    .filter((w) => w.length > 2);

  // Filter out recipes the user already owns + filter by drink/food choice
  const candidates = CURATED_EXTERNAL_CATALOG.filter((item) => {
    if (typeFilter !== 'all' && item.category !== typeFilter) return false;
    return !isAlreadyInList(item.title, myRecipes);
  });

  const scored = candidates.map((item) => {
    const haystack = normalizeText(
      [item.title, item.baseSpirit, item.whyTemplate, ...(item.keywords || []), ...(item.ingredients || []).map((i) => i.item)].join(' ')
    );
    let score = 0;
    for (const token of searchTokens) {
      if (haystack.includes(token)) score += 3;
    }
    if (sourceRecipe && item.category === sourceRecipe.category) score += 4;
    if (sourceRecipe?.baseSpirit && item.baseSpirit && normalizeText(item.baseSpirit) === normalizeText(sourceRecipe.baseSpirit)) {
      score += 5;
    }
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topLocal = scored.slice(0, 4).map(({ item }) => ({
    ...item,
    whySimilar: item.whyTemplate,
    visual: item.category === 'drink' ? inferDrinkVisual(item.title, item.ingredients) : null,
    sourceEngine: 'Motor Inteligente PT-BR'
  }));

  // Fetch live reference photos for the drinks in parallel
  const enriched = await Promise.all(
    topLocal.map(async (item) => {
      if (item.category === 'drink' && item.cocktailDbQuery) {
        const photo = await fetchCocktailReferencePhoto(item.cocktailDbQuery);
        return { ...item, image: photo || '' };
      }
      return { ...item, image: '' };
    })
  );

  // If user is specifically looking for drinks and we got fewer than 4, try TheCocktailDB by spirit
  if ((typeFilter === 'drink' || typeFilter === 'all') && enriched.length < 4) {
    const spiritMap = { gin: 'Gin', vodka: 'Vodka', rum: 'Rum', whisky: 'Whiskey', bourbon: 'Bourbon', tequila: 'Tequila', cachaca: 'Cachaca' };
    const matchedSpirit = Object.keys(spiritMap).find((k) => searchTokens.includes(k));
    if (matchedSpirit) {
      try {
        const res = await fetch(
          `https://www.thecocktaildb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(spiritMap[matchedSpirit])}`
        );
        if (res.ok) {
          const data = await res.json();
          const apiDrinks = (data?.drinks || []).filter(
            (d) =>
              d?.strDrink &&
              !isAlreadyInList(d.strDrink, myRecipes) &&
              !enriched.some((e) => normalizeText(e.title) === normalizeText(d.strDrink))
          );
          for (const d of apiDrinks.slice(0, 4 - enriched.length)) {
            enriched.push({
              title: d.strDrink,
              category: 'drink',
              baseSpirit: spiritMap[matchedSpirit],
              prepTime: '4 min',
              whySimilar: `Drink clássico com ${spiritMap[matchedSpirit]} encontrado na base internacional TheCocktailDB (fora da sua lista).`,
              image: d.strDrinkThumb || '',
              visual: inferDrinkVisual(d.strDrink, [spiritMap[matchedSpirit]]),
              ingredients: [{ amount: 50, unit: 'ml', item: spiritMap[matchedSpirit] }],
              steps: ['Toque em "Buscar preparo completo" ou ative a IA Gemini para receita traduzida passo a passo.'],
              tips: 'Sugestão externa via TheCocktailDB.',
              sourceEngine: 'TheCocktailDB'
            });
          }
        }
      } catch {
        // Silent fallback if offline
      }
    }
  }

  return enriched;
}

export async function discoverSimilarRecipes({ query, typeFilter = 'all', sourceRecipe = null, myRecipes = [], geminiApiKey = '' }) {
  const effectiveQuery = (query || '').trim() || (sourceRecipe ? `Receitas parecidas com ${sourceRecipe.title}` : 'Sugestões especiais de bebidas e comidas');

  if (geminiApiKey && geminiApiKey.trim().length > 12) {
    try {
      const aiResults = await discoverWithGemini({
        query: effectiveQuery,
        typeFilter,
        sourceRecipe,
        myRecipes,
        apiKey: geminiApiKey.trim()
      });
      if (aiResults.length > 0) {
        return {
          engine: 'gemini',
          engineLabel: 'Sugestões inéditas geradas por IA em Português (Gemini 2.5 Flash)',
          results: aiResults
        };
      }
    } catch (err) {
      console.warn('Gemini fallback to local engine:', err);
      const fallback = await discoverWithLocalAndPublicApis({
        query: effectiveQuery,
        typeFilter,
        sourceRecipe,
        myRecipes
      });
      return {
        engine: 'local-fallback',
        engineLabel: 'Modo Inteligente PT-BR (chave Gemini indisponível ou inválida — verifique nas configurações)',
        results: fallback
      };
    }
  }

  const localResults = await discoverWithLocalAndPublicApis({
    query: effectiveQuery,
    typeFilter,
    sourceRecipe,
    myRecipes
  });

  return {
    engine: 'local',
    engineLabel: 'Motor Inteligente PT-BR + TheCocktailDB (ative a IA Gemini na engrenagem para sugestões sob medida ilimitadas)',
    results: localResults
  };
}
