// ============================================================================
// GEOGRAFÍA COMERCIAL DE COLOMBIA (REGIONES, DEPARTAMENTOS Y CIUDADES QUEST)
// Proyección calibrada sobre @svg-maps/colombia (viewBox 0 0 613 694) + GPS real
// ============================================================================

import {
  resolveStoreCoordinates,
  spreadCoincidentStoreCoords,
} from './storeLocations';

export function projectColombiaLatLon(lat, lon) {
  const x = Math.max(18, Math.min(596, Number((42.3896 * lon + 3452.8078).toFixed(1))));
  const y = Math.max(14, Math.min(684, Number((-40.0203 * lat + 515.6515).toFixed(1))));
  return { x, y };
}

export const COLOMBIA_REGIONS = [
  {
    id: 'VALLE_PACIFICO',
    name: 'Valle y Pacífico',
    shortName: 'Valle / Pacífico',
    accent: '#0D9488',
    mapFill: '#CCFBF1',
    mapStroke: '#0F766E',
    departments: ['vac', 'cau', 'nar'],
  },
  {
    id: 'ANTIOQUIA_CHOCO',
    name: 'Antioquia y Chocó',
    shortName: 'Antioquia / Chocó',
    accent: '#0284C7',
    mapFill: '#E0F2FE',
    mapStroke: '#0369A1',
    departments: ['ant', 'cho'],
  },
  {
    id: 'EJE_CAFETERO',
    name: 'Eje Cafetero',
    shortName: 'Eje Cafetero',
    accent: '#059669',
    mapFill: '#D1FAE5',
    mapStroke: '#047857',
    departments: ['ris', 'qui', 'cal'],
  },
  {
    id: 'CARIBE',
    name: 'Región Caribe',
    shortName: 'Caribe',
    accent: '#D97706',
    mapFill: '#FEF3C7',
    mapStroke: '#B45309',
    departments: ['atl', 'bol', 'mag', 'lag', 'ces', 'cor', 'suc', 'sap'],
  },
  {
    id: 'CENTRO_BOGOTA',
    name: 'Centro, Bogotá y Sur Andino',
    shortName: 'Centro / Bogotá',
    accent: '#4F46E5',
    mapFill: '#E0E7FF',
    mapStroke: '#4338CA',
    departments: ['dc', 'cun', 'boy', 'tol', 'hui'],
  },
  {
    id: 'SANTANDERES',
    name: 'Santanderes',
    shortName: 'Santanderes',
    accent: '#E11D48',
    mapFill: '#FFE4E6',
    mapStroke: '#BE123C',
    departments: ['san', 'nsa'],
  },
  {
    id: 'ORINOQUIA_AMAZONIA',
    name: 'Orinoquía y Amazonía',
    shortName: 'Llanos / Amazonía',
    accent: '#7C3AED',
    mapFill: '#EDE9FE',
    mapStroke: '#6D28D9',
    departments: ['met', 'cas', 'ara', 'vid', 'caq', 'put', 'guv', 'ama', 'gua', 'vau'],
  },
  {
    id: 'NACIONAL_DIGITAL',
    name: 'E-Commerce y Canales Especiales',
    shortName: 'E-Commerce / Esp.',
    accent: '#0F172A',
    mapFill: '#F1F5F9',
    mapStroke: '#334155',
    departments: [],
  },
];

export const REGION_BY_ID = Object.fromEntries(
  COLOMBIA_REGIONS.map((r) => [r.id, r])
);

export const DEPARTMENT_INFO = {
  ama: { name: 'Amazonas', region: 'ORINOQUIA_AMAZONIA' },
  ant: { name: 'Antioquia', region: 'ANTIOQUIA_CHOCO' },
  ara: { name: 'Arauca', region: 'ORINOQUIA_AMAZONIA' },
  atl: { name: 'Atlántico', region: 'CARIBE' },
  dc: { name: 'Bogotá D.C.', region: 'CENTRO_BOGOTA' },
  bol: { name: 'Bolívar', region: 'CARIBE' },
  boy: { name: 'Boyacá', region: 'CENTRO_BOGOTA' },
  cal: { name: 'Caldas', region: 'EJE_CAFETERO' },
  caq: { name: 'Caquetá', region: 'ORINOQUIA_AMAZONIA' },
  cas: { name: 'Casanare', region: 'ORINOQUIA_AMAZONIA' },
  cau: { name: 'Cauca', region: 'VALLE_PACIFICO' },
  ces: { name: 'Cesar', region: 'CARIBE' },
  cho: { name: 'Chocó', region: 'ANTIOQUIA_CHOCO' },
  cor: { name: 'Córdoba', region: 'CARIBE' },
  cun: { name: 'Cundinamarca', region: 'CENTRO_BOGOTA' },
  gua: { name: 'Guainía', region: 'ORINOQUIA_AMAZONIA' },
  guv: { name: 'Guaviare', region: 'ORINOQUIA_AMAZONIA' },
  hui: { name: 'Huila', region: 'CENTRO_BOGOTA' },
  lag: { name: 'La Guajira', region: 'CARIBE' },
  mag: { name: 'Magdalena', region: 'CARIBE' },
  met: { name: 'Meta', region: 'ORINOQUIA_AMAZONIA' },
  nar: { name: 'Nariño', region: 'VALLE_PACIFICO' },
  nsa: { name: 'Norte de Santander', region: 'SANTANDERES' },
  put: { name: 'Putumayo', region: 'ORINOQUIA_AMAZONIA' },
  qui: { name: 'Quindío', region: 'EJE_CAFETERO' },
  ris: { name: 'Risaralda', region: 'EJE_CAFETERO' },
  sap: { name: 'San Andrés y Providencia', region: 'CARIBE' },
  san: { name: 'Santander', region: 'SANTANDERES' },
  suc: { name: 'Sucre', region: 'CARIBE' },
  tol: { name: 'Tolima', region: 'CENTRO_BOGOTA' },
  vac: { name: 'Valle del Cauca', region: 'VALLE_PACIFICO' },
  vid: { name: 'Vichada', region: 'ORINOQUIA_AMAZONIA' },
  vau: { name: 'Vaupés', region: 'ORINOQUIA_AMAZONIA' },
};

