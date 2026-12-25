import { useState, useMemo } from 'react';

export function useSortableRows(rows, defaultKey = null, defaultDir = 'asc') {
  const [sortCfg, setSortCfg] = useState({ key: defaultKey, dir: defaultDir });

  const toggleSort = (key) => {
    setSortCfg((prev) => {
      if (prev.key === key) {
        return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
      }
      return { key, dir: 'desc' };
    });
  };

  const sortedRows = useMemo(() => {
    if (!sortCfg.key) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      const va = a[sortCfg.key];
      const vb = b[sortCfg.key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;

      if (typeof va === 'number' && typeof vb === 'number') {
        return sortCfg.dir === 'asc' ? va - vb : vb - va;
      }
      if (typeof va === 'boolean' && typeof vb === 'boolean') {
        return sortCfg.dir === 'asc'
          ? Number(va) - Number(vb)
          : Number(vb) - Number(va);
      }
      const sa = String(va).toLowerCase();
      const sb = String(vb).toLowerCase();
      return sortCfg.dir === 'asc'
        ? sa.localeCompare(sb, 'es')
        : sb.localeCompare(sa, 'es');
    });
    return copy;
  }, [rows, sortCfg]);

  return { sortedRows, sortCfg, toggleSort };
}
