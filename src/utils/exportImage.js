import { toPng } from 'html-to-image';

const MAX_CANVAS_PIXELS = 14_000_000;
const MAX_CANVAS_SIDE = 12_000;

/**
 * Convierte un texto cualquiera en un nombre de archivo seguro para descargar.
 */
export function sanitizeExportFilename(rawName = 'analisis') {
  const clean = String(rawName || 'analisis')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);

  return clean || 'analisis';
}

/**
 * Construye el nombre final del archivo PNG con marca Quest y fecha de descarga.
 */
export function buildExportFilename(baseName, dateStamp = null) {
  const slug = sanitizeExportFilename(baseName);
  const stamp = dateStamp || new Date().toISOString().slice(0, 10);
  return `quest-${slug}-${stamp}.png`;
}

/**
 * Calcula un pixelRatio seguro para evitar que navegadores móviles (iOS/Android)
 * recorten o dejen en blanco imágenes muy altas al superar el límite del canvas.
 */
export function computeSafePixelRatio(width, height, preferredRatio = 2) {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const pref = Math.max(1, Number(preferredRatio) || 2);

  const ratioByArea = Math.sqrt(MAX_CANVAS_PIXELS / (w * h));
  const ratioBySide = MAX_CANVAS_SIDE / Math.max(w, h);
  const clamped = Math.min(pref, ratioByArea, ratioBySide);

  return Math.max(0.75, Math.floor(clamped * 100) / 100);
}

/**
 * Expande temporalmente contenedores con scroll (max-h, overflow-x-auto, overflow-hidden)
 * y desactiva headers/footers sticky para capturar el 100% de tablas y reportes largos
 * sin cortes verticales ni horizontales. Respeta mapas Leaflet intactos.
 */
function expandElementForFullCapture(element) {
  const saved = [];
  const savedSet = new Set();

  const saveNode = (node) => {
    if (!node || savedSet.has(node)) return;
    savedSet.add(node);
    saved.push({
      node,
      style: {
        overflow: node.style.overflow,
        overflowX: node.style.overflowX,
        overflowY: node.style.overflowY,
        maxHeight: node.style.maxHeight,
        height: node.style.height,
        width: node.style.width,
        minWidth: node.style.minWidth,
        maxWidth: node.style.maxWidth,
        position: node.style.position,
      },
      scrollTop: node.scrollTop,
      scrollLeft: node.scrollLeft,
    });
  };

  const hasLeafletMap = Boolean(element.querySelector?.('.leaflet-container'));
  const isInsideLeaflet = (node) => Boolean(node.closest?.('.leaflet-container'));

  const getComputed = (node) => {
    try {
      return window.getComputedStyle(node);
    } catch {
      return null;
    }
  };

  // 1. Expandir descendientes con scroll / altura máxima / posición sticky
  const descendants = element.querySelectorAll ? Array.from(element.querySelectorAll('*')) : [];
  let maxNeededWidth = element.offsetWidth || 0;

  descendants.forEach((node) => {
    if (isInsideLeaflet(node)) return;
    const cs = getComputed(node);
    if (!cs) return;

    const hasClippedOverflow =
      cs.overflow === 'auto' ||
      cs.overflow === 'scroll' ||
      cs.overflowY === 'auto' ||
      cs.overflowY === 'scroll' ||
      cs.overflowX === 'auto' ||
      cs.overflowX === 'scroll' ||
      (cs.maxHeight && cs.maxHeight !== 'none' && cs.maxHeight !== '0px');

    const actuallyOverflows =
      node.scrollHeight > node.clientHeight + 2 ||
      node.scrollWidth > node.clientWidth + 2;

    if (hasClippedOverflow || actuallyOverflows) {
      saveNode(node);
      node.scrollTop = 0;
      node.scrollLeft = 0;
      node.style.maxHeight = 'none';
      node.style.height = 'auto';
      node.style.overflow = 'visible';
      node.style.overflowX = 'visible';
      node.style.overflowY = 'visible';
    }

    if (cs.position === 'sticky') {
      saveNode(node);
      node.style.position = 'static';
    }

    if (node.tagName === 'TABLE' || hasClippedOverflow) {
      const sw = node.scrollWidth || 0;
      if (sw > maxNeededWidth) maxNeededWidth = sw;
    }
  });

  // 2. Expandir el contenedor raíz (si no es un mapa Leaflet de viewport fijo)
  if (!hasLeafletMap) {
    saveNode(element);
    element.scrollTop = 0;
    element.scrollLeft = 0;
    element.style.overflow = 'visible';
    element.style.overflowX = 'visible';
    element.style.overflowY = 'visible';
    element.style.maxHeight = 'none';
    element.style.height = 'auto';

    if (maxNeededWidth > (element.offsetWidth || 0) + 2) {
      element.style.width = `${Math.ceil(maxNeededWidth)}px`;
      element.style.minWidth = `${Math.ceil(maxNeededWidth)}px`;
      element.style.maxWidth = 'none';
    }
  }

  return () => {
    saved.forEach(({ node, style, scrollTop, scrollLeft }) => {
      node.style.overflow = style.overflow;
      node.style.overflowX = style.overflowX;
      node.style.overflowY = style.overflowY;
      node.style.maxHeight = style.maxHeight;
      node.style.height = style.height;
      node.style.width = style.width;
      node.style.minWidth = style.minWidth;
      node.style.maxWidth = style.maxWidth;
      node.style.position = style.position;
      node.scrollTop = scrollTop;
      node.scrollLeft = scrollLeft;
    });
  };
}

