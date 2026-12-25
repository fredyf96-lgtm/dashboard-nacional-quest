import { describe, it, expect } from 'vitest';
import { INITIAL_CONFIG, createEmptyStoreRecords } from '../data';
import { computeDashboardAnalytics } from '../engine/metricsEngine';
import { buildExecutiveWhatsAppMessage } from '../engine/whatsappReports';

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
});
