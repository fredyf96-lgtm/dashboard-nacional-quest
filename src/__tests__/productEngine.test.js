import { describe, it, expect } from 'vitest';
import { STORES_CATALOG } from '../data';
import {
  resolveStoreGeography,
  getClimateLineRelevance,
} from '../config/colombiaGeo';
import {
  parseProductReportFromText,
  parseMarginPercent,
  computeProductAnalytics,
  buildProductAreaEmail,
  computeReferenceBreakdown,
} from '../engine/productEngine';
import {
  buildProductFirestoreChunks,
  mergeProductFirestoreChunks,
} from '../hooks/useProductCloudSync';

const MOCK_STORES = [
  {
    id: 'Q031',
    name: 'Q031 - Cali - Centro 1',
    leader: 'ZONA SUR',
    canal: 'Q',
    cia: 1,
  },
  {
    id: 'Q001',
    name: 'Q001 - Bogota - Centro Mayor',
    leader: 'ZONA CENTRO',
    canal: 'Q',
    cia: 1,
  },
  {
    id: 'Q050',
    name: 'Q050 - Medellin - Santafe',
    leader: 'ZONA ANTIOQUIA',
    canal: 'Q',
    cia: 1,
  },
  {
    id: 'FQ008',
    name: 'FQ008 - Cucuta - CC Unicentro',
    leader: 'ZONA NORTE',
    canal: 'FQ',
    cia: 2,
  },
  {
    id: '620',
    name: '620 - QST - E-Commerce',
    leader: 'ECOMMERCE',
    canal: 'ECOM',
    cia: 1,
  },
];

describe('Clima por tienda y afinidad de producto', () => {
  it('clasifica correctamente el clima de ciudades colombianas y canales digitales', () => {
    expect(resolveStoreGeography(MOCK_STORES[0]).climate).toBe('CALIDO'); // Cali
    expect(resolveStoreGeography(MOCK_STORES[1]).climate).toBe('FRIO'); // Bogotá
    expect(resolveStoreGeography(MOCK_STORES[2]).climate).toBe('TEMPLADO'); // Medellín
    expect(resolveStoreGeography(MOCK_STORES[3]).climate).toBe('CALIDO'); // Cúcuta
    expect(resolveStoreGeography(MOCK_STORES[4]).climate).toBe('DIGITAL'); // E-Commerce
  });

  it('reconoce Bermudas como prioridad en Clima Cálido y Chaquetas como prioridad en Clima Frío', () => {
    const bermudaCalido = getClimateLineRelevance('CALIDO', 'Bermuda');
    expect(bermudaCalido.isPriority).toBe(true);
    expect(bermudaCalido.isLowAffinity).toBe(false);

    const chaquetaCalido = getClimateLineRelevance('CALIDO', 'Chaqueta');
    expect(chaquetaCalido.isLowAffinity).toBe(true);

    const chaquetaFrio = getClimateLineRelevance('FRIO', 'Chaqueta');
    expect(chaquetaFrio.isPriority).toBe(true);
  });
});

