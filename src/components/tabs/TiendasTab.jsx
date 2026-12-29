import React from 'react';
import {
  Save,
  Send,
} from 'lucide-react';
import {
  getDayMetadata,
  getMaxValidConversion,
  fmtCOP,
  fmtCOPDecimals,
  fmtPct,
  fmtDec,
} from '../../data';
import {
  getSignedTextColor,
} from '../../utils/chartHelpers';
import SortTh from '../../components/common/SortTh';
import ScopeFilterBar from '../../components/layout/ScopeFilterBar';
import ActivationComparisonCard from '../common/ActivationComparisonCard';
import ExportImageButton from '../common/ExportImageButton';
import { useDashboard } from '../../context/DashboardContext';

export default function TiendasTab() {
  const {
    daysCount,
    activeMonthShort,
    visibleStores,
    getActivationFilterLabel,
    cutoffDateFormatted,
    dateRangeLabel,
    activeScopeLabel,
    buildStoreWhatsAppMessage,
    handleSendWhatsApp,
    storeDetailIsCutoffOnly,
    storeDetailFlatRows,
    storesSummarySort,
    storeDetailSort,
    handleStoreCellEdit,
    handleQuickSave,
    config,
    records,
    eventsMap,
    storeTabFilter,
    setStoreTabFilter,
    quickStore,
    setQuickStore,
    quickDay,
    setQuickDay,
    quickOperated,
    setQuickOperated,
    quickSales,
    setQuickSales,
    quickUnits,
    setQuickUnits,
    quickTickets,
    setQuickTickets,
    quickTraffic,
    setQuickTraffic,
    quickSalesLY,
    setQuickSalesLY,
    quickUnitsLY,
    setQuickUnitsLY,
    quickTicketsLY,
    setQuickTicketsLY,
    quickTrafficLY,
    setQuickTrafficLY,
    sentWhatsAppIds,
    isAdminUnlocked,
  } = useDashboard();

  return (
    <>
          <div className="space-y-4 sm:space-y-5">
            <div
              data-export-card="1"
              className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
            >
              <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-extrabold uppercase">
                  RESUMEN COMPARATIVO POR TIENDA · {activeScopeLabel} ({dateRangeLabel})
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] sm:text-xs text-sky-300 font-semibold hidden sm:inline">
                    {getActivationFilterLabel()} · Clic en columna para ordenar
                  </span>
                  <ExportImageButton
                    filename={`comparativo-tiendas-${activeScopeLabel}`}
                    variant="dark"
                  />
                </div>
              </div>

              <ScopeFilterBar />

              <div className="overflow-x-auto max-h-[620px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-950 font-extrabold uppercase border-b border-slate-300 shadow-xs">
                    <tr>
                      <SortTh label="Canal" sortKey="canal" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} align="center" />
                      <SortTh label="Líder" sortKey="leaderShort" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} align="left" />
                      <SortTh label="Tienda" sortKey="name" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} align="left" />
                      <SortTh label="Ppto Rango" sortKey="ppto" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="Venta Rango" sortKey="sales" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="% Cumpl." sortKey="compliance" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="Deuda/Colchón" sortKey="debt" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="Venta LY" sortKey="salesLY" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="Crec. LY" sortKey="varSalesYoY" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="% Part." sortKey="share" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="Conv. %" sortKey="conversion" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="APF" sortKey="apf" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="PPF" sortKey="ppf" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="PPA" sortKey="ppa" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} />
                      <SortTh label="Rank" sortKey="rank" sortCfg={storesSummarySort.sortCfg} onSort={storesSummarySort.toggleSort} align="center" />
                      <th className="py-2.5 px-2 text-center">WA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {storesSummarySort.sortedRows.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-900 text-white">
                            {s.canal}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-600 whitespace-nowrap">
                          {s.leaderShort}
                        </td>
                        <td className="py-2.5 px-3 font-extrabold text-slate-950 whitespace-nowrap">
                          {s.name}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(s.ppto)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-extrabold whitespace-nowrap ${
                            s.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                          }`}
                        >
                          {fmtCOP(s.sales)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-slate-950">
                          {fmtPct(s.compliance, 1)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-bold whitespace-nowrap ${getSignedTextColor(
                            s.debt
                          )}`}
                        >
                          {fmtCOP(s.debt)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(s.salesLY)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-bold whitespace-nowrap ${
                            s.salesLY > 0 ? getSignedTextColor(s.varSalesYoY) : 'text-slate-950'
                          }`}
                        >
                          {s.salesLY > 0 ? (
                            fmtPct(s.varSalesYoY, 1, true)
                          ) : s.isNewStore ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-200 text-[10px] font-extrabold">
                              Tienda Nueva
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-950">{fmtPct(s.share, 1)}</td>
                        <td className="py-2.5 px-2 text-right text-slate-950 whitespace-nowrap">
                          {s.conversion !== null ? (
                            fmtPct(s.conversion, 1)
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-500">N/A</span>
                          )}
                          {s.excludedTrafficDays > 0 && (
                            <span
                              title={`${s.excludedTrafficDays} día(s) con tráfico atípico (> ${getMaxValidConversion(
                                config
                              )}%) excluidos de conversión · Validar sensor`}
                              className="ml-1 inline-block px-1.5 py-0.5 rounded-full bg-rose-100 text-[#E11D48] border border-rose-300 text-[9.5px] font-extrabold"
                            >
                              ! {s.excludedTrafficDays}d
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-950">{fmtDec(s.apf, 2)}</td>
                        <td className="py-2.5 px-2 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(s.ppf)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(s.ppa)}
                        </td>
                        <td className="py-2.5 px-2 text-center font-extrabold text-slate-950">
                          #{s.rank}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              handleSendWhatsApp(
                                s.id,
                                s.phone,
                                buildStoreWhatsAppMessage(s),
                                s.name
                              )
                            }
                            title={`Enviar reporte por WhatsApp a ${s.name}`}
                            className={`inline-flex items-center justify-center p-1.5 rounded-lg text-white cursor-pointer ${
                              sentWhatsAppIds[s.id]
                                ? 'bg-teal-600 hover:bg-teal-700'
                                : 'bg-[#059669] hover:bg-emerald-700'
                            }`}
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <ActivationComparisonCard />

            {/* DILIGENCIAMIENTO RÁPIDO (PROTEGIDO POR PIN) */}
            <form
              onSubmit={handleQuickSave}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-extrabold uppercase text-[#0F172A]">
                  Diligenciamiento Rápido por Tienda y Fecha (Real + Año Pasado LY)
                </h3>
                <span className="text-xs text-slate-950">
                  Ppto asignado:{' '}
                  <strong className="text-slate-950">
                    {fmtCOPDecimals(
                      (records.stores[quickStore] || [])[quickDay - 1]?.ppto || 0
                    )}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 items-end">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Tienda</label>
                  <select
                    value={quickStore}
                    onChange={(e) => setQuickStore(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                  >
                    {visibleStores.map((st) => (
                      <option key={st.id} value={st.id}>
                        [{st.canal}] {config.storeNames[st.id] || st.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">
                    Día {activeMonthShort}
                  </label>
                  <select
                    value={quickDay}
                    onChange={(e) => setQuickDay(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                  >
                    {Array.from({ length: daysCount }, (_, i) => {
                      const m = getDayMetadata(
                        i + 1,
                        config.year,
                        config.monthNum,
                        config.holidays,
                        eventsMap
                      );
                      return (
                        <option key={i + 1} value={i + 1}>
                          {m.dateStr} ({m.dayType})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">¿Operó?</label>
                  <select
                    value={quickOperated ? 'SI' : 'NO'}
                    onChange={(e) => setQuickOperated(e.target.value === 'SI')}
                    className="w-full px-2.5 py-2 bg-sky-50/60 border border-sky-200 rounded-lg text-xs font-bold text-slate-950"
                  >
                    <option value="SI">Sí</option>
                    <option value="NO">No</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Venta ($)</label>
                  <input
                    type="number"
                    value={quickSales}
                    onChange={(e) => setQuickSales(e.target.value)}
                    placeholder="0"
                    className={`w-full px-2.5 py-2 bg-sky-50/60 border border-sky-200 rounded-lg text-xs font-bold text-right ${
                      Number(quickSales) < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Unidades</label>
                  <input
                    type="number"
                    value={quickUnits}
                    onChange={(e) => setQuickUnits(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 bg-sky-50/60 border border-sky-200 rounded-lg text-xs font-bold text-right text-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Facturas</label>
                  <input
                    type="number"
                    value={quickTickets}
                    onChange={(e) => setQuickTickets(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 bg-sky-50/60 border border-sky-200 rounded-lg text-xs font-bold text-right text-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">
                    Entradas (Tráfico)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quickTraffic}
                    onChange={(e) => setQuickTraffic(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 bg-sky-50/60 border border-sky-200 rounded-lg text-xs font-bold text-right text-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Venta LY ($)</label>
                  <input
                    type="number"
                    value={quickSalesLY}
                    onChange={(e) => setQuickSalesLY(e.target.value)}
                    placeholder="0"
                    className={`w-full px-2.5 py-2 bg-indigo-50/60 border border-indigo-200 rounded-lg text-xs font-bold text-right ${
                      Number(quickSalesLY) < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Unds LY</label>
                  <input
                    type="number"
                    value={quickUnitsLY}
                    onChange={(e) => setQuickUnitsLY(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 bg-indigo-50/60 border border-indigo-200 rounded-lg text-xs font-bold text-right text-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Fact. LY</label>
                  <input
                    type="number"
                    value={quickTicketsLY}
                    onChange={(e) => setQuickTicketsLY(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 bg-indigo-50/60 border border-indigo-200 rounded-lg text-xs font-bold text-right text-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-950 mb-1">Tráf. LY</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      value={quickTrafficLY}
                      onChange={(e) => setQuickTrafficLY(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-2 bg-indigo-50/60 border border-indigo-200 rounded-lg text-xs font-bold text-right text-slate-950"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 bg-[#0284C7] hover:bg-sky-700 text-white rounded-lg font-bold text-xs shrink-0 cursor-pointer"
                      title={
                        isAdminUnlocked
                          ? 'Guardar registro'
                          : 'Requiere PIN de Administrador'
                      }
                    >
                      <Save className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </form>

            {/* DETALLE DIARIO POR TIENDA */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold uppercase text-slate-950">
                    DETALLE DIARIO POR TIENDA ({storeDetailFlatRows.length} REGISTROS ·{' '}
                    {storeDetailIsCutoffOnly ? `Día corte ${cutoffDateFormatted}` : dateRangeLabel})
                  </span>
                  {storeDetailIsCutoffOnly && (
                    <p className="text-[11px] text-slate-600 font-semibold mt-0.5">
                      Vista optimizada en Nacional: mostrando el día de corte. Elige un Líder o una Tienda puntual para ver todos los días del rango.
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={storeTabFilter}
                    onChange={(e) => setStoreTabFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-950 cursor-pointer"
                  >
                    <option value="ALL">
                      Todas las tiendas visibles ({visibleStores.length})
                    </option>
                    {visibleStores.map((st) => (
                      <option key={st.id} value={st.id}>
                        [{st.canal}] {config.storeNames[st.id] || st.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[650px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-950 font-extrabold uppercase border-b border-slate-300 shadow-xs">
                    <tr>
                      <SortTh label="Canal" sortKey="canal" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} align="center" />
                      <SortTh label="Tienda" sortKey="storeName" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} align="left" />
                      <SortTh label="Fecha" sortKey="day" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} align="center" />
                      <SortTh label="Día semana" sortKey="dayType" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} align="center" />
                      <SortTh label="Evento" sortKey="event" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} align="left" />
                      <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} className="bg-sky-50" />
                      <SortTh label="Venta ($)" sortKey="sales" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} className="bg-sky-50" />
                      <SortTh label="Unds" sortKey="units" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} className="bg-sky-50" />
                      <SortTh label="Fact." sortKey="tickets" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} className="bg-sky-50" />
                      <SortTh label="Entr." sortKey="traffic" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} className="bg-sky-50" />
                      <SortTh label="Venta LY ($)" sortKey="salesLY" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} className="bg-indigo-50" />
                      <SortTh label="% Cumpl." sortKey="comp" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} />
                      <SortTh label="Conv." sortKey="conv" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} />
                      <SortTh label="APF" sortKey="apf" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} />
                      <SortTh label="PPF" sortKey="ppf" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} />
                      <SortTh label="Deuda/Colchón" sortKey="debt" sortCfg={storeDetailSort.sortCfg} onSort={storeDetailSort.toggleSort} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {storeDetailSort.sortedRows.map((row) => (
                      <tr
                        key={`${row.storeId}-${row.day}`}
                        className={`hover:bg-slate-50 ${
                          !row.operated ? 'opacity-60 bg-slate-100' : ''
                        }`}
                      >
                        <td className="py-1.5 px-2 text-center font-extrabold text-slate-950">
                          {row.canal}
                        </td>
                        <td className="py-1.5 px-2 font-bold text-slate-950 whitespace-nowrap">
                          {row.storeName}
                        </td>
                        <td className="py-1.5 px-2 text-center text-slate-950 whitespace-nowrap">
                          {row.dateStr}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-center whitespace-nowrap ${
                            row.isHoliday ? 'font-extrabold text-amber-900' : 'text-slate-950'
                          }`}
                        >
                          {row.dayType}
                        </td>
                        <td className="py-1.5 px-2 text-slate-950 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            {row.hasActivation && (
                              <span className="px-1 py-0.5 rounded bg-teal-100 text-teal-900 text-[9px] font-extrabold">
                                ACT
                              </span>
                            )}
                            <span>{row.event}</span>
                          </span>
                        </td>
                        <td className="py-1.5 px-1.5 text-right bg-sky-50/40">
                          <input
                            type="number"
                            readOnly={!isAdminUnlocked}
                            value={row.ppto}
                            onChange={(e) =>
                              handleStoreCellEdit(row.storeId, row.idx, 'ppto', e.target.value)
                            }
                            className="w-24 text-right px-1.5 py-0.5 bg-sky-50/60 border border-sky-200 rounded font-medium text-slate-950"
                          />
                        </td>
                        <td className="py-1.5 px-1.5 text-right bg-sky-50/40">
                          <input
                            type="number"
                            readOnly={!isAdminUnlocked}
                            value={row.sales || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleStoreCellEdit(row.storeId, row.idx, 'sales', e.target.value)
                            }
                            className={`w-24 text-right px-1.5 py-0.5 bg-sky-50/60 border border-sky-200 rounded font-extrabold ${
                              row.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          />
                        </td>
                        <td className="py-1.5 px-1.5 text-right bg-sky-50/40">
                          <input
                            type="number"
                            readOnly={!isAdminUnlocked}
                            value={row.units || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleStoreCellEdit(row.storeId, row.idx, 'units', e.target.value)
                            }
                            className={`w-16 text-right px-1.5 py-0.5 bg-sky-50/60 border border-sky-200 rounded font-bold ${
                              row.units < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          />
                        </td>
                        <td className="py-1.5 px-1.5 text-right bg-sky-50/40">
                          <input
                            type="number"
                            readOnly={!isAdminUnlocked}
                            value={row.tickets || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleStoreCellEdit(row.storeId, row.idx, 'tickets', e.target.value)
                            }
                            className={`w-16 text-right px-1.5 py-0.5 bg-sky-50/60 border border-sky-200 rounded font-bold ${
                              row.tickets < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          />
                        </td>
                        <td
                          className={`py-1.5 px-1.5 text-right ${
                            row.trafficOutlier ? 'bg-rose-100/80' : 'bg-sky-50/40'
                          }`}
                        >
                          <input
                            type="number"
                            min="0"
                            readOnly={!isAdminUnlocked}
                            value={row.traffic || ''}
                            placeholder="0"
                            title={
                              row.trafficOutlier
                                ? `Tráfico por validar: arroja ${fmtPct(
                                    row.rawConv,
                                    1
                                  )} (supera el máximo real de ${getMaxValidConversion(
                                    config
                                  )}%). Excluido del cálculo de conversión.`
                                : undefined
                            }
                            onChange={(e) =>
                              handleStoreCellEdit(row.storeId, row.idx, 'traffic', e.target.value)
                            }
                            className={`w-16 text-right px-1.5 py-0.5 rounded font-bold ${
                              row.trafficOutlier
                                ? 'bg-rose-50 border-2 border-[#E11D48] text-[#E11D48] font-black'
                                : 'bg-sky-50/60 border border-sky-200 text-slate-950'
                            }`}
                          />
                        </td>
                        <td className="py-1.5 px-1.5 text-right bg-indigo-50/40">
                          <input
                            type="number"
                            readOnly={!isAdminUnlocked}
                            value={row.salesLY || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleStoreCellEdit(row.storeId, row.idx, 'salesLY', e.target.value)
                            }
                            className={`w-24 text-right px-1.5 py-0.5 bg-indigo-50/60 border border-indigo-200 rounded font-bold ${
                              row.salesLY < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right font-bold text-slate-950">{fmtPct(row.comp, 1)}</td>
                        <td className="py-1.5 px-2 text-right whitespace-nowrap">
                          {row.trafficOutlier ? (
                            <span
                              title={`Excluido por superar el máximo real de ${getMaxValidConversion(
                                config
                              )}% (${fmtPct(row.rawConv, 1)}). Valida el tráfico en rojo.`}
                              className="inline-block px-1.5 py-0.5 rounded bg-rose-100 text-[#E11D48] border border-rose-300 text-[10px] font-extrabold"
                            >
                              Excl. ({fmtPct(row.rawConv, 1)})
                            </span>
                          ) : row.conv !== null ? (
                            <span className="text-slate-950">{fmtPct(row.conv, 1)}</span>
                          ) : (
                            <span className="text-slate-500">N/A</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right text-slate-950">{fmtDec(row.apf, 2)}</td>
                        <td className="py-1.5 px-2 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(row.ppf)}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-right font-bold whitespace-nowrap ${getSignedTextColor(
                            row.debt
                          )}`}
                        >
                          {fmtCOP(row.debt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
    </>
  );
}
