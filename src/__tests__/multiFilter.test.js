import { describe, it, expect } from 'vitest';
import {
  ALL_FILTER,
  normalizeMultiFilter,
  matchesMultiFilter,
  filterListByMultiFilter,
  toggleMultiFilterItem,
  formatMultiFilterSummary,
  pruneMultiFilter,
  isFilterActive,
} from '../utils/multiFilter';

describe('Filtros múltiples y modo "Todos menos..." (multiFilter)', () => {
  const leaders = ['LIDER A', 'LIDER B', 'LIDER C', 'SUCURSAL PRINCIPAL'];

  it('normaliza valores heredados (ALL y texto simple) y filtros multi-selección', () => {
    expect(normalizeMultiFilter('ALL')).toEqual(ALL_FILTER);
    expect(normalizeMultiFilter('LIDER A')).toEqual({ mode: 'include', items: ['LIDER A'] });
    expect(normalizeMultiFilter({ mode: 'exclude', items: ['SUCURSAL PRINCIPAL'] })).toEqual({
      mode: 'exclude',
      items: ['SUCURSAL PRINCIPAL'],
    });
    expect(normalizeMultiFilter({ mode: 'include', items: [] })).toEqual(ALL_FILTER);
  });

  it('filtra en modo Incluir múltiple (2 o más zonas)', () => {
    const f = { mode: 'include', items: ['LIDER A', 'LIDER C'] };
    expect(isFilterActive(f)).toBe(true);
    expect(matchesMultiFilter(f, 'LIDER A')).toBe(true);
    expect(matchesMultiFilter(f, 'LIDER B')).toBe(false);
    expect(filterListByMultiFilter(leaders, f, (x) => x)).toEqual(['LIDER A', 'LIDER C']);
  });

  it('filtra en modo "Todos menos..." (excluir 1 o varios)', () => {
    const f = { mode: 'exclude', items: ['SUCURSAL PRINCIPAL'] };
    expect(isFilterActive(f)).toBe(true);
    expect(matchesMultiFilter(f, 'LIDER A')).toBe(true);
    expect(matchesMultiFilter(f, 'SUCURSAL PRINCIPAL')).toBe(false);
    expect(filterListByMultiFilter(leaders, f, (x) => x)).toEqual([
      'LIDER A',
      'LIDER B',
      'LIDER C',
    ]);
  });

  it('alterna elementos y vuelve a ALL cuando se desmarca el último', () => {
    let f = toggleMultiFilterItem(ALL_FILTER, 'LIDER A', 'include');
    expect(f).toEqual({ mode: 'include', items: ['LIDER A'] });

    f = toggleMultiFilterItem(f, 'LIDER B', 'include');
    expect(f).toEqual({ mode: 'include', items: ['LIDER A', 'LIDER B'] });

    f = toggleMultiFilterItem(f, 'LIDER A', 'include');
    expect(f).toEqual({ mode: 'include', items: ['LIDER B'] });

    f = toggleMultiFilterItem(f, 'LIDER B', 'include');
    expect(f).toEqual(ALL_FILTER);
  });

  it('formatea etiquetas legibles y limpia elementos fuera de alcance', () => {
    expect(
      formatMultiFilterSummary({
        filter: { mode: 'exclude', items: ['SUCURSAL PRINCIPAL'] },
        allLabel: 'Todos',
        singularNoun: 'líder',
        pluralNoun: 'líderes',
        genderAllWord: 'Todos',
      })
    ).toBe('Todos menos SUCURSAL PRINCIPAL');

    expect(
      formatMultiFilterSummary({
        filter: { mode: 'include', items: ['Q001', 'Q002', 'Q003'] },
        allLabel: 'Todas',
        singularNoun: 'tienda',
        pluralNoun: 'tiendas',
        genderAllWord: 'Todas',
      })
    ).toBe('3 tiendas');

    expect(
      pruneMultiFilter({ mode: 'include', items: ['Q001', 'Q999'] }, new Set(['Q001', 'Q002']))
    ).toEqual({ mode: 'include', items: ['Q001'] });
  });
});