describe('Parser de informe de producto (tabla dinámica Excel)', () => {
  it('interpreta márgenes tanto en decimal de Excel como con símbolo %', () => {
    expect(parseMarginPercent(0.3377)).toBe(33.77);
    expect(parseMarginPercent('42,5%')).toBe(42.5);
    expect(parseMarginPercent('-0.12')).toBe(-12);
    expect(parseMarginPercent('')).toBeNull();
  });

  it('rellena C.O./Género/Línea hacia abajo, omite filas Total y calcula totales exactos', () => {
    const tsv = [
      'C.O.\tGenero.\tLINEA QST\tReferencia 2\tDesc. Linea\tPpto\tVenta año actual\tVenta anterior\tRent actual\tRent anterior\tPpto und\tUnd año actual\tUnd año anterior\tPolitica Stock\tStock',
      'Q031 - Cali - Centro 1\tHombre\t106\t106\tBermuda\t20000000\t18000000\t15000000\t0.48\t0.45\t200\t180\t150\t200\t40',
      '\t\t\tQST106BA0003\tBermuda\t5000000\t4000000\t3000000\t46,0%\t45,0%\t50\t40\t30\t60\t10',
      '\t\tTotal 106\t\t\t25000000\t22000000\t18000000\t0.47\t0.45\t250\t220\t180\t260\t50',
      '\t\t110\t110\tChaqueta\t4000000\t1500000\t2000000\t0.40\t0.44\t20\t8\t10\t20\t70',
      'Total Q031\t\t\t\t\t29000000\t23500000\t20000000\t0.45\t0.45\t270\t228\t190\t280\t120',
      'Q001 - Bogota - Centro Mayor\tHombre\t106\t106\tBermuda\t6000000\t4000000\t4000000\t0.45\t0.45\t60\t40\t40\t60\t140',
      '\t\t110\t110\tChaqueta\t30000000\t28000000\t22000000\t0.52\t0.50\t150\t140\t110\t160\t35',
      'Total general\t\t\t\t\t65000000\t55500000\t46000000\t0.48\t0.47\t480\t408\t340\t500\t295',
    ].join('\n');

    const res = parseProductReportFromText(tsv, MOCK_STORES);
    expect(res.ok).toBe(true);
    expect(res.meta.matchedStoresCount).toBe(2);
    expect(res.meta.skippedTotals).toBe(3);
    expect(res.meta.totalSales).toBe(55500000);
    expect(res.meta.totalStock).toBe(295);
    expect(res.meta.totalPolicyStock).toBe(500);
  });

  it('pide elegir tienda cuando el archivo es de 1 sola tienda sin columna C.O.', () => {
    const singleStoreTsv = [
      'Genero.\tLINEA QST\tReferencia 2\tDesc. Linea\tPpto\tVenta año actual\tPolitica Stock\tStock\tUnd año actual',
      'Hombre\t106\t106\tBermuda\t10000000\t9000000\t100\t30\t90',
    ].join('\n');

    const withoutStore = parseProductReportFromText(singleStoreTsv, MOCK_STORES);
    expect(withoutStore.ok).toBe(false);
    expect(withoutStore.needsStoreSelection).toBe(true);

    const withStore = parseProductReportFromText(singleStoreTsv, MOCK_STORES, {}, {
      fallbackStoreId: 'Q031',
    });
    expect(withStore.ok).toBe(true);
    expect(withStore.meta.matchedStoresCount).toBe(1);
    expect(withStore.storesData.Q031).toHaveLength(1);
  });
});

