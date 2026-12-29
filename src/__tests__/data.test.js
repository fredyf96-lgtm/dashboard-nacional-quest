import { describe, it, expect } from 'vitest';
import {
  STORES_CATALOG,
  normalizeStoreId,
  extractStoreCodeFromText,
  inferCanalFromCode,
  inferCiaFromCanal,
  matchesCanalFilter,
  normalizeWhatsAppPhone,
  buildWhatsAppUrl,
  getDaysInMonth,
  getColombiaHolidaysForMonth,
  getWeekDefinitions,
  parseExcelNumber,
  parseNationalPivotBudgetFromExcel,
  parseTrafficReportFromExcel,
  parseDailySalesReportFromExcel,
  parseBulkMatrixFromExcel,
  fmtCOP,
  fmtMillions,
  fmtThousandsK,
  fmtPct,
  fmtDec,
  fmtInt,
} from '../data';

describe('Normalización de tiendas y canales', () => {
  it('normaliza prefijos y rellena con ceros a 3 dígitos', () => {
    expect(normalizeStoreId('fq93')).toBe('FQ093');
    expect(normalizeStoreId('Fq 112')).toBe('FQ112');
    expect(normalizeStoreId('QST 508')).toBe('QST508');
    expect(normalizeStoreId('q 9')).toBe('Q009');
  });

  it('respeta IDs especiales y limpia IDs heredados erróneos', () => {
    expect(normalizeStoreId('604')).toBe('604');
    expect(normalizeStoreId('603-A')).toBe('603-A');
    expect(normalizeStoreId('TM-TULUA')).toBe('TM-TULUA');
    expect(normalizeStoreId('QST604')).toBe('604');
    expect(normalizeStoreId('QST888')).toBe('888');
  });

  it('infiere prefijo usando ciaHint cuando solo llega código numérico', () => {
    expect(normalizeStoreId('98', '2')).toBe('FQ098');
    expect(normalizeStoreId('129', '1')).toBe('Q129');
    expect(normalizeStoreId('508', '1')).toBe('QST508');
  });

  it('extrae códigos de tienda desde texto libre', () => {
    expect(extractStoreCodeFromText('FQ 93 - Centro Comercial')).toBe('FQ093');
    expect(extractStoreCodeFromText('QST-508 Cali')).toBe('QST508');
    expect(extractStoreCodeFromText('129 Unicentro', '1')).toBe('Q129');
  });

  it('infiere canal y compañía y filtra correctamente', () => {
    expect(inferCanalFromCode('620')).toBe('QST');
    expect(inferCanalFromCode('QST508')).toBe('QST');
    expect(inferCanalFromCode('FQ093')).toBe('FQ');
    expect(inferCanalFromCode('FT010')).toBe('FT');
    expect(inferCiaFromCanal('FQ')).toBe('2');
    expect(inferCiaFromCanal('Q')).toBe('1');

    const storeFQ = { id: 'FQ093', canal: 'FQ', cia: '2' };
    const storeQ = { id: 'Q129', canal: 'Q', cia: '1' };
    expect(matchesCanalFilter(storeFQ, 'ALL')).toBe(true);
    expect(matchesCanalFilter(storeFQ, 'CIA2')).toBe(true);
    expect(matchesCanalFilter(storeFQ, 'CIA1')).toBe(false);
    expect(matchesCanalFilter(storeQ, 'Q')).toBe(true);
  });
});

describe('WhatsApp y fechas / festivos de Colombia', () => {
  it('normaliza celulares colombianos agregando indicativo 57', () => {
    expect(normalizeWhatsAppPhone('300 123 4567')).toBe('573001234567');
    expect(normalizeWhatsAppPhone('+57 310-555-1122')).toBe('573105551122');
    expect(normalizeWhatsAppPhone('')).toBe('');
  });

  it('construye enlaces wa.me válidos con texto codificado', () => {
    expect(buildWhatsAppUrl('3001234567', 'Hola Quest')).toBe(
      'https://wa.me/573001234567?text=Hola%20Quest'
    );
    expect(buildWhatsAppUrl('', 'Resumen')).toBe('https://wa.me/?text=Resumen');
  });

  it('calcula días del mes y festivos oficiales de Colombia', () => {
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 12)).toBe(31);

    const dec2026 = getColombiaHolidaysForMonth(2026, 12);
    expect(dec2026[8]).toBeTruthy();
    expect(dec2026[25]).toBeTruthy();

    const weeks = getWeekDefinitions(2026, 12);
    expect(weeks.length).toBeGreaterThanOrEqual(4);
    expect(weeks[0].start).toBe(1);
    expect(weeks[weeks.length - 1].end).toBe(31);
  });
});

