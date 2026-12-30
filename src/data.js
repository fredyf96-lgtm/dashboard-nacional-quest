// ============================================================================
// MOTOR DE DATOS NACIONAL QUEST / QST (CIA 1 PROPIAS · CIA 2 FRANQUICIAS)
// ============================================================================

export const STORAGE_KEY_PREFIX = 'nacional_quest_dashboard_v1';
export const CLOSED_STORES_LEADER = 'Almacenes Cerrados';

export const MONTHS_CATALOG = [
  { num: 1, name: 'Enero', short: 'Ene' },
  { num: 2, name: 'Febrero', short: 'Feb' },
  { num: 3, name: 'Marzo', short: 'Mar' },
  { num: 4, name: 'Abril', short: 'Abr' },
  { num: 5, name: 'Mayo', short: 'May' },
  { num: 6, name: 'Junio', short: 'Jun' },
  { num: 7, name: 'Julio', short: 'Jul' },
  { num: 8, name: 'Agosto', short: 'Ago' },
  { num: 9, name: 'Septiembre', short: 'Sep' },
  { num: 10, name: 'Octubre', short: 'Oct' },
  { num: 11, name: 'Noviembre', short: 'Nov' },
  { num: 12, name: 'Diciembre', short: 'Dic' },
];

export const CANAL_LABELS = {
  ALL: 'Nacional (Todas las Cias)',
  CIA1: 'Cia 1 · Tiendas Propias (Q + QST)',
  CIA2: 'Cia 2 · Franquicias (FQ + FT)',
  Q: 'Solo Q · Quest Propias',
  QST: 'Solo QST · Propias',
  FQ: 'Solo FQ · Franquicias Quest',
  FT: 'Solo FT · Franquicias QST',
};

// IDs especiales de Sucursal Principal / E-Commerce que no deben convertirse en QST###
const SPECIAL_STORE_IDS = new Set([
  '603-A',
  '603-B',
  '604',
  '605',
  '620',
  '888',
  'TM-TULUA',
]);

// Limpia registros previos si alguna versión anterior guardó 604/605/620/888 como QST###
const LEGACY_BAD_ID_MAP = {
  QST604: '604',
  QST605: '605',
  QST620: '620',
  QST888: '888',
};

