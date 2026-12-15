/* ==========================================================================
   Caderno de Receitas — Modo Clássico ES5 (iPad mini 1 / iOS 9.3.5 / Safari 9)
   100% ES5 estrito: apenas var, function, XMLHttpRequest, zero ES6+ syntax
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_FAVS = 'receitas_favorites_v1';
  var STORAGE_THEME = 'receitas_theme_v1';
  var STORAGE_VISUAL = 'receitas_visual_mode_v1';

  var state = {
    recipes: [],
    favorites: {},
    section: 'drink',        // 'drink' | 'food' | 'bbq' | 'favorites' | 'discover' | 'detail'
    subview: 'list',         // 'list' | 'pantry' (submenu inside drink, food, bbq)
    foodSubcat: 'all',       // 'all' | 'Comida' | 'Entradinhas' | 'Molhos'
    bbqSubcat: 'all',        // 'all' | 'Cortes & Defumados' | 'Molhos & Rubs' | 'Acompanhamentos'
    prevSection: 'drink',
    tag: '',
    search: '',
    visualMode: 'photo',     // 'photo' | 'illustration'
    currentRecipeId: null,
    scale: 1,
    detailVisual: 'photo',
    checkedIngs: {},
    doneSteps: {},
    bbqGroup: 'all',
    spritzVol: 300,
    pantrySelected: {},
    discoverType: 'all',
    discoverQuery: '',
    discoverSource: null,
    timer: { remaining: 0, running: false, id: null, label: '' }
  };

  var CATEGORY_META = {
    drink: {
      title: 'Drinks',
      sub: 'Coquet\u00E9is cl\u00E1ssicos, aperitivos, sours e highballs.',
      placeholder: 'Buscar drinks por nome ou destilado (ex.: gin, bourbon, campari)...'
    },
    food: {
      title: 'Comidas',
      sub: 'Pratos principais, entradinhas, empanadas, p\u00E3es e molhos.',
      placeholder: 'Buscar comidas por nome ou ingrediente (ex.: empanada, pita, risoto)...'
    },
    bbq: {
      title: 'American Barbecue',
      sub: '',
      placeholder: ''
    },
    favorites: {
      title: 'Favoritas',
      sub: 'Suas receitas marcadas com cora\u00E7\u00E3o em qualquer categoria.',
      placeholder: 'Buscar nas suas favoritas...'
    }
  };

  var BBQ_TEMPERATURES = [
    { cut: 'Brisket', temp: '96 \u00B0C', group: 'bovino', groupLabel: 'Bovino', note: 'Grelha de cima \u00B7 sonda entrando macia' },
    { cut: 'Costela Bovina', temp: '94 \u00B0C', group: 'bovino', groupLabel: 'Bovino', note: 'In\u00EDcio perto da Firebox embaixo' },
    { cut: 'Cupim (corte)', temp: '92 \u00B0C', group: 'bovino', groupLabel: 'Bovino', note: 'Ponto firme para fatiar' },
    { cut: 'Cupim (desfiar)', temp: '97 \u00B0C', group: 'bovino', groupLabel: 'Bovino', note: 'Desmanchando para puxar' },
    { cut: 'Maminha', temp: '96 \u00B0C a 98 \u00B0C', group: 'bovino', groupLabel: 'Bovino', note: 'Low & slow at\u00E9 ficar amanteigada' },
    { cut: 'Costela de Porco', temp: '96 \u00B0C', group: 'suino', groupLabel: 'Su\u00EDno', note: 'Grelha do meio \u00B7 in\u00EDcio perto da Firebox' },
    { cut: 'Pulled Pork', temp: '96 \u00B0C a 98 \u00B0C', group: 'suino', groupLabel: 'Su\u00EDno', note: 'Grelha do meio \u00B7 ponto de desfiar' },
    { cut: 'Frango (peito)', temp: '76 \u00B0C', group: 'aves', groupLabel: 'Frango', note: 'Sempre na grelha de baixo' },
    { cut: 'Frango (coxa)', temp: '82 \u00B0C', group: 'aves', groupLabel: 'Frango', note: 'Sempre na grelha de baixo' },
    { cut: 'Hamb\u00FArguer', temp: 'm\u00E1x. 70 \u00B0C', group: 'burger', groupLabel: 'Burger', note: 'N\u00E3o ultrapassar para manter sucul\u00EAncia' }
  ];

  var PANTRY_ITEMS_BY_CAT = {
    drink: [
      'Gin', 'Campari', 'Vermute', 'Whisky', 'Bourbon', 'Jack Daniel\u2019s', 'Vodka', 'Cacha\u00E7a', 'Pisco', 'Ouzo',
      'T\u00F4nica', '\u00C1gua com g\u00E1s', 'Lim\u00E3o', 'Laranja', 'Maracuj\u00E1', 'Gengibre', 'Caf\u00E9', 'Angostura', 'Hortel\u00E3', '\u00C1gua de coco'
    ],
    food: [
      'Carne', 'Carne seca', 'Frango', 'Porco', 'Bacon', 'Gorgonzola', 'Parmes\u00E3o', 'Mu\u00E7arela',
      'Manjeric\u00E3o', 'Tomate', 'Piment\u00E3o', 'Abobrinha', 'Batata', 'Milho', 'Farinha', 'Azeite', 'Maionese', 'Lim\u00E3o', 'Vinho'
    ],
    bbq: [
      'Porco', 'Bacon', 'Ketchup', 'Mostarda', 'A\u00E7\u00FAcar mascavo', 'Vinagre de ma\u00E7\u00E3', 'Molho ingl\u00EAs',
      'Maionese', 'Creme de leite', 'Milho', 'Cheddar', 'Macarr\u00E3o', 'Feij\u00E3o', 'Arroz', 'Repolho', 'Pepino', 'Cebola roxa', 'Ab\u00F3bora', 'Beterraba', 'Pesto'
    ]
  };

  var EXTERNAL_CATALOG = [
    {
      title: 'Boulevardier',
      category: 'drink',
      baseSpirit: 'Whisky',
      prepTime: '3 min',
      keywords: ['negroni', 'amargo', 'campari', 'vermute', 'classico', 'whisky', 'bourbon', 'aperitivo', 'laranja'],
      why: 'Irm\u00E3o direto do Negroni: troca o gin por bourbon, trazendo notas amadeiradas sobre o amargor do Campari.',
      ingredients: ['45 ml Bourbon ou Rye Whisky', '30 ml Campari', '30 ml Vermute tinto doce', '1 casca de laranja'],
      steps: ['Mexa os ingredientes em mixing glass com gelo por 20 segundos.', 'Coe para copo baixo com cubo de gelo grande.', 'Tor\u00E7a a casca de laranja sobre o drink.']
    },
    {
      title: 'Rabo de Galo Cl\u00E1ssico',
      category: 'drink',
      baseSpirit: 'Cacha\u00E7a',
      prepTime: '3 min',
      keywords: ['negroni', 'cachaca', 'brasileiro', 'vermute', 'amargo', 'cynar', 'aperitivo', 'caipirinha'],
      why: 'Aperitivo cl\u00E1ssico brasileiro unindo cacha\u00E7a envelhecida, vermute tinto e toque herb\u00E1ceo de Cynar.',
      ingredients: ['50 ml Cacha\u00E7a envelhecida', '25 ml Vermute tinto', '10 ml Cynar', '1 casca de lim\u00E3o tahiti'],
      steps: ['Misture tudo em copo baixo com cubo de gelo grande por 15 segundos.', 'Perfume com a casca de lim\u00E3o tahiti.']
    },
    {
      title: 'Gin Basil Smash',
      category: 'drink',
      baseSpirit: 'Gin',
      prepTime: '4 min',
      keywords: ['gin', 'citrico', 'refrescante', 'fitzgerald', 'tonica', 'manjericao', 'limao', 'sour'],
      why: 'Na mesma fam\u00EDlia c\u00EDtrica do Fitzgerald e Gin T\u00F4nica, elevado com folhas frescas de manjeric\u00E3o.',
      ingredients: ['50 ml Gin seco', '25 ml Suco de lim\u00E3o siciliano', '20 ml Xarope simples', '10 folhas de manjeric\u00E3o'],
      steps: ['Macere o manjeric\u00E3o na coqueteleira com o xarope.', 'Junte gin, lim\u00E3o e gelo; bata forte por 15 segundos e fa\u00E7a dupla coagem.']
    },
    {
      title: 'Bee\u2019s Knees',
      category: 'drink',
      baseSpirit: 'Gin',
      prepTime: '4 min',
      keywords: ['gin', 'citrico', 'sour', 'fitzgerald', 'mel', 'limao', 'classico'],
      why: 'Similar ao Fitzgerald, substituindo o xarope simples por xarope de mel para notas florais e textura sedosa.',
      ingredients: ['50 ml Gin London Dry', '25 ml Suco de lim\u00E3o siciliano', '20 ml Xarope de mel (2:1)', '1 twist de lim\u00E3o'],
      steps: ['Bata tudo na coqueteleira com bastante gelo por 15 segundos.', 'Coe duplamente para ta\u00E7a gelada.']
    },
    {
      title: 'Macuna\u00EDma',
      category: 'drink',
      baseSpirit: 'Cacha\u00E7a',
      prepTime: '4 min',
      keywords: ['cachaca', 'brasileiro', 'citrico', 'caipirinha', 'fernet', 'sour', 'limao'],
      why: 'Cl\u00E1ssico moderno brasileiro com cacha\u00E7a branca, lim\u00E3o tahiti e toque sutil de Fernet-Branca.',
      ingredients: ['50 ml Cacha\u00E7a branca artesanal', '20 ml Suco de lim\u00E3o tahiti', '15 ml Xarope simples', '7 ml Fernet-Branca'],
      steps: ['Bata tudo na coqueteleira com gelo por 12 segundos.', 'Coe para copo americano gelado sem gelo.']
    },
    {
      title: 'Penicillin',
      category: 'drink',
      baseSpirit: 'Whisky',
      prepTime: '5 min',
      keywords: ['gengibre', 'whisky', 'moscow', 'mule', 'mel', 'citrico', 'picante', 'defumado', 'bbq'],
      why: 'Une gengibre e lim\u00E3o (como no Moscow Mule) com whisky escoc\u00EAs, mel e final defumado \u2014 combina demais com BBQ.',
      ingredients: ['50 ml Blended Scotch Whisky', '20 ml Lim\u00E3o siciliano', '20 ml Xarope de mel e gengibre', '7 ml Whisky defumado (Islay)'],
      steps: ['Bata o blended whisky, lim\u00E3o e xarope com gelo e coe para copo baixo com gelo grande.', 'Flutue o whisky defumado por cima.']
    },
    {
      title: 'Carajillo 43 Batido',
      category: 'drink',
      baseSpirit: 'Licor',
      prepTime: '3 min',
      keywords: ['cafe', 'espresso', 'martini', 'digestivo', 'doce', 'cremoso'],
      why: 'Alternativa pr\u00E1tica ao Espresso Martini com apenas 2 ingredientes: caf\u00E9 espresso batido com Licor 43 e gelo.',
      ingredients: ['50 ml Licor 43', '45 ml Caf\u00E9 espresso tirado na hora', 'Gelo firme'],
      steps: ['Bata o Licor 43 e o espresso com bastante gelo por 15 segundos.', 'Coe para copo baixo com gelo novo.']
    },
    {
      title: 'Aperol Spritz Cl\u00E1ssico',
      category: 'drink',
      baseSpirit: 'Aperol',
      prepTime: '2 min',
      keywords: ['aperitivo', 'refrescante', 'amargo', 'negroni', 'tonica', 'laranja', 'espumante'],
      why: 'Mais leve e borbulhante que o Negroni, mantendo o perfil c\u00EDtrico-amargo italiano na ta\u00E7a grande.',
      ingredients: ['90 ml Espumante brut/Prosecco', '60 ml Aperol', '30 ml \u00C1gua com g\u00E1s', '1 rodela de laranja'],
      steps: ['Coloque bastante gelo na ta\u00E7a, adicione espumante, Aperol e \u00E1gua com g\u00E1s.', 'Decore com laranja.']
    },
    {
      title: 'Pulled Pork no Pit Smoker',
      category: 'bbq',
      prepTime: 'Low & Slow',
      keywords: ['bbq', 'churrasco', 'pit', 'smoker', 'defumado', 'porco', 'carne', 'lanche', 'coleslaw'],
      why: 'Cl\u00E1ssico absoluto do American BBQ (grelha do meio, 96\u201398 \u00B0C internos) que combina perfeitamente com seu Coleslaw.',
      ingredients: ['2,5 kg Copa-lombo su\u00EDno (Pork Butt)', 'Dry rub com p\u00E1prica, sal, pimenta e a\u00E7\u00FAcar mascavo', 'Spritz de ma\u00E7\u00E3 (1/3 vinagre + 2/3 suco)'],
      steps: ['Defume a 110\u2013130 \u00B0C na grelha do meio borrifando Spritz apenas na carne.', 'Embale no Stall (~72 \u00B0C) e leve at\u00E9 96\u201398 \u00B0C com sonda entrando macia.', 'Descanse 30 min e desfie.']
    },
    {
      title: 'Mac and Cheese Defumado',
      category: 'bbq',
      prepTime: '40 min',
      keywords: ['bbq', 'churrasco', 'queijo', 'gorgonzola', 'cremoso', 'prato', 'acompanhamento', 'massa'],
      why: 'Acompanhamento cl\u00E1ssico de American BBQ que pode ir direto para o pit smoker nos \u00FAltimos 25 minutos para ganhar aroma de fuma\u00E7a.',
      ingredients: ['300 g Macarr\u00E3o caracolino', '300 g Mix de queijos (cheddar, mu\u00E7arela e parmes\u00E3o)', '400 ml Leite + manteiga e farinha para molho branco'],
      steps: ['Prepare o molho branco cremoso, derreta os queijos e envolva a massa al dente.', 'Leve ao forno ou ao pit smoker a 130 \u00B0C por 25 min para gratinar e defumar.']
    },
    {
      title: 'Bruschetta de Burrata & Tomate Confit',
      category: 'food',
      prepTime: '20 min',
      keywords: ['entradinha', 'torradinha', 'carpaccio', 'pao', 'italiano', 'petisco', 'tomate', 'drinks'],
      why: 'Acompanhamento na linha do Carpaccio e Torradinha, perfeito para servir junto com Negroni ou Gin T\u00F4nica.',
      ingredients: ['4 fatias de p\u00E3o italiano', '1 Burrata fresca', '200 g Tomates-cereja confitados no azeite com alho', 'Manjeric\u00E3o e flor de sal'],
      steps: ['Toste o p\u00E3o com azeite, acomode a burrata e cubra com tomates confitados mornos e manjeric\u00E3o.']
    },
    {
      title: 'Batata R\u00FAstica com Alecrim & P\u00E1prica',
      category: 'food',
      prepTime: '35 min',
      keywords: ['batata', 'entradinha', 'petisco', 'lanche', 'phillysteak', 'alecrim', 'crocante'],
      why: 'Alternativa de forno \u00E0 Batata Frita Crocante, excelente para servir ao lado do Phillysteak Gorgonzola.',
      ingredients: ['600 g Batata Asterix em gomos com casca', '3 colheres de sopa de azeite', 'Alecrim fresco, alho amassado, p\u00E1prica e sal'],
      steps: ['Misture os gomos secos com azeite e temperos.', 'Asse a 220 \u00B0C por 30 min virando na metade at\u00E9 dourar bem.']
    }
  ];

  /* ---- ES5 DOM & String Helpers ---- */

  function byId(id) {
    return document.getElementById(id);
  }

  function hasClass(el, cls) {
    if (!el) return false;
    return (' ' + el.className + ' ').indexOf(' ' + cls + ' ') !== -1;
  }

  function addClass(el, cls) {
    if (!el || hasClass(el, cls)) return;
    el.className = el.className ? (el.className + ' ' + cls) : cls;
  }

  function removeClass(el, cls) {
    if (!el || !hasClass(el, cls)) return;
    el.className = (' ' + el.className + ' ').replace(' ' + cls + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }

  function findAttr(el, attr) {
    var cur = el;
    while (cur && cur !== document) {
      if (cur.getAttribute && cur.getAttribute(attr) !== null) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function norm(str) {
    var s = String(str || '').toLowerCase();
    var map = [
      [/[\u00E1\u00E0\u00E2\u00E3\u00E4]/g, 'a'],
      [/[\u00E9\u00E8\u00EA\u00EB]/g, 'e'],
      [/[\u00ED\u00EC\u00EE\u00EF]/g, 'i'],
      [/[\u00F3\u00F2\u00F4\u00F5\u00F6]/g, 'o'],
      [/[\u00FA\u00F9\u00FB\u00FC]/g, 'u'],
      [/\u00E7/g, 'c']
    ];
    for (var i = 0; i < map.length; i++) {
      s = s.replace(map[i][0], map[i][1]);
    }
    return s;
  }

  function getCategoryLabel(cat) {
    if (cat === 'drink') return 'Drink';
    if (cat === 'bbq') return 'American BBQ';
    return 'Comida';
  }

  function getCategoryBadgeClass(cat) {
    if (cat === 'food') return 'is-food';
    if (cat === 'bbq') return 'is-bbq';
    return '';
  }

  function safeGetStorage(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSetStorage(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) { /* Private mode Safari 9 */ }
  }

  function formatScaled(amount, scale) {
    if (amount == null || isNaN(amount)) return '';
    var val = amount * scale;
    if (Math.abs(val - 0.25) < 0.02) return '\u00BC';
    if (Math.abs(val - 0.5) < 0.02) return '\u00BD';
    if (Math.abs(val - 0.75) < 0.02) return '\u00BE';
    if (Math.abs(val - 1.5) < 0.02) return '1\u00BD';
    var rounded = Math.round(val * 10) / 10;
    return (rounded % 1 === 0) ? String(rounded) : String(rounded).replace('.', ',');
  }

  /* ---- Guaranteed Editorial SVG Illustrations (Safari 9 Native Support) ---- */

  function renderIllustration(recipe) {
    var cat = recipe ? recipe.category : 'food';
    var name = norm((recipe && recipe.title) || '');

    if (cat === 'drink') {
      var v = (recipe && recipe.visual) || {};
      var glass = v.glass || 'rocks';
      var color = v.liquidColor || '#B84A27';
      var bodySvg = '';
      if (glass === 'coupe') {
        bodySvg =
          '<path d="M62 78 C62 126 88 148 120 148 C152 148 178 126 178 78 Z" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<path d="M70 92 C74 124 94 140 120 140 C146 140 166 124 170 92 Z" fill="' + color + '"/>' +
          '<line x1="120" y1="148" x2="120" y2="198" stroke="#3A312B" stroke-width="3"/>' +
          '<line x1="86" y1="198" x2="154" y2="198" stroke="#3A312B" stroke-width="3"/>';
      } else if (glass === 'martini') {
        bodySvg =
          '<polygon points="58,74 182,74 120,144" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<polygon points="74,90 166,90 120,140" fill="' + color + '"/>' +
          '<line x1="120" y1="144" x2="120" y2="198" stroke="#3A312B" stroke-width="3"/>' +
          '<line x1="86" y1="198" x2="154" y2="198" stroke="#3A312B" stroke-width="3"/>';
      } else if (glass === 'highball') {
        bodySvg =
          '<path d="M84 48 L156 48 L149 196 L91 196 Z" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<path d="M87 74 L153 74 L147 186 L93 186 Z" fill="' + color + '"/>' +
          '<rect x="98" y="92" width="22" height="22" rx="4" fill="#FFFFFF" fill-opacity="0.4"/>' +
          '<rect x="116" y="124" width="22" height="22" rx="4" fill="#FFFFFF" fill-opacity="0.35"/>';
      } else if (glass === 'goblet') {
        bodySvg =
          '<path d="M76 66 C64 106 78 148 120 148 C162 148 176 106 164 66 Z" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<path d="M76 88 C72 116 84 142 120 142 C156 142 168 116 164 88 Z" fill="' + color + '"/>' +
          '<line x1="120" y1="148" x2="120" y2="198" stroke="#3A312B" stroke-width="3"/>' +
          '<line x1="88" y1="198" x2="152" y2="198" stroke="#3A312B" stroke-width="3"/>';
      } else if (glass === 'copper-mug') {
        bodySvg =
          '<path d="M164 96 C190 96 190 156 162 156" fill="none" stroke="#B66A43" stroke-width="7"/>' +
          '<path d="M74 84 L166 84 L158 188 L82 188 Z" fill="#C8754B" stroke="#7F4124" stroke-width="3"/>' +
          '<path d="M74 84 C74 66 98 60 120 63 C142 60 166 66 166 84 Z" fill="#FBF5EC" stroke="#E4D6C4" stroke-width="2"/>';
      } else {
        bodySvg =
          '<path d="M74 86 L166 86 L158 190 L82 190 Z" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<path d="M78 110 L162 110 L156 176 L84 176 Z" fill="' + color + '"/>' +
          '<rect x="98" y="118" width="42" height="40" rx="6" fill="#FFFFFF" fill-opacity="0.35"/>';
      }
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="76" fill="' + color + '" fill-opacity="0.14"/>' +
        bodySvg + '</svg>';
    }

    if (cat === 'bbq') {
      if (name.indexOf('rub') !== -1) {
        return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
          '<circle cx="120" cy="112" r="78" fill="#B84A27" fill-opacity="0.14"/>' +
          '<rect x="86" y="76" width="68" height="104" rx="14" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<rect x="92" y="100" width="56" height="72" rx="8" fill="#B84A27"/>' +
          '<rect x="92" y="56" width="56" height="20" rx="6" fill="#3A312B"/>' +
          '<rect x="96" y="116" width="48" height="30" rx="4" fill="#FAF6F0"/>' +
          '<line x1="104" y1="127" x2="136" y2="127" stroke="#3A312B" stroke-width="2.5"/>' +
          '<line x1="108" y1="136" x2="132" y2="136" stroke="#B84A27" stroke-width="2"/>' +
          '</svg>';
      }
      if (name.indexOf('molho') !== -1 || name.indexOf('chimichurri') !== -1) {
        var sauceFill = name.indexOf('chimichurri') !== -1 ? '#3F6347' : '#7A2314';
        return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
          '<circle cx="120" cy="112" r="78" fill="' + sauceFill + '" fill-opacity="0.14"/>' +
          '<path d="M56 122 C56 164 84 180 120 180 C156 180 184 164 184 122 Z" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
          '<ellipse cx="120" cy="122" rx="64" ry="18" fill="' + sauceFill + '" stroke="#3A312B" stroke-width="3"/>' +
          '<line x1="142" y1="116" x2="178" y2="70" stroke="#3A312B" stroke-width="4"/>' +
          '</svg>';
      }
      // Pit Smoker barrel + flame
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="78" fill="#B84A27" fill-opacity="0.15"/>' +
        '<path d="M84 54 C78 44 90 36 86 28" fill="none" stroke="#887B70" stroke-width="3"/>' +
        '<path d="M98 52 C92 42 104 34 100 26" fill="none" stroke="#887B70" stroke-width="2.5"/>' +
        '<rect x="84" y="60" width="12" height="34" rx="3" fill="#3A312B"/>' +
        '<rect x="64" y="92" width="100" height="58" rx="22" fill="#2B2521" stroke="#1E1915" stroke-width="3"/>' +
        '<rect x="156" y="108" width="34" height="36" rx="10" fill="#B84A27" stroke="#1E1915" stroke-width="3"/>' +
        '<line x1="88" y1="150" x2="78" y2="188" stroke="#3A312B" stroke-width="4"/>' +
        '<line x1="144" y1="150" x2="154" y2="188" stroke="#3A312B" stroke-width="4"/>' +
        '<circle cx="114" cy="118" r="10" fill="#FAF6F0" stroke="#B84A27" stroke-width="2.5"/>' +
        '</svg>';
    }

    // Food illustrations matched by dish family
    if (name.indexOf('empanada') !== -1) {
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="76" fill="#C98A3A" fill-opacity="0.16"/>' +
        '<path d="M56 146 C62 84 178 84 184 146 Z" fill="#DDA04E" stroke="#3A312B" stroke-width="3"/>' +
        '<path d="M62 146 Q120 162 178 146" fill="none" stroke="#8C5319" stroke-width="3"/>' +
        '</svg>';
    }
    if (name.indexOf('pizza') !== -1) {
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="76" fill="#B84A27" fill-opacity="0.14"/>' +
        '<polygon points="120,48 182,168 58,168" fill="#F2C978" stroke="#3A312B" stroke-width="3"/>' +
        '<path d="M54 166 Q120 184 186 166" fill="none" stroke="#C57B3A" stroke-width="10"/>' +
        '<circle cx="116" cy="110" r="9" fill="#B84A27"/>' +
        '<circle cx="136" cy="138" r="9" fill="#B84A27"/>' +
        '<circle cx="96" cy="144" r="8" fill="#3F6347"/>' +
        '</svg>';
    }
    if (name.indexOf('pao') !== -1 || name.indexOf('pita') !== -1 || name.indexOf('torrad') !== -1 || name.indexOf('massa') !== -1) {
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="76" fill="#C98A3A" fill-opacity="0.15"/>' +
        '<ellipse cx="120" cy="126" rx="70" ry="38" fill="#E3B169" stroke="#3A312B" stroke-width="3"/>' +
        '<path d="M84 114 Q102 126 112 138" fill="none" stroke="#8C5319" stroke-width="3"/>' +
        '<path d="M114 106 Q132 120 142 136" fill="none" stroke="#8C5319" stroke-width="3"/>' +
        '</svg>';
    }
    if (name.indexOf('pesto') !== -1 || name.indexOf('molho') !== -1 || name.indexOf('maionese') !== -1) {
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="76" fill="#3F6347" fill-opacity="0.15"/>' +
        '<path d="M58 124 C58 164 86 180 120 180 C154 180 182 164 182 124 Z" fill="#FFFDF9" stroke="#3A312B" stroke-width="3"/>' +
        '<ellipse cx="120" cy="124" rx="62" ry="18" fill="#4C7A4A" stroke="#3A312B" stroke-width="3"/>' +
        '<circle cx="108" cy="122" r="5" fill="#F2E7D8"/>' +
        '<circle cx="134" cy="126" r="4" fill="#F2E7D8"/>' +
        '</svg>';
    }
    if (name.indexOf('coleslaw') !== -1 || name.indexOf('salada') !== -1 || name.indexOf('berinjela') !== -1 || name.indexOf('abobrinha') !== -1) {
      return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="120" cy="112" r="76" fill="#3F6347" fill-opacity="0.14"/>' +
        '<path d="M56 126 C56 168 86 182 120 182 C154 182 184 168 184 126 Z" fill="#FAF6F0" stroke="#3A312B" stroke-width="3"/>' +
        '<circle cx="96" cy="114" r="18" fill="#6E9A68"/>' +
        '<circle cx="122" cy="108" r="20" fill="#3F6347"/>' +
        '<circle cx="146" cy="116" r="16" fill="#C97343"/>' +
        '</svg>';
    }

    return '<svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="120" cy="112" r="76" fill="#3F6347" fill-opacity="0.12"/>' +
      '<ellipse cx="120" cy="128" rx="72" ry="40" fill="#FAF6F0" stroke="#3A312B" stroke-width="3"/>' +
      '<ellipse cx="120" cy="128" rx="52" ry="26" fill="#F2E7D8" stroke="#D5C6B2" stroke-width="2"/>' +
      '<path d="M88 128 Q114 104 146 118 Q158 130 142 140 Q116 148 92 136 Z" fill="#B84A27"/>' +
      '<circle cx="132" cy="108" r="8" fill="#3F6347"/>' +
      '</svg>';
  }

  function isIllustrationOnly(recipe, forceMode) {
    var mode = forceMode || (recipe.category === 'drink' ? state.visualMode : 'photo');
    var hasPhoto = recipe.image && recipe.image.length > 0;
    return mode === 'illustration' || !hasPhoto;
  }

  // Global Safari 9 onerror fallback so NO card or detail ever stays blank
  window.__legacyImgFallback = function (imgEl, recipeId) {
    if (!imgEl || !imgEl.parentNode) return;
    addClass(imgEl.parentNode, 'is-illustration-only');
    var recipe = findRecipeById(recipeId);
    var box = document.createElement('div');
    box.className = 'card-svg-box';
    box.innerHTML = renderIllustration(recipe || { category: 'food', title: imgEl.alt || '' });
    imgEl.parentNode.replaceChild(box, imgEl);
  };

  function renderMediaInner(recipe, forceMode) {
    if (isIllustrationOnly(recipe, forceMode)) {
      return '<div class="card-svg-box">' + renderIllustration(recipe) + '</div>';
    }
    var safeId = String(recipe.id || '').replace(/'/g, '');
    return '<img src="' + esc(recipe.image) + '" alt="' + esc(recipe.title) + '" onerror="window.__legacyImgFallback(this,\'' + safeId + '\')" />';
  }

  /* ---- Data Loading via XMLHttpRequest ---- */

  function loadData(cb) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', './data/recipes.json?v=' + (new Date().getTime()), true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          var parsed = JSON.parse(xhr.responseText);
          state.recipes = parsed.recipes || [];
          cb(null);
        } catch (err) {
          cb(err);
        }
      } else {
        cb(new Error('HTTP ' + xhr.status));
      }
    };
    xhr.send();
  }

  function restorePrefs() {
    var favRaw = safeGetStorage(STORAGE_FAVS);
    if (favRaw) {
      try {
        var arr = JSON.parse(favRaw);
        for (var i = 0; i < arr.length; i++) state.favorites[arr[i]] = true;
      } catch (e) { /* ignore */ }
    }
    if (safeGetStorage(STORAGE_THEME) === 'dark') {
      addClass(document.body, 'theme-dark');
    }
    var vm = safeGetStorage(STORAGE_VISUAL);
    if (vm === 'photo' || vm === 'illustration') state.visualMode = vm;
  }

  function saveFavs() {
    var arr = [];
    for (var k in state.favorites) {
      if (state.favorites.hasOwnProperty(k) && state.favorites[k]) arr.push(k);
    }
    safeSetStorage(STORAGE_FAVS, JSON.stringify(arr));
  }

  /* ---- Counts & Section Switching (Strict 3-Category Separation) ---- */

  function updateNavCounts() {
    var drinks = 0;
    var foods = 0;
    var bbq = 0;
    var favs = 0;
    for (var i = 0; i < state.recipes.length; i++) {
      var r = state.recipes[i];
      if (r.category === 'drink') drinks++;
      else if (r.category === 'bbq') bbq++;
      else foods++;
      if (state.favorites[r.id]) favs++;
    }
    if (byId('count-drink')) byId('count-drink').innerHTML = drinks;
    if (byId('count-food')) byId('count-food').innerHTML = foods;
    if (byId('count-bbq')) byId('count-bbq').innerHTML = bbq;
    if (byId('count-favorites')) byId('count-favorites').innerHTML = favs;
  }

  function isPrimaryCategory(name) {
    return name === 'drink' || name === 'food' || name === 'bbq';
  }

  function renderCurrentView() {
    var name = state.section;
    var isPantry = state.subview === 'pantry' && isPrimaryCategory(name);
    var isCatalog = !isPantry && (name === 'drink' || name === 'food' || name === 'favorites');
    var isBbqMain = !isPantry && name === 'bbq';

    var viewPairs = [
      ['view-catalog', isCatalog],
      ['view-detail', name === 'detail'],
      ['view-bbq', isBbqMain],
      ['view-pantry', isPantry],
      ['view-discover', name === 'discover']
    ];
    var i;
    for (i = 0; i < viewPairs.length; i++) {
      var el = byId(viewPairs[i][0]);
      if (el) {
        if (viewPairs[i][1]) removeClass(el, 'is-hidden');
        else addClass(el, 'is-hidden');
      }
    }

    // Per-category submenu bar ("Receitas" / "Tenho em Casa")
    var subBar = byId('submenu-bar');
    if (subBar) {
      if (isPrimaryCategory(name)) {
        removeClass(subBar, 'is-hidden');
        if (byId('subbtn-list')) {
          byId('subbtn-list').innerHTML = name === 'bbq' ? 'Guia &amp; Receitas' : 'Receitas';
          if (!isPantry) addClass(byId('subbtn-list'), 'is-active');
          else removeClass(byId('subbtn-list'), 'is-active');
        }
        if (byId('subbtn-pantry')) {
          if (isPantry) addClass(byId('subbtn-pantry'), 'is-active');
          else removeClass(byId('subbtn-pantry'), 'is-active');
        }
      } else {
        addClass(subBar, 'is-hidden');
      }
    }

    updateNavCounts();
    if (isPantry) renderPantry();
    else if (isCatalog) renderCatalog();
    else if (isBbqMain) renderBbq();
    else if (name === 'discover') renderDiscover();
  }

  function switchSubview(sub) {
    state.subview = (sub === 'pantry') ? 'pantry' : 'list';
    renderCurrentView();
  }

  function showSection(name) {
    if (name !== 'detail') {
      state.prevSection = (state.section === 'detail') ? state.prevSection : state.section;
      if (state.section !== name) {
        state.subview = 'list';
        state.pantrySelected = {};
        state.tag = '';
        state.search = '';
        state.foodSubcat = 'all';
        state.bbqSubcat = 'all';
        if (byId('search-input')) byId('search-input').value = '';
        if (byId('search-clear')) addClass(byId('search-clear'), 'is-hidden');
      } else if (state.subview === 'pantry') {
        state.subview = 'list';
      }
    }
    state.section = name;

    var navIds = ['drink', 'food', 'bbq', 'favorites', 'discover'];
    for (var i = 0; i < navIds.length; i++) {
      var btn = byId('nav-' + navIds[i]);
      if (btn) {
        if (navIds[i] === name) addClass(btn, 'is-active');
        else removeClass(btn, 'is-active');
      }
    }

    renderCurrentView();
    window.scrollTo(0, 0);
  }

  /* ---- Card Builder ---- */

  function buildCard(recipe, matchLabel) {
    var isFav = !!state.favorites[recipe.id];
    var badgeCls = getCategoryBadgeClass(recipe.category);
    var badgeLabel = getCategoryLabel(recipe.category);
    var illusCls = isIllustrationOnly(recipe, null) ? ' is-illustration-only' : '';
    var tagsHtml = '';
    var tags = recipe.tags || [];
    for (var i = 0; i < tags.length && i < 3; i++) {
      tagsHtml += '<span class="mini-tag">' + esc(tags[i]) + '</span>';
    }
    var desc = recipe.description || '';
    if (desc.length > 96) desc = desc.slice(0, 93) + '...';

    return (
      '<div class="card-col">' +
        '<div class="recipe-card" data-open-id="' + esc(recipe.id) + '">' +
          '<div class="card-media' + illusCls + '">' +
            renderMediaInner(recipe, null) +
            '<span class="card-badge ' + badgeCls + '">' + badgeLabel + '</span>' +
            '<button type="button" class="card-fav ' + (isFav ? 'is-fav' : '') + '" data-fav-id="' + esc(recipe.id) + '">' + (isFav ? '\u2665' : '\u2661') + '</button>' +
            (matchLabel ? '<span class="card-match">' + esc(matchLabel) + '</span>' : '') +
          '</div>' +
          '<div class="card-body">' +
            '<div class="card-meta clearfix">' +
              '<span>' + esc(recipe.subcategory || badgeLabel) + '</span>' +
              '<span class="card-meta-right">' + esc(recipe.prepTime || '') + '</span>' +
            '</div>' +
            '<h3 class="card-title">' + esc(recipe.title) + '</h3>' +
            '<p class="card-desc">' + esc(desc) + '</p>' +
            '<div class="card-foot clearfix">' +
              '<button type="button" class="card-similar-btn" data-sim-id="' + esc(recipe.id) + '">Parecidas &rarr;</button>' +
              '<div>' + tagsHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---- Isolated Category Catalog View ---- */

  function renderCatalog() {
    updateNavCounts();

    var sec = state.section;
    var meta = CATEGORY_META[sec] || CATEGORY_META.drink;
    if (byId('catalog-title')) byId('catalog-title').innerHTML = esc(meta.title);
    if (byId('catalog-sub')) byId('catalog-sub').innerHTML = esc(meta.sub);
    if (byId('search-input')) byId('search-input').placeholder = meta.placeholder;

    // Photo/Illustration switch belongs strictly to Drinks
    var visWrap = byId('visual-switch');
    if (visWrap) {
      if (sec === 'drink') removeClass(visWrap, 'is-hidden');
      else addClass(visWrap, 'is-hidden');
    }

    // Food subcategories (Todas / Comida / Entradinhas / Molhos)
    var foodSubRow = byId('food-subcat-row');
    if (foodSubRow) {
      if (sec === 'food') removeClass(foodSubRow, 'is-hidden');
      else addClass(foodSubRow, 'is-hidden');
    }
    var fMap = [
      ['fsub-all', 'all'],
      ['fsub-comida', 'Comida'],
      ['fsub-entradinhas', 'Entradinhas'],
      ['fsub-molhos', 'Molhos'],
      ['fsub-maquina', 'M\u00E1quina de P\u00E3o']
    ];
    var f;
    for (f = 0; f < fMap.length; f++) {
      var fb = byId(fMap[f][0]);
      if (fb) {
        if (state.foodSubcat === fMap[f][1]) addClass(fb, 'is-active');
        else removeClass(fb, 'is-active');
      }
    }

    if (state.visualMode === 'photo') {
      addClass(byId('vbtn-photo'), 'is-active');
      removeClass(byId('vbtn-illus'), 'is-active');
    } else {
      removeClass(byId('vbtn-photo'), 'is-active');
      addClass(byId('vbtn-illus'), 'is-active');
    }

    // Build category-specific tag strip
    var total = state.recipes.length;
    var tagCounts = {};
    var tagOrder = [];
    var i;
    for (i = 0; i < total; i++) {
      var r = state.recipes[i];
      if (sec === 'drink' && r.category !== 'drink') continue;
      if (sec === 'food') {
        if (r.category !== 'food') continue;
        if (state.foodSubcat !== 'all' && r.subcategory !== state.foodSubcat) continue;
      }
      if (sec === 'favorites' && !state.favorites[r.id]) continue;
      var rt = r.tags || [];
      for (var t = 0; t < rt.length; t++) {
        if (!tagCounts[rt[t]]) {
          tagCounts[rt[t]] = 0;
          tagOrder.push(rt[t]);
        }
        tagCounts[rt[t]]++;
      }
    }
    tagOrder.sort(function (a, b) { return tagCounts[b] - tagCounts[a]; });
    var tagHtml = '';
    for (i = 0; i < tagOrder.length && i < 12; i++) {
      var activeTag = state.tag === tagOrder[i] ? ' is-active' : '';
      tagHtml += '<button type="button" class="tag-btn' + activeTag + '" data-tag="' + esc(tagOrder[i]) + '">' + esc(tagOrder[i]) + '</button>';
    }
    byId('tag-row').innerHTML = tagHtml;

    // Filter recipes strictly inside active category
    var q = norm(state.search);
    var html = '';
    var shown = 0;

    for (i = 0; i < total; i++) {
      var item = state.recipes[i];
      if (sec === 'drink' && item.category !== 'drink') continue;
      if (sec === 'food') {
        if (item.category !== 'food') continue;
        if (state.foodSubcat !== 'all' && item.subcategory !== state.foodSubcat) continue;
      }
      if (sec === 'favorites' && !state.favorites[item.id]) continue;

      if (state.tag) {
        var hasTag = false;
        var itemTags = item.tags || [];
        for (var j = 0; j < itemTags.length; j++) {
          if (itemTags[j] === state.tag) { hasTag = true; break; }
        }
        if (!hasTag) continue;
      }

      if (q) {
        var parts = [item.title, item.subcategory, item.description, item.baseSpirit];
        var ings = item.ingredients || [];
        for (var k = 0; k < ings.length; k++) parts.push(ings[k].item || '');
        var tgs = item.tags || [];
        for (var m = 0; m < tgs.length; m++) parts.push(tgs[m]);
        if (norm(parts.join(' ')).indexOf(q) === -1) continue;
      }

      html += buildCard(item, '');
      shown++;
    }

    if (shown === 0) {
      byId('cards-grid').innerHTML =
        '<div class="section-card" style="text-align:center;">' +
          '<h3>Nenhuma receita encontrada nesta categoria</h3>' +
          '<p>Que tal pesquisar receitas parecidas fora da sua lista?</p>' +
          '<button type="button" class="btn btn-primary" id="btn-empty-sim">Buscar fora da lista</button>' +
          '<button type="button" class="btn btn-outline" id="btn-empty-reset">Limpar filtros</button>' +
        '</div>';
    } else {
      byId('cards-grid').innerHTML = html;
    }
  }

  /* ---- Recipe Detail View ---- */

  function findRecipeById(id) {
    for (var i = 0; i < state.recipes.length; i++) {
      if (state.recipes[i].id === id) return state.recipes[i];
    }
    return null;
  }

  function extractTimer(text) {
    var m = String(text || '').match(/(\d+)\s*(seg(?:undos?)?|s\b|min(?:utos?)?)/i);
    if (!m) return null;
    var val = parseInt(m[1], 10);
    if (!val || val <= 0) return null;
    var isSec = m[2].toLowerCase().charAt(0) === 's';
    return { seconds: isSec ? val : val * 60, label: val + (isSec ? ' seg' : ' min') };
  }

  function openRecipe(id) {
    var recipe = findRecipeById(id);
    if (!recipe) return;
    state.currentRecipeId = recipe.id;
    state.scale = 1;
    state.detailVisual = recipe.category === 'drink' ? state.visualMode : 'photo';
    state.checkedIngs = {};
    state.doneSteps = {};
    renderDetail();
    showSection('detail');
  }

  function renderDetail() {
    var recipe = findRecipeById(state.currentRecipeId);
    if (!recipe) return;

    var isDrink = recipe.category === 'drink';
    var isFav = !!state.favorites[recipe.id];
    var servingsScaled = recipe.servings ? formatScaled(recipe.servings, state.scale) : '1';
    var servingLabel = recipe.servingLabel || (isDrink ? 'dose' : 'por\u00E7\u00F5es');

    var visualBtns = '';
    if (isDrink) {
      visualBtns =
        '<div style="text-align:center;margin-bottom:14px;">' +
          '<button type="button" class="btn btn-sm ' + (state.detailVisual === 'photo' ? 'btn-primary' : 'btn-outline') + '" data-dvis="photo">Foto de Refer\u00EAncia</button>' +
          '<button type="button" class="btn btn-sm ' + (state.detailVisual === 'illustration' ? 'btn-primary' : 'btn-outline') + '" data-dvis="illustration">Ilustra\u00E7\u00E3o</button>' +
        '</div>';
    }

    // Reference Tables
    var refTablesHtml = '';
    var tables = recipe.referenceTables || [];
    for (var tb = 0; tb < tables.length; tb++) {
      var rows = tables[tb].rows || [];
      var rowsHtml = '';
      for (var rw = 0; rw < rows.length; rw++) {
        rowsHtml +=
          '<div class="temp-col"><div class="temp-card">' +
            '<span class="temp-cut">' + esc(rows[rw].label) + '</span>' +
            '<span class="temp-val">' + esc(rows[rw].value) + '</span>' +
          '</div></div>';
      }
      refTablesHtml +=
        '<div class="section-card">' +
          '<h3>' + esc(tables[tb].title) + '</h3>' +
          '<div class="temp-grid">' + rowsHtml + '</div>' +
        '</div>';
    }

    // Scaler buttons
    var scales = [0.5, 1, 2, 3, 4];
    var scaleHtml = '';
    for (var sc = 0; sc < scales.length; sc++) {
      var lbl = scales[sc] === 0.5 ? '\u00BDx' : (scales[sc] + 'x');
      var act = state.scale === scales[sc] ? ' is-active' : '';
      scaleHtml += '<button type="button" class="scale-btn' + act + '" data-scale="' + scales[sc] + '">' + lbl + '</button>';
    }

    // Ingredients
    var ings = recipe.ingredients || [];
    var ingsHtml = '';
    for (var i = 0; i < ings.length; i++) {
      var ing = ings[i];
      var chk = !!state.checkedIngs[i];
      var qty = ing.amount != null ? (formatScaled(ing.amount, state.scale) + (ing.unit ? ' ' + ing.unit : '')) : '';
      ingsHtml +=
        '<li class="ing-item' + (chk ? ' is-checked' : '') + '" data-ing-idx="' + i + '">' +
          '<span class="ing-box">' + (chk ? '\u2713' : '&nbsp;') + '</span>' +
          (qty ? '<span class="ing-qty">' + esc(qty) + '</span>' : '') +
          '<span>' + esc(ing.item) + '</span>' +
          (ing.note ? ' <span style="color:#887B70;">\u2014 ' + esc(ing.note) + '</span>' : '') +
        '</li>';
    }

    // Steps
    var steps = recipe.steps || [];
    var stepsHtml = '';
    for (var s = 0; s < steps.length; s++) {
      var done = !!state.doneSteps[s];
      var tInfo = extractTimer(steps[s]);
      stepsHtml +=
        '<li class="step-item' + (done ? ' is-done' : '') + '" data-step-idx="' + s + '">' +
          '<span class="step-num">' + (done ? '\u2713' : (s + 1)) + '</span>' +
          '<span>' + esc(steps[s]) + '</span>' +
          (tInfo ? '<div><button type="button" class="timer-start-btn" data-tsec="' + tInfo.seconds + '" data-tlbl="' + esc(recipe.title + ' (' + tInfo.label + ')') + '">Iniciar timer ' + esc(tInfo.label) + '</button></div>' : '') +
        '</li>';
    }

    // References (e.g. YouTube video reference for Pão de Pita, BBQ links)
    var refsHtml = '';
    var refs = recipe.references || [];
    if (refs.length) {
      var links = '';
      for (var rf = 0; rf < refs.length; rf++) {
        links += '<a class="btn btn-sm btn-outline" target="_blank" href="' + esc(refs[rf].url) + '">' + esc(refs[rf].label) + ' \u2197</a>';
      }
      refsHtml = '<div class="section-card"><h3>Refer\u00EAncias Salvas</h3><div>' + links + '</div></div>';
    }

    var detIllusCls = isIllustrationOnly(recipe, state.detailVisual) ? ' is-illustration-only' : '';

    byId('detail-container').innerHTML =
      '<div class="detail-topbar clearfix">' +
        '<button type="button" class="btn btn-outline" id="btn-back-list">&larr; Voltar</button>' +
        '<button type="button" class="btn ' + (isFav ? 'btn-primary' : 'btn-outline') + '" id="btn-det-fav">' + (isFav ? '\u2665 Favorita' : '\u2661 Favoritar') + '</button>' +
      '</div>' +
      '<div class="detail-card">' +
        '<div class="detail-media' + detIllusCls + '">' + renderMediaInner(recipe, state.detailVisual) + '</div>' +
        visualBtns +
        '<span class="mini-tag" style="margin-bottom:8px;">' + esc(getCategoryLabel(recipe.category)) + '</span>' +
        '<h2 class="detail-title">' + esc(recipe.title) + '</h2>' +
        '<p class="detail-desc">' + esc(recipe.description || '') + '</p>' +
        '<div class="meta-strip">' +
          '<div class="meta-box"><span>Preparo</span><strong>' + esc(recipe.prepTime || 'R\u00E1pido') + '</strong></div>' +
          '<div class="meta-box"><span>Rendimento</span><strong>' + esc(servingsScaled + ' ' + servingLabel) + '</strong></div>' +
          (recipe.baseSpirit ? '<div class="meta-box"><span>Base</span><strong>' + esc(recipe.baseSpirit) + '</strong></div>' : '') +
          (recipe.pitTemp ? '<div class="meta-box"><span>Pit Smoker</span><strong>' + esc(recipe.pitTemp) + '</strong></div>' : '') +
        '</div>' +
      '</div>' +
      refTablesHtml +
      '<div class="section-card">' +
        '<h3>' + esc(recipe.ingredientsHeading || 'Ingredientes') + '</h3>' +
        '<div class="scaler-row">' + scaleHtml + '</div>' +
        '<ul class="ing-list">' + ingsHtml + '</ul>' +
      '</div>' +
      '<div class="section-card">' +
        '<h3>' + esc(recipe.stepsHeading || 'Modo de Preparo') + '</h3>' +
        '<ol class="step-list">' + stepsHtml + '</ol>' +
      '</div>' +
      (recipe.tips ? '<div class="tip-box"><strong>Dica:</strong> ' + esc(recipe.tips) + '</div>' : '') +
      refsHtml +
      '<div>' +
        '<button type="button" class="btn btn-primary" id="btn-det-similar">Pesquisar parecidas fora da lista</button>' +
      '</div>';
  }

  /* ---- Dedicated American Barbecue View (Strictly category === 'bbq') ---- */

  function renderBbq() {
    updateNavCounts();

    var tempHtml = '';
    var i;
    for (i = 0; i < BBQ_TEMPERATURES.length; i++) {
      var item = BBQ_TEMPERATURES[i];
      if (state.bbqGroup !== 'all' && item.group !== state.bbqGroup) continue;
      tempHtml +=
        '<div class="temp-col"><div class="temp-card">' +
          '<span class="temp-group">' + esc(item.groupLabel) + '</span>' +
          '<span class="temp-cut">' + esc(item.cut) + '</span>' +
          '<span class="temp-val">' + esc(item.temp) + '</span>' +
          '<span class="temp-note">' + esc(item.note) + '</span>' +
        '</div></div>';
    }
    byId('bbq-temp-grid').innerHTML = tempHtml;

    var groups = ['all', 'bovino', 'suino', 'aves', 'burger'];
    for (i = 0; i < groups.length; i++) {
      var gb = byId('bbq-g-' + groups[i]);
      if (gb) {
        if (groups[i] === state.bbqGroup) addClass(gb, 'is-active');
        else removeClass(gb, 'is-active');
      }
    }

    var vol = state.spritzVol;
    var vinegar = Math.round(vol / 3);
    var appleJuice = vol - vinegar;
    var half = Math.round(vol / 2);

    byId('bbq-spritz-out').innerHTML =
      '<div class="spritz-box">' +
        '<div style="font-weight:bold;margin-bottom:6px;">Op\u00E7\u00E3o 1 \u2014 Spritz Cl\u00E1ssico de Ma\u00E7\u00E3 (1/3 + 2/3)</div>' +
        '<div class="spritz-line clearfix"><span>Vinagre de ma\u00E7\u00E3 (1/3)</span><strong>' + vinegar + ' ml</strong></div>' +
        '<div class="spritz-line clearfix"><span>Suco de ma\u00E7\u00E3 (2/3)</span><strong>' + appleJuice + ' ml</strong></div>' +
      '</div>' +
      '<div class="spritz-box">' +
        '<div style="font-weight:bold;margin-bottom:6px;">Op\u00E7\u00E3o 2 \u2014 Coca-Cola Dilu\u00EDda (50% + 50%)</div>' +
        '<div class="spritz-line clearfix"><span>Coca-Cola</span><strong>' + half + ' ml</strong></div>' +
        '<div class="spritz-line clearfix"><span>\u00C1gua filtrada</span><strong>' + (vol - half) + ' ml</strong></div>' +
      '</div>';

    var vols = [300, 600, 1000];
    for (i = 0; i < vols.length; i++) {
      var vb = byId('spritz-v-' + vols[i]);
      if (vb) {
        if (vols[i] === state.spritzVol) addClass(vb, 'is-active');
        else removeClass(vb, 'is-active');
      }
    }

    // BBQ subcategories (Todas / Cortes / Molhos & Rubs / Acompanhamentos)
    var bMap = [
      ['bsub-all', 'all'],
      ['bsub-cortes', 'Cortes & Defumados'],
      ['bsub-molhos', 'Molhos & Rubs'],
      ['bsub-acomp', 'Acompanhamentos']
    ];
    for (i = 0; i < bMap.length; i++) {
      var bb = byId(bMap[i][0]);
      if (bb) {
        if (state.bbqSubcat === bMap[i][1]) addClass(bb, 'is-active');
        else removeClass(bb, 'is-active');
      }
    }

    // Strictly show only recipes categorized as 'bbq'
    var bbqHtml = '';
    for (i = 0; i < state.recipes.length; i++) {
      var r = state.recipes[i];
      if (r.category !== 'bbq') continue;
      if (state.bbqSubcat !== 'all' && r.subcategory !== state.bbqSubcat) continue;
      bbqHtml += buildCard(r, '');
    }
    byId('bbq-cards').innerHTML = bbqHtml;
  }

  /* ---- Pantry Submenu ("Tenho em Casa") — Strictly Scoped per Category ---- */

  function renderPantry() {
    var scopeCat = isPrimaryCategory(state.section) ? state.section : 'drink';
    var scopeMeta = CATEGORY_META[scopeCat] || CATEGORY_META.drink;
    if (byId('pantry-title')) {
      byId('pantry-title').innerHTML = 'Tenho em Casa \u2014 ' + esc(scopeMeta.title);
    }

    var scopedRecipes = [];
    var i;
    for (i = 0; i < state.recipes.length; i++) {
      if (state.recipes[i].category === scopeCat) scopedRecipes.push(state.recipes[i]);
    }

    var items = PANTRY_ITEMS_BY_CAT[scopeCat] || PANTRY_ITEMS_BY_CAT.drink;
    var chipsHtml = '';
    var selectedList = [];
    for (i = 0; i < items.length; i++) {
      var p = items[i];
      var isSel = !!state.pantrySelected[p];
      if (isSel) selectedList.push(p);
      chipsHtml += '<button type="button" class="pantry-chip' + (isSel ? ' is-selected' : '') + '" data-pantry="' + esc(p) + '">' + esc(p) + '</button>';
    }
    byId('pantry-chips').innerHTML = chipsHtml;

    if (selectedList.length === 0) {
      byId('pantry-status').innerHTML = 'Toque nos ingredientes acima para filtrar suas receitas de ' + esc(scopeMeta.title) + '.';
      var initHtml = '';
      for (i = 0; i < scopedRecipes.length && i < 6; i++) initHtml += buildCard(scopedRecipes[i], '');
      byId('pantry-grid').innerHTML = initHtml;
      return;
    }

    var matches = [];
    for (i = 0; i < scopedRecipes.length; i++) {
      var r = scopedRecipes[i];
      var parts = [r.title, r.baseSpirit, r.subcategory];
      var ings = r.ingredients || [];
      for (var k = 0; k < ings.length; k++) parts.push(ings[k].item || '');
      var hay = norm(parts.join(' '));
      var hits = 0;
      for (var s = 0; s < selectedList.length; s++) {
        if (hay.indexOf(norm(selectedList[s])) !== -1) hits++;
      }
      if (hits > 0) matches.push({ recipe: r, hits: hits });
    }

    matches.sort(function (a, b) { return b.hits - a.hits; });

    if (matches.length === 0) {
      byId('pantry-status').innerHTML = 'Nenhuma receita de ' + esc(scopeMeta.title) + ' usa esses ingredientes.';
      byId('pantry-grid').innerHTML = '';
      return;
    }

    byId('pantry-status').innerHTML = matches.length + ' receita(s) de ' + esc(scopeMeta.title) + ' combinam:';
    var out = '';
    for (i = 0; i < matches.length; i++) {
      var lbl = matches[i].hits === selectedList.length ? 'Combina\u00E7\u00E3o perfeita' : (matches[i].hits + '/' + selectedList.length + ' ingredientes');
      out += buildCard(matches[i].recipe, lbl);
    }
    byId('pantry-grid').innerHTML = out;
  }

  /* ---- Discover Similar Outside User's List (100% Local ES5) ---- */

  function isInUserList(title) {
    var nc = norm(title);
    for (var i = 0; i < state.recipes.length; i++) {
      var no = norm(state.recipes[i].title);
      if (no === nc || no.indexOf(nc) !== -1 || nc.indexOf(no) !== -1) return true;
    }
    return false;
  }

  function renderDiscover() {
    byId('discover-input').value = state.discoverQuery || '';

    var types = ['all', 'drink', 'food'];
    var i;
    for (i = 0; i < types.length; i++) {
      var tb = byId('dtype-' + types[i]);
      if (tb) {
        if (types[i] === state.discoverType) addClass(tb, 'is-active');
        else removeClass(tb, 'is-active');
      }
    }

    var queryBlob = norm(
      (state.discoverQuery || '') + ' ' +
      (state.discoverSource ? (state.discoverSource.title + ' ' + (state.discoverSource.baseSpirit || '') + ' ' + (state.discoverSource.tags || []).join(' ')) : '')
    );
    var tokens = queryBlob.split(/\s+/);

    var scored = [];
    for (i = 0; i < EXTERNAL_CATALOG.length; i++) {
      var cand = EXTERNAL_CATALOG[i];
      var candGroup = cand.category === 'drink' ? 'drink' : 'food';
      if (state.discoverType !== 'all' && candGroup !== state.discoverType) continue;
      if (isInUserList(cand.title)) continue;

      var hay = norm(cand.title + ' ' + (cand.baseSpirit || '') + ' ' + cand.why + ' ' + cand.keywords.join(' ') + ' ' + cand.ingredients.join(' '));
      var score = 0;
      for (var t = 0; t < tokens.length; t++) {
        if (tokens[t].length > 2 && hay.indexOf(tokens[t]) !== -1) score += 3;
      }
      if (state.discoverSource && cand.category === state.discoverSource.category) score += 3;
      scored.push({ item: cand, score: score });
    }

    scored.sort(function (a, b) { return b.score - a.score; });

    var html = '';
    for (i = 0; i < scored.length && i < 5; i++) {
      var d = scored[i].item;
      var stepsHtml = '';
      for (var st = 0; st < d.steps.length; st++) stepsHtml += '<li>' + esc(d.steps[st]) + '</li>';
      var googleHref = 'https://www.google.com/search?q=' + encodeURIComponent('receita ' + d.title);

      html +=
        '<div class="discover-card">' +
          '<div class="clearfix" style="margin-bottom:4px;">' +
            '<strong style="font-family:Georgia,serif;font-size:19px;">' + esc(d.title) + '</strong> ' +
            '<span class="mini-tag" style="float:right;">' + esc(getCategoryLabel(d.category)) + ' \u00B7 ' + esc(d.prepTime) + '</span>' +
          '</div>' +
          '<p class="discover-why">' + esc(d.why) + '</p>' +
          '<p style="font-size:14px;margin:0 0 8px 0;"><strong>Ingredientes:</strong> ' + esc(d.ingredients.join(' \u00B7 ')) + '</p>' +
          '<ol style="margin:0 0 12px 0;padding-left:20px;font-size:14px;">' + stepsHtml + '</ol>' +
          '<div>' +
            '<button type="button" class="btn btn-sm btn-primary" data-add-ext="' + esc(d.title) + '">+ Adicionar na lista</button>' +
            '<a class="btn btn-sm btn-outline" target="_blank" href="' + googleHref + '">Pesquisar na Web \u2197</a>' +
          '</div>' +
        '</div>';
    }

    byId('discover-list').innerHTML = html || '<div class="section-card">Todas as sugest\u00F5es j\u00E1 est\u00E3o na sua lista!</div>';
  }

  function addExternalToRecipes(title) {
    for (var i = 0; i < EXTERNAL_CATALOG.length; i++) {
      var d = EXTERNAL_CATALOG[i];
      if (d.title === title) {
        var ings = [];
        for (var k = 0; k < d.ingredients.length; k++) {
          ings.push({ amount: null, unit: '', item: d.ingredients[k] });
        }
        state.recipes.unshift({
          id: 'ext-' + (new Date().getTime()),
          title: d.title,
          category: d.category,
          subcategory: d.category === 'bbq' ? 'American Barbecue' : (d.category === 'food' ? 'Descobertas' : ('Descobertas (' + (d.baseSpirit || 'Bar') + ')')),
          baseSpirit: d.baseSpirit || '',
          description: d.why,
          prepTime: d.prepTime,
          servings: d.category === 'drink' ? 1 : 2,
          servingLabel: d.category === 'drink' ? 'dose' : 'por\u00E7\u00F5es',
          tags: [d.baseSpirit || 'Nova Descoberta'],
          image: '',
          ingredients: ings,
          steps: d.steps,
          tips: ''
        });
        updateNavCounts();
        renderDiscover();
        return;
      }
    }
  }

  /* ---- Built-in Timer ---- */

  function pad2(n) { return n < 10 ? ('0' + n) : String(n); }

  function updateTimerUi() {
    var s = state.timer.remaining > 0 ? state.timer.remaining : 0;
    byId('timer-clock').innerHTML = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }

  function stopTimer() {
    if (state.timer.id) clearInterval(state.timer.id);
    state.timer = { remaining: 0, running: false, id: null, label: '' };
    addClass(byId('timer-bar'), 'is-hidden');
  }

  function startTimer(seconds, label) {
    stopTimer();
    state.timer.remaining = seconds;
    state.timer.running = true;
    state.timer.label = label;
    byId('timer-lbl').innerHTML = esc(label);
    byId('btn-timer-pause').innerHTML = 'Pausar';
    removeClass(byId('timer-bar'), 'is-hidden');
    updateTimerUi();

    state.timer.id = setInterval(function () {
      if (!state.timer.running) return;
      state.timer.remaining--;
      updateTimerUi();
      if (state.timer.remaining <= 0) {
        stopTimer();
        window.alert('Tempo conclu\u00EDdo: ' + label);
      }
    }, 1000);
  }

  /* ---- Global Event Delegation (Clean & Fast on Apple A5) ---- */

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var target = e.target || e.srcElement;
      var el;

      if (findAttr(target, 'data-fav-id')) {
        el = findAttr(target, 'data-fav-id');
        e.stopPropagation();
        var fid = el.getAttribute('data-fav-id');
        state.favorites[fid] = !state.favorites[fid];
        saveFavs();
        updateNavCounts();
        if (state.section === 'drink' || state.section === 'food' || state.section === 'favorites') renderCatalog();
        else if (state.section === 'bbq') renderBbq();
        else if (state.section === 'pantry') renderPantry();
        return;
      }

      if (findAttr(target, 'data-sim-id')) {
        el = findAttr(target, 'data-sim-id');
        e.stopPropagation();
        var src = findRecipeById(el.getAttribute('data-sim-id'));
        state.discoverSource = src;
        state.discoverType = src ? (src.category === 'drink' ? 'drink' : 'food') : 'all';
        state.discoverQuery = src ? ('Parecido com ' + src.title) : '';
        showSection('discover');
        return;
      }

      if (findAttr(target, 'data-open-id')) {
        el = findAttr(target, 'data-open-id');
        openRecipe(el.getAttribute('data-open-id'));
        return;
      }

      if (findAttr(target, 'data-tag')) {
        el = findAttr(target, 'data-tag');
        var tg = el.getAttribute('data-tag');
        state.tag = (state.tag === tg) ? '' : tg;
        renderCatalog();
        return;
      }

      if (findAttr(target, 'data-dvis')) {
        state.detailVisual = findAttr(target, 'data-dvis').getAttribute('data-dvis');
        renderDetail();
        return;
      }

      if (findAttr(target, 'data-scale')) {
        state.scale = parseFloat(findAttr(target, 'data-scale').getAttribute('data-scale'));
        renderDetail();
        return;
      }

      if (findAttr(target, 'data-tsec')) {
        el = findAttr(target, 'data-tsec');
        e.stopPropagation();
        startTimer(parseInt(el.getAttribute('data-tsec'), 10), el.getAttribute('data-tlbl'));
        return;
      }

      if (findAttr(target, 'data-ing-idx')) {
        var idx = findAttr(target, 'data-ing-idx').getAttribute('data-ing-idx');
        state.checkedIngs[idx] = !state.checkedIngs[idx];
        renderDetail();
        return;
      }

      if (findAttr(target, 'data-step-idx')) {
        var sidx = findAttr(target, 'data-step-idx').getAttribute('data-step-idx');
        state.doneSteps[sidx] = !state.doneSteps[sidx];
        renderDetail();
        return;
      }

      if (findAttr(target, 'data-pantry')) {
        var pitem = findAttr(target, 'data-pantry').getAttribute('data-pantry');
        state.pantrySelected[pitem] = !state.pantrySelected[pitem];
        renderPantry();
        return;
      }

      if (findAttr(target, 'data-add-ext')) {
        addExternalToRecipes(findAttr(target, 'data-add-ext').getAttribute('data-add-ext'));
        return;
      }

      if (target.id === 'btn-back-list') { showSection(state.prevSection || 'drink'); return; }
      if (target.id === 'btn-det-fav') {
        state.favorites[state.currentRecipeId] = !state.favorites[state.currentRecipeId];
        saveFavs();
        updateNavCounts();
        renderDetail();
        return;
      }
      if (target.id === 'btn-det-similar') {
        var cur = findRecipeById(state.currentRecipeId);
        state.discoverSource = cur;
        state.discoverType = cur ? (cur.category === 'drink' ? 'drink' : 'food') : 'all';
        state.discoverQuery = cur ? ('Parecido com ' + cur.title) : '';
        showSection('discover');
        return;
      }
      if (target.id === 'btn-empty-sim') {
        state.discoverSource = null;
        state.discoverType = state.section === 'drink' ? 'drink' : (state.section === 'food' ? 'food' : 'all');
        state.discoverQuery = state.search;
        showSection('discover');
        return;
      }
      if (target.id === 'btn-empty-reset') {
        state.search = '';
        state.tag = '';
        byId('search-input').value = '';
        addClass(byId('search-clear'), 'is-hidden');
        renderCatalog();
      }
    });

    // Top Nav (3 Strict Categories + Utilities)
    byId('nav-drink').onclick = function () { showSection('drink'); };
    byId('nav-food').onclick = function () { showSection('food'); };
    byId('nav-bbq').onclick = function () { showSection('bbq'); };
    byId('nav-favorites').onclick = function () { showSection('favorites'); };
    byId('nav-discover').onclick = function () {
      state.discoverSource = null;
      state.discoverType = state.section === 'drink' ? 'drink' : (state.section === 'food' || state.section === 'bbq' ? 'food' : 'all');
      showSection('discover');
    };
    byId('brand-home').onclick = function (e) { e.preventDefault(); showSection('drink'); };

    // Per-Category Submenu ("Receitas" / "Tenho em Casa")
    byId('subbtn-list').onclick = function () { switchSubview('list'); };
    byId('subbtn-pantry').onclick = function () { switchSubview('pantry'); };

    // Food Subcategories
    var foodSubs = [
      ['fsub-all', 'all'],
      ['fsub-comida', 'Comida'],
      ['fsub-entradinhas', 'Entradinhas'],
      ['fsub-molhos', 'Molhos'],
      ['fsub-maquina', 'M\u00E1quina de P\u00E3o']
    ];
    var fs;
    for (fs = 0; fs < foodSubs.length; fs++) {
      (function (pair) {
        if (byId(pair[0])) {
          byId(pair[0]).onclick = function () {
            state.foodSubcat = pair[1];
            state.tag = '';
            renderCatalog();
          };
        }
      })(foodSubs[fs]);
    }

    // BBQ Subcategories
    var bbqSubs = [
      ['bsub-all', 'all'],
      ['bsub-cortes', 'Cortes & Defumados'],
      ['bsub-molhos', 'Molhos & Rubs'],
      ['bsub-acomp', 'Acompanhamentos']
    ];
    var bs;
    for (bs = 0; bs < bbqSubs.length; bs++) {
      (function (pair) {
        if (byId(pair[0])) {
          byId(pair[0]).onclick = function () {
            state.bbqSubcat = pair[1];
            renderBbq();
          };
        }
      })(bbqSubs[bs]);
    }

    byId('btn-bbq-discover').onclick = function () {
      state.discoverSource = null;
      state.discoverType = 'food';
      state.discoverQuery = 'American BBQ pit smoker defumado';
      showSection('discover');
    };

    // Theme toggle
    byId('btn-theme').onclick = function () {
      if (hasClass(document.body, 'theme-dark')) {
        removeClass(document.body, 'theme-dark');
        safeSetStorage(STORAGE_THEME, 'light');
      } else {
        addClass(document.body, 'theme-dark');
        safeSetStorage(STORAGE_THEME, 'dark');
      }
    };

    // Search
    var sInput = byId('search-input');
    var sClear = byId('search-clear');
    sInput.oninput = function () {
      state.search = sInput.value;
      if (state.search) removeClass(sClear, 'is-hidden');
      else addClass(sClear, 'is-hidden');
      renderCatalog();
    };
    sClear.onclick = function () {
      state.search = '';
      sInput.value = '';
      addClass(sClear, 'is-hidden');
      renderCatalog();
    };

    // Visual mode switch (Drinks)
    byId('vbtn-photo').onclick = function () {
      state.visualMode = 'photo';
      safeSetStorage(STORAGE_VISUAL, 'photo');
      renderCatalog();
    };
    byId('vbtn-illus').onclick = function () {
      state.visualMode = 'illustration';
      safeSetStorage(STORAGE_VISUAL, 'illustration');
      renderCatalog();
    };

    // BBQ Protein filters
    var groups = ['all', 'bovino', 'suino', 'aves', 'burger'];
    var i;
    for (i = 0; i < groups.length; i++) {
      (function (g) {
        byId('bbq-g-' + g).onclick = function () {
          state.bbqGroup = g;
          renderBbq();
        };
      })(groups[i]);
    }

    // BBQ Spritz volumes
    var vols = [300, 600, 1000];
    for (i = 0; i < vols.length; i++) {
      (function (v) {
        byId('spritz-v-' + v).onclick = function () {
          state.spritzVol = v;
          renderBbq();
        };
      })(vols[i]);
    }

    // Pantry clear
    byId('btn-pantry-clear').onclick = function () {
      state.pantrySelected = {};
      renderPantry();
    };

    // Discover controls
    byId('discover-form').onsubmit = function (e) {
      e.preventDefault();
      state.discoverSource = null;
      state.discoverQuery = byId('discover-input').value;
      renderDiscover();
    };
    var dtypes = ['all', 'drink', 'food'];
    for (i = 0; i < dtypes.length; i++) {
      (function (dt) {
        byId('dtype-' + dt).onclick = function () {
          state.discoverType = dt;
          renderDiscover();
        };
      })(dtypes[i]);
    }

    // Timer controls
    byId('btn-timer-pause').onclick = function () {
      state.timer.running = !state.timer.running;
      byId('btn-timer-pause').innerHTML = state.timer.running ? 'Pausar' : 'Retomar';
    };
    byId('btn-timer-stop').onclick = stopTimer;
  }

  /* ---- Bootstrap ---- */

  restorePrefs();
  bindEvents();

  loadData(function (err) {
    if (err) {
      byId('cards-grid').innerHTML =
        '<div class="section-card">N\u00E3o foi poss\u00EDvel carregar <code>data/recipes.json</code>. Recarregue a p\u00E1gina.</div>';
      return;
    }

    var hash = window.location.hash || '';
    if (hash === '#bbq') {
      showSection('bbq');
    } else if (hash === '#comidas') {
      showSection('food');
    } else {
      showSection('drink');
    }

    if (hash.indexOf('#receita=') === 0) {
      var rid = decodeURIComponent(hash.replace('#receita=', ''));
      var rec = findRecipeById(rid);
      if (rec) {
        if (rec.category === 'bbq' || rec.category === 'food' || rec.category === 'drink') {
          state.prevSection = rec.category;
        }
        openRecipe(rid);
      }
    }
  });
})();
