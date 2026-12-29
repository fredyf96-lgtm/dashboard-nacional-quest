import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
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
 * Selector desplegable moderno renderizado vía Portal (nunca se recorta por overflow-hidden ni mapas):
 *  - Selección múltiple ("Elegir / Incluir")
 *  - Modo exclusión ("Todos menos...": todo incluido excepto los marcados)
 *  - Buscador instantáneo y accesos rápidos "Solo" / "Quitar"
 *  - Posicionamiento inteligente en PC y hoja cómoda en celular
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
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState(null);

  const norm = useMemo(() => normalizeMultiFilter(value), [value]);
  const [panelMode, setPanelMode] = useState(() =>
    norm.mode === 'exclude' ? 'exclude' : 'include'
  );

  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (norm.mode === 'exclude') setPanelMode('exclude');
    else if (norm.mode === 'include') setPanelMode('include');
  }, [norm.mode]);

  const computePosition = useCallback(() => {
    if (typeof window === 'undefined' || !triggerRef.current) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 640;
    setIsMobileViewport(mobile);

    if (mobile) {
      setPopoverStyle(null);
      return;
    }

    const rect = triggerRef.current.getBoundingClientRect();
    const desiredWidth = Math.min(Math.max(rect.width, 360), Math.min(440, vw - 24));
    const left = Math.max(12, Math.min(rect.left, vw - desiredWidth - 12));

    const spaceBelow = vh - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    const openUpward = spaceBelow < 320 && spaceAbove > spaceBelow;

    if (openUpward) {
      const maxH = Math.max(240, Math.min(480, spaceAbove - 6));
      setPopoverStyle({
        position: 'fixed',
        left: `${Math.round(left)}px`,
        bottom: `${Math.round(vh - rect.top + 6)}px`,
        width: `${Math.round(desiredWidth)}px`,
        maxHeight: `${Math.round(maxH)}px`,
        zIndex: 9999,
      });
    } else {
      const maxH = Math.max(240, Math.min(480, spaceBelow - 6));
      setPopoverStyle({
        position: 'fixed',
        left: `${Math.round(left)}px`,
        top: `${Math.round(rect.bottom + 6)}px`,
        width: `${Math.round(desiredWidth)}px`,
        maxHeight: `${Math.round(maxH)}px`,
        zIndex: 9999,
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    computePosition();

    const handleOutside = (e) => {
      const target = e.target;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handleReposition = (e) => {
      if (e?.type === 'scroll' && panelRef.current?.contains(e.target)) {
        return;
      }
      computePosition();
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, computePosition]);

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

  const handleResetAll = (e) => {
    if (e) e.stopPropagation();
    onChange({ mode: 'all', items: [] });
    setSearch('');
  };

  const isExcludeActive = norm.mode === 'exclude' && norm.items.length > 0;
  const isIncludeActive = norm.mode === 'include' && norm.items.length > 0;
  const hasActiveFilter = isExcludeActive || isIncludeActive;

  const triggerTone = open
    ? 'border-[#0D9488] ring-2 ring-teal-500/20 bg-white'
    : isExcludeActive
    ? 'border-rose-300 bg-rose-50/60 hover:border-rose-400'
    : isIncludeActive
    ? 'border-teal-400 bg-teal-50/50 hover:border-teal-500'
    : 'border-slate-300 bg-white hover:border-slate-400';

  const dropdownContent = open ? (
    <>
      {isMobileViewport && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px] z-[9998]"
        />
      )}

      <div
        ref={panelRef}
        style={isMobileViewport ? undefined : popoverStyle || undefined}
        className={`${
          isMobileViewport
            ? 'fixed inset-x-3 top-14 max-h-[82vh] z-[9999]'
            : ''
        } bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden`}
      >
        {/* CABECERA */}
        <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-extrabold uppercase tracking-wider truncate">
              {title}
            </div>
            <div className="text-[11px] text-teal-300 font-semibold mt-0.5">
              Mostrando {matchedCount} de {options.length} {pluralNoun}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Cerrar selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* SELECTOR DE MODO: INCLUIR VS TODOS MENOS */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2.5 shrink-0">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleSwitchMode('include')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer ${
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
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer ${
                panelMode === 'exclude'
                  ? 'bg-[#E11D48] text-white border-[#E11D48] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Ban className="w-3.5 h-3.5 shrink-0" />
              <span>{allWord} menos...</span>
            </button>
          </div>

          <div className="text-[11px] font-semibold text-slate-600 px-0.5 leading-snug">
            {panelMode === 'exclude'
              ? 'Marca lo que quieras QUITAR; todo lo demás quedará incluido.'
              : 'Marca una o varias opciones para analizarlas juntas.'}
          </div>

          {/* BUSCADOR + BOTÓN VER TODOS */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488]"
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
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-900 text-[11px] font-extrabold shrink-0 cursor-pointer"
                title={`Volver a ver ${allWord.toLowerCase()}`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{allWord}</span>
              </button>
            )}
          </div>
        </div>

        {/* LISTA DE OPCIONES */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
          {filteredOptions.length === 0 ? (
            <div className="p-6 text-center text-xs font-semibold text-slate-500">
              No se encontraron resultados para &ldquo;{search}&rdquo;.
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isMarked =
                norm.mode === panelMode && selectedSet.has(opt.value);
              return (
                <div
                  key={opt.value}
                  onClick={() => handleToggle(opt.value)}
                  className={`px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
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
                        className={`text-xs font-bold leading-tight break-words ${
                          isMarked && panelMode === 'exclude'
                            ? 'line-through text-rose-800'
                            : 'text-slate-950'
                        }`}
                      >
                        {opt.label}
                      </div>
                      {opt.sublabel && (
                        <div className="text-[10.5px] font-semibold text-slate-500 truncate mt-0.5">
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
                        className="px-2 py-1 rounded-lg text-[10.5px] font-extrabold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 cursor-pointer"
                        title="Ver únicamente esta opción"
                      >
                        Solo
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleAllExceptThis(e, opt.value)}
                        className="px-2 py-1 rounded-lg text-[10.5px] font-extrabold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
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
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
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
            className="px-4 py-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </>
  ) : null;

  return (
    <div ref={triggerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={summaryText}
        className={`w-full h-9 sm:h-10 px-3 rounded-xl border transition-all flex items-center justify-between gap-2 text-left focus:outline-none cursor-pointer ${triggerTone} ${buttonClassName}`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {isExcludeActive && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#E11D48] text-white text-[10px] font-black uppercase shrink-0">
              −{norm.items.length}
            </span>
          )}
          {isIncludeActive && norm.items.length > 1 && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#0D9488] text-white text-[10px] font-black uppercase shrink-0">
              {norm.items.length}
            </span>
          )}
          <span className="truncate text-slate-950 font-bold text-xs sm:text-[13px]">
            {summaryText}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasActiveFilter && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleResetAll}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleResetAll(e);
              }}
              title={`Limpiar filtro (${allWord})`}
              aria-label={`Limpiar filtro ${title}`}
              className="p-0.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-200/80 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform ${
              open ? 'rotate-180 text-[#0D9488]' : ''
            }`}
          />
        </div>
      </button>

      {dropdownContent &&
        typeof document !== 'undefined' &&
        createPortal(dropdownContent, document.body)}
    </div>
  );
}
