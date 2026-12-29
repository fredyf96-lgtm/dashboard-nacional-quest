import { describe, it, expect } from 'vitest';
import {
  sanitizeExportFilename,
  buildExportFilename,
  computeSafePixelRatio,
} from '../utils/exportImage';

describe('Utilidades de exportación PNG (exportImage)', () => {
  it('limpia acentos, espacios y caracteres especiales en nombres de archivo', () => {
    expect(sanitizeExportFilename('Evolución Diaria · Nacional (189 tiendas)')).toBe(
      'evolucion-diaria-nacional-189-tiendas'
    );
    expect(sanitizeExportFilename('')).toBe('analisis');
  });

  it('genera nombre de archivo PNG con prefijo quest y fecha', () => {
    expect(buildExportFilename('Ranking Ciudades', '2026-12-29')).toBe(
      'quest-ranking-ciudades-2026-12-29.png'
    );
  });

  it('mantiene calidad 2x en reportes normales y ajusta escala en tablas muy largas para evitar recortes en móvil', () => {
    // Tabla de 31 días normal (~1100x1600): mantiene 2x completo
    expect(computeSafePixelRatio(1100, 1600, 2)).toBe(2);

    // Tabla gigante de 160 tiendas (~1200x7000): reduce pixelRatio para no exceder límite de canvas móvil
    const ratioBig = computeSafePixelRatio(1200, 7000, 2);
    expect(ratioBig).toBeLessThan(2);
    expect(ratioBig).toBeGreaterThanOrEqual(1);
    expect(1200 * ratioBig * 7000 * ratioBig).toBeLessThanOrEqual(14_000_000);
  });
});
