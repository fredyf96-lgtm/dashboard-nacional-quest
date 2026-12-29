export const ALLOWED_EMAIL_DOMAIN = 'quest.com.co';
export const VIEWER_EMAIL_STORAGE_KEY = 'quest_dashboard_viewer_email_v1';
export const VIEWER_DEVICE_STORAGE_KEY = 'quest_dashboard_device_id_v1';
export const PRESENCE_ACTIVE_TTL_MS = 95_000;
export const PRESENCE_STALE_DELETE_MS = 15 * 60 * 1000;

export function normalizeViewerEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

/**
 * Valida estrictamente que el correo tenga formato válido y pertenezca a @quest.com.co.
 */
export function isValidQuestEmail(raw) {
  const email = normalizeViewerEmail(raw);
  if (!email || email.length > 120) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domain] = parts;
  if (domain !== ALLOWED_EMAIL_DOMAIN) return false;
  if (localPart.length < 2 || localPart.length > 64) return false;
  if (localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    return false;
  }
  return /^[a-z0-9._%+-]+$/.test(localPart);
}

export function getStoredViewerEmail() {
  try {
    const stored = localStorage.getItem(VIEWER_EMAIL_STORAGE_KEY);
    return isValidQuestEmail(stored) ? normalizeViewerEmail(stored) : '';
  } catch {
    return '';
  }
}

export function saveViewerEmail(rawEmail) {
  const normalized = normalizeViewerEmail(rawEmail);
  if (!isValidQuestEmail(normalized)) return '';
  try {
    localStorage.setItem(VIEWER_EMAIL_STORAGE_KEY, normalized);
  } catch {
    // Ignorar cuotas de almacenamiento en modo privado
  }
  return normalized;
}

export function clearViewerEmail() {
  try {
    localStorage.removeItem(VIEWER_EMAIL_STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

/**
 * Mantiene un identificador persistente por dispositivo en localStorage para que
 * reabrir el enlace desde el mismo celular o PC no duplique usuarios en línea.
 */
export function getOrCreatePresenceSessionId() {
  try {
    let existing = localStorage.getItem(VIEWER_DEVICE_STORAGE_KEY);
    if (existing && /^[a-z0-9_-]{8,48}$/i.test(existing)) {
      return existing;
    }
    const rnd = Math.random().toString(36).slice(2, 10);
    existing = `dev_${Date.now().toString(36)}_${rnd}`;
    localStorage.setItem(VIEWER_DEVICE_STORAGE_KEY, existing);
    return existing;
  } catch {
    return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function detectDeviceType() {
  if (typeof navigator === 'undefined') return 'PC';
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'Tablet';
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return 'Celular';
  }
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'Celular';
  }
  return 'PC';
}

export const TAB_DISPLAY_LABELS = {
  dashboard: 'Dashboard',
  regiones: 'Regiones · Mapa',
  resumen: 'Resumen Zona',
  captura: 'Captura',
  tiendas: 'Tiendas',
  perdida: 'Venta Perdida',
  parametros: 'Parámetros',
};

/**
 * Filtra dispositivos con pulso reciente dentro del TTL y deduplica por
 * correo + tipo de dispositivo para evitar duplicados al reabrir el enlace en el mismo celular.
 */
export function filterActiveViewers(docs, nowMs = Date.now(), ttlMs = PRESENCE_ACTIVE_TTL_MS) {
  const sortedActive = (Array.isArray(docs) ? docs : [])
    .filter((item) => {
      if (!item || item.online === false) return false;
      const lastSeen = Number(item.lastSeenMs) || 0;
      if (!lastSeen) return false;
      return nowMs - lastSeen <= ttlMs;
    })
    .sort((a, b) => (Number(b.lastSeenMs) || 0) - (Number(a.lastSeenMs) || 0));

  const seenKeys = new Set();
  const deduped = [];

  sortedActive.forEach((item) => {
    const normEmail = normalizeViewerEmail(item.email);
    const devType = String(item.deviceType || 'PC').trim().toLowerCase();
    const dedupKey = normEmail ? `${normEmail}::${devType}` : item.sessionId || item.id;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);
    deduped.push(item);
  });

  const uniqueEmails = new Set(
    deduped.map((v) => normalizeViewerEmail(v.email)).filter(Boolean)
  );

  return {
    activeCount: deduped.length,
    uniqueEmailsCount: uniqueEmails.size,
    viewers: deduped,
  };
}