export const CLIMATE_CATALOG = [
  {
    id: 'CALIDO',
    label: 'Clima Cálido',
    shortLabel: 'Cálido',
    tempRange: '24°C - 34°C',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    accent: '#D97706',
    dot: '#F59E0B',
  },
  {
    id: 'TEMPLADO',
    label: 'Clima Templado',
    shortLabel: 'Templado',
    tempRange: '18°C - 23°C',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    accent: '#059669',
    dot: '#10B981',
  },
  {
    id: 'FRIO',
    label: 'Clima Frío',
    shortLabel: 'Frío',
    tempRange: '10°C - 17°C',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    accent: '#0284C7',
    dot: '#0EA5E9',
  },
  {
    id: 'DIGITAL',
    label: 'Nacional / Digital',
    shortLabel: 'Digital',
    tempRange: 'Todos los climas',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    accent: '#475569',
    dot: '#64748B',
  },
];

export const CLIMATE_INFO = Object.fromEntries(
  CLIMATE_CATALOG.map((c) => [c.id, c])
);

// Líneas de producto con alta sensibilidad climática para alertas y recomendaciones al área de producto
export const CLIMATE_LINE_AFFINITY = {
  CALIDO: {
    priorityLines: [
      'bermuda',
      'short',
      'pantaloneta',
      'sandalias',
      'camiseta',
      'camiseta especial',
      'camiseta premium',
      'polo',
      'blusa',
      'vestido',
      'gorra',
    ],
    lowAffinityLines: ['chaqueta', 'sweater', 'buzo', 'chaleco'],
    reasonByLine: {
      bermuda: 'prenda ancla de altísima rotación en clima cálido',
      short: 'categoría clave de verano/clima cálido para impulsar unidades y APF',
      pantaloneta: 'alta demanda en zonas cálidas y vacacionales',
      sandalias: 'complemento natural de alta salida en clima cálido',
      camiseta: 'básico de primera necesidad y mayor tráfico en clima cálido',
      'camiseta especial': 'impulsor clave de ticket promedio en clima cálido',
      'camiseta premium': 'diferenciador de margen y ticket en clima cálido',
      polo: 'categoría líder en venta masculina de clima cálido',
      blusa: 'prenda superior de alta rotación femenina en clima cálido',
      vestido: 'categoría clave de clima cálido que eleva PPF',
      gorra: 'accesorio de alta salida por clima soleado para subir APF',
    },
  },
  FRIO: {
    priorityLines: [
      'chaqueta',
      'buzo',
      'sweater',
      'chaleco',
      'jean',
      'pantalon',
      'camisa',
      'zapatos',
    ],
    lowAffinityLines: ['bermuda', 'short', 'pantaloneta', 'sandalias'],
    reasonByLine: {
      chaqueta: 'prenda de alto ticket (PPF) indispensable en clima frío',
      buzo: 'categoría ancla de alta rotación en ciudades frías',
      sweater: 'prenda clave de abrigo y margen en clima frío',
      chaleco: 'complemento de tercera prenda que eleva APF en clima frío',
      jean: 'base comercial esencial de todo el año en clima frío',
      pantalon: 'categoría clave para venta diaria y formal en clima frío',
      camisa: 'prenda superior esencial de rotación constante en clima frío',
      zapatos: 'categoría de ticket alto muy relevante en clima frío',
    },
  },
  TEMPLADO: {
    priorityLines: [
      'jean',
      'camiseta',
      'camiseta especial',
      'camiseta premium',
      'polo',
      'camisa',
      'pantalon',
      'blusa',
      'buzo',
      'chaqueta',
      'bermuda',
    ],
    lowAffinityLines: [],
    reasonByLine: {
      jean: 'categoría columna vertebral de la venta en clima templado',
      camiseta: 'básico de mayor rotación diaria en clima templado',
      polo: 'categoría estable de alta contribución en clima templado',
      camisa: 'clave para mantener ticket promedio en clima templado',
      pantalon: 'categoría base de venta constante',
      blusa: 'impulsor principal del portafolio femenino en clima templado',
      buzo: 'tercera prenda ideal para noches frescas en clima templado',
      chaqueta: 'generador de ticket promedio (PPF) en clima templado',
      bermuda: 'importante para fines de semana y días cálidos',
    },
  },
  DIGITAL: {
    priorityLines: [
      'jean',
      'camiseta',
      'polo',
      'bermuda',
      'camisa',
      'pantalon',
      'buzo',
      'chaqueta',
      'zapatos',
    ],
    lowAffinityLines: [],
    reasonByLine: {},
  },
};

