// ============================================================================
// COORDENADAS GPS REALES DE CENTROS COMERCIALES Y SECTORES POR CIUDAD
// Permite ubicar cada tienda dentro de su ciudad cuando se filtra por ciudad
// ============================================================================

const STORE_LANDMARKS_BY_CITY = {
  cali: [
    { patterns: ['chipichape'], lat: 3.4757, lon: -76.5276, zone: 'CC Chipichape (Norte)' },
    { patterns: ['jardin plaza'], lat: 3.3688, lon: -76.5289, zone: 'CC Jardín Plaza (Sur)' },
    { patterns: ['unicentro'], lat: 3.3736, lon: -76.5396, zone: 'CC Unicentro (Sur)' },
    { patterns: ['palmetto'], lat: 3.4139, lon: -76.5403, zone: 'CC Palmetto Plaza' },
    { patterns: ['cosmocentro'], lat: 3.4143, lon: -76.5476, zone: 'CC Cosmocentro' },
    { patterns: ['calima'], lat: 3.4847, lon: -76.4945, zone: 'CC Calima (Norte)' },
    { patterns: ['unico 1'], lat: 3.4676, lon: -76.4998, zone: 'CC Único 1 (Salomia)' },
    { patterns: ['unico 2'], lat: 3.4694, lon: -76.4981, zone: 'CC Único 2 (Salomia)' },
    { patterns: ['mall plaza'], lat: 3.4152, lon: -76.5378, zone: 'Mallplaza Cali' },
    { patterns: ['plaza q'], lat: 3.4510, lon: -76.5335, zone: 'Plaza Q (Centro)' },
    { patterns: ['alameda'], lat: 3.4357, lon: -76.5394, zone: 'Barrio Alameda' },
    { patterns: ['calle 23'], lat: 3.4555, lon: -76.5240, zone: 'Calle 23 (Centro)' },
    { patterns: ['calle 13'], lat: 3.4518, lon: -76.5305, zone: 'Centro Calle 13' },
    { patterns: ['centro 1', 'centro'], lat: 3.4534, lon: -76.5326, zone: 'Centro Cali' },
  ],
  bogota: [
    { patterns: ['outlet las americas'], lat: 4.6295, lon: -74.1173, zone: 'Outlet de las Américas' },
    { patterns: ['plaza de las americas'], lat: 4.6184, lon: -74.1355, zone: 'CC Plaza de las Américas' },
    { patterns: ['nuestro bogota'], lat: 4.6877, lon: -74.1168, zone: 'CC Nuestro Bogotá' },
  ],
  medellin: [
    { patterns: ['santa fe'], lat: 6.1972, lon: -75.5742, zone: 'CC Santafé (El Poblado)' },
    { patterns: ['molinos'], lat: 6.2333, lon: -75.6042, zone: 'CC Los Molinos (Belén)' },
    { patterns: ['florida'], lat: 6.2708, lon: -75.5777, zone: 'CC Florida (Robledo)' },
    { patterns: ['aventura'], lat: 6.2636, lon: -75.5675, zone: 'CC Aventura (Norte)' },
    { patterns: ['carabobo'], lat: 6.2518, lon: -75.5688, zone: 'Carabobo Centro' },
    { patterns: ['centro'], lat: 6.2484, lon: -75.5656, zone: 'Centro Medellín' },
  ],
  envigado: [
    { patterns: ['viva'], lat: 6.1779, lon: -75.5917, zone: 'CC Viva Envigado' },
  ],
  sabaneta: [
    { patterns: ['etapa 1'], lat: 6.1610, lon: -75.6048, zone: 'CC Mayorca Etapa 1' },
    { patterns: ['mayorca'], lat: 6.1602, lon: -75.6056, zone: 'CC Mayorca Mega Plaza' },
  ],
  bello: [
    { patterns: ['fabricato'], lat: 6.3324, lon: -75.5572, zone: 'CC Parque Fabricato' },
  ],
  rionegro: [
    { patterns: ['san nicolas'], lat: 6.1497, lon: -75.3775, zone: 'CC San Nicolás' },
  ],
  barranquilla: [
    { patterns: ['portal'], lat: 10.9906, lon: -74.7897, zone: 'CC Portal del Prado' },
    { patterns: ['unico'], lat: 10.9964, lon: -74.8122, zone: 'CC Único Barranquilla' },
    { patterns: ['alegra'], lat: 10.9469, lon: -74.7966, zone: 'CC Parque Alegra' },
  ],
  soledad: [
    { patterns: ['gran plaza'], lat: 10.9098, lon: -74.7695, zone: 'CC Gran Plaza del Sol' },
    { patterns: ['nuestro atlantico'], lat: 10.9163, lon: -74.7872, zone: 'CC Nuestro Atlántico' },
  ],
  cartagena: [
    { patterns: ['caribe plaza'], lat: 10.4150, lon: -75.5342, zone: 'CC Caribe Plaza' },
    { patterns: ['mall plaza'], lat: 10.4259, lon: -75.5416, zone: 'Mallplaza El Castillo' },
    { patterns: ['castellana'], lat: 10.3976, lon: -75.4950, zone: 'CC La Castellana' },
    { patterns: ['san fernando'], lat: 10.3831, lon: -75.4795, zone: 'CC San Fernando' },
    { patterns: ['outlet del bosque', 'bosque'], lat: 10.3941, lon: -75.5248, zone: 'Outlet del Bosque' },
    { patterns: ['gran manzana'], lat: 10.4027, lon: -75.4622, zone: 'CC La Gran Manzana' },
  ],
  santa_marta: [
    { patterns: ['buenavista'], lat: 11.2179, lon: -74.1846, zone: 'CC Buenavista' },
    { patterns: ['centro'], lat: 11.2430, lon: -74.2111, zone: 'Centro Santa Marta' },
  ],
  valledupar: [
    { patterns: ['guatapuri'], lat: 10.4836, lon: -73.2498, zone: 'CC Guatapurí Plaza' },
    { patterns: ['mayales'], lat: 10.4535, lon: -73.2414, zone: 'CC Mayales Plaza' },
  ],
  monteria: [
    { patterns: ['alamedas'], lat: 8.7640, lon: -75.8758, zone: 'CC Alamedas' },
    { patterns: ['nuestro'], lat: 8.7385, lon: -75.8648, zone: 'CC Nuestro Montería' },
    { patterns: ['monteria'], lat: 8.7565, lon: -75.8878, zone: 'Centro Montería' },
  ],
  sincelejo: [
    { patterns: ['guacari'], lat: 9.2950, lon: -75.3836, zone: 'CC Parque Comercial Guacarí' },
    { patterns: ['centro'], lat: 9.3048, lon: -75.3978, zone: 'Centro Sincelejo' },
  ],
  cucuta: [
    { patterns: ['ventura'], lat: 7.8902, lon: -72.4954, zone: 'CC Ventura Plaza' },
    { patterns: ['jardin plaza'], lat: 7.9212, lon: -72.4872, zone: 'CC Jardín Plaza' },
    { patterns: ['unicentro'], lat: 7.8965, lon: -72.4807, zone: 'CC Unicentro Cúcuta' },
    { patterns: ['centro 2'], lat: 7.8870, lon: -72.5050, zone: 'Centro 2 Cúcuta' },
    { patterns: ['centro'], lat: 7.8891, lon: -72.5078, zone: 'Centro Cúcuta' },
  ],
  bucaramanga: [
    { patterns: ['cacique'], lat: 7.0997, lon: -73.1066, zone: 'CC Cacique' },
    { patterns: ['unico'], lat: 7.1102, lon: -73.1128, zone: 'CC Único Bucaramanga' },
    { patterns: ['megamall'], lat: 7.1292, lon: -73.1160, zone: 'CC Megamall' },
  ],
  palmira: [
    { patterns: ['llanogrande'], lat: 3.5335, lon: -76.3168, zone: 'CC Llanogrande Plaza' },
    { patterns: ['unicentro'], lat: 3.5497, lon: -76.2925, zone: 'CC Unicentro Palmira' },
    { patterns: ['centro 2'], lat: 3.5378, lon: -76.3010, zone: 'Centro 2 Palmira' },
    { patterns: ['centro'], lat: 3.5396, lon: -76.3042, zone: 'Centro Palmira' },
  ],
  tulua: [
    { patterns: ['herradura'], lat: 4.0928, lon: -76.1912, zone: 'CC La Herradura' },
    { patterns: ['super centro', 'la 14'], lat: 4.0882, lon: -76.1980, zone: 'CC Super Centro La 14' },
    { patterns: ['calle 27'], lat: 4.0842, lon: -76.1950, zone: 'Centro Calle 27' },
    { patterns: ['centro'], lat: 4.0861, lon: -76.1968, zone: 'Centro Tuluá' },
  ],
  buga: [
    { patterns: ['buga plaza'], lat: 3.9096, lon: -76.2994, zone: 'CC Buga Plaza' },
    { patterns: ['centro'], lat: 3.9005, lon: -76.2975, zone: 'Centro Buga' },
  ],
  cartago: [
    { patterns: ['nuestro'], lat: 4.7367, lon: -75.9235, zone: 'CC Nuestro Cartago' },
    { patterns: ['centro'], lat: 4.7464, lon: -75.9117, zone: 'Centro Cartago' },
  ],
  yumbo: [
    { patterns: ['unico'], lat: 3.5750, lon: -76.4945, zone: 'CC Único Yumbo' },
    { patterns: ['centro'], lat: 3.5841, lon: -76.4962, zone: 'Yumbo Centro' },
  ],
  pereira: [
    { patterns: ['unicentro'], lat: 4.8127, lon: -75.7366, zone: 'CC Unicentro Pereira' },
    { patterns: ['victoria'], lat: 4.8143, lon: -75.6914, zone: 'CC Victoria Plaza' },
    { patterns: ['centro'], lat: 4.8133, lon: -75.6961, zone: 'Centro Pereira' },
  ],
  armenia: [
    { patterns: ['unicentro'], lat: 4.5399, lon: -75.6648, zone: 'CC Unicentro Armenia' },
    { patterns: ['centro 2'], lat: 4.5348, lon: -75.6750, zone: 'Centro 2 Armenia' },
    { patterns: ['centro'], lat: 4.5335, lon: -75.6780, zone: 'Centro Armenia' },
  ],
  popayan: [
    { patterns: ['campanario'], lat: 2.4563, lon: -76.5976, zone: 'CC Campanario' },
    { patterns: ['terra plaza'], lat: 2.4787, lon: -76.5827, zone: 'CC Terra Plaza' },
    { patterns: ['centro 2'], lat: 2.4426, lon: -76.6050, zone: 'Centro 2 Popayán' },
    { patterns: ['centro'], lat: 2.4418, lon: -76.6080, zone: 'Centro Popayán' },
  ],
  pasto: [
    { patterns: ['carpa', 'outlet'], lat: 1.2199, lon: -77.2684, zone: 'Carpa CC Outlet Único Pasto' },
    { patterns: ['unicentro'], lat: 1.2248, lon: -77.2837, zone: 'CC Unicentro Pasto' },
    { patterns: ['unico'], lat: 1.2194, lon: -77.2692, zone: 'CC Único Pasto' },
    { patterns: ['centro'], lat: 1.2136, lon: -77.2811, zone: 'Centro Pasto' },
    { patterns: ['pasto'], lat: 1.2102, lon: -77.2775, zone: 'Pasto Nariño' },
  ],
  ipiales: [
    { patterns: ['gran plaza'], lat: 0.8340, lon: -77.6480, zone: 'CC Gran Plaza Ipiales' },
    { patterns: ['centro'], lat: 0.8260, lon: -77.6410, zone: 'Centro Ipiales' },
  ],
  neiva: [
    { patterns: ['san pedro'], lat: 2.9488, lon: -75.2869, zone: 'CC San Pedro Plaza' },
    { patterns: ['unico'], lat: 2.9560, lon: -75.2912, zone: 'CC Único Neiva' },
    { patterns: ['unicentro'], lat: 2.9056, lon: -75.2830, zone: 'CC Unicentro Neiva' },
    { patterns: ['santa lucia'], lat: 2.9375, lon: -75.2768, zone: 'CC Santa Lucía Plaza' },
    { patterns: ['centro'], lat: 2.9273, lon: -75.2896, zone: 'Centro Neiva' },
  ],
  ibague: [
    { patterns: ['estacion'], lat: 4.4427, lon: -75.2060, zone: 'CC La Estación' },
    { patterns: ['centro'], lat: 4.4446, lon: -75.2424, zone: 'Centro Ibagué' },
  ],
  villavicencio: [
    { patterns: ['viva'], lat: 4.1328, lon: -73.6361, zone: 'CC Viva Villavicencio' },
    { patterns: ['unico'], lat: 4.1462, lon: -73.6122, zone: 'CC Único Villavicencio' },
    { patterns: ['villavicencio'], lat: 4.1514, lon: -73.6378, zone: 'Centro Villavicencio' },
  ],
  yopal: [
    { patterns: ['unicentro'], lat: 5.3248, lon: -72.3935, zone: 'CC Unicentro Yopal' },
    { patterns: ['centro'], lat: 5.3378, lon: -72.3959, zone: 'Centro Yopal' },
  ],
  florencia: [
    { patterns: ['gran plaza'], lat: 1.6220, lon: -75.6050, zone: 'CC Gran Plaza Florencia' },
    { patterns: ['florencia'], lat: 1.6144, lon: -75.6085, zone: 'Centro Florencia' },
  ],
  pitalito: [
    { patterns: ['san antonio'], lat: 1.8590, lon: -76.0465, zone: 'CC San Antonio Plaza' },
    { patterns: ['pitalito'], lat: 1.8520, lon: -76.0510, zone: 'Centro Pitalito' },
  ],
};

