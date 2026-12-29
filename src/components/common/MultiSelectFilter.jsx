import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Search,
  Check,
  Minus,
  X,
} from 'lucide-react';
import {
  normalizeMultiFilter,
  getCheckedSetFromFilter,
  buildFilterFromCheckedSet,
} from '../../utils/multiFilter';

/**
 * Selector estilo filtro de Excel / Tabla Dinámica (lista única sin pestañas):
 *  - Al abrir, muestra todas las opciones con casilla de verificación.
 *  - Casilla superior "(Seleccionar todo)" para marcar o desmarcar todo de un toque.
 *  - Desmarcar 1 o varias opciones las excluye automáticamente ("Todos menos...").
 *  - Desmarcar todo y marcar 1 o varias opciones incluye solo las elegidas.
 *  - Acceso rápido "Solo" en cada fila y búsqueda inteligente con "Solo estos N".
 *  - Renderizado mediante Portal para que nunca se recorte por contenedores o mapas.
 */
export default function MultiSelectFilter({
  value,
  onChange,
  options = [], // [{ value, label, sublabel? }]
  summaryText = 'Todos',
  title = 'Seleccionar',
  searchPlaceholder = 'Buscar...',
  allWord = 'Todos',
  pluralNoun = 'elementos',
  buttonClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [draftEmpty, setDraftEmpty] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState(null);

  const norm = useMemo(() => normalizeMultiFilter(value), [value]);
  const allValues = useMemo(() => options.map((o) => o.value), [options]);

  const appliedCheckedSet = useMemo(
    () => getCheckedSetFromFilter(allValues, norm),
    [allValues, norm]
  );

  // Si el usuario desmarcó "(Seleccionar todo)" para elegir pocas opciones, mostramos todo vacío sin dañar el dashboard hasta que marque al menos 1
  const displayedCheckedSet = useMemo(
    () => (draftEmpty ? new Set() : appliedCheckedSet),
    [draftEmpty, appliedCheckedSet]
  );

  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const closeDropdown = useCallback(() => {
    setOpen(false);
    setDraftEmpty(false);
    setSearch('');
  }, []);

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
    const desiredWidth = Math.min(Math.max(rect.width, 340), Math.min(430, vw - 24));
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
      closeDropdown();
    };

    const handleEsc = (e) => {
      if (e.key === 'Escape') closeDropdown();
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
  }, [open, computePosition, closeDropdown]);

  const trimmedSearch = search.trim();

  const filteredOptions = useMemo(() => {
    const q = trimmedSearch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label || ''} ${opt.sublabel || ''} ${opt.value || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [options, trimmedSearch]);

  const visibleValues = useMemo(
    () => filteredOptions.map((o) => o.value),
    [filteredOptions]
  );

  const visibleCheckedCount = useMemo(
    () => visibleValues.filter((v) => displayedCheckedSet.has(v)).length,
    [visibleValues, displayedCheckedSet]
  );

  const allVisibleChecked =
    visibleValues.length > 0 && visibleCheckedCount === visibleValues.length;
  const someVisibleChecked =
    visibleCheckedCount > 0 && visibleCheckedCount < visibleValues.length;

  const commitCheckedSet = useCallback(
    (nextSet) => {
      const built = buildFilterFromCheckedSet(nextSet, allValues);
      if (built === null) {
        setDraftEmpty(true);
      } else {
        setDraftEmpty(false);
        onChange(built);
      }
    },
    [allValues, onChange]
  );

  const handleToggleItem = (optValue) => {
    const next = new Set(displayedCheckedSet);
    if (next.has(optValue)) {
      next.delete(optValue);
    } else {
      next.add(optValue);
    }
    commitCheckedSet(next);
  };

  const handleToggleSelectAllVisible = () => {
    if (visibleValues.length === 0) return;

    if (!trimmedSearch) {
      // Sin búsqueda: alterna entre todos marcados y ninguno marcado (igual que Excel)
      if (allVisibleChecked) {
        setDraftEmpty(true);
      } else {
        setDraftEmpty(false);
        onChange({ mode: 'all', items: [] });
      }
      return;
    }

    // Con búsqueda activa: marca o desmarca solo los resultados encontrados
    const next = new Set(displayedCheckedSet);
    if (allVisibleChecked) {
      visibleValues.forEach((v) => next.delete(v));
    } else {
      visibleValues.forEach((v) => next.add(v));
    }
    commitCheckedSet(next);
  };

  const handleOnlySearchResults = (e) => {
    e.stopPropagation();
    if (visibleValues.length === 0) return;
    commitCheckedSet(new Set(visibleValues));
  };

  const handleOnlyThis = (e, optValue) => {
    e.stopPropagation();
    setDraftEmpty(false);
    onChange({ mode: 'include', items: [optValue] });
    closeDropdown();
  };

  const handleResetAll = (e) => {
    if (e) e.stopPropagation();
    setDraftEmpty(false);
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
          onClick={closeDropdown}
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
        <div className="bg-[#0F172A] text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-extrabold uppercase tracking-wider truncate">
              {title}
            </div>
            <div className="text-[11px] text-teal-300 font-semibold">
              {draftEmpty
                ? `0 de ${options.length} seleccionados · Marca las opciones a ver`
                : `${appliedCheckedSet.size} de ${options.length} ${pluralNoun} activos`}
            </div>
          </div>
          <button
            type="button"
            onClick={closeDropdown}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Cerrar selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BUSCADOR ÚNICO */}
        <div className="p-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="relative">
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
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* FILA FIJA ESTILO EXCEL: (SELECCIONAR TODO) */}
        {filteredOptions.length > 0 && (
          <div
            onClick={handleToggleSelectAllVisible}
            className="px-3.5 py-2.5 bg-slate-100/90 hover:bg-slate-200/70 border-b border-slate-200 flex items-center justify-between gap-2 cursor-pointer select-none shrink-0 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                  allVisibleChecked || someVisibleChecked
                    ? 'bg-[#0D9488] border-[#0D9488] text-white'
                    : 'bg-white border-slate-400'
                }`}
              >
                {allVisibleChecked ? (
                  <Check className="w-3 h-3 stroke-[3]" />
                ) : someVisibleChecked ? (
                  <Minus className="w-3 h-3 stroke-[3]" />
                ) : null}
              </span>
              <span className="text-xs font-extrabold text-slate-950 truncate">
                {trimmedSearch
                  ? `(Seleccionar resultados · ${filteredOptions.length})`
                  : `(Seleccionar todo · ${options.length})`}
              </span>
            </div>

            {trimmedSearch && (
              <button
                type="button"
                onClick={handleOnlySearchResults}
                className="px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold text-teal-900 bg-teal-100 hover:bg-teal-200 border border-teal-300 shrink-0 cursor-pointer"
              >
                Solo estos {filteredOptions.length}
              </button>
            )}
          </div>
        )}

        {/* AVISO AMABLE SI DESMARCÓ TODO */}
        {draftEmpty && (
          <div className="px-3.5 py-1.5 bg-amber-50 border-b border-amber-200 text-[11px] font-bold text-amber-900 shrink-0">
            Todo desmarcado: selecciona una o varias opciones de la lista para verlas.
          </div>
        )}

        {/* LISTA ÚNICA DE CHECKBOXES (ESTILO EXCEL / TABLA DINÁMICA) */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
          {filteredOptions.length === 0 ? (
            <div className="p-6 text-center text-xs font-semibold text-slate-500">
              No se encontraron resultados para &ldquo;{search}&rdquo;.
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isChecked = displayedCheckedSet.has(opt.value);
              return (
                <div
                  key={opt.value}
                  onClick={() => handleToggleItem(opt.value)}
                  className={`px-3.5 py-2 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                    isChecked
                      ? 'bg-white hover:bg-teal-50/50'
                      : 'bg-slate-50/60 hover:bg-slate-100/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#0D9488] border-[#0D9488] text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold leading-tight break-words ${
                          isChecked ? 'text-slate-950' : 'text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </div>
                      {opt.sublabel && (
                        <div
                          className={`text-[10.5px] font-semibold truncate mt-0.5 ${
                            isChecked ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleOnlyThis(e, opt.value)}
                    className="px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 shrink-0 cursor-pointer"
                    title="Ver únicamente esta opción"
                  >
                    Solo
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* PIE CON BOTÓN SELECCIONAR TODO + LISTO */}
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
            onClick={closeDropdown}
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
        onClick={() => {
          if (open) closeDropdown();
          else setOpen(true);
        }}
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