export function getClimateLineRelevance(climateId, descLinea) {
  const climate = CLIMATE_INFO[climateId] ? climateId : 'TEMPLADO';
  const normLine = normalizeGeoText(descLinea || '');
  const config = CLIMATE_LINE_AFFINITY[climate] || CLIMATE_LINE_AFFINITY.TEMPLADO;

  const isPriority = config.priorityLines.some(
    (p) => normLine === p || normLine.includes(p)
  );
  const isLowAffinity = config.lowAffinityLines.some(
    (p) => normLine === p || normLine.includes(p)
  );
  const reasonKeys = Object.keys(config.reasonByLine || {}).sort(
    (a, b) => b.length - a.length
  );
  const matchedKey =
    reasonKeys.find((k) => normLine === k) ||
    reasonKeys.find((k) => normLine.includes(k));

  return {
    climate,
    climateLabel: CLIMATE_INFO[climate].label,
    isPriority,
    isLowAffinity,
    salesReason:
      (matchedKey && config.reasonByLine[matchedKey]) ||
      (isPriority
        ? `categoría estratégica para ${CLIMATE_INFO[climate].label.toLowerCase()}`
        : isLowAffinity
        ? `línea de menor afinidad en ${CLIMATE_INFO[climate].label.toLowerCase()}`
        : `categoría complementaria para ${CLIMATE_INFO[climate].label.toLowerCase()}`),
  };
}

