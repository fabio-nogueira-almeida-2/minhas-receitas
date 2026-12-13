/**
 * Editorial SVG Illustration Generator for Drinks & Dishes.
 * Generates bespoke bar-menu illustrations automatically from recipe visual metadata
 * (or infers glass, liquid color, ice, and garnish from ingredients).
 */

export function inferDrinkVisual(title = '', ingredients = []) {
  const blob = [title, ...ingredients.map((i) => (typeof i === 'string' ? i : i.item || ''))]
    .join(' ')
    .toLowerCase();

  let glass = 'rocks';
  if (/moscow|mule|cobre|gengibre/.test(blob)) glass = 'copper-mug';
  else if (/tônica|tonica|spritz|aperol|balão|balao/.test(blob)) glass = 'goblet';
  else if (/coupe|sour|fitzgerald|espresso|daiquiri|cosmopolitan|martini|sidecar|aviation|clover/.test(blob)) {
    glass = /dry martini|dirty martini/.test(blob) ? 'martini' : 'coupe';
  } else if (/mojito|highball|collins|paloma|cuba|bloody|soda/.test(blob)) glass = 'highball';
  else if (/vinho|sangria|clericot|mimosa|bellini/.test(blob)) glass = 'wine';

  let liquidColor = '#D6A154';
  let liquidHighlight = '#F1D496';
  if (/campari|aperol|negroni|hibisco|morango|framboesa|cranberry|vermute tinto/.test(blob)) {
    liquidColor = '#B12B20';
    liquidHighlight = '#DF5B3A';
  } else if (/café|cafe|espresso|kahlua|licor de café/.test(blob)) {
    liquidColor = '#2E1A12';
    liquidHighlight = '#6B4229';
  } else if (/tônica|tonica|água com gás|agua com gas|dry martini|mojito/.test(blob)) {
    liquidColor = '#DDE8E3';
    liquidHighlight = '#F8FCFA';
  } else if (/maracujá|maracuja|manga|abacaxi|siciliano|limão|limao/.test(blob)) {
    liquidColor = '#E0B74B';
    liquidHighlight = '#F6DC88';
  } else if (/whisky|whiskey|bourbon|old fashioned|manhattan|conhaque|rum escuro|amburana/.test(blob)) {
    liquidColor = '#A85D24';
    liquidHighlight = '#D68C45';
  } else if (/hortelã|hortela|manjericão|manjericao|basil|pepino/.test(blob)) {
    liquidColor = '#93B987';
    liquidHighlight = '#C8E0BC';
  }

  let garnish = 'lemon-twist';
  if (/laranja/.test(blob)) garnish = 'orange-peel';
  else if (/alecrim|zimbro/.test(blob)) garnish = 'rosemary';
  else if (/café|cafe|espresso/.test(blob)) garnish = 'coffee-beans';
  else if (/hortelã|hortela|manjericão|manjericao/.test(blob)) garnish = 'lime-mint';
  else if (/azeitona/.test(blob)) garnish = 'olive';
  else if (/cereja/.test(blob)) garnish = 'cherry';
  else if (/tahiti|caipirinha|limão|limao/.test(blob)) garnish = 'lime-wedge';

  const foam = /espuma|clara|espresso|sour|fitzgerald/.test(blob);
  const ice = glass === 'coupe' || glass === 'martini' ? 'none' : glass === 'rocks' ? 'big-cube' : 'cubes';

  return { glass, liquidColor, liquidHighlight, ice, garnish, foam };
}

