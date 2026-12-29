import { describe, it, expect } from 'vitest';
import { sanitizeExportFilename, buildExportFilename } from '../utils/exportImage';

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
});