// Catálogo de ciudades con latitud, longitud, clima y patrones de coincidencia
// Nota: el orden importa para evitar colisiones (ej. "La Unión - Nariño" antes de "La Unión - Valle")
const RAW_CITIES = [
  // Valle del Cauca
  { id: 'cali', name: 'Cali', dept: 'vac', climate: 'CALIDO', lat: 3.4516, lon: -76.5320, patterns: ['cali'] },
  { id: 'palmira', name: 'Palmira', dept: 'vac', climate: 'CALIDO', lat: 3.5394, lon: -76.3036, patterns: ['palmira'] },
  { id: 'tulua', name: 'Tuluá', dept: 'vac', climate: 'CALIDO', lat: 4.0847, lon: -76.1954, patterns: ['tulua'] },
  { id: 'buga', name: 'Buga', dept: 'vac', climate: 'CALIDO', lat: 3.9009, lon: -76.2978, patterns: ['buga'] },
  { id: 'cartago', name: 'Cartago', dept: 'vac', climate: 'CALIDO', lat: 4.7464, lon: -75.9117, patterns: ['cartago'] },
  { id: 'buenaventura', name: 'Buenaventura', dept: 'vac', climate: 'CALIDO', lat: 3.8801, lon: -77.0312, patterns: ['buenaventura'] },
  { id: 'yumbo', name: 'Yumbo', dept: 'vac', climate: 'CALIDO', lat: 3.5823, lon: -76.4915, patterns: ['yumbo'] },
  { id: 'jamundi', name: 'Jamundí', dept: 'vac', climate: 'CALIDO', lat: 3.2610, lon: -76.5364, patterns: ['jamundi'] },
  { id: 'florida', name: 'Florida', dept: 'vac', climate: 'CALIDO', lat: 3.3223, lon: -76.2386, patterns: ['florida - valle', 'florida valle'] },
  { id: 'candelaria', name: 'Candelaria', dept: 'vac', climate: 'CALIDO', lat: 3.4067, lon: -76.3482, patterns: ['candelaria'] },
  { id: 'pradera', name: 'Pradera', dept: 'vac', climate: 'CALIDO', lat: 3.4211, lon: -76.2442, patterns: ['pradera'] },
  { id: 'dagua', name: 'Dagua', dept: 'vac', climate: 'CALIDO', lat: 3.6569, lon: -76.6914, patterns: ['dagua'] },
  { id: 'darien', name: 'Calima Darién', dept: 'vac', climate: 'TEMPLADO', lat: 3.9306, lon: -76.4900, patterns: ['darien'] },
  { id: 'cerrito', name: 'El Cerrito', dept: 'vac', climate: 'CALIDO', lat: 3.6853, lon: -76.3137, patterns: ['cerrito'] },
  { id: 'caicedonia', name: 'Caicedonia', dept: 'vac', climate: 'TEMPLADO', lat: 4.3324, lon: -75.8266, patterns: ['caicedonia'] },
  { id: 'sevilla', name: 'Sevilla', dept: 'vac', climate: 'TEMPLADO', lat: 4.2689, lon: -75.9361, patterns: ['sevilla'] },
  { id: 'roldanillo', name: 'Roldanillo', dept: 'vac', climate: 'CALIDO', lat: 4.4122, lon: -76.1544, patterns: ['roldanillo'] },
  { id: 'zarzal', name: 'Zarzal', dept: 'vac', climate: 'CALIDO', lat: 4.3944, lon: -76.0719, patterns: ['zarzal'] },
  { id: 'la_union_narino', name: 'La Unión (Nariño)', dept: 'nar', climate: 'TEMPLADO', lat: 1.6045, lon: -77.1315, patterns: ['la union - narino', 'la union narino'] },
  { id: 'la_union_valle', name: 'La Unión (Valle)', dept: 'vac', climate: 'CALIDO', lat: 4.5328, lon: -76.1031, patterns: ['la union - valle', 'la union valle', 'la union'] },

  // Cauca y Nariño
  { id: 'popayan', name: 'Popayán', dept: 'cau', climate: 'TEMPLADO', lat: 2.4448, lon: -76.6147, patterns: ['popayan'] },
  { id: 'santander_quilichao', name: 'Santander de Quilichao', dept: 'cau', climate: 'CALIDO', lat: 3.0094, lon: -76.4849, patterns: ['santander de quilichao', 'quilichao'] },
  { id: 'puerto_tejada', name: 'Puerto Tejada', dept: 'cau', climate: 'CALIDO', lat: 3.2347, lon: -76.4161, patterns: ['puerto tejada'] },
  { id: 'piendamo', name: 'Piendamó', dept: 'cau', climate: 'TEMPLADO', lat: 2.6406, lon: -76.5269, patterns: ['piendamo'] },
  { id: 'el_bordo', name: 'El Bordo', dept: 'cau', climate: 'CALIDO', lat: 2.1167, lon: -76.9833, patterns: ['el bordo'] },
  { id: 'pasto', name: 'Pasto', dept: 'nar', climate: 'FRIO', lat: 1.2136, lon: -77.2811, patterns: ['pasto'] },
  { id: 'ipiales', name: 'Ipiales', dept: 'nar', climate: 'FRIO', lat: 0.8280, lon: -77.6419, patterns: ['ipiales'] },
  { id: 'tuquerres', name: 'Túquerres', dept: 'nar', climate: 'FRIO', lat: 1.0872, lon: -77.6186, patterns: ['tuquerres'] },
  { id: 'tumaco', name: 'Tumaco', dept: 'nar', climate: 'CALIDO', lat: 1.8067, lon: -78.7647, patterns: ['tumaco'] },

  // Antioquia y Chocó
  { id: 'medellin', name: 'Medellín', dept: 'ant', climate: 'TEMPLADO', lat: 6.2476, lon: -75.5658, patterns: ['medellin'] },
  { id: 'envigado', name: 'Envigado', dept: 'ant', climate: 'TEMPLADO', lat: 6.1759, lon: -75.5917, patterns: ['envigado'] },
  { id: 'sabaneta', name: 'Sabaneta', dept: 'ant', climate: 'TEMPLADO', lat: 6.1515, lon: -75.6166, patterns: ['sabaneta'] },
  { id: 'bello', name: 'Bello', dept: 'ant', climate: 'TEMPLADO', lat: 6.3373, lon: -75.5579, patterns: ['bello'] },
  { id: 'rionegro', name: 'Rionegro', dept: 'ant', climate: 'FRIO', lat: 6.1552, lon: -75.3737, patterns: ['rionegro'] },
  { id: 'apartado', name: 'Apartadó', dept: 'ant', climate: 'CALIDO', lat: 7.8829, lon: -76.6259, patterns: ['apartado'] },
  { id: 'quibdo', name: 'Quibdó', dept: 'cho', climate: 'CALIDO', lat: 5.6947, lon: -76.6611, patterns: ['quibdo'] },
  { id: 'istmina', name: 'Istmina', dept: 'cho', climate: 'CALIDO', lat: 5.1606, lon: -76.6839, patterns: ['istmina'] },

  // Eje Cafetero
  { id: 'pereira', name: 'Pereira', dept: 'ris', climate: 'TEMPLADO', lat: 4.8087, lon: -75.6906, patterns: ['pereira'] },
  { id: 'dosquebradas', name: 'Dosquebradas', dept: 'ris', climate: 'TEMPLADO', lat: 4.8359, lon: -75.6725, patterns: ['dosquebradas'] },
  { id: 'santa_rosa_cabal', name: 'Santa Rosa de Cabal', dept: 'ris', climate: 'TEMPLADO', lat: 4.8681, lon: -75.6214, patterns: ['santa rosa'] },
  { id: 'la_virginia', name: 'La Virginia', dept: 'ris', climate: 'CALIDO', lat: 4.8997, lon: -75.8825, patterns: ['la virginia'] },
  { id: 'armenia', name: 'Armenia', dept: 'qui', climate: 'TEMPLADO', lat: 4.5339, lon: -75.6811, patterns: ['armenia'] },
  { id: 'calarca', name: 'Calarcá', dept: 'qui', climate: 'TEMPLADO', lat: 4.5294, lon: -75.6408, patterns: ['calarca'] },
  { id: 'manizales', name: 'Manizales', dept: 'cal', climate: 'FRIO', lat: 5.0689, lon: -75.5174, patterns: ['manizales'] },
  { id: 'chinchina', name: 'Chinchiná', dept: 'cal', climate: 'TEMPLADO', lat: 4.9825, lon: -75.6036, patterns: ['chinchina'] },
  { id: 'la_dorada', name: 'La Dorada', dept: 'cal', climate: 'CALIDO', lat: 5.4536, lon: -74.6647, patterns: ['la dorada'] },

  // Región Caribe
  { id: 'barranquilla', name: 'Barranquilla', dept: 'atl', climate: 'CALIDO', lat: 10.9685, lon: -74.7813, patterns: ['barranquilla'] },
  { id: 'soledad', name: 'Soledad', dept: 'atl', climate: 'CALIDO', lat: 10.9184, lon: -74.7646, patterns: ['soledad'] },
  { id: 'santo_tomas', name: 'Santo Tomás', dept: 'atl', climate: 'CALIDO', lat: 10.7577, lon: -74.7544, patterns: ['santo tomas'] },
  { id: 'cartagena', name: 'Cartagena', dept: 'bol', climate: 'CALIDO', lat: 10.3910, lon: -75.4794, patterns: ['cartagena'] },
  { id: 'turbaco', name: 'Turbaco', dept: 'bol', climate: 'CALIDO', lat: 10.3264, lon: -75.4119, patterns: ['turbaco'] },
  { id: 'magangue', name: 'Magangué', dept: 'bol', climate: 'CALIDO', lat: 9.2420, lon: -74.7547, patterns: ['magangue'] },
  { id: 'santa_marta', name: 'Santa Marta', dept: 'mag', climate: 'CALIDO', lat: 11.2408, lon: -74.1990, patterns: ['santa marta'] },
  { id: 'riohacha', name: 'Riohacha', dept: 'lag', climate: 'CALIDO', lat: 11.5444, lon: -72.9072, patterns: ['riohacha'] },
  { id: 'valledupar', name: 'Valledupar', dept: 'ces', climate: 'CALIDO', lat: 10.4631, lon: -73.2532, patterns: ['valledupar'] },
  { id: 'codazzi', name: 'Agustín Codazzi', dept: 'ces', climate: 'CALIDO', lat: 10.0369, lon: -73.2358, patterns: ['codazzi'] },
  { id: 'aguachica', name: 'Aguachica', dept: 'ces', climate: 'CALIDO', lat: 8.3059, lon: -73.6117, patterns: ['aguachica'] },
  { id: 'san_alberto', name: 'San Alberto', dept: 'ces', climate: 'CALIDO', lat: 7.7611, lon: -73.3922, patterns: ['san alberto'] },
  { id: 'monteria', name: 'Montería', dept: 'cor', climate: 'CALIDO', lat: 8.7479, lon: -75.8814, patterns: ['monteria'] },
  { id: 'cerete', name: 'Cereté', dept: 'cor', climate: 'CALIDO', lat: 8.8853, lon: -75.7922, patterns: ['cerete'] },
  { id: 'sincelejo', name: 'Sincelejo', dept: 'suc', climate: 'CALIDO', lat: 9.3047, lon: -75.3978, patterns: ['sincelejo'] },

  // Centro, Bogotá, Boyacá, Tolima y Huila
  { id: 'bogota', name: 'Bogotá', dept: 'dc', climate: 'FRIO', lat: 4.6097, lon: -74.0817, patterns: ['bogota'] },
  { id: 'fusagasuga', name: 'Fusagasugá', dept: 'cun', climate: 'TEMPLADO', lat: 4.3365, lon: -74.3638, patterns: ['fusagasuga'] },
  { id: 'sogamoso', name: 'Sogamoso', dept: 'boy', climate: 'FRIO', lat: 5.7143, lon: -72.9339, patterns: ['sogamoso'] },
  { id: 'puerto_boyaca', name: 'Puerto Boyacá', dept: 'boy', climate: 'CALIDO', lat: 5.9756, lon: -74.5881, patterns: ['puerto boyaca'] },
  { id: 'ibague', name: 'Ibagué', dept: 'tol', climate: 'TEMPLADO', lat: 4.4389, lon: -75.2322, patterns: ['ibague'] },
  { id: 'espinal', name: 'El Espinal', dept: 'tol', climate: 'CALIDO', lat: 4.1492, lon: -74.8843, patterns: ['espinal'] },
  { id: 'melgar', name: 'Melgar', dept: 'tol', climate: 'CALIDO', lat: 4.2048, lon: -74.6408, patterns: ['melgar'] },
  { id: 'neiva', name: 'Neiva', dept: 'hui', climate: 'CALIDO', lat: 2.9273, lon: -75.2819, patterns: ['neiva'] },
  { id: 'pitalito', name: 'Pitalito', dept: 'hui', climate: 'TEMPLADO', lat: 1.8537, lon: -76.0507, patterns: ['pitalito'] },
  { id: 'garzon', name: 'Garzón', dept: 'hui', climate: 'CALIDO', lat: 2.1959, lon: -75.6278, patterns: ['garzon'] },
  { id: 'la_plata', name: 'La Plata', dept: 'hui', climate: 'TEMPLADO', lat: 2.3934, lon: -75.8924, patterns: ['la plata'] },

  // Santanderes
  { id: 'cucuta', name: 'Cúcuta', dept: 'nsa', climate: 'CALIDO', lat: 7.8939, lon: -72.5078, patterns: ['cucuta'] },
  { id: 'ocana', name: 'Ocaña', dept: 'nsa', climate: 'TEMPLADO', lat: 8.2377, lon: -73.3560, patterns: ['ocana'] },
  { id: 'pamplona', name: 'Pamplona', dept: 'nsa', climate: 'FRIO', lat: 7.3757, lon: -72.6480, patterns: ['pamplona'] },
  { id: 'villa_del_rosario', name: 'Villa del Rosario', dept: 'nsa', climate: 'CALIDO', lat: 7.8339, lon: -72.4742, patterns: ['villa del rosario'] },
  { id: 'los_patios', name: 'Los Patios', dept: 'nsa', climate: 'CALIDO', lat: 7.8380, lon: -72.5037, patterns: ['los patios'] },
  { id: 'bucaramanga', name: 'Bucaramanga', dept: 'san', climate: 'TEMPLADO', lat: 7.1193, lon: -73.1227, patterns: ['bucaramanga'] },
  { id: 'barrancabermeja', name: 'Barrancabermeja', dept: 'san', climate: 'CALIDO', lat: 7.0653, lon: -73.8547, patterns: ['barrancabermeja'] },
  { id: 'san_gil', name: 'San Gil', dept: 'san', climate: 'TEMPLADO', lat: 6.5595, lon: -73.1364, patterns: ['san gil'] },
  { id: 'malaga', name: 'Málaga', dept: 'san', climate: 'FRIO', lat: 6.6990, lon: -72.7324, patterns: ['malaga'] },
  { id: 'barbosa', name: 'Barbosa', dept: 'san', climate: 'TEMPLADO', lat: 5.9325, lon: -73.6197, patterns: ['barbosa'] },

  // Orinoquía y Amazonía
  { id: 'villavicencio', name: 'Villavicencio', dept: 'met', climate: 'CALIDO', lat: 4.1420, lon: -73.6266, patterns: ['villavicencio'] },
  { id: 'granada_meta', name: 'Granada (Meta)', dept: 'met', climate: 'CALIDO', lat: 3.5462, lon: -73.7069, patterns: ['granada'] },
  { id: 'acacias', name: 'Acacías', dept: 'met', climate: 'CALIDO', lat: 3.9870, lon: -73.7580, patterns: ['acacias'] },
  { id: 'puerto_gaitan', name: 'Puerto Gaitán', dept: 'met', climate: 'CALIDO', lat: 4.3133, lon: -72.0816, patterns: ['puerto gaitan'] },
  { id: 'yopal', name: 'Yopal', dept: 'cas', climate: 'CALIDO', lat: 5.3378, lon: -72.3959, patterns: ['yopal'] },
  { id: 'villanueva', name: 'Villanueva', dept: 'cas', climate: 'CALIDO', lat: 4.6094, lon: -72.9278, patterns: ['villanueva'] },
  { id: 'paz_de_ariporo', name: 'Paz de Ariporo', dept: 'cas', climate: 'CALIDO', lat: 5.8814, lon: -71.8917, patterns: ['paz de ariporo'] },
  { id: 'tauramena', name: 'Tauramena', dept: 'cas', climate: 'CALIDO', lat: 5.0169, lon: -72.7503, patterns: ['tauramena'] },
  { id: 'arauca', name: 'Arauca', dept: 'ara', climate: 'CALIDO', lat: 7.0847, lon: -70.7591, patterns: ['arauca - arauca', 'arauca'] },
  { id: 'tame', name: 'Tame', dept: 'ara', climate: 'CALIDO', lat: 6.4607, lon: -71.7362, patterns: ['tame'] },
  { id: 'saravena', name: 'Saravena', dept: 'ara', climate: 'CALIDO', lat: 6.9569, lon: -71.8742, patterns: ['saravena'] },
  { id: 'puerto_carreno', name: 'Puerto Carreño', dept: 'vid', climate: 'CALIDO', lat: 6.1890, lon: -67.4859, patterns: ['puerto carreno'] },
  { id: 'san_jose_guaviare', name: 'San José del Guaviare', dept: 'guv', climate: 'CALIDO', lat: 2.5729, lon: -72.6459, patterns: ['san jose del guaviare', 'guaviare'] },
  { id: 'florencia', name: 'Florencia', dept: 'caq', climate: 'CALIDO', lat: 1.6144, lon: -75.6062, patterns: ['florencia'] },
  { id: 'san_vicente_caguan', name: 'San Vicente del Caguán', dept: 'caq', climate: 'CALIDO', lat: 2.1144, lon: -74.7694, patterns: ['san vicente del caguan', 'caguan'] },
  { id: 'mocoa', name: 'Mocoa', dept: 'put', climate: 'CALIDO', lat: 1.1528, lon: -76.6521, patterns: ['mocoa'] },
  { id: 'puerto_asis', name: 'Puerto Asís', dept: 'put', climate: 'CALIDO', lat: 0.5050, lon: -76.5011, patterns: ['puerto asis'] },
  { id: 'orito', name: 'Orito', dept: 'put', climate: 'CALIDO', lat: 0.6675, lon: -76.8731, patterns: ['orito'] },
  { id: 'la_hormiga', name: 'La Hormiga', dept: 'put', climate: 'CALIDO', lat: 0.4358, lon: -76.9061, patterns: ['la hormiga'] },
  { id: 'leticia', name: 'Leticia', dept: 'ama', climate: 'CALIDO', lat: -4.2153, lon: -69.9406, patterns: ['leticia'] },
];

