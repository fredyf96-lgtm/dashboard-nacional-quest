import React from 'react';
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';

export default function SortTh({
  label,
  sortKey,
  sortCfg,
  onSort,
  align = 'right',
  className = '',
}) {
  const isActive = sortCfg.key === sortKey;
  const alignCls =
    align === 'left'
      ? 'justify-start text-left'
      : align === 'center'
      ? 'justify-center text-center'
      : 'justify-end text-right';

  return (
    <th
      onClick={() => onSort(sortKey)}
      title="Clic para ordenar por esta columna"
      className={`py-2.5 px-2.5 cursor-pointer select-none hover:bg-slate-200/80 transition-colors ${className}`}
    >
      <div className={`inline-flex items-center gap-1 w-full ${alignCls}`}>
        <span>{label}</span>
        {isActive ? (
          sortCfg.dir === 'asc' ? (
            <ArrowUp className="w-3 h-3 text-[#0284C7] shrink-0" />
          ) : (
            <ArrowDown className="w-3 h-3 text-[#0284C7] shrink-0" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-70 shrink-0" />
        )}
      </div>
    </th>
  );
}
