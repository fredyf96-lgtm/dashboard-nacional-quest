import { describe, it, expect } from 'vitest';
import { STORES_CATALOG } from '../data';
import {
  resolveStoreGeography,
  aggregateRegionalAnalytics,
} from '../config/colombiaGeo';

describe('Mapeo geográfico de Colombia (colombiaGeo)', () => {
  it('mapea el 100% de las tiendas físicas del catálogo nacional a una ciudad y departamento real', () => {
    const unmatched = [];
    STORES_CATALOG.forEach((st) => {
      const geo = resolveStoreGeography(st);
      if (geo.cityName === 'Otras Ciudades / Nacional') {
        unmatched.push(`${st.id}: ${st.name}`);
      }
    });
    expect(unmatched).toEqual([]);
  });

  it('distingue correctamente casos homónimos como Florida Valle vs Medellin CC Florida y La Unión Valle vs Nariño', () => {
    const flValle = resolveStoreGeography({ id: 'FQ006', name: 'FQ006 - Florida - Valle del Cauca' });
    const medFlorida = resolveStoreGeography({ id: 'Q076', name: 'Q076 - Medellin - Cc Florida' });
    const unionNar = resolveStoreGeography({ id: 'FQ091', name: 'FQ91 - La Unión - Nariño' });
    const unionVal = resolveStoreGeography({ id: 'FQ045', name: 'FQ045-LA UNION - Valle del Cauca' });

    expect(flValle.cityName).toBe('Florida');
    expect(flValle.departmentId).toBe('vac');
    expect(medFlorida.cityName).toBe('Medellín');
    expect(medFlorida.departmentId).toBe('ant');
    expect(unionNar.departmentId).toBe('nar');
    expect(unionVal.departmentId).toBe('vac');
  });

  it('calcula agregados por ciudad y región excluyendo tiendas nuevas del crecimiento YoY', () => {
    const sampleStores = [
      { id: 'Q003', name: 'Q003 - Cali - Calle 23', sales: 12000000, salesLY: 10000000, ppto: 11000000, units: 120, tickets: 60, sTraffic: 300, sTickets: 60, impactNet: 500000 },
      { id: 'Q120', name: 'Q120 - Cali - Plaza Q', sales: 4000000, salesLY: 0, ppto: 4000000, units: 40, tickets: 20, sTraffic: 0, sTickets: 0, impactNet: 0 },
      { id: 'Q129', name: 'Q129 - Bogota - Plaza', sales: 9000000, salesLY: 10000000, ppto: 10000000, units: 90, tickets: 45, sTraffic: 200, sTickets: 45, impactNet: -300000 },
    ];

    const res = aggregateRegionalAnalytics(sampleStores);
    const cali = res.cities.find((c) => c.id === 'cali');
    const bogota = res.cities.find((c) => c.id === 'bogota');

    expect(cali.storesCount).toBe(2);
    expect(cali.sales).toBe(16000000);
    expect(cali.newStoresCount).toBe(1);
    // Crecimiento de Cali debe ser +20% (12M vs 10M), NO +60%
    expect(cali.varSalesYoY).toBeCloseTo(20, 1);

    expect(bogota.varSalesYoY).toBeCloseTo(-10, 1);
    expect(res.regions.length).toBe(2);
  });

  it('asigna ubicaciones reales por centro comercial y separa tiendas en el mismo mall', () => {
    const caliStores = [
      { id: 'Q021', name: 'Q021 - Cali - Cc Chipichape', sales: 10000000, salesLY: 9000000, ppto: 10000000 },
      { id: 'Q018', name: 'Q018 - Cali - Cc Jardin Plaza', sales: 12000000, salesLY: 11000000, ppto: 11000000 },
      { id: 'QST504', name: 'QST504 - Cali - Cc Jardin Plaza', sales: 8000000, salesLY: 7000000, ppto: 8000000 },
    ];

    const res = aggregateRegionalAnalytics(caliStores);
    const cali = res.cities.find((c) => c.id === 'cali');
    const chipi = cali.stores.find((s) => s.id === 'Q021');
    const jp1 = cali.stores.find((s) => s.id === 'Q018');
    const jp2 = cali.stores.find((s) => s.id === 'QST504');

    // Chipichape (norte) debe estar al norte de Jardín Plaza (sur)
    expect(chipi.lat).toBeGreaterThan(jp1.lat + 0.05);
    // Dos tiendas en el mismo CC Jardín Plaza deben quedar separadas para no taparse
    expect(jp1.lat !== jp2.lat || jp1.lon !== jp2.lon).toBe(true);
  });
});