function renderGarnish(garnish, glass) {
  const topY = glass === 'highball' ? 46 : glass === 'copper-mug' ? 74 : glass === 'rocks' ? 88 : 74;

  switch (garnish) {
    case 'orange-peel':
      return `
        <path d="M138 ${topY + 4} C152 ${topY - 22}, 182 ${topY - 14}, 168 ${topY + 14} C158 ${topY + 30}, 136 ${topY + 26}, 130 ${topY + 12}"
              fill="none" stroke="#E87A24" stroke-width="8" stroke-linecap="round"/>
        <path d="M141 ${topY + 3} C153 ${topY - 16}, 174 ${topY - 10}, 164 ${topY + 10}"
              fill="none" stroke="#F8B45B" stroke-width="2.5" stroke-linecap="round"/>`;
    case 'lemon-twist':
      return `
        <path d="M144 ${topY + 2} C160 ${topY - 22}, 188 ${topY - 12}, 175 ${topY + 12} C166 ${topY + 26}, 146 ${topY + 22}, 140 ${topY + 10}"
              fill="none" stroke="#E5C13B" stroke-width="7" stroke-linecap="round"/>`;
    case 'rosemary':
      return `
        <g stroke="#3F6B43" stroke-linecap="round">
          <line x1="98" y1="${topY + 40}" x2="72" y2="${topY - 26}" stroke-width="3"/>
          <line x1="87" y1="${topY + 10}" x2="72" y2="${topY + 2}" stroke-width="2.4"/>
          <line x1="85" y1="${topY + 6}" x2="96" y2="${topY - 4}" stroke-width="2.4"/>
          <line x1="80" y1="${topY - 6}" x2="65" y2="${topY - 14}" stroke-width="2.4"/>
          <line x1="78" y1="${topY - 10}" x2="90" y2="${topY - 19}" stroke-width="2.4"/>
          <line x1="74" y1="${topY - 20}" x2="62" y2="${topY - 28}" stroke-width="2.4"/>
        </g>
        <circle cx="146" cy="${topY + 18}" r="18" fill="#F2D25B" stroke="#D5AF2E" stroke-width="2.5"/>
        <circle cx="146" cy="${topY + 18}" r="13" fill="#FAF0B8" fill-opacity="0.7"/>`;
    case 'lime-mint':
      return `
        <path d="M88 ${topY + 4} A22 22 0 0 1 124 ${topY - 10} L102 ${topY + 12} Z" fill="#5A9A48" stroke="#3F7430" stroke-width="2"/>
        <path d="M92 ${topY + 2} A17 17 0 0 1 119 ${topY - 8} L102 ${topY + 9} Z" fill="#9ED17B"/>
        <path d="M126 ${topY - 4} C124 ${topY - 28}, 152 ${topY - 34}, 158 ${topY - 10} C144 ${topY - 2}, 134 ${topY - 2}, 126 ${topY - 4} Z" fill="#3F7A4A"/>
        <path d="M114 ${topY - 8} C106 ${topY - 28}, 124 ${topY - 38}, 136 ${topY - 18} C128 ${topY - 10}, 120 ${topY - 8}, 114 ${topY - 8} Z" fill="#589B62"/>`;
    case 'coffee-beans':
      return `
        <g transform="translate(120, ${topY + 10})">
          <ellipse cx="-10" cy="0" rx="6" ry="3.8" fill="#3B2014" transform="rotate(-20 -10 0)"/>
          <ellipse cx="9" cy="-2" rx="6" ry="3.8" fill="#4A2919" transform="rotate(18 9 -2)"/>
          <ellipse cx="1" cy="7" rx="6" ry="3.8" fill="#321B11" transform="rotate(-6 1 7)"/>
        </g>`;
    case 'olive':
      return `
        <line x1="156" y1="${topY - 22}" x2="96" y2="${topY + 34}" stroke="#B89B72" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="122" cy="${topY + 10}" rx="11" ry="8" fill="#6F8A45" transform="rotate(-35 122 ${topY + 10})"/>
        <circle cx="117" cy="${topY + 14}" r="3" fill="#B83B28"/>`;
    case 'cherry':
      return `
        <line x1="146" y1="${topY - 18}" x2="118" y2="${topY + 26}" stroke="#B89B72" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="122" cy="${topY + 20}" r="9" fill="#8C1D24"/>
        <circle cx="119" cy="${topY + 17}" r="2.5" fill="#E66B72" fill-opacity="0.7"/>`;
    case 'lime-wedge':
    default:
      return `
        <path d="M134 ${topY + 8} A22 22 0 0 1 170 ${topY - 6} L150 ${topY + 16} Z" fill="#599B44" stroke="#3E742F" stroke-width="2"/>
        <path d="M138 ${topY + 6} A17 17 0 0 1 165 ${topY - 4} L150 ${topY + 13} Z" fill="#A2D67F"/>`;
  }
}