// Normaliza códigos de tienda para evitar choques entre Cia 1 y Cia 2
// Ej: "FQ93" -> "FQ093", "Fq 112" -> "FQ112", "QST 508" -> "QST508", "Q129" -> "Q129"
export function normalizeStoreId(rawCode, ciaHint = null) {
  const clean = String(rawCode || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');

  if (LEGACY_BAD_ID_MAP[clean]) return LEGACY_BAD_ID_MAP[clean];
  if (SPECIAL_STORE_IDS.has(clean)) return clean;

  const m = clean.match(/^(QST|FQ|FT|Q|N|C)(\d{1,4})/);
  if (m) {
    const prefix = m[1];
    const num = m[2].padStart(3, '0');
    return `${prefix}${num}`;
  }

  // Si viene solo número de columna "co" (ej: "098", "112") usando ciaHint
  const digits = clean.match(/^(\d{1,4})$/);
  if (digits && ciaHint) {
    const num = digits[1].padStart(3, '0');
    const ciaStr = String(ciaHint).trim();
    if (ciaStr === '2') return `FQ${num}`;
    if (ciaStr === '1') return Number(num) >= 500 ? `QST${num}` : `Q${num}`;
  }

  return clean;
}

export function extractStoreCodeFromText(text, ciaHint = null) {
  const str = String(text || '').trim();
  if (!str) return '';
  const m = str.match(/\b(QST|FQ|FT|Q|N|C)\s*[-_]?\s*(\d{1,4})\b/i);
  if (m) {
    return normalizeStoreId(`${m[1]}${m[2]}`);
  }
  const startDigits = str.match(/^(\d{1,4})\b/);
  if (startDigits && ciaHint) {
    return normalizeStoreId(startDigits[1], ciaHint);
  }
  return '';
}

export function inferCanalFromCode(storeId, ciaHint = null) {
  const id = String(storeId || '').toUpperCase();
  if (id === '620') return 'QST';
  if (id.startsWith('QST')) return 'QST';
  if (id.startsWith('FT')) return 'FT';
  if (id.startsWith('FQ')) return 'FQ';
  if (id.startsWith('Q')) return 'Q';
  return String(ciaHint) === '2' ? 'FQ' : 'Q';
}

export function inferCiaFromCanal(canal) {
  const c = String(canal || '').toUpperCase();
  return c === 'FQ' || c === 'FT' ? '2' : '1';
}

export function matchesCanalFilter(store, canalFilter) {
  if (!canalFilter || canalFilter === 'ALL') return true;
  const canal = String(store?.canal || inferCanalFromCode(store?.id)).toUpperCase();
  const cia = String(store?.cia || inferCiaFromCanal(canal));
  if (canalFilter === 'CIA1') return cia === '1';
  if (canalFilter === 'CIA2') return cia === '2';
  return canal === canalFilter;
}

// ============================================================================
// REGISTROS ADICIONALES: SUCURSAL PRINCIPAL (6) + CAMILA BARRERA (1)
// ============================================================================

export const SUCURSAL_PRINCIPAL_STORES = [
  {
    id: '620',
    canal: 'QST',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: '620 - QST - E-Commerce',
    phone: '',
  },
  {
    id: '888',
    canal: 'Q',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: '888 - Oficina Principal',
    phone: '',
  },
  {
    id: 'TM-TULUA',
    canal: 'Q',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: 'TIENDA MOVIL TULUA',
    phone: '',
  },
  {
    id: '604',
    canal: 'Q',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: '604 - Licitaciones',
    phone: '',
  },
  {
    id: '605',
    canal: 'Q',
    cia: '1',
    leader: 'CAMILA BARRERA',
    name: '605 - E-Commerce Venta Directa',
    phone: '',
  },
  {
    id: '603-A',
    canal: 'Q',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: '603-Licitaciones Adriana G.',
    phone: '',
  },
  {
    id: '603-B',
    canal: 'Q',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: '603 - Licitaciones Adriana G.',
    phone: '',
  },
  {
    id: 'N016',
    canal: 'Q',
    cia: '1',
    leader: 'SALAZAR SOLORZANO JOSE RAQUEL',
    name: 'N16 - Carpa Quest Pasto - CC Outlet Único',
    phone: '',
  },
  {
    id: 'N015',
    canal: 'Q',
    cia: '1',
    leader: 'SUCURSAL PRINCIPAL',
    name: 'N15 - TIENDA MOVIL CANDELARIA',
    phone: '',
  },
];

function matchSucursalPrincipalRow(rawCell, catalogStores) {
  const trimmed = String(rawCell || '').trim();
  if (!trimmed) return null;
  const norm = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let targetId = null;
  // Distingue "603-Licitaciones..." (sin espacio) de "603 - Licitaciones..." (con espacio)
  if (/^603\s*-\s*licitaciones/i.test(norm)) {
    targetId = /^603-/.test(trimmed) ? '603-A' : '603-B';
  } else if (/^604\b.*licitaciones/i.test(norm) || norm === '604') {
    targetId = '604';
  } else if (
    norm === '605' ||
    (/^605\b/.test(norm) &&
      (norm.includes('commerce') || norm.includes('venta directa')))
  ) {
    targetId = '605';
  } else if (/^620\b/.test(norm) && norm.includes('commerce')) {
    targetId = '620';
  } else if (/^888\b/.test(norm) && norm.includes('oficina')) {
    targetId = '888';
  } else if (norm.includes('tienda movil tulua')) {
    targetId = 'TM-TULUA';
  } else if (
    /^n0?16\b/i.test(norm) ||
    (norm.includes('carpa') && norm.includes('pasto'))
  ) {
    targetId = 'N016';
  } else if (
    /^n0?15\b/i.test(norm) ||
    (norm.includes('movil') && norm.includes('candelaria'))
  ) {
    targetId = 'N015';
  }

  if (!targetId) return null;
  return catalogStores.find((s) => s.id === targetId) || null;
}

// ============================================================================
// MAESTRO NACIONAL INICIAL (182 TIENDAS + 7 CUENTAS ADICIONALES = 189 BASE)
// ============================================================================

const RAW_NATIONAL_MASTER = [
  // Almacenes Cerrados
  ['Almacenes Cerrados', '2', 'FQ098', 'FQ98 - La Hormiga - Putumayo'],

  // BAÑOL GUEVARA TULIA ANDREA (8)
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q112', 'Q112 - Medellin - Cc Molinos Medellin'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q113', 'Q113 - Envigado - Cc Viva Local-221'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q127', 'Q127- Sabaneta CC Mayorca'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q143', 'Q143 Sabaneta - CC Mayorca Etapa 1'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q148', 'Q148 Medellín - Carabobo Centro'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q149', 'Q149 Medellín - Centro'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'Q156', 'Q156 - Medellin - CC Santa Fe'],
  ['BAÑOL GUEVARA TULIA ANDREA', '1', 'QST508', 'QST 508 - Sabaneta - Cc Mayorca'],

  // CORREA BARON CARLOS ANDRES (16)
  ['CORREA BARON CARLOS ANDRES', '1', 'Q023', 'Q023 - Barranquilla - Cc Portal'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q033', 'Q033 - Cartagena - Cc Caribe Plaza'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q035', 'Q035 - Barranquilla - Cc Unico'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q068', 'Q068 - Cartagena - Cc Outlet del Bosque'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q078', 'Q078 - Soledad - Cc Gran Plaza'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q084', 'Q084 - Santa Marta - Centro'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q092', 'Q092 - Cartagena - Cc San Fernando'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q106', 'Q106 - Soledad - Cc Nuestro Atlantico'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q109', 'Q109 - Cartagena - Cc La Castellana'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q128', 'Q128- Barranquilla cc parque alegra'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q140', 'Q140 Cartagena - CC Mall Plaza'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q154', 'Q154 - Santa Marta - CC Buenavista'],
  ['CORREA BARON CARLOS ANDRES', '1', 'Q157', 'Q157 - Riohacha - CC Viva Wajira'],
  ['CORREA BARON CARLOS ANDRES', '2', 'FQ081', 'FQ081 - Santo Tomas - CC Poblado Plaza'],
  ['CORREA BARON CARLOS ANDRES', '2', 'FQ088', 'FQ088- Turbaco - Bolívar'],
  ['CORREA BARON CARLOS ANDRES', '2', 'FQ101', 'FQ101 - Cartagena - CC La Gran Manzana'],

  // FLOREZ PEÑA FREDY FABIAN (12)
  ['FLOREZ PEÑA FREDY FABIAN', '1', 'Q129', 'Q129-Bogota-cc plaza de las americas'],
  ['FLOREZ PEÑA FREDY FABIAN', '1', 'Q155', 'Q155 - Bogota - CC Outlet las Americas'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ043', 'FQ043 - Arauca - Arauca'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ046', 'FQ046-San Jose del Guaviare - Guaviare'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ052', 'FQ052 Barbosa - Santander'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ055', 'FQ055-Tame - Arauca'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ067', 'FQ067-Leticia-Amazonas'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ069', 'FQ069-Saravena - Arauca'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ089', 'FQ089 - El Espinal - Tolima'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ093', 'FQ93 - Sogamoso - Boyacá'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ095', 'FQ95 - Melgar - Tolima'],
  ['FLOREZ PEÑA FREDY FABIAN', '2', 'FQ100', 'FQ100 - Puerto Carreño - Vichada'],

  // GONZALEZ CASTRILLON ANYELA (13)
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q003', 'Q003 - Cali - Calle 23'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q008', 'Q008 - Cali - Alameda'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q021', 'Q021 - Cali - Cc Chipichape'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q028', 'Q028 - Cali - Centro Calle 13'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q031', 'Q031 - Cali - Centro 1'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q041', 'Q041 - Cali - Cc Calima'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q073', 'Q073 - Yumbo - Cc Unico'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'Q120', 'Q120 - Cali- Plaza Q'],
  ['GONZALEZ CASTRILLON ANYELA', '1', 'QST501', 'QST501 Cali - Plaza Q'],
  ['GONZALEZ CASTRILLON ANYELA', '2', 'FQ006', 'FQ006 - Florida - Valle del Cauca'],
  ['GONZALEZ CASTRILLON ANYELA', '2', 'FQ049', 'FQ049 Candelaria - Valle del Cauca'],
  ['GONZALEZ CASTRILLON ANYELA', '2', 'FQ063', 'FQ063-Pradera-Valle del Cauca'],
  ['GONZALEZ CASTRILLON ANYELA', '2', 'FQ112', 'Fq 112 - Yumbo Centro'],

  // LOPEZ LOPEZ ALEXANDER (20)
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q007', 'Q007 - Tulua - Centro'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q014', 'Q014 - Tulua - Cc Herradura'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q087', 'Q087 - Palmira - Centro'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q088', 'Q088 - Palmira - Cc Llanogrande'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q089', 'Q089 - Palmira - Cc Unicentro'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q122', 'Q122 - Tulua- Centro Calle 27'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q146', 'Q146 Palmira - Centro 2'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'Q153', 'Q153 - Palmira - CC Llanogrande'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'QST505', 'QST505 - Tulua - Cc la Herradura'],
  ['LOPEZ LOPEZ ALEXANDER', '1', 'QST506', 'QST506 - Palmira - Cc Llanogrande'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ012', 'FQ012 - Buga - Centro'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ014', 'FQ014 - Buga - CC Buga Plaza'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ017', 'FQ017 - Buenaventura - Centro'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ054', 'FQ054 Dagua - Valle del Cauca'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ056', 'FQ056- Darien - Valle del Cauca'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ057', 'FQ057- Cerrito - Valle del Cauca'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ061', 'FQ061 Caicedonia-Valle del Cauca'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ106', 'FQ106 - Sevilla - Valle del Cauca'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FQ111', 'FQ111 - Tulua - CC Super Centro la 14'],
  ['LOPEZ LOPEZ ALEXANDER', '2', 'FT502', 'FT502 - Buga - CC Buga Plaza'],

  // MARIN ZAPATA JULIAN ANDRES (9)
  ['MARIN ZAPATA JULIAN ANDRES', '1', 'Q076', 'Q076 - Medellin - Cc Florida'],
  ['MARIN ZAPATA JULIAN ANDRES', '1', 'Q094', 'Q094 - Medellin - Cc Aventura'],
  ['MARIN ZAPATA JULIAN ANDRES', '1', 'Q125', 'Q125 - Bello - Cc Plaza Fabricato'],
  ['MARIN ZAPATA JULIAN ANDRES', '1', 'Q152', 'Q152 - Rionegro - Cc San nicolas'],
  ['MARIN ZAPATA JULIAN ANDRES', '1', 'QST503', 'QST503 - Medellin - Cc Florida'],
  ['MARIN ZAPATA JULIAN ANDRES', '2', 'FQ013', 'FQ013 - Quibdó - Chocó'],
  ['MARIN ZAPATA JULIAN ANDRES', '2', 'FQ064', 'FQ064-Puerto Boyaca-Boyaca'],
  ['MARIN ZAPATA JULIAN ANDRES', '2', 'FQ068', 'FQ068-La Dorada - Caldas'],
  ['MARIN ZAPATA JULIAN ANDRES', '2', 'FQ085', 'FQ085 - Istmina - Chocó'],

  // OSORIO ANDRES FELIPE (17)
  ['OSORIO ANDRES FELIPE', '1', 'Q038', 'Q038 - Pereira - Cc Unicentro'],
  ['OSORIO ANDRES FELIPE', '1', 'Q049', 'Q049 - Dosquebradas - Cc Unico'],
  ['OSORIO ANDRES FELIPE', '1', 'Q058', 'Q058 - Pereira - Cc Victoria Plaza'],
  ['OSORIO ANDRES FELIPE', '1', 'Q061', 'Q061 - Armenia - Cc Unicentro'],
  ['OSORIO ANDRES FELIPE', '1', 'Q091', 'Q091 - Armenia - Centro'],
  ['OSORIO ANDRES FELIPE', '1', 'Q097', 'Q097 - Cartago - Centro'],
  ['OSORIO ANDRES FELIPE', '1', 'Q105', 'Q105 - Pereira - Centro'],
  ['OSORIO ANDRES FELIPE', '1', 'Q116', 'Q116 - Cartago - Cc Nuestro Cartago'],
  ['OSORIO ANDRES FELIPE', '1', 'Q138', 'Q138 Manizales - CC Fundadores'],
  ['OSORIO ANDRES FELIPE', '1', 'Q139', 'Q139 Armenia - Centro 2'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ045', 'FQ045-LA UNION - Valle del Cauca'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ050', 'FQ050 Roldanillo - Valle del Cauca'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ059', 'FQ059-Chinchina - Caldas'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ060', 'FQ060 Santa Rosa-Risaralda'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ062', 'FQ062-Zarzal-Valle del Cauca'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ066', 'FQ066-Calarca-Quindio'],
  ['OSORIO ANDRES FELIPE', '2', 'FQ084', 'FQ084 - La Virginia - Risaralda'],

  // PALECHOR OSCAR DANIEL (12)
  ['PALECHOR OSCAR DANIEL', '1', 'Q016', 'Q016 - Cali - Cc Palmetto'],
  ['PALECHOR OSCAR DANIEL', '1', 'Q018', 'Q018 - Cali - Cc Jardin Plaza'],
  ['PALECHOR OSCAR DANIEL', '1', 'Q030', 'Q030 - Popayan - Cc Campanario'],
  ['PALECHOR OSCAR DANIEL', '1', 'Q040', 'Q040 - Cali - Cc Unicentro 2'],
  ['PALECHOR OSCAR DANIEL', '1', 'Q044', 'Q044 - Popayan - Centro'],
  ['PALECHOR OSCAR DANIEL', '1', 'Q133', 'Q133-Popayan-Cc Terra Plaza'],
  ['PALECHOR OSCAR DANIEL', '1', 'Q144', 'Q144 Popayan - Centro 2'],
  ['PALECHOR OSCAR DANIEL', '1', 'QST504', 'QST504 - Cali - Cc Jardin Plaza'],
  ['PALECHOR OSCAR DANIEL', '2', 'FQ016', 'FQ016 - Jamundí - Valle del Cauca'],
  ['PALECHOR OSCAR DANIEL', '2', 'FQ032', 'FQ032 - Santander de Quilichao - Cauca'],
  ['PALECHOR OSCAR DANIEL', '2', 'FQ094', 'FQ94 - Puerto Tejada - Cauca'],
  ['PALECHOR OSCAR DANIEL', '2', 'FQ104', 'FQ104 - Piendamo - Cauca'],

  // PATERNINA ALQUERQUE JORGE ALBERTO (8)
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '1', 'Q054', 'Q054 - Sincelejo - Centro'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '1', 'Q062', 'Q062 - Monteria - Cc Alamedas'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '1', 'Q107', 'Q107 - Monteria - Cc Nuestro Monteria'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '1', 'Q118', 'Q118 - Sincelejo - Cc Guacari'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '2', 'FQ077', 'FQ077 - Cereté - Córdoba'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '2', 'FQ086', 'FQ086 - Magangué - Bolivar'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '2', 'FQ102', 'FQ102 - Apartado - CC Plaza del Rio'],
  ['PATERNINA ALQUERQUE JORGE ALBERTO', '2', 'FQ105', 'FQ105 - Montería, Córdoba'],

  // PEREZ FONSECA ANDREA JOHANNA (16)
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q074', 'Q074 - Villavicencio - Cc Unico'],
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q080', 'Q080 - Valledupar - Cc Mayales'],
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q083', 'Q083 - Yopal - Cc Unicentro'],
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q086', 'Q086 - Villavicencio - Cc Viva'],
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q102', 'Q102 - Valledupar - Cc Guatapuri'],
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q124', 'Q124 - Bogotá - Cc Nuestro Bogotá'],
  ['PEREZ FONSECA ANDREA JOHANNA', '1', 'Q136', 'Q136 Yopal-Centro'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ021', 'FQ021 - Granada - Meta'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ036', 'FQ036 - Acacias - Meta'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ051', 'FQ051 Villanueva - Casanare'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ058', 'FQ058-Villavicencio - Meta'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ071', 'FQ071-Paz de Ariporo -Casanare'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ075', 'FQ075-Fusagasuga - Cundinamarca'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ078', 'FQ078 - Codazzi - Cesar'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ090', 'FQ90 Tauramena - Casanare'],
  ['PEREZ FONSECA ANDREA JOHANNA', '2', 'FQ099', 'FQ99 - Puerto Gaitan - Meta'],

  // SALAZAR SOLORZANO JOSE RAQUEL (9)
  ['SALAZAR SOLORZANO JOSE RAQUEL', '1', 'Q045', 'Q045 - Pasto - Cc Unicentro'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '1', 'Q057', 'Q057 - Pasto - Cc Unico'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '1', 'Q090', 'Q090 - Ipiales - Cc Gran Plaza'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '1', 'Q126', 'Q126 - Ipiales - Centro'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '1', 'Q135', 'Q135 - Pasto - Centro'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '2', 'FQ033', 'FQ033 - Pasto Nariño'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '2', 'FQ091', 'FQ91 - La Unión - Nariño'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '2', 'FQ092', 'FQ92 - El Bordo - Cauca'],
  ['SALAZAR SOLORZANO JOSE RAQUEL', '2', 'FQ096', 'FQ96 - Túquerres - Nariño'],

  // SANCHEZ ORTEGA FABIAN ISNARDO (35)
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q027', 'Q027 - Cucuta - Cc Ventura Plaza'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q046', 'Q046 - Cucuta - Centro 2'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q053', 'Q053 - Neiva - Cc San Pedro Plaza'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q056', 'Q056 - Pitalito - Cc San Antonio'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q069', 'Q069 - Ibague - Centro'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q071', 'Q071 - Neiva - Centro'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q077', 'Q077 - Florencia - Cc Gran Plaza'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q085', 'Q085 - Ibague - Cc La Estacion'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q115', 'Q115 - Cucuta - Centro'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q117', 'Q117 - Neiva - Cc Unico'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q131', 'Q131-Cucuta-CC Jardin Plaza'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'Q145', 'Q145 Neiva - CC Unicentro'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '1', 'QST509', 'QST 509 - Cucuta - Cc Jardin Plaza'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ008', 'FQ008 - Cucuta - CC Unicentro'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ034', 'FQ034 - Ocaña - Norte de Santander'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ041', 'FQ041- Aguachica - Cesar'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ042', 'FQ042 - Pamplona - Norte de Santander'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ044', 'FQ044- Puerto Asis - Putumayo'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ047', 'FQ047 Mocoa - Putumayo'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ048', 'FQ048 Garzon - Huila'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ070', 'FQ070-Villa del Rosario - Nte Santander'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ072', 'FQ072-Los Patios - Nte de Santander'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ073', 'FQ073-Florencia - Caquetá'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ074', 'FQ074-Neiva - CC Santa Lucia'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ076', 'FQ076 - Malaga - Santander'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ080', 'FQ080 - Pitalito - Huila'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ097', 'FQ97 - San Gil - Santander'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ103', 'FQ103 - La Plata - Huila'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ107', 'FQ107 - Orito - Putumayo'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ108', 'FQ108 - San Alberto, Cesar'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ110', 'FQ110 San Vicente del Caguan - Caqueta'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ113', 'Fq113 - Barrancabermeja Centro'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ114', 'Fq114 - Bucaramanga - Cc Cacique'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ115', 'Fq115 - Bucaramanga - Cc Unico'],
  ['SANCHEZ ORTEGA FABIAN ISNARDO', '2', 'FQ116', 'FQ116 - Bucaramanga - Cc Megamall'],

  // VALDERRAMA ANGULO YORYANI (6)
  ['VALDERRAMA ANGULO YORYANI', '1', 'Q029', 'Q029 - Cali - Cc Unico 1'],
  ['VALDERRAMA ANGULO YORYANI', '1', 'Q039', 'Q039 - Cali - Cc Unico 2'],
  ['VALDERRAMA ANGULO YORYANI', '1', 'Q134', 'Q134 - Cali - Cc Cosmocentro'],
  ['VALDERRAMA ANGULO YORYANI', '1', 'Q147', 'Q147 Cali - Cali Mall Plaza'],
  ['VALDERRAMA ANGULO YORYANI', '1', 'QST502', 'QST502 - Cali - Cc Unico 2'],
  ['VALDERRAMA ANGULO YORYANI', '2', 'FQ038', 'FQ038 - Tumaco - Nariño'],
];

export const STORES_CATALOG = [
  ...RAW_NATIONAL_MASTER.map(([leader, cia, id, name]) => ({
    id: normalizeStoreId(id, cia),
    canal: inferCanalFromCode(id, cia),
    cia: String(cia),
    leader: leader.replace(/\s+/g, ' ').trim(),
    name: name.trim(),
    phone: '',
  })),
  ...SUCURSAL_PRINCIPAL_STORES,
];

export function getEffectiveStores(config) {
  const baseList =
    Array.isArray(config?.storesList) && config.storesList.length > 0
      ? config.storesList
      : STORES_CATALOG;

  const map = new Map();

  baseList.forEach((st) => {
    const rawId = String(st?.id || '').trim().toUpperCase().replace(/\s+/g, '');
    const id = normalizeStoreId(rawId, st?.cia);
    if (!id || map.has(id)) return;

    const canal =
      config?.storeCanals?.[id] ||
      config?.storeCanals?.[rawId] ||
      st?.canal ||
      inferCanalFromCode(id, st?.cia);
    const cia = String(st?.cia || inferCiaFromCanal(canal));
    const leader = String(
      config?.storeLeaders?.[id] ||
        config?.storeLeaders?.[rawId] ||
        st?.leader ||
        'Sin Líder'
    )
      .replace(/\s+/g, ' ')
      .trim();
    const name =
      config?.storeNames?.[id] ||
      config?.storeNames?.[rawId] ||
      st?.name ||
      id;
    const phone = String(
      config?.storePhones?.[id] ??
        config?.storePhones?.[rawId] ??
        st?.phone ??
        ''
    ).trim();

    map.set(id, { id, canal, cia, leader, name, phone });
  });

  // Garantiza que SUCURSAL PRINCIPAL (6) y CAMILA BARRERA (605) aparezcan en el filtro y en el maestro efectivo
  SUCURSAL_PRINCIPAL_STORES.forEach((sp) => {
    if (!map.has(sp.id)) {
      map.set(sp.id, {
        ...sp,
        canal: config?.storeCanals?.[sp.id] || sp.canal,
        leader: String(config?.storeLeaders?.[sp.id] || sp.leader)
          .replace(/\s+/g, ' ')
          .trim(),
        name: config?.storeNames?.[sp.id] || sp.name,
        phone: String(config?.storePhones?.[sp.id] ?? sp.phone ?? '').trim(),
      });
    }
  });

  return Array.from(map.values());
}

export function getShortLeaderName(fullName) {
  const clean = String(fullName || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Sin Líder';
  if (clean.toLowerCase().includes('cerrad')) return 'Cerrados';
  const parts = clean.split(' ');
  if (parts.length <= 2) return clean;
  // Formato "APELLIDO1 APELLIDO2 NOMBRE1 NOMBRE2" -> "Nombre1 Apellido1"
  const firstSurname = parts[0];
  const firstName = parts.length >= 3 ? parts[2] : parts[1];
  const cap = (w) =>
    w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '';
  return `${cap(firstName)} ${cap(firstSurname)}`;
}

// ============================================================================
// CONFIGURACIÓN INICIAL Y WHATSAPP
// ============================================================================

const initialStoreNames = {};
const initialStoreCanals = {};
const initialStoreLeaders = {};
const initialStorePhones = {};
STORES_CATALOG.forEach((s) => {
  initialStoreNames[s.id] = s.name;
  initialStoreCanals[s.id] = s.canal;
  initialStoreLeaders[s.id] = s.leader;
  initialStorePhones[s.id] = s.phone || '';
});

export const INITIAL_CONFIG = {
  zoneCode: 'NACIONAL QUEST',
  zoneName: 'Red Nacional QUEST / QST (Cia 1 + Cia 2)',
  channel: 'Propias (Q / QST) + Franquicias (FQ / FT)',
  leader: 'Dirección Comercial Nacional',
  managerName: 'Clara',
  managerPhone: '',
  adminPin: '2026',
  year: 2026,
  monthNum: 12,
  targetConversion: 20.0,
  maxValidConversion: 30.0,
  targetAPF: 2.1,
  targetPPF: 185000,
  holidays: [],
  storesList: STORES_CATALOG,
  storeNames: initialStoreNames,
  storeCanals: initialStoreCanals,
  storeLeaders: initialStoreLeaders,
  storePhones: initialStorePhones,
  leaderPhones: {},
};

export function getMaxValidConversion(config) {
  const n = Number(config?.maxValidConversion);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

/**
 * Detecta tráfico atípico / falla de sensor cuya conversión (Facturas / Entradas * 100)
 * supera el tope máximo real configurado (por defecto 30%).
 */
export function isTrafficOutlier(tickets, traffic, maxValidConversion = 30) {
  const tr = Number(traffic) || 0;
  const tk = Number(tickets) || 0;
  if (tr <= 0) return false;
  const maxPct = Number(maxValidConversion);
  if (!Number.isFinite(maxPct) || maxPct <= 0) return false;
  return (tk / tr) * 100 > maxPct;
}

/**
 * Determina si el tráfico de una tienda/día es válido para incluirse en el cálculo
 * de Conversión y Venta Perdida por Conversión (Entradas > 0 y <= tope máximo real).
 */
export function isTrafficValidForConversion(tickets, traffic, maxValidConversion = 30) {
  const tr = Number(traffic) || 0;
  if (tr <= 0) return false;
  return !isTrafficOutlier(tickets, tr, maxValidConversion);
}

export function normalizeWhatsAppPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 && digits.startsWith('3')) {
    return `57${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(rawPhone, messageText) {
  const phone = normalizeWhatsAppPhone(rawPhone);
  const encoded = encodeURIComponent(String(messageText || ''));
  return phone
    ? `https://wa.me/${phone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

// ============================================================================
// FECHAS, FESTIVOS OFICIALES DE COLOMBIA (LEY EMILIANI) Y SEMANAS
// ============================================================================

export function getDaysInMonth(year, monthNum) {
  return new Date(Number(year) || 2026, Number(monthNum) || 12, 0).getDate();
}

export function getPeriodKey(year, monthNum) {
  return `${Number(year) || 2026}_${String(Number(monthNum) || 12).padStart(2, '0')}`;
}

export function getMonthLabel(monthNum) {
  return MONTHS_CATALOG.find((m) => m.num === Number(monthNum))?.name || 'Diciembre';
}

export function getMonthShortLabel(monthNum) {
  return MONTHS_CATALOG.find((m) => m.num === Number(monthNum))?.short || 'Dic';
}

function getEasterSundayDate(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function moveToNextMonday(year, month, day) {
  const dt = new Date(year, month - 1, day);
  const dow = dt.getDay();
  if (dow === 1) return dt;
  const add = dow === 0 ? 1 : 8 - dow;
  dt.setDate(dt.getDate() + add);
  return dt;
}

function addDays(baseDate, offset) {
  const dt = new Date(baseDate.getTime());
  dt.setDate(dt.getDate() + offset);
  return dt;
}

const HOLIDAYS_CACHE = {};

export function getColombiaHolidaysForYear(year) {
  const yr = Number(year) || 2026;
  if (HOLIDAYS_CACHE[yr]) return HOLIDAYS_CACHE[yr];

  const map = {};
  const put = (dt, name) => {
    const m = dt.getMonth() + 1;
    const d = dt.getDate();
    if (!map[m]) map[m] = {};
    map[m][d] = name;
  };

  // Festivos fijos
  put(new Date(yr, 0, 1), 'Año Nuevo');
  put(new Date(yr, 4, 1), 'Día del Trabajo');
  put(new Date(yr, 6, 20), 'Independencia de Colombia');
  put(new Date(yr, 7, 7), 'Batalla de Boyacá');
  put(new Date(yr, 11, 8), 'Inmaculada Concepción');
  put(new Date(yr, 11, 25), 'Navidad');

  // Festivos trasladables (Ley Emiliani)
  put(moveToNextMonday(yr, 1, 6), 'Reyes Magos');
  put(moveToNextMonday(yr, 3, 19), 'San José');
  put(moveToNextMonday(yr, 6, 29), 'San Pedro y San Pablo');
  put(moveToNextMonday(yr, 8, 15), 'Asunción de la Virgen');
  put(moveToNextMonday(yr, 10, 12), 'Día de la Raza');
  put(moveToNextMonday(yr, 11, 1), 'Todos los Santos');
  put(moveToNextMonday(yr, 11, 11), 'Independencia de Cartagena');

  // Relativos a Pascua
  const easter = getEasterSundayDate(yr);
  put(addDays(easter, -3), 'Jueves Santo');
  put(addDays(easter, -2), 'Viernes Santo');
  put(addDays(easter, 43), 'Ascensión del Señor');
  put(addDays(easter, 64), 'Corpus Christi');
  put(addDays(easter, 71), 'Sagrado Corazón');

  HOLIDAYS_CACHE[yr] = map;
  return map;
}

export function getColombiaHolidaysForMonth(year, monthNum) {
  const byYear = getColombiaHolidaysForYear(year);
  return byYear[Number(monthNum) || 12] || {};
}

export function getWeekDefinitions(year, monthNum) {
  const days = getDaysInMonth(year, monthNum);
  const weeks = [];
  let start = 1;
  let wNum = 1;

  for (let d = 1; d <= days; d++) {
    const dow = new Date(year, monthNum - 1, d).getDay();
    if (dow === 0 || d === days) {
      weeks.push({
        week: wNum,
        start,
        end: d,
        label: `Sem ${wNum} (${start}-${d})`,
      });
      wNum += 1;
      start = d + 1;
    }
  }
  return weeks;
}

export const EVENT_ORDER = [
  'Día Regular',
  'Fin de Semana',
  'Festivo',
  'Black Friday / Promo',
  'Escalonado',
  '2x1 / Segunda Prenda',
  'Aniversario / Madrugón',
  'Quincena / Prima',
  'Especial Navidad',
];

export const DAY_TYPE_SORT_ORDER = [
  'Lunes',
  'Lunes festivo',
  'Martes',
  'Martes festivo',
  'Miércoles',
  'Miércoles festivo',
  'Jueves',
  'Jueves festivo',
  'Viernes',
  'Viernes festivo',
  'Sábado',
  'Sábado festivo',
  'Domingo',
  'Domingo festivo',
];

const BASE_NON_ACTIVATION_EVENTS = new Set([
  '',
  'dia regular',
  'fin de semana',
  'festivo',
  'normal',
  'base',
  'sin activacion',
]);

function normalizeTextSimple(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function isActivationEvent(eventName) {
  const norm = normalizeTextSimple(eventName);
  return !BASE_NON_ACTIVATION_EVENTS.has(norm);
}

export function matchesEventFilter(meta, filterVal) {
  if (!filterVal || filterVal === 'ALL') return true;
  if (filterVal === 'WITH_ACT') return Boolean(meta?.hasActivation);
  if (filterVal === 'WITHOUT_ACT') return !meta?.hasActivation;
  if (filterVal.startsWith('EVENT:')) {
    const target = normalizeTextSimple(filterVal.slice(6));
    return normalizeTextSimple(meta?.event) === target;
  }
  return true;
}

const DAY_NAMES_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function getDayMetadata(day, year, monthNum, extraHolidays = [], eventsMap = {}) {
  const yr = Number(year) || 2026;
  const mo = Number(monthNum) || 12;
  const d = Number(day) || 1;
  const dt = new Date(yr, mo - 1, d);
  const dow = dt.getDay();
  const dayName = DAY_NAMES_ES[dow];

  const colHolidays = getColombiaHolidaysForMonth(yr, mo);
  const holidayName = colHolidays[d] || '';
  const isExtraHoliday = Array.isArray(extraHolidays) && extraHolidays.includes(d);
  const isHoliday = Boolean(holidayName) || isExtraHoliday;
  const dayType = isHoliday ? `${dayName} festivo` : dayName;

  const weeks = getWeekDefinitions(yr, mo);
  const weekObj = weeks.find((w) => d >= w.start && d <= w.end) || weeks[0];

  const defaultEvent = isHoliday
    ? 'Festivo'
    : dow === 0 || dow === 6
    ? 'Fin de Semana'
    : 'Día Regular';

  const manualEv = eventsMap?.[d];
  const event =
    manualEv !== undefined && String(manualEv).trim() !== ''
      ? String(manualEv).trim()
      : defaultEvent;

  const monthShort = getMonthShortLabel(mo);

  return {
    day: d,
    dateStr: `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${yr}`,
    shortLabel: `${String(d).padStart(2, '0')} ${monthShort}`,
    dayName,
    dayType,
    isHoliday,
    holidayName,
    week: weekObj?.week || 1,
    quincena: d <= 15 ? 1 : 2,
    event,
    hasActivation: isActivationEvent(event),
  };
}

export function getMonthUniqueEvents(year, monthNum, holidays = [], eventsMap = {}) {
  const days = getDaysInMonth(year, monthNum);
  const actSet = new Set();
  const baseSet = new Set();

  for (let d = 1; d <= days; d++) {
    const m = getDayMetadata(d, year, monthNum, holidays, eventsMap);
    if (m.hasActivation) actSet.add(m.event);
    else baseSet.add(m.event);
  }

  return {
    activations: Array.from(actSet),
    baseEvents: Array.from(baseSet),
  };
}

// ============================================================================
// CREACIÓN Y NORMALIZACIÓN DE REGISTROS POR TIENDA
// ============================================================================

export function getDefaultStoreDailyPpto(_storeId, daysCount) {
  return Array.from({ length: daysCount }, () => 0);
}

export function createEmptyStoreRecords(year, monthNum, storesList = STORES_CATALOG) {
  const days = getDaysInMonth(year, monthNum);
  const stores = {};
  (storesList || STORES_CATALOG).forEach((st) => {
    stores[st.id] = Array.from({ length: days }, (_, idx) => ({
      day: idx + 1,
      operated: true,
      ppto: 0,
      sales: 0,
      units: 0,
      tickets: 0,
      traffic: 0,
      salesLY: 0,
      unitsLY: 0,
      ticketsLY: 0,
      trafficLY: 0,
    }));
  });
  return { stores };
}

export function normalizeStoreRecords(rawRecords, year, monthNum, storesList = STORES_CATALOG) {
  const days = getDaysInMonth(year, monthNum);
  const sourceStores = rawRecords?.stores || {};
  const stores = {};

  (storesList || STORES_CATALOG).forEach((st) => {
    const existing = Array.isArray(sourceStores[st.id]) ? sourceStores[st.id] : [];
    stores[st.id] = Array.from({ length: days }, (_, idx) => {
      const r = existing[idx] || {};
      return {
        day: idx + 1,
        operated: r.operated !== undefined ? Boolean(r.operated) : true,
        ppto: Number(r.ppto) || 0,
        sales: Number(r.sales) || 0,
        units: Number(r.units) || 0,
        tickets: Number(r.tickets) || 0,
        traffic: Number(r.traffic) || 0,
        salesLY: Number(r.salesLY) || 0,
        unitsLY: Number(r.unitsLY) || 0,
        ticketsLY: Number(r.ticketsLY) || 0,
        trafficLY: Number(r.trafficLY) || 0,
      };
    });
  });

  return { stores };
}

// ============================================================================
// UTILIDADES DE PARSEO NUMÉRICO COLOMBIANO (EXCEL) Y MATCHING DE TIENDAS
// ============================================================================

export function parseExcelNumber(rawVal) {
  if (rawVal === null || rawVal === undefined) return 0;
  let s = String(rawVal)
    .replace(/[\u2212\u2013]/g, '-')
    .replace(/\$/g, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s === '-' || s === '—') return 0;

  const isNeg =
    s.startsWith('-') ||
    s.endsWith('-') ||
    (s.startsWith('(') && s.endsWith(')'));
  s = s.replace(/[()+-]/g, '');

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');

  if (hasDot && hasComma) {
    // El último separador define el decimal
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Si tiene 1 coma y 1-2 dígitos después -> decimal (ej. 167605,17 o 2,12)
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      s = `${parts[0]}.${parts[1]}`;
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasDot) {
    // En Colombia "$ 2.012.960" o "15.300" usa puntos de miles
    const parts = s.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      s = s.replace(/\./g, '');
    }
  }

  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return isNeg ? -n : n;
}

export function buildStoreMatcher(catalogStores, storeNames = {}) {
  const byId = new Map();
  const byNormName = new Map();

  (catalogStores || []).forEach((st) => {
    const id = normalizeStoreId(st.id, st.cia);
    byId.set(id, st);
    const fullName = storeNames[st.id] || st.name || st.id;
    byNormName.set(normalizeTextSimple(fullName), st);
    const extracted = extractStoreCodeFromText(fullName, st.cia);
    if (extracted && !byId.has(extracted)) {
      byId.set(extracted, st);
    }
  });

  return function matchStore(rawLabel, rawCode = '', ciaHint = null) {
    if (rawCode) {
      const idFromCode = normalizeStoreId(rawCode, ciaHint);
      if (byId.has(idFromCode)) return byId.get(idFromCode);
    }
    const directId = normalizeStoreId(rawLabel, ciaHint);
    if (directId && byId.has(directId)) {
      return byId.get(directId);
    }
    const idFromLabel = extractStoreCodeFromText(rawLabel, ciaHint);
    if (idFromLabel && byId.has(idFromLabel)) {
      return byId.get(idFromLabel);
    }
    const normLabel = normalizeTextSimple(rawLabel);
    if (normLabel && byNormName.has(normLabel)) {
      return byNormName.get(normLabel);
    }
    const specialMatch = matchSucursalPrincipalRow(rawLabel, catalogStores);
    if (specialMatch) return specialMatch;
    return null;
  };
}

// ============================================================================
// PARSER 1: PRESUPUESTO NACIONAL DESDE TABLA DINÁMICA (LIDER | CIA | CO | DESC | FECHAS...)
// ============================================================================

export function parseNationalPivotBudgetFromExcel(
  rawText,
  existingStores = STORES_CATALOG,
  daysCount = 31
) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { ok: false, error: 'Pega las filas de tu tabla dinámica de presupuesto.' };
  }

  const existingMap = new Map(
    (existingStores || []).map((s) => [normalizeStoreId(s.id, s.cia), s])
  );

  // Detectar fila de encabezados con fechas
  let headerIdx = -1;
  let colMap = { leader: 0, cia: 1, co: 2, desc: 3 };
  let dayColumns = [];

  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const cells = lines[i].split('\t').map((c) => c.trim());
    const joined = normalizeTextSimple(cells.join(' '));
    if (
      joined.includes('desc') ||
      joined.includes('lider') ||
      cells.some((c) => /^\d{4}-\d{2}-\d{2}$/.test(c))
    ) {
      headerIdx = i;
      cells.forEach((cell, cIdx) => {
        const norm = normalizeTextSimple(cell);
        if (norm === 'lider' || norm.includes('coordinador')) colMap.leader = cIdx;
        else if (norm === 'cia') colMap.cia = cIdx;
        else if (norm === 'co') colMap.co = cIdx;
        else if (norm.includes('desc') || norm.includes('tienda')) colMap.desc = cIdx;
        else if (/^\d{4}-\d{2}-\d{2}$/.test(cell)) {
          const d = Number(cell.slice(8, 10));
          if (d >= 1 && d <= daysCount) dayColumns.push({ idx: cIdx, day: d });
        } else if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(cell)) {
          const d = Number(cell.split('/')[0]);
          if (d >= 1 && d <= daysCount) dayColumns.push({ idx: cIdx, day: d });
        } else if (/^(dia[_\s-]*)?(\d{1,2})$/i.test(cell)) {
          const d = Number(cell.replace(/\D/g, ''));
          if (d >= 1 && d <= daysCount) dayColumns.push({ idx: cIdx, day: d });
        }
      });
      break;
    }
  }

  // Si pegaron sin encabezados, asumimos columnas estándar: Lider(0) | cia(1) | co(2) | Desc(3) | días 1..daysCount desde col 4
  if (dayColumns.length === 0) {
    for (let d = 1; d <= daysCount; d++) {
      dayColumns.push({ idx: 3 + d, day: d });
    }
  }

  const parsedStores = [];
  const updatesByStore = {};
  const leadersSet = new Set();
  let totalBudget = 0;
  let newStoresCount = 0;
  let lastValidLeader = '';

  const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;

  for (let i = startRow; i < lines.length; i++) {
    const cells = lines[i].split('\t');
    const rawLeader = (cells[colMap.leader] || '').replace(/\s+/g, ' ').trim();
    const rawCia = (cells[colMap.cia] || '').trim();
    const rawCo = (cells[colMap.co] || '').trim();
    const rawDesc = (cells[colMap.desc] || '').replace(/\s+/g, ' ').trim();

    const normLeader = normalizeTextSimple(rawLeader);
    const normCia = normalizeTextSimple(rawCia);

    // Saltar filas de subtotales y totales de tabla dinámica
    if (
      normLeader.startsWith('total') ||
      normCia.startsWith('total') ||
      !rawDesc ||
      normalizeTextSimple(rawDesc).startsWith('total')
    ) {
      continue;
    }

    const effectiveLeader = rawLeader || lastValidLeader || 'Sin Líder';
    if (rawLeader) lastValidLeader = rawLeader;

    const ciaVal = rawCia === '2' || rawCia === '1' ? rawCia : null;
    const spMatch = matchSucursalPrincipalRow(rawDesc, SUCURSAL_PRINCIPAL_STORES);
    const codeFromDesc = extractStoreCodeFromText(rawDesc, ciaVal);
    const storeId =
      spMatch?.id || codeFromDesc || normalizeStoreId(rawCo, ciaVal || '1');

    if (!storeId) continue;

    const canal = spMatch?.canal || inferCanalFromCode(storeId, ciaVal);
    const finalCia = spMatch?.cia || ciaVal || inferCiaFromCanal(canal);

    const prevStore = existingMap.get(storeId);
    if (!prevStore) newStoresCount += 1;

    const daysMap = {};
    let storeTotal = 0;
    dayColumns.forEach(({ idx, day }) => {
      const val = Math.max(0, Math.round(parseExcelNumber(cells[idx])));
      daysMap[day] = val;
      storeTotal += val;
    });

    totalBudget += storeTotal;
    leadersSet.add(effectiveLeader);
    updatesByStore[storeId] = daysMap;

    parsedStores.push({
      id: storeId,
      canal,
      cia: finalCia,
      leader: effectiveLeader,
      name: rawDesc,
      phone: prevStore?.phone || '',
      totalPpto: storeTotal,
    });
  }

  if (parsedStores.length === 0) {
    return {
      ok: false,
      error:
        'No se reconocieron filas válidas. Verifica que tenga las columnas: Lider | cia | co | Desc C.O. | Fechas.',
    };
  }

  return {
    ok: true,
    parsedStores,
    updatesByStore,
    leadersCount: leadersSet.size,
    newStoresCount,
    totalBudget,
    daysDetected: dayColumns.length,
  };
}

