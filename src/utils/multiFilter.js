/**
 * Utilidades puras para filtros con selección múltiple y modo "Todos menos..." (excluir).
 *
 * Estructura estándar:
 *   { mode: 'all', items: [] }          -> Todos (sin filtro)
 *   { mode: 'include', items: [...] }   -> Solo los seleccionados (1 o varios)
 *   { mode: 'exclude', items: [...] }   -> Todos MENOS los seleccionados (1 o varios)
 *
 * También acepta el formato heredado de texto ('ALL' o un ID/nombre único) para
 * mantener 100% de compatibilidad con pruebas y llamadas existentes.
 */

export const ALL_FILTER = Object.freeze({ mode: 'all', items: [] });

export function normalizeMultiFilter(value) {
  if (!value || value === 'ALL') {
    return { mode: 'all', items: [] };
  }
  if (typeof value === 'string') {
    return { mode: 'include', items: [value] };
  }
  const mode = value.mode === 'exclude' ? 'exclude' : value.mode === 'include' ? 'include' : 'all';
  const rawItems = Array.isArray(value.items) ? value.items.filter(Boolean) : [];
  const items = Array.from(new Set(rawItems));
  if (mode === 'all' || items.length === 0) {
    return { mode: 'all', items: [] };
  }
  return { mode, items };
}

export function isFilterActive(filter) {
  const norm = normalizeMultiFilter(filter);
  return norm.mode !== 'all' && norm.items.length > 0;
}

export function getSingleIncludedItem(filter) {
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'include' && norm.items.length === 1) {
    return norm.items[0];
  }
  return null;
}

export function matchesMultiFilter(filter, itemValue) {
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'all' || norm.items.length === 0) return true;
  const has = norm.items.includes(itemValue);
  return norm.mode === 'include' ? has : !has;
}

export function filterListByMultiFilter(list, filter, getValue) {
  const arr = Array.isArray(list) ? list : [];
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'all' || norm.items.length === 0) return arr;
  const set = new Set(norm.items);
  return arr.filter((entry) => {
    const val = getValue(entry);
    return norm.mode === 'include' ? set.has(val) : !set.has(val);
  });
}

/**
 * Alterna un elemento dentro del filtro según el modo activo en el panel ('include' | 'exclude').
 */
export function toggleMultiFilterItem(filter, itemValue, panelMode = 'include') {
  const norm = normalizeMultiFilter(filter);
  const targetMode = panelMode === 'exclude' ? 'exclude' : 'include';

  // Si venimos de 'all' o del modo contrario, iniciamos con este elemento en targetMode
  if (norm.mode !== targetMode) {
    return { mode: targetMode, items: [itemValue] };
  }

  const exists = norm.items.includes(itemValue);
  const nextItems = exists
    ? norm.items.filter((x) => x !== itemValue)
    : [...norm.items, itemValue];

  if (nextItems.length === 0) {
    return { mode: 'all', items: [] };
  }
  return { mode: targetMode, items: nextItems };
}

/**
 * Limpia del filtro elementos que ya no existen en el universo visible.
 */
export function pruneMultiFilter(filter, validValuesSet) {
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'all' || norm.items.length === 0) return norm;
  const kept = norm.items.filter((v) => validValuesSet.has(v));
  if (kept.length === 0) return { mode: 'all', items: [] };
  return { mode: norm.mode, items: kept };
}

/**
 * Genera una etiqueta corta y clara para encabezados, botones y reportes.
 */
export function formatMultiFilterSummary({
  filter,
  allLabel,
  pluralNoun,
  getItemLabel = (v) => String(v),
  genderAllWord = 'Todos',
}) {
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'all' || norm.items.length === 0) {
    return allLabel;
  }
  if (norm.mode === 'include') {
    if (norm.items.length === 1) {
      return getItemLabel(norm.items[0]);
    }
    if (norm.items.length === 2) {
      return `${getItemLabel(norm.items[0])} + ${getItemLabel(norm.items[1])}`;
    }
    return `${norm.items.length} ${pluralNoun}`;
  }
  // mode === 'exclude'
  if (norm.items.length === 1) {
    return `${genderAllWord} menos ${getItemLabel(norm.items[0])}`;
  }
  return `${genderAllWord} menos ${norm.items.length} ${pluralNoun}`;
}

export function countMatchingItems(allValues, filter) {
  const arr = Array.isArray(allValues) ? allValues : [];
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'all' || norm.items.length === 0) return arr.length;
  const set = new Set(norm.items);
  return arr.filter((v) => (norm.mode === 'include' ? set.has(v) : !set.has(v))).length;
}

/**
 * Devuelve el Set de valores actualmente marcados (estilo filtro de Excel).
 */
export function getCheckedSetFromFilter(allValues, filter) {
  const arr = Array.isArray(allValues) ? allValues : [];
  const norm = normalizeMultiFilter(filter);
  if (norm.mode === 'all' || norm.items.length === 0) {
    return new Set(arr);
  }
  const itemSet = new Set(norm.items);
  if (norm.mode === 'include') {
    return new Set(arr.filter((v) => itemSet.has(v)));
  }
  return new Set(arr.filter((v) => !itemSet.has(v)));
}

/**
 * Convierte un Set de valores marcados en la representación más compacta de MultiFilter:
 *  - Todos marcados -> { mode: 'all', items: [] }
 *  - Ninguno marcado -> null (estado borrador hasta marcar al menos 1)
 *  - Más de la mitad marcados -> { mode: 'exclude', items: desmarcados } ("Todos menos...")
 *  - La mitad o menos marcados -> { mode: 'include', items: marcados }
 */
export function buildFilterFromCheckedSet(checkedSet, allValues) {
  const arr = Array.isArray(allValues) ? allValues : [];
  if (arr.length === 0) return { mode: 'all', items: [] };

  const checked = [];
  const unchecked = [];
  arr.forEach((v) => {
    if (checkedSet.has(v)) checked.push(v);
    else unchecked.push(v);
  });

  if (unchecked.length === 0) {
    return { mode: 'all', items: [] };
  }
  if (checked.length === 0) {
    return null;
  }
  if (checked.length > arr.length / 2) {
    return { mode: 'exclude', items: unchecked };
  }
  return { mode: 'include', items: checked };
}