export function renderDrinkIllustration(recipe) {
  const v = recipe.visual || inferDrinkVisual(recipe.title, recipe.ingredients);
  const uid = `g_${(recipe.id || 'drink').replace(/[^a-z0-9]/gi, '')}_${Math.floor(Math.random() * 9999)}`;
  const color = v.liquidColor || '#C85A32';
  const hi = v.liquidHighlight || '#E89B6C';
  const glass = v.glass || 'rocks';
  const garnishMarkup = renderGarnish(v.garnish, glass);

  let vessel = '';

  if (glass === 'coupe') {
    vessel = `
      <ellipse cx="120" cy="204" rx="44" ry="8" fill="#1E1915" fill-opacity="0.08"/>
      <path d="M62 78 C62 126, 88 148, 120 148 C152 148, 178 126, 178 78 Z" fill="url(#${uid}_bg)" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M69 90 C72 124, 93 141, 120 141 C147 141, 168 124, 171 90 Z" fill="url(#${uid}_liq)"/>
      ${v.foam ? `<ellipse cx="120" cy="90" rx="51" ry="9" fill="#FBF6EE" stroke="#E5D8C5" stroke-width="1.5"/>` : `<ellipse cx="120" cy="90" rx="51" ry="6" fill="${hi}" fill-opacity="0.45"/>`}
      <line x1="120" y1="148" x2="120" y2="198" stroke="#3A312B" stroke-width="3" stroke-linecap="round"/>
      <path d="M84 200 Q120 192 156 200" fill="none" stroke="#3A312B" stroke-width="3" stroke-linecap="round"/>
      <path d="M77 96 C79 116, 90 128, 102 134" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>
      ${garnishMarkup}`;
  } else if (glass === 'martini') {
    vessel = `
      <ellipse cx="120" cy="204" rx="42" ry="7" fill="#1E1915" fill-opacity="0.08"/>
      <polygon points="58,74 182,74 120,144" fill="url(#${uid}_bg)" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="73,90 167,90 120,140" fill="url(#${uid}_liq)"/>
      <line x1="120" y1="144" x2="120" y2="199" stroke="#3A312B" stroke-width="3" stroke-linecap="round"/>
      <path d="M86 200 Q120 193 154 200" fill="none" stroke="#3A312B" stroke-width="3" stroke-linecap="round"/>
      ${garnishMarkup}`;
  } else if (glass === 'goblet' || glass === 'wine') {
    vessel = `
      <ellipse cx="120" cy="206" rx="42" ry="7" fill="#1E1915" fill-opacity="0.08"/>
      <path d="M76 66 C64 106, 78 148, 120 148 C162 148, 176 106, 164 66 Z" fill="url(#${uid}_bg)" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M76 86 C71 116, 84 142, 120 142 C156 142, 169 116, 164 86 Z" fill="url(#${uid}_liq)"/>
      <rect x="94" y="96" width="20" height="20" rx="4" fill="#FFFFFF" fill-opacity="0.52" transform="rotate(-10 104 106)"/>
      <rect x="118" y="104" width="20" height="20" rx="4" fill="#FFFFFF" fill-opacity="0.45" transform="rotate(14 128 114)"/>
      <circle cx="104" cy="126" r="2.2" fill="#FFFFFF" fill-opacity="0.7"/>
      <circle cx="136" cy="96" r="2" fill="#FFFFFF" fill-opacity="0.7"/>
      <circle cx="124" cy="132" r="1.8" fill="#FFFFFF" fill-opacity="0.7"/>
      <line x1="120" y1="148" x2="120" y2="200" stroke="#3A312B" stroke-width="3" stroke-linecap="round"/>
      <path d="M88 202 Q120 195 152 202" fill="none" stroke="#3A312B" stroke-width="3" stroke-linecap="round"/>
      ${garnishMarkup}`;
  } else if (glass === 'copper-mug') {
    vessel = `
      <ellipse cx="120" cy="196" rx="54" ry="9" fill="#1E1915" fill-opacity="0.1"/>
      <path d="M164 96 C192 96, 192 158, 162 158" fill="none" stroke="#B66A43" stroke-width="8" stroke-linecap="round"/>
      <path d="M74 84 L166 84 L158 188 C158 194, 82 194, 82 188 Z" fill="url(#${uid}_copper)" stroke="#7F4124" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M74 84 C74 66, 98 58, 120 62 C144 58, 166 66, 166 84 Z" fill="#FBF5EC" stroke="#E4D6C4" stroke-width="2"/>
      <circle cx="102" cy="116" r="3" fill="#F3B891" fill-opacity="0.4"/>
      <circle cx="130" cy="134" r="3.5" fill="#F3B891" fill-opacity="0.35"/>
      <circle cx="112" cy="154" r="3" fill="#F3B891" fill-opacity="0.3"/>
      <path d="M88 98 L92 174" stroke="#F8D2B5" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round"/>
      ${garnishMarkup}`;
  } else if (glass === 'highball') {
    vessel = `
      <ellipse cx="120" cy="202" rx="42" ry="7" fill="#1E1915" fill-opacity="0.09"/>
      <path d="M84 48 L156 48 L149 196 L91 196 Z" fill="url(#${uid}_bg)" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M87 74 L153 74 L147 186 L93 186 Z" fill="url(#${uid}_liq)"/>
      <rect x="98" y="88" width="22" height="22" rx="4" fill="#FFFFFF" fill-opacity="0.42" transform="rotate(-6 109 99)"/>
      <rect x="116" y="120" width="22" height="22" rx="4" fill="#FFFFFF" fill-opacity="0.35" transform="rotate(8 127 131)"/>
      <line x1="96" y1="62" x2="99" y2="178" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3.5" stroke-linecap="round"/>
      ${garnishMarkup}`;
  } else {
    // Classic crystal rocks / Old Fashioned glass
    vessel = `
      <ellipse cx="120" cy="196" rx="54" ry="9" fill="#1E1915" fill-opacity="0.09"/>
      <path d="M74 86 L166 86 L158 190 L82 190 Z" fill="url(#${uid}_bg)" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M77 108 L163 108 L156 176 L84 176 Z" fill="url(#${uid}_liq)"/>
      ${v.ice === 'big-cube'
        ? `<rect x="96" y="114" width="46" height="44" rx="7" fill="#FFFFFF" fill-opacity="0.34" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1.8" transform="rotate(6 119 136)"/>`
        : `<rect x="90" y="116" width="24" height="24" rx="4" fill="#FFFFFF" fill-opacity="0.42" transform="rotate(-10 102 128)"/>
           <rect x="122" y="122" width="24" height="24" rx="4" fill="#FFFFFF" fill-opacity="0.36" transform="rotate(14 134 134)"/>`}
      <rect x="84" y="176" width="72" height="12" fill="#FFFFFF" fill-opacity="0.35"/>
      <line x1="88" y1="98" x2="92" y2="172" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="3.5" stroke-linecap="round"/>
      ${garnishMarkup}`;
  }

  return `
    <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${recipe.title || 'drink'}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${uid}_liq" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${hi}"/>
          <stop offset="100%" stop-color="${color}"/>
        </linearGradient>
        <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#EAE0D2" stop-opacity="0.3"/>
        </linearGradient>
        <linearGradient id="${uid}_copper" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C8754B"/>
          <stop offset="45%" stop-color="#E5A27B"/>
          <stop offset="100%" stop-color="#A85932"/>
        </linearGradient>
      </defs>
      <circle cx="120" cy="112" r="76" fill="${hi}" fill-opacity="0.16"/>
      ${vessel}
    </svg>
  `;
}

export function renderFoodIllustration(recipe) {
  const title = recipe.title || 'prato';
  const lower = `${title} ${recipe.subcategory || ''} ${(recipe.tags || []).join(' ')}`.toLowerCase();

  // 1. Saladas (Coleslaw, Salada Grega, Salpicão)
  if (/salada|coleslaw|salpic/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#3F6347" fill-opacity="0.12"/>
        <ellipse cx="120" cy="176" rx="64" ry="11" fill="#1E1915" fill-opacity="0.08"/>
        <path d="M58 116 C58 158, 86 174, 120 174 C154 174, 182 158, 182 116 Z" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6"/>
        <ellipse cx="120" cy="116" rx="62" ry="18" fill="#E8E1D5" stroke="#3A312B" stroke-width="2.2"/>
        <path d="M74 114 C78 90, 102 82, 118 98 C134 80, 162 90, 166 114 Z" fill="#5E8C61"/>
        <circle cx="96" cy="108" r="9" fill="#C84B31"/>
        <circle cx="142" cy="106" r="8" fill="#C84B31"/>
        <rect x="112" y="96" width="14" height="14" rx="2" fill="#FFFDF9" stroke="#D5C8B6" stroke-width="1.5" transform="rotate(12 119 103)"/>
        <circle cx="128" cy="116" r="5" fill="#362C28"/>
        <circle cx="84" cy="116" r="4.5" fill="#362C28"/>
      </svg>
    `;
  }

  // 2. Pães, Pita, Torradinha, Tortilha
  if (/p[ãa]o|pita|torradinha|tortilha/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#C68A2E" fill-opacity="0.13"/>
        <ellipse cx="120" cy="174" rx="68" ry="11" fill="#1E1915" fill-opacity="0.08"/>
        <ellipse cx="114" cy="126" rx="64" ry="38" fill="#E8C68E" stroke="#3A312B" stroke-width="2.6"/>
        <ellipse cx="126" cy="114" rx="60" ry="34" fill="#F3D9A6" stroke="#3A312B" stroke-width="2.6"/>
        <ellipse cx="106" cy="108" rx="12" ry="6" fill="#B87A3A" fill-opacity="0.45" transform="rotate(-12 106 108)"/>
        <ellipse cx="144" cy="118" rx="14" ry="6" fill="#B87A3A" fill-opacity="0.4" transform="rotate(10 144 118)"/>
        <ellipse cx="124" cy="100" rx="8" ry="4" fill="#B87A3A" fill-opacity="0.35"/>
        <path d="M150 96 C158 82, 174 86, 168 100 C160 104, 154 102, 150 96 Z" fill="#4A724F"/>
      </svg>
    `;
  }

  // 3. Milho grelhado
  if (/milho/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#E0B03C" fill-opacity="0.15"/>
        <ellipse cx="120" cy="176" rx="60" ry="10" fill="#1E1915" fill-opacity="0.08"/>
        <g transform="rotate(-24 120 116)">
          <rect x="64" y="92" width="112" height="48" rx="24" fill="#E8B93D" stroke="#3A312B" stroke-width="2.6"/>
          <line x1="82" y1="94" x2="82" y2="138" stroke="#C48F1F" stroke-width="1.8"/>
          <line x1="100" y1="93" x2="100" y2="139" stroke="#C48F1F" stroke-width="1.8"/>
          <line x1="118" y1="93" x2="118" y2="139" stroke="#C48F1F" stroke-width="1.8"/>
          <line x1="136" y1="93" x2="136" y2="139" stroke="#C48F1F" stroke-width="1.8"/>
          <line x1="154" y1="94" x2="154" y2="138" stroke="#C48F1F" stroke-width="1.8"/>
          <line x1="68" y1="116" x2="172" y2="116" stroke="#C48F1F" stroke-width="1.8"/>
          <rect x="108" y="84" width="22" height="14" rx="3" fill="#FFF7DF" stroke="#D7C39A" stroke-width="1.6"/>
        </g>
      </svg>
    `;
  }

  // 4. Molhos, Pesto, Chimichurri, Barbecue, Dry Rub
  if (/molho|pesto|chimichurri|barbecue|dry rub|maionese/.test(lower)) {
    const bowlFill = /barbecue|rub/.test(lower) ? '#8B2E1B' : '#4C7A4A';
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="${bowlFill}" fill-opacity="0.12"/>
        <ellipse cx="120" cy="172" rx="58" ry="10" fill="#1E1915" fill-opacity="0.08"/>
        <path d="M64 114 C64 154, 88 170, 120 170 C152 170, 176 154, 176 114 Z" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6"/>
        <ellipse cx="120" cy="114" rx="56" ry="18" fill="${bowlFill}" stroke="#3A312B" stroke-width="2.4"/>
        <ellipse cx="114" cy="112" rx="22" ry="7" fill="#FFFFFF" fill-opacity="0.18"/>
        <line x1="142" y1="108" x2="174" y2="62" stroke="#8C6D46" stroke-width="6" stroke-linecap="round"/>
      </svg>
    `;
  }

  // 5. Empanadas douradas
  if (/empanada/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#D48B36" fill-opacity="0.14"/>
        <ellipse cx="120" cy="176" rx="68" ry="11" fill="#1E1915" fill-opacity="0.08"/>
        <path d="M56 144 C56 96, 102 74, 152 96 C172 106, 184 126, 184 144 Z" fill="#E9B863" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M62 142 C72 126, 168 126, 178 142" fill="none" stroke="#B77526" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round"/>
        <path d="M84 108 Q118 96 148 112" fill="none" stroke="#F8D999" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="164" cy="154" r="16" fill="#4C7A4A" stroke="#3A312B" stroke-width="2.2"/>
        <circle cx="164" cy="154" r="10" fill="#6F9A74"/>
      </svg>
    `;
  }

  // 6. Pizza artesanal
  if (/pizza/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#C85A32" fill-opacity="0.13"/>
        <ellipse cx="120" cy="180" rx="60" ry="10" fill="#1E1915" fill-opacity="0.08"/>
        <circle cx="120" cy="114" r="64" fill="#E7B76B" stroke="#3A312B" stroke-width="2.6"/>
        <circle cx="120" cy="114" r="52" fill="#C9462C"/>
        <circle cx="120" cy="114" r="46" fill="#F4D78C" fill-opacity="0.72"/>
        <circle cx="102" cy="98" r="9" fill="#B53120"/>
        <circle cx="138" cy="102" r="9" fill="#B53120"/>
        <circle cx="118" cy="134" r="9" fill="#B53120"/>
        <path d="M112 110 C110 98, 126 94, 130 106 C122 112, 116 112, 112 110 Z" fill="#3F6347"/>
        <path d="M96 124 C92 114, 106 110, 110 120 C104 126, 100 126, 96 124 Z" fill="#3F6347"/>
      </svg>
    `;
  }

  // 7. Risoto & Panela (Risoto, Ossobuco)
  if (/risoto|ossobuco/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#B84A27" fill-opacity="0.12"/>
        <ellipse cx="120" cy="176" rx="64" ry="10" fill="#1E1915" fill-opacity="0.08"/>
        <path d="M56 112 H184 M68 112 L74 166 C76 174, 164 174, 166 166 L172 112 Z" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
        <ellipse cx="120" cy="112" rx="52" ry="14" fill="#D98A4E" stroke="#3A312B" stroke-width="2.2"/>
        <circle cx="104" cy="112" r="5" fill="#9E3C1D"/>
        <circle cx="124" cy="114" r="5" fill="#3F6347"/>
        <circle cx="138" cy="110" r="4.5" fill="#F2D25B"/>
        <path d="M100 76 Q106 66 100 56 M120 70 Q126 60 120 50 M140 76 Q146 66 140 56" fill="none" stroke="#887B70" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `;
  }

  // 8. Batata frita, Pastel, Bolinho (Petiscos dourados)
  if (/batata|pastel|bolinho/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#C85A32" fill-opacity="0.12"/>
        <ellipse cx="120" cy="178" rx="64" ry="10" fill="#1E1915" fill-opacity="0.08"/>
        <rect x="80" y="64" width="14" height="72" rx="5" fill="#EAB84C" stroke="#3A312B" stroke-width="2.2" transform="rotate(-12 87 100)"/>
        <rect x="102" y="56" width="14" height="78" rx="5" fill="#F2C96B" stroke="#3A312B" stroke-width="2.2" transform="rotate(-3 109 95)"/>
        <rect x="124" y="58" width="14" height="76" rx="5" fill="#E4AD3E" stroke="#3A312B" stroke-width="2.2" transform="rotate(5 131 96)"/>
        <rect x="144" y="66" width="14" height="70" rx="5" fill="#F2C96B" stroke="#3A312B" stroke-width="2.2" transform="rotate(14 151 101)"/>
        <path d="M72 114 L168 114 L156 174 L84 174 Z" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M88 144 H152" stroke="#C85A32" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `;
  }

  // 9. Carnes, Assados & Pratos quentes (fallback editorial — nunca em branco)
  return `
    <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="120" cy="112" r="76" fill="#B84A27" fill-opacity="0.11"/>
      <ellipse cx="120" cy="176" rx="68" ry="12" fill="#1E1915" fill-opacity="0.08"/>
      <ellipse cx="120" cy="128" rx="74" ry="42" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6"/>
      <ellipse cx="120" cy="128" rx="56" ry="29" fill="#F2E7D8" stroke="#D5C6B2" stroke-width="1.8"/>
      <path d="M84 128 Q112 100 144 114 Q162 126 148 140 Q120 150 88 138 Z" fill="#9E4226" stroke="#3A312B" stroke-width="2"/>
      <path d="M100 120 L114 134 M118 116 L132 132 M134 116 L146 128" stroke="#5A2212" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M122 108 C120 92, 138 86, 144 100 C136 108, 128 110, 122 108 Z" fill="#3F6347"/>
      <path d="M100 66 Q106 56 100 46" fill="none" stroke="#887B70" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M120 60 Q126 50 120 40" fill="none" stroke="#887B70" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M140 66 Q146 56 140 46" fill="none" stroke="#887B70" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
  `;
}

