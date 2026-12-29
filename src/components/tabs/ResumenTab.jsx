import React from 'react';
import { Send, Copy, Check } from 'lucide-react';
import {
  CLOSED_STORES_LEADER,
  fmtCOP,
  fmtMillions,
  fmtPct,
  fmtDec,
  fmtInt,
} from '../../data';
import {
  getSignedTextColor,
} from '../../utils/chartHelpers';
import { useSortableRows } from '../../hooks/useSortableRows';
import SortTh from '../../components/common/SortTh';
import ScopeFilterBar from '../../components/layout/ScopeFilterBar';
import ActivationComparisonCard from '../common/ActivationComparisonCard';
import ExportImageButton from '../common/ExportImageButton';
import { useDashboard } from '../../context/DashboardContext';

function formatSignedPP(val) {
  const n = Number(val) || 0;
  const sign = n > 0 ? '+' : '';
  return `${sign}${fmtDec(n, 1)} pp`;
}

export default function ResumenTab() {
  const {
    daysCount,
    activeMonthName,
    effectiveCutoffDay,
    handleCutoffDayChange,
    getActivationFilterLabel,
    analytics,
    isGroupedByLeader,
    dateRangeLabel,
    activeStoreTitleSuffix,
    activeScopeLabel,
    buildLeaderWhatsAppMessage,
    handleSendWhatsApp,
    handleCopyText,
    sentWhatsAppIds,
    copiedKey,
    weeklySort,
    eventSort,
    quincenaSort,
    dayTypeSort,
    leadersSummarySort,
    config,
    setLeaderFilter,
  } = useDashboard();

  const dailyTrackingSort = useSortableRows(analytics.daily, 'day', 'asc');
  const prevYear = (Number(config?.year) || 2026) - 1;
  const targetConvPct = Number(config?.targetConversion) || 20;
  const targetAPF = Number(config?.targetAPF) || 2.1;
  const targetPPF = Number(config?.targetPPF) || 185000;

  return (
    <>
          <div className="space-y-4 sm:space-y-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs">
              <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold uppercase">
                    RESUMEN {isGroupedByLeader ? 'NACIONAL' : 'ZONA'} · {activeMonthName}{' '}
                    {config.year}
                    {activeStoreTitleSuffix}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-200">
                    Rango: {dateRangeLabel} · Vista: {activeScopeLabel} ·{' '}
                    {getActivationFilterLabel()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-200">Hasta:</span>
                  <select
                    value={effectiveCutoffDay}
                    onChange={(e) => handleCutoffDayChange(e.target.value)}
                    className="bg-white text-slate-950 font-bold text-xs px-2.5 py-1 rounded cursor-pointer"
                  >
                    {Array.from({ length: daysCount }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Día {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ScopeFilterBar />
            </div>

            <ActivationComparisonCard />

            {/* RESUMEN CONSOLIDADO POR LÍDER (EN VISTA NACIONAL) */}
            {isGroupedByLeader && (
              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex flex-wrap items-center justify-between gap-2">
                  <span>
                    RESUMEN POR LÍDER / ZONA ({analytics.leadersSummary.length} LÍDERES ·{' '}
                    {dateRangeLabel})
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-normal text-sky-300 hidden sm:inline">
                      Clic en un líder para filtrar sus tiendas
                    </span>
                    <ExportImageButton
                      filename={`resumen-lideres-${activeScopeLabel}`}
                      variant="dark"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-950 font-extrabold uppercase border-b border-slate-200">
                        <SortTh label="Líder / Zona" sortKey="leader" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} align="left" />
                        <SortTh label="PDV" sortKey="storesCount" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} align="center" />
                        <SortTh label="Ppto Rango" sortKey="ppto" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="Venta Rango" sortKey="sales" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="Deuda / Colchón" sortKey="debt" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="Crec. LY" sortKey="varSalesYoY" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="Conv." sortKey="conversion" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="APF" sortKey="apf" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <SortTh label="PPF" sortKey="ppf" sortCfg={leadersSummarySort.sortCfg} onSort={leadersSummarySort.toggleSort} />
                        <th data-export-ignore="1" className="py-2.5 px-2.5 text-center whitespace-nowrap">
                          WhatsApp
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {leadersSummarySort.sortedRows.map((ld) => {
                        const targetKey = `LEADER:${ld.leader}`;
                        const isSent = Boolean(sentWhatsAppIds?.[targetKey]);
                        const leaderPhone = config.leaderPhones?.[ld.leader] || '';
                        return (
                        <tr
                          key={ld.leader}
                          onClick={() => setLeaderFilter(ld.leader)}
                          title={`Filtrar tiendas de ${ld.leader}`}
                          className="hover:bg-teal-50/60 cursor-pointer transition-colors"
                        >
                          <td className="py-2.5 px-3 font-extrabold text-slate-950 whitespace-nowrap">
                            {ld.leader === CLOSED_STORES_LEADER ? `🔒 ${ld.leader}` : ld.leader}
                          </td>
                          <td className="py-2.5 px-2 text-center font-bold text-slate-700">
                            {ld.storesCount}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-950 whitespace-nowrap">
                            {fmtCOP(ld.ppto)}
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-extrabold whitespace-nowrap ${
                              ld.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          >
                            {fmtCOP(ld.sales)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right font-bold text-slate-950">
                            {fmtPct(ld.compliance, 1)}
                          </td>
                          <td
                            className={`py-2.5 px-2.5 text-right font-extrabold whitespace-nowrap ${getSignedTextColor(
                              ld.debt
                            )}`}
                          >
                            {fmtCOP(ld.debt)}
                          </td>
                          <td
                            title={
                              ld.newStoresCount > 0
                                ? `Crecimiento comparables (excluye ${ld.newStoresCount} tienda(s) nueva(s))`
                                : undefined
                            }
                            className={`py-2.5 px-2.5 text-right font-bold whitespace-nowrap ${
                              ld.salesLY > 0
                                ? getSignedTextColor(ld.varSalesYoY)
                                : 'text-slate-500'
                            }`}
                          >
                            {ld.salesLY > 0 ? (
                              fmtPct(ld.varSalesYoY, 1, true)
                            ) : ld.newStoresCount > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-extrabold">
                                Tienda Nueva
                              </span>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-950">
                            {ld.conversion !== null ? fmtPct(ld.conversion, 1) : 'N/A'}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-950">
                            {fmtDec(ld.apf, 2)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-slate-950 whitespace-nowrap">
                            {fmtCOP(ld.ppf)}
                          </td>
                          <td
                            data-export-ignore="1"
                            onClick={(e) => e.stopPropagation()}
                            className="py-2 px-2.5 text-center whitespace-nowrap"
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyText(
                                    buildLeaderWhatsAppMessage(ld),
                                    targetKey,
                                    `Resumen ejecutivo de ${ld.shortName} copiado.`
                                  )
                                }
                                title={`Copiar resumen ejecutivo de ${ld.shortName}`}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              >
                                {copiedKey === targetKey ? (
                                  <Check className="w-3.5 h-3.5 text-[#059669]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendWhatsApp(
                                    targetKey,
                                    leaderPhone,
                                    buildLeaderWhatsAppMessage(ld),
                                    ld.shortName || ld.leader
                                  )
                                }
                                title={`Enviar resumen ejecutivo por WhatsApp a ${ld.shortName}`}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold text-white cursor-pointer ${
                                  isSent
                                    ? 'bg-teal-600 hover:bg-teal-700'
                                    : 'bg-[#059669] hover:bg-emerald-700'
                                }`}
                              >
                                <Send className="w-3 h-3" />
                                <span>{isSent ? '✓' : 'Enviar'}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SEGUIMIENTO DÍA A DÍA: VENTA, PPTO, CUMPLIMIENTO Y KPIs CON VARIACIONES */}
            <div
              data-export-card="1"
              className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
            >
              <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex flex-wrap items-center justify-between gap-2">
                <span>
                  SEGUIMIENTO DÍA A DÍA · VENTA, CUMPLIMIENTO Y KPIs ({dailyTrackingSort.sortedRows.length} DÍAS · {dateRangeLabel})
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-normal text-sky-300 hidden sm:inline">
                    Variaciones vs {prevYear} (o vs meta si no hay base) · Clic para ordenar
                  </span>
                  <ExportImageButton
                    filename={`seguimiento-diario-${activeScopeLabel}`}
                    variant="dark"
                  />
                </div>
              </div>
              <div className="overflow-x-auto max-h-[540px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-950 font-extrabold uppercase border-b border-slate-300">
                    <tr>
                      <SortTh label="Fecha" sortKey="day" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} align="center" />
                      <SortTh label="Día semana" sortKey="dayType" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} align="center" />
                      <SortTh label="Evento / Act." sortKey="event" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} align="left" />
                      <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label="Venta ($)" sortKey="sales" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label="% Cumpl." sortKey="complianceDay" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label="Deuda / Colchón" sortKey="debtDay" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label={`Var. Venta ${prevYear}`} sortKey="varSalesYoY" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label="Conv. %" sortKey="conversion" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label="APF" sortKey="apf" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                      <SortTh label="PPF ($)" sortKey="ppf" sortCfg={dailyTrackingSort.sortCfg} onSort={dailyTrackingSort.toggleSort} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {dailyTrackingSort.sortedRows.map((d) => {
                      const compColor =
                        d.ppto <= 0
                          ? 'text-slate-500'
                          : d.complianceDay >= 100
                          ? 'text-[#059669]'
                          : d.complianceDay >= 92
                          ? 'text-amber-700'
                          : 'text-[#E11D48]';

                      const convDelta =
                        d.varConvPP !== null ? d.varConvPP : d.varConvVsMetaPP;
                      const convDeltaTag = d.varConvPP !== null ? 'LY' : 'meta';

                      const apfDelta =
                        d.varAPFYoY !== null ? d.varAPFYoY : d.varAPFVsMetaPct;
                      const apfDeltaTag = d.varAPFYoY !== null ? 'LY' : 'meta';

                      const ppfDelta =
                        d.varPPFYoY !== null ? d.varPPFYoY : d.varPPFVsMetaPct;
                      const ppfDeltaTag = d.varPPFYoY !== null ? 'LY' : 'meta';

                      return (
                        <tr
                          key={d.day}
                          className={`hover:bg-slate-50 ${
                            d.isHoliday ? 'bg-amber-50/35' : ''
                          }`}
                        >
                          <td className="py-2 px-3 text-center font-bold text-slate-950 whitespace-nowrap">
                            {d.dateStr}
                          </td>
                          <td
                            className={`py-2 px-2 text-center whitespace-nowrap ${
                              d.isHoliday
                                ? 'font-extrabold text-amber-900'
                                : 'text-slate-800'
                            }`}
                          >
                            {d.dayType}
                          </td>
                          <td className="py-2 px-2 text-slate-950 whitespace-nowrap">
                            {d.hasActivation && (
                              <span className="mr-1 px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 text-[9px] font-extrabold">
                                ACT
                              </span>
                            )}
                            {d.event}
                          </td>
                          <td className="py-2 px-2.5 text-right text-slate-800 whitespace-nowrap">
                            {fmtCOP(d.ppto)}
                          </td>
                          <td
                            className={`py-2 px-2.5 text-right font-extrabold whitespace-nowrap ${
                              d.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          >
                            {fmtCOP(d.sales)}
                          </td>
                          <td
                            className={`py-2 px-2.5 text-right font-extrabold whitespace-nowrap ${compColor}`}
                          >
                            {d.ppto > 0 ? fmtPct(d.complianceDay, 1) : '—'}
                          </td>
                          <td
                            className={`py-2 px-2.5 text-right font-bold whitespace-nowrap ${
                              d.ppto > 0 || d.sales !== 0
                                ? getSignedTextColor(d.debtDay)
                                : 'text-slate-400'
                            }`}
                          >
                            {d.ppto > 0 || d.sales !== 0 ? fmtCOP(d.debtDay) : '—'}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            {d.varSalesYoY !== null ? (
                              <div className="leading-tight">
                                <div
                                  className={`font-extrabold ${getSignedTextColor(
                                    d.varSalesYoY
                                  )}`}
                                >
                                  {fmtPct(d.varSalesYoY, 1, true)}
                                </div>
                                <div className="text-[10px] font-semibold text-slate-500">
                                  LY {fmtMillions(d.salesLY, 1)}
                                </div>
                              </div>
                            ) : d.sales !== 0 && analytics.isSingleNewStore ? (
                              <span className="inline-block px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-extrabold">
                                Nueva
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            {d.sensorTraffic > 0 ? (
                              <div className="leading-tight">
                                <div className="font-bold text-slate-950">
                                  {fmtPct(d.conversion, 1)}
                                </div>
                                {convDelta !== null && (
                                  <div
                                    className={`text-[10px] font-bold ${getSignedTextColor(
                                      convDelta
                                    )}`}
                                  >
                                    {formatSignedPP(convDelta)} {convDeltaTag}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">N/A</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            {d.tickets > 0 ? (
                              <div className="leading-tight">
                                <div className="font-bold text-slate-950">
                                  {fmtDec(d.apf, 2)}
                                </div>
                                {apfDelta !== null && (
                                  <div
                                    className={`text-[10px] font-bold ${getSignedTextColor(
                                      apfDelta
                                    )}`}
                                  >
                                    {fmtPct(apfDelta, 1, true)} {apfDeltaTag}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            {d.tickets > 0 ? (
                              <div className="leading-tight">
                                <div className="font-bold text-slate-950">
                                  {fmtCOP(d.ppf)}
                                </div>
                                {ppfDelta !== null && (
                                  <div
                                    className={`text-[10px] font-bold ${getSignedTextColor(
                                      ppfDelta
                                    )}`}
                                  >
                                    {fmtPct(ppfDelta, 1, true)} {ppfDeltaTag}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="sticky bottom-0 z-10 bg-[#0F172A] text-white font-extrabold border-t-2 border-slate-300">
                    <tr>
                      <td colSpan={3} className="py-2.5 px-3 text-left uppercase tracking-wide whitespace-nowrap">
                        TOTAL / ACUMULADO ({dailyTrackingSort.sortedRows.length} DÍAS)
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap text-slate-200">
                        {fmtCOP(analytics.cumPptoCutoff)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap text-white">
                        {fmtCOP(analytics.cumSalesCutoff)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right whitespace-nowrap ${
                          analytics.cumCompliance >= 100
                            ? 'text-emerald-300'
                            : analytics.cumCompliance >= 92
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }`}
                      >
                        {fmtPct(analytics.cumCompliance, 1)}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right whitespace-nowrap ${
                          analytics.cumDebt >= 0 ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {fmtCOP(analytics.cumDebt)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {analytics.isSingleNewStore ? (
                          <span className="text-sky-300 text-[10px]">Tienda Nueva</span>
                        ) : analytics.lySalesCutoff > 0 ? (
                          <div className="leading-tight">
                            <div
                              className={
                                analytics.varSalesYoY >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-300'
                              }
                            >
                              {fmtPct(analytics.varSalesYoY, 1, true)}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-300">
                              LY {fmtMillions(analytics.lySalesCutoff, 1)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {analytics.hasTrafficScope && analytics.cumConversion > 0 ? (
                          <div className="leading-tight">
                            <div>{fmtPct(analytics.cumConversion, 1)}</div>
                            <div
                              className={`text-[10px] font-bold ${
                                (analytics.lyConvCutoff > 0
                                  ? analytics.varConvPP
                                  : analytics.cumConversion - targetConvPct) >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-300'
                              }`}
                            >
                              {analytics.lyConvCutoff > 0
                                ? `${formatSignedPP(analytics.varConvPP)} LY`
                                : `${formatSignedPP(
                                    analytics.cumConversion - targetConvPct
                                  )} meta`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {analytics.cumTicketsCutoff > 0 ? (
                          <div className="leading-tight">
                            <div>{fmtDec(analytics.cumAPF, 2)}</div>
                            <div
                              className={`text-[10px] font-bold ${
                                (analytics.lyAPFCutoff > 0
                                  ? analytics.varAPFYoY
                                  : ((analytics.cumAPF - targetAPF) / targetAPF) * 100) >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-300'
                              }`}
                            >
                              {analytics.lyAPFCutoff > 0
                                ? `${fmtPct(analytics.varAPFYoY, 1, true)} LY`
                                : `${fmtPct(
                                    ((analytics.cumAPF - targetAPF) / targetAPF) * 100,
                                    1,
                                    true
                                  )} meta`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {analytics.cumTicketsCutoff > 0 ? (
                          <div className="leading-tight">
                            <div>{fmtCOP(analytics.cumPPF)}</div>
                            <div
                              className={`text-[10px] font-bold ${
                                (analytics.lyPPFCutoff > 0
                                  ? analytics.varPPFYoY
                                  : ((analytics.cumPPF - targetPPF) / targetPPF) * 100) >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-300'
                              }`}
                            >
                              {analytics.lyPPFCutoff > 0
                                ? `${fmtPct(analytics.varPPFYoY, 1, true)} LY`
                                : `${fmtPct(
                                    ((analytics.cumPPF - targetPPF) / targetPPF) * 100,
                                    1,
                                    true
                                  )} meta`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-slate-200/80 text-[#0F172A] px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>CORTE Y ACUMULADO ({dateRangeLabel} · {activeScopeLabel})</span>
                  <ExportImageButton
                    filename={`corte-acumulado-${activeScopeLabel}`}
                    variant="light"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <tbody className="divide-y divide-slate-200">
                      {[
                        { label: 'Ppto total del mes ($)', val: fmtCOP(analytics.monthPpto), cls: 'text-slate-950' },
                        { label: `Ppto rango (${dateRangeLabel}) ($)`, val: fmtCOP(analytics.cumPptoCutoff), cls: 'text-slate-950' },
                        { label: `Venta rango (${dateRangeLabel}) ($)`, val: fmtCOP(analytics.cumSalesCutoff), cls: analytics.cumSalesCutoff < 0 ? 'text-[#E11D48]' : 'text-slate-950' },
                        { label: '% Cumplimiento en rango', val: fmtPct(analytics.cumCompliance, 1), cls: 'text-slate-950' },
                        {
                          label: 'Deuda (−) / Colchón (+) en rango ($)',
                          val: fmtCOP(analytics.cumDebt),
                          cls: getSignedTextColor(analytics.cumDebt),
                        },
                        { label: 'Ppto del día final ($)', val: fmtCOP(analytics.cutoffRow?.ppto || 0), cls: 'text-slate-950' },
                        { label: 'Venta del día final ($)', val: fmtCOP(analytics.cutoffRow?.sales || 0), cls: (analytics.cutoffRow?.sales || 0) < 0 ? 'text-[#E11D48]' : 'text-slate-950' },
                        { label: 'Unidades en rango', val: fmtInt(analytics.cumUnitsCutoff), cls: 'text-slate-950' },
                        { label: 'Facturas en rango', val: fmtInt(analytics.cumTicketsCutoff), cls: 'text-slate-950' },
                        {
                          label: 'Tráfico en rango (Entradas)',
                          val:
                            analytics.cumTrafficCutoff > 0
                              ? fmtInt(analytics.cumTrafficCutoff)
                              : '0 (Sin tráfico cargado)',
                          cls: 'text-slate-950',
                        },
                        {
                          label: 'Conversión (%)',
                          val:
                            analytics.cumTrafficCutoff > 0
                              ? fmtPct(analytics.cumConversion, 2)
                              : 'N/A',
                          cls: 'text-slate-950',
                        },
                        { label: 'APF (Artículos por factura)', val: fmtDec(analytics.cumAPF, 2), cls: 'text-slate-950' },
                        { label: 'PPF (Promedio por factura)', val: fmtCOP(analytics.cumPPF), cls: 'text-slate-950' },
                        { label: 'PPA (Precio por artículo)', val: fmtCOP(analytics.cumPPA), cls: 'text-slate-950' },
                        {
                          label: 'Venta perdida (−) / A favor (+) (Neto Palancas)',
                          val: fmtCOP(analytics.impactAllThree),
                          cls: getSignedTextColor(analytics.impactAllThree),
                        },
                      ].map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2 px-3 sm:px-4 font-semibold text-slate-950">{row.label}</td>
                          <td className={`py-2 px-3 sm:px-4 text-right font-extrabold whitespace-nowrap ${row.cls}`}>
                            {row.val}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-slate-200/80 text-[#0F172A] px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>ESTE AÑO VS AÑO PASADO ({dateRangeLabel})</span>
                  <ExportImageButton
                    filename={`comparativo-anual-${activeScopeLabel}`}
                    variant="light"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-xs font-bold text-slate-950 border-b border-slate-200">
                        <th className="py-2 px-3 sm:px-4 text-left">Indicador</th>
                        <th className="py-2 px-2.5 text-right">Este Año</th>
                        <th className="py-2 px-2.5 text-right">Año Pasado</th>
                        <th className="py-2 px-3 sm:px-4 text-right">Var.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">
                          Venta ($)
                          {analytics.newStoresCount > 0 && !analytics.isSingleNewStore && (
                            <span className="block text-[10px] font-bold text-sky-700">
                              Var. comparables (excl. {analytics.newStoresCount} tienda{analytics.newStoresCount === 1 ? '' : 's'} nueva{analytics.newStoresCount === 1 ? '' : 's'})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(analytics.cumSalesCutoff)}</td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950 whitespace-nowrap">{fmtCOP(analytics.lySalesCutoff)}</td>
                        <td className={`py-2.5 px-3 sm:px-4 text-right font-extrabold whitespace-nowrap ${analytics.isSingleNewStore ? 'text-sky-800' : getSignedTextColor(analytics.varSalesYoY)}`}>
                          {analytics.isSingleNewStore ? 'Tienda Nueva' : analytics.lySalesCutoff > 0 ? fmtPct(analytics.varSalesYoY, 1, true) : '-'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">Unidades (#)</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950">{fmtInt(analytics.cumUnitsCutoff)}</td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950">{fmtInt(analytics.lyUnitsCutoff)}</td>
                        <td className={`py-2.5 px-3 sm:px-4 text-right font-extrabold ${getSignedTextColor(analytics.varUnitsYoY)}`}>{fmtPct(analytics.varUnitsYoY, 1, true)}</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">Facturas (#)</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950">{fmtInt(analytics.cumTicketsCutoff)}</td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950">{fmtInt(analytics.lyTicketsCutoff)}</td>
                        <td className={`py-2.5 px-3 sm:px-4 text-right font-extrabold ${getSignedTextColor(analytics.varTicketsYoY)}`}>{fmtPct(analytics.varTicketsYoY, 1, true)}</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">Tráfico (#)</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950">
                          {analytics.cumTrafficCutoff > 0 ? fmtInt(analytics.cumTrafficCutoff) : '0'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950">
                          {analytics.lyTrafficCutoff > 0 ? fmtInt(analytics.lyTrafficCutoff) : 'N/A'}
                        </td>
                        <td
                          className={`py-2.5 px-3 sm:px-4 text-right font-extrabold ${
                            analytics.lyTrafficCutoff > 0
                              ? getSignedTextColor(analytics.varTrafficYoY)
                              : 'text-slate-600'
                          }`}
                        >
                          {analytics.lyTrafficCutoff > 0 ? fmtPct(analytics.varTrafficYoY, 1, true) : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">Conversión (%)</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950">
                          {analytics.cumTrafficCutoff > 0 ? fmtPct(analytics.cumConversion, 1) : 'N/A'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950">
                          {analytics.lyConvCutoff > 0 ? fmtPct(analytics.lyConvCutoff, 1) : 'N/A'}
                        </td>
                        <td
                          className={`py-2.5 px-3 sm:px-4 text-right font-extrabold whitespace-nowrap ${
                            analytics.lyConvCutoff > 0
                              ? getSignedTextColor(analytics.varConvPP)
                              : 'text-slate-600'
                          }`}
                        >
                          {analytics.lyConvCutoff > 0
                            ? `${analytics.varConvPP > 0 ? '+' : ''}${fmtDec(analytics.varConvPP, 1)} pp`
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">APF</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950">{fmtDec(analytics.cumAPF, 2)}</td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950">{fmtDec(analytics.lyAPFCutoff, 2)}</td>
                        <td className={`py-2.5 px-3 sm:px-4 text-right font-extrabold ${getSignedTextColor(analytics.varAPFYoY)}`}>{fmtPct(analytics.varAPFYoY, 1, true)}</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">PPF ($)</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(analytics.cumPPF)}</td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950 whitespace-nowrap">{fmtCOP(analytics.lyPPFCutoff)}</td>
                        <td className={`py-2.5 px-3 sm:px-4 text-right font-extrabold ${getSignedTextColor(analytics.varPPFYoY)}`}>{fmtPct(analytics.varPPFYoY, 1, true)}</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 sm:px-4 font-semibold text-slate-950">PPA ($)</td>
                        <td className="py-2.5 px-2.5 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(analytics.cumPPA)}</td>
                        <td className="py-2.5 px-2.5 text-right text-slate-950 whitespace-nowrap">{fmtCOP(analytics.lyPPACutoff)}</td>
                        <td className={`py-2.5 px-3 sm:px-4 text-right font-extrabold ${getSignedTextColor(analytics.varPPAYoY)}`}>{fmtPct(analytics.varPPAYoY, 1, true)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>RESUMEN POR SEMANA ({dateRangeLabel})</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-normal text-sky-300 hidden sm:inline">Cierre en domingo</span>
                    <ExportImageButton
                      filename={`resumen-semanal-${activeScopeLabel}`}
                      variant="dark"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-950 font-bold border-b border-slate-200">
                        <SortTh label="Semana" sortKey="label" sortCfg={weeklySort.sortCfg} onSort={weeklySort.toggleSort} align="left" />
                        <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={weeklySort.sortCfg} onSort={weeklySort.toggleSort} />
                        <SortTh label="Venta ($)" sortKey="sales" sortCfg={weeklySort.sortCfg} onSort={weeklySort.toggleSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortCfg={weeklySort.sortCfg} onSort={weeklySort.toggleSort} />
                        <SortTh label="Deuda/Colchón" sortKey="debt" sortCfg={weeklySort.sortCfg} onSort={weeklySort.toggleSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {weeklySort.sortedRows.map((w) => (
                        <tr key={w.week} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-bold text-slate-950 whitespace-nowrap">{w.label}</td>
                          <td className="py-2 px-3 text-right text-slate-950 whitespace-nowrap">{fmtCOP(w.ppto)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(w.sales)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-950">{fmtPct(w.compliance, 1)}</td>
                          <td className={`py-2 px-3 text-right font-bold whitespace-nowrap ${getSignedTextColor(w.debt)}`}>
                            {fmtCOP(w.debt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>RESUMEN POR ACTIVACIÓN / EVENTO ({dateRangeLabel})</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-normal text-sky-300 hidden sm:inline">Clic para ordenar</span>
                    <ExportImageButton
                      filename={`resumen-activaciones-${activeScopeLabel}`}
                      variant="dark"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-950 font-bold border-b border-slate-200">
                        <SortTh label="Activación / Evento" sortKey="event" sortCfg={eventSort.sortCfg} onSort={eventSort.toggleSort} align="left" />
                        <SortTh label="Días" sortKey="daysCount" sortCfg={eventSort.sortCfg} onSort={eventSort.toggleSort} align="center" />
                        <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={eventSort.sortCfg} onSort={eventSort.toggleSort} />
                        <SortTh label="Venta ($)" sortKey="sales" sortCfg={eventSort.sortCfg} onSort={eventSort.toggleSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortCfg={eventSort.sortCfg} onSort={eventSort.toggleSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {eventSort.sortedRows.map((ev, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-semibold text-slate-950 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              {ev.isActivation && (
                                <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 text-[10px] font-extrabold">
                                  ACT
                                </span>
                              )}
                              <span>{ev.event}</span>
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center text-slate-950">{ev.daysCount}</td>
                          <td className="py-2 px-3 text-right text-slate-950 whitespace-nowrap">{fmtCOP(ev.ppto)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(ev.sales)}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-950 whitespace-nowrap">
                            {fmtPct(ev.compliance, 1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>RESUMEN POR QUINCENA ({dateRangeLabel})</span>
                  <ExportImageButton
                    filename={`resumen-quincenas-${activeScopeLabel}`}
                    variant="dark"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-950 font-bold border-b border-slate-200">
                        <SortTh label="Quincena" sortKey="label" sortCfg={quincenaSort.sortCfg} onSort={quincenaSort.toggleSort} align="left" />
                        <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={quincenaSort.sortCfg} onSort={quincenaSort.toggleSort} />
                        <SortTh label="Venta ($)" sortKey="sales" sortCfg={quincenaSort.sortCfg} onSort={quincenaSort.toggleSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortCfg={quincenaSort.sortCfg} onSort={quincenaSort.toggleSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {quincenaSort.sortedRows.map((q, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-950 whitespace-nowrap">{q.label}</td>
                          <td className="py-2.5 px-3 text-right text-slate-950 whitespace-nowrap">{fmtCOP(q.ppto)}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(q.sales)}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-950">{fmtPct(q.compliance, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div
                data-export-card="1"
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>RESUMEN POR DÍA DE LA SEMANA ({dateRangeLabel})</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-normal text-sky-300 hidden sm:inline">Festivos Colombia</span>
                    <ExportImageButton
                      filename={`resumen-dia-semana-${activeScopeLabel}`}
                      variant="dark"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-950 font-bold border-b border-slate-200">
                        <SortTh label="Día de la semana" sortKey="dayType" sortCfg={dayTypeSort.sortCfg} onSort={dayTypeSort.toggleSort} align="left" />
                        <SortTh label="Días" sortKey="count" sortCfg={dayTypeSort.sortCfg} onSort={dayTypeSort.toggleSort} align="center" />
                        <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={dayTypeSort.sortCfg} onSort={dayTypeSort.toggleSort} />
                        <SortTh label="Venta ($)" sortKey="sales" sortCfg={dayTypeSort.sortCfg} onSort={dayTypeSort.toggleSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortCfg={dayTypeSort.sortCfg} onSort={dayTypeSort.toggleSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {dayTypeSort.sortedRows.map((dt, i) => (
                        <tr
                          key={i}
                          className={`hover:bg-slate-50 ${
                            dt.isHoliday ? 'bg-amber-50/60' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 font-bold text-slate-950 whitespace-nowrap">
                            {dt.isHoliday ? (
                              <span className="inline-flex items-center gap-1.5 text-amber-950">
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                                <span>{dt.dayType}</span>
                              </span>
                            ) : (
                              dt.dayType
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-950">{dt.count}</td>
                          <td className="py-2.5 px-3 text-right text-slate-950 whitespace-nowrap">{fmtCOP(dt.ppto)}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(dt.sales)}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-950">{fmtPct(dt.compliance, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
    </>
  );
}
