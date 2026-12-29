import React, { useMemo } from 'react';
import {
  Calendar,
  Zap,
  Users,
  Store,
  Layers,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import {
  CLOSED_STORES_LEADER,
  getDayMetadata,
  getShortLeaderName,
} from '../../data';
import { formatMultiFilterSummary } from '../../utils/multiFilter';
import MultiSelectFilter from '../common/MultiSelectFilter';
import { useDashboard } from '../../context/DashboardContext';

export default function ScopeFilterBar({ standalone = false }) {
  const {
    activeCatalogStores,
    daysCount,
    allLeadersList,
    effectiveCutoffDay,
    effectiveStartDay,
    handleStartDayChange,
    handleCutoffDayChange,
    visibleStores,
    monthUniqueEvents,
    analytics,
    hasAnyScopeFilter,
    config,
    eventsMap,
    setStartDay,
    leaderFilter,
    setLeaderFilter,
    canalFilter,
    setCanalFilter,
    storeFilter,
    setStoreFilter,
    activationFilter,
    setActivationFilter,
  } = useDashboard();

  const leaderOptions = useMemo(() => {
    const countsByLeader = {};
    activeCatalogStores.forEach((s) => {
      countsByLeader[s.leader] = (countsByLeader[s.leader] || 0) + 1;
    });
    return allLeadersList.map((ld) => {
      const cnt = countsByLeader[ld] || 0;
      return {
        value: ld,
        label: ld === CLOSED_STORES_LEADER ? `🔒 ${ld}` : ld,
        sublabel: `${cnt} ${cnt === 1 ? 'tienda' : 'tiendas'}`,
      };
    });
  }, [allLeadersList, activeCatalogStores]);

  const leaderSummary = useMemo(
    () =>
      formatMultiFilterSummary({
        filter: leaderFilter,
        allLabel: `Todas las zonas (${allLeadersList.length})`,
        singularNoun: 'zona',
        pluralNoun: 'zonas',
        genderAllWord: 'Todos',
        getItemLabel: (ld) => getShortLeaderName(ld),
      }),
    [leaderFilter, allLeadersList.length]
  );

  const storeOptions = useMemo(() => {
    return visibleStores.map((st) => ({
      value: st.id,
      label: `[${st.canal}] ${config.storeNames[st.id] || st.name}`,
      sublabel: getShortLeaderName(st.leader),
    }));
  }, [visibleStores, config.storeNames]);

  const storeSummary = useMemo(
    () =>
      formatMultiFilterSummary({
        filter: storeFilter,
        allLabel: `Todas las tiendas (${visibleStores.length})`,
        singularNoun: 'tienda',
        pluralNoun: 'tiendas',
        genderAllWord: 'Todas',
        getItemLabel: (id) => config.storeNames[id] || id,
      }),
    [storeFilter, visibleStores.length, config.storeNames]
  );

  const dayOptions = useMemo(() => {
    return Array.from({ length: daysCount }, (_, i) => {
      const d = i + 1;
      const m = getDayMetadata(
        d,
        config.year,
        config.monthNum,
        config.holidays,
        eventsMap
      );
      return {
        day: d,
        label: `${m.dateStr} (${m.dayType})`,
      };
    });
  }, [daysCount, config.year, config.monthNum, config.holidays, eventsMap]);

  const isCanalFiltered = canalFilter !== 'ALL';
  const isActivationFiltered = activationFilter !== 'ALL';

  return (
    <div
      className={`${
        standalone ? '' : 'border-t border-slate-200'
      } bg-slate-50/90 px-3 sm:px-4 py-3 space-y-2.5`}
    >
      {/* FILA 1: LÍDER / ZONA · TIENDA · CIA / CANAL */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <div className="md:col-span-6 lg:col-span-5 min-w-0">
          <label className="flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1 px-0.5">
            <Users className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
            <span>Líder / Zona</span>
          </label>
          <MultiSelectFilter
            value={leaderFilter}
            onChange={setLeaderFilter}
            options={leaderOptions}
            summaryText={leaderSummary}
            title="Filtrar Líder / Zona"
            searchPlaceholder="Buscar líder o zona..."
            allWord="Todos"
            pluralNoun="zonas"
          />
        </div>

        <div className="md:col-span-6 lg:col-span-4 min-w-0">
          <label className="flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1 px-0.5">
            <Store className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>Filtrar Tienda</span>
          </label>
          <MultiSelectFilter
            value={storeFilter}
            onChange={setStoreFilter}
            options={storeOptions}
            summaryText={storeSummary}
            title="Filtrar Tiendas"
            searchPlaceholder="Buscar código, ciudad o tienda..."
            allWord="Todas"
            pluralNoun="tiendas"
          />
        </div>

        <div className="md:col-span-12 lg:col-span-3 min-w-0">
          <label className="flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1 px-0.5">
            <Layers className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>Cia / Canal</span>
          </label>
          <div className="relative">
            <select
              value={canalFilter}
              onChange={(e) => setCanalFilter(e.target.value)}
              className={`w-full h-9 sm:h-10 appearance-none pl-3 pr-8 rounded-xl border font-bold text-xs sm:text-[13px] text-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0D9488] transition-all cursor-pointer ${
                isCanalFiltered
                  ? 'border-teal-400 bg-teal-50/50 hover:border-teal-500'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              <option value="ALL">Todas (Cia 1 + Cia 2)</option>
              <option value="CIA1">Cia 1 · Propias (Q + QST)</option>
              <option value="CIA2">Cia 2 · Franquicias (FQ + FT)</option>
              <option value="Q">Solo Q · Quest</option>
              <option value="QST">Solo QST</option>
              <option value="FQ">Solo FQ · Franquicia Quest</option>
              <option value="FT">Solo FT · Franquicia QST</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* FILA 2: ACTIVACIONES · FECHAS DESDE / HASTA · RESUMEN Y LIMPIAR */}
      <div className="grid grid-cols-12 gap-2.5 items-end">
        <div className="col-span-12 md:col-span-6 lg:col-span-4 min-w-0">
          <label className="flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-teal-800 mb-1 px-0.5">
            <Zap className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
            <span>Activaciones</span>
          </label>
          <div className="relative">
            <select
              value={activationFilter}
              onChange={(e) => setActivationFilter(e.target.value)}
              className={`w-full h-9 sm:h-10 appearance-none pl-3 pr-8 rounded-xl border font-bold text-xs sm:text-[13px] text-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0D9488] transition-all cursor-pointer ${
                isActivationFiltered
                  ? 'border-[#0D9488] bg-teal-50/70'
                  : 'border-teal-200 bg-teal-50/35 hover:border-teal-400'
              }`}
            >
              <option value="ALL">
                Todos los días ({analytics.daily.length} días)
              </option>
              <option value="WITH_ACT">
                ⚡ Solo CON Activación ({analytics.activationComparison.con.dias} días)
              </option>
              <option value="WITHOUT_ACT">
                📅 Solo SIN Activación / Base ({analytics.activationComparison.sin.dias} días)
              </option>

              {monthUniqueEvents.activations.length > 0 && (
                <optgroup label="Activaciones Manuales del Mes">
                  {monthUniqueEvents.activations.map((ev) => (
                    <option key={ev} value={`EVENT:${ev}`}>
                      🏷️ {ev}
                    </option>
                  ))}
                </optgroup>
              )}

              {monthUniqueEvents.baseEvents.length > 0 && (
                <optgroup label="Días Base (Sin Activación)">
                  {monthUniqueEvents.baseEvents.map((ev) => (
                    <option key={ev} value={`EVENT:${ev}`}>
                      • {ev}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-teal-700 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="col-span-6 md:col-span-3 lg:col-span-3 min-w-0">
          <label className="flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1 px-0.5">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Desde</span>
          </label>
          <div className="relative">
            <select
              value={effectiveStartDay}
              onChange={(e) => handleStartDayChange(e.target.value)}
              className="w-full h-9 sm:h-10 appearance-none pl-2.5 pr-7 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-slate-950 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0D9488] cursor-pointer"
            >
              {dayOptions.map((opt) => (
                <option key={opt.day} value={opt.day}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="col-span-6 md:col-span-3 lg:col-span-3 min-w-0">
          <label className="flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1 px-0.5">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Hasta</span>
          </label>
          <div className="relative">
            <select
              value={effectiveCutoffDay}
              onChange={(e) => handleCutoffDayChange(e.target.value)}
              className="w-full h-9 sm:h-10 appearance-none pl-2.5 pr-7 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-slate-950 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#0D9488] cursor-pointer"
            >
              {dayOptions.map((opt) => (
                <option key={opt.day} value={opt.day}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="col-span-12 lg:col-span-2 flex flex-wrap items-center justify-between lg:justify-end gap-1.5 min-h-[36px] sm:min-h-[40px]">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-200/75 text-slate-800 text-[11px] font-extrabold whitespace-nowrap">
            {effectiveCutoffDay - effectiveStartDay + 1}d · {analytics.activeStores.length} PDV
          </span>

          <div className="flex items-center gap-1.5">
            {effectiveStartDay > 1 && (
              <button
                type="button"
                onClick={() => setStartDay(1)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 font-extrabold text-[11px] cursor-pointer whitespace-nowrap"
              >
                Día 1
              </button>
            )}
            {hasAnyScopeFilter && (
              <button
                type="button"
                onClick={() => {
                  setLeaderFilter('ALL');
                  setCanalFilter('ALL');
                  setStoreFilter('ALL');
                  setActivationFilter('ALL');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white font-extrabold text-[11px] cursor-pointer whitespace-nowrap"
                title="Quitar todos los filtros y volver a Nacional"
              >
                <RotateCcw className="w-3 h-3 text-teal-300" />
                <span>Nacional</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