export function renderBbqIllustration(recipe) {
  const title = recipe.title || 'American BBQ';
  const lower = `${title} ${(recipe.tags || []).join(' ')}`.toLowerCase();

  // Dry Rub spice jar
  if (/rub/.test(lower)) {
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="#B84A27" fill-opacity="0.14"/>
        <ellipse cx="120" cy="184" rx="44" ry="8" fill="#1E1915" fill-opacity="0.1"/>
        <rect x="88" y="64" width="64" height="18" rx="5" fill="#3A312B"/>
        <rect x="82" y="82" width="76" height="98" rx="14" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6"/>
        <rect x="86" y="106" width="68" height="68" rx="8" fill="#B84A27"/>
        <rect x="92" y="122" width="56" height="32" rx="4" fill="#FAF6F0"/>
        <line x1="102" y1="134" x2="138" y2="134" stroke="#3A312B" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="108" y1="144" x2="132" y2="144" stroke="#B84A27" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `;
  }

  // Molho Barbecue / Chimichurri
  if (/molho|barbecue|chimichurri/.test(lower)) {
    const fill = /chimichurri/.test(lower) ? '#447043' : '#7D2618';
    return `
      <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="120" cy="112" r="76" fill="${fill}" fill-opacity="0.14"/>
        <ellipse cx="120" cy="176" rx="58" ry="10" fill="#1E1915" fill-opacity="0.09"/>
        <path d="M62 112 C62 154, 86 172, 120 172 C154 172, 178 154, 178 112 Z" fill="#FAF6F0" stroke="#3A312B" stroke-width="2.6"/>
        <ellipse cx="120" cy="112" rx="58" ry="18" fill="${fill}" stroke="#3A312B" stroke-width="2.4"/>
        <ellipse cx="112" cy="110" rx="22" ry="7" fill="#FFFFFF" fill-opacity="0.18"/>
        <line x1="142" y1="106" x2="174" y2="58" stroke="#8C6D46" stroke-width="6" stroke-linecap="round"/>
      </svg>
    `;
  }

  // Pit Smoker / Carne Defumada / Acompanhamentos BBQ
  return `
    <svg viewBox="0 0 240 220" role="img" aria-label="Ilustração editorial de ${title}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="120" cy="112" r="76" fill="#B84A27" fill-opacity="0.13"/>
      <ellipse cx="120" cy="184" rx="68" ry="10" fill="#1E1915" fill-opacity="0.1"/>
      <!-- Chimney & smoke -->
      <rect x="68" y="64" width="14" height="44" rx="3" fill="#3A312B"/>
      <path d="M75 56 Q68 42 78 32 Q88 22 76 14" fill="none" stroke="#887B70" stroke-width="2.8" stroke-linecap="round"/>
      <!-- Main barrel + firebox -->
      <rect x="58" y="96" width="96" height="54" rx="24" fill="#2E2723" stroke="#1E1915" stroke-width="2.6"/>
      <rect x="148" y="114" width="38" height="36" rx="10" fill="#B84A27" stroke="#1E1915" stroke-width="2.6"/>
      <line x1="76" y1="116" x2="136" y2="116" stroke="#FAF6F0" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>
      <!-- Legs & wheel -->
      <line x1="76" y1="150" x2="70" y2="178" stroke="#3A312B" stroke-width="4" stroke-linecap="round"/>
      <line x1="138" y1="150" x2="144" y2="178" stroke="#3A312B" stroke-width="4" stroke-linecap="round"/>
      <circle cx="70" cy="176" r="10" fill="#FAF6F0" stroke="#3A312B" stroke-width="3"/>
    </svg>
  `;
}

export function renderRecipeIllustration(recipe) {
  if (!recipe) return renderFoodIllustration({});
  if (recipe.category === 'drink') return renderDrinkIllustration(recipe);
  if (recipe.category === 'bbq') return renderBbqIllustration(recipe);
  return renderFoodIllustration(recipe);
}