// ============================================================================
// PARSER 2: TRÁFICO MASIVO (SOPORTA AÑO ACTUAL Y AÑO ANTERIOR LY POR FECHA)
// ============================================================================

export function parseTrafficReportFromExcel(
  rawText,
  catalogStores = STORES_CATALOG,
  storeNames = {},
  targetYear = 2026,
  targetMonth = 12
) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { ok: false, error: 'Pega las filas de tu reporte de tráfico.' };
  }

  const matchStore = buildStoreMatcher(catalogStores, storeNames);

  let headerIdx = -1;
  let cols = {
    fecha: 0,
    tienda: 1,
    codigo: 2,
    entradas: 3,
    venta: 4,
    facturas: 5,
    articulos: 6,
  };

  for (let i = 0; i < Math.min(4, lines.length); i++) {
    const cells = lines[i].split('\t').map((c) => normalizeTextSimple(c));
    if (
      cells.some((c) => c.includes('entradas') || c.includes('trafico')) ||
      (cells.some((c) => c.includes('fecha')) && cells.some((c) => c.includes('tienda')))
    ) {
      headerIdx = i;
      cells.forEach((c, idx) => {
        if (c === 'fecha' || c.startsWith('fecha')) cols.fecha = idx;
        else if (c === 'tienda' || c.includes('desc')) cols.tienda = idx;
        else if (c.includes('codigo')) cols.codigo = idx;
        else if (c.includes('entrada') || c.includes('trafico')) cols.entradas = idx;
        else if (c === 'venta' || c === 'ventas') cols.venta = idx;
        else if (c === 'facturas' || c === 'tickets') cols.facturas = idx;
        else if (c === 'articulos' || c === 'unidades') cols.articulos = idx;
      });
      break;
    }
  }

  const parseDateDay = (rawDate) => {
    const s = String(rawDate || '').trim();
    const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
    if (dmy) {
      const d = Number(dmy[1]);
      const m = Number(dmy[2]);
      let y = Number(dmy[3]);
      if (y < 100) y += 2000;
      return { day: d, month: m, year: y };
    }
    const ymd = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
    if (ymd) {
      return {
        year: Number(ymd[1]),
        month: Number(ymd[2]),
        day: Number(ymd[3]),
      };
    }
    return null;
  };

  const targetYr = Number(targetYear);
  const prevYr = targetYr - 1;
  const maxDaysInTarget = getDaysInMonth(targetYr, targetMonth);

  const updatesByStoreDay = {};
  const matchedRows = [];
  const unmatchedLabels = [];
  const daysSet = new Set();
  const wrongMonthCount = { count: 0 };
  let countCurrent = 0;
  let countLY = 0;
  let totalEntradas = 0;
  let totalEntradasLY = 0;
  let totalSales = 0;

  const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;

  for (let i = startRow; i < lines.length; i++) {
    const cells = lines[i].split('\t');
    if (cells.length < 4) continue;

    const rawDate = (cells[cols.fecha] || '').trim();
    const rawTienda = (cells[cols.tienda] || '').trim();
    const rawCodigo = (cells[cols.codigo] || '').trim();

    if (!rawTienda && !rawCodigo) continue;
    if (normalizeTextSimple(rawTienda).startsWith('total')) continue;

    const parsedDt = parseDateDay(rawDate);
    let dayNum = null;
    let isLY = false;

    if (parsedDt) {
      if (
        parsedDt.month !== Number(targetMonth) ||
        (parsedDt.year !== targetYr && parsedDt.year !== prevYr)
      ) {
        wrongMonthCount.count += 1;
        continue;
      }
      dayNum = parsedDt.day;
      isLY = parsedDt.year === prevYr;
    }

    if (!dayNum || dayNum < 1 || dayNum > maxDaysInTarget) continue;

    const st = matchStore(rawTienda, rawCodigo);
    if (!st) {
      const lbl = rawTienda || rawCodigo;
      if (!unmatchedLabels.includes(lbl)) unmatchedLabels.push(lbl);
      continue;
    }

    const traffic = Math.max(0, Math.round(parseExcelNumber(cells[cols.entradas])));
    const sales = Math.round(parseExcelNumber(cells[cols.venta]));
    const tickets = Math.round(parseExcelNumber(cells[cols.facturas]));
    const units = Math.round(parseExcelNumber(cells[cols.articulos]));

    if (!updatesByStoreDay[st.id]) updatesByStoreDay[st.id] = {};
    if (!updatesByStoreDay[st.id][dayNum]) updatesByStoreDay[st.id][dayNum] = {};

    if (isLY) {
      updatesByStoreDay[st.id][dayNum].ly = { traffic, sales, tickets, units };
      countLY += 1;
      totalEntradasLY += traffic;
    } else {
      updatesByStoreDay[st.id][dayNum].current = { traffic, sales, tickets, units };
      countCurrent += 1;
      totalEntradas += traffic;
      totalSales += sales;
    }

    daysSet.add(dayNum);

    matchedRows.push({
      day: dayNum,
      dateStr: rawDate,
      year: isLY ? prevYr : targetYr,
      isLY,
      storeId: st.id,
      storeName: storeNames[st.id] || st.name,
      leader: st.leader,
      traffic,
      sales,
      tickets,
      units,
    });
  }

  if (matchedRows.length === 0) {
    const hint =
      wrongMonthCount.count > 0
        ? `Detectamos ${wrongMonthCount.count} filas de otro mes/año. Se aceptan fechas de ${getMonthLabel(
            targetMonth
          )} ${targetYr} (Actual) o ${prevYr} (Año Anterior LY).`
        : 'No se reconocieron tiendas válidas. Verifica que pegues las columnas Fecha, Tienda, Codigo Tienda y Entradas.';
    return { ok: false, error: hint };
  }

  return {
    ok: true,
    updatesByStoreDay,
    matchedRows,
    unmatchedLabels,
    daysDetected: Array.from(daysSet).sort((a, b) => a - b),
    storesUpdatedCount: Object.keys(updatesByStoreDay).length,
    countCurrent,
    countLY,
    totalEntradas,
    totalEntradasLY,
    totalSales,
    wrongMonthSkipped: wrongMonthCount.count,
  };
}