export const COLOMBIA_CITIES = RAW_CITIES.map((c) => {
  const deptInfo = DEPARTMENT_INFO[c.dept] || { name: 'Colombia', region: 'CENTRO_BOGOTA' };
  const coords = projectColombiaLatLon(c.lat, c.lon);
  const climate = c.climate || 'TEMPLADO';
  return {
    ...c,
    climate,
    climateLabel: CLIMATE_INFO[climate]?.label || 'Clima Templado',
    departmentId: c.dept,
    departmentName: deptInfo.name,
    region: deptInfo.region,
    x: coords.x,
    y: coords.y,
  };
});

const DIGITAL_CITY = {
  id: 'nacional_digital',
  name: 'E-Commerce / Canales Especiales',
  departmentId: null,
  departmentName: 'Cobertura Nacional',
  region: 'NACIONAL_DIGITAL',
  climate: 'DIGITAL',
  climateLabel: CLIMATE_INFO.DIGITAL.label,
  x: 78,
  y: 96,
  isVirtual: true,
};

function normalizeGeoText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveStoreGeography(store) {
  const id = String(store?.id || '').toUpperCase();
  const normName = normalizeGeoText(store?.name || '');

  // Cuentas especiales / E-Commerce / Licitaciones / Oficina Principal
  if (
    ['603-A', '603-B', '604', '605', '620', '888'].includes(id) ||
    normName.includes('e-commerce') ||
    normName.includes('ecommerce') ||
    normName.includes('licitacion') ||
    normName.includes('oficina principal')
  ) {
    return {
      cityId: DIGITAL_CITY.id,
      cityName: DIGITAL_CITY.name,
      departmentId: null,
      departmentName: DIGITAL_CITY.departmentName,
      regionId: DIGITAL_CITY.region,
      regionName: REGION_BY_ID[DIGITAL_CITY.region].name,
      climate: 'DIGITAL',
      climateLabel: CLIMATE_INFO.DIGITAL.label,
      climateShort: CLIMATE_INFO.DIGITAL.shortLabel,
      lat: 4.6097,
      lon: -74.0817,
      storeLat: 4.6097,
      storeLon: -74.0817,
      zoneLabel: 'Cobertura Nacional',
      x: DIGITAL_CITY.x,
      y: DIGITAL_CITY.y,
      isVirtual: true,
    };
  }

  for (const city of COLOMBIA_CITIES) {
    if (city.patterns.some((pat) => normName.includes(pat))) {
      const climate = city.climate || 'TEMPLADO';
      const cityGeo = {
        cityId: city.id,
        cityName: city.name,
        departmentId: city.departmentId,
        departmentName: city.departmentName,
        regionId: city.region,
        regionName: REGION_BY_ID[city.region]?.name || city.region,
        climate,
        climateLabel: CLIMATE_INFO[climate]?.label || 'Clima Templado',
        climateShort: CLIMATE_INFO[climate]?.shortLabel || 'Templado',
        lat: city.lat,
        lon: city.lon,
        x: city.x,
        y: city.y,
        isVirtual: false,
      };
      const storeLoc = resolveStoreCoordinates(store, cityGeo);
      return {
        ...cityGeo,
        storeLat: storeLoc.lat,
        storeLon: storeLoc.lon,
        zoneLabel: storeLoc.zoneLabel,
      };
    }
  }

  // Fallback seguro si se crea una tienda manual sin ciudad reconocida
  return {
    cityId: DIGITAL_CITY.id,
    cityName: 'Otras Ciudades / Nacional',
    departmentId: null,
    departmentName: 'Colombia',
    regionId: 'NACIONAL_DIGITAL',
    regionName: REGION_BY_ID.NACIONAL_DIGITAL.name,
    climate: 'DIGITAL',
    climateLabel: CLIMATE_INFO.DIGITAL.label,
    climateShort: CLIMATE_INFO.DIGITAL.shortLabel,
    lat: 4.6097,
    lon: -74.0817,
    storeLat: 4.6097,
    storeLon: -74.0817,
    zoneLabel: 'Colombia',
    x: DIGITAL_CITY.x,
    y: DIGITAL_CITY.y,
    isVirtual: true,
  };
}

