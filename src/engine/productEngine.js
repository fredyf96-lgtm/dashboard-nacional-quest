// ============================================================================
// MOTOR DE ANÁLISIS DE PRODUCTO 360° (PARSER + SELL-THROUGH + CLIMA + ALERTAS + CORREOS)
// Arquitectura liviana e independiente de los KPIs Comerciales diarios.
// Preparado para incluir columna de Tallas en futuras versiones sin migrar estructura.
// ============================================================================

import {
  buildStoreMatcher,
  parseExcelNumber,
  matchesCanalFilter,
  getShortLeaderName,
  fmtMillions,
  fmtInt,
} from '../data';
import {
  resolveStoreGeography,
  CLIMATE_INFO,
  getClimateLineRelevance,
} from '../config/colombiaGeo';
import { matchesMultiFilter, isFilterActive, ALL_FILTER } from '../utils/multiFilter';

export const PRODUCT_ROW_SCHEMA_VERSION = 1;

// Índices de la tupla compacta almacenada por tienda:
// [0:genCode, 1:lineaCode, 2:ref2, 3:descLinea, 4:ppto, 5:sales, 6:salesLY,
//  7:marginPct, 8:marginLYPct, 9:pptoUnits, 10:units, 11:unitsLY,
//  12:policyStock, 13:stock, 14:talla?]
export const IDX_GEN = 0;
export const IDX_LINEA = 1;
export const IDX_REF2 = 2;
export const IDX_DESC = 3;
export const IDX_PPTO = 4;
export const IDX_SALES = 5;
export const IDX_SALES_LY = 6;
export const IDX_MARGIN = 7;
export const IDX_MARGIN_LY = 8;
export const IDX_PPTO_UND = 9;
export const IDX_UND = 10;
export const IDX_UND_LY = 11;
export const IDX_POLICY = 12;
export const IDX_STOCK = 13;
export const IDX_TALLA = 14;