// ============================================================================
// PARSER 3: INFORME DE VENTAS DIARIO (24 COLS POWER BI / QUEST + FORMATOS CLÁSICOS)
// ============================================================================

export function parseDailySalesReportFromExcel(
  rawText,
  catalogStores = STORES_CATALOG,
  storeNames = {}
) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ''))
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { ok: false, error: 'Pega las filas de tu Informe de ventas diario.' };
  }

  const matchStore = buildStoreMatcher(catalogStores, storeNames);

  // 1. Detectar fila de encabezados y mapear columnas dinámicamente por nombre
  let headerIdx = -1;
  const cols = {
    ppto: -1,
    sales: -1,
    salesLY: -1,
    units: -1,
    unitsLY: -1,
    tickets: -1,
    ticketsLY: -1,
  };

  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const rawCells = lines[i].split('\t').map((c) => normalizeTextSimple(c));
    const joined = rawCells.join(' ');
    if (
      joined.includes('agrupar por') ||
      joined.includes('venta (ano actual)') ||
      joined.includes('unidades ano actual') ||
      (joined.includes('ppto') && joined.includes('venta'))
    ) {
      headerIdx = i;
      rawCells.forEach((h, idx) => {
        if (!h) return;
        const isPctOrRent =
          h.includes('%') ||
          h.includes('cump') ||
          h.includes('crec') ||
          h.includes('rent');
        if (isPctOrRent) return;

        if (cols.ppto === -1 && h.includes('ppto') && !h.includes('unidad')) {
          cols.ppto = idx;
        } else if (
          cols.sales === -1 &&
          h.includes('venta') &&
          h.includes('actual') &&
          !h.includes('variacion') &&
          !h.includes('deuda')
        ) {
          cols.sales = idx;
        } else if (
          cols.salesLY === -1 &&
          h.includes('venta') &&
          h.includes('anterior')
        ) {
          cols.salesLY = idx;
        } else if (
          cols.units === -1 &&
          h.includes('unidad') &&
          h.includes('actual') &&
          !h.includes('ppto') &&
          !h.includes('deuda')
        ) {
          cols.units = idx;
        } else if (
          cols.unitsLY === -1 &&
          h.includes('anterior') &&
          (h.includes('unidad') || h.includes('cantidad inventario'))
        ) {
          cols.unitsLY = idx;
        } else if (
          cols.tickets === -1 &&
          (h.includes('factura') || h.includes('ticket')) &&
          h.includes('actual')
        ) {
          cols.tickets = idx;
        } else if (
          cols.ticketsLY === -1 &&
          (h.includes('factura') || h.includes('ticket')) &&
          h.includes('anterior')
        ) {
          cols.ticketsLY = idx;
        }
      });

      rawCells.forEach((h, idx) => {
        if (!h || h.includes('%') || h.includes('cump') || h.includes('crec')) return;
        if (cols.sales === -1 && (h === 'venta' || h === 'ventas')) cols.sales = idx;
        if (cols.units === -1 && (h === 'unidades' || h === 'unds' || h === 'articulos')) {
          cols.units = idx;
        }
        if (cols.tickets === -1 && (h === 'facturas' || h === 'tickets')) {
          cols.tickets = idx;
        }
      });
      break;
    }
  }

  const hasDynamicCols = cols.sales >= 0 && cols.units >= 0 && cols.tickets >= 0;
  const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;

  const updatesByStore = {};
  const matchedRows = [];
  const unmatchedLabels = [];
  const totals = { sales: 0, units: 0, tickets: 0, salesLY: 0, ppto: 0 };

  for (let i = startRow; i < lines.length; i++) {
    const cells = lines[i].split('\t').map((c) => c.trim());
    if (cells.length < 3) continue;

    let storeCellIdx = -1;
    let matchedStore = null;
    for (let c = 0; c < Math.min(4, cells.length); c++) {
      const candidate = cells[c];
      if (!candidate || normalizeTextSimple(candidate).startsWith('total')) continue;
      const found =
        matchSucursalPrincipalRow(candidate, catalogStores) ||
        matchStore(candidate);
      if (found) {
        matchedStore = found;
        storeCellIdx = c;
        break;
      }
    }

    if (!matchedStore) {
      const rawLabel = cells[0] || cells[1] || '';
      const norm = normalizeTextSimple(rawLabel);
      if (
        rawLabel &&
        !norm.startsWith('total') &&
        !norm.includes('resumen') &&
        /[a-z]/i.test(rawLabel)
      ) {
        if (!unmatchedLabels.includes(rawLabel)) unmatchedLabels.push(rawLabel);
      }
      continue;
    }

    const readNonNegCol = (idx) =>
      idx >= 0 && idx < cells.length
        ? Math.max(0, Math.round(parseExcelNumber(cells[idx])))
        : 0;
    const readSignedCol = (idx) =>
      idx >= 0 && idx < cells.length
        ? Math.round(parseExcelNumber(cells[idx]))
        : 0;

    let ppto = 0;
    let sales = 0;
    let salesLY = 0;
    let units = 0;
    let unitsLY = 0;
    let tickets = 0;
    let ticketsLY = 0;

    if (hasDynamicCols) {
      ppto = readNonNegCol(cols.ppto);
      sales = readSignedCol(cols.sales);
      salesLY = readSignedCol(cols.salesLY);
      units = readSignedCol(cols.units);
      unitsLY = readSignedCol(cols.unitsLY);
      tickets = readSignedCol(cols.tickets);
      ticketsLY = readSignedCol(cols.ticketsLY);
    } else {
      const nums = cells.slice(storeCellIdx + 1).map((c) => parseExcelNumber(c));
      if (nums.length >= 21) {
        ppto = Math.max(0, Math.round(nums[0] || 0));
        sales = Math.round(nums[1] || 0);
        salesLY = Math.round(nums[7] || 0);
        units = Math.round(nums[15] || 0);
        unitsLY = Math.round(nums[18] || 0);
        tickets = Math.round(nums[20] || 0);
        ticketsLY = Math.round(nums[21] || 0);
      } else if (nums.length >= 9) {
        ppto = Math.max(0, Math.round(nums[0] || 0));
        sales = Math.round(nums[1] || 0);
        salesLY = Math.round(nums[3] || 0);
        units = Math.round(nums[5] || 0);
        unitsLY = Math.round(nums[6] || 0);
        tickets = Math.round(nums[8] || 0);
        ticketsLY = Math.round(nums[9] || 0);
      } else if (nums.length >= 4) {
        ppto = Math.max(0, Math.round(nums[0] || 0));
        sales = Math.round(nums[1] || 0);
        units = Math.round(nums[2] || 0);
        tickets = Math.round(nums[3] || 0);
      } else {
        sales = Math.round(nums[0] || 0);
        units = Math.round(nums[1] || 0);
        tickets = Math.round(nums[2] || 0);
      }
    }

    // Si dos filas del Excel caen en el mismo ID, se suman en lugar de sobrescribirse
    if (updatesByStore[matchedStore.id]) {
      const prev = updatesByStore[matchedStore.id];
      prev.ppto += ppto;
      prev.sales += sales;
      prev.units += units;
      prev.tickets += tickets;
      prev.salesLY += salesLY;
      prev.unitsLY += unitsLY;
      prev.ticketsLY += ticketsLY;

      const existingRow = matchedRows.find((r) => r.storeId === matchedStore.id);
      if (existingRow) {
        existingRow.ppto = prev.ppto;
        existingRow.sales = prev.sales;
        existingRow.units = prev.units;
        existingRow.tickets = prev.tickets;
        existingRow.salesLY = prev.salesLY;
      }
    } else {
      updatesByStore[matchedStore.id] = {
        ppto,
        sales,
        units,
        tickets,
        salesLY,
        unitsLY,
        ticketsLY,
      };
      matchedRows.push({
        storeId: matchedStore.id,
        storeName: storeNames[matchedStore.id] || matchedStore.name,
        leader: matchedStore.leader,
        ppto,
        sales,
        units,
        tickets,
        salesLY,
      });
    }

    totals.ppto += ppto;
    totals.sales += sales;
    totals.units += units;
    totals.tickets += tickets;
    totals.salesLY += salesLY;
  }

  if (matchedRows.length === 0) {
    return {
      ok: false,
      error:
        'No se reconocieron tiendas en el informe pegado. Verifica que incluya los códigos o nombres de tienda.',
    };
  }

  return {
    ok: true,
    updatesByStore,
    matchedRows,
    matchedStores: matchedRows.map((r) => r.storeName),
    unmatchedLabels,
    totals,
  };
}

