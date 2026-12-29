import React, { useMemo } from 'react';
import {
  FileUp,
  Zap,
  Lock,
  Users,
} from 'lucide-react';
import {
  CLOSED_STORES_LEADER,
  fmtPct,
  getShortLeaderName,
  getMaxValidConversion,
} from '../../data';
import {
  getSignedTextColor,
} from '../../utils/chartHelpers';
import { formatMultiFilterSummary } from '../../utils/multiFilter';
import SortTh from '../../components/common/SortTh';
import MultiSelectFilter from '../common/MultiSelectFilter';
import { useDashboard } from '../../context/DashboardContext';

export default function CapturaTab() {
  const {
    activeCatalogStores,
    daysCount,
    activeMonthName,
    allLeadersList,
    visibleStores,
    monthUniqueEvents,
    capturaStoreObj,
    capturaStoreCanal,
    capturaIsFQ,
    capturaSort,
    handleStoreCellEdit,
    config,
    leaderFilter,
    setLeaderFilter,
    activationFilter,
    setActivationFilter,
    capturaStore,
    setCapturaStore,
    setBulkModalOpen,
    isAdminUnlocked,
    requireAdmin,
  } = useDashboard();

  const leaderOptions = useMemo(() => {
    const counts = {};
    activeCatalogStores.forEach((s) => {
      counts[s.leader] = (counts[s.leader] || 0) + 1;
    });
    return allLeadersList.map((ld) => ({
      value: ld,
      label: ld === CLOSED_STORES_LEADER ? `🔒 ${ld}` : ld,
      sublabel: `${counts[ld] || 0} tiendas`,
    }));
  }, [allLeadersList, activeCatalogStores]);

  const leaderSummary = useMemo(
    () =>
      formatMultiFilterSummary({
        filter: leaderFilter,
        allLabel: `Todos los Líderes (${activeCatalogStores.length} tiendas)`,
        singularNoun: 'zona',
        pluralNoun: 'zonas',
        genderAllWord: 'Todos',
        getItemLabel: (ld) => getShortLeaderName(ld),
      }),
    [leaderFilter, activeCatalogStores.length]
  );

  return (
    <>
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <h2 className="text-sm sm:text-lg font-extrabold uppercase">
                  CAPTURA DIARIA POR TIENDA · {activeMonthName} {config.year} ({daysCount} DÍAS)
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5">
                  {capturaStoreObj
                    ? `Líder: ${capturaStoreObj.leader} · Canal: ${capturaStoreCanal} (Cia ${capturaStoreObj.cia})`
                    : 'Registra venta, unidades, facturas, tráfico y Año Pasado (LY).'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {!isAdminUnlocked && (
                  <button
                    type="button"
                    onClick={() => requireAdmin(() => {})}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Desbloquear edición</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => requireAdmin(() => setBulkModalOpen(true))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold bg-[#4F46E5] hover:bg-indigo-700 text-white cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Cargue Masivo Excel</span>
                </button>
              </div>
            </div>

            {!isAdminUnlocked && (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs font-bold text-amber-950 flex items-center justify-between gap-2">
                <span>
                  🔒 Estás en Modo Consulta. Desbloquea con tu PIN de Administrador para modificar celdas.
                </span>
                <button
                  type="button"
                  onClick={() => requireAdmin(() => {})}
                  className="underline font-extrabold cursor-pointer shrink-0"
                >
                  Ingresar PIN
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch bg-slate-50 border-t border-slate-200">
              <div className="md:col-span-2 bg-[#0F172A] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center gap-1.5 font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
                <Users className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>LÍDER:</span>
              </div>
              <div className="md:col-span-4 bg-sky-50 px-3 py-1.5 flex items-center border-y md:border-y-0 md:border-x border-slate-200">
                <MultiSelectFilter
                  value={leaderFilter}
                  onChange={setLeaderFilter}
                  options={leaderOptions}
                  summaryText={leaderSummary}
                  title="Filtrar Líder / Zona"
                  searchPlaceholder="Buscar líder..."
                  allWord="Todos"
                  pluralNoun="zonas"
                />
              </div>

              <div className="md:col-span-2 bg-[#0284C7] text-white px-3 sm:px-4 py-1.5 sm:py-2.5 flex items-center font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
                TIENDA ({visibleStores.length}):
              </div>
              <div className="md:col-span-4 bg-sky-100/70 px-3 py-1.5 flex items-center border-t md:border-t-0 md:border-l border-slate-200">
                <select
                  value={capturaStore}
                  onChange={(e) => setCapturaStore(e.target.value)}
                  className="w-full bg-transparent text-slate-950 font-extrabold text-xs sm:text-sm text-center focus:outline-none cursor-pointer"
                >
                  {visibleStores.map((st) => (
                    <option key={st.id} value={st.id}>
                      [{st.canal}] {config.storeNames[st.id] || st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch border-y border-slate-200 bg-slate-50">
              <div className="md:col-span-2 bg-[#0D9488] text-white px-3 sm:px-4 py-1.5 sm:py-2 flex items-center gap-1.5 font-extrabold text-[11px] sm:text-xs uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>FILTRAR DÍAS:</span>
              </div>
              <div className="md:col-span-7 bg-teal-50/70 px-3 py-1.5 flex items-center border-y md:border-y-0 md:border-x border-slate-200">
                <select
                  value={activationFilter}
                  onChange={(e) => setActivationFilter(e.target.value)}
                  className="w-full bg-transparent text-slate-950 font-extrabold text-xs sm:text-sm text-center focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Todos los días del mes ({daysCount} días)</option>
                  <option value="WITH_ACT">⚡ Solo días CON Activación</option>
                  <option value="WITHOUT_ACT">📅 Solo días SIN Activación (Base)</option>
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
                    <optgroup label="Días Base">
                      {monthUniqueEvents.baseEvents.map((ev) => (
                        <option key={ev} value={`EVENT:${ev}`}>
                          • {ev}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <div className="md:col-span-3 px-3 py-1.5 flex items-center justify-between bg-white text-[11px] font-bold text-slate-700">
                <span>Mostrando {capturaSort.sortedRows.length} días</span>
                {activationFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setActivationFilter('ALL')}
                    className="px-2 py-0.5 rounded bg-teal-100 hover:bg-teal-200 text-teal-900 font-extrabold cursor-pointer"
                  >
                    Ver todos
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[700px]">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-100 text-slate-950 font-extrabold uppercase border-b border-slate-300 shadow-xs">
                  <tr>
                    <SortTh label="Fecha" sortKey="day" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} align="center" />
                    <SortTh label="Día semana" sortKey="dayType" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} align="center" />
                    <SortTh label="Sem" sortKey="week" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} align="center" />
                    <SortTh label="Activación / Evento" sortKey="event" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} align="left" className="min-w-[155px]" />
                    <SortTh label="¿Operó?" sortKey="operated" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} align="center" className="bg-sky-50" />
                    <SortTh label="Ppto Día ($)" sortKey="ppto" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-sky-50" />
                    <SortTh label="Venta ($)" sortKey="sales" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-sky-50" />
                    <SortTh label="% Cumpl." sortKey="complianceDay" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} />
                    <SortTh label="Unds" sortKey="units" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-sky-50" />
                    <SortTh label="Fact." sortKey="tickets" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-sky-50" />
                    <SortTh
                      label={capturaIsFQ ? 'Entradas (Opt)' : 'Entradas'}
                      sortKey="traffic"
                      sortCfg={capturaSort.sortCfg}
                      onSort={capturaSort.toggleSort}
                      className="bg-sky-50"
                    />
                    <SortTh label="Venta LY ($)" sortKey="salesLY" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-indigo-50" />
                    <SortTh label="Var. LY" sortKey="varYoY" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} />
                    <SortTh label="Unds LY" sortKey="unitsLY" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-indigo-50" />
                    <SortTh label="Fact. LY" sortKey="ticketsLY" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-indigo-50" />
                    <SortTh label="Tráf. LY" sortKey="trafficLY" sortCfg={capturaSort.sortCfg} onSort={capturaSort.toggleSort} className="bg-indigo-50" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {capturaSort.sortedRows.map((d) => (
                    <tr
                      key={d.day}
                      className={`hover:bg-slate-50 ${
                        !d.operated
                          ? 'opacity-60 bg-slate-100'
                          : d.isHoliday
                          ? 'bg-amber-50/40'
                          : ''
                      }`}
                    >
                      <td className="py-1.5 px-2 text-center font-bold text-slate-950 whitespace-nowrap">
                        {d.dateStr}
                      </td>
                      <td
                        className={`py-1.5 px-2 text-center whitespace-nowrap ${
                          d.isHoliday ? 'font-extrabold text-amber-900' : 'text-slate-950'
                        }`}
                        title={d.holidayName || d.dayType}
                      >
                        {d.dayType}
                      </td>
                      <td className="py-1.5 px-2 text-center text-slate-950">{d.week}</td>
                      <td className="py-1.5 px-2 text-slate-950 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          {d.hasActivation && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 text-[9px] font-extrabold">
                              ACT
                            </span>
                          )}
                          <span>{d.event}</span>
                        </span>
                      </td>

                      <td className="py-1.5 px-1.5 text-center bg-sky-50/40">
                        <select
                          disabled={!isAdminUnlocked}
                          value={d.operated ? 'SI' : 'NO'}
                          onChange={(e) =>
                            handleStoreCellEdit(
                              capturaStore,
                              d.idx,
                              'operated',
                              e.target.value === 'SI'
                            )
                          }
                          className="bg-sky-50/80 border border-sky-200 rounded px-1 py-1 font-bold text-slate-950 disabled:opacity-60"
                        >
                          <option value="SI">Sí</option>
                          <option value="NO">No</option>
                        </select>
                      </td>

                      <td className="py-1.5 px-1.5 bg-sky-50/40">
                        <input
                          type="number"
                          min="0"
                          readOnly={!isAdminUnlocked}
                          value={d.ppto || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'ppto', e.target.value)
                          }
                          className="w-24 text-right px-1.5 py-1 bg-sky-50/80 border border-sky-200 rounded font-medium text-slate-950"
                        />
                      </td>

                      <td className="py-1.5 px-1.5 bg-sky-50/40">
                        <input
                          type="number"
                          readOnly={!isAdminUnlocked}
                          value={d.sales || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'sales', e.target.value)
                          }
                          className={`w-24 text-right px-1.5 py-1 bg-sky-50/80 border border-sky-200 rounded font-extrabold ${
                            d.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                          }`}
                        />
                      </td>

                      <td className="py-1.5 px-2 text-right font-bold text-slate-950 whitespace-nowrap">
                        {fmtPct(d.complianceDay, 1)}
                      </td>

                      <td className="py-1.5 px-1.5 bg-sky-50/40">
                        <input
                          type="number"
                          readOnly={!isAdminUnlocked}
                          value={d.units || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'units', e.target.value)
                          }
                          className={`w-16 text-right px-1.5 py-1 bg-sky-50/80 border border-sky-200 rounded font-bold ${
                            d.units < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                          }`}
                        />
                      </td>

                      <td className="py-1.5 px-1.5 bg-sky-50/40">
                        <input
                          type="number"
                          readOnly={!isAdminUnlocked}
                          value={d.tickets || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'tickets', e.target.value)
                          }
                          className={`w-16 text-right px-1.5 py-1 bg-sky-50/80 border border-sky-200 rounded font-bold ${
                            d.tickets < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                          }`}
                        />
                      </td>

                      <td
                        className={`py-1.5 px-1.5 ${
                          d.trafficOutlier ? 'bg-rose-100/80' : 'bg-sky-50/40'
                        }`}
                      >
                        <input
                          type="number"
                          min="0"
                          readOnly={!isAdminUnlocked}
                          value={d.traffic || ''}
                          placeholder="0"
                          title={
                            d.trafficOutlier
                              ? `Tráfico por validar: da ${fmtPct(
                                  d.rawConv,
                                  1
                                )} (supera el máximo real de ${getMaxValidConversion(
                                  config
                                )}%). Excluido de conversión.`
                              : undefined
                          }
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'traffic', e.target.value)
                          }
                          className={`w-16 text-right px-1.5 py-1 rounded font-bold ${
                            d.trafficOutlier
                              ? 'bg-rose-50 border-2 border-[#E11D48] text-[#E11D48] font-black'
                              : 'bg-sky-50/80 border border-sky-200 text-slate-950'
                          }`}
                        />
                      </td>

                      <td className="py-1.5 px-1.5 bg-indigo-50/40">
                        <input
                          type="number"
                          readOnly={!isAdminUnlocked}
                          value={d.salesLY || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'salesLY', e.target.value)
                          }
                          className={`w-24 text-right px-1.5 py-1 bg-indigo-50/80 border border-indigo-200 rounded font-bold ${
                            d.salesLY < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                          }`}
                        />
                      </td>

                      <td
                        className={`py-1.5 px-2 text-right font-bold whitespace-nowrap ${
                          d.salesLY > 0 ? getSignedTextColor(d.varYoY) : 'text-slate-950'
                        }`}
                      >
                        {d.salesLY > 0 ? fmtPct(d.varYoY, 1, true) : '-'}
                      </td>

                      <td className="py-1.5 px-1.5 bg-indigo-50/40">
                        <input
                          type="number"
                          readOnly={!isAdminUnlocked}
                          value={d.unitsLY || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'unitsLY', e.target.value)
                          }
                          className="w-16 text-right px-1.5 py-1 bg-indigo-50/80 border border-indigo-200 rounded font-bold text-slate-950"
                        />
                      </td>

                      <td className="py-1.5 px-1.5 bg-indigo-50/40">
                        <input
                          type="number"
                          readOnly={!isAdminUnlocked}
                          value={d.ticketsLY || ''}
                          placeholder="0"
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'ticketsLY', e.target.value)
                          }
                          className="w-16 text-right px-1.5 py-1 bg-indigo-50/80 border border-indigo-200 rounded font-bold text-slate-950"
                        />
                      </td>

                      <td
                        className={`py-1.5 px-1.5 ${
                          d.trafficLYOutlier ? 'bg-rose-100/80' : 'bg-indigo-50/40'
                        }`}
                      >
                        <input
                          type="number"
                          min="0"
                          readOnly={!isAdminUnlocked}
                          value={d.trafficLY || ''}
                          placeholder="0"
                          title={
                            d.trafficLYOutlier
                              ? `Tráfico LY por validar: da ${fmtPct(
                                  d.rawConvLY,
                                  1
                                )} (supera el máximo real de ${getMaxValidConversion(
                                  config
                                )}%). Excluido de conversión LY.`
                              : undefined
                          }
                          onChange={(e) =>
                            handleStoreCellEdit(capturaStore, d.idx, 'trafficLY', e.target.value)
                          }
                          className={`w-16 text-right px-1.5 py-1 rounded font-bold ${
                            d.trafficLYOutlier
                              ? 'bg-rose-50 border-2 border-[#E11D48] text-[#E11D48] font-black'
                              : 'bg-indigo-50/80 border border-indigo-200 text-slate-950'
                          }`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
    </>
  );
}
