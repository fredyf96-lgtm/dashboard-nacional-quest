import React, { useMemo } from 'react';
import {
  Calendar,
  Zap,
  Users,
} from 'lucide-react';
import {
  CLOSED_STORES_LEADER,
  getDayMetadata,
  getShortLeaderName,
} from '../../data';
import { formatMultiFilterSummary } from '../../utils/multiFilter';
import MultiSelectFilter from '../common/MultiSelectFilter';
import { useDashboard } from '../../context/DashboardContext';

export default function ScopeFilterBar() {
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
        label:
          ld === CLOSED_STORES_LEADER
            ? `🔒 ${ld}`
            : ld,
        sublabel: `${cnt} ${cnt === 1 ? 'tienda' : 'tiendas'}`,
      };
    });
  }, [allLeadersList, activeCatalogStores]);

  const leaderSummary = useMemo(
    () =>
      formatMultiFilterSummary({
        filter: leaderFilter,
        allLabel: `Nacional · Todos (${allLeadersList.length} zonas · ${activeCatalogStores.length} tiendas)`,
        singularNoun: 'zona',
        pluralNoun: 'zonas',
        genderAllWord: 'Todos',
        getItemLabel: (ld) => getShortLeaderName(ld),
      }),
    [leaderFilter, allLeadersList.length, activeCatalogStores.length]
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
        allLabel: `Todas (${visibleStores.length} tiendas en vista)`,
        singularNoun: 'tienda',
        pluralNoun: 'tiendas',
        genderAllWord: 'Todas',
        getItemLabel: (id) => config.storeNames[id] || id,
      }),
    [storeFilter, visibleStores.length, config.storeNames]
  );

  return (
    <>
    <div className="border-t border-slate-200 bg-slate-50">
      {/* FILA 1: LÍDER / ZONA + CIA / CANAL */}
      <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-2 bg-[#0F172A] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center gap-1.5 font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
          <Users className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span>LÍDER / ZONA:</span>
        </div>
        <div className="md:col-span-5 bg-sky-50 px-3 py-1.5 flex items-center border-y md:border-y-0 md:border-x border-slate-200">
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

        <div className="md:col-span-2 bg-[#1E293B] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
          CIA / CANAL:
        </div>
        <div className="md:col-span-3 bg-sky-50 px-3 py-1.5 flex items-center border-t md:border-t-0 md:border-l border-slate-200">
          <select
            value={canalFilter}
            onChange={(e) => setCanalFilter(e.target.value)}
            className="w-full bg-transparent text-slate-950 font-extrabold text-xs sm:text-sm text-center focus:outline-none cursor-pointer"
          >
            <option value="ALL">Todas (Cia 1 + Cia 2)</option>
            <option value="CIA1">Cia 1 · Propias (Q + QST)</option>
            <option value="CIA2">Cia 2 · Franquicias (FQ + FT)</option>
            <option value="Q">Solo Q · Quest</option>
            <option value="QST">Solo QST</option>
            <option value="FQ">Solo FQ · Franquicia Quest</option>
            <option value="FT">Solo FT · Franquicia QST</option>
          </select>
        </div>
      </div>

      {/* FILA 2: TIENDA + ACTIVACIONES */}
      <div className="grid grid-cols-1 md:grid-cols-12 items-stretch border-t border-slate-200">
        <div className="md:col-span-2 bg-[#1E293B] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
          FILTRAR TIENDA:
        </div>
        <div className="md:col-span-4 bg-white px-3 py-1.5 flex items-center border-y md:border-y-0 md:border-x border-slate-200">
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

        <div className="md:col-span-2 bg-[#0D9488] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center gap-1.5 font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>ACTIVACIONES:</span>
        </div>
        <div className="md:col-span-4 bg-teal-50/70 px-3 py-1.5 flex items-center border-t md:border-t-0 md:border-l border-slate-200">
          <select
            value={activationFilter}
            onChange={(e) => setActivationFilter(e.target.value)}
            className="w-full bg-transparent text-slate-950 font-extrabold text-xs sm:text-sm text-center focus:outline-none cursor-pointer"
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
        </div>
      </div>

      {/* FILA 3: RANGO DE FECHAS DESDE — HASTA + BOTÓN LIMPIAR FILTROS */}
      <div className="grid grid-cols-1 md:grid-cols-12 items-stretch border-t border-slate-200">
        <div className="md:col-span-2 bg-[#334155] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center gap-1.5 font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span>FECHAS:</span>
        </div>

        <div className="md:col-span-3 bg-white px-3 py-1.5 flex items-center gap-2 border-y md:border-y-0 md:border-x border-slate-200">
          <span className="text-[11px] font-extrabold text-slate-600 uppercase shrink-0">
            Desde:
          </span>
          <select
            value={effectiveStartDay}
            onChange={(e) => handleStartDayChange(e.target.value)}
            className="w-full bg-sky-50 border border-sky-200 rounded-md px-2 py-1 text-slate-950 font-extrabold text-xs focus:outline-none cursor-pointer"
          >
            {Array.from({ length: daysCount }, (_, i) => {
              const d = i + 1;
              const m = getDayMetadata(
                d,
                config.year,
                config.monthNum,
                config.holidays,
                eventsMap
              );
              return (
                <option key={d} value={d}>
                  {m.dateStr} ({m.dayType})
                </option>
              );
            })}
          </select>
        </div>

        <div className="md:col-span-4 bg-white px-3 py-1.5 flex items-center gap-2 border-b md:border-b-0 md:border-r border-slate-200">
          <span className="text-[11px] font-extrabold text-slate-600 uppercase shrink-0">
            Hasta:
          </span>
          <select
            value={effectiveCutoffDay}
            onChange={(e) => handleCutoffDayChange(e.target.value)}
            className="w-full bg-sky-50 border border-sky-200 rounded-md px-2 py-1 text-slate-950 font-extrabold text-xs focus:outline-none cursor-pointer"
          >
            {Array.from({ length: daysCount }, (_, i) => {
              const d = i + 1;
              const m = getDayMetadata(
                d,
                config.year,
                config.monthNum,
                config.holidays,
                eventsMap
              );
              return (
                <option key={d} value={d}>
                  {m.dateStr} ({m.dayType})
                </option>
              );
            })}
          </select>
        </div>

        <div className="md:col-span-3 px-3 py-1.5 flex items-center justify-between gap-2 bg-slate-50">
          <span className="text-[11px] font-bold text-slate-700 truncate">
            {effectiveCutoffDay - effectiveStartDay + 1} día(s) · {analytics.activeStores.length} PDV
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {effectiveStartDay > 1 && (
              <button
                type="button"
                onClick={() => setStartDay(1)}
                className="px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-900 font-extrabold text-[11px] cursor-pointer"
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
                className="px-2 py-1 rounded-md bg-teal-100 hover:bg-teal-200 text-teal-900 font-extrabold text-[11px] cursor-pointer"
              >
                Ver Nacional
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