describe('parseExcelNumber (formato numérico colombiano)', () => {
  it('interpreta moneda, puntos de miles, comas decimales y negativos', () => {
    expect(parseExcelNumber('$ 2.012.960')).toBe(2012960);
    expect(parseExcelNumber('15.300')).toBe(15300);
    expect(parseExcelNumber('167605,17')).toBeCloseTo(167605.17, 2);
    expect(parseExcelNumber('2,12')).toBeCloseTo(2.12, 2);
    expect(parseExcelNumber('1.234.567,89')).toBeCloseTo(1234567.89, 2);
    expect(parseExcelNumber('1,234,567.89')).toBeCloseTo(1234567.89, 2);
    expect(parseExcelNumber('($ 45.000)')).toBe(-45000);
    expect(parseExcelNumber('−$ 1.250.000')).toBe(-1250000);
    expect(parseExcelNumber('500.000-')).toBe(-500000);
    expect(parseExcelNumber('-12,5%')).toBeCloseTo(-12.5, 2);
    expect(parseExcelNumber('-')).toBe(0);
    expect(parseExcelNumber(null)).toBe(0);
  });
});

describe('Parsers de Excel', () => {
  const sampleStore = STORES_CATALOG[0];

  it('parsea presupuesto nacional desde tabla dinámica', () => {
    const tsv = [
      'Lider\tcia\tco\tDesc\t2026-12-01\t2026-12-02',
      `${sampleStore.leader}\t${sampleStore.cia || '1'}\t${sampleStore.id}\t${sampleStore.name}\t$ 5.000.000\t$ 6.500.000`,
    ].join('\n');

    const result = parseNationalPivotBudgetFromExcel(tsv, STORES_CATALOG, 31);
    expect(result.ok).toBe(true);
    expect(result.parsedStores).toHaveLength(1);
    expect(result.updatesByStore[sampleStore.id][1]).toBe(5000000);
    expect(result.updatesByStore[sampleStore.id][2]).toBe(6500000);
  });

  it('parsea informe de ventas diario con encabezados Power BI', () => {
    const tsv = [
      'Agrupar por\tPpto\tVenta (Año Actual)\tVenta (Año Anterior)\tUnidades Año Actual\tUnidades Año Anterior\tFacturas Año Actual\tFacturas Año Anterior',
      `${sampleStore.id} - ${sampleStore.name}\t$ 4.000.000\t$ 4.500.000\t$ 3.900.000\t52\t44\t25\t21`,
    ].join('\n');

    const result = parseDailySalesReportFromExcel(tsv, STORES_CATALOG);
    expect(result.ok).toBe(true);
    expect(result.matchedStores).toHaveLength(1);
    expect(result.updatesByStore[sampleStore.id]).toMatchObject({
      ppto: 4000000,
      sales: 4500000,
      salesLY: 3900000,
      units: 52,
      unitsLY: 44,
      tickets: 25,
      ticketsLY: 21,
    });
  });

  it('conserva ventas negativas (devoluciones/notas crédito) en el informe diario y matriz mensual', () => {
    const camilaStore = STORES_CATALOG.find((s) => s.id === '605') || sampleStore;
    const tsvDaily = [
      'Agrupar por\tPpto\tVenta (Año Actual)\tVenta (Año Anterior)\tUnidades Año Actual\tUnidades Año Anterior\tFacturas Año Actual\tFacturas Año Anterior',
      `${sampleStore.id} - ${sampleStore.name}\t$ 4.000.000\t$ 4.500.000\t$ 3.900.000\t50\t44\t25\t21`,
      `${camilaStore.id} - ${camilaStore.name}\t$ 1.000.000\t-$ 850.000\t$ 900.000\t-5\t10\t-2\t6`,
    ].join('\n');

    const dailyRes = parseDailySalesReportFromExcel(tsvDaily, STORES_CATALOG);
    expect(dailyRes.ok).toBe(true);
    expect(dailyRes.updatesByStore[camilaStore.id].sales).toBe(-850000);
    expect(dailyRes.updatesByStore[camilaStore.id].units).toBe(-5);
    expect(dailyRes.updatesByStore[camilaStore.id].tickets).toBe(-2);
    expect(dailyRes.totals.sales).toBe(3650000);

    const tsvMatrix = [
      'Tienda\t1\t2\t3\t4',
      `${camilaStore.id}\t1.000.000\t500.000\t0\t($ 850.000)`,
    ].join('\n');
    const matrixRes = parseBulkMatrixFromExcel(tsvMatrix, STORES_CATALOG, {}, 31);
    expect(matrixRes.ok).toBe(true);
    expect(matrixRes.updatesByStore[camilaStore.id][4]).toBe(-850000);
    expect(matrixRes.totalAmount).toBe(650000);
  });

  it('reconoce N16 - Carpa Quest Pasto en Jose Raquel incluso con nombre truncado desde Power BI', () => {
    const carpa = STORES_CATALOG.find((s) => s.id === 'N016');
    expect(carpa).toBeTruthy();
    expect(carpa.leader).toBe('SALAZAR SOLORZANO JOSE RAQUEL');

    const tsv = [
      'Agrupar por\tPpto (Año actual)\tVenta (Año actual)\tVenta (Año anterior)\tUnidades Año Actual\tUnidades Año Anterior\tFacturas Año Actual\tFacturas Año Anterior',
      'N16 - Carpa Quest Pasto - CC Outlet Ú..\t$ 0\t$ 3.920.679\t$ 0\t45\t0\t22\t0',
      'N15 - TIENDA MOVIL CANDELARIA\t$ 0\t$ 1.850.000\t$ 0\t20\t0\t11\t0',
    ].join('\n');
    const result = parseDailySalesReportFromExcel(tsv, STORES_CATALOG);
    expect(result.ok).toBe(true);
    expect(result.updatesByStore.N016.sales).toBe(3920679);
    expect(result.updatesByStore.N016.units).toBe(45);
    expect(result.updatesByStore.N016.tickets).toBe(22);
    expect(result.updatesByStore.N015.sales).toBe(1850000);
    expect(result.updatesByStore.N015.units).toBe(20);
    expect(result.updatesByStore.N015.tickets).toBe(11);
  });

  it('parsea matriz mensual de tiendas por día', () => {
    const tsv = [
      `Tienda\t1\t2\t3`,
      `${sampleStore.id}\t1.200.000\t1.500.000\t0`,
    ].join('\n');

    const result = parseBulkMatrixFromExcel(tsv, STORES_CATALOG, {}, 31);
    expect(result.ok).toBe(true);
    expect(result.matchedStores).toHaveLength(1);
    expect(result.updatesByStore[sampleStore.id][1]).toBe(1200000);
    expect(result.updatesByStore[sampleStore.id][2]).toBe(1500000);
  });

  it('parsea reporte de tráfico con fecha actual y año anterior (LY)', () => {
    const tsv = [
      'Fecha\tTienda\tCódigo\tEntradas\tVenta\tFacturas\tArtículos',
      `2026-12-05\t${sampleStore.name}\t${sampleStore.id}\t340\t$ 4.200.000\t28\t56`,
      `2025-12-05\t${sampleStore.name}\t${sampleStore.id}\t310\t$ 3.800.000\t24\t49`,
    ].join('\n');

    const result = parseTrafficReportFromExcel(tsv, STORES_CATALOG, {}, 2026, 12);
    expect(result.ok).toBe(true);
    expect(result.updatesByStoreDay[sampleStore.id][5].current.traffic).toBe(340);
    expect(result.updatesByStoreDay[sampleStore.id][5].ly.traffic).toBe(310);
  });
});

describe('Formateadores monetarios y KPI', () => {
  it('formatea valores positivos y negativos con signo limpio', () => {
    expect(fmtCOP(1500000)).toMatch(/^\$1[.,]500[.,]000$/);
    expect(fmtCOP(-50000)).toMatch(/^-\$50[.,]000$/);
    expect(fmtMillions(2500000, 1, true)).toMatch(/^\+\$2[.,]5M$/);
    expect(fmtMillions(-1200000, 1, true)).toMatch(/^-\$1[.,]2M$/);
    expect(fmtThousandsK(185000)).toBe('$185k');
    expect(fmtPct(12.34, 1, true)).toMatch(/^\+12[.,]3%$/);
    expect(fmtPct(-4.5, 1, true)).toMatch(/^-4[.,]5%$/);
    expect(fmtDec(2.15, 2)).toMatch(/^2[.,]15$/);
    expect(fmtInt(125000, true)).toMatch(/^125[.,]0k$/);
  });
});