function normalizeHeaderText(val) {
  return String(val ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s.%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isTotalMarker(val) {
  const s = normalizeHeaderText(val);
  if (!s) return false;
  return (
    s === 'total' ||
    s.startsWith('total ') ||
    s.endsWith(' total') ||
    s.includes('total general') ||
    s.includes('subtotal') ||
    s === 'grand total'
  );
}

export function normalizeGenderCode(raw) {
  const s = normalizeHeaderText(raw);
  if (!s) return 'U';
  if (s.startsWith('h') || s.includes('hombre') || s.includes('masc')) return 'H';
  if (s.startsWith('m') || s.includes('mujer') || s.includes('fem') || s.includes('dama')) {
    return 'M';
  }
  return 'U';
}

export function getGenderLabel(code) {
  if (code === 'H') return 'Hombre';
  if (code === 'M') return 'Mujer';
  return 'Unisex / Otro';
}

export function isBasicReference(lineaCode, ref2) {
  const ref = String(ref2 || '').trim();
  const lin = String(lineaCode || '').trim();
  if (!ref || ref === lin) return false;
  // Referencias específicas de básicos suelen ser alfanuméricas (ej. QUE110BA0013, QST106BA0003)
  return /[a-zA-Z]/.test(ref) || ref.length >= 6;
}

/**
 * Parsea rentabilidad tanto si viene de Excel como decimal (0.3377 -> 33.77)
 * como si viene pegada con signo % ("33,8%" -> 33.8).
 */
export function parseMarginPercent(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return null;
  if (typeof rawVal === 'number') {
    if (!Number.isFinite(rawVal)) return null;
    if (rawVal === 0) return 0;
    const pct = Math.abs(rawVal) <= 1.5 ? rawVal * 100 : rawVal;
    return Number(pct.toFixed(2));
  }
  const str = String(rawVal).trim();
  if (!str || str === '-' || str === '—') return null;
  const hasPercentSign = str.includes('%');
  const num = parseExcelNumber(str);
  if (!Number.isFinite(num)) return null;
  if (hasPercentSign) return Number(num.toFixed(2));
  const pct = Math.abs(num) <= 1.5 && num !== 0 ? num * 100 : num;
  return Number(pct.toFixed(2));
}

function parseNumericCell(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return 0;
  if (typeof rawVal === 'number') {
    return Number.isFinite(rawVal) ? rawVal : 0;
  }
  return parseExcelNumber(rawVal);
}

/**
 * Detecta los índices de columna del informe de producto (tabla dinámica de Quest).
 */
function detectProductColumns(rows) {
  for (let rIdx = 0; rIdx < Math.min(18, rows.length); rIdx++) {
    const row = Array.isArray(rows[rIdx]) ? rows[rIdx] : [];
    const normCells = row.map((c) => normalizeHeaderText(c));
    const joined = normCells.join(' | ');

    const looksLikeHeader =
      (joined.includes('desc') && joined.includes('linea')) ||
      (joined.includes('venta') && joined.includes('stock')) ||
      (joined.includes('politica') && joined.includes('stock')) ||
      (joined.includes('referencia') && joined.includes('ppto'));

    if (!looksLikeHeader) continue;

    const col = {
      co: -1,
      genero: -1,
      linea: -1,
      ref2: -1,
      descLinea: -1,
      ppto: -1,
      sales: -1,
      salesLY: -1,
      margin: -1,
      marginLY: -1,
      pptoUnd: -1,
      units: -1,
      unitsLY: -1,
      policyStock: -1,
      stock: -1,
      talla: -1,
    };

    normCells.forEach((h, idx) => {
      if (!h) return;
      if (col.co < 0 && (h === 'c.o.' || h === 'c.o' || h === 'co' || h === 'tienda' || h.includes('centro op'))) {
        col.co = idx;
      } else if (col.genero < 0 && (h.startsWith('genero') || h === 'gen')) {
        col.genero = idx;
      } else if (col.linea < 0 && (h.includes('linea qst') || h === 'linea' || h === 'cod linea')) {
        col.linea = idx;
      } else if (col.ref2 < 0 && (h.includes('referencia') || h === 'ref' || h === 'ref 2' || h === 'ref2')) {
        col.ref2 = idx;
      } else if (col.descLinea < 0 && (h.includes('desc. linea') || h.includes('desc linea') || h === 'categoria')) {
        col.descLinea = idx;
      } else if (col.talla < 0 && (h === 'talla' || h.includes('talla'))) {
        col.talla = idx;
      } else if (col.pptoUnd < 0 && h.includes('ppto') && h.includes('und')) {
        col.pptoUnd = idx;
      } else if (col.ppto < 0 && (h === 'ppto' || h === 'presupuesto' || (h.includes('ppto') && !h.includes('und')))) {
        col.ppto = idx;
      } else if (
        col.sales < 0 &&
        (h.includes('venta ano actual') || h === 'venta actual' || h === 'venta' || h === 'ventas')
      ) {
        col.sales = idx;
      } else if (
        col.salesLY < 0 &&
        (h.includes('venta anterior') || h.includes('venta ano anterior') || h.includes('venta ly'))
      ) {
        col.salesLY = idx;
      } else if (col.margin < 0 && (h.includes('rent actual') || h === 'rentabilidad' || h === 'margen')) {
        col.margin = idx;
      } else if (col.marginLY < 0 && (h.includes('rent anterior') || h.includes('margen anterior'))) {
        col.marginLY = idx;
      } else if (
        col.units < 0 &&
        (h.includes('und ano actual') || h === 'und actual' || h === 'unidades' || h === 'und')
      ) {
        col.units = idx;
      } else if (col.unitsLY < 0 && (h.includes('und ano anterior') || h.includes('und anterior'))) {
        col.unitsLY = idx;
      } else if (col.policyStock < 0 && h.includes('politica') && h.includes('stock')) {
        col.policyStock = idx;
      } else if (col.stock < 0 && (h === 'stock' || h === 'inventario' || h === 'existencia')) {
        col.stock = idx;
      }
    });

    if (col.descLinea >= 0 || col.sales >= 0 || col.stock >= 0) {
      return { headerIdx: rIdx, col };
    }
  }
  return null;
}

/**
 * Parsea una matriz 2D (proveniente de Excel .xlsx o de texto pegado con tabulaciones)
 * en registros compactos agrupados por tienda del catálogo.
 */
export function parseProductMatrixRows(
  matrixRows,
  catalogStores = [],
  storeNames = {},
  options = {}
) {
  const { fallbackStoreId = null, sourceName = '' } = options;

  if (!Array.isArray(matrixRows) || matrixRows.length < 2) {
    return {
      ok: false,
      error: 'El archivo o texto está vacío. Sube el Excel del informe de producto o pega la tabla completa.',
    };
  }

  const detected = detectProductColumns(matrixRows);
  if (!detected) {
    return {
      ok: false,
      error:
        'No se reconocieron los encabezados del informe de producto (se esperaban columnas como Desc. Linea, Venta año actual, Politica Stock, Stock).',
    };
  }

  const { headerIdx, col } = detected;
  const matchStore = buildStoreMatcher(catalogStores, storeNames);
  const fallbackStore = fallbackStoreId
    ? catalogStores.find((s) => s.id === fallbackStoreId) || null
    : null;

  let currentCoRaw = '';
  let currentStore = fallbackStore;
  let currentGender = 'U';
  let currentLinea = '';

  const storesMap = {}; // storeId -> Map(rowKey -> rowObj)
  const unmatchedMap = new Map(); // rawCo -> { label, rows, sales, stock }
  let skippedTotals = 0;
  let skippedZero = 0;
  let parsedRows = 0;
  let sawAnyCoValue = false;
  let hasTallas = false;

  for (let i = headerIdx + 1; i < matrixRows.length; i++) {
    const row = Array.isArray(matrixRows[i]) ? matrixRows[i] : [];
    if (row.length === 0) continue;

    const rawCo = col.co >= 0 ? String(row[col.co] ?? '').trim() : '';
    const rawGen = col.genero >= 0 ? String(row[col.genero] ?? '').trim() : '';
    const rawLin = col.linea >= 0 ? String(row[col.linea] ?? '').trim() : '';
    const rawRef2 = col.ref2 >= 0 ? String(row[col.ref2] ?? '').trim() : '';
    const rawDesc = col.descLinea >= 0 ? String(row[col.descLinea] ?? '').trim() : '';
    const rawTalla = col.talla >= 0 ? String(row[col.talla] ?? '').trim() : '';

    // Saltar cualquier fila de subtotal o Total General (evita doble conteo)
    if (
      isTotalMarker(rawCo) ||
      isTotalMarker(rawGen) ||
      isTotalMarker(rawLin) ||
      isTotalMarker(rawRef2) ||
      isTotalMarker(rawDesc)
    ) {
      skippedTotals += 1;
      continue;
    }

    // Cambio de tienda (C.O.) -> reiniciar forward-fill de género y línea
    if (rawCo) {
      sawAnyCoValue = true;
      if (rawCo !== currentCoRaw) {
        currentCoRaw = rawCo;
        currentStore = matchStore(rawCo);
        currentGender = 'U';
        currentLinea = '';
      }
    }

    if (rawGen) currentGender = normalizeGenderCode(rawGen);
    if (rawLin) currentLinea = rawLin;

    // Sin descripción de línea ni referencia no es una fila de producto válida
    if (!rawDesc && !rawRef2) continue;

    const ppto = col.ppto >= 0 ? Math.round(parseNumericCell(row[col.ppto])) : 0;
    const sales = col.sales >= 0 ? Math.round(parseNumericCell(row[col.sales])) : 0;
    const salesLY = col.salesLY >= 0 ? Math.round(parseNumericCell(row[col.salesLY])) : 0;
    const marginPct = col.margin >= 0 ? parseMarginPercent(row[col.margin]) : null;
    const marginLYPct = col.marginLY >= 0 ? parseMarginPercent(row[col.marginLY]) : null;
    const pptoUnits = col.pptoUnd >= 0 ? Math.round(parseNumericCell(row[col.pptoUnd])) : 0;
    const units = col.units >= 0 ? Math.round(parseNumericCell(row[col.units])) : 0;
    const unitsLY = col.unitsLY >= 0 ? Math.round(parseNumericCell(row[col.unitsLY])) : 0;
    const policyStock =
      col.policyStock >= 0 ? Math.round(parseNumericCell(row[col.policyStock])) : 0;
    const stock = col.stock >= 0 ? Math.round(parseNumericCell(row[col.stock])) : 0;

    if (
      ppto === 0 &&
      sales === 0 &&
      salesLY === 0 &&
      pptoUnits === 0 &&
      units === 0 &&
      unitsLY === 0 &&
      policyStock === 0 &&
      stock === 0
    ) {
      skippedZero += 1;
      continue;
    }

    const effectiveStore = currentStore || (!sawAnyCoValue ? fallbackStore : null);
    if (!effectiveStore) {
      const label = currentCoRaw || '(Sin C.O. en archivo)';
      const prev = unmatchedMap.get(label) || { label, rows: 0, sales: 0, stock: 0 };
      prev.rows += 1;
      prev.sales += sales;
      prev.stock += stock;
      unmatchedMap.set(label, prev);
      continue;
    }

    const descLinea = rawDesc || `Línea ${currentLinea || rawRef2}`;
    const lineaCode = currentLinea || rawRef2 || '';
    const ref2 = rawRef2 || lineaCode;
    if (rawTalla) hasTallas = true;

    const storeId = effectiveStore.id;
    if (!storesMap[storeId]) storesMap[storeId] = new Map();
    const rowKey = `${currentGender}|${lineaCode}|${ref2}|${descLinea}|${rawTalla}`;

    const existing = storesMap[storeId].get(rowKey);
    if (!existing) {
      storesMap[storeId].set(rowKey, {
        gen: currentGender,
        linea: lineaCode,
        ref2,
        desc: descLinea,
        talla: rawTalla,
        ppto,
        sales,
        salesLY,
        marginWeighted: marginPct !== null ? marginPct * Math.abs(sales || 1) : 0,
        marginWeight: marginPct !== null ? Math.abs(sales || 1) : 0,
        marginLYWeighted: marginLYPct !== null ? marginLYPct * Math.abs(salesLY || 1) : 0,
        marginLYWeight: marginLYPct !== null ? Math.abs(salesLY || 1) : 0,
        pptoUnits,
        units,
        unitsLY,
        policyStock,
        stock,
      });
    } else {
      existing.ppto += ppto;
      existing.sales += sales;
      existing.salesLY += salesLY;
      if (marginPct !== null) {
        const w = Math.abs(sales || 1);
        existing.marginWeighted += marginPct * w;
        existing.marginWeight += w;
      }
      if (marginLYPct !== null) {
        const wLY = Math.abs(salesLY || 1);
        existing.marginLYWeighted += marginLYPct * wLY;
        existing.marginLYWeight += wLY;
      }
      existing.pptoUnits += pptoUnits;
      existing.units += units;
      existing.unitsLY += unitsLY;
      existing.policyStock += policyStock;
      existing.stock += stock;
    }

    parsedRows += 1;
  }

  // Si el archivo no trajo C.O. y el usuario no eligió tienda destino, avisar para que elija tienda
  if (!sawAnyCoValue && !fallbackStore) {
    return {
      ok: false,
      needsStoreSelection: true,
      error:
        'Este informe no tiene columna C.O. con nombres de tienda (parece ser de una sola tienda). Selecciona a qué tienda pertenece y vuelve a cargar.',
    };
  }

  const storesData = {};
  let totalSales = 0;
  let totalPpto = 0;
  let totalStock = 0;
  let totalPolicyStock = 0;
  let totalUnits = 0;
  let finalRowCount = 0;

  Object.entries(storesMap).forEach(([storeId, rowsByKey]) => {
    const tuples = [];
    rowsByKey.forEach((r) => {
      const mPct =
        r.marginWeight > 0 ? Number((r.marginWeighted / r.marginWeight).toFixed(2)) : null;
      const mLYPct =
        r.marginLYWeight > 0
          ? Number((r.marginLYWeighted / r.marginLYWeight).toFixed(2))
          : null;
      const tuple = [
        r.gen,
        r.linea,
        r.ref2,
        r.desc,
        r.ppto,
        r.sales,
        r.salesLY,
        mPct,
        mLYPct,
        r.pptoUnits,
        r.units,
        r.unitsLY,
        r.policyStock,
        r.stock,
      ];
      if (r.talla) tuple.push(r.talla);
      tuples.push(tuple);

      totalSales += r.sales;
      totalPpto += r.ppto;
      totalStock += r.stock;
      totalPolicyStock += r.policyStock;
      totalUnits += r.units;
      finalRowCount += 1;
    });
    if (tuples.length > 0) {
      storesData[storeId] = tuples;
    }
  });

  const matchedStoresCount = Object.keys(storesData).length;
  if (matchedStoresCount === 0) {
    return {
      ok: false,
      error:
        'No se encontró ninguna tienda coincidente con el catálogo nacional. Revisa que la columna C.O. tenga el código de tienda (ej. Q031, FQ008).',
      unmatchedLabels: Array.from(unmatchedMap.values()),
    };
  }

  const unmatchedLabels = Array.from(unmatchedMap.values()).sort(
    (a, b) => Math.abs(b.sales) - Math.abs(a.sales)
  );

  return {
    ok: true,
    storesData,
    meta: {
      schemaVersion: PRODUCT_ROW_SCHEMA_VERSION,
      sourceName: sourceName || 'Informe de Producto',
      uploadedAt: new Date().toISOString(),
      matchedStoresCount,
      totalRows: finalRowCount,
      rawParsedRows: parsedRows,
      skippedTotals,
      skippedZero,
      hasTallas,
      totalSales,
      totalPpto,
      totalUnits,
      totalStock,
      totalPolicyStock,
      unmatchedCount: unmatchedLabels.length,
      unmatchedLabels: unmatchedLabels.slice(0, 25),
    },
  };
}

/**
 * Parsea texto copiado directamente desde Excel (tabulaciones o punto y coma).
 */
export function parseProductReportFromText(
  rawText,
  catalogStores = [],
  storeNames = {},
  options = {}
) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      error: 'Pega al menos los encabezados y una fila de datos de tu informe de producto.',
    };
  }

  // Detectar separador predominante (tabulación desde Excel es el estándar)
  const sample = lines.slice(0, 5).join('\n');
  const sep = sample.includes('\t') ? '\t' : sample.includes(';') ? ';' : '\t';
  const matrix = lines.map((line) => line.split(sep));

  return parseProductMatrixRows(matrix, catalogStores, storeNames, {
    ...options,
    sourceName: options.sourceName || 'Pegado desde Excel',
  });
}