function finalizeBucketMetrics(bucket, totalScopeSales) {
  const compliance = bucket.ppto > 0 ? (bucket.sales / bucket.ppto) * 100 : 0;
  const debt = bucket.sales - bucket.ppto;
  const varSalesYoY =
    bucket.salesLY > 0
      ? ((bucket.comparableSales - bucket.salesLY) / bucket.salesLY) * 100
      : null;
  const conversion =
    bucket.sTraffic > 0 ? (bucket.sTickets / bucket.sTraffic) * 100 : null;
  const apf = bucket.tickets > 0 ? bucket.units / bucket.tickets : 0;
  const ppf = bucket.tickets > 0 ? bucket.sales / bucket.tickets : 0;
  const ppa = bucket.units > 0 ? bucket.sales / bucket.units : 0;
  const share = totalScopeSales > 0 ? (bucket.sales / totalScopeSales) * 100 : 0;
  const isAllNewStores = bucket.salesLY <= 0 && bucket.newStoresCount > 0;

  return {
    ...bucket,
    compliance,
    debt,
    varSalesYoY,
    isAllNewStores,
    conversion,
    apf,
    ppf,
    ppa,
    share,
  };
}

function createEmptyGeoBucket(meta) {
  return {
    ...meta,
    storesCount: 0,
    storesWithSales: 0,
    comparableStoresCount: 0,
    newStoresCount: 0,
    newStoresSales: 0,
    ppto: 0,
    sales: 0,
    comparableSales: 0,
    salesLY: 0,
    units: 0,
    tickets: 0,
    traffic: 0,
    sTickets: 0,
    sTraffic: 0,
    impactNet: 0,
    stores: [],
  };
}