// ============================================================================
// PARSER 4: MATRIZ MENSUAL (TIENDAS × DÍAS 1..31)
// ============================================================================

export function parseBulkMatrixFromExcel(
  rawText,
  catalogStores = STORES_CATALOG,
  storeNames = {},
  daysCount = 31
) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { ok: false, error: 'Pega las filas copiadas desde Excel.' };
  }

  const matchStore = buildStoreMatcher(catalogStores, storeNames);
  const updatesByStore = {};
  const matchedStores = [];
  let totalAmount = 0;

  lines.forEach((line) => {
    const cells = line.split('\t').map((c) => c.trim());
    if (cells.length < 2) return;

    let st = matchStore(cells[0]);
    let dataStart = 1;
    if (!st && cells.length >= 3) {
      st = matchStore(cells[1], cells[0]);
      dataStart = 2;
    }
    if (!st) return;

    // Si col 1 parece ser el nombre de la tienda (texto no numérico), saltar a col 2
    if (
      dataStart === 1 &&
      cells[1] &&
      /[a-z]{3,}/i.test(cells[1]) &&
      parseExcelNumber(cells[1]) === 0
    ) {
      dataStart = 2;
    }

    const daysMap = {};
    for (let d = 1; d <= daysCount; d++) {
      const cellIdx = dataStart + (d - 1);
      if (cellIdx < cells.length && cells[cellIdx] !== '') {
        const val = Math.round(parseExcelNumber(cells[cellIdx]));
        daysMap[d] = val;
        totalAmount += val;
      }
    }

    if (Object.keys(daysMap).length > 0) {
      updatesByStore[st.id] = daysMap;
      matchedStores.push(storeNames[st.id] || st.name);
    }
  });

  if (matchedStores.length === 0) {
    return {
      ok: false,
      error: 'No se reconocieron códigos de tienda válidos en las filas pegadas.',
    };
  }

  return {
    ok: true,
    updatesByStore,
    matchedStores,
    totalAmount,
  };
}

