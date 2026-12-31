import React, { useState, useMemo } from 'react';
import {
  Tag,
  Search,
  RotateCcw,
  ArrowLeft,
  ArrowUpDown,
  Store,
  Sun,
  CloudSun,
  Snowflake,
  Globe,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { fmtMillions, fmtInt } from '../../data';
import { CLIMATE_INFO } from '../../config/colombiaGeo';
import {
  ALL_FILTER,
  isFilterActive,
  formatMultiFilterSummary,
} from '../../utils/multiFilter';
import { computeReferenceBreakdown } from '../../engine/productEngine';
import { useSortableRows } from '../../hooks/useSortableRows';
import MultiSelectFilter from '../common/MultiSelectFilter';
import ExportImageButton from '../common/ExportImageButton';

function MiniClimateBadge({ climate }) {
  const info = CLIMATE_INFO[climate] || CLIMATE_INFO.TEMPLADO;
  const Icon =
    climate === 'CALIDO'
      ? Sun
      : climate === 'FRIO'
      ? Snowflake
      : climate === 'DIGITAL'
      ? Globe
      : CloudSun;
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${info.badgeClass}`}
    >
      <Icon className="w-2.5 h-2.5" />
      <span>{info.shortLabel}</span>
    </span>
  );
}

function RefStatusBadge({ status }) {
  if (status === 'QUIEBRE') {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-[#E11D48] border border-rose-200">
        Quiebre / Bajo
      </span>
    );
  }
  if (status === 'SOBRESTOCK') {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
        Sobrestock
      </span>
    );
  }
  if (status === 'ESTRELLA') {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-[#059669] border border-emerald-300">
        Estrella
      </span>
    );
  }
  return (
    <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
      Óptimo
    </span>
  );
}

function RefSortTh({ label, sortKey, sortHook, align = 'right' }) {
  const active = sortHook?.sortCfg?.key === sortKey;
  return (
    <th
      onClick={() => sortHook?.toggleSort?.(sortKey)}
      className={`px-2.5 py-2.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-600 cursor-pointer select-none hover:bg-slate-100 whitespace-nowrap ${
        align === 'left' ? 'text-left' : 'text-right'
      }`}
    >
      <span
        className={`inline-flex items-center gap-1 ${
          align === 'right' ? 'justify-end' : 'justify-start'
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown
          className={`w-3 h-3 ${active ? 'text-[#0D9488]' : 'text-slate-400'}`}
        />
      </span>
    </th>
  );
}

/**
 * Sección independiente de Filtro y Visual por Referencia ubicada al final de Análisis de Producto.
 * No altera ni distorsiona ninguno de los filtros, tarjetas o gráficas superiores.
 */
export default function ProductReferenceSection({
  productStoresData = {},
  filteredStores = [],
  genderFilter = 'ALL',
  lineFilter = ALL_FILTER,
  tallaFilter = ALL_FILTER,
  scopeTitle = 'Red Nacional Quest',
  periodKey = '',
}) {
  const [onlySpecificRefs, setOnlySpecificRefs] = useState(true);
  const [refFilter, setRefFilter] = useState(ALL_FILTER);
  const [refSearch, setRefSearch] = useState('');

  // Si en el alcance actual no hay referencias específicas (ej. solo líneas generales), mostrar todas automáticamente
  const probe = useMemo(
    () =>
      computeReferenceBreakdown({
        productStoresData,
        filteredStores,
        genderFilter,
        lineFilter,
        tallaFilter,
        refFilter: ALL_FILTER,
        onlySpecificRefs: false,
        refSearch: '',
      }),
    [productStoresData, filteredStores, genderFilter, lineFilter, tallaFilter]
  );

  const effectiveOnlySpecific = onlySpecificRefs && probe.specificCount > 0;

  const breakdown = useMemo(
    () =>
      computeReferenceBreakdown({
        productStoresData,
        filteredStores,
        genderFilter,
        lineFilter,
        tallaFilter,
        refFilter,
        onlySpecificRefs: effectiveOnlySpecific,
        refSearch,
      }),
    [
      productStoresData,
      filteredStores,
      genderFilter,
      lineFilter,
      tallaFilter,
      refFilter,
      effectiveOnlySpecific,
      refSearch,
    ]
  );

  const refsSort = useSortableRows(breakdown.references, 'sales', 'desc');
  const focusedStoresSort = useSortableRows(breakdown.focusedRefStores, 'sales', 'desc');

  const hasLocalRefFilter = isFilterActive(refFilter) || Boolean(refSearch.trim());

  const resetLocalRefFilters = () => {
    setRefFilter(ALL_FILTER);
    setRefSearch('');
  };

  // Gráfica Top 12 Referencias (cuando hay varias referencias)
  const multiRefChartData = useMemo(
    () =>
      breakdown.references.slice(0, 12).map((r) => ({
        ref2: r.ref2,
        shortRef: r.ref2.length > 13 ? `${r.ref2.slice(0, 12)}…` : r.ref2,
        descLinea: r.descLinea,
        ventaM: Number((r.sales / 1e6).toFixed(2)),
        sellThrough: Number(r.sellThrough.toFixed(1)),
        units: r.units,
        stock: r.stock,
      })),
    [breakdown.references]
  );

  // Gráfica por Tienda (cuando se enfoca 1 sola referencia)
  const singleRefStoreChartData = useMemo(
    () =>
      breakdown.focusedRefStores.slice(0, 15).map((st) => ({
        storeId: st.storeId,
        name:
          st.storeName.length > 16 ? `${st.storeName.slice(0, 15)}…` : st.storeName,
        fullName: st.storeName,
        units: st.units,
        stock: st.stock,
        policyStock: Math.round(st.policyStock),
        sellThrough: Number(st.sellThrough.toFixed(1)),
      })),
    [breakdown.focusedRefStores]
  );

  if (probe.totalCatalogCount === 0) return null;

  const { totals, focusedRef } = breakdown;

  return (
    <div
      data-export-card="1"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-5 space-y-4"
    >
      {/* CABECERA */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
            <Tag className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-950 tracking-tight truncate">
              Filtro y Análisis Visual por Referencia
            </h3>
            <p className="text-[11px] text-slate-500">
              Alcance activo: <strong className="text-slate-700">{scopeTitle}</strong> · Filtro
              independiente (no altera tus indicadores superiores)
            </p>
          </div>
        </div>
        <ExportImageButton
          filename={`analisis_referencias_${periodKey}`}
          label="Descargar PNG"
        />
      </div>

      {/* BARRA DE FILTROS PROPIA DE REFERENCIA */}
      <div className="flex flex-wrap items-end gap-2.5 bg-slate-50/80 border border-slate-200 rounded-xl p-3">
        {/* Selector múltiple estilo Excel por Referencia */}
        <div className="w-full sm:w-72">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
            Referencia ({fmtInt(breakdown.referenceOptions.length)} disponibles)
          </div>
          <MultiSelectFilter
            value={refFilter}
            onChange={setRefFilter}
            options={breakdown.referenceOptions}
            summaryText={formatMultiFilterSummary({
              filter: refFilter,
              allLabel: effectiveOnlySpecific
                ? 'Todas las referencias específicas'
                : 'Todas las referencias',
              pluralNoun: 'referencias',
              genderAllWord: 'Todas',
            })}
            title="Filtrar por Código de Referencia"
            searchPlaceholder="Buscar código (ej. QUE110BA0013)..."
            allWord="Todas"
            pluralNoun="referencias"
            buttonClassName="w-full justify-between"
          />
        </div>

        {/* Buscador directo por código de referencia */}
        <div className="flex-1 min-w-[200px]">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
            Buscar referencia puntual
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={refSearch}
              onChange={(e) => setRefSearch(e.target.value)}
              placeholder="Escribe código REF (ej. QUE110BA0013, QUE162BA...)"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>
        </div>

        {/* Toggle Solo Referencias Específicas vs Todas */}
        {probe.specificCount > 0 && probe.specificCount < probe.totalCatalogCount && (
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Mostrar
            </div>
            <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-slate-300 text-xs">
              <button
                type="button"
                onClick={() => {
                  setOnlySpecificRefs(true);
                  setRefFilter(ALL_FILTER);
                }}
                className={`px-2.5 py-1 rounded-md font-extrabold cursor-pointer transition-colors ${
                  effectiveOnlySpecific
                    ? 'bg-[#4F46E5] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Refs específicas ({fmtInt(probe.specificCount)})
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlySpecificRefs(false);
                  setRefFilter(ALL_FILTER);
                }}
                className={`px-2.5 py-1 rounded-md font-extrabold cursor-pointer transition-colors ${
                  !effectiveOnlySpecific
                    ? 'bg-[#4F46E5] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Todas ({fmtInt(probe.totalCatalogCount)})
              </button>
            </div>
          </div>
        )}

        {hasLocalRefFilter && (
          <button
            type="button"
            onClick={resetLocalRefFilters}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-[#E11D48] border border-rose-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar ref</span>
          </button>
        )}
      </div>

      {/* BANNER CUANDO HAY 1 SOLA REFERENCIA SELECCIONADA */}
      {focusedRef && (
        <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-[#4F46E5] text-white font-mono text-xs font-black">
              REF: {focusedRef.ref2}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-950">
              {focusedRef.descLinea} · {focusedRef.genderLabel}
            </span>
            <span className="text-xs text-slate-600 font-semibold">
              ({fmtInt(focusedRef.storesCount)} tiendas · {fmtInt(focusedRef.storesWithStockCount)}{' '}
              con stock · {fmtInt(focusedRef.storesShortageCount)} bajo política)
            </span>
          </div>
          <button
            type="button"
            onClick={resetLocalRefFilters}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white hover:bg-indigo-100 text-[#4F46E5] border border-indigo-300 text-xs font-extrabold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ver todas las referencias</span>
          </button>
        </div>
      )}

      {/* SIN RESULTADOS */}
      {breakdown.references.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 space-y-1.5">
          <div className="text-sm font-extrabold text-slate-800">
            No se encontró esa referencia en el archivo cargado actualmente.
          </div>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Recuerda que si el informe de Tableau agrupa algunas prendas por línea (por ejemplo
            Buzos en línea 123), solo aparecerán los códigos que vengan abiertos en la columna{' '}
            <strong>Referencia</strong> del Excel.
          </p>
        </div>
      ) : (
        <>
          {/* 4 TARJETAS KPI DEL FILTRO DE REFERENCIA */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[10px] font-extrabold uppercase text-slate-500">
                Venta vs Presupuesto
              </div>
              <div className="text-lg font-black text-slate-950 mt-0.5">
                {fmtMillions(totals.sales)}
              </div>
              <div className="text-[11px] mt-0.5 flex items-center justify-between">
                <span
                  className={`font-extrabold ${
                    totals.compliance >= 100
                      ? 'text-[#059669]'
                      : totals.compliance >= 90
                      ? 'text-amber-700'
                      : 'text-[#E11D48]'
                  }`}
                >
                  {totals.compliance.toFixed(1)}% cumpl.
                </span>
                <span className="text-slate-500">Ppto {fmtMillions(totals.ppto)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
              <div className="text-[10px] font-extrabold uppercase text-teal-800">
                Unds Vendidas y Rotación
              </div>
              <div className="text-lg font-black text-slate-950 mt-0.5">
                {fmtInt(totals.units)}{' '}
                <span className="text-xs font-bold text-slate-500">unds</span>
              </div>
              <div className="text-[11px] text-teal-900 font-bold mt-0.5">
                Sell-Through {totals.sellThrough.toFixed(1)}% · {totals.monthsInv.toFixed(2)} meses
                inv.
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[10px] font-extrabold uppercase text-slate-500">
                Stock vs Política
              </div>
              <div className="text-lg font-black text-slate-950 mt-0.5">
                {fmtInt(totals.stock)}{' '}
                <span className="text-xs font-bold text-slate-500">unds</span>
              </div>
              <div className="text-[11px] mt-0.5 text-slate-600 font-semibold">
                Política: {fmtInt(Math.round(totals.policyStock))} (
                {totals.policyCoveragePct !== null
                  ? `${totals.policyCoveragePct.toFixed(0)}% cob.`
                  : 'sin política'}
                )
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[10px] font-extrabold uppercase text-slate-500">
                Rentabilidad y Precio Prom.
              </div>
              <div className="text-lg font-black text-slate-950 mt-0.5">
                {totals.marginPct !== null ? `${totals.marginPct.toFixed(1)}%` : 'N/A'}
              </div>
              <div className="text-[11px] text-slate-600 font-semibold mt-0.5">
                Precio prom.: ${fmtInt(Math.round(totals.avgPrice))}
              </div>
            </div>
          </div>

          {/* GRÁFICA VISUAL: SI ES 1 REFERENCIA -> POR TIENDA; SI SON VARIAS -> TOP REFERENCIAS */}
          {focusedRef ? (
            <div className="rounded-xl border border-slate-200 p-3.5 bg-white space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                    Top Tiendas para {focusedRef.ref2} ({focusedRef.descLinea}) · Unds Vendidas vs
                    Stock y Política
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Identifica rápidamente qué tiendas están vendiendo esta referencia y dónde hay
                    disponibilidad o faltante
                  </p>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={singleRefStoreChartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 52 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      angle={-32}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#334155', fontWeight: 700 }}
                      height={64}
                    />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip
                      labelFormatter={(lbl, payload) =>
                        payload?.[0]?.payload?.fullName || lbl
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                    <Bar dataKey="units" name="Unds Vendidas" fill="#0F172A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="stock" name="Stock Actual" fill="#0D9488" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="policyStock"
                      name="Política Stock"
                      fill="#CBD5E1"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 p-3.5 bg-white space-y-2">
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                  Top Referencias · Venta ($M) vs Rotación (Sell-Through %)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Haz clic en cualquier barra o referencia de la tabla para abrir su desglose
                  tienda por tienda
                </p>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={multiRefChartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 52 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="shortRef"
                      angle={-32}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#334155', fontWeight: 700 }}
                      height={64}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      tickFormatter={(v) => `$${v}M`}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 10, fill: '#0D9488' }}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      formatter={(val, name) =>
                        name === 'Sell-Through (%)' ? [`${val}%`, name] : [`$${val}M`, name]
                      }
                      labelFormatter={(lbl, payload) => {
                        const p = payload?.[0]?.payload;
                        return p
                          ? `${p.ref2} (${p.descLinea}) · Vend: ${fmtInt(p.units)} | Stock: ${fmtInt(p.stock)}`
                          : lbl;
                      }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                    <Bar
                      yAxisId="left"
                      dataKey="ventaM"
                      name="Venta ($M)"
                      fill="#4F46E5"
                      radius={[4, 4, 0, 0]}
                      cursor="pointer"
                      onClick={(data) => {
                        if (data?.ref2) {
                          setRefFilter({ mode: 'include', items: [data.ref2] });
                        }
                      }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="sellThrough"
                      name="Sell-Through (%)"
                      stroke="#0D9488"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#0D9488' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* TABLA: SI ES 1 REFERENCIA -> DESGLOSE POR TIENDA; SI SON VARIAS -> TABLA DE REFERENCIAS */}
          {focusedRef ? (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <RefSortTh
                      label="Tienda"
                      sortKey="storeName"
                      sortHook={focusedStoresSort}
                      align="left"
                    />
                    <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                      Clima
                    </th>
                    <RefSortTh label="Venta" sortKey="sales" sortHook={focusedStoresSort} />
                    <RefSortTh label="Unds Vend." sortKey="units" sortHook={focusedStoresSort} />
                    <RefSortTh label="Stock" sortKey="stock" sortHook={focusedStoresSort} />
                    <RefSortTh label="Política" sortKey="policyStock" sortHook={focusedStoresSort} />
                    <RefSortTh label="Brecha" sortKey="stockGap" sortHook={focusedStoresSort} />
                    <RefSortTh
                      label="% Cob."
                      sortKey="policyCoveragePct"
                      sortHook={focusedStoresSort}
                    />
                    <RefSortTh label="Meses" sortKey="monthsInv" sortHook={focusedStoresSort} />
                    <RefSortTh
                      label="Sell-Through"
                      sortKey="sellThrough"
                      sortHook={focusedStoresSort}
                    />
                    <th className="px-2.5 py-2.5 text-center text-[11px] font-extrabold uppercase text-slate-600">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {focusedStoresSort.sortedRows.map((st) => (
                    <tr key={st.storeId} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2">
                        <div className="font-extrabold text-slate-950">{st.storeName}</div>
                        <div className="text-[10px] text-slate-500">
                          {st.leaderShort} · {st.cityName}
                        </div>
                      </td>
                      <td className="px-2.5 py-2">
                        <MiniClimateBadge climate={st.climate} />
                      </td>
                      <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                        {fmtMillions(st.sales)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold text-slate-800">
                        {fmtInt(st.units)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-extrabold text-slate-900">
                        {fmtInt(st.stock)}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-600">
                        {fmtInt(Math.round(st.policyStock))}
                      </td>
                      <td
                        className={`px-2.5 py-2 text-right font-extrabold ${
                          st.stockGap < 0 ? 'text-[#E11D48]' : 'text-[#059669]'
                        }`}
                      >
                        {st.stockGap >= 0 ? '+' : ''}
                        {fmtInt(Math.round(st.stockGap))}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold">
                        {st.policyCoveragePct !== null
                          ? `${st.policyCoveragePct.toFixed(0)}%`
                          : '—'}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-700">
                        {st.monthsInv.toFixed(2)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-black text-[#0D9488]">
                        {st.sellThrough.toFixed(1)}%
                      </td>
                      <td className="px-2.5 py-2 text-center">
                        <RefStatusBadge status={st.inventoryStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <RefSortTh
                      label="Referencia"
                      sortKey="ref2"
                      sortHook={refsSort}
                      align="left"
                    />
                    <RefSortTh
                      label="Línea / Género"
                      sortKey="descLinea"
                      sortHook={refsSort}
                      align="left"
                    />
                    <RefSortTh label="Tiendas" sortKey="storesCount" sortHook={refsSort} />
                    <RefSortTh label="Venta" sortKey="sales" sortHook={refsSort} />
                    <RefSortTh label="% Cumpl." sortKey="compliance" sortHook={refsSort} />
                    <RefSortTh label="Unds Vend." sortKey="units" sortHook={refsSort} />
                    <RefSortTh label="Stock" sortKey="stock" sortHook={refsSort} />
                    <RefSortTh label="Política" sortKey="policyStock" sortHook={refsSort} />
                    <RefSortTh label="% Cob." sortKey="policyCoveragePct" sortHook={refsSort} />
                    <RefSortTh label="Meses" sortKey="monthsInv" sortHook={refsSort} />
                    <RefSortTh label="Sell-Through" sortKey="sellThrough" sortHook={refsSort} />
                    <RefSortTh label="Rentab." sortKey="marginPct" sortHook={refsSort} />
                    <th
                      data-export-ignore="1"
                      className="px-2.5 py-2.5 text-center text-[11px] font-extrabold uppercase text-slate-600"
                    >
                      Detalle
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {refsSort.sortedRows.slice(0, 100).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-2.5 py-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRefFilter({ mode: 'include', items: [r.ref2] })
                          }
                          className="font-mono text-[11px] font-black text-[#4F46E5] hover:underline text-left cursor-pointer"
                        >
                          {r.ref2}
                        </button>
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="font-extrabold text-slate-900">{r.descLinea}</div>
                        <div className="text-[10px] text-slate-500">{r.genderLabel}</div>
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        <div className="font-bold text-slate-800">{fmtInt(r.storesCount)}</div>
                        {r.storesShortageCount > 0 && (
                          <div className="text-[10px] font-bold text-[#E11D48]">
                            {fmtInt(r.storesShortageCount)} bajas
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                        {fmtMillions(r.sales)}
                      </td>
                      <td
                        className={`px-2.5 py-2 text-right font-extrabold ${
                          r.compliance >= 100
                            ? 'text-[#059669]'
                            : r.compliance >= 90
                            ? 'text-amber-700'
                            : 'text-[#E11D48]'
                        }`}
                      >
                        {r.compliance.toFixed(1)}%
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold text-slate-800">
                        {fmtInt(r.units)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold text-slate-900">
                        {fmtInt(r.stock)}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-600">
                        {fmtInt(Math.round(r.policyStock))}
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold">
                        {r.policyCoveragePct !== null
                          ? `${r.policyCoveragePct.toFixed(0)}%`
                          : '—'}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-700">
                        {r.monthsInv.toFixed(2)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-black text-[#0D9488]">
                        {r.sellThrough.toFixed(1)}%
                      </td>
                      <td className="px-2.5 py-2 text-right font-bold">
                        {r.marginPct !== null ? `${r.marginPct.toFixed(1)}%` : '—'}
                      </td>
                      <td data-export-ignore="1" className="px-2.5 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setRefFilter({ mode: 'include', items: [r.ref2] })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-[#4F46E5] border border-indigo-200 text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          <Store className="w-3 h-3" />
                          <span>Tiendas</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
