import React from 'react';
import {
  fmtCOP,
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

export default function PerdidaTab() {
  const {
    daysCount,
    effectiveCutoffDay,
    handleCutoffDayChange,
    analytics,
    dateRangeLabel,
    activeScopeLabel,
    activeStoreTitleSuffix,
    leversDetailSort,
    dailyLostSort,
    config,
    setConfig,
    isAdminUnlocked,
  } = useDashboard();

  return (
    <>
          <div className="space-y-4 sm:space-y-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs">
              <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-lg font-extrabold uppercase">
                    VENTA PERDIDA (−) / A FAVOR (+) REAL · PALANCAS COMERCIALES
                    {activeStoreTitleSuffix}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5">
                    Conversión calculada únicamente sobre días/tiendas con Entradas &gt; 0. APF y PPF aplican al 100% de las tiendas.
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
              <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="bg-slate-200/80 text-[#0F172A] px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between">
                  <span>KPIs DESEADOS</span>
                  {!isAdminUnlocked && (
                    <span className="text-[10px] font-bold text-amber-800">Solo lectura</span>
                  )}
                </div>
                <div className="p-4 space-y-4 text-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      Conversión deseada (% · Tiendas con sensor)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      readOnly={!isAdminUnlocked}
                      value={config.targetConversion}
                      onChange={(e) => {
                        if (!isAdminUnlocked) return;
                        setConfig({ ...config, targetConversion: Number(e.target.value) || 0 });
                      }}
                      className="w-full px-3 py-2 bg-sky-50/60 border border-sky-200 rounded-lg font-extrabold text-slate-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-rose-900 mb-1">
                      Conversión máxima real justificada (% · tope validación)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="100"
                      readOnly={!isAdminUnlocked}
                      value={config.maxValidConversion ?? 30}
                      onChange={(e) => {
                        if (!isAdminUnlocked) return;
                        const val = Number(e.target.value);
                        setConfig({
                          ...config,
                          maxValidConversion: Number.isFinite(val) && val > 0 ? val : 30,
                        });
                      }}
                      className="w-full px-3 py-2 bg-rose-50/60 border border-rose-200 rounded-lg font-extrabold text-slate-950"
                    />
                    <p className="text-[10.5px] text-slate-600 mt-1">
                      Datos de tráfico que superen este tope se excluyen de conversión y quedan en rojo para validar.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      APF deseado (Artículos por factura)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      readOnly={!isAdminUnlocked}
                      value={config.targetAPF}
                      onChange={(e) => {
                        if (!isAdminUnlocked) return;
                        setConfig({ ...config, targetAPF: Number(e.target.value) || 0 });
                      }}
                      className="w-full px-3 py-2 bg-sky-50/60 border border-sky-200 rounded-lg font-extrabold text-slate-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      PPF deseado ($ Promedio por factura)
                    </label>
                    <input
                      type="number"
                      step="1000"
                      min="0"
                      readOnly={!isAdminUnlocked}
                      value={config.targetPPF}
                      onChange={(e) => {
                        if (!isAdminUnlocked) return;
                        setConfig({ ...config, targetPPF: Number(e.target.value) || 0 });
                      }}
                      className="w-full px-3 py-2 bg-sky-50/60 border border-sky-200 rounded-lg font-extrabold text-slate-950"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-950">
                      PPA deseado (PPF / APF):
                    </span>
                    <span className="text-sm font-black text-slate-950">
                      {fmtCOP(analytics.ppaTarget)}
                    </span>
                  </div>
                </div>
              </div>

              <div
                data-export-card="1"
                className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="bg-slate-200/80 text-[#0F172A] px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between gap-2">
                  <span>VENTA PERDIDA (−) / A FAVOR (+) REAL · ({dateRangeLabel})</span>
                  <ExportImageButton
                    filename={`palancas-venta-perdida-${activeScopeLabel}`}
                    variant="light"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-950 font-bold border-b border-slate-200">
                        <SortTh label="Palanca / Escenario" sortKey="name" sortCfg={leversDetailSort.sortCfg} onSort={leversDetailSort.toggleSort} align="left" />
                        <SortTh label="Real Actual" sortKey="actual" sortCfg={leversDetailSort.sortCfg} onSort={leversDetailSort.toggleSort} />
                        <SortTh label="Deseado" sortKey="target" sortCfg={leversDetailSort.sortCfg} onSort={leversDetailSort.toggleSort} />
                        <SortTh label="Venta Simulada ($)" sortKey="simulatedSales" sortCfg={leversDetailSort.sortCfg} onSort={leversDetailSort.toggleSort} />
                        <SortTh label="Venta Perdida / A Favor ($)" sortKey="impact" sortCfg={leversDetailSort.sortCfg} onSort={leversDetailSort.toggleSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {leversDetailSort.sortedRows.map((lev) => (
                        <tr key={lev.key}>
                          <td className="py-3 px-4 font-bold text-slate-950 whitespace-nowrap">{lev.name} a la meta</td>
                          <td className="py-3 px-3 text-right text-slate-950 whitespace-nowrap">
                            {lev.notApplicable
                              ? 'N/A'
                              : lev.key === 'conv'
                              ? fmtPct(lev.actual, 1)
                              : lev.key === 'apf'
                              ? fmtDec(lev.actual, 2)
                              : fmtCOP(lev.actual)}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-950 whitespace-nowrap">
                            {lev.key === 'conv'
                              ? fmtPct(lev.target, 1)
                              : lev.key === 'apf'
                              ? fmtDec(lev.target, 2)
                              : fmtCOP(lev.target)}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-950 whitespace-nowrap">
                            {lev.notApplicable ? '-' : fmtCOP(lev.simulatedSales)}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-extrabold whitespace-nowrap ${
                              lev.notApplicable
                                ? 'text-slate-600'
                                : getSignedTextColor(lev.impact)
                            }`}
                          >
                            {lev.notApplicable ? 'N/A (Sin tráfico)' : fmtCOP(lev.impact)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-950 whitespace-nowrap">
                          Efecto PPA (Precio promedio por artículo)
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(analytics.cumPPA)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(analytics.ppaTarget)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-950 whitespace-nowrap">
                          {fmtCOP(analytics.cumSalesCutoff - analytics.impactPPA)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-bold whitespace-nowrap ${getSignedTextColor(
                            analytics.impactPPA
                          )}`}
                        >
                          {fmtCOP(analytics.impactPPA)}
                        </td>
                      </tr>
                      <tr className="bg-[#0F172A] text-white font-extrabold">
                        <td className="py-3 px-4 whitespace-nowrap">Neto Palancas Activas a la Meta</td>
                        <td className="py-3 px-3 text-right">-</td>
                        <td className="py-3 px-3 text-right">-</td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {fmtCOP(analytics.cumSalesCutoff - analytics.impactAllThree)}
                        </td>
                        <td className="py-3 px-4 text-right text-sky-300 whitespace-nowrap">
                          {fmtCOP(analytics.impactAllThree)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div
              data-export-card="1"
              className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
            >
              <div className="bg-[#0F172A] text-white px-4 py-2.5 font-extrabold text-xs uppercase flex flex-wrap items-center justify-between gap-2">
                <span>
                  DETALLE DIARIO DE VENTA PERDIDA REAL ({dailyLostSort.sortedRows.length} DÍAS · {dateRangeLabel})
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-normal text-sky-300 hidden sm:inline">Clic para ordenar</span>
                  <ExportImageButton
                    filename={`detalle-diario-venta-perdida-${activeScopeLabel}`}
                    variant="dark"
                  />
                </div>
              </div>
              <div className="overflow-x-auto max-h-[520px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-950 font-extrabold uppercase border-b border-slate-300">
                    <tr>
                      <SortTh label="Fecha" sortKey="day" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} align="center" />
                      <SortTh label="Día semana" sortKey="dayType" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} align="center" />
                      <SortTh label="Evento" sortKey="event" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} align="left" />
                      <SortTh label="Venta ($)" sortKey="sales" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="Conv. %" sortKey="conversion" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="APF" sortKey="apf" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="PPF ($)" sortKey="ppf" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="Impacto Conv." sortKey="lostConv" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="Impacto APF" sortKey="lostAPF" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="Impacto PPF" sortKey="lostPPF" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                      <SortTh label="Neto Palancas" sortKey="lostAllThree" sortCfg={dailyLostSort.sortCfg} onSort={dailyLostSort.toggleSort} />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {dailyLostSort.sortedRows.map((d) => (
                      <tr key={d.day} className="hover:bg-slate-50">
                        <td className="py-2 px-3 text-center font-bold text-slate-950 whitespace-nowrap">{d.dateStr}</td>
                        <td
                          className={`py-2 px-2 text-center whitespace-nowrap ${
                            d.isHoliday ? 'font-extrabold text-amber-900' : 'text-slate-950'
                          }`}
                        >
                          {d.dayType}
                        </td>
                        <td className="py-2 px-2 text-slate-950 whitespace-nowrap">
                          {d.hasActivation && (
                            <span className="mr-1 px-1 py-0.5 rounded bg-teal-100 text-teal-900 text-[9px] font-extrabold">
                              ACT
                            </span>
                          )}
                          {d.event}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-slate-950 whitespace-nowrap">{fmtCOP(d.sales)}</td>
                        <td className="py-2 px-2 text-right text-slate-950">
                          {d.sensorTraffic > 0 ? fmtPct(d.conversion, 1) : 'N/A'}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-950">{fmtDec(d.apf, 2)}</td>
                        <td className="py-2 px-3 text-right text-slate-950 whitespace-nowrap">{fmtCOP(d.ppf)}</td>
                        <td
                          className={`py-2 px-3 text-right font-bold whitespace-nowrap ${
                            d.hasData && d.sensorTraffic > 0
                              ? getSignedTextColor(d.lostConv)
                              : 'text-slate-950'
                          }`}
                        >
                          {d.hasData && d.sensorTraffic > 0 ? fmtCOP(d.lostConv) : '-'}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-bold whitespace-nowrap ${
                            d.hasData ? getSignedTextColor(d.lostAPF) : 'text-slate-950'
                          }`}
                        >
                          {d.hasData ? fmtCOP(d.lostAPF) : '-'}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-bold whitespace-nowrap ${
                            d.hasData ? getSignedTextColor(d.lostPPF) : 'text-slate-950'
                          }`}
                        >
                          {d.hasData ? fmtCOP(d.lostPPF) : '-'}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-extrabold whitespace-nowrap ${
                            d.hasData ? getSignedTextColor(d.lostAllThree) : 'text-slate-950'
                          }`}
                        >
                          {d.hasData ? fmtCOP(d.lostAllThree) : '-'}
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
