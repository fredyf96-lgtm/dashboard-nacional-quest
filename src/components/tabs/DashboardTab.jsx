import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
  LabelList,
} from 'recharts';
import {
  getDayMetadata,
  fmtCOP,
  fmtMillions,
  fmtThousandsK,
  fmtPct,
  fmtDec,
  fmtInt,
} from '../../data';
import {
  ChartReplayButton,
  computeRankingReplayData,
} from '../../ChartReplayControl';
import {
  getSignedTextColor,
  getSignedDomain,
  createSignedBarLabelRenderer,
  createStoreAxisTick,
  createEventAxisTick,
  MODERN_TOOLTIP_STYLE,
} from '../../utils/chartHelpers';
import SortTh from '../../components/common/SortTh';
import ScopeFilterBar from '../../components/layout/ScopeFilterBar';
import ActivationComparisonCard from '../common/ActivationComparisonCard';
import ExportImageButton from '../common/ExportImageButton';
import { useDashboard } from '../../context/DashboardContext';

export default function DashboardTab() {
  const {
    isMobile,
    daysCount,
    activeMonthName,
    activeMonthShort,
    effectiveCutoffDay,
    effectiveStartDay,
    handleCutoffDayChange,
    analytics,
    nationalAnalytics,
    isScopeFiltered,
    canalFilter,
    setCanalFilter,
    isGroupedByLeader,
    startDateFormatted,
    cutoffDateFormatted,
    dateRangeLabel,
    activeStoreTitleSuffix,
    activeScopeLabel,
    semaforoSort,
    salesReplay,
    convReplay,
    apfReplay,
    ppfReplay,
    yoyReplay,
    rankingReplay,
    salesChartPlotData,
    salesYDomain,
    convChartPlotData,
    convYDomain,
    apfChartPlotData,
    apfYDomain,
    ppfChartPlotData,
    ppfYDomain,
    yoyChartPlotData,
    yoyYDomain,
    config,
    records,
    eventsMap,
    setActiveTab,
    rankingIndicator,
    setRankingIndicator,
  } = useDashboard();

  const showCountryRef = Boolean(isScopeFiltered && nationalAnalytics);
  const nat = nationalAnalytics;

  const formatSignedDiff = (val, suffix = '', decimals = 1) => {
    if (val === null || val === undefined || !Number.isFinite(val)) return null;
    const sign = val > 0 ? '+' : '';
    const formatted = Math.abs(val).toFixed(decimals).replace('.', ',');
    return `${val < 0 ? '-' : sign}${formatted}${suffix}`;
  };

  const getDiffColorClass = (val) => {
    if (val === null || val === undefined || !Number.isFinite(val)) return 'text-slate-500';
    if (val > 0.05) return 'text-[#059669]';
    if (val < -0.05) return 'text-[#E11D48]';
    return 'text-slate-500';
  };

  const channelsList = analytics.channelsSummary || [];
  const nationalChannelByCode = React.useMemo(() => {
    const map = {};
    (nationalAnalytics?.channelsSummary || []).forEach((ch) => {
      map[ch.canal] = ch;
    });
    return map;
  }, [nationalAnalytics]);

  const channelGridClass =
    channelsList.length <= 1
      ? 'grid-cols-1'
      : channelsList.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : channelsList.length === 3
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  const getChannelBadgeStyle = (code) => {
    if (code === 'Q') return 'bg-[#0F172A] text-white border-[#0F172A]';
    if (code === 'FQ') return 'bg-[#0D9488] text-white border-[#0D9488]';
    if (code === 'QST') return 'bg-[#4F46E5] text-white border-[#4F46E5]';
    if (code === 'FT') return 'bg-amber-600 text-white border-amber-600';
    return 'bg-slate-700 text-white border-slate-700';
  };

  return (
    <>
          <div className="space-y-4 sm:space-y-5">
            <div className="rounded-xl overflow-hidden shadow-sm border border-slate-200 bg-white">
              <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3">
                <h1 className="text-sm sm:text-2xl font-extrabold tracking-wide uppercase">
                  DASHBOARD EJECUTIVO · {config.zoneCode}
                  {activeStoreTitleSuffix}
                </h1>
              </div>

              <div className="bg-[#1E293B] text-slate-100 px-4 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="font-medium tracking-wide">
                  <span className="font-bold text-white">
                    {activeMonthName} {config.year}
                  </span>{' '}
                  · Alcance: <span className="font-semibold text-white">{activeScopeLabel}</span> ·
                  Rango: <span className="font-bold text-sky-300">{dateRangeLabel}</span>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="cutoff-select" className="text-xs font-semibold text-slate-200">
                    Hasta:
                  </label>
                  <select
                    id="cutoff-select"
                    value={effectiveCutoffDay}
                    onChange={(e) => handleCutoffDayChange(e.target.value)}
                    className="bg-white text-slate-950 font-bold text-xs px-2 py-1 rounded border border-slate-300 focus:outline-none cursor-pointer"
                  >
                    {Array.from({ length: daysCount }, (_, i) => {
                      const d = i + 1;
                      const meta = getDayMetadata(
                        d,
                        config.year,
                        config.monthNum,
                        config.holidays,
                        eventsMap
                      );
                      return (
                        <option key={d} value={d}>
                          {meta.dateStr} ({meta.dayType})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div
                className={`px-4 sm:px-5 py-1.5 text-[11px] sm:text-xs font-bold flex flex-wrap items-center justify-between gap-1 border-b border-slate-200 ${
                  analytics.warnings.length === 0
                    ? 'bg-emerald-50 text-[#059669]'
                    : 'bg-rose-50 text-[#E11D48]'
                }`}
              >
                <span>
                  {analytics.warnings.length === 0
                    ? `Controles: OK (${analytics.activeStores.length} tiendas · Conversión calculada solo sobre PDV con entradas > 0)`
                    : `Controles: ${analytics.warnings.length} alerta(s) de captura`}
                </span>
                <span className="text-[10.5px] sm:text-[11px] font-semibold text-slate-950">
                  Vista: {startDateFormatted} al {cutoffDateFormatted}
                </span>
              </div>

              <ScopeFilterBar />
            </div>

            <ActivationComparisonCard />

            {/* BLOQUE EJECUTIVO DE 12 TARJETAS KPI (EXPORTABLE COMO IMAGEN) */}
            <div data-export-card="1" className="space-y-2.5 sm:space-y-3">
              <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="truncate">
                    INDICADORES EJECUTIVOS · {activeScopeLabel} ({dateRangeLabel})
                  </span>
                  {showCountryRef && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-slate-600 border border-slate-300 normal-case tracking-normal">
                      vs País ({nat.activeStores.length} tdas)
                    </span>
                  )}
                </div>
                <ExportImageButton
                  filename={`kpis-ejecutivos-${activeScopeLabel}`}
                  variant="light"
                />
              </div>

              {/* BLOQUE 1 DE 6 KPI CARDS */}
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 sm:gap-3">
                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      PPTO RANGO
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {fmtMillions(analytics.cumPptoCutoff, 1)}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium">
                      Mes:{' '}
                      <span className="font-bold text-slate-950">
                        {fmtMillions(analytics.monthPpto, 1)}
                      </span>
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País: <strong className="text-slate-700">{fmtMillions(nat.cumPptoCutoff, 1)}</strong>
                      </span>
                      {nat.cumPptoCutoff > 0 && (
                        <span className="font-bold text-slate-600 shrink-0">
                          {fmtPct((analytics.cumPptoCutoff / nat.cumPptoCutoff) * 100, 1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      VENTA RANGO
                    </div>
                    <div
                      className={`text-lg sm:text-2xl font-black mt-1 ${
                        analytics.cumSalesCutoff < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                      }`}
                    >
                      {fmtMillions(analytics.cumSalesCutoff, 1)}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium">
                      Día corte:{' '}
                      <span
                        className={`font-bold ${
                          (analytics.cutoffRow?.sales || 0) < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                        }`}
                      >
                        {fmtMillions(analytics.cutoffRow?.sales || 0, 2)}
                      </span>
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País: <strong className="text-slate-700">{fmtMillions(nat.cumSalesCutoff, 1)}</strong>
                      </span>
                      {nat.cumSalesCutoff > 0 && (
                        <span className="font-bold text-slate-600 shrink-0">
                          {fmtPct((analytics.cumSalesCutoff / nat.cumSalesCutoff) * 100, 1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      % CUMPLIMIENTO
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {fmtPct(analytics.cumCompliance, 1)}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium">
                      Del día:{' '}
                      <span className="font-bold text-slate-950">
                        {fmtPct(analytics.cutoffRow?.complianceDay || 0, 1)}
                      </span>
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span>
                        País: <strong className="text-slate-700">{fmtPct(nat.cumCompliance, 1)}</strong>
                      </span>
                      <span
                        className={`font-extrabold shrink-0 ${getDiffColorClass(
                          analytics.cumCompliance - nat.cumCompliance
                        )}`}
                      >
                        {formatSignedDiff(analytics.cumCompliance - nat.cumCompliance, ' pp', 1)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      DEUDA / COLCHÓN
                    </div>
                    <div
                      className={`text-lg sm:text-2xl font-black mt-1 ${getSignedTextColor(
                        analytics.cumDebt
                      )}`}
                    >
                      {fmtMillions(analytics.cumDebt, 1, true)}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium">
                      Día:{' '}
                      <span
                        className={`font-bold ${getSignedTextColor(analytics.cutoffRow?.debtDay || 0)}`}
                      >
                        {fmtMillions(analytics.cutoffRow?.debtDay || 0, 1, true)}
                      </span>
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className={getSignedTextColor(nat.cumDebt)}>
                          {fmtMillions(nat.cumDebt, 1, true)}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      VENTA PERDIDA REAL
                    </div>
                    <div
                      className={`text-lg sm:text-2xl font-black mt-1 ${getSignedTextColor(
                        analytics.impactAllThree
                      )}`}
                    >
                      {fmtMillions(analytics.impactAllThree, 1, true)}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium truncate">
                      {analytics.hasTrafficScope
                        ? 'Neto Conv. + APF + PPF'
                        : 'Neto APF + PPF'}
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className={getSignedTextColor(nat.impactAllThree)}>
                          {fmtMillions(nat.impactAllThree, 1, true)}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      MAYOR PALANCA
                    </div>
                    <div
                      className={`text-base sm:text-2xl font-black mt-1 truncate ${
                        analytics.topLosingLever ? 'text-[#E11D48]' : 'text-slate-950'
                      }`}
                    >
                      {analytics.topLosingLever ? analytics.topLosingLever.name : 'En meta'}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium truncate">
                      {analytics.topLosingLever ? (
                        <strong className="text-[#E11D48]">
                          {fmtMillions(analytics.topLosingLever.impact, 1)}
                        </strong>
                      ) : (
                        'Sin pérdida'
                      )}
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className="text-slate-700">
                          {nat.topLosingLever ? nat.topLosingLever.name : 'En meta'}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* BLOQUE 2 DE 6 KPI CARDS */}
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 sm:gap-3">
                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      CONVERSIÓN (SENSOR)
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {analytics.cumTrafficCutoff > 0
                        ? fmtPct(analytics.cumConversion, 1)
                        : 'N/A'}
                    </div>
                    <div className="text-[11px] sm:text-xs mt-1 font-semibold truncate">
                      {analytics.cumTrafficCutoff > 0 && analytics.cumTicketsCutoff > 0 ? (
                        <span className={getSignedTextColor(analytics.impactConv)}>
                          {analytics.impactConv < 0 ? '▼ ' : '▲ '}
                          {fmtMillions(analytics.impactConv, 2, true)}
                        </span>
                      ) : (
                        <span className="text-slate-600">
                          Meta: {fmtPct(config.targetConversion, 1)}
                        </span>
                      )}
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span>
                        País:{' '}
                        <strong className="text-slate-700">
                          {nat.cumTrafficCutoff > 0 ? fmtPct(nat.cumConversion, 1) : 'N/A'}
                        </strong>
                      </span>
                      {analytics.cumTrafficCutoff > 0 && nat.cumTrafficCutoff > 0 && (
                        <span
                          className={`font-extrabold shrink-0 ${getDiffColorClass(
                            analytics.cumConversion - nat.cumConversion
                          )}`}
                        >
                          {formatSignedDiff(analytics.cumConversion - nat.cumConversion, ' pp', 1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      APF (ART./FACT.)
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {fmtDec(analytics.cumAPF, 2)}
                    </div>
                    <div className="text-[11px] sm:text-xs mt-1 font-semibold truncate">
                      {analytics.cumTicketsCutoff > 0 && analytics.cumUnitsCutoff !== 0 ? (
                        <span className={getSignedTextColor(analytics.impactAPF)}>
                          {analytics.impactAPF < 0 ? '▼ ' : '▲ '}
                          {fmtMillions(analytics.impactAPF, 2, true)}
                        </span>
                      ) : (
                        <span className="text-slate-950">Meta: {fmtDec(config.targetAPF, 2)}</span>
                      )}
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span>
                        País: <strong className="text-slate-700">{fmtDec(nat.cumAPF, 2)}</strong>
                      </span>
                      {analytics.cumTicketsCutoff > 0 && nat.cumTicketsCutoff > 0 && (
                        <span
                          className={`font-extrabold shrink-0 ${getDiffColorClass(
                            analytics.cumAPF - nat.cumAPF
                          )}`}
                        >
                          {formatSignedDiff(analytics.cumAPF - nat.cumAPF, '', 2)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      PPF (TICKET PROM.)
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {analytics.cumTicketsCutoff > 0 ? fmtCOP(analytics.cumPPF) : '-'}
                    </div>
                    <div className="text-[11px] sm:text-xs mt-1 font-semibold truncate">
                      {analytics.cumTicketsCutoff > 0 && analytics.cumSalesCutoff !== 0 ? (
                        <span className={getSignedTextColor(analytics.impactPPF)}>
                          {analytics.impactPPF < 0 ? '▼ ' : '▲ '}
                          {fmtMillions(analytics.impactPPF, 2, true)}
                        </span>
                      ) : (
                        <span className="text-slate-950">Meta: {fmtCOP(config.targetPPF)}</span>
                      )}
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className="text-slate-700">
                          {nat.cumTicketsCutoff > 0 ? fmtThousandsK(nat.cumPPF) : '-'}
                        </strong>
                      </span>
                      {analytics.cumTicketsCutoff > 0 && nat.cumPPF > 0 && (
                        <span
                          className={`font-extrabold shrink-0 ${getDiffColorClass(
                            ((analytics.cumPPF - nat.cumPPF) / nat.cumPPF) * 100
                          )}`}
                        >
                          {formatSignedDiff(
                            ((analytics.cumPPF - nat.cumPPF) / nat.cumPPF) * 100,
                            '%',
                            1
                          )}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      PPA (PRECIO/ART.)
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {analytics.cumUnitsCutoff > 0 ? fmtCOP(analytics.cumPPA) : '-'}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium">
                      Meta:{' '}
                      <span className="font-bold text-slate-950">
                        {fmtThousandsK(analytics.ppaTarget)}
                      </span>
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className="text-slate-700">
                          {nat.cumUnitsCutoff > 0 ? fmtThousandsK(nat.cumPPA) : '-'}
                        </strong>
                      </span>
                      {analytics.cumUnitsCutoff > 0 && nat.cumPPA > 0 && (
                        <span
                          className={`font-extrabold shrink-0 ${getDiffColorClass(
                            ((analytics.cumPPA - nat.cumPPA) / nat.cumPPA) * 100
                          )}`}
                        >
                          {formatSignedDiff(
                            ((analytics.cumPPA - nat.cumPPA) / nat.cumPPA) * 100,
                            '%',
                            1
                          )}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      TRÁFICO RANGO
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {analytics.cumTrafficCutoff > 0
                        ? fmtInt(analytics.cumTrafficCutoff, true)
                        : '0'}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium truncate">
                      Entradas cargadas
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className="text-slate-700">
                          {fmtInt(nat.cumTrafficCutoff, true)}
                        </strong>
                      </span>
                      {nat.cumTrafficCutoff > 0 && (
                        <span className="font-bold text-slate-600 shrink-0">
                          {fmtPct((analytics.cumTrafficCutoff / nat.cumTrafficCutoff) * 100, 1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                      FACTURAS RANGO
                    </div>
                    <div className="text-lg sm:text-2xl font-black text-slate-950 mt-1">
                      {fmtInt(analytics.cumTicketsCutoff, true)}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-950 mt-1 font-medium">
                      Unds:{' '}
                      <span className="font-bold text-slate-950">
                        {fmtInt(analytics.cumUnitsCutoff, true)}
                      </span>
                    </div>
                  </div>
                  {showCountryRef && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span className="truncate">
                        País:{' '}
                        <strong className="text-slate-700">
                          {fmtInt(nat.cumTicketsCutoff, true)}
                        </strong>
                      </span>
                      {nat.cumTicketsCutoff > 0 && (
                        <span className="font-bold text-slate-600 shrink-0">
                          {fmtPct((analytics.cumTicketsCutoff / nat.cumTicketsCutoff) * 100, 1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RESUMEN DINÁMICO POR CANAL (SOLO MUESTRA LOS CANALES PRESENTES EN EL FILTRO ACTIVO) */}
            {channelsList.length > 0 && (
              <div data-export-card="1" className="space-y-2.5">
                <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="truncate">
                      RESUMEN POR CANAL · {activeScopeLabel} ({channelsList.map((c) => c.canal).join(' · ')})
                    </span>
                    {canalFilter !== 'ALL' && (
                      <button
                        type="button"
                        data-export-ignore="1"
                        onClick={() => setCanalFilter('ALL')}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#0284C7] border border-sky-300 hover:bg-sky-50 normal-case tracking-normal cursor-pointer"
                      >
                        Ver todos los canales
                      </button>
                    )}
                  </div>
                  <ExportImageButton
                    filename={`resumen-canal-${activeScopeLabel}`}
                    variant="light"
                  />
                </div>

                <div className={`grid gap-2.5 sm:gap-3 ${channelGridClass}`}>
                  {channelsList.map((ch) => {
                    const natCh = showCountryRef ? nationalChannelByCode[ch.canal] : null;
                    const isActiveCanal = canalFilter === ch.canal;
                    return (
                      <div
                        key={ch.canal}
                        onClick={() =>
                          setCanalFilter(isActiveCanal ? 'ALL' : ch.canal)
                        }
                        title={
                          isActiveCanal
                            ? 'Clic para quitar filtro de canal'
                            : `Clic para filtrar solo canal ${ch.canal}`
                        }
                        className={`bg-white rounded-xl p-3.5 border shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                          isActiveCanal
                            ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25'
                            : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                        }`}
                      >
                        <div>
                          {/* Cabecera canal */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-black border shrink-0 ${getChannelBadgeStyle(
                                  ch.canal
                                )}`}
                              >
                                {ch.canal}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-slate-950 truncate">
                                  {ch.label}
                                </div>
                                <div className="text-[10px] text-slate-500 font-semibold">
                                  {ch.storesCount}{' '}
                                  {ch.storesCount === 1 ? 'tienda' : 'tiendas'} · Part.{' '}
                                  <strong className="text-slate-700">
                                    {fmtPct(ch.share, 1)}
                                  </strong>
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-xs font-black shrink-0 ${
                                ch.compliance >= 100
                                  ? 'bg-emerald-50 text-[#059669] border border-emerald-200'
                                  : ch.compliance >= 90
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-rose-50 text-[#E11D48] border border-rose-200'
                              }`}
                            >
                              {fmtPct(ch.compliance, 1)}
                            </span>
                          </div>

                          {/* Venta vs Ppto + Deuda + YoY */}
                          <div className="mt-2.5 flex items-baseline justify-between gap-2">
                            <div>
                              <div
                                className={`text-lg sm:text-xl font-black ${
                                  ch.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                                }`}
                              >
                                {fmtMillions(ch.sales, 1)}
                              </div>
                              <div className="text-[11px] text-slate-600 font-medium">
                                Ppto:{' '}
                                <strong className="text-slate-800">
                                  {fmtMillions(ch.ppto, 1)}
                                </strong>
                              </div>
                            </div>
                            <div className="text-right">
                              <div
                                className={`text-xs font-extrabold ${getSignedTextColor(
                                  ch.debt
                                )}`}
                              >
                                {fmtMillions(ch.debt, 1, true)}
                              </div>
                              <div className="text-[10.5px] font-bold mt-0.5">
                                {ch.isAllNewStores ? (
                                  <span className="text-[#0284C7]">Tienda nueva</span>
                                ) : ch.varSalesYoY !== null ? (
                                  <span className={getSignedTextColor(ch.varSalesYoY)}>
                                    YoY {ch.varSalesYoY >= 0 ? '+' : ''}
                                    {fmtPct(ch.varSalesYoY, 1)}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">YoY N/A</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Micro KPIs del canal */}
                          <div className="mt-2.5 pt-2 border-t border-slate-100 grid grid-cols-4 gap-1.5 text-[10.5px]">
                            <div>
                              <span className="text-slate-400 block text-[9.5px] font-bold uppercase">
                                Conv.
                              </span>
                              <span className="font-extrabold text-slate-900">
                                {ch.conversion !== null ? fmtPct(ch.conversion, 1) : 'N/A'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9.5px] font-bold uppercase">
                                APF
                              </span>
                              <span className="font-extrabold text-slate-900">
                                {fmtDec(ch.apf, 2)}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9.5px] font-bold uppercase">
                                PPF
                              </span>
                              <span className="font-extrabold text-slate-900">
                                {ch.tickets > 0 ? fmtThousandsK(ch.ppf) : '-'}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-slate-400 block text-[9.5px] font-bold uppercase">
                                V. Perd.
                              </span>
                              <span
                                className={`font-extrabold ${getSignedTextColor(
                                  ch.impactNet
                                )}`}
                              >
                                {fmtMillions(ch.impactNet, 1, true)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Comparativo sutil contra el mismo canal a nivel País cuando hay filtro */}
                        {natCh && (
                          <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                            <span className="truncate">
                              País {ch.canal}:{' '}
                              <strong className="text-slate-700">
                                {fmtPct(natCh.compliance, 1)}
                              </strong>
                              {natCh.conversion !== null
                                ? ` · Conv. ${fmtPct(natCh.conversion, 1)}`
                                : ''}
                              {` · APF ${fmtDec(natCh.apf, 2)}`}
                            </span>
                            <span
                              className={`font-extrabold shrink-0 ${getDiffColorClass(
                                ch.compliance - natCh.compliance
                              )}`}
                            >
                              {formatSignedDiff(ch.compliance - natCh.compliance, ' pp', 1)}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* EVOLUCIÓN DIARIA: CURVA SUAVE CON BOTÓN VER AVANCE */}
            <div className="space-y-2.5 sm:space-y-3">
              <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300">
                EVOLUCIÓN DIARIA: PRESUPUESTO VS VENTA ({dateRangeLabel})
              </div>

              <div
                data-export-card="1"
                className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm sm:text-lg font-extrabold text-slate-950">
                    Ppto vs Venta por día ($M) · {activeMonthName} {config.year}
                  </h3>
                  <div className="flex items-center gap-2">
                    <ChartReplayButton
                      replay={salesReplay}
                      monthShort={activeMonthShort}
                      endDay={effectiveCutoffDay}
                    />
                    <ExportImageButton
                      filename={`evolucion-diaria-venta-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                </div>
                <div className="h-72 sm:h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={salesChartPlotData}
                      margin={{
                        top: isMobile ? 14 : 28,
                        right: isMobile ? 10 : 20,
                        left: isMobile ? -4 : 12,
                        bottom: 12,
                      }}
                    >
                      <defs>
                        <linearGradient id="gradPptoArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#64748B" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#94A3B8" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="gradSalesArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0D9488" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#0284C7" stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="dayLabel"
                        interval={isMobile && salesChartPlotData.length > 10 ? 4 : 0}
                        tick={{
                          fill: '#09090B',
                          fontSize: isMobile ? 10 : 11,
                          fontWeight: 700,
                        }}
                      />
                      <YAxis
                        domain={salesReplay.isActive ? salesYDomain : ['auto', 'auto']}
                        tickFormatter={(v) =>
                          `$${Math.round(v / 1_000_000).toLocaleString('es-CO')}M`
                        }
                        tick={{
                          fill: '#09090B',
                          fontSize: isMobile ? 10 : 11,
                          fontWeight: 600,
                        }}
                        width={isMobile ? 54 : 68}
                      />
                      <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="3 3" />
                      <Tooltip
                        formatter={(val, name) => [fmtCOP(val), name]}
                        labelFormatter={(d) => {
                          const m = getDayMetadata(
                            Number(d),
                            config.year,
                            config.monthNum,
                            config.holidays,
                            eventsMap
                          );
                          return `Día ${m.dateStr} (${m.dayType}) · ${m.event}`;
                        }}
                        contentStyle={MODERN_TOOLTIP_STYLE}
                      />
                      <Legend
                        wrapperStyle={{
                          fontSize: isMobile ? '11px' : '12px',
                          paddingTop: '8px',
                          fontWeight: 700,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="ppto"
                        name="Ppto del día"
                        stroke="#64748B"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        fill="url(#gradPptoArea)"
                        dot={false}
                        isAnimationActive={!salesReplay.isActive}
                      />
                      <Area
                        type="monotone"
                        dataKey="salesPlot"
                        name="Venta real"
                        stroke="#0D9488"
                        strokeWidth={3}
                        fill="url(#gradSalesArea)"
                        connectNulls={false}
                        isAnimationActive={!salesReplay.isActive}
                        dot={
                          isMobile
                            ? { r: 2.5, fill: '#0D9488', strokeWidth: 0 }
                            : { r: 3.5, fill: '#0D9488', strokeWidth: 2, stroke: '#fff' }
                        }
                        activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                      >
                        {!isMobile && (
                          <LabelList
                            dataKey="salesPlot"
                            position="top"
                            offset={8}
                            formatter={(v) =>
                              v !== null && v !== undefined && v !== 0
                                ? Math.round(v / 1_000_000).toLocaleString('es-CO')
                                : ''
                            }
                            style={{ fill: '#0F172A', fontSize: 10, fontWeight: 800 }}
                          />
                        )}
                      </Area>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* CUMPLIMIENTO POR SEMANA Y POR ACTIVACIÓN / EVENTO */}
            <div className="space-y-2.5 sm:space-y-3">
              <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300">
                CUMPLIMIENTO POR SEMANA Y POR ACTIVACIÓN / EVENTO ({dateRangeLabel})
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Ppto vs Venta por semana ($M)
                    </h3>
                    <ExportImageButton
                      filename={`ppto-vs-venta-semana-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                  <div className="h-72 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.weeklySummary}
                        margin={{ top: 24, right: 12, left: isMobile ? -4 : 8, bottom: 12 }}
                        barGap={6}
                      >
                        <defs>
                          <linearGradient id="gradWeekPpto" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#475569" stopOpacity={0.95} />
                            <stop offset="100%" stopColor="#94A3B8" stopOpacity={0.8} />
                          </linearGradient>
                          <linearGradient id="gradWeekSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0284C7" stopOpacity={1} />
                            <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.85} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 9.5 : 11,
                            fontWeight: 700,
                          }}
                          interval={0}
                        />
                        <YAxis
                          tickFormatter={(v) =>
                            `$${Math.round(v).toLocaleString('es-CO')}M`
                          }
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 600,
                          }}
                          width={isMobile ? 54 : 66}
                        />
                        <Tooltip
                          formatter={(val, name) => [
                            `$${Number(val).toLocaleString('es-CO', {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })}M`,
                            name,
                          ]}
                          contentStyle={MODERN_TOOLTIP_STYLE}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px', fontWeight: 700 }} />
                        <Bar
                          dataKey="pptoM"
                          name="Ppto ($M)"
                          fill="url(#gradWeekPpto)"
                          maxBarSize={42}
                          radius={[6, 6, 0, 0]}
                        >
                          {!isMobile && (
                            <LabelList
                              dataKey="pptoM"
                              position="top"
                              offset={6}
                              formatter={(v) =>
                                v > 0 ? `$${Math.round(v).toLocaleString('es-CO')}M` : ''
                              }
                              style={{ fill: '#09090B', fontSize: 10, fontWeight: 700 }}
                            />
                          )}
                        </Bar>
                        <Bar
                          dataKey="salesM"
                          name="Venta ($M)"
                          fill="url(#gradWeekSales)"
                          maxBarSize={42}
                          radius={[6, 6, 0, 0]}
                        >
                          <LabelList
                            dataKey="salesM"
                            position="top"
                            offset={5}
                            formatter={(v) =>
                              v !== 0 ? `$${Math.round(v).toLocaleString('es-CO')}M` : ''
                            }
                            style={{
                              fill: '#0284C7',
                              fontSize: isMobile ? 9.5 : 10.5,
                              fontWeight: 800,
                            }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Ppto vs Venta por activación / evento ($M)
                    </h3>
                    <ExportImageButton
                      filename={`ppto-vs-venta-activaciones-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                  <div className="h-72 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.eventSummary}
                        margin={{ top: 10, right: 16, left: isMobile ? -4 : 10, bottom: 18 }}
                        barGap={10}
                        barCategoryGap="24%"
                      >
                        <defs>
                          <linearGradient id="gradEvPpto" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#475569" stopOpacity={0.95} />
                            <stop offset="100%" stopColor="#94A3B8" stopOpacity={0.8} />
                          </linearGradient>
                          <linearGradient id="gradEvSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0D9488" stopOpacity={1} />
                            <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0.85} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="event"
                          interval={0}
                          height={40}
                          tickLine={false}
                          tick={createEventAxisTick(isMobile)}
                        />
                        <YAxis
                          domain={[0, (dataMax) => Math.ceil((dataMax || 10) * 1.16)]}
                          tickFormatter={(v) =>
                            `$${Math.round(v).toLocaleString('es-CO')}M`
                          }
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 600,
                          }}
                          width={isMobile ? 54 : 66}
                        />
                        <Tooltip
                          formatter={(val, name) => [
                            `$${Number(val).toLocaleString('es-CO', {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })}M`,
                            name,
                          ]}
                          contentStyle={MODERN_TOOLTIP_STYLE}
                        />
                        <Legend
                          verticalAlign="top"
                          align="center"
                          height={34}
                          wrapperStyle={{ fontSize: '11.5px', fontWeight: 700 }}
                        />
                        <Bar
                          dataKey="pptoM"
                          name="Ppto ($M)"
                          fill="url(#gradEvPpto)"
                          maxBarSize={44}
                          radius={[6, 6, 0, 0]}
                        >
                          <LabelList
                            dataKey="pptoM"
                            position="top"
                            offset={6}
                            formatter={(v) =>
                              v > 0 ? `$${Math.round(v).toLocaleString('es-CO')}M` : ''
                            }
                            style={{
                              fill: '#475569',
                              fontSize: isMobile ? 9.5 : 10.5,
                              fontWeight: 800,
                            }}
                          />
                        </Bar>
                        <Bar
                          dataKey="salesM"
                          name="Venta ($M)"
                          fill="url(#gradEvSales)"
                          maxBarSize={44}
                          radius={[6, 6, 0, 0]}
                        >
                          <LabelList
                            dataKey="salesM"
                            position="top"
                            offset={6}
                            formatter={(v) =>
                              v !== 0 ? `$${Math.round(v).toLocaleString('es-CO')}M` : ''
                            }
                            style={{
                              fill: '#0D9488',
                              fontSize: isMobile ? 9.5 : 10.5,
                              fontWeight: 800,
                            }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* CURVAS DE TENDENCIA DIARIA CON BOTÓN VER AVANCE */}
            <div className="space-y-3 sm:space-y-4">
              <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300">
                COMPORTAMIENTO DIARIO DE KPIs (CURVA DE TENDENCIA)
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                        Tendencia diaria: Conversión (%)
                      </h3>
                      {analytics.cumTrafficCutoff === 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                          Carga el reporte de Tráfico Masivo para activar
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {analytics.cumTrafficCutoff > 0 && (
                        <ChartReplayButton
                          replay={convReplay}
                          monthShort={activeMonthShort}
                          endDay={effectiveCutoffDay}
                        />
                      )}
                      <ExportImageButton
                        filename={`tendencia-conversion-${activeScopeLabel}`}
                        variant="light"
                      />
                    </div>
                  </div>
                  <div className="h-64 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={convChartPlotData}
                        margin={{
                          top: isMobile ? 12 : 26,
                          right: isMobile ? 10 : 20,
                          left: isMobile ? -6 : 4,
                          bottom: 10,
                        }}
                      >
                        <defs>
                          <linearGradient id="gradConvArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0F172A" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#0F172A" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="day"
                          interval={isMobile && convChartPlotData.length > 10 ? 4 : 0}
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 700,
                          }}
                        />
                        <YAxis
                          domain={convReplay.isActive ? convYDomain : [0, 'auto']}
                          tickFormatter={(v) => `${v}%`}
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 600,
                          }}
                          width={42}
                        />
                        <Tooltip
                          formatter={(v) => [
                            `${Number(v).toLocaleString('es-CO', {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })}%`,
                            'Conversión',
                          ]}
                          labelFormatter={(d) => `Día ${d} ${activeMonthShort}`}
                          contentStyle={MODERN_TOOLTIP_STYLE}
                        />
                        <Area
                          type="monotone"
                          dataKey="conv"
                          name="Conversión (%)"
                          stroke="#0F172A"
                          strokeWidth={3}
                          fill="url(#gradConvArea)"
                          connectNulls={false}
                          isAnimationActive={!convReplay.isActive}
                          dot={
                            isMobile
                              ? { r: 2.5, fill: '#0F172A' }
                              : { r: 4, fill: '#0F172A', strokeWidth: 2, stroke: '#fff' }
                          }
                          activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }}
                        >
                          {!isMobile && (
                            <LabelList
                              dataKey="conv"
                              position="top"
                              offset={8}
                              formatter={(v) =>
                                v !== null && v > 0
                                  ? `${Number(v).toLocaleString('es-CO', {
                                      minimumFractionDigits: 1,
                                      maximumFractionDigits: 1,
                                    })}%`
                                  : ''
                              }
                              style={{ fill: '#09090B', fontSize: 10.5, fontWeight: 800 }}
                            />
                          )}
                        </Area>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Tendencia diaria: APF (Artículos por factura)
                    </h3>
                    <div className="flex items-center gap-2">
                      <ChartReplayButton
                        replay={apfReplay}
                        monthShort={activeMonthShort}
                        endDay={effectiveCutoffDay}
                      />
                      <ExportImageButton
                        filename={`tendencia-apf-${activeScopeLabel}`}
                        variant="light"
                      />
                    </div>
                  </div>
                  <div className="h-64 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={apfChartPlotData}
                        margin={{
                          top: isMobile ? 12 : 26,
                          right: isMobile ? 10 : 20,
                          left: isMobile ? -8 : 4,
                          bottom: 10,
                        }}
                      >
                        <defs>
                          <linearGradient id="gradApfArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#0284C7" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="day"
                          interval={isMobile && apfChartPlotData.length > 10 ? 4 : 0}
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 700,
                          }}
                        />
                        <YAxis
                          domain={apfReplay.isActive ? apfYDomain : [0, 'auto']}
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 600,
                          }}
                          width={40}
                        />
                        <Tooltip
                          formatter={(v) => [
                            Number(v).toLocaleString('es-CO', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }),
                            'APF',
                          ]}
                          labelFormatter={(d) => `Día ${d} ${activeMonthShort}`}
                          contentStyle={MODERN_TOOLTIP_STYLE}
                        />
                        <Area
                          type="monotone"
                          dataKey="apf"
                          name="APF"
                          stroke="#0284C7"
                          strokeWidth={3}
                          fill="url(#gradApfArea)"
                          connectNulls={false}
                          isAnimationActive={!apfReplay.isActive}
                          dot={
                            isMobile
                              ? { r: 2.5, fill: '#0284C7' }
                              : { r: 4, fill: '#0284C7', strokeWidth: 2, stroke: '#fff' }
                          }
                          activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }}
                        >
                          {!isMobile && (
                            <LabelList
                              dataKey="apf"
                              position="top"
                              offset={8}
                              formatter={(v) =>
                                v !== null && v > 0
                                  ? Number(v).toLocaleString('es-CO', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ''
                              }
                              style={{ fill: '#09090B', fontSize: 10.5, fontWeight: 800 }}
                            />
                          )}
                        </Area>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Tendencia diaria: PPF (Promedio por factura $)
                    </h3>
                    <div className="flex items-center gap-2">
                      <ChartReplayButton
                        replay={ppfReplay}
                        monthShort={activeMonthShort}
                        endDay={effectiveCutoffDay}
                      />
                      <ExportImageButton
                        filename={`tendencia-ppf-${activeScopeLabel}`}
                        variant="light"
                      />
                    </div>
                  </div>
                  <div className="h-64 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={ppfChartPlotData}
                        margin={{
                          top: isMobile ? 12 : 26,
                          right: isMobile ? 10 : 20,
                          left: isMobile ? -2 : 8,
                          bottom: 10,
                        }}
                      >
                        <defs>
                          <linearGradient id="gradPpfArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="day"
                          interval={isMobile && ppfChartPlotData.length > 10 ? 4 : 0}
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 700,
                          }}
                        />
                        <YAxis
                          domain={ppfReplay.isActive ? ppfYDomain : [0, 'auto']}
                          tickFormatter={(v) =>
                            `$${Math.round(v / 1000).toLocaleString('es-CO')}k`
                          }
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 600,
                          }}
                          width={isMobile ? 50 : 58}
                        />
                        <Tooltip
                          formatter={(v) => [fmtCOP(v), 'PPF']}
                          labelFormatter={(d) => `Día ${d} ${activeMonthShort}`}
                          contentStyle={MODERN_TOOLTIP_STYLE}
                        />
                        <Area
                          type="monotone"
                          dataKey="ppf"
                          name="PPF ($)"
                          stroke="#4F46E5"
                          strokeWidth={3}
                          fill="url(#gradPpfArea)"
                          connectNulls={false}
                          isAnimationActive={!ppfReplay.isActive}
                          dot={
                            isMobile
                              ? { r: 2.5, fill: '#4F46E5' }
                              : { r: 4, fill: '#4F46E5', strokeWidth: 2, stroke: '#fff' }
                          }
                          activeDot={{ r: 6, strokeWidth: 3, stroke: '#fff' }}
                        >
                          {!isMobile && (
                            <LabelList
                              dataKey="ppf"
                              position="top"
                              offset={8}
                              formatter={(v) =>
                                v !== null && v > 0
                                  ? `$${Math.round(v / 1000).toLocaleString('es-CO')}k`
                                  : ''
                              }
                              style={{ fill: '#09090B', fontSize: 10.5, fontWeight: 800 }}
                            />
                          )}
                        </Area>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* VENTA PERDIDA REAL POR PALANCA Y SEMÁFORO */}
            <div className="space-y-2.5 sm:space-y-3">
              <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300">
                VENTA PERDIDA REAL POR PALANCA Y SEMÁFORO
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  data-export-card="1"
                  className="lg:col-span-6 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Venta perdida (−) / a favor (+) por palanca ($M)
                    </h3>
                    <ExportImageButton
                      filename={`venta-perdida-palancas-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                  <div className="h-72 w-full">
                    {(() => {
                      const leverBars = [
                        {
                          name: 'Neto',
                          val: Number((analytics.impactAllThree / 1_000_000).toFixed(2)),
                        },
                        {
                          name: 'PPF',
                          val: Number((analytics.impactPPF / 1_000_000).toFixed(2)),
                        },
                        {
                          name: 'APF',
                          val: Number((analytics.impactAPF / 1_000_000).toFixed(2)),
                        },
                        {
                          name: analytics.cumTrafficCutoff > 0 ? 'Conv.' : 'Conv. N/A',
                          val: Number((analytics.impactConv / 1_000_000).toFixed(2)),
                        },
                      ];
                      const domainX = getSignedDomain(
                        leverBars.map((b) => b.val),
                        4
                      );
                      return (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            layout="vertical"
                            data={leverBars}
                            margin={{ top: 10, right: 16, left: 6, bottom: 10 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                            <XAxis
                              type="number"
                              domain={domainX}
                              tickFormatter={(v) =>
                                `${Math.round(v).toLocaleString('es-CO')}M`
                              }
                              tick={{ fill: '#09090B', fontSize: 10.5, fontWeight: 600 }}
                            />
                            <YAxis
                              type="category"
                              dataKey="name"
                              tick={{
                                fontSize: isMobile ? 10.5 : 11.5,
                                fontWeight: 700,
                                fill: '#09090B',
                              }}
                              width={isMobile ? 74 : 88}
                            />
                            <ReferenceLine x={0} stroke="#09090B" />
                            <Tooltip
                              formatter={(v) => [
                                `$${Number(v).toLocaleString('es-CO', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}M`,
                                'Impacto ($M)',
                              ]}
                              contentStyle={MODERN_TOOLTIP_STYLE}
                            />
                            <Bar dataKey="val" barSize={24} radius={[4, 4, 4, 4]}>
                              <LabelList
                                dataKey="val"
                                content={createSignedBarLabelRenderer('M', 1, isMobile)}
                              />
                              {leverBars.map((b, idx) => (
                                <Cell
                                  key={idx}
                                  fill={
                                    b.val < -0.01
                                      ? '#E11D48'
                                      : b.val > 0.01
                                      ? '#059669'
                                      : '#09090B'
                                  }
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      );
                    })()}
                  </div>
                </div>

                <div
                  data-export-card="1"
                  className="lg:col-span-6 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                        Semáforo de palancas · {activeScopeLabel}
                      </h3>
                      <ExportImageButton
                        filename={`semaforo-palancas-${activeScopeLabel}`}
                        variant="light"
                      />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#0F172A] text-white">
                            <SortTh
                              label="Indicador"
                              sortKey="name"
                              sortCfg={semaforoSort.sortCfg}
                              onSort={semaforoSort.toggleSort}
                              align="left"
                              className="hover:bg-slate-800"
                            />
                            <SortTh
                              label="Venta perdida / A favor"
                              sortKey="impact"
                              sortCfg={semaforoSort.sortCfg}
                              onSort={semaforoSort.toggleSort}
                              align="right"
                              className="hover:bg-slate-800"
                            />
                            <th className="py-2.5 px-3 text-center font-bold">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {semaforoSort.sortedRows.map((lev) => (
                            <tr key={lev.key}>
                              <td className="py-2.5 px-3 font-bold text-slate-950">{lev.name}</td>
                              <td
                                className={`py-2.5 px-3 text-right font-extrabold ${
                                  lev.status.tone === 'neutral'
                                    ? 'text-slate-950'
                                    : getSignedTextColor(lev.impact)
                                }`}
                              >
                                {lev.status.tone === 'neutral'
                                  ? '-'
                                  : fmtMillions(lev.impact, 2, true)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-extrabold tracking-wide ${
                                    lev.status.tone === 'red'
                                      ? 'bg-rose-50 text-[#E11D48] border border-rose-200'
                                      : lev.status.tone === 'green'
                                      ? 'bg-emerald-50 text-[#059669] border border-emerald-200'
                                      : 'bg-slate-100 text-slate-950 border border-slate-300'
                                  }`}
                                >
                                  {lev.status.label}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-950">
                    {analytics.topLosingLever ? (
                      <span>
                        Foco:{' '}
                        <span className="text-[#E11D48]">{analytics.topLosingLever.name}</span>{' '}
                        concentra la mayor venta perdida (
                        <span className="text-[#E11D48]">
                          {fmtMillions(analytics.topLosingLever.impact, 1)}
                        </span>
                        ).
                      </span>
                    ) : (
                      <span className="text-[#059669]">
                        Foco: ningún indicador pierde venta por ahora (todos en meta).
                      </span>
                    )}
                  </div>

                  <div
                    data-export-ignore="1"
                    className="mt-2 flex items-center justify-between text-xs text-slate-950"
                  >
                    <span>Detalle diario y efecto PPA:</span>
                    <button
                      onClick={() => setActiveTab('perdida')}
                      className="text-[#0284C7] font-bold underline hover:text-sky-800 cursor-pointer"
                    >
                      hoja Venta Perdida →
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ESTE AÑO VS AÑO PASADO */}
            <div className="space-y-2.5 sm:space-y-3">
              <div data-export-card="1" className="space-y-2.5 sm:space-y-3">
                <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    ESTE AÑO VS AÑO PASADO ({dateRangeLabel} · {activeScopeLabel})
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {analytics.newStoresCount > 0 && !analytics.isSingleNewStore && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-300 text-[10px] sm:text-[11px] font-extrabold normal-case tracking-normal">
                        Comparables · excluye {analytics.newStoresCount}{' '}
                        {analytics.newStoresCount === 1 ? 'tienda nueva' : 'tiendas nuevas'} (
                        {fmtMillions(analytics.newStoresSales, 1)})
                      </span>
                    )}
                    <ExportImageButton
                      filename={`kpis-este-ano-vs-pasado-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 sm:gap-3">
                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="text-[10px] font-extrabold uppercase text-slate-950">
                      VENTA VS LY {analytics.newStoresCount > 0 && !analytics.isSingleNewStore ? '(COMP.)' : ''}
                    </div>
                    {analytics.isSingleNewStore ? (
                      <>
                        <div className="mt-1.5">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-sky-100 text-sky-900 border border-sky-300 text-xs font-extrabold uppercase">
                            Tienda Nueva
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1 truncate">
                          {fmtMillions(analytics.cumSalesCutoff, 1)} · Sin base LY
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          className={`text-lg sm:text-xl font-black mt-1 ${getSignedTextColor(
                            analytics.varSalesYoY
                          )}`}
                        >
                          {analytics.lySalesCutoff > 0
                            ? fmtPct(analytics.varSalesYoY, 1, true)
                            : '—'}
                        </div>
                        <div className="text-[11px] text-slate-950 mt-1 truncate">
                          {fmtMillions(analytics.comparableSalesCutoff, 1)} vs{' '}
                          {fmtMillions(analytics.lySalesCutoff, 1)}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="text-[10px] font-extrabold uppercase text-slate-950">
                      FACTURAS VS LY
                    </div>
                    <div
                      className={`text-lg sm:text-xl font-black mt-1 ${getSignedTextColor(
                        analytics.varTicketsYoY
                      )}`}
                    >
                      {analytics.isSingleNewStore
                        ? 'Nueva'
                        : analytics.lyTicketsCutoff > 0
                        ? fmtPct(analytics.varTicketsYoY, 1, true)
                        : '—'}
                    </div>
                    <div className="text-[11px] text-slate-950 mt-1 truncate">
                      {fmtInt(analytics.comparableTicketsCutoff, true)} vs{' '}
                      {fmtInt(analytics.lyTicketsCutoff, true)}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="text-[10px] font-extrabold uppercase text-slate-950">
                      TRÁFICO VS LY
                    </div>
                    <div
                      className={`text-lg sm:text-xl font-black mt-1 ${
                        analytics.lyTrafficCutoff > 0
                          ? getSignedTextColor(analytics.varTrafficYoY)
                          : 'text-slate-600'
                      }`}
                    >
                      {analytics.lyTrafficCutoff > 0
                        ? fmtPct(analytics.varTrafficYoY, 1, true)
                        : 'N/A'}
                    </div>
                    <div className="text-[11px] text-slate-950 mt-1 truncate">
                      {analytics.lyTrafficCutoff > 0
                        ? `${fmtInt(analytics.cumTrafficCutoff, true)} vs ${fmtInt(
                            analytics.lyTrafficCutoff,
                            true
                          )}`
                        : 'Sin tráfico LY'}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="text-[10px] font-extrabold uppercase text-slate-950">
                      CONVERSIÓN VS LY
                    </div>
                    <div
                      className={`text-lg sm:text-xl font-black mt-1 ${
                        analytics.lyConvCutoff > 0
                          ? getSignedTextColor(analytics.varConvPP)
                          : 'text-slate-600'
                      }`}
                    >
                      {analytics.lyConvCutoff > 0
                        ? `${analytics.varConvPP > 0 ? '+' : ''}${fmtDec(
                            analytics.varConvPP,
                            1
                          )} pp`
                        : 'N/A'}
                    </div>
                    <div className="text-[11px] text-slate-950 mt-1 truncate">
                      {analytics.lyConvCutoff > 0
                        ? `${fmtPct(analytics.cumConversion, 1)} vs ${fmtPct(
                            analytics.lyConvCutoff,
                            1
                          )}`
                        : 'Sin base conv. LY'}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="text-[10px] font-extrabold uppercase text-slate-950">
                      PPF VS LY
                    </div>
                    <div
                      className={`text-lg sm:text-xl font-black mt-1 ${getSignedTextColor(
                        analytics.varPPFYoY
                      )}`}
                    >
                      {fmtPct(analytics.varPPFYoY, 1, true)}
                    </div>
                    <div className="text-[11px] text-slate-950 mt-1 truncate">
                      {fmtThousandsK(analytics.cumPPF)} vs {fmtThousandsK(analytics.lyPPFCutoff)}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                    <div className="text-[10px] font-extrabold uppercase text-slate-950">
                      APF VS LY
                    </div>
                    <div
                      className={`text-lg sm:text-xl font-black mt-1 ${getSignedTextColor(
                        analytics.varAPFYoY
                      )}`}
                    >
                      {fmtPct(analytics.varAPFYoY, 1, true)}
                    </div>
                    <div className="text-[11px] text-slate-950 mt-1 truncate">
                      {fmtDec(analytics.cumAPF, 2)} vs {fmtDec(analytics.lyAPFCutoff, 2)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Venta diaria: este año vs año pasado ($)
                    </h3>
                    <div className="flex items-center gap-2">
                      <ChartReplayButton
                        replay={yoyReplay}
                        monthShort={activeMonthShort}
                        endDay={effectiveCutoffDay}
                      />
                      <ExportImageButton
                        filename={`venta-diaria-vs-ly-${activeScopeLabel}`}
                        variant="light"
                      />
                    </div>
                  </div>
                  <div className="h-72 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={yoyChartPlotData}
                        margin={{ top: 14, right: 12, left: isMobile ? -2 : 12, bottom: 12 }}
                      >
                        <defs>
                          <linearGradient id="gradYoYCur" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0F172A" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#0F172A" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="gradYoYLY" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#94A3B8" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#94A3B8" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis
                          dataKey="dayLabel"
                          interval={isMobile && yoyChartPlotData.length > 10 ? 4 : 1}
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 700,
                          }}
                        />
                        <YAxis
                          domain={yoyReplay.isActive ? yoyYDomain : ['auto', 'auto']}
                          tickFormatter={(v) =>
                            `$${Math.round(v / 1_000_000).toLocaleString('es-CO')}M`
                          }
                          tick={{
                            fill: '#09090B',
                            fontSize: isMobile ? 10 : 11,
                            fontWeight: 600,
                          }}
                          width={isMobile ? 54 : 66}
                        />
                        <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="3 3" />
                        <Tooltip
                          formatter={(v, n) => [fmtCOP(v), n]}
                          labelFormatter={(d) => `Día ${d} ${activeMonthShort}`}
                          contentStyle={MODERN_TOOLTIP_STYLE}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                        <Area
                          type="monotone"
                          dataKey="salesLYPlot"
                          name="Venta LY"
                          stroke="#94A3B8"
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          fill="url(#gradYoYLY)"
                          connectNulls={false}
                          dot={false}
                          isAnimationActive={!yoyReplay.isActive}
                        />
                        <Area
                          type="monotone"
                          dataKey="salesPlot"
                          name="Venta Actual"
                          stroke="#0F172A"
                          strokeWidth={2.8}
                          fill="url(#gradYoYCur)"
                          connectNulls={false}
                          isAnimationActive={!yoyReplay.isActive}
                          dot={isMobile ? false : { r: 3, fill: '#0F172A' }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  data-export-card="1"
                  className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Variación % vs año pasado por indicador
                    </h3>
                    <ExportImageButton
                      filename={`variacion-yoy-indicadores-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                  <div className="h-72 sm:h-80 w-full">
                    {(() => {
                      const yoyData = [
                        { name: 'PPA', val: Number(analytics.varPPAYoY.toFixed(1)) },
                        { name: 'PPF', val: Number(analytics.varPPFYoY.toFixed(1)) },
                        { name: 'APF', val: Number(analytics.varAPFYoY.toFixed(1)) },
                        ...(analytics.lyTrafficCutoff > 0
                          ? [
                              {
                                name: 'Conversión',
                                val: Number(analytics.varConvPP.toFixed(1)),
                              },
                              {
                                name: 'Tráfico',
                                val: Number(analytics.varTrafficYoY.toFixed(1)),
                              },
                            ]
                          : []),
                        { name: 'Facturas', val: Number(analytics.varTicketsYoY.toFixed(1)) },
                        { name: 'Unidades', val: Number(analytics.varUnitsYoY.toFixed(1)) },
                        { name: 'Venta', val: Number(analytics.varSalesYoY.toFixed(1)) },
                      ];
                      const yoyDomain = getSignedDomain(
                        yoyData.map((d) => d.val),
                        20
                      );
                      return (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            layout="vertical"
                            data={yoyData}
                            margin={{ top: 10, right: 16, left: 4, bottom: 10 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#E2E8F0"
                              horizontal={false}
                            />
                            <XAxis
                              type="number"
                              domain={yoyDomain}
                              tickFormatter={(v) => `${v}%`}
                              tick={{ fill: '#09090B', fontSize: 10, fontWeight: 600 }}
                            />
                            <YAxis
                              type="category"
                              dataKey="name"
                              tick={{
                                fontSize: isMobile ? 10.5 : 11.5,
                                fontWeight: 700,
                                fill: '#09090B',
                              }}
                              width={isMobile ? 74 : 84}
                            />
                            <ReferenceLine x={0} stroke="#09090B" />
                            <Tooltip
                              formatter={(v) => [
                                `${Number(v).toLocaleString('es-CO', {
                                  minimumFractionDigits: 1,
                                  maximumFractionDigits: 1,
                                })}%`,
                                'Var. %',
                              ]}
                              contentStyle={MODERN_TOOLTIP_STYLE}
                            />
                            <Bar dataKey="val" name="Var. %" barSize={18} radius={[4, 4, 4, 4]}>
                              <LabelList
                                dataKey="val"
                                content={createSignedBarLabelRenderer('%', 1, isMobile)}
                              />
                              {yoyData.map((item, idx) => (
                                <Cell
                                  key={idx}
                                  fill={
                                    item.val < -0.01
                                      ? '#E11D48'
                                      : item.val > 0.01
                                      ? '#059669'
                                      : '#09090B'
                                  }
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* DESEMPEÑO POR LÍDER (NACIONAL) O POR TIENDA (ZONA) + VER CARRERA */}
            <div className="space-y-3 sm:space-y-4">
              <div className="bg-slate-200/80 text-[#0F172A] px-3.5 sm:px-4 py-2 rounded-lg font-extrabold text-xs sm:text-sm uppercase tracking-wider border border-slate-300">
                {isGroupedByLeader
                  ? `DESEMPEÑO NACIONAL POR LÍDER (${analytics.leadersSummary.length} LÍDERES · ${analytics.activeStores.length} TIENDAS · ${dateRangeLabel})`
                  : `DESEMPEÑO POR TIENDA · ${activeScopeLabel} (${dateRangeLabel})`}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 sm:gap-3">
                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-extrabold uppercase text-slate-950">
                    MEJOR VENTA
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-950 mt-1 truncate">
                    {analytics.bestSalesStore ? analytics.bestSalesStore.name : '-'}
                  </div>
                  <div className="text-[11px] text-slate-950 mt-1">
                    {fmtMillions(analytics.bestSalesStore?.sales || 0, 1)}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-extrabold uppercase text-slate-950">
                    MEJOR CUMPL.
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-950 mt-1 truncate">
                    {analytics.bestCompStore ? analytics.bestCompStore.name : '-'}
                  </div>
                  <div className="text-[11px] text-slate-950 mt-1">
                    {fmtPct(analytics.bestCompStore?.compliance || 0, 1)}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-extrabold uppercase text-slate-950">
                    MAYOR CONV.
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-950 mt-1 truncate">
                    {analytics.bestConvStore ? analytics.bestConvStore.name : 'Sin tráfico'}
                  </div>
                  <div className="text-[11px] text-slate-950 mt-1">
                    {analytics.bestConvStore
                      ? fmtPct(analytics.bestConvStore.conversion, 1)
                      : 'N/A'}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-extrabold uppercase text-slate-950">
                    MAYOR PPF
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-950 mt-1 truncate">
                    {analytics.bestPPFStore ? analytics.bestPPFStore.name : '-'}
                  </div>
                  <div className="text-[11px] text-slate-950 mt-1">
                    {fmtCOP(analytics.bestPPFStore?.ppf || 0)}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-extrabold uppercase text-slate-950">
                    CON VENTA
                  </div>
                  <div className="text-lg sm:text-xl font-black text-slate-950 mt-1">
                    {analytics.storesWithSales.length}
                  </div>
                  <div className="text-[11px] text-slate-950 mt-1">
                    de {analytics.activeStores.length} tiendas
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs">
                  <div className="text-[10px] font-extrabold uppercase text-slate-950">
                    PROM. / TIENDA
                  </div>
                  <div className="text-lg sm:text-xl font-black text-slate-950 mt-1">
                    {fmtMillions(analytics.avgSalesPerStore, 1)}
                  </div>
                  <div className="text-[11px] text-slate-950 mt-1">En rango</div>
                </div>
              </div>

              {/* PPTO VS VENTA: POR LÍDER EN NACIONAL · POR TIENDA AL FILTRAR LÍDER */}
              <div
                data-export-card="1"
                className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                    {isGroupedByLeader
                      ? 'Ppto vs Venta por Líder ($M) · Filtra un líder arriba para ver sus tiendas'
                      : `Ppto vs Venta por tienda ($M) · ${activeScopeLabel}`}
                  </h3>
                  <div className="flex items-center gap-2">
                    {isGroupedByLeader && (
                      <span className="text-[11px] font-bold text-[#0D9488] hidden sm:inline">
                        Vista agrupada nacional ({analytics.leadersSummary.length} líderes)
                      </span>
                    )}
                    <ExportImageButton
                      filename={
                        isGroupedByLeader
                          ? 'ppto-vs-venta-lideres'
                          : `ppto-vs-venta-tiendas-${activeScopeLabel}`
                      }
                      variant="light"
                    />
                  </div>
                </div>

                {(() => {
                  const barChartItems = isGroupedByLeader
                    ? analytics.leadersSummary.map((l) => ({
                        name: l.shortName,
                        pptoM: l.pptoM,
                        salesM: l.salesM,
                      }))
                    : analytics.storesList.map((s) => ({
                        name: s.name,
                        pptoM: Number((s.ppto / 1_000_000).toFixed(1)),
                        salesM: Number((s.sales / 1_000_000).toFixed(1)),
                      }));

                  const needsScroll = !isGroupedByLeader && barChartItems.length > 16;

                  return (
                    <div className={needsScroll ? 'overflow-x-auto pb-2' : ''}>
                      <div
                        className="h-80 sm:h-[430px]"
                        style={
                          needsScroll
                            ? { minWidth: `${Math.max(820, barChartItems.length * 56)}px` }
                            : { width: '100%' }
                        }
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={barChartItems}
                            margin={{
                              top: 10,
                              right: 16,
                              left: isMobile ? -2 : 12,
                              bottom: isMobile ? 16 : 12,
                            }}
                            barGap={4}
                            barCategoryGap="16%"
                          >
                            <defs>
                              <linearGradient id="gradStorePpto" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#475569" stopOpacity={0.95} />
                                <stop offset="100%" stopColor="#94A3B8" stopOpacity={0.8} />
                              </linearGradient>
                              <linearGradient id="gradStoreSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0284C7" stopOpacity={1} />
                                <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.85} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                            <XAxis
                              dataKey="name"
                              interval={0}
                              height={isMobile ? 48 : 44}
                              tickLine={false}
                              tick={createStoreAxisTick(isMobile)}
                            />
                            <YAxis
                              domain={[
                                (dataMin) => Math.min(0, Math.floor((dataMin || 0) * 1.15)),
                                (dataMax) => Math.ceil((dataMax || 10) * 1.15),
                              ]}
                              tickFormatter={(v) =>
                                `$${Math.round(v).toLocaleString('es-CO')}M`
                              }
                              tick={{
                                fontSize: isMobile ? 10 : 11,
                                fill: '#09090B',
                                fontWeight: 600,
                              }}
                              width={isMobile ? 54 : 66}
                            />
                            <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="3 3" />
                            <Tooltip
                              formatter={(v, n) => [
                                `$${Number(v).toLocaleString('es-CO', {
                                  minimumFractionDigits: 1,
                                  maximumFractionDigits: 1,
                                })}M`,
                                n,
                              ]}
                              contentStyle={MODERN_TOOLTIP_STYLE}
                            />
                            <Legend
                              verticalAlign="top"
                              align="center"
                              height={34}
                              wrapperStyle={{ fontSize: '11.5px', fontWeight: 700 }}
                            />
                            <Bar
                              dataKey="pptoM"
                              name="Ppto rango ($M)"
                              fill="url(#gradStorePpto)"
                              maxBarSize={34}
                              radius={[6, 6, 0, 0]}
                            >
                              <LabelList
                                dataKey="pptoM"
                                position="top"
                                offset={5}
                                formatter={(v) =>
                                  v > 0
                                    ? isMobile || barChartItems.length > 12
                                      ? Math.round(v).toLocaleString('es-CO')
                                      : `$${Math.round(v).toLocaleString('es-CO')}M`
                                    : ''
                                }
                                style={{
                                  fill: '#475569',
                                  fontSize: isMobile ? 8 : 9.5,
                                  fontWeight: 700,
                                }}
                              />
                            </Bar>
                            <Bar
                              dataKey="salesM"
                              name="Venta rango ($M)"
                              fill="url(#gradStoreSales)"
                              maxBarSize={34}
                              radius={[6, 6, 0, 0]}
                            >
                              <LabelList
                                dataKey="salesM"
                                position="top"
                                offset={5}
                                formatter={(v) =>
                                  v !== 0
                                    ? isMobile || barChartItems.length > 12
                                      ? Math.round(v).toLocaleString('es-CO')
                                      : `$${Math.round(v).toLocaleString('es-CO')}M`
                                    : ''
                                }
                                style={{
                                  fill: '#0284C7',
                                  fontSize: isMobile ? 8 : 9.5,
                                  fontWeight: 800,
                                }}
                              />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* RANKING CON MODO CARRERA (POR LÍDER EN NACIONAL · POR TIENDA EN ZONA) */}
              <div
                data-export-card="1"
                className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                      {isGroupedByLeader
                        ? 'Ranking de Líderes por indicador'
                        : 'Ranking de tiendas por indicador'}
                    </h3>
                    <ChartReplayButton
                      replay={rankingReplay}
                      monthShort={activeMonthShort}
                      endDay={effectiveCutoffDay}
                      label="Ver carrera"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-950 hidden sm:inline">Indicador ►</span>
                    <div className="bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1">
                      <select
                        value={rankingIndicator}
                        onChange={(e) => setRankingIndicator(e.target.value)}
                        className="bg-transparent text-xs sm:text-sm font-extrabold text-slate-950 focus:outline-none cursor-pointer"
                      >
                        <option value="sales">Venta ($M)</option>
                        <option value="compliance">% cumplimiento</option>
                        <option value="varSalesYoY">Crec. vs Año Pasado (%)</option>
                        <option value="conversion">Conversión (% · con sensor)</option>
                        <option value="apf">APF</option>
                        <option value="ppf">PPF ($k)</option>
                        <option value="ppa">PPA ($k)</option>
                        <option value="debt">Deuda / Colchón ($M)</option>
                      </select>
                    </div>
                    <ExportImageButton
                      filename={`ranking-${rankingIndicator}-${activeScopeLabel}`}
                      variant="light"
                    />
                  </div>
                </div>

                {(() => {
                  const {
                    rows: rankingData,
                    domain: rankDomain,
                    isSignedMetric,
                  } = computeRankingReplayData({
                    visibleStores: analytics.activeStores,
                    recordsStores: records.stores,
                    config,
                    dailyAll: analytics.dailyAll,
                    startDay: effectiveStartDay,
                    activeEndDay: rankingReplay.activeEndDay,
                    fullEndDay: effectiveCutoffDay,
                    rankingIndicator,
                    isMobile,
                    isReplayActive: rankingReplay.isActive,
                    groupByLeader: isGroupedByLeader,
                  });

                  const dynamicHeight = Math.max(420, rankingData.length * 28);

                  return (
                    <div style={{ height: `${dynamicHeight}px`, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={rankingData}
                          margin={{
                            top: 8,
                            right: isSignedMetric ? 18 : 54,
                            left: 4,
                            bottom: 8,
                          }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#E2E8F0"
                            horizontal={false}
                          />
                          <XAxis
                            type="number"
                            domain={rankDomain}
                            tickFormatter={(v) => Number(v).toLocaleString('es-CO')}
                            tick={{ fontSize: 10.5, fill: '#09090B', fontWeight: 600 }}
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={isMobile ? 96 : 180}
                            interval={0}
                            tick={{
                              fontSize: isMobile ? 10 : 11,
                              fontWeight: 700,
                              fill: '#09090B',
                            }}
                          />
                          {isSignedMetric && <ReferenceLine x={0} stroke="#09090B" />}
                          <Tooltip
                            formatter={(v, name) => [
                              Number(v).toLocaleString('es-CO', {
                                maximumFractionDigits: rankingIndicator === 'apf' ? 2 : 1,
                              }),
                              name,
                            ]}
                            contentStyle={MODERN_TOOLTIP_STYLE}
                          />
                          <Bar
                            dataKey="valor"
                            name={`Valor · ${rankingIndicator.toUpperCase()}`}
                            barSize={18}
                            radius={[4, 4, 4, 4]}
                            animationDuration={rankingReplay.isActive ? 700 : 500}
                          >
                            {isSignedMetric ? (
                              <LabelList
                                dataKey="valor"
                                content={createSignedBarLabelRenderer(
                                  rankingIndicator === 'debt' ? 'M' : '%',
                                  1,
                                  isMobile
                                )}
                              />
                            ) : (
                              <LabelList
                                dataKey="valor"
                                position="right"
                                offset={6}
                                formatter={(v) =>
                                  v !== null && v !== undefined
                                    ? Number(v).toLocaleString('es-CO', {
                                        maximumFractionDigits:
                                          rankingIndicator === 'apf' ? 2 : 1,
                                      })
                                    : ''
                                }
                                style={{
                                  fill: '#09090B',
                                  fontSize: isMobile ? 10 : 11,
                                  fontWeight: 800,
                                }}
                              />
                            )}
                            {rankingData.map((row, idx) => (
                              <Cell
                                key={row.id || idx}
                                fill={
                                  isSignedMetric
                                    ? row.valor < 0
                                      ? '#E11D48'
                                      : row.valor > 0
                                      ? '#059669'
                                      : '#09090B'
                                    : '#0F172A'
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
    </>
  );
}