/**
 * Parsea un archivo binario .xlsx / .xls / .csv cargando SheetJS de forma diferida
 * para no aumentar el peso inicial del tablero comercial.
 */
export async function parseProductReportFromXlsxBuffer(
  arrayBuffer,
  catalogStores = [],
  storeNames = {},
  options = {}
) {
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(arrayBuffer, { type: 'array', raw: true });
  const firstSheetName = workbook.SheetNames?.[0];
  if (!firstSheetName) {
    return { ok: false, error: 'El archivo Excel no contiene hojas válidas.' };
  }
  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: '',
  });

  return parseProductMatrixRows(matrix, catalogStores, storeNames, {
    ...options,
    sourceName: options.sourceName || firstSheetName,
  });
}

// ============================================================================
// MOTOR ANALÍTICO 360° (KPIS + SELL-THROUGH + CLIMA + ALERTAS + TRASLADOS)
// ============================================================================

function createMetricBucket(extra = {}) {
  return {
    ...extra,
    ppto: 0,
    sales: 0,
    salesLY: 0,
    marginSalesWeighted: 0,
    marginSalesBase: 0,
    marginLYSalesWeighted: 0,
    marginLYSalesBase: 0,
    pptoUnits: 0,
    units: 0,
    unitsLY: 0,
    policyStock: 0,
    stock: 0,
    rowsCount: 0,
    outOfStockRows: 0,
    lowStockRows: 0,
    overStockRows: 0,
  };
}

function accumulateTupleIntoBucket(bucket, t) {
  const ppto = Number(t[IDX_PPTO]) || 0;
  const sales = Number(t[IDX_SALES]) || 0;
  const salesLY = Number(t[IDX_SALES_LY]) || 0;
  const marginPct = t[IDX_MARGIN];
  const marginLYPct = t[IDX_MARGIN_LY];
  const pptoUnits = Number(t[IDX_PPTO_UND]) || 0;
  const units = Number(t[IDX_UND]) || 0;
  const unitsLY = Number(t[IDX_UND_LY]) || 0;
  const policyStock = Number(t[IDX_POLICY]) || 0;
  const stock = Number(t[IDX_STOCK]) || 0;

  bucket.ppto += ppto;
  bucket.sales += sales;
  bucket.salesLY += salesLY;
  if (marginPct !== null && marginPct !== undefined && sales > 0) {
    bucket.marginSalesWeighted += Number(marginPct) * sales;
    bucket.marginSalesBase += sales;
  }
  if (marginLYPct !== null && marginLYPct !== undefined && salesLY > 0) {
    bucket.marginLYSalesWeighted += Number(marginLYPct) * salesLY;
    bucket.marginLYSalesBase += salesLY;
  }
  bucket.pptoUnits += pptoUnits;
  bucket.units += units;
  bucket.unitsLY += unitsLY;
  bucket.policyStock += policyStock;
  bucket.stock += stock;
  bucket.rowsCount += 1;

  if (policyStock > 0 && stock <= 0) {
    bucket.outOfStockRows += 1;
  } else if (policyStock > 0 && stock / policyStock < 0.65) {
    bucket.lowStockRows += 1;
  } else if (policyStock > 0 && stock / policyStock >= 1.5 && stock >= 15) {
    bucket.overStockRows += 1;
  }
}

function finalizeMetricBucket(b, totalScopeSales = 0, totalScopeStock = 0) {
  const compliance = b.ppto > 0 ? (b.sales / b.ppto) * 100 : 0;
  const debt = b.sales - b.ppto;
  const varSalesYoY =
    b.salesLY > 0 ? ((b.sales - b.salesLY) / b.salesLY) * 100 : null;
  const varUnitsYoY =
    b.unitsLY > 0 ? ((b.units - b.unitsLY) / b.unitsLY) * 100 : null;
  const complianceUnits = b.pptoUnits > 0 ? (b.units / b.pptoUnits) * 100 : 0;

  const marginPct =
    b.marginSalesBase > 0 ? b.marginSalesWeighted / b.marginSalesBase : null;
  const marginLYPct =
    b.marginLYSalesBase > 0 ? b.marginLYSalesWeighted / b.marginLYSalesBase : null;
  const varMarginPP =
    marginPct !== null && marginLYPct !== null ? marginPct - marginLYPct : null;

  const avgPrice = b.units > 0 ? b.sales / b.units : 0;
  const avgPriceLY = b.unitsLY > 0 ? b.salesLY / b.unitsLY : 0;
  const varPricePct =
    avgPrice > 0 && avgPriceLY > 0 ? ((avgPrice - avgPriceLY) / avgPriceLY) * 100 : null;

  const policyCoveragePct =
    b.policyStock > 0 ? (b.stock / b.policyStock) * 100 : null;
  const stockGap = b.stock - b.policyStock;

  // Sell-Through % = Unidades Vendidas / (Unidades Vendidas + Stock Actual)
  const denomST = Math.max(0, b.units) + Math.max(0, b.stock);
  const sellThrough = denomST > 0 && b.units > 0 ? (b.units / denomST) * 100 : 0;

  // Meses de Inventario = Stock Actual / Unidades Vendidas del periodo
  const monthsInv =
    b.units > 0 ? Math.max(0, b.stock) / b.units : b.stock > 0 ? 12 : 0;

  const salesShare = totalScopeSales > 0 ? (b.sales / totalScopeSales) * 100 : 0;
  const stockShare = totalScopeStock > 0 ? (b.stock / totalScopeStock) * 100 : 0;

  // Semáforo de salud de inventario
  let inventoryStatus = 'OPTIMO';
  if (b.policyStock > 0 && (b.stock <= 0 || (policyCoveragePct !== null && policyCoveragePct < 65))) {
    inventoryStatus = 'QUIEBRE';
  } else if (
    (policyCoveragePct !== null && policyCoveragePct >= 150 && b.stock >= 15) ||
    (monthsInv >= 6 && sellThrough < 22 && b.stock >= 15)
  ) {
    inventoryStatus = 'SOBRESTOCK';
  } else if (sellThrough >= 45 && (varSalesYoY === null || varSalesYoY >= 0)) {
    inventoryStatus = 'ESTRELLA';
  }

  return {
    ...b,
    compliance,
    complianceUnits,
    debt,
    varSalesYoY,
    varUnitsYoY,
    marginPct,
    marginLYPct,
    varMarginPP,
    avgPrice,
    avgPriceLY,
    varPricePct,
    policyCoveragePct,
    stockGap,
    sellThrough,
    monthsInv,
    salesShare,
    stockShare,
    inventoryStatus,
  };
}

