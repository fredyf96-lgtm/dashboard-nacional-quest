import { toPng } from 'html-to-image';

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
  const stamp =
    dateStamp ||
    new Date().toISOString().slice(0, 10);
  return `quest-${slug}-${stamp}.png`;
}

/**
 * Captura un elemento del DOM (gráfica, tarjeta KPI, tabla o mapa) y lo descarga
 * como imagen PNG en alta resolución (2x), excluyendo botones marcados con
 * data-export-ignore="1".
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

  // Pequeña pausa para que cierren tooltips o animaciones pendientes antes de capturar
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));

  const renderOptions = {
    backgroundColor,
    pixelRatio,
    cacheBust: true,
    filter,
    style: {
      margin: '0',
      padding: padding > 0 ? `${padding}px` : undefined,
      boxSizing: 'border-box',
    },
  };

  let dataUrl;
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
