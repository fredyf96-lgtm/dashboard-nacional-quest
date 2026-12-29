import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  Search,
  Check,
  X,
  Ban,
  CheckSquare,
  RotateCcw,
} from 'lucide-react';
import {
  normalizeMultiFilter,
  toggleMultiFilterItem,
  countMatchingItems,
} from '../../utils/multiFilter';

/**
 * Selector desplegable moderno con:
 *  - Selección múltiple ("Incluir: solo elegidos")
 *  - Modo exclusión ("Todos menos...": todo incluido excepto los marcados)
 *  - Buscador instantáneo y acceso rápido "Solo esta"
 *  - Adaptado a celular (modal cómodo) y PC (popover anclado)
 */
export default function MultiSelectFilter({
  value,
  onChange,
  options = [], // [{ value, label, shortLabel?, sublabel?, badge? }]
  summaryText = 'Todos',
  title = 'Seleccionar',
  searchPlaceholder = 'Buscar...',
  allWord = 'Todos',
  pluralNoun = 'elementos',
  buttonClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const norm = useMemo(() => normalizeMultiFilter(value), [value]);
  const [panelMode, setPanelMode] = useState(() =>
    norm.mode === 'exclude' ? 'exclude' : 'include'
  );
  const containerRef = useRef(null);

  // Sincronizar modo del panel cuando el filtro externo cambia a exclude/include
  useEffect(() => {
    if (norm.mode === 'exclude') setPanelMode('exclude');
    else if (norm.mode === 'include') setPanelMode('include');
  }, [norm.mode]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = search
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label || ''} ${opt.sublabel || ''} ${opt.value || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [options, search]);

  const allValues = useMemo(() => options.map((o) => o.value), [options]);
  const selectedSet = useMemo(() => new Set(norm.items), [norm.items]);
  const matchedCount = useMemo(
    () => countMatchingItems(allValues, norm),
    [allValues, norm]
  );

  const handleSwitchMode = (nextMode) => {
    setPanelMode(nextMode);
    if (norm.items.length > 0) {
      onChange({ mode: nextMode, items: norm.items });
    }
  };

  const handleToggle = (optValue) => {
    const next = toggleMultiFilterItem(norm, optValue, panelMode);
    onChange(next);
  };

  const handleOnlyThis = (e, optValue) => {
    e.stopPropagation();
    setPanelMode('include');
    onChange({ mode: 'include', items: [optValue] });
    setOpen(false);
  };

  const handleAllExceptThis = (e, optValue) => {
    e.stopPropagation();
    setPanelMode('exclude');
    onChange({ mode: 'exclude', items: [optValue] });
    setOpen(false);
  };

  const handleResetAll = () => {
    onChange({ mode: 'all', items: [] });
    setSearch('');
  };

  const isExcludeActive = norm.mode === 'exclude' && norm.items.length > 0;
  const isIncludeActive = norm.mode === 'include' && norm.items.length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 text-left focus:outline-none cursor-pointer ${buttonClassName}`}
      >
        <div className="flex items-center justify-center sm:justify-center gap-1.5 min-w-0 flex-1">
          {isExcludeActive && (
            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-[#E11D48] border border-rose-200 text-[10px] font-black uppercase shrink-0">
              Menos {norm.items.length}
            </span>
          )}
          {isIncludeActive && norm.items.length > 1 && (
            <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300 text-[10px] font-black uppercase shrink-0">
              {norm.items.length} sel.
            </span>
          )}
          <span className="truncate text-slate-950 font-extrabold text-xs sm:text-sm">
            {summaryText}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#0D9488]' : ''
          }`}
        />
      </button>

      {open && (
        <>
          {/* Fondo oscuro en móvil para interacción cómoda */}
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] z-40 sm:hidden"
          />

          <div className="fixed inset-x-3 top-14 max-h-[82vh] sm:absolute sm:inset-auto sm:left-0 sm:top-full sm:mt-1.5 sm:w-[400px] sm:max-w-[92vw] sm:max-h-[480px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 flex flex-col overflow-hidden">
            {/* CABECERA */}
            <div className="bg-[#0F172A] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-extrabold uppercase tracking-wider truncate">
                  {title}
                </div>
                <div className="text-[10.5px] text-teal-300 font-semibold">
                  Mostrando {matchedCount} de {options.length} {pluralNoun}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Cerrar selector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* SELECTOR DE MODO: INCLUIR VS TODOS MENOS */}
            <div className="p-2.5 bg-slate-50 border-b border-slate-200 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('include')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                    panelMode === 'include'
                      ? 'bg-[#0D9488] text-white border-[#0D9488] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Elegir (Incluir)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('exclude')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                    panelMode === 'exclude'
                      ? 'bg-[#E11D48] text-white border-[#E11D48] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5 shrink-0" />
                  <span>{allWord} menos...</span>
                </button>
              </div>

              <div className="text-[10.5px] font-semibold text-slate-600 px-0.5">
                {panelMode === 'exclude'
                  ? `Marca lo que quieras QUITAR; todo lo demás quedará incluido.`
                  : `Marca uno o varios elementos para verlos juntos.`}
              </div>

              {/* BUSCADOR + BOTÓN VER TODOS */}
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {norm.mode !== 'all' && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 text-[11px] font-extrabold shrink-0 cursor-pointer"
                    title={`Volver a ver ${allWord.toLowerCase()}`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{allWord}</span>
                  </button>
                )}
              </div>
            </div>

            {/* LISTA DE OPCIONES */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredOptions.length === 0 ? (
                <div className="p-6 text-center text-xs font-semibold text-slate-500">
                  No se encontraron resultados para "{search}".
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isMarked =
                    norm.mode === panelMode && selectedSet.has(opt.value);
                  return (
                    <div
                      key={opt.value}
                      onClick={() => handleToggle(opt.value)}
                      className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isMarked
                          ? panelMode === 'exclude'
                            ? 'bg-rose-50/80'
                            : 'bg-teal-50/80'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                            isMarked
                              ? panelMode === 'exclude'
                                ? 'bg-[#E11D48] border-[#E11D48] text-white'
                                : 'bg-[#0D9488] border-[#0D9488] text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isMarked &&
                            (panelMode === 'exclude' ? (
                              <X className="w-3 h-3 stroke-[3]" />
                            ) : (
                              <Check className="w-3 h-3 stroke-[3]" />
                            ))}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-bold truncate ${
                              isMarked && panelMode === 'exclude'
                                ? 'line-through text-rose-800'
                                : 'text-slate-950'
                            }`}
                          >
                            {opt.label}
                          </div>
                          {opt.sublabel && (
                            <div className="text-[10px] font-semibold text-slate-500 truncate">
                              {opt.sublabel}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {panelMode === 'include' ? (
                          <button
                            type="button"
                            onClick={(e) => handleOnlyThis(e, opt.value)}
                            className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 cursor-pointer"
                            title="Ver únicamente esta opción"
                          >
                            Solo
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleAllExceptThis(e, opt.value)}
                            className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                            title="Ver todos excepto únicamente esta opción"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* PIE CON BOTÓN LISTO */}
            <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="text-[11px] font-extrabold text-slate-600 hover:text-slate-950 cursor-pointer"
              >
                Ver {allWord.toLowerCase()} ({options.length})
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
