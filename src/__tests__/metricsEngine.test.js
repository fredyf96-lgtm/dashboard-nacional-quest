import { describe, it, expect } from 'vitest';
import {
  INITIAL_CONFIG,
  createEmptyStoreRecords,
  isTrafficOutlier,
  isTrafficValidForConversion,
} from '../data';
import { computeDashboardAnalytics } from '../engine/metricsEngine';
import {
  buildExecutiveWhatsAppMessage,
  buildLeaderWhatsAppMessage,
} from '../engine/whatsappReports';

describe('Motor de cálculos financieros (metricsEngine)', () => {
  it('calcula cumplimiento, deuda, APF, PPF, conversión y YoY sin NaN', () => {
    const stores = [
      { id: 'Q001', canal: 'Q', cia: '1', leader: 'Lider A', name: 'Q001 - Centro', phone: '' },
      { id: 'FQ002', canal: 'FQ', cia: '2', leader: 'Lider B', name: 'FQ002 - Norte', phone: '' },
    ];
    const config = {
      ...INITIAL_CONFIG,
      year: 2026,
      monthNum: 12,
      targetConversion: 20,
      targetAPF: 2.0,
      targetPPF: 200000,
      storesList: stores,
      storeNames: { Q001: 'Q001 - Centro', FQ002: 'FQ002 - Norte' },
      storeCanals: { Q001: 'Q', FQ002: 'FQ' },
      storeLeaders: { Q001: 'Lider A', FQ002: 'Lider B' },
      storePhones: { Q001: '', FQ002: '' },
    };

    const records = createEmptyStoreRecords(2026, 12, stores);
    records.stores.Q001[0] = {
      ...records.stores.Q001[0],
      ppto: 10000000,
      sales: 12000000,
      salesLY: 10000000,
      units: 120,
      tickets: 60,
      traffic: 300,
    };
    records.stores.FQ002[0] = {
      ...records.stores.FQ002[0],
      ppto: 10000000,
      sales: 8000000,
      salesLY: 10000000,
      units: 80,
      tickets: 40,
      traffic: 200,
    };

    const analytics = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });

    expect(analytics.cumSalesCutoff).toBe(20000000);
    expect(analytics.cumPptoCutoff).toBe(20000000);
    expect(analytics.cumCompliance).toBeCloseTo(100, 1);
    expect(analytics.cumDebt).toBe(0);
    expect(analytics.cumAPF).toBeCloseTo(2.0, 2);
    expect(analytics.cumPPF).toBeCloseTo(200000, 0);
    expect(analytics.cumConversion).toBeCloseTo(20.0, 1);
    expect(analytics.varSalesYoY).toBeCloseTo(0, 1);
    expect(analytics.leadersSummary).toHaveLength(2);

    const waMsg = buildExecutiveWhatsAppMessage({
      config,
      analytics,
      activeScopeLabel: 'Nacional (2 tiendas)',
      dateRangeLabel: 'al 01/12/2026',
      activeMonthName: 'Diciembre',
      activationFilterLabel: 'Todo el mes',
      isGroupedByLeader: true,
    });
    expect(waMsg).toContain('RESUMEN EJECUTIVO');
    expect(waMsg).toContain('100,0%');
  });

  it('marca como Tienda Nueva la tienda sin venta LY y la excluye del crecimiento total YoY', () => {
    const stores = [
      { id: 'Q001', canal: 'Q', cia: '1', leader: 'Lider A', name: 'Q001 - Antigua', phone: '' },
      { id: 'Q002', canal: 'Q', cia: '1', leader: 'Lider A', name: 'Q002 - Nueva', phone: '' },
    ];
    const config = {
      ...INITIAL_CONFIG,
      year: 2026,
      monthNum: 12,
      storesList: stores,
      storeNames: { Q001: 'Q001 - Antigua', Q002: 'Q002 - Nueva' },
      storeCanals: { Q001: 'Q', Q002: 'Q' },
      storeLeaders: { Q001: 'Lider A', Q002: 'Lider A' },
      storePhones: { Q001: '', Q002: '' },
    };

    const records = createEmptyStoreRecords(2026, 12, stores);
    // Tienda antigua: vendió 11M vs 10M LY (+10%)
    records.stores.Q001[0] = {
      ...records.stores.Q001[0],
      ppto: 10000000,
      sales: 11000000,
      salesLY: 10000000,
      units: 110,
      tickets: 55,
    };
    // Tienda nueva: vendió 5M este año, 0 el año pasado
    records.stores.Q002[0] = {
      ...records.stores.Q002[0],
      ppto: 5000000,
      sales: 5000000,
      salesLY: 0,
      units: 50,
      tickets: 25,
    };

    const analytics = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });

    const oldStore = analytics.storesList.find((s) => s.id === 'Q001');
    const newStore = analytics.storesList.find((s) => s.id === 'Q002');

    expect(oldStore.isNewStore).toBe(false);
    expect(oldStore.varSalesYoY).toBeCloseTo(10, 1);

    expect(newStore.isNewStore).toBe(true);
    expect(newStore.varSalesYoY).toBeNull();

    // Venta total es 16M, pero comparable es solo 11M vs 10M -> +10% (NO +60%!)
    expect(analytics.cumSalesCutoff).toBe(16000000);
    expect(analytics.comparableSalesCutoff).toBe(11000000);
    expect(analytics.newStoresCount).toBe(1);
    expect(analytics.newStoresSales).toBe(5000000);
    expect(analytics.varSalesYoY).toBeCloseTo(10, 1);
    expect(analytics.leadersSummary[0].varSalesYoY).toBeCloseTo(10, 1);
  });

  it('incluye ventas negativas (ej. Camila Barrera día 4) en totales globales, por líder y en hasData diario', () => {
    const stores = [
      { id: 'Q001', canal: 'Q', cia: '1', leader: 'Lider A', name: 'Q001 - Centro', phone: '' },
      { id: '605', canal: 'QST', cia: '1', leader: 'CAMILA BARRERA', name: '605 - E-Commerce Venta Directa', phone: '' },
    ];
    const config = {
      ...INITIAL_CONFIG,
      year: 2026,
      monthNum: 12,
      storesList: stores,
      storeNames: { Q001: 'Q001 - Centro', 605: '605 - E-Commerce Venta Directa' },
      storeCanals: { Q001: 'Q', 605: 'QST' },
      storeLeaders: { Q001: 'Lider A', 605: 'CAMILA BARRERA' },
      storePhones: { Q001: '', 605: '' },
    };

    const records = createEmptyStoreRecords(2026, 12, stores);
    // Día 4 (índice 3): Q001 vende +10M y 605 (Camila Barrera) tiene devolución de -2M
    records.stores.Q001[3] = {
      ...records.stores.Q001[3],
      ppto: 8000000,
      sales: 10000000,
      salesLY: 9000000,
      units: 100,
      tickets: 50,
    };
    records.stores['605'][3] = {
      ...records.stores['605'][3],
      ppto: 2000000,
      sales: -2000000,
      salesLY: 1000000,
      units: -10,
      tickets: -4,
    };

    // Caso 1: Vista global (día 4) -> 10M + (-2M) = 8M exactos
    const globalAnalytics = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 4,
      effectiveCutoffDay: 4,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });
    expect(globalAnalytics.cumSalesCutoff).toBe(8000000);
    expect(globalAnalytics.cumPptoCutoff).toBe(10000000);
    expect(globalAnalytics.cumCompliance).toBeCloseTo(80.0, 1);
    expect(globalAnalytics.cumDebt).toBe(-2000000);
    expect(globalAnalytics.dailyAll[3].hasData).toBe(true);
    expect(globalAnalytics.dailyAll[3].sales).toBe(8000000);

    const camilaLeader = globalAnalytics.leadersSummary.find((l) => l.leader === 'CAMILA BARRERA');
    expect(camilaLeader.sales).toBe(-2000000);
    expect(camilaLeader.storesWithSales).toBe(1);

    // Caso 2: Vista individual de la tienda 605 el día 4 -> hasData es true y muestra -2M
    const camilaOnly = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 4,
      effectiveCutoffDay: 4,
      storeFilter: '605',
      activationFilter: 'ALL',
      visibleStores: [stores[1]],
      activeCatalogStores: stores,
      daysCount: 31,
    });
    expect(camilaOnly.cumSalesCutoff).toBe(-2000000);
    expect(camilaOnly.dailyAll[3].hasData).toBe(true);
    expect(camilaOnly.dailyAll[3].sales).toBe(-2000000);
    expect(camilaOnly.activationComparison.sin.dias).toBe(1);

    // Caso 3: Modo "Todas menos 605" -> excluye 605 y deja solo Q001 (+10M)
    const allExceptCamila = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 4,
      effectiveCutoffDay: 4,
      storeFilter: { mode: 'exclude', items: ['605'] },
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });
    expect(allExceptCamila.activeStores).toHaveLength(1);
    expect(allExceptCamila.storesList).toHaveLength(1);
    expect(allExceptCamila.cumSalesCutoff).toBe(10000000);
    expect(allExceptCamila.leadersSummary).toHaveLength(1);
  });

  it('genera el resumen ejecutivo de WhatsApp por Jefe de Zona felicitando tiendas que crecen y enfocando las que decrecen', () => {
    const stores = [
      { id: 'Q001', canal: 'Q', cia: 1, leader: 'FLOREZ PEÑA FREDY FABIAN', name: 'Q01 - Unicentro', phone: '' },
      { id: 'Q002', canal: 'Q', cia: 1, leader: 'FLOREZ PEÑA FREDY FABIAN', name: 'Q02 - Plaza', phone: '' },
      { id: 'Q003', canal: 'Q', cia: 1, leader: 'FLOREZ PEÑA FREDY FABIAN', name: 'Q03 - Nueva Apertura', phone: '' },
    ];
    const config = {
      ...INITIAL_CONFIG,
      storesList: stores,
      storeNames: { Q001: 'Q01 - Unicentro', Q002: 'Q02 - Plaza', Q003: 'Q03 - Nueva Apertura' },
      storeCanals: { Q001: 'Q', Q002: 'Q', Q003: 'Q' },
      storeLeaders: {
        Q001: 'FLOREZ PEÑA FREDY FABIAN',
        Q002: 'FLOREZ PEÑA FREDY FABIAN',
        Q003: 'FLOREZ PEÑA FREDY FABIAN',
      },
      storePhones: {},
    };
    const records = createEmptyStoreRecords(2026, 12, stores);
    // Q001 crece (+25% YoY) y cumple 120%
    records.stores.Q001[0] = {
      ...records.stores.Q001[0],
      ppto: 10000000,
      sales: 12000000,
      salesLY: 9600000,
      units: 120,
      tickets: 50,
      traffic: 200,
      unitsLY: 100,
      ticketsLY: 45,
    };
    // Q002 decrece (-20% YoY) y tiene deuda
    records.stores.Q002[0] = {
      ...records.stores.Q002[0],
      ppto: 10000000,
      sales: 8000000,
      salesLY: 10000000,
      units: 70,
      tickets: 45,
      traffic: 300,
      unitsLY: 95,
      ticketsLY: 50,
    };
    // Q003 es tienda nueva (sin LY)
    records.stores.Q003[0] = {
      ...records.stores.Q003[0],
      ppto: 5000000,
      sales: 5500000,
      salesLY: 0,
      units: 60,
      tickets: 30,
      traffic: 0,
    };

    const analytics = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });

    const leaderObj = analytics.leadersSummary[0];
    const msg = buildLeaderWhatsAppMessage(leaderObj, {
      leaderStores: analytics.storesList,
      config,
      analytics,
      dateRangeLabel: '01 al 01 Dic',
      cutoffDateFormatted: '01/12/2026',
      activeMonthName: 'Diciembre',
      activationFilterLabel: 'Todos los días',
    });

    expect(msg).toContain('RESUMEN EJECUTIVO DE TU ZONA');
    expect(msg).toContain('KPIs PRINCIPALES Y OPORTUNIDAD');
    expect(msg).toContain('FELICITACIONES Y FOCO POR KPI');
    expect(msg).toContain('*VENTA (vs 2025)*');
    expect(msg).toContain('*APF (vs 2025)*');
    expect(msg).toContain('*PPF (vs 2025)*');
    expect(msg).toContain('*CONVERSIÓN (vs Meta 20,0%)*');
    expect(msg).toContain('Q01 - Unicentro');
    expect(msg).toContain('Q02 - Plaza');
    expect(msg).toContain('Q03 - Nueva Apertura');
    expect(msg).not.toContain('ESTADO POR TIENDA');

    // Zona grande (>12 tiendas): se compacta automáticamente a TOP 3 por KPI
    const bigStores = Array.from({ length: 14 }, (_, i) => ({
      id: `Q${String(i + 1).padStart(3, '0')}`,
      canal: 'Q',
      cia: 1,
      leader: 'FLOREZ PEÑA FREDY FABIAN',
      name: `Q${String(i + 1).padStart(3, '0')} - Tienda Prueba Ciudad Larga ${i + 1}`,
      phone: '',
    }));
    const bigConfig = {
      ...INITIAL_CONFIG,
      storesList: bigStores,
      storeNames: Object.fromEntries(bigStores.map((s) => [s.id, s.name])),
      storeCanals: Object.fromEntries(bigStores.map((s) => [s.id, 'Q'])),
      storeLeaders: Object.fromEntries(bigStores.map((s) => [s.id, s.leader])),
      storePhones: {},
    };
    const bigRecords = createEmptyStoreRecords(2026, 12, bigStores);
    bigStores.forEach((s, idx) => {
      const grows = idx < 7;
      bigRecords.stores[s.id][0] = {
        ...bigRecords.stores[s.id][0],
        ppto: 10000000,
        sales: grows ? 12000000 + idx * 100000 : 8000000 - idx * 50000,
        salesLY: 10000000,
        units: grows ? 130 : 75,
        tickets: 50,
        traffic: grows ? 200 : 350,
        unitsLY: 100,
        ticketsLY: 50,
        trafficLY: 250,
      };
    });
    const bigAnalytics = computeDashboardAnalytics({
      records: bigRecords,
      config: bigConfig,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: bigStores,
      activeCatalogStores: bigStores,
      daysCount: 31,
    });
    const bigMsg = buildLeaderWhatsAppMessage(bigAnalytics.leadersSummary[0], {
      leaderStores: bigAnalytics.storesList,
      config: bigConfig,
      analytics: bigAnalytics,
      dateRangeLabel: '01 al 01 Dic',
      cutoffDateFormatted: '01/12/2026',
      activeMonthName: 'Diciembre',
      activationFilterLabel: 'Todos los días',
    });
    expect(bigMsg).toContain('FELICITACIONES Y FOCO POR KPI (TOP 3)');
    expect(bigMsg).toContain('_(+4 más)_');
    expect(bigMsg).not.toContain('ESTADO POR TIENDA');

    // Verificar variaciones diarias para la tabla Seguimiento Día a Día (excluye tienda nueva Q003)
    const day1 = analytics.daily[0];
    expect(day1.comparableSales).toBe(20000000);
    expect(day1.salesLY).toBe(19600000);
    expect(day1.varSalesYoY).toBeCloseTo(((20000000 - 19600000) / 19600000) * 100, 1);
    expect(day1.varAPFYoY).not.toBeNull();
    expect(day1.varPPFYoY).not.toBeNull();
    expect(day1.varConvVsMetaPP).not.toBeNull();
    expect(bigAnalytics.daily[0].varConvPP).not.toBeNull();
  });

  it('excluye tráfico atípico por encima de la conversión máxima real (30% por defecto) sin afectar venta ni APF/PPF', () => {
    expect(isTrafficOutlier(142, 147, 30)).toBe(true); // 96.6% > 30%
    expect(isTrafficValidForConversion(142, 147, 30)).toBe(false);
    expect(isTrafficOutlier(142, 700, 30)).toBe(false); // 20.3% <= 30%
    expect(isTrafficValidForConversion(142, 700, 30)).toBe(true);

    const stores = [
      { id: 'Q031', canal: 'Q', cia: 1, leader: 'LIDER SUR', name: 'Q031 - Cali - Centro 1', phone: '' },
      { id: 'Q032', canal: 'Q', cia: 1, leader: 'LIDER SUR', name: 'Q032 - Cali - Norte', phone: '' },
    ];
    const config = {
      ...INITIAL_CONFIG,
      targetConversion: 20,
      maxValidConversion: 30,
      storesList: stores,
      storeNames: { Q031: 'Q031 - Cali - Centro 1', Q032: 'Q032 - Cali - Norte' },
      storeCanals: { Q031: 'Q', Q032: 'Q' },
      storeLeaders: { Q031: 'LIDER SUR', Q032: 'LIDER SUR' },
      storePhones: {},
    };
    const records = createEmptyStoreRecords(2026, 12, stores);
    // Q031: 142 facturas / 147 entradas = 96.6% (atípico > 30%)
    records.stores.Q031[0] = {
      ...records.stores.Q031[0],
      ppto: 17764823,
      sales: 20064984,
      units: 263,
      tickets: 142,
      traffic: 147,
    };
    // Q032: 50 facturas / 250 entradas = 20.0% (válido <= 30%)
    records.stores.Q032[0] = {
      ...records.stores.Q032[0],
      ppto: 10000000,
      sales: 10000000,
      units: 110,
      tickets: 50,
      traffic: 250,
    };

    const analytics = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });

    // La venta total conserva ambas tiendas, pero la conversión solo usa Q032 (20%) y excluye Q031 (96.6%)
    expect(analytics.cumSalesCutoff).toBe(30064984);
    expect(analytics.cumConversion).toBeCloseTo(20.0, 1);
    expect(analytics.excludedTrafficCount).toBe(1);
    expect(analytics.impactConv).toBeCloseTo(0, 0);

    const q031 = analytics.storesList.find((s) => s.id === 'Q031');
    expect(q031.conversion).toBeNull();
    expect(q031.excludedTrafficDays).toBe(1);
    expect(q031.sales).toBe(20064984);
    expect(q031.apf).toBeCloseTo(263 / 142, 2);

    // Si el usuario modifica el tope a 100%, ya incluye Q031
    const analyticsHighCap = computeDashboardAnalytics({
      records,
      config: { ...config, maxValidConversion: 100 },
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });
    expect(analyticsHighCap.excludedTrafficCount).toBe(0);
    expect(analyticsHighCap.cumConversion).toBeGreaterThan(40);
  });

  it('calcula resumen dinámico por canal (todos sin filtro y solo FQ y Q al filtrar una zona con esos canales)', () => {
    const stores = [
      { id: 'Q001', canal: 'Q', cia: 1, leader: 'FLOREZ PEÑA FREDY FABIAN', name: 'Q001 - Plaza', phone: '' },
      { id: 'FQ089', canal: 'FQ', cia: 2, leader: 'FLOREZ PEÑA FREDY FABIAN', name: 'FQ089 - Espinal', phone: '' },
      { id: 'QST501', canal: 'QST', cia: 1, leader: 'OTRA ZONA', name: 'QST501 - Centro', phone: '' },
      { id: 'FT001', canal: 'FT', cia: 2, leader: 'OTRA ZONA', name: 'FT001 - Mall', phone: '' },
    ];
    const config = {
      ...INITIAL_CONFIG,
      storesList: stores,
      storeNames: Object.fromEntries(stores.map((s) => [s.id, s.name])),
      storeCanals: Object.fromEntries(stores.map((s) => [s.id, s.canal])),
      storeLeaders: Object.fromEntries(stores.map((s) => [s.id, s.leader])),
      storePhones: {},
    };
    const records = createEmptyStoreRecords(2026, 12, stores);
    records.stores.Q001[0] = { ...records.stores.Q001[0], ppto: 10000000, sales: 11000000, salesLY: 10000000, units: 100, tickets: 50, traffic: 250 };
    records.stores.FQ089[0] = { ...records.stores.FQ089[0], ppto: 20000000, sales: 16000000, salesLY: 15000000, units: 150, tickets: 75, traffic: 400 };
    records.stores.QST501[0] = { ...records.stores.QST501[0], ppto: 5000000, sales: 4000000, salesLY: 4000000, units: 40, tickets: 20, traffic: 100 };
    records.stores.FT001[0] = { ...records.stores.FT001[0], ppto: 3000000, sales: 3000000, salesLY: 2500000, units: 30, tickets: 15, traffic: 80 };

    // 1. Sin filtros -> aparecen los 4 canales (FQ, Q, QST, FT)
    const national = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: stores,
      activeCatalogStores: stores,
      daysCount: 31,
    });
    expect(national.channelsSummary.map((c) => c.canal).sort()).toEqual(['FQ', 'FT', 'Q', 'QST']);
    expect(national.channelsSummary[0].canal).toBe('FQ'); // mayor venta (16M)

    // 2. Filtrado a la zona de Fredy -> solo aparecen FQ y Q (sin QST ni FT)
    const fredyStores = stores.filter((s) => s.leader.includes('FLOREZ'));
    const fredyZone = computeDashboardAnalytics({
      records,
      config,
      eventsMap: {},
      effectiveStartDay: 1,
      effectiveCutoffDay: 1,
      storeFilter: 'ALL',
      activationFilter: 'ALL',
      visibleStores: fredyStores,
      activeCatalogStores: stores,
      daysCount: 31,
    });
    expect(fredyZone.channelsSummary.map((c) => c.canal)).toEqual(['FQ', 'Q']);
    expect(fredyZone.channelsSummary[0].compliance).toBeCloseTo(80.0, 1);
    expect(fredyZone.channelsSummary[1].compliance).toBeCloseTo(110.0, 1);
    expect(fredyZone.channelsSummary[0].share + fredyZone.channelsSummary[1].share).toBeCloseTo(100, 1);
  });
});