/**
 * Captura un elemento del DOM completo (gráfica, tarjeta KPI, tabla con scroll o mapa)
 * y lo descarga como imagen PNG en alta resolución sin recortar filas ni columnas,
 * excluyendo botones marcados con data-export-ignore="1".
 */
export async function exportElementAsPng(element, baseName = 'grafico', options = {}) {
  if (!element) {
    throw new Error('No se encontró el bloque a exportar.');
  }

  const {
    backgroundColor = '#FFFFFF',
    pixelRatio = 2,
    dateStamp = null,
    padding = 12,
  } = options;

  const filter = (node) => {
    if (!node || typeof node.getAttribute !== 'function') return true;
    return node.getAttribute('data-export-ignore') !== '1';
  };

  const restore = expandElementForFullCapture(element);
  let dataUrl;

  try {
    // Esperar 2 frames para que el navegador recalcule el alto/ancho expandido completo
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    const contentWidth = Math.ceil(
      Math.max(element.scrollWidth || 0, element.offsetWidth || 0)
    );
    const contentHeight = Math.ceil(
      Math.max(element.scrollHeight || 0, element.offsetHeight || 0)
    );
    const captureWidth = contentWidth + padding * 2;
    const captureHeight = contentHeight + padding * 2;
    const safePixelRatio = computeSafePixelRatio(
      captureWidth,
      captureHeight,
      pixelRatio
    );

    const renderOptions = {
      backgroundColor,
      pixelRatio: safePixelRatio,
      width: captureWidth,
      height: captureHeight,
      cacheBust: true,
      filter,
      style: {
        margin: '0',
        padding: padding > 0 ? `${padding}px` : undefined,
        width: `${captureWidth}px`,
        height: `${captureHeight}px`,
        maxHeight: 'none',
        maxWidth: 'none',
        overflow: 'visible',
        boxSizing: 'border-box',
      },
    };

    try {
      dataUrl = await toPng(element, renderOptions);
    } catch {
      // Reintento seguro omitiendo fuentes externas si el navegador bloquea alguna hoja CSS
      dataUrl = await toPng(element, {
        ...renderOptions,
        skipFonts: true,
        cacheBust: false,
      });
    }
  } finally {
    restore();
  }

  const filename = buildExportFilename(baseName, dateStamp);
  let href = dataUrl;
  let shouldRevoke = false;

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    href = URL.createObjectURL(blob);
    shouldRevoke = true;
  } catch {
    href = dataUrl;
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = href;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (shouldRevoke) {
    setTimeout(() => URL.revokeObjectURL(href), 4000);
  }

  return { filename, dataUrl };
}