/**
 * Calcula el tablero completo 360° de producto según los filtros activos.
 */
export function computeProductAnalytics({
  productStoresData = {},
  catalogStores = [],
  storeNames = {},
  storeCanals = {},
  storeLeaders = {},
  filters = {},
}) {
  const {
    leaderFilter = ALL_FILTER,
    storeFilter = ALL_FILTER,
    canalFilter = 'ALL',
    climateFilter = ALL_FILTER,
    genderFilter = 'ALL',
    lineFilter = ALL_FILTER,
    itemTypeFilter = 'ALL', // ALL | BASICOS | LINEA
    tallaFilter = ALL_FILTER,
    searchQuery = '',
  } = filters;

  const q = String(searchQuery || '').trim().toLowerCase();

  // Enriquecer tiendas que tienen datos de producto con geografía y clima
  const loadedStoreIds = Object.keys(productStoresData || {});
  const catalogById = new Map((catalogStores || []).map((s) => [s.id, s]));

  const allLoadedStores = loadedStoreIds
    .map((storeId) => {
      const cat = catalogById.get(storeId);
      const name = storeNames?.[storeId] || cat?.name || storeId;
      const leader = storeLeaders?.[storeId] || cat?.leader || 'Sin Líder';
      const canal = storeCanals?.[storeId] || cat?.canal || 'Q';
      const geo = resolveStoreGeography({ id: storeId, name });
      return {
        id: storeId,
        name,
        leader,
        leaderShort: getShortLeaderName(leader),
        canal,
        cityName: geo.cityName,
        regionName: geo.regionName,
        climate: geo.climate,
        climateLabel: geo.climateLabel,
        climateShort: geo.climateShort,
        isVirtual: geo.isVirtual,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  // Recolectar catálogos dinámicos de filtros (líneas, tallas, líderes, climas)
  const allLinesSet = new Set();
  const allTallasSet = new Set();
  allLoadedStores.forEach((st) => {
    const tuples = productStoresData[st.id] || [];
    for (let i = 0; i < tuples.length; i++) {
      const t = tuples[i];
      if (t[IDX_DESC]) allLinesSet.add(t[IDX_DESC]);
      if (t[IDX_TALLA]) allTallasSet.add(t[IDX_TALLA]);
    }
  });

  // Tiendas filtradas por alcance comercial + clima
  const filteredStores = allLoadedStores.filter((st) => {
    if (!matchesMultiFilter(leaderFilter, st.leader)) return false;
    if (!matchesCanalFilter(st.canal, canalFilter)) return false;
    if (!matchesMultiFilter(storeFilter, st.id)) return false;
    if (!matchesMultiFilter(climateFilter, st.climate)) return false;
    return true;
  });

  const totalsBucket = createMetricBucket({ label: 'Total Alcance' });
  const byLineMap = new Map();
  const byGenderMap = new Map();
  const byClimateMap = new Map();
  const byStoreMap = new Map();
  const byRefMap = new Map();

  // Estructuras para alertas accionables y sugeridos de traslado
  const rawShortageCandidates = [];
  const rawOverstockCandidates = [];
  const itemStoreMatrix = new Map(); // itemKey -> { meta, donors: [], receivers: [] }

  filteredStores.forEach((st) => {
    const tuples = productStoresData[st.id] || [];
    let storeBucket = null;

    for (let i = 0; i < tuples.length; i++) {
      const t = tuples[i];
      const gen = t[IDX_GEN] || 'U';
      const lineaCode = String(t[IDX_LINEA] || '');
      const ref2 = String(t[IDX_REF2] || lineaCode);
      const descLinea = String(t[IDX_DESC] || 'Sin Línea');
      const talla = t[IDX_TALLA] ? String(t[IDX_TALLA]) : '';
      const basic = isBasicReference(lineaCode, ref2);

      if (genderFilter !== 'ALL' && gen !== genderFilter) continue;
      if (!matchesMultiFilter(lineFilter, descLinea)) continue;
      if (itemTypeFilter === 'BASICOS' && !basic) continue;
      if (itemTypeFilter === 'LINEA' && basic) continue;
      if (allTallasSet.size > 0 && isFilterActive(tallaFilter) && !matchesMultiFilter(tallaFilter, talla)) {
        continue;
      }

      if (q) {
        const hay = `${descLinea} ${ref2} ${lineaCode} ${st.name} ${st.id} ${st.cityName} ${st.climateLabel} ${talla}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      accumulateTupleIntoBucket(totalsBucket, t);

      if (!storeBucket) {
        storeBucket = createMetricBucket({
          id: st.id,
          name: st.name,
          leader: st.leader,
          leaderShort: st.leaderShort,
          canal: st.canal,
          cityName: st.cityName,
          regionName: st.regionName,
          climate: st.climate,
          climateLabel: st.climateLabel,
          climateShort: st.climateShort,
        });
        byStoreMap.set(st.id, storeBucket);
      }
      accumulateTupleIntoBucket(storeBucket, t);

      // Por Línea
      if (!byLineMap.has(descLinea)) {
        byLineMap.set(
          descLinea,
          createMetricBucket({
            id: descLinea,
            name: descLinea,
            lineaCode,
            storesSet: new Set(),
            climatesSales: { CALIDO: 0, TEMPLADO: 0, FRIO: 0, DIGITAL: 0 },
          })
        );
      }
      const lineB = byLineMap.get(descLinea);
      accumulateTupleIntoBucket(lineB, t);
      lineB.storesSet.add(st.id);
      lineB.climatesSales[st.climate] =
        (lineB.climatesSales[st.climate] || 0) + (Number(t[IDX_SALES]) || 0);

      // Por Género
      if (!byGenderMap.has(gen)) {
        byGenderMap.set(
          gen,
          createMetricBucket({ id: gen, name: getGenderLabel(gen) })
        );
      }
      accumulateTupleIntoBucket(byGenderMap.get(gen), t);

      // Por Clima
      if (!byClimateMap.has(st.climate)) {
        const cInfo = CLIMATE_INFO[st.climate] || CLIMATE_INFO.TEMPLADO;
        byClimateMap.set(
          st.climate,
          createMetricBucket({
            id: st.climate,
            name: cInfo.label,
            shortLabel: cInfo.shortLabel,
            tempRange: cInfo.tempRange,
            accent: cInfo.accent,
            storesSet: new Set(),
          })
        );
      }
      const climB = byClimateMap.get(st.climate);
      accumulateTupleIntoBucket(climB, t);
      climB.storesSet.add(st.id);

      // Por Referencia / Línea + Género (+ Talla si existe)
      const refKey = `${gen}|${descLinea}|${ref2}|${talla}`;
      if (!byRefMap.has(refKey)) {
        byRefMap.set(
          refKey,
          createMetricBucket({
            id: refKey,
            gender: gen,
            genderLabel: getGenderLabel(gen),
            lineaCode,
            ref2,
            descLinea,
            talla,
            isBasic: basic,
            storesSet: new Set(),
          })
        );
      }
      const refB = byRefMap.get(refKey);
      accumulateTupleIntoBucket(refB, t);
      refB.storesSet.add(st.id);

      // Evaluar alertas a nivel Tienda + Producto con contexto climático
      const ppto = Number(t[IDX_PPTO]) || 0;
      const sales = Number(t[IDX_SALES]) || 0;
      const units = Number(t[IDX_UND]) || 0;
      const policyStock = Number(t[IDX_POLICY]) || 0;
      const stock = Number(t[IDX_STOCK]) || 0;
      const rel = getClimateLineRelevance(st.climate, descLinea);
      const estUnitPrice =
        units > 0 && sales > 0
          ? sales / units
          : (Number(t[IDX_PPTO_UND]) || 0) > 0 && ppto > 0
          ? ppto / Number(t[IDX_PPTO_UND])
          : 75000;

      // 1) Quiebre / Reposición Urgente
      if (policyStock >= 4 && stock < policyStock * 0.65 && (ppto > 0 || sales > 0 || units > 0 || policyStock >= 10)) {
        const missingUnits = Math.max(1, Math.round(policyStock - Math.max(0, stock)));
        const covPct = (Math.max(0, stock) / policyStock) * 100;
        const stItem =
          units + Math.max(0, stock) > 0 && units > 0
            ? (units / (units + Math.max(0, stock))) * 100
            : 0;
        const salesAtRisk = missingUnits * estUnitPrice * (stItem > 0 ? Math.min(1, stItem / 55) : 0.55);
        const climateBoost = rel.isPriority ? 1.65 : rel.isLowAffinity ? 0.55 : 1.0;
        const zeroBoost = stock <= 0 ? 1.35 : 1.0;

        rawShortageCandidates.push({
          key: `${st.id}|${refKey}`,
          storeId: st.id,
          storeName: st.name,
          leader: st.leader,
          leaderShort: st.leaderShort,
          cityName: st.cityName,
          climate: st.climate,
          climateLabel: st.climateLabel,
          climateShort: st.climateShort,
          gender: gen,
          genderLabel: getGenderLabel(gen),
          lineaCode,
          ref2,
          descLinea,
          talla,
          isBasic: basic,
          stock,
          policyStock,
          missingUnits,
          policyCoveragePct: covPct,
          units,
          sales,
          ppto,
          sellThrough: stItem,
          estUnitPrice,
          salesAtRisk,
          isClimatePriority: rel.isPriority,
          climateReason: rel.salesReason,
          severity: stock <= 0 ? 'CRITICO' : covPct < 35 ? 'ALTO' : 'MEDIO',
          priorityScore: salesAtRisk * climateBoost * zeroBoost,
        });
      }

      // 2) Sobrestock / Lento Movimiento
      const itemMonthsInv = units > 0 ? Math.max(0, stock) / units : stock > 0 ? 12 : 0;
      const itemST =
        units + Math.max(0, stock) > 0 && units > 0
          ? (units / (units + Math.max(0, stock))) * 100
          : 0;

      if (
        stock >= 15 &&
        ((policyStock > 0 && stock / policyStock >= 1.55) ||
          (itemMonthsInv >= 6 && itemST < 20))
      ) {
        const targetCap = Math.max(policyStock, units * 2);
        const excessUnits = Math.max(0, Math.round(stock - targetCap));
        if (excessUnits >= 5) {
          const capitalTied = excessUnits * estUnitPrice;
          const climateMismatchBoost = rel.isLowAffinity ? 1.5 : 1.0;
          rawOverstockCandidates.push({
            key: `${st.id}|${refKey}`,
            storeId: st.id,
            storeName: st.name,
            leader: st.leader,
            leaderShort: st.leaderShort,
            cityName: st.cityName,
            climate: st.climate,
            climateLabel: st.climateLabel,
            climateShort: st.climateShort,
            gender: gen,
            genderLabel: getGenderLabel(gen),
            lineaCode,
            ref2,
            descLinea,
            talla,
            isBasic: basic,
            stock,
            policyStock,
            excessUnits,
            policyCoveragePct: policyStock > 0 ? (stock / policyStock) * 100 : null,
            units,
            sales,
            sellThrough: itemST,
            monthsInv: itemMonthsInv,
            capitalTied,
            isClimateMismatch: rel.isLowAffinity,
            climateReason: rel.isLowAffinity
              ? `Baja afinidad en ${st.climateLabel.toLowerCase()} (candidata a trasladar a clima afín)`
              : `Excede política (${policyStock > 0 ? Math.round((stock / policyStock) * 100) + '%' : 'sin política'}) con baja rotación`,
            priorityScore: capitalTied * climateMismatchBoost,
          });
        }
      }

      // 3) Matriz para sugeridos de traslado entre tiendas (solo físicas, mismo producto)
      if (!st.isVirtual) {
        const excessForTransfer =
          policyStock > 0 && stock > policyStock * 1.35
            ? Math.floor(stock - policyStock * 1.15)
            : policyStock === 0 && stock >= 20 && itemST < 15
            ? Math.floor(stock * 0.45)
            : 0;
        const needForTransfer =
          policyStock >= 4 && stock < policyStock * 0.65 && (ppto > 0 || units > 0 || sales > 0)
            ? Math.ceil(policyStock - Math.max(0, stock))
            : 0;

        if (excessForTransfer >= 4 || needForTransfer >= 4) {
          if (!itemStoreMatrix.has(refKey)) {
            itemStoreMatrix.set(refKey, {
              gender: gen,
              genderLabel: getGenderLabel(gen),
              lineaCode,
              ref2,
              descLinea,
              talla,
              isBasic: basic,
              donors: [],
              receivers: [],
            });
          }
          const entry = itemStoreMatrix.get(refKey);
          if (excessForTransfer >= 4) {
            entry.donors.push({
              store: st,
              available: excessForTransfer,
              stock,
              policyStock,
              sellThrough: itemST,
              isLowAffinity: rel.isLowAffinity,
              estUnitPrice,
            });
          }
          if (needForTransfer >= 4) {
            entry.receivers.push({
              store: st,
              needed: needForTransfer,
              stock,
              policyStock,
              sellThrough: itemST,
              isPriority: rel.isPriority,
              climateReason: rel.salesReason,
              estUnitPrice,
            });
          }
        }
      }
    }
  });

  const totals = finalizeMetricBucket(totalsBucket, totalsBucket.sales, totalsBucket.stock);

  const byLine = Array.from(byLineMap.values())
    .map((b) => {
      const fin = finalizeMetricBucket(b, totals.sales, totals.stock);
      // Clima dominante en ventas para esta línea dentro del alcance
      const dominantClimate = Object.entries(b.climatesSales || {}).sort(
        (a, c) => c[1] - a[1]
      )[0]?.[0] || 'TEMPLADO';
      return {
        ...fin,
        storesCount: b.storesSet.size,
        dominantClimate,
      };
    })
    .sort((a, b) => b.sales - a.sales || b.stock - a.stock);

  const byGender = Array.from(byGenderMap.values())
    .map((b) => finalizeMetricBucket(b, totals.sales, totals.stock))
    .sort((a, b) => b.sales - a.sales);

  const byClimate = Array.from(byClimateMap.values())
    .map((b) => ({
      ...finalizeMetricBucket(b, totals.sales, totals.stock),
      storesCount: b.storesSet.size,
    }))
    .sort((a, b) => b.sales - a.sales);

  const byStore = Array.from(byStoreMap.values())
    .map((b) => finalizeMetricBucket(b, totals.sales, totals.stock))
    .sort((a, b) => b.sales - a.sales || b.stock - a.stock);

  const byReference = Array.from(byRefMap.values())
    .map((b) => ({
      ...finalizeMetricBucket(b, totals.sales, totals.stock),
      storesCount: b.storesSet.size,
    }))
    .sort((a, b) => b.sales - a.sales || b.stock - a.stock);

  // Consolidar alertas de quiebre por Línea + Clima (ideal para correos al área de producto y decisiones rápidas)
  const shortageByLineClimateMap = new Map();
  rawShortageCandidates.forEach((item) => {
    const k = `${item.descLinea}|${item.climate}`;
    if (!shortageByLineClimateMap.has(k)) {
      shortageByLineClimateMap.set(k, {
        key: k,
        descLinea: item.descLinea,
        climate: item.climate,
        climateLabel: item.climateLabel,
        climateShort: item.climateShort,
        isClimatePriority: item.isClimatePriority,
        climateReason: item.climateReason,
        affectedStores: new Set(),
        zeroStockStores: new Set(),
        missingUnits: 0,
        stock: 0,
        policyStock: 0,
        sales: 0,
        ppto: 0,
        units: 0,
        salesAtRisk: 0,
        priorityScore: 0,
        topStores: [],
      });
    }
    const g = shortageByLineClimateMap.get(k);
    g.affectedStores.add(item.storeId);
    if (item.stock <= 0) g.zeroStockStores.add(item.storeId);
    g.missingUnits += item.missingUnits;
    g.stock += Math.max(0, item.stock);
    g.policyStock += item.policyStock;
    g.sales += item.sales;
    g.ppto += item.ppto;
    g.units += item.units;
    g.salesAtRisk += item.salesAtRisk;
    g.priorityScore += item.priorityScore;
    g.topStores.push({
      storeId: item.storeId,
      storeName: item.storeName,
      missingUnits: item.missingUnits,
      stock: item.stock,
      policyStock: item.policyStock,
      ref2: item.ref2,
      genderLabel: item.genderLabel,
    });
  });

  const shortageSummaryByLineClimate = Array.from(shortageByLineClimateMap.values())
    .map((g) => ({
      ...g,
      affectedStoresCount: g.affectedStores.size,
      zeroStockStoresCount: g.zeroStockStores.size,
      policyCoveragePct: g.policyStock > 0 ? (g.stock / g.policyStock) * 100 : 0,
      sellThrough:
        g.units + g.stock > 0 && g.units > 0 ? (g.units / (g.units + g.stock)) * 100 : 0,
      topStores: g.topStores
        .sort((a, b) => b.missingUnits - a.missingUnits)
        .slice(0, 5),
    }))
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const shortageAlerts = rawShortageCandidates
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 120);

  const overstockAlerts = rawOverstockCandidates
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 120);

  // Estrellas del portafolio
  const starLines = byLine
    .filter(
      (l) =>
        l.sales > 0 &&
        l.sellThrough >= 42 &&
        (l.compliance >= 92 || (l.varSalesYoY !== null && l.varSalesYoY >= 5))
    )
    .sort((a, b) => b.sellThrough * b.sales - a.sellThrough * a.sales)
    .slice(0, 12);

  // Alertas de Margen / Rentabilidad
  const marginAlerts = byLine
    .filter(
      (l) =>
        l.sales > 0 &&
        l.marginPct !== null &&
        ((l.varMarginPP !== null && l.varMarginPP <= -1.8) || l.marginPct < 36)
    )
    .sort((a, b) => {
      const dropA = a.varMarginPP !== null ? a.varMarginPP : a.marginPct - 40;
      const dropB = b.varMarginPP !== null ? b.varMarginPP : b.marginPct - 40;
      return dropA - dropB;
    })
    .slice(0, 15);

  // Sugeridos de Traslados entre Tiendas (emparejando donantes -> receptores del mismo ítem)
  const transferSuggestions = [];
  itemStoreMatrix.forEach((entry) => {
    if (entry.donors.length === 0 || entry.receivers.length === 0) return;

    const donors = entry.donors
      .map((d) => ({ ...d, remaining: d.available }))
      .sort((a, b) => (b.isLowAffinity ? 1 : 0) - (a.isLowAffinity ? 1 : 0) || b.available - a.available);

    const receivers = entry.receivers
      .map((r) => ({ ...r, remaining: r.needed }))
      .sort((a, b) => (b.isPriority ? 1 : 0) - (a.isPriority ? 1 : 0) || b.needed - a.needed);

    receivers.forEach((rec) => {
      if (rec.remaining < 4) return;
      // Ordenar donantes por cercanía logística y afinidad climática
      const rankedDonors = donors
        .filter((d) => d.remaining >= 4 && d.store.id !== rec.store.id)
        .sort((a, b) => {
          const score = (d) =>
            (d.store.cityName === rec.store.cityName ? 50 : 0) +
            (d.store.leader === rec.store.leader ? 30 : 0) +
            (d.isLowAffinity && rec.isPriority ? 25 : 0) +
            (d.store.climate === rec.store.climate ? 10 : 0) +
            Math.min(20, d.remaining / 5);
          return score(b) - score(a);
        });

      for (const don of rankedDonors) {
        if (rec.remaining < 4) break;
        const moveQty = Math.min(don.remaining, rec.remaining);
        if (moveQty < 4) continue;
        don.remaining -= moveQty;
        rec.remaining -= moveQty;

        const sameCity = don.store.cityName === rec.store.cityName;
        const sameZone = don.store.leader === rec.store.leader;
        const climateBoostText =
          don.isLowAffinity && rec.isPriority
            ? `Reubicación climática ideal: sale de ${don.store.climateShort} hacia ${rec.store.climateShort}`
            : rec.isPriority
            ? `Prioridad en ${rec.store.climateLabel}: ${rec.climateReason}`
            : sameCity
            ? `Misma ciudad (${rec.store.cityName}) · traslado rápido`
            : sameZone
            ? `Misma zona (${rec.store.leaderShort})`
            : `Nivelación entre zonas (${don.store.cityName} -> ${rec.store.cityName})`;

        transferSuggestions.push({
          id: `${don.store.id}->${rec.store.id}|${entry.descLinea}|${entry.ref2}|${entry.talla}`,
          fromStoreId: don.store.id,
          fromStoreName: don.store.name,
          fromCity: don.store.cityName,
          fromLeaderShort: don.store.leaderShort,
          fromClimate: don.store.climate,
          fromClimateShort: don.store.climateShort,
          fromStock: don.stock,
          fromPolicy: don.policyStock,
          toStoreId: rec.store.id,
          toStoreName: rec.store.name,
          toCity: rec.store.cityName,
          toLeaderShort: rec.store.leaderShort,
          toClimate: rec.store.climate,
          toClimateShort: rec.store.climateShort,
          toStock: rec.stock,
          toPolicy: rec.policyStock,
          descLinea: entry.descLinea,
          ref2: entry.ref2,
          genderLabel: entry.genderLabel,
          talla: entry.talla,
          isBasic: entry.isBasic,
          unitsToMove: moveQty,
          estimatedValue: moveQty * (rec.estUnitPrice || don.estUnitPrice || 75000),
          sameCity,
          sameZone,
          isClimatePriority: rec.isPriority,
          reason: climateBoostText,
        });
      }
    });
  });

  transferSuggestions.sort(
    (a, b) =>
      (b.isClimatePriority ? 1 : 0) - (a.isClimatePriority ? 1 : 0) ||
      (b.sameCity ? 1 : 0) - (a.sameCity ? 1 : 0) ||
      (b.sameZone ? 1 : 0) - (a.sameZone ? 1 : 0) ||
      b.estimatedValue - a.estimatedValue
  );

  // Recomendaciones ejecutivas automáticas (bullets de alto impacto)
  const recommendations = [];
  const topClimateShortage = shortageSummaryByLineClimate.find((x) => x.isClimatePriority) || shortageSummaryByLineClimate[0];
  if (topClimateShortage) {
    recommendations.push({
      tone: 'danger',
      title: `Priorizar reposición de ${topClimateShortage.descLinea} en ${topClimateShortage.climateLabel}`,
      detail: `${topClimateShortage.affectedStoresCount} tienda(s) están por debajo de su política (cobertura ${topClimateShortage.policyCoveragePct.toFixed(0)}%, faltan ${fmtInt(topClimateShortage.missingUnits)} unds). Es ${topClimateShortage.climateReason}; venta en riesgo aprox. ${fmtMillions(topClimateShortage.salesAtRisk)}.`,
    });
  }

  if (transferSuggestions.length > 0) {
    const topUnits = transferSuggestions
      .slice(0, 20)
      .reduce((s, t) => s + t.unitsToMove, 0);
    const topVal = transferSuggestions
      .slice(0, 20)
      .reduce((s, t) => s + t.estimatedValue, 0);
    recommendations.push({
      tone: 'info',
      title: `Activar traslados internos antes de pedir nueva producción`,
      detail: `Se detectaron ${transferSuggestions.length} cruces entre tiendas con excedente y tiendas en quiebre. Los 20 prioritarios mueven ${fmtInt(topUnits)} unds (potencial de venta ${fmtMillions(topVal)}).`,
    });
  }

  if (overstockAlerts.length > 0) {
    const topOver = overstockAlerts[0];
    recommendations.push({
      tone: 'warning',
      title: `Evacuar sobrestock en ${topOver.descLinea} (${topOver.storeName})`,
      detail: `Tiene ${fmtInt(topOver.stock)} unds frente a política de ${fmtInt(topOver.policyStock)} (${topOver.monthsInv.toFixed(1)} meses inv. · Sell-Through ${topOver.sellThrough.toFixed(0)}%). ${topOver.climateReason}.`,
    });
  }

  if (starLines.length > 0) {
    const topStar = starLines[0];
    recommendations.push({
      tone: 'success',
      title: `Proteger inventario de la línea estrella: ${topStar.name}`,
      detail: `Logra Sell-Through del ${topStar.sellThrough.toFixed(1)}% con cumplimiento de ${topStar.compliance.toFixed(1)}% y margen de ${topStar.marginPct !== null ? topStar.marginPct.toFixed(1) + '%' : 'N/A'}. Mantener curva completa para sostener el ritmo.`,
    });
  }

  if (marginAlerts.length > 0) {
    const topMarg = marginAlerts[0];
    recommendations.push({
      tone: 'purple',
      title: `Revisar descuento/precio en ${topMarg.name}`,
      detail: `Rentabilidad en ${topMarg.marginPct?.toFixed(1)}%${topMarg.varMarginPP !== null ? ` (${topMarg.varMarginPP >= 0 ? '+' : ''}${topMarg.varMarginPP.toFixed(1)} pp vs año anterior)` : ''}. Validar si la estrategia promocional está erosionando margen.`,
    });
  }

  return {
    hasData: allLoadedStores.length > 0,
    hasTallas: allTallasSet.size > 0,
    availableLines: Array.from(allLinesSet).sort((a, b) => a.localeCompare(b, 'es')),
    availableTallas: Array.from(allTallasSet).sort((a, b) => a.localeCompare(b, 'es')),
    availableLeaders: Array.from(new Set(allLoadedStores.map((s) => s.leader))).sort((a, b) =>
      a.localeCompare(b, 'es')
    ),
    allLoadedStores,
    filteredStores,
    totals,
    byLine,
    byGender,
    byClimate,
    byStore,
    byReference,
    shortageAlerts,
    shortageSummaryByLineClimate,
    overstockAlerts,
    starLines,
    marginAlerts,
    transferSuggestions: transferSuggestions.slice(0, 80),
    recommendations,
    counts: {
      loadedStores: allLoadedStores.length,
      filteredStores: filteredStores.length,
      shortageItems: rawShortageCandidates.length,
      overstockItems: rawOverstockCandidates.length,
      transfers: transferSuggestions.length,
      stars: starLines.length,
      marginAlerts: marginAlerts.length,
    },
  };
}

// ============================================================================
// GENERADOR DE CORREOS PREDETERMINADOS AL ÁREA DE PRODUCTO (DINÁMICO POR FILTROS)
// ============================================================================

export function buildProductAreaEmail({
  analytics,
  scopeTitle = 'Red Nacional Quest',
  filterSummary = 'Todos los filtros activos',
  periodLabel = '',
  focusMode = 'completo', // 'completo' | 'quiebres' | 'sobrestock'
  senderName = 'Equipo Comercial Quest',
}) {
  if (!analytics || !analytics.hasData) {
    return {
      subject: `Gestión de Producto e Inventario · ${scopeTitle}`,
      body: 'Aún no hay datos de producto cargados para generar la solicitud.',
      mailtoUrl: '',
      whatsappText: '',
    };
  }

  const {
    totals,
    byStore,
    byClimate,
    shortageSummaryByLineClimate,
    shortageAlerts,
    overstockAlerts,
    transferSuggestions,
    marginAlerts,
  } = analytics;

  const isSingleStore = byStore.length === 1;
  const singleStore = isSingleStore ? byStore[0] : null;

  const focusTag =
    focusMode === 'quiebres'
      ? 'Reposición Urgente y Quiebres de Inventario'
      : focusMode === 'sobrestock'
      ? 'Plan de Evacuación de Sobrestock y Traslados'
      : 'Necesidades de Producto, Reposición y Gestión de Inventario 360°';

  const subject = `${focusTag} · ${scopeTitle}${periodLabel ? ` · ${periodLabel}` : ''}`;

  const lines = [];
  lines.push('Hola equipo de Producto y Planeación de Inventario,');
  lines.push('');
  lines.push(
    `Compartimos el diagnóstico actualizado de inventario y necesidades prioritarias para ${scopeTitle}${
      periodLabel ? ` (${periodLabel})` : ''
    }, construido con base en el comportamiento de venta, rotación (Sell-Through), política de stock y clima de cada tienda.`
  );

  if (isSingleStore && singleStore) {
    lines.push(
      `Perfil de la tienda: ${singleStore.name} · Ciudad: ${singleStore.cityName} · ${singleStore.climateLabel} · Zona: ${singleStore.leaderShort}.`
    );
  } else {
    const climateBreakdown = byClimate
      .map((c) => `${c.shortLabel}: ${c.storesCount} tda(s)`)
      .join(' | ');
    lines.push(
      `Alcance analizado: ${filterSummary} (${byStore.length} tiendas · ${climateBreakdown}).`
    );
  }

  lines.push('');
  lines.push('1. RESUMEN EJECUTIVO DEL INVENTARIO Y VENTA');
  lines.push(
    `- Venta vs Presupuesto: ${fmtMillions(totals.sales)} vs ${fmtMillions(totals.ppto)} (${totals.compliance.toFixed(1)}% cumplimiento${
      totals.varSalesYoY !== null
        ? ` | ${totals.varSalesYoY >= 0 ? '+' : ''}${totals.varSalesYoY.toFixed(1)}% vs año anterior`
        : ''
    }).`
  );
  lines.push(
    `- Rotación (Sell-Through): ${totals.sellThrough.toFixed(1)}% (${fmtInt(totals.units)} unds vendidas | ${fmtInt(totals.stock)} unds en stock | ${totals.monthsInv.toFixed(1)} meses de inventario).`
  );
  lines.push(
    `- Cobertura frente a Política de Stock: ${
      totals.policyCoveragePct !== null ? `${totals.policyCoveragePct.toFixed(1)}%` : 'N/A'
    } (Stock actual ${fmtInt(totals.stock)} vs Política ${fmtInt(totals.policyStock)} unds; brecha de ${
      totals.stockGap >= 0 ? '+' : ''
    }${fmtInt(totals.stockGap)} unds).`
  );
  if (totals.marginPct !== null) {
    lines.push(
      `- Rentabilidad promedio: ${totals.marginPct.toFixed(1)}%${
        totals.varMarginPP !== null
          ? ` (${totals.varMarginPP >= 0 ? '+' : ''}${totals.varMarginPP.toFixed(1)} pp vs año anterior)`
          : ''
      } | Precio promedio: $${fmtInt(Math.round(totals.avgPrice))}.`
    );
  }

  // SECCIÓN DE QUIEBRES Y REPOSICIÓN CON CONTEXTO DE CLIMA
  if (focusMode === 'completo' || focusMode === 'quiebres') {
    lines.push('');
    lines.push('2. NECESIDADES PRIORITARIAS DE REPOSICIÓN Y SU IMPORTANCIA PARA LA VENTA');

    if (shortageSummaryByLineClimate.length === 0) {
      lines.push(
        '- No se registran quiebres críticos por debajo del 65% de la política de stock en este alcance.'
      );
    } else {
      const topGroups = shortageSummaryByLineClimate.slice(0, 6);
      topGroups.forEach((g, idx) => {
        const priorityTag = g.isClimatePriority
          ? ` [PRIORIDAD CLIMA ${g.climateShort.toUpperCase()}]`
          : '';
        lines.push(
          `${idx + 1}) ${g.descLinea.toUpperCase()} · ${g.climateLabel}${priorityTag}:`
        );
        lines.push(
          `   - Importancia comercial: En ${g.climateLabel.toLowerCase()} es ${g.climateReason}. Su Sell-Through actual es del ${g.sellThrough.toFixed(0)}%.`
        );
        lines.push(
          `   - Necesidad exacta: Cobertura al ${g.policyCoveragePct.toFixed(0)}% de la política (Stock ${fmtInt(g.stock)} vs Política ${fmtInt(g.policyStock)} unds). Faltan ${fmtInt(g.missingUnits)} unds en ${g.affectedStoresCount} tienda(s)${g.zeroStockStoresCount > 0 ? ` (${g.zeroStockStoresCount} en stock 0)` : ''}.`
        );
        lines.push(
          `   - Impacto estimado en venta si no se repone: ${fmtMillions(g.salesAtRisk)}.`
        );
        if (!isSingleStore && g.topStores.length > 0) {
          const storeList = g.topStores
            .slice(0, 3)
            .map(
              (s) =>
                `${s.storeName} (faltan ${fmtInt(s.missingUnits)} unds; stock ${fmtInt(s.stock)}/${fmtInt(s.policyStock)})`
            )
            .join('; ');
          lines.push(`   - Tiendas más críticas: ${storeList}.`);
        }
      });

      // Si es 1 sola tienda, detallar las referencias exactas en quiebre
      if (isSingleStore && shortageAlerts.length > 0) {
        lines.push('');
        lines.push('   Detalle de referencias/líneas prioritarias en esta tienda:');
        shortageAlerts.slice(0, 8).forEach((a) => {
          lines.push(
            `   • ${a.descLinea} (${a.genderLabel}${a.isBasic ? ` · Ref ${a.ref2}` : ''}): Stock ${fmtInt(a.stock)} vs Política ${fmtInt(a.policyStock)} -> Solicitar +${fmtInt(a.missingUnits)} unds${a.isClimatePriority ? ` (${a.climateReason})` : ''}.`
          );
        });
      }
    }
  }

  // SECCIÓN DE SOBRESTOCK Y TRASLADOS
  if (focusMode === 'completo' || focusMode === 'sobrestock') {
    lines.push('');
    lines.push(
      focusMode === 'sobrestock'
        ? '2. SOBRESTOCK DETECTADO Y OPORTUNIDADES DE EVACUACIÓN / TRASLADO'
        : '3. OPORTUNIDADES DE TRASLADO Y EVACUACIÓN DE SOBRESTOCK'
    );

    if (transferSuggestions.length > 0) {
      lines.push('   Traslados sugeridos entre tiendas (para cubrir quiebres de forma inmediata):');
      transferSuggestions.slice(0, 6).forEach((tr, idx) => {
        lines.push(
          `   ${idx + 1}) ${tr.descLinea}${tr.isBasic ? ` (Ref ${tr.ref2})` : ''} (${tr.genderLabel}): Mover ${fmtInt(tr.unitsToMove)} unds desde ${tr.fromStoreName} [${tr.fromClimateShort}] hacia ${tr.toStoreName} [${tr.toClimateShort}] — ${tr.reason}.`
        );
      });
    }

    if (overstockAlerts.length > 0) {
      lines.push('   Focos de sobrestock / baja rotación a revisar (evacuación o redistribución):');
      overstockAlerts.slice(0, 5).forEach((ov) => {
        lines.push(
          `   • ${ov.descLinea} en ${ov.storeName} (${ov.climateShort}): Stock ${fmtInt(ov.stock)} vs Política ${fmtInt(ov.policyStock)} (+${fmtInt(ov.excessUnits)} unds excedentes · ${ov.monthsInv.toFixed(1)} meses inv. · ST ${ov.sellThrough.toFixed(0)}%). ${ov.climateReason}.`
        );
      });
    } else if (transferSuggestions.length === 0) {
      lines.push('- No se detectan alertas críticas de sobrestock en el alcance seleccionado.');
    }
  }

  // SECCIÓN DE RENTABILIDAD (solo en modo completo si hay alertas)
  if (focusMode === 'completo' && marginAlerts.length > 0) {
    lines.push('');
    lines.push('4. ALERTAS DE RENTABILIDAD Y PRECIO PROMEDIO');
    marginAlerts.slice(0, 4).forEach((m) => {
      lines.push(
        `- ${m.name}: Rentabilidad en ${m.marginPct?.toFixed(1)}%${
          m.varMarginPP !== null
            ? ` (${m.varMarginPP >= 0 ? '+' : ''}${m.varMarginPP.toFixed(1)} pp vs año anterior)`
            : ''
        } | Venta ${fmtMillions(m.sales)}. Revisar nivel de descuento o mezcla de producto.`
      );
    });
  }

  lines.push('');
  lines.push('SOLICITUD CONCRETA AL ÁREA DE PRODUCTO:');
  if (focusMode === 'sobrestock') {
    lines.push(
      'Agradecemos validar la autorización de los traslados propuestos y definir acción comercial para evacuar el inventario con mayor antigüedad o baja afinidad climática.'
    );
  } else {
    lines.push(
      'Agradecemos priorizar el despacho de las unidades faltantes en las categorías estratégicas por clima (y confirmar disponibilidad de curva de tallas / traslados sugeridos) para proteger el cumplimiento del presupuesto.'
    );
  }
  lines.push('');
  lines.push('Quedamos atentos a su confirmación y fechas estimadas de despacho.');
  lines.push(`Cordialmente,\n${senderName}`);

  const body = lines.join('\n');

  // Enlace mailto: recortando si excede límites de clientes de correo (~1850 chars)
  const mailtoBody =
    body.length > 1800
      ? `${body.slice(0, 1720)}\n\n[...Usa el botón "Copiar correo completo" en el tablero para pegar el detalle total sin recortes.]`
      : body;
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    mailtoBody
  )}`;

  // Versión compacta lista para WhatsApp
  const waLines = [
    `*📦 GESTIÓN DE PRODUCTO · ${scopeTitle.toUpperCase()}*`,
    periodLabel ? `📅 Periodo: ${periodLabel}` : '',
    `💰 Venta: *${fmtMillions(totals.sales)}* (${totals.compliance.toFixed(1)}% ppto) | 🔄 Sell-Through: *${totals.sellThrough.toFixed(1)}%*`,
    `📊 Stock: *${fmtInt(totals.stock)}* vs Política *${fmtInt(totals.policyStock)}* (${totals.policyCoveragePct !== null ? totals.policyCoveragePct.toFixed(0) + '%' : 'N/A'})`,
    '',
  ].filter(Boolean);

  if (shortageSummaryByLineClimate.length > 0 && focusMode !== 'sobrestock') {
    waLines.push('*🔴 PRIORIDAD REPOSICIÓN (POR CLIMA):*');
    shortageSummaryByLineClimate.slice(0, 4).forEach((g) => {
      waLines.push(
        `• *${g.descLinea}* (${g.climateShort}): faltan *${fmtInt(g.missingUnits)} unds* en ${g.affectedStoresCount} tda(s) | Cob. ${g.policyCoveragePct.toFixed(0)}% | Riesgo ${fmtMillions(g.salesAtRisk)}`
      );
    });
    waLines.push('');
  }

  if (transferSuggestions.length > 0) {
    waLines.push('*🔁 TRASLADOS SUGERIDOS (TOP 3):*');
    transferSuggestions.slice(0, 3).forEach((tr) => {
      waLines.push(
        `• *${tr.descLinea}*: mover *${fmtInt(tr.unitsToMove)} unds* de ${tr.fromStoreName} (${tr.fromClimateShort}) -> ${tr.toStoreName} (${tr.toClimateShort})`
      );
    });
  }

  return {
    subject,
    body,
    mailtoUrl,
    whatsappText: waLines.join('\n'),
  };
}