describe('Analítica 360°, traslados y correos predeterminados al Área de Producto', () => {
  const sampleTsv = [
    'C.O.\tGenero.\tLINEA QST\tReferencia 2\tDesc. Linea\tPpto\tVenta año actual\tVenta anterior\tRent actual\tRent anterior\tPpto und\tUnd año actual\tUnd año anterior\tPolitica Stock\tStock',
    'Q031 - Cali - Centro 1\tHombre\t106\t106\tBermuda\t20000000\t18000000\t15000000\t0.48\t0.45\t200\t180\t150\t200\t40',
    '\t\t110\t110\tChaqueta\t4000000\t1500000\t2000000\t0.34\t0.44\t20\t8\t10\t20\t90',
    'Q001 - Bogota - Centro Mayor\tHombre\t106\t106\tBermuda\t6000000\t3000000\t4000000\t0.45\t0.45\t60\t30\t40\t60\t150',
    '\t\t110\t110\tChaqueta\t30000000\t28000000\t22000000\t0.52\t0.50\t150\t140\t110\t160\t30',
  ].join('\n');

  const parsed = parseProductReportFromText(sampleTsv, MOCK_STORES);

  it('calcula Sell-Through, quiebres por clima, traslados sugeridos y correo ejecutivo', () => {
    const analytics = computeProductAnalytics({
      productStoresData: parsed.storesData,
      catalogStores: MOCK_STORES,
    });

    // Sell-Through = 358 / (358 + 310) = 53.59%
    expect(analytics.totals.units).toBe(358);
    expect(analytics.totals.stock).toBe(310);
    expect(analytics.totals.sellThrough).toBeCloseTo((358 / 668) * 100, 1);

    // Debe detectar quiebre de Bermuda en Clima Cálido (Cali) y Chaqueta en Clima Frío (Bogotá)
    const bermudaCalidoShortage = analytics.shortageSummaryByLineClimate.find(
      (g) => g.descLinea === 'Bermuda' && g.climate === 'CALIDO'
    );
    expect(bermudaCalidoShortage).toBeDefined();
    expect(bermudaCalidoShortage.isClimatePriority).toBe(true);
    expect(bermudaCalidoShortage.missingUnits).toBe(160);

    // Debe sugerir traslado de Bermudas desde Bogotá (Frío, sobrestock) hacia Cali (Cálido, quiebre)
    const bermudaTransfer = analytics.transferSuggestions.find(
      (t) => t.descLinea === 'Bermuda' && t.fromStoreId === 'Q001' && t.toStoreId === 'Q031'
    );
    expect(bermudaTransfer).toBeDefined();
    expect(bermudaTransfer.unitsToMove).toBeGreaterThanOrEqual(50);

    // Correo predeterminado debe citar el clima, las Bermudas y el Sell-Through
    const email = buildProductAreaEmail({
      analytics,
      scopeTitle: 'Clima Cálido · Cali',
      periodLabel: 'Diciembre 2026',
    });
    expect(email.subject).toContain('Clima Cálido · Cali');
    expect(email.body).toContain('BERMUDA');
    expect(email.body).toContain('Sell-Through');
    expect(email.body).toContain('Traslados sugeridos');
    expect(email.whatsappText).toContain('GESTIÓN DE PRODUCTO');
  });

  it('filtra correctamente por clima (solo Clima Cálido)', () => {
    const calidoOnly = computeProductAnalytics({
      productStoresData: parsed.storesData,
      catalogStores: MOCK_STORES,
      filters: {
        climateFilter: { mode: 'include', items: ['CALIDO'] },
      },
    });
    expect(calidoOnly.byStore).toHaveLength(1);
    expect(calidoOnly.byStore[0].id).toBe('Q031');
    expect(calidoOnly.byStore[0].climate).toBe('CALIDO');
  });

  it('incluye TODAS las tiendas bajo política (incluyendo 65%-85% como Melgar/Espinal/Tame) sin recortar el correo a top 3', () => {
    const multiStores = [
      { id: 'FQ046', name: 'FQ046 - San Jose del Guaviare', leader: 'ZONA FREDY', canal: 'FQ', cia: 2 },
      { id: 'FQ067', name: 'FQ067 - Leticia - Amazonas', leader: 'ZONA FREDY', canal: 'FQ', cia: 2 },
      { id: 'FQ95', name: 'FQ95 - Melgar - Tolima', leader: 'ZONA FREDY', canal: 'FQ', cia: 2 },
      { id: 'FQ069', name: 'FQ069 - Saravena - Arauca', leader: 'ZONA FREDY', canal: 'FQ', cia: 2 },
      { id: 'FQ089', name: 'FQ089 - El Espinal - Tolima', leader: 'ZONA FREDY', canal: 'FQ', cia: 2 },
      { id: 'FQ055', name: 'FQ055 - Tame - Arauca', leader: 'ZONA FREDY', canal: 'FQ', cia: 2 },
    ];
    const tsvAll = [
      'C.O.\tGenero.\tLINEA QST\tReferencia 2\tDesc. Linea\tPpto\tVenta año actual\tPolitica Stock\tStock\tUnd año actual',
      'FQ046 - San Jose del Guaviare\tHombre\t105\t105\tBermuda\t9600000\t6600000\t86\t27\t61',
      'FQ067 - Leticia - Amazonas\tHombre\t105\t105\tBermuda\t11100000\t9500000\t66\t22\t84',
      'FQ95 - Melgar - Tolima\tHombre\t105\t105\tBermuda\t13900000\t14000000\t144\t100\t127',
      'FQ069 - Saravena - Arauca\tHombre\t105\t105\tBermuda\t7900000\t7800000\t100\t65\t75',
      'FQ089 - El Espinal - Tolima\tHombre\t105\t105\tBermuda\t9100000\t7100000\t70\t45\t65',
      'FQ055 - Tame - Arauca\tHombre\t105\t105\tBermuda\t4900000\t5400000\t52\t43\t48',
    ].join('\n');

    const p = parseProductReportFromText(tsvAll, multiStores);
    expect(p.ok).toBe(true);

    const a = computeProductAnalytics({
      productStoresData: p.storesData,
      catalogStores: multiStores,
    });
    expect(a.shortageSummaryByLine).toHaveLength(1);
    expect(a.shortageSummaryByLine[0].affectedStoresCount).toBe(6);

    const mail = buildProductAreaEmail({
      analytics: a,
      scopeTitle: 'Bermuda · Zona Fredy',
      periodLabel: 'Diciembre 2026',
      focusMode: 'quiebres',
    });

    // TODAS las 6 tiendas deben aparecer explícitamente con sus argumentos
    expect(mail.body).toContain('FQ046 - San Jose del Guaviare');
    expect(mail.body).toContain('FQ067 - Leticia - Amazonas');
    expect(mail.body).toContain('FQ95 - Melgar - Tolima');
    expect(mail.body).toContain('FQ069 - Saravena - Arauca');
    expect(mail.body).toContain('FQ089 - El Espinal - Tolima');
    expect(mail.body).toContain('FQ055 - Tame - Arauca');
    expect(mail.body).toContain('6 de 6');

    // Fórmula oficial de Tableau (Política = 3,00 meses): Melgar Stock 100 / Pol 144 * 3 = 2.08 meses
    const melgarStore = a.shortageSummaryByLine[0].stores.find((s) => s.storeId === 'FQ95');
    expect(melgarStore.monthsInv).toBeCloseTo((100 / 144) * 3, 2);
  });

  it('calcula filtro y desglose tienda por tienda por referencia específica sin alterar lo demás', () => {
    const refTsv = [
      'C.O.\tGenero.\tLINEA QST\tReferencia 2\tDesc. Linea\tPpto\tVenta año actual\tPolitica Stock\tStock\tUnd año actual',
      'Q031 - Cali - Centro 1\tHombre\t110\tQUE110BA0013\tJean\t12000000\t10000000\t100\t40\t80',
      '\t\t123\t123\tBuzo\t5000000\t4000000\t50\t60\t30',
      'Q001 - Bogota - Centro Mayor\tHombre\t110\tQUE110BA0013\tJean\t15000000\t14000000\t120\t110\t100',
    ].join('\n');

    const p = parseProductReportFromText(refTsv, MOCK_STORES);
    const base = computeProductAnalytics({
      productStoresData: p.storesData,
      catalogStores: MOCK_STORES,
    });

    const onlySpecific = computeReferenceBreakdown({
      productStoresData: p.storesData,
      filteredStores: base.filteredStores,
      onlySpecificRefs: true,
    });
    expect(onlySpecific.specificCount).toBe(1);
    expect(onlySpecific.totalCatalogCount).toBe(2);
    expect(onlySpecific.references).toHaveLength(1);
    expect(onlySpecific.focusedRef?.ref2).toBe('QUE110BA0013');
    expect(onlySpecific.focusedRefStores).toHaveLength(2);
    expect(onlySpecific.totals.units).toBe(180);
    expect(onlySpecific.totals.stock).toBe(150);
  });

  it('empaqueta y reconstruye bloques JSON para Firestore sin arreglos anidados', () => {
    const chunks = buildProductFirestoreChunks(parsed.storesData, STORES_CATALOG);
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    chunks.forEach((ch) => {
      expect(typeof ch.payloadJson).toBe('string');
      expect(ch.payloadJson.length).toBeLessThan(650000);
    });
    const rebuilt = mergeProductFirestoreChunks(chunks);
    expect(Object.keys(rebuilt).sort()).toEqual(Object.keys(parsed.storesData).sort());
    expect(rebuilt.Q031).toEqual(parsed.storesData.Q031);
  });
});