function normText(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Resuelve la ubicación GPS exacta (lat, lon) de una tienda dentro de su ciudad.
 */
export function resolveStoreCoordinates(store, cityGeo) {
  const baseLat = Number(cityGeo?.lat) || 4.6097;
  const baseLon = Number(cityGeo?.lon) || -74.0817;
  const list = STORE_LANDMARKS_BY_CITY[cityGeo?.cityId];
  if (!list) {
    return { lat: baseLat, lon: baseLon, zoneLabel: cityGeo?.cityName || 'Centro' };
  }
  const n = normText(store?.name || '');
  for (const lm of list) {
    if (lm.patterns.some((p) => n.includes(p))) {
      return { lat: lm.lat, lon: lm.lon, zoneLabel: lm.zone };
    }
  }
  return { lat: baseLat, lon: baseLon, zoneLabel: cityGeo?.cityName || 'Centro' };
}

/**
 * Separa automáticamente tiendas que comparten exactamente el mismo centro comercial
 * (ej. Q018 y QST504 en CC Jardín Plaza) en un micro-anillo limpio para que nunca se tapen.
 */
export function spreadCoincidentStoreCoords(storesWithCoords, radiusDeg = 0.0022) {
  const groups = new Map();
  storesWithCoords.forEach((item, idx) => {
    const key = `${item.lat.toFixed(4)}_${item.lon.toFixed(4)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(idx);
  });

  const result = storesWithCoords.map((item) => ({ ...item }));
  groups.forEach((indices) => {
    if (indices.length <= 1) return;
    const count = indices.length;
    indices.forEach((origIdx, k) => {
      const angle = (2 * Math.PI * k) / count - Math.PI / 4;
      const r = radiusDeg * (count > 4 ? 1.35 : 1);
      result[origIdx] = {
        ...result[origIdx],
        lat: Number((result[origIdx].lat + Math.sin(angle) * r).toFixed(6)),
        lon: Number((result[origIdx].lon + Math.cos(angle) * r * 1.1).toFixed(6)),
        hasOffset: true,
      };
    });
  });

  return result;
}