function accumulateStoreIntoBucket(b, st) {
  b.storesCount += 1;
  if (st.sales !== 0) b.storesWithSales += 1;
  b.ppto += Number(st.ppto) || 0;
  b.sales += Number(st.sales) || 0;
  b.salesLY += Number(st.salesLY) || 0;
  if (st.salesLY > 0) {
    b.comparableStoresCount += 1;
    b.comparableSales += Number(st.sales) || 0;
  } else if (st.sales !== 0) {
    b.newStoresCount += 1;
    b.newStoresSales += Number(st.sales) || 0;
  }
  b.units += Number(st.units) || 0;
  b.tickets += Number(st.tickets) || 0;
  b.traffic += Number(st.traffic) || 0;
  b.sTickets += Number(st.sTickets) || 0;
  b.sTraffic += Number(st.sTraffic) || 0;
  b.impactNet += Number(st.impactNet) || 0;
  b.stores.push(st);
}

export function aggregateRegionalAnalytics(storesList = []) {
  const totalScopeSales = storesList.reduce((acc, s) => acc + (Number(s.sales) || 0), 0);

  const citiesMap = {};
  const departmentsMap = {};
  const regionsMap = {};

  storesList.forEach((st) => {
    const geo = resolveStoreGeography(st);
    const enrichedStore = {
      ...st,
      geo,
      lat: geo.storeLat,
      lon: geo.storeLon,
      zoneLabel: geo.zoneLabel,
    };

    if (!citiesMap[geo.cityId]) {
      citiesMap[geo.cityId] = createEmptyGeoBucket({
        id: geo.cityId,
        name: geo.cityName,
        departmentId: geo.departmentId,
        departmentName: geo.departmentName,
        regionId: geo.regionId,
        regionName: geo.regionName,
        lat: geo.lat,
        lon: geo.lon,
        x: geo.x,
        y: geo.y,
        isVirtual: geo.isVirtual,
      });
    }
    accumulateStoreIntoBucket(citiesMap[geo.cityId], enrichedStore);

    if (geo.departmentId) {
      if (!departmentsMap[geo.departmentId]) {
        departmentsMap[geo.departmentId] = createEmptyGeoBucket({
          id: geo.departmentId,
          name: geo.departmentName,
          regionId: geo.regionId,
          regionName: geo.regionName,
        });
      }
      accumulateStoreIntoBucket(departmentsMap[geo.departmentId], enrichedStore);
    }

    if (!regionsMap[geo.regionId]) {
      const regMeta = REGION_BY_ID[geo.regionId] || REGION_BY_ID.NACIONAL_DIGITAL;
      regionsMap[geo.regionId] = createEmptyGeoBucket({
        id: geo.regionId,
        name: regMeta.name,
        shortName: regMeta.shortName,
        accent: regMeta.accent,
        mapFill: regMeta.mapFill,
        mapStroke: regMeta.mapStroke,
      });
    }
    accumulateStoreIntoBucket(regionsMap[geo.regionId], enrichedStore);
  });

  const cities = Object.values(citiesMap)
    .map((b) => {
      const spreadStores = spreadCoincidentStoreCoords(b.stores);
      return finalizeBucketMetrics({ ...b, stores: spreadStores }, totalScopeSales);
    })
    .sort((a, b) => b.sales - a.sales || b.ppto - a.ppto);

  const departments = Object.fromEntries(
    Object.entries(departmentsMap).map(([deptId, b]) => [
      deptId,
      finalizeBucketMetrics(b, totalScopeSales),
    ])
  );

  const regions = Object.values(regionsMap)
    .map((b) => finalizeBucketMetrics(b, totalScopeSales))
    .sort((a, b) => b.sales - a.sales || b.ppto - a.ppto);

  return { cities, departments, regions, totalScopeSales };
}