// ============================================================================
// FORMATEADORES MONETARIOS Y KPI (FORMATO COLOMBIA: MILES ".", DECIMALES ",")
// ============================================================================

export function fmtCOP(val) {
  const n = Math.round(Number(val) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('es-CO')}`;
}

export function fmtCOPDecimals(val) {
  const n = Number(val) || 0;
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function fmtMillions(val, decimals = 1, showPlus = false) {
  const m = (Number(val) || 0) / 1_000_000;
  const sign = m < -0.0001 ? '-' : showPlus && m > 0.0001 ? '+' : '';
  const formatted = Math.abs(m).toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}$${formatted}M`;
}

export function fmtThousandsK(val) {
  const k = Math.round((Number(val) || 0) / 1000);
  const sign = k < 0 ? '-' : '';
  return `${sign}$${Math.abs(k).toLocaleString('es-CO')}k`;
}

export function fmtPct(val, decimals = 1, showPlus = false) {
  const n = Number(val) || 0;
  const sign = n < -0.0001 ? '-' : showPlus && n > 0.0001 ? '+' : '';
  const formatted = Math.abs(n).toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${formatted}%`;
}

export function fmtDec(val, decimals = 2) {
  const n = Number(val) || 0;
  return n.toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtInt(val, compact = false) {
  const n = Math.round(Number(val) || 0);
  if (compact && Math.abs(n) >= 100000) {
    const k = n / 1000;
    return `${k.toLocaleString('es-CO', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}k`;
  }
  return n.toLocaleString('es-CO');
}
