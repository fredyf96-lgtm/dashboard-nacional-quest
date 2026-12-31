import React, { useState, useMemo, useCallback } from 'react';
import {
  Package,
  Upload,
  Mail,
  Trash2,
  RotateCcw,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  Sparkles,
  Flame,
  Sun,
  CloudSun,
  Snowflake,
  Globe,
  Search,
  Layers,
  Store,
  Tag,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  ArrowUpDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  fmtMillions,
  fmtInt,
  getShortLeaderName,
  getPeriodKey,
  getMonthLabel,
} from '../../data';
import { CLIMATE_CATALOG, CLIMATE_INFO } from '../../config/colombiaGeo';
import {
  ALL_FILTER,
  isFilterActive,
  matchesMultiFilter,
  formatMultiFilterSummary,
  getSingleIncludedItem,
} from '../../utils/multiFilter';
import { computeProductAnalytics } from '../../engine/productEngine';
import { useProductCloudSync } from '../../hooks/useProductCloudSync';
import { useSortableRows } from '../../hooks/useSortableRows';
import MultiSelectFilter from '../common/MultiSelectFilter';
import ExportImageButton from '../common/ExportImageButton';
import ProductImportModal from './ProductImportModal';
import ProductEmailModal from './ProductEmailModal';
import ProductReferenceSection from './ProductReferenceSection';

function ClimateBadge({ climate, compact = false }) {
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
      className={`inline-flex items-center gap-1 rounded-full border font-extrabold whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${info.badgeClass}`}
      title={`${info.label} (${info.tempRange})`}
    >
      <Icon className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      <span>{info.shortLabel}</span>
    </span>
  );
}

function StatusPill({ status }) {
  if (status === 'QUIEBRE') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-[#E11D48] border border-rose-200">
        Quiebre / Bajo
      </span>
    );
  }
  if (status === 'SOBRESTOCK') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
        Sobrestock
      </span>
    );
  }
  if (status === 'ESTRELLA') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-[#059669] border border-emerald-300">
        Estrella
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
      Óptimo
    </span>
  );
}

function SortTh({ label, sortKey, sortHook, align = 'right', className = '' }) {
  const active = sortHook?.sortCfg?.key === sortKey;
  return (
    <th
      onClick={() => sortHook?.toggleSort?.(sortKey)}
      className={`px-2.5 py-2.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-600 cursor-pointer select-none hover:bg-slate-100 whitespace-nowrap ${
        align === 'left' ? 'text-left' : 'text-right'
      } ${className}`}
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

export default function ProductModule({
  config,
  activeCatalogStores = [],
  isAdminUnlocked = false,
  requireAdmin,
  showToast,
  viewerEmail = '',
}) {
  const periodKey = useMemo(
    () => getPeriodKey(config.year, config.monthNum),
    [config.year, config.monthNum]
  );
  const activeMonthLabel = useMemo(
    () => `${getMonthLabel(config.monthNum)} ${config.year}`,
    [config.monthNum, config.year]
  );

  // Sincronización independiente y bajo demanda (solo activa cuando este módulo está montado)
  const {
    storesData,
    productMeta,
    syncStatus,
    syncError,
    saveProductDataset,
    clearProductDataset,
  } = useProductCloudSync({
    enabled: true,
    periodKey,
    catalogStores: activeCatalogStores,
    canWrite: isAdminUnlocked,
  });

  // Filtros fáciles estilo Excel
  const [leaderFilter, setLeaderFilter] = useState(ALL_FILTER);
  const [storeFilter, setStoreFilter] = useState(ALL_FILTER);
  const [canalFilter, setCanalFilter] = useState('ALL');
  const [climateFilter, setClimateFilter] = useState(ALL_FILTER);
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [lineFilter, setLineFilter] = useState(ALL_FILTER);
  const [itemTypeFilter, setItemTypeFilter] = useState('ALL');
  const [tallaFilter, setTallaFilter] = useState(ALL_FILTER);
  const [searchQuery, setSearchQuery] = useState('');

  // Sub-pestañas operativas 360°
  const [activeSection, setActiveSection] = useState('alertas'); // alertas | traslados | lineas | tiendas | referencias
  const [alertSubTab, setAlertSubTab] = useState('quiebres'); // quiebres | sobrestock

  // Modales
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [emailModalState, setEmailModalState] = useState({
    open: false,
    focusMode: 'completo',
    overrideStoreId: null,
    overrideLine: null,
    overrideClimate: null,
  });
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const hasAnyFilter =
    isFilterActive(leaderFilter) ||
    isFilterActive(storeFilter) ||
    canalFilter !== 'ALL' ||
    isFilterActive(climateFilter) ||
    genderFilter !== 'ALL' ||
    isFilterActive(lineFilter) ||
    itemTypeFilter !== 'ALL' ||
    isFilterActive(tallaFilter) ||
    Boolean(searchQuery.trim());

  const resetAllFilters = useCallback(() => {
    setLeaderFilter(ALL_FILTER);
    setStoreFilter(ALL_FILTER);
    setCanalFilter('ALL');
    setClimateFilter(ALL_FILTER);
    setGenderFilter('ALL');
    setLineFilter(ALL_FILTER);
    setItemTypeFilter('ALL');
    setTallaFilter(ALL_FILTER);
    setSearchQuery('');
  }, []);

  // Analítica principal 360°
  const analytics = useMemo(
    () =>
      computeProductAnalytics({
        productStoresData: storesData,
        catalogStores: activeCatalogStores,
        storeNames: config.storeNames || {},
        storeCanals: config.storeCanals || {},
        storeLeaders: config.storeLeaders || {},
        filters: {
          leaderFilter,
          storeFilter,
          canalFilter,
          climateFilter,
          genderFilter,
          lineFilter,
          itemTypeFilter,
          tallaFilter,
          searchQuery,
        },
      }),
    [
      storesData,
      activeCatalogStores,
      config.storeNames,
      config.storeCanals,
      config.storeLeaders,
      leaderFilter,
      storeFilter,
      canalFilter,
      climateFilter,
      genderFilter,
      lineFilter,
      itemTypeFilter,
      tallaFilter,
      searchQuery,
    ]
  );

  // Analítica dedicada cuando se abre un correo directo para 1 tienda o 1 línea+clima específica
  const emailTargetAnalytics = useMemo(() => {
    if (!emailModalState.open) return analytics;
    if (
      !emailModalState.overrideStoreId &&
      !emailModalState.overrideLine &&
      !emailModalState.overrideClimate
    ) {
      return analytics;
    }
    return computeProductAnalytics({
      productStoresData: storesData,
      catalogStores: activeCatalogStores,
      storeNames: config.storeNames || {},
      storeCanals: config.storeCanals || {},
      storeLeaders: config.storeLeaders || {},
      filters: {
        leaderFilter: emailModalState.overrideStoreId ? ALL_FILTER : leaderFilter,
        storeFilter: emailModalState.overrideStoreId
          ? { mode: 'include', items: [emailModalState.overrideStoreId] }
          : storeFilter,
        canalFilter: emailModalState.overrideStoreId ? 'ALL' : canalFilter,
        climateFilter: emailModalState.overrideClimate
          ? { mode: 'include', items: [emailModalState.overrideClimate] }
          : climateFilter,
        genderFilter,
        lineFilter: emailModalState.overrideLine
          ? { mode: 'include', items: [emailModalState.overrideLine] }
          : lineFilter,
        itemTypeFilter,
        tallaFilter,
        searchQuery: '',
      },
    });
  }, [
    emailModalState,
    analytics,
    storesData,
    activeCatalogStores,
    config.storeNames,
    config.storeCanals,
    config.storeLeaders,
    leaderFilter,
    storeFilter,
    canalFilter,
    climateFilter,
    genderFilter,
    lineFilter,
    itemTypeFilter,
    tallaFilter,
  ]);

  // Opciones dinámicas para los filtros estilo Excel
  const leaderOptions = useMemo(
    () =>
      analytics.availableLeaders.map((ld) => ({
        value: ld,
        label: getShortLeaderName(ld),
        sublabel: ld,
      })),
    [analytics.availableLeaders]
  );

  const storeOptions = useMemo(
    () =>
      analytics.allLoadedStores
        .filter((st) => matchesMultiFilter(leaderFilter, st.leader))
        .map((st) => ({
          value: st.id,
          label: `${st.id} · ${st.name}`,
          sublabel: `${st.cityName} · ${st.climateLabel} · ${st.leaderShort}`,
        })),
    [analytics.allLoadedStores, leaderFilter]
  );

  const climateOptions = useMemo(
    () =>
      CLIMATE_CATALOG.map((c) => ({
        value: c.id,
        label: c.label,
        sublabel: c.tempRange,
      })),
    []
  );

  const lineOptions = useMemo(
    () =>
      analytics.availableLines.map((ln) => ({
        value: ln,
        label: ln,
      })),
    [analytics.availableLines]
  );

  const tallaOptions = useMemo(
    () =>
      analytics.availableTallas.map((tl) => ({
        value: tl,
        label: `Talla ${tl}`,
      })),
    [analytics.availableTallas]
  );

  // Títulos legibles de alcance para el generador de correos
  const scopeMeta = useMemo(() => {
    const parts = [];
    const singleStoreId =
      emailModalState.overrideStoreId ||
      getSingleIncludedItem(storeFilter) ||
      (analytics.byStore.length === 1 ? analytics.byStore[0].id : null);

    if (singleStoreId) {
      const st = analytics.allLoadedStores.find((s) => s.id === singleStoreId);
      const title = st
        ? `${st.name} (${st.climateLabel})`
        : `Tienda ${singleStoreId}`;
      return {
        title,
        summary: st
          ? `Tienda ${st.id} · ${st.cityName} · ${st.climateLabel} · Zona ${st.leaderShort}`
          : title,
      };
    }

    if (emailModalState.overrideLine || emailModalState.overrideClimate) {
      const focusParts = [];
      if (emailModalState.overrideLine) focusParts.push(emailModalState.overrideLine);
      if (isFilterActive(leaderFilter)) {
        focusParts.push(
          `Zona: ${formatMultiFilterSummary({
            filter: leaderFilter,
            allLabel: 'Todas',
            pluralNoun: 'zonas',
            getItemLabel: (v) => getShortLeaderName(v),
            genderAllWord: 'Todas',
          })}`
        );
      }
      if (emailModalState.overrideClimate) {
        focusParts.push(
          CLIMATE_INFO[emailModalState.overrideClimate]?.label ||
            emailModalState.overrideClimate
        );
      } else if (isFilterActive(climateFilter)) {
        focusParts.push(
          formatMultiFilterSummary({
            filter: climateFilter,
            allLabel: 'Todos los climas',
            pluralNoun: 'climas',
            getItemLabel: (v) => CLIMATE_INFO[v]?.label || v,
            genderAllWord: 'Todos',
          })
        );
      }
      const title = focusParts.filter(Boolean).join(' · ');
      return { title: title || 'Foco de Reposición', summary: title || 'Foco de Reposición' };
    }

    if (isFilterActive(leaderFilter)) {
      parts.push(
        `Zona: ${formatMultiFilterSummary({
          filter: leaderFilter,
          allLabel: 'Todas',
          pluralNoun: 'zonas',
          getItemLabel: (v) => getShortLeaderName(v),
          genderAllWord: 'Todas',
        })}`
      );
    }
    if (isFilterActive(climateFilter)) {
      parts.push(
        formatMultiFilterSummary({
          filter: climateFilter,
          allLabel: 'Todos los climas',
          pluralNoun: 'climas',
          getItemLabel: (v) => CLIMATE_INFO[v]?.label || v,
          genderAllWord: 'Todos',
        })
      );
    }
    if (isFilterActive(lineFilter)) {
      parts.push(
        `Línea: ${formatMultiFilterSummary({
          filter: lineFilter,
          allLabel: 'Todas',
          pluralNoun: 'líneas',
          genderAllWord: 'Todas',
        })}`
      );
    }
    if (genderFilter !== 'ALL') {
      parts.push(genderFilter === 'H' ? 'Hombre' : 'Mujer');
    }
    if (canalFilter !== 'ALL') {
      parts.push(`Canal ${canalFilter}`);
    }

    return {
      title: parts.length > 0 ? parts.join(' · ') : 'Red Nacional Quest',
      summary:
        parts.length > 0
          ? parts.join(' | ')
          : 'Red Nacional completa (todos los climas y líneas)',
    };
  }, [
    emailModalState,
    storeFilter,
    leaderFilter,
    climateFilter,
    lineFilter,
    genderFilter,
    canalFilter,
    analytics.allLoadedStores,
    analytics.byStore,
  ]);

  // Datos preparados para gráficas
  const topLinesSalesChart = useMemo(
    () =>
      analytics.byLine.slice(0, 12).map((l) => ({
        name: l.name.length > 14 ? `${l.name.slice(0, 13)}…` : l.name,
        fullName: l.name,
        ventaM: Number((l.sales / 1e6).toFixed(1)),
        pptoM: Number((l.ppto / 1e6).toFixed(1)),
        compliance: Number(l.compliance.toFixed(1)),
      })),
    [analytics.byLine]
  );

  const rotationVsPolicyChart = useMemo(
    () =>
      analytics.byLine
        .filter((l) => l.stock > 0 || l.units > 0)
        .slice(0, 12)
        .map((l) => ({
          name: l.name.length > 14 ? `${l.name.slice(0, 13)}…` : l.name,
          fullName: l.name,
          sellThrough: Number(l.sellThrough.toFixed(1)),
          cobertura:
            l.policyCoveragePct !== null
              ? Number(Math.min(240, l.policyCoveragePct).toFixed(1))
              : 0,
          coberturaReal:
            l.policyCoveragePct !== null ? Number(l.policyCoveragePct.toFixed(1)) : null,
          monthsInv: Number(l.monthsInv.toFixed(2)),
        })),
    [analytics.byLine]
  );

  // Ordenamiento de tablas
  const linesSort = useSortableRows(analytics.byLine, 'sales', 'desc');
  const storesSort = useSortableRows(analytics.byStore, 'sales', 'desc');
  const refsSort = useSortableRows(analytics.byReference, 'sales', 'desc');
  const shortagesSort = useSortableRows(analytics.shortageAlerts, 'priorityScore', 'desc');
  const overstockSort = useSortableRows(analytics.overstockAlerts, 'priorityScore', 'desc');

  // Guardar dataset (reemplazar o combinar)
  const handleSaveDataset = async (incomingStoresData, incomingMeta, mergeMode) => {
    const finalStoresData =
      mergeMode === 'merge' ? { ...storesData, ...incomingStoresData } : incomingStoresData;

    const finalMeta = {
      ...incomingMeta,
      matchedStoresCount: Object.keys(finalStoresData).length,
      totalRows: Object.values(finalStoresData).reduce(
        (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
        0
      ),
    };

    const res = await saveProductDataset(finalStoresData, finalMeta);
    if (res?.ok) {
      showToast?.(
        `Informe de producto guardado (${fmtInt(finalMeta.matchedStoresCount)} tiendas sincronizadas en la nube).`
      );
    }
    return res;
  };

  const handleConfirmClear = async () => {
    const res = await clearProductDataset();
    setConfirmClearOpen(false);
    if (res?.ok) {
      resetAllFilters();
      showToast?.(`Datos de producto de ${activeMonthLabel} eliminados correctamente.`);
    } else {
      showToast?.(res?.error || 'No se pudo limpiar la información de producto.');
    }
  };

  const senderName = viewerEmail
    ? `Equipo Comercial Quest (${viewerEmail})`
    : 'Equipo Comercial Quest';

  return (
    <div className="space-y-4">
      {/* MODALES */}
      <ProductImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        catalogStores={activeCatalogStores}
        storeNames={config.storeNames || {}}
        activeMonthLabel={activeMonthLabel}
        existingStoresCount={analytics.counts.loadedStores}
        onSaveDataset={handleSaveDataset}
      />

      <ProductEmailModal
        isOpen={emailModalState.open}
        onClose={() =>
          setEmailModalState({
            open: false,
            focusMode: 'completo',
            overrideStoreId: null,
            overrideLine: null,
            overrideClimate: null,
          })
        }
        analytics={emailTargetAnalytics}
        scopeTitle={scopeMeta.title}
        filterSummary={scopeMeta.summary}
        periodLabel={activeMonthLabel}
        senderName={senderName}
        initialFocusMode={emailModalState.focusMode}
        onShowToast={showToast}
      />

      {/* Modal confirmar limpieza solo de producto */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-[#E11D48]" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-950 text-base">
                  ¿Limpiar datos de Producto de {activeMonthLabel}?
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Esto borra únicamente el informe de inventario y producto del mes activo. Tus{' '}
                  <span className="font-bold text-slate-900">
                    KPIs Comerciales, ventas diarias y tráfico NO se tocan.
                  </span>
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#E11D48] hover:bg-rose-700 text-white cursor-pointer"
              >
                Sí, limpiar producto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BARRA SUPERIOR DEL MÓDULO DE PRODUCTO */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#0D9488] text-white flex items-center justify-center shadow-xs shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-slate-950 tracking-tight">
                Análisis de Producto 360° e Inventario
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-50 text-[#0D9488] border border-teal-200">
                {activeMonthLabel}
              </span>
              {analytics.hasTallas && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-800 border border-indigo-200">
                  Con Tallas
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {syncStatus === 'loading' ? (
                <span className="inline-flex items-center gap-1 text-[#0284C7] font-bold">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Consultando base de producto en la nube...
                </span>
              ) : analytics.hasData ? (
                <>
                  <span className="font-bold text-slate-700">
                    {fmtInt(analytics.counts.loadedStores)} tiendas cargadas
                  </span>{' '}
                  · {fmtInt(productMeta?.totalRows || 0)} líneas/referencias · Clima asignado por
                  ciudad
                  {productMeta?.uploadedAt
                    ? ` · Actualizado ${new Date(productMeta.uploadedAt).toLocaleDateString(
                        'es-CO',
                        { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
                      )}`
                    : ''}
                </>
              ) : (
                'Carga tu informe de producto (Excel o pegado) para activar Sell-Through, alertas por clima, traslados y correos.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analytics.hasData && (
            <button
              type="button"
              onClick={() =>
                setEmailModalState({
                  open: true,
                  focusMode: 'completo',
                  overrideStoreId: null,
                  overrideLine: null,
                  overrideClimate: null,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[#0284C7] hover:bg-sky-700 text-white shadow-xs cursor-pointer"
              title="Generar correo predeterminado al Área de Producto con los filtros activos"
            >
              <Mail className="w-4 h-4" />
              <span>Correo a Producto</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => requireAdmin(() => setImportModalOpen(true))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[#0D9488] hover:bg-teal-700 text-white shadow-xs cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{analytics.hasData ? 'Actualizar Excel Producto' : 'Cargar Excel Producto'}</span>
          </button>

          {analytics.hasData && isAdminUnlocked && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-[#E11D48] border border-slate-200 cursor-pointer"
              title="Limpiar datos de producto del periodo activo"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Error de sincronización producto (si ocurre) */}
      {syncStatus === 'error' && syncError && (
        <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs text-rose-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#E11D48] shrink-0" />
          <span>
            <strong>Aviso nube de producto:</strong> {syncError.short} — {syncError.detail}
          </span>
        </div>
      )}

      {/* ESTADO VACÍO AMIGABLE (SIN DATOS CARGADOS AÚN) */}
      {!analytics.hasData && syncStatus !== 'loading' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-10 text-center max-w-3xl mx-auto space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto">
            <Package className="w-8 h-8 text-[#0D9488]" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-black text-slate-950">
              Tu tablero 360° de Producto está listo para recibir datos
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
              Sube tu archivo Excel nacional (o pega directamente desde Excel) y el tablero
              calculará automáticamente rotación (Sell-Through), cobertura de política de stock,
              clima por tienda, traslados y correos listos para el Área de Producto.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="flex items-center gap-1.5 font-extrabold text-xs text-amber-900">
                <Sun className="w-4 h-4 text-amber-600" />
                <span>Inteligencia por Clima</span>
              </div>
              <p className="text-[11px] text-slate-700 mt-1">
                Cada tienda queda clasificada en Clima Cálido, Templado o Frío para priorizar
                categorías clave (ej. Bermudas en clima cálido o Chaquetas en clima frío).
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200">
              <div className="flex items-center gap-1.5 font-extrabold text-xs text-teal-900">
                <TrendingUp className="w-4 h-4 text-[#0D9488]" />
                <span>Sell-Through y Traslados</span>
              </div>
              <p className="text-[11px] text-slate-700 mt-1">
                Identifica quiebres urgentes, sobrestock lento y cruces directos entre tiendas con
                excedente y tiendas faltantes.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
              <div className="flex items-center gap-1.5 font-extrabold text-xs text-sky-900">
                <Mail className="w-4 h-4 text-[#0284C7]" />
                <span>Correos listos a Producto</span>
              </div>
              <p className="text-[11px] text-slate-700 mt-1">
                Con un clic redacta el correo por tienda, zona, clima o nacional explicando las
                necesidades y su importancia para la venta.
              </p>
            </div>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => requireAdmin(() => setImportModalOpen(true))}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold bg-[#0D9488] hover:bg-teal-700 text-white shadow-md cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Cargar Informe de Producto (Excel o Pegar)</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* CONTENIDO COMPLETO CUANDO HAY DATOS */}
      {analytics.hasData && (
        <>
          {/* BARRA DE FILTROS FÁCILES ESTILO EXCEL */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-4 space-y-3">
            {/* Fila 1: Filtros múltiples estilo Excel */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Zona / Jefe
                </div>
                <MultiSelectFilter
                  value={leaderFilter}
                  onChange={setLeaderFilter}
                  options={leaderOptions}
                  summaryText={formatMultiFilterSummary({
                    filter: leaderFilter,
                    allLabel: 'Todas las zonas',
                    pluralNoun: 'zonas',
                    getItemLabel: (v) => getShortLeaderName(v),
                    genderAllWord: 'Todas',
                  })}
                  title="Filtrar por Zona / Jefe"
                  searchPlaceholder="Buscar jefe de zona..."
                  allWord="Todas"
                  pluralNoun="zonas"
                  buttonClassName="w-full justify-between"
                />
              </div>

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Tienda ({fmtInt(analytics.filteredStores.length)} activas)
                </div>
                <MultiSelectFilter
                  value={storeFilter}
                  onChange={setStoreFilter}
                  options={storeOptions}
                  summaryText={formatMultiFilterSummary({
                    filter: storeFilter,
                    allLabel: 'Todas las tiendas',
                    pluralNoun: 'tiendas',
                    getItemLabel: (id) => config.storeNames?.[id] || id,
                    genderAllWord: 'Todas',
                  })}
                  title="Filtrar por Tienda"
                  searchPlaceholder="Buscar tienda, ciudad o clima..."
                  allWord="Todas"
                  pluralNoun="tiendas"
                  buttonClassName="w-full justify-between"
                />
              </div>

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Clima de la Tienda
                </div>
                <MultiSelectFilter
                  value={climateFilter}
                  onChange={setClimateFilter}
                  options={climateOptions}
                  summaryText={formatMultiFilterSummary({
                    filter: climateFilter,
                    allLabel: 'Todos los climas',
                    pluralNoun: 'climas',
                    getItemLabel: (id) => CLIMATE_INFO[id]?.shortLabel || id,
                    genderAllWord: 'Todos',
                  })}
                  title="Filtrar por Clima"
                  searchPlaceholder="Buscar clima..."
                  allWord="Todos"
                  pluralNoun="climas"
                  buttonClassName="w-full justify-between"
                />
              </div>

              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  Línea de Producto ({fmtInt(analytics.availableLines.length)})
                </div>
                <MultiSelectFilter
                  value={lineFilter}
                  onChange={setLineFilter}
                  options={lineOptions}
                  summaryText={formatMultiFilterSummary({
                    filter: lineFilter,
                    allLabel: 'Todas las líneas',
                    pluralNoun: 'líneas',
                    genderAllWord: 'Todas',
                  })}
                  title="Filtrar por Línea (Ej. Bermuda, Jean...)"
                  searchPlaceholder="Buscar línea (Bermuda, Camiseta...)"
                  allWord="Todas"
                  pluralNoun="líneas"
                  buttonClassName="w-full justify-between"
                />
              </div>
            </div>

            {/* Fila 2: Filtros rápidos + buscador + limpiar */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
              {/* Género */}
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                {[
                  { id: 'ALL', label: 'Todos' },
                  { id: 'H', label: 'Hombre' },
                  { id: 'M', label: 'Mujer' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenderFilter(g.id)}
                    className={`px-2.5 py-1 rounded-md font-extrabold cursor-pointer transition-colors ${
                      genderFilter === g.id
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {/* Canal */}
              <select
                value={canalFilter}
                onChange={(e) => setCanalFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="ALL">Canal: Todos</option>
                <option value="Q">Solo Quest (Q)</option>
                <option value="FQ">Solo Franquicias (FQ)</option>
                <option value="FT">Solo Franquicia Tienda (FT)</option>
                <option value="ECOM">E-Commerce</option>
              </select>

              {/* Tipo: Todos / Básicos / Línea */}
              <select
                value={itemTypeFilter}
                onChange={(e) => setItemTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                <option value="ALL">Portafolio: Todo</option>
                <option value="BASICOS">Solo Básicos / Referencias</option>
                <option value="LINEA">Solo Línea General</option>
              </select>

              {/* Talla (aparece automáticamente cuando el archivo trae tallas) */}
              {analytics.hasTallas && (
                <div className="min-w-[140px]">
                  <MultiSelectFilter
                    value={tallaFilter}
                    onChange={setTallaFilter}
                    options={tallaOptions}
                    summaryText={formatMultiFilterSummary({
                      filter: tallaFilter,
                      allLabel: 'Todas las tallas',
                      pluralNoun: 'tallas',
                      genderAllWord: 'Todas',
                    })}
                    title="Filtrar por Talla"
                    searchPlaceholder="Buscar talla..."
                    allWord="Todas"
                    pluralNoun="tallas"
                  />
                </div>
              )}

              {/* Buscador rápido */}
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar referencia, línea o tienda..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-[#E11D48] border border-rose-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpiar filtros</span>
                </button>
              )}
            </div>
          </div>

          {/* TARJETAS KPI EJECUTIVAS (DESCARGABLE COMO PNG) */}
          <div
            data-export-card="1"
            className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 uppercase tracking-wider truncate">
                  Indicadores Clave de Producto · {scopeMeta.title}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {fmtInt(analytics.filteredStores.length)} tiendas · {fmtInt(analytics.byLine.length)}{' '}
                  líneas activas · {activeMonthLabel}
                </p>
              </div>
              <ExportImageButton
                filename={`kpis_producto_${periodKey}`}
                label="Descargar PNG"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
              {/* KPI 1: Venta vs Ppto */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[10px] font-extrabold uppercase text-slate-500">
                  Venta vs Presupuesto
                </div>
                <div className="text-lg sm:text-xl font-black text-slate-950 mt-0.5">
                  {fmtMillions(analytics.totals.sales)}
                </div>
                <div className="flex items-center justify-between gap-1 text-[11px] mt-1">
                  <span
                    className={`font-extrabold ${
                      analytics.totals.compliance >= 100
                        ? 'text-[#059669]'
                        : analytics.totals.compliance >= 90
                        ? 'text-amber-700'
                        : 'text-[#E11D48]'
                    }`}
                  >
                    {analytics.totals.compliance.toFixed(1)}% cumpl.
                  </span>
                  <span className="text-slate-500">
                    Ppto {fmtMillions(analytics.totals.ppto)}
                  </span>
                </div>
                {analytics.totals.varSalesYoY !== null && (
                  <div
                    className={`text-[11px] font-bold mt-0.5 ${
                      analytics.totals.varSalesYoY >= 0 ? 'text-[#059669]' : 'text-[#E11D48]'
                    }`}
                  >
                    {analytics.totals.varSalesYoY >= 0 ? '▲' : '▼'}{' '}
                    {Math.abs(analytics.totals.varSalesYoY).toFixed(1)}% vs año ant.
                  </div>
                )}
              </div>

              {/* KPI 2: Rotación / Sell-Through */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                <div className="text-[10px] font-extrabold uppercase text-teal-800">
                  Rotación (Sell-Through)
                </div>
                <div className="text-lg sm:text-xl font-black text-[#0F172A] mt-0.5">
                  {analytics.totals.sellThrough.toFixed(1)}%
                </div>
                <div className="text-[11px] text-slate-700 font-semibold mt-1">
                  {fmtInt(analytics.totals.units)} unds vendidas
                </div>
                <div className="text-[11px] text-teal-800 font-bold mt-0.5">
                  {analytics.totals.monthsInv.toFixed(2)} meses de inventario
                </div>
              </div>

              {/* KPI 3: Stock vs Política */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[10px] font-extrabold uppercase text-slate-500">
                  Stock vs Política
                </div>
                <div className="text-lg sm:text-xl font-black text-slate-950 mt-0.5">
                  {fmtInt(analytics.totals.stock)}{' '}
                  <span className="text-xs font-bold text-slate-500">unds</span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[11px] mt-1">
                  <span
                    className={`font-extrabold ${
                      analytics.totals.policyCoveragePct === null
                        ? 'text-slate-600'
                        : analytics.totals.policyCoveragePct < 80
                        ? 'text-[#E11D48]'
                        : analytics.totals.policyCoveragePct > 130
                        ? 'text-amber-700'
                        : 'text-[#059669]'
                    }`}
                  >
                    {analytics.totals.policyCoveragePct !== null
                      ? `${analytics.totals.policyCoveragePct.toFixed(1)}% cobertura`
                      : 'Sin política'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Política: {fmtInt(analytics.totals.policyStock)} (
                  {analytics.totals.stockGap >= 0 ? '+' : ''}
                  {fmtInt(analytics.totals.stockGap)})
                </div>
              </div>

              {/* KPI 4: Rentabilidad y Precio */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[10px] font-extrabold uppercase text-slate-500">
                  Rentabilidad y Precio
                </div>
                <div className="text-lg sm:text-xl font-black text-slate-950 mt-0.5">
                  {analytics.totals.marginPct !== null
                    ? `${analytics.totals.marginPct.toFixed(1)}%`
                    : 'N/A'}
                </div>
                <div className="text-[11px] font-bold mt-1">
                  {analytics.totals.varMarginPP !== null ? (
                    <span
                      className={
                        analytics.totals.varMarginPP >= 0
                          ? 'text-[#059669]'
                          : 'text-[#E11D48]'
                      }
                    >
                      {analytics.totals.varMarginPP >= 0 ? '+' : ''}
                      {analytics.totals.varMarginPP.toFixed(1)} pp vs año ant.
                    </span>
                  ) : (
                    <span className="text-slate-500">Margen ponderado</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-600 font-semibold mt-0.5">
                  Precio prom.: ${fmtInt(Math.round(analytics.totals.avgPrice))}
                </div>
              </div>

              {/* KPI 5: Semáforo 360° */}
              <div className="col-span-2 lg:col-span-1 rounded-xl border border-slate-200 bg-[#0F172A] text-white p-3">
                <div className="text-[10px] font-extrabold uppercase text-slate-300">
                  Alertas Accionables
                </div>
                <div className="grid grid-cols-2 gap-1.5 mt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('alertas');
                      setAlertSubTab('quiebres');
                    }}
                    className="rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 px-2 py-1 text-left cursor-pointer"
                  >
                    <div className="text-[10px] text-rose-200 font-bold">Quiebres</div>
                    <div className="font-black text-sm text-white">
                      {fmtInt(analytics.counts.shortageItems)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('alertas');
                      setAlertSubTab('sobrestock');
                    }}
                    className="rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 px-2 py-1 text-left cursor-pointer"
                  >
                    <div className="text-[10px] text-amber-200 font-bold">Sobrestock</div>
                    <div className="font-black text-sm text-white">
                      {fmtInt(analytics.counts.overstockItems)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('traslados')}
                    className="rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 px-2 py-1 text-left cursor-pointer"
                  >
                    <div className="text-[10px] text-sky-200 font-bold">Traslados</div>
                    <div className="font-black text-sm text-white">
                      {fmtInt(analytics.counts.transfers)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('lineas')}
                    className="rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 px-2 py-1 text-left cursor-pointer"
                  >
                    <div className="text-[10px] text-emerald-200 font-bold">Estrellas</div>
                    <div className="font-black text-sm text-white">
                      {fmtInt(analytics.counts.stars)}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* RECOMENDACIONES DE GESTIÓN AUTOMÁTICAS */}
          {analytics.recommendations.length > 0 && (
            <div
              data-export-card="1"
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0D9488]" />
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 uppercase tracking-wider">
                    Recomendaciones de Gestión y Toma de Decisiones
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setEmailModalState({
                        open: true,
                        focusMode: 'completo',
                        overrideStoreId: null,
                        overrideLine: null,
                        overrideClimate: null,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-[11px] font-extrabold cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Enviar al Área de Producto</span>
                  </button>
                  <ExportImageButton filename={`recomendaciones_producto_${periodKey}`} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {analytics.recommendations.map((rec, i) => {
                  const toneStyle =
                    rec.tone === 'danger'
                      ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                      : rec.tone === 'warning'
                      ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                      : rec.tone === 'success'
                      ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                      : rec.tone === 'purple'
                      ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                      : 'bg-sky-50/80 border-sky-200 text-sky-950';
                  return (
                    <div key={i} className={`rounded-xl border p-3 ${toneStyle}`}>
                      <div className="text-xs font-extrabold leading-snug">{rec.title}</div>
                      <p className="text-[11px] opacity-90 mt-1 leading-relaxed">{rec.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GRÁFICOS ÚTILES (2x2 TODOS DESCARGABLES COMO PNG) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* GRÁFICA 1: Venta vs Presupuesto por Línea */}
            <div
              data-export-card="1"
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
                    Top Líneas · Venta vs Presupuesto ($ Millones)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Compara qué categorías sostienen la venta y dónde está la brecha
                  </p>
                </div>
                <ExportImageButton filename={`venta_vs_ppto_lineas_${periodKey}`} />
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topLinesSalesChart}
                    margin={{ top: 8, right: 12, left: 0, bottom: 42 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      angle={-32}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#334155', fontWeight: 700 }}
                      height={58}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      tickFormatter={(v) => `$${v}M`}
                    />
                    <Tooltip
                      formatter={(val, name) => [`$${val}M`, name]}
                      labelFormatter={(label, payload) =>
                        payload?.[0]?.payload?.fullName || label
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                    <Bar dataKey="pptoM" name="Presupuesto ($M)" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ventaM" name="Venta Real ($M)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* GRÁFICA 2: Rotación (Sell-Through %) vs Cobertura Política (%) */}
            <div
              data-export-card="1"
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
                    Rotación (Sell-Through %) vs Cobertura de Política (%)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Barra alta + línea por debajo de 100% = alta rotación en riesgo de quiebre
                  </p>
                </div>
                <ExportImageButton filename={`sell_through_vs_politica_${periodKey}`} />
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={rotationVsPolicyChart}
                    margin={{ top: 8, right: 12, left: 0, bottom: 42 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      angle={-32}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#334155', fontWeight: 700 }}
                      height={58}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      formatter={(val, name, props) => {
                        if (name === 'Cobertura Política (%)') {
                          const real = props?.payload?.coberturaReal;
                          return [real !== null ? `${real}%` : 'Sin política', name];
                        }
                        return [`${val}%`, name];
                      }}
                      labelFormatter={(label, payload) =>
                        `${payload?.[0]?.payload?.fullName || label} (${
                          payload?.[0]?.payload?.monthsInv ?? 0
                        } meses inv.)`
                      }
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                    <ReferenceLine
                      y={100}
                      stroke="#E11D48"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Política 100%',
                        position: 'insideTopRight',
                        fill: '#E11D48',
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    />
                    <Bar
                      dataKey="sellThrough"
                      name="Sell-Through (%)"
                      fill="#0D9488"
                      radius={[4, 4, 0, 0]}
                    >
                      {rotationVsPolicyChart.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.sellThrough >= 45
                              ? '#059669'
                              : entry.sellThrough >= 25
                              ? '#0284C7'
                              : '#D97706'
                          }
                        />
                      ))}
                    </Bar>
                    <Line
                      type="monotone"
                      dataKey="cobertura"
                      name="Cobertura Política (%)"
                      stroke="#4F46E5"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#4F46E5' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* GRÁFICA 3: Desempeño por Clima de Tienda */}
            <div
              data-export-card="1"
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
                    Desempeño e Inventario por Clima de Tienda
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Toca cualquier clima para filtrar todo el tablero y sus correos
                  </p>
                </div>
                <ExportImageButton filename={`analisis_por_clima_${periodKey}`} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {analytics.byClimate.map((c) => {
                  const isSelected =
                    climateFilter?.mode === 'include' &&
                    climateFilter?.items?.length === 1 &&
                    climateFilter.items[0] === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setClimateFilter(
                          isSelected
                            ? ALL_FILTER
                            : { mode: 'include', items: [c.id] }
                        )
                      }
                      className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-[#0D9488] border-[#0D9488] bg-teal-50/40'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <ClimateBadge climate={c.id} />
                        <span className="text-[11px] font-extrabold text-slate-500">
                          {fmtInt(c.storesCount)} tiendas
                        </span>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-base font-black text-slate-950">
                          {fmtMillions(c.sales)}
                        </span>
                        <span
                          className={`text-xs font-extrabold ${
                            c.compliance >= 100
                              ? 'text-[#059669]'
                              : c.compliance >= 90
                              ? 'text-amber-700'
                              : 'text-[#E11D48]'
                          }`}
                        >
                          {c.compliance.toFixed(1)}% ppto
                        </span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-3 gap-1 text-[10px] pt-1.5 border-t border-slate-200/80">
                        <div>
                          <span className="text-slate-500 block">Sell-Through</span>
                          <span className="font-extrabold text-[#0D9488]">
                            {c.sellThrough.toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Cob. Política</span>
                          <span
                            className={`font-extrabold ${
                              c.policyCoveragePct !== null && c.policyCoveragePct < 80
                                ? 'text-[#E11D48]'
                                : 'text-slate-900'
                            }`}
                          >
                            {c.policyCoveragePct !== null
                              ? `${c.policyCoveragePct.toFixed(0)}%`
                              : 'N/A'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Rentab.</span>
                          <span className="font-extrabold text-slate-900">
                            {c.marginPct !== null ? `${c.marginPct.toFixed(1)}%` : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GRÁFICA 4: Género + Estrellas vs Alertas de Rentabilidad */}
            <div
              data-export-card="1"
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 sm:p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
                    Mix por Género · Estrellas y Alertas de Margen
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Participación en venta, rotación y líneas que requieren atención de precio
                  </p>
                </div>
                <ExportImageButton filename={`genero_y_margen_${periodKey}`} />
              </div>

              {/* Mix Género */}
              <div className="grid grid-cols-2 gap-2.5">
                {analytics.byGender.slice(0, 2).map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
                      <span>{g.name}</span>
                      <span className="text-[#0284C7]">{g.salesShare.toFixed(1)}%</span>
                    </div>
                    <div className="text-sm font-black text-slate-950 mt-0.5">
                      {fmtMillions(g.sales)}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      ST <strong className="text-[#0D9488]">{g.sellThrough.toFixed(1)}%</strong> ·
                      Margen{' '}
                      <strong>
                        {g.marginPct !== null ? `${g.marginPct.toFixed(1)}%` : 'N/A'}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              {/* Top Estrellas vs Alertas de Margen */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-2.5">
                  <div className="text-[11px] font-extrabold text-emerald-900 flex items-center gap-1 mb-1.5">
                    <Flame className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Líneas Estrella (Alta Rotación)</span>
                  </div>
                  {analytics.starLines.length === 0 ? (
                    <div className="text-[11px] text-slate-500">
                      Sin líneas estrella en este filtro.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {analytics.starLines.slice(0, 4).map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between text-[11px] gap-2"
                        >
                          <span className="font-bold text-slate-900 truncate">{s.name}</span>
                          <span className="font-extrabold text-[#059669] shrink-0">
                            ST {s.sellThrough.toFixed(0)}% · {s.compliance.toFixed(0)}% ppto
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-rose-50/60 border border-rose-200 p-2.5">
                  <div className="text-[11px] font-extrabold text-rose-900 flex items-center gap-1 mb-1.5">
                    <TrendingDown className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>Alertas de Margen / Rentabilidad</span>
                  </div>
                  {analytics.marginAlerts.length === 0 ? (
                    <div className="text-[11px] text-slate-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                      <span>Márgenes saludables frente al año anterior.</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {analytics.marginAlerts.slice(0, 4).map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between text-[11px] gap-2"
                        >
                          <span className="font-bold text-slate-900 truncate">{m.name}</span>
                          <span className="font-extrabold text-[#E11D48] shrink-0">
                            {m.marginPct?.toFixed(1)}%
                            {m.varMarginPP !== null
                              ? ` (${m.varMarginPP >= 0 ? '+' : ''}${m.varMarginPP.toFixed(1)} pp)`
                              : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* NAVEGACIÓN DE SECCIONES OPERATIVAS 360° */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="flex items-center gap-1 overflow-x-auto px-3 pt-2.5 border-b border-slate-200 bg-slate-50/80 no-scrollbar">
              {[
                {
                  id: 'alertas',
                  label: `Alertas y Quiebres (${fmtInt(
                    analytics.counts.shortageItems + analytics.counts.overstockItems
                  )})`,
                  icon: ShieldAlert,
                },
                {
                  id: 'traslados',
                  label: `Traslados Sugeridos (${fmtInt(analytics.counts.transfers)})`,
                  icon: ArrowRightLeft,
                },
                {
                  id: 'lineas',
                  label: `Por Línea (${fmtInt(analytics.byLine.length)})`,
                  icon: Layers,
                },
                {
                  id: 'tiendas',
                  label: `Por Tienda y Clima (${fmtInt(analytics.byStore.length)})`,
                  icon: Store,
                },
                {
                  id: 'referencias',
                  label: `Referencias / Básicos (${fmtInt(analytics.byReference.length)})`,
                  icon: Tag,
                },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeSection === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveSection(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-extrabold rounded-t-xl border-t border-x whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-white text-[#0F172A] border-slate-200 -mb-px'
                        : 'bg-transparent text-slate-600 border-transparent hover:text-slate-950'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* SECCIÓN 1: ALERTAS, QUIEBRES POR CLIMA Y SOBRESTOCK */}
            {activeSection === 'alertas' && (
              <div data-export-card="1" className="p-3.5 sm:p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setAlertSubTab('quiebres')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                        alertSubTab === 'quiebres'
                          ? 'bg-[#E11D48] text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      🔴 Quiebres / Reposición ({fmtInt(analytics.counts.shortageItems)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlertSubTab('sobrestock')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                        alertSubTab === 'sobrestock'
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      🟠 Sobrestock / Lento ({fmtInt(analytics.counts.overstockItems)})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEmailModalState({
                          open: true,
                          focusMode: alertSubTab === 'quiebres' ? 'quiebres' : 'sobrestock',
                          overrideStoreId: null,
                          overrideLine: null,
                          overrideClimate: null,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#0284C7] hover:bg-sky-700 text-white cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>
                        {alertSubTab === 'quiebres'
                          ? 'Correo de Reposición Urgente'
                          : 'Correo de Evacuación Sobrestock'}
                      </span>
                    </button>
                    <ExportImageButton filename={`alertas_${alertSubTab}_${periodKey}`} />
                  </div>
                </div>

                {alertSubTab === 'quiebres' ? (
                  <>
                    {/* Tarjetas resumen por Línea (TODAS las tiendas con necesidad en tu alcance) */}
                    {(analytics.shortageSummaryByLine || []).length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                          Necesidades de Reposición por Línea (incluye TODAS las tiendas bajo
                          política de stock)
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {(analytics.shortageSummaryByLine || []).slice(0, 6).map((g) => (
                            <div
                              key={g.key}
                              className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                                g.isClimatePriority
                                  ? 'bg-rose-50/70 border-rose-300'
                                  : 'bg-slate-50 border-slate-200'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="font-black text-sm text-slate-950">
                                    {g.descLinea}
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1">
                                    {Object.entries(g.climateCounts || {})
                                      .sort((a, b) => b[1] - a[1])
                                      .map(([cid, cnt]) => (
                                        <span
                                          key={cid}
                                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border text-[10px] font-extrabold ${
                                            (CLIMATE_INFO[cid] || CLIMATE_INFO.TEMPLADO).badgeClass
                                          }`}
                                        >
                                          {cnt} {(CLIMATE_INFO[cid] || CLIMATE_INFO.TEMPLADO).shortLabel}
                                        </span>
                                      ))}
                                  </div>
                                </div>
                                {g.isClimatePriority && (
                                  <div className="text-[10px] font-extrabold text-[#E11D48] mt-1">
                                    ★ Prioridad climática: {g.climateReason}
                                  </div>
                                )}
                                <div className="grid grid-cols-3 gap-1 mt-2 text-[11px]">
                                  <div>
                                    <span className="text-slate-500 block text-[10px]">
                                      Faltan
                                    </span>
                                    <span className="font-black text-[#E11D48]">
                                      +{fmtInt(g.missingUnits)} und
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block text-[10px]">
                                      Cobertura
                                    </span>
                                    <span className="font-extrabold text-slate-900">
                                      {g.policyCoveragePct.toFixed(0)}%
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-500 block text-[10px]">
                                      Riesgo venta
                                    </span>
                                    <span className="font-extrabold text-slate-900">
                                      {fmtMillions(g.salesAtRisk)}
                                    </span>
                                  </div>
                                </div>
                                <div className="text-[10px] text-slate-700 font-semibold mt-1.5">
                                  {fmtInt(g.affectedStoresCount)} tienda(s) necesitan reposición
                                  {g.criticalStoresCount > 0
                                    ? ` (${g.criticalStoresCount} críticas)`
                                    : ''}{' '}
                                  · ST {g.sellThrough.toFixed(0)}%
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setEmailModalState({
                                    open: true,
                                    focusMode: 'quiebres',
                                    overrideStoreId: null,
                                    overrideLine: g.descLinea,
                                    overrideClimate: null,
                                  })
                                }
                                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-[#0284C7] border border-sky-200 text-[11px] font-extrabold cursor-pointer"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                <span>
                                  Crear correo para {g.descLinea} ({g.affectedStoresCount} tdas)
                                </span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tabla detallada de TODAS las tiendas que necesitan reposición */}
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <SortTh label="Tienda" sortKey="storeName" sortHook={shortagesSort} align="left" />
                            <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                              Clima
                            </th>
                            <SortTh label="Línea / Ref" sortKey="descLinea" sortHook={shortagesSort} align="left" />
                            <th className="px-2.5 py-2.5 text-center text-[11px] font-extrabold uppercase text-slate-600">
                              Urgencia
                            </th>
                            <SortTh label="Venta" sortKey="sales" sortHook={shortagesSort} />
                            <SortTh label="Unds Vend." sortKey="units" sortHook={shortagesSort} />
                            <SortTh label="Stock" sortKey="stock" sortHook={shortagesSort} />
                            <SortTh label="Política" sortKey="policyStock" sortHook={shortagesSort} />
                            <SortTh label="Faltan" sortKey="missingUnits" sortHook={shortagesSort} />
                            <SortTh label="% Cob." sortKey="policyCoveragePct" sortHook={shortagesSort} />
                            <SortTh label="Meses" sortKey="monthsInv" sortHook={shortagesSort} />
                            <SortTh label="Sell-Through" sortKey="sellThrough" sortHook={shortagesSort} />
                            <SortTh label="Venta Riesgo" sortKey="salesAtRisk" sortHook={shortagesSort} />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {shortagesSort.sortedRows.length === 0 ? (
                            <tr>
                              <td colSpan={13} className="p-6 text-center text-slate-500">
                                Todas las tiendas del filtro están cubiertas frente a su política
                                de stock.
                              </td>
                            </tr>
                          ) : (
                            shortagesSort.sortedRows.slice(0, 150).map((a) => (
                              <tr key={a.key} className="hover:bg-slate-50">
                                <td className="px-2.5 py-2 font-bold text-slate-900">
                                  <div>{a.storeName}</div>
                                  <div className="text-[10px] text-slate-500 font-normal">
                                    {a.leaderShort} · {a.cityName}
                                  </div>
                                </td>
                                <td className="px-2.5 py-2">
                                  <ClimateBadge climate={a.climate} compact />
                                </td>
                                <td className="px-2.5 py-2">
                                  <div className="font-extrabold text-slate-900 flex items-center gap-1">
                                    <span>{a.descLinea}</span>
                                    {a.isClimatePriority && (
                                      <span
                                        title={`Prioridad en ${a.climateLabel}: ${a.climateReason}`}
                                        className="text-[10px] px-1.5 py-0.2 rounded bg-rose-100 text-[#E11D48] font-extrabold"
                                      >
                                        Clima★
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {a.genderLabel}
                                    {a.isBasic ? ` · Básico ${a.ref2}` : ''}
                                    {a.talla ? ` · Talla ${a.talla}` : ''}
                                  </div>
                                </td>
                                <td className="px-2.5 py-2 text-center">
                                  <span
                                    className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                      a.severity === 'CRITICO'
                                        ? 'bg-rose-100 text-[#E11D48] border-rose-200'
                                        : a.severity === 'ALTO'
                                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                                        : 'bg-sky-50 text-sky-800 border-sky-200'
                                    }`}
                                  >
                                    {a.severity === 'CRITICO'
                                      ? 'Crítico'
                                      : a.severity === 'ALTO'
                                      ? 'Alta'
                                      : 'Reposición'}
                                  </span>
                                </td>
                                <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                                  {fmtMillions(a.sales)}
                                </td>
                                <td className="px-2.5 py-2 text-right font-bold text-slate-800">
                                  {fmtInt(a.units)}
                                </td>
                                <td className="px-2.5 py-2 text-right font-extrabold text-[#E11D48]">
                                  {fmtInt(a.stock)}
                                </td>
                                <td className="px-2.5 py-2 text-right font-semibold text-slate-700">
                                  {fmtInt(Math.round(a.policyStock))}
                                </td>
                                <td className="px-2.5 py-2 text-right font-black text-[#E11D48]">
                                  +{fmtInt(a.missingUnits)}
                                </td>
                                <td className="px-2.5 py-2 text-right font-bold">
                                  {a.policyCoveragePct.toFixed(0)}%
                                </td>
                                <td className="px-2.5 py-2 text-right font-semibold text-slate-700">
                                  {(a.monthsInv ?? 0).toFixed(2)}
                                </td>
                                <td className="px-2.5 py-2 text-right font-extrabold text-[#0D9488]">
                                  {a.sellThrough.toFixed(0)}%
                                </td>
                                <td className="px-2.5 py-2 text-right font-extrabold text-slate-900">
                                  {fmtMillions(a.salesAtRisk)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  /* TABLA DE SOBRESTOCK */
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <SortTh label="Tienda" sortKey="storeName" sortHook={overstockSort} align="left" />
                          <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                            Clima
                          </th>
                          <SortTh label="Línea / Ref" sortKey="descLinea" sortHook={overstockSort} align="left" />
                          <SortTh label="Venta" sortKey="sales" sortHook={overstockSort} />
                          <SortTh label="Unds Vend." sortKey="units" sortHook={overstockSort} />
                          <SortTh label="Stock" sortKey="stock" sortHook={overstockSort} />
                          <SortTh label="Política" sortKey="policyStock" sortHook={overstockSort} />
                          <SortTh label="Excedente" sortKey="excessUnits" sortHook={overstockSort} />
                          <SortTh label="Meses Inv." sortKey="monthsInv" sortHook={overstockSort} />
                          <SortTh label="Sell-Through" sortKey="sellThrough" sortHook={overstockSort} />
                          <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                            Sugerencia
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overstockSort.sortedRows.length === 0 ? (
                          <tr>
                            <td colSpan={11} className="p-6 text-center text-slate-500">
                              Sin alertas críticas de sobrestock en este filtro.
                            </td>
                          </tr>
                        ) : (
                          overstockSort.sortedRows.slice(0, 100).map((ov) => (
                            <tr key={ov.key} className="hover:bg-slate-50">
                              <td className="px-2.5 py-2 font-bold text-slate-900">
                                <div>{ov.storeName}</div>
                                <div className="text-[10px] text-slate-500 font-normal">
                                  {ov.leaderShort} · {ov.cityName}
                                </div>
                              </td>
                              <td className="px-2.5 py-2">
                                <ClimateBadge climate={ov.climate} compact />
                              </td>
                              <td className="px-2.5 py-2">
                                <div className="font-extrabold text-slate-900">
                                  {ov.descLinea}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {ov.genderLabel}
                                  {ov.isBasic ? ` · Básico ${ov.ref2}` : ''}
                                </div>
                              </td>
                              <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                                {fmtMillions(ov.sales)}
                              </td>
                              <td className="px-2.5 py-2 text-right font-bold text-slate-800">
                                {fmtInt(ov.units)}
                              </td>
                              <td className="px-2.5 py-2 text-right font-extrabold text-amber-800">
                                {fmtInt(ov.stock)}
                              </td>
                              <td className="px-2.5 py-2 text-right text-slate-700">
                                {fmtInt(Math.round(ov.policyStock))}
                              </td>
                              <td className="px-2.5 py-2 text-right font-black text-amber-700">
                                +{fmtInt(ov.excessUnits)}
                              </td>
                              <td className="px-2.5 py-2 text-right font-extrabold text-slate-900">
                                {ov.monthsInv.toFixed(2)} m
                              </td>
                              <td className="px-2.5 py-2 text-right font-bold text-[#E11D48]">
                                {ov.sellThrough.toFixed(0)}%
                              </td>
                              <td className="px-2.5 py-2 text-[11px] text-slate-700 max-w-xs">
                                {ov.climateReason}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SECCIÓN 2: TRASLADOS SUGERIDOS ENTRE TIENDAS */}
            {activeSection === 'traslados' && (
              <div data-export-card="1" className="p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                      Sugerido Inteligente de Traslados entre Tiendas
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Cruza tiendas con sobrestock frente a tiendas en quiebre de la misma
                      referencia/línea, priorizando cercanía y clima afín
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEmailModalState({
                          open: true,
                          focusMode: 'sobrestock',
                          overrideStoreId: null,
                          overrideLine: null,
                          overrideClimate: null,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#0284C7] hover:bg-sky-700 text-white cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Solicitar Traslados por Correo</span>
                    </button>
                    <ExportImageButton filename={`traslados_sugeridos_${periodKey}`} />
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                          Producto
                        </th>
                        <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                          Sale de (Sobrestock)
                        </th>
                        <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                          Entra a (Quiebre)
                        </th>
                        <th className="px-2.5 py-2.5 text-right text-[11px] font-extrabold uppercase text-slate-600">
                          Unds Mover
                        </th>
                        <th className="px-2.5 py-2.5 text-right text-[11px] font-extrabold uppercase text-slate-600">
                          Valor Est.
                        </th>
                        <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                          Justificación Comercial / Clima
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.transferSuggestions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-500">
                            No se encontraron cruces directos de traslado en el alcance actual
                            (prueba ampliando el filtro de tiendas o zonas).
                          </td>
                        </tr>
                      ) : (
                        analytics.transferSuggestions.map((tr) => (
                          <tr key={tr.id} className="hover:bg-slate-50">
                            <td className="px-2.5 py-2">
                              <div className="font-extrabold text-slate-950">{tr.descLinea}</div>
                              <div className="text-[10px] text-slate-500">
                                {tr.genderLabel}
                                {tr.isBasic ? ` · Básico ${tr.ref2}` : ''}
                                {tr.talla ? ` · Talla ${tr.talla}` : ''}
                              </div>
                            </td>
                            <td className="px-2.5 py-2">
                              <div className="font-bold text-slate-900">{tr.fromStoreName}</div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <ClimateBadge climate={tr.fromClimate} compact />
                                <span className="text-[10px] text-amber-800 font-bold">
                                  Stock {fmtInt(tr.fromStock)} / Pol. {fmtInt(tr.fromPolicy)}
                                </span>
                              </div>
                            </td>
                            <td className="px-2.5 py-2">
                              <div className="font-bold text-slate-900">{tr.toStoreName}</div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <ClimateBadge climate={tr.toClimate} compact />
                                <span className="text-[10px] text-[#E11D48] font-bold">
                                  Stock {fmtInt(tr.toStock)} / Pol. {fmtInt(tr.toPolicy)}
                                </span>
                              </div>
                            </td>
                            <td className="px-2.5 py-2 text-right font-black text-[#0D9488] text-sm">
                              {fmtInt(tr.unitsToMove)}
                            </td>
                            <td className="px-2.5 py-2 text-right font-extrabold text-slate-900">
                              {fmtMillions(tr.estimatedValue)}
                            </td>
                            <td className="px-2.5 py-2 text-[11px] text-slate-700 max-w-xs">
                              {tr.reason}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SECCIÓN 3: RESUMEN POR LÍNEA */}
            {activeSection === 'lineas' && (
              <div data-export-card="1" className="p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                      Desempeño Completo por Línea de Producto
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Haz clic en cualquier columna para ordenar · Toca el nombre de una línea para
                      filtrarla
                    </p>
                  </div>
                  <ExportImageButton filename={`resumen_por_linea_${periodKey}`} />
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <SortTh label="Línea" sortKey="name" sortHook={linesSort} align="left" />
                        <SortTh label="Venta" sortKey="sales" sortHook={linesSort} />
                        <SortTh label="Ppto" sortKey="ppto" sortHook={linesSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortHook={linesSort} />
                        <SortTh label="Crec. LY" sortKey="varSalesYoY" sortHook={linesSort} />
                        <SortTh label="Unds" sortKey="units" sortHook={linesSort} />
                        <SortTh label="Stock" sortKey="stock" sortHook={linesSort} />
                        <SortTh label="Política" sortKey="policyStock" sortHook={linesSort} />
                        <SortTh label="% Cob." sortKey="policyCoveragePct" sortHook={linesSort} />
                        <SortTh label="Sell-Through" sortKey="sellThrough" sortHook={linesSort} />
                        <SortTh label="Meses" sortKey="monthsInv" sortHook={linesSort} />
                        <SortTh label="Rentab." sortKey="marginPct" sortHook={linesSort} />
                        <th className="px-2.5 py-2.5 text-center text-[11px] font-extrabold uppercase text-slate-600">
                          Estado
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {linesSort.sortedRows.map((l) => (
                        <tr key={l.id} className="hover:bg-slate-50">
                          <td className="px-2.5 py-2 font-extrabold text-slate-950">
                            <button
                              type="button"
                              onClick={() =>
                                setLineFilter({ mode: 'include', items: [l.name] })
                              }
                              className="hover:text-[#0284C7] hover:underline text-left cursor-pointer"
                            >
                              {l.name}
                            </button>
                            <div className="text-[10px] text-slate-400 font-normal">
                              Part. {l.salesShare.toFixed(1)}% · {l.storesCount} tdas
                            </div>
                          </td>
                          <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                            {fmtMillions(l.sales)}
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {fmtMillions(l.ppto)}
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right font-extrabold ${
                              l.compliance >= 100
                                ? 'text-[#059669]'
                                : l.compliance >= 90
                                ? 'text-amber-700'
                                : 'text-[#E11D48]'
                            }`}
                          >
                            {l.compliance.toFixed(1)}%
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right font-bold ${
                              l.varSalesYoY === null
                                ? 'text-slate-400'
                                : l.varSalesYoY >= 0
                                ? 'text-[#059669]'
                                : 'text-[#E11D48]'
                            }`}
                          >
                            {l.varSalesYoY !== null
                              ? `${l.varSalesYoY >= 0 ? '+' : ''}${l.varSalesYoY.toFixed(1)}%`
                              : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold">
                            {fmtInt(l.units)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold">
                            {fmtInt(l.stock)}
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {fmtInt(l.policyStock)}
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right font-extrabold ${
                              l.policyCoveragePct === null
                                ? 'text-slate-400'
                                : l.policyCoveragePct < 65
                                ? 'text-[#E11D48]'
                                : l.policyCoveragePct > 150
                                ? 'text-amber-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {l.policyCoveragePct !== null
                              ? `${l.policyCoveragePct.toFixed(0)}%`
                              : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right font-black text-[#0D9488]">
                            {l.sellThrough.toFixed(1)}%
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-700">
                            {l.monthsInv.toFixed(2)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold">
                            {l.marginPct !== null ? `${l.marginPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-center">
                            <StatusPill status={l.inventoryStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SECCIÓN 4: POR TIENDA Y CLIMA (CON CORREO DIRECTO POR TIENDA) */}
            {activeSection === 'tiendas' && (
              <div data-export-card="1" className="p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                      Inventario y Rotación por Tienda (con Clima y Correo Directo)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Usa el botón de correo en cualquier tienda para generar su solicitud exacta al
                      Área de Producto
                    </p>
                  </div>
                  <ExportImageButton filename={`producto_por_tienda_${periodKey}`} />
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <SortTh label="Tienda" sortKey="name" sortHook={storesSort} align="left" />
                        <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                          Clima
                        </th>
                        <SortTh label="Venta" sortKey="sales" sortHook={storesSort} />
                        <SortTh label="% Cumpl." sortKey="compliance" sortHook={storesSort} />
                        <SortTh label="Stock" sortKey="stock" sortHook={storesSort} />
                        <SortTh label="Política" sortKey="policyStock" sortHook={storesSort} />
                        <SortTh label="% Cob." sortKey="policyCoveragePct" sortHook={storesSort} />
                        <SortTh label="Sell-Through" sortKey="sellThrough" sortHook={storesSort} />
                        <SortTh label="Rentab." sortKey="marginPct" sortHook={storesSort} />
                        <SortTh label="Quiebres" sortKey="outOfStockRows" sortHook={storesSort} />
                        <th
                          data-export-ignore="1"
                          className="px-2.5 py-2.5 text-center text-[11px] font-extrabold uppercase text-slate-600"
                        >
                          Correo
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {storesSort.sortedRows.map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50">
                          <td className="px-2.5 py-2">
                            <div className="font-extrabold text-slate-950">{st.name}</div>
                            <div className="text-[10px] text-slate-500">
                              {st.cityName} · {st.leaderShort}
                            </div>
                          </td>
                          <td className="px-2.5 py-2">
                            <ClimateBadge climate={st.climate} compact />
                          </td>
                          <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                            {fmtMillions(st.sales)}
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right font-extrabold ${
                              st.compliance >= 100
                                ? 'text-[#059669]'
                                : st.compliance >= 90
                                ? 'text-amber-700'
                                : 'text-[#E11D48]'
                            }`}
                          >
                            {st.compliance.toFixed(1)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold">
                            {fmtInt(st.stock)}
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {fmtInt(st.policyStock)}
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right font-extrabold ${
                              st.policyCoveragePct === null
                                ? 'text-slate-400'
                                : st.policyCoveragePct < 70
                                ? 'text-[#E11D48]'
                                : st.policyCoveragePct > 140
                                ? 'text-amber-700'
                                : 'text-[#059669]'
                            }`}
                          >
                            {st.policyCoveragePct !== null
                              ? `${st.policyCoveragePct.toFixed(0)}%`
                              : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right font-black text-[#0D9488]">
                            {st.sellThrough.toFixed(1)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold">
                            {st.marginPct !== null ? `${st.marginPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right font-extrabold text-[#E11D48]">
                            {fmtInt(st.outOfStockRows + st.lowStockRows)}
                          </td>
                          <td data-export-ignore="1" className="px-2.5 py-2 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setEmailModalState({
                                  open: true,
                                  focusMode: 'completo',
                                  overrideStoreId: st.id,
                                  overrideLine: null,
                                  overrideClimate: null,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-[11px] font-extrabold cursor-pointer"
                              title={`Generar correo al Área de Producto para ${st.name}`}
                            >
                              <Mail className="w-3 h-3" />
                              <span>Enviar</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SECCIÓN 5: REFERENCIAS / BÁSICOS */}
            {activeSection === 'referencias' && (
              <div data-export-card="1" className="p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                      Detalle por Referencia y Básicos (Top 100 por orden activo)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Usa el filtro &ldquo;Solo Básicos / Referencias&rdquo; arriba para aislar
                      básicos de línea general
                    </p>
                  </div>
                  <ExportImageButton filename={`detalle_referencias_${periodKey}`} />
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <SortTh label="Línea" sortKey="descLinea" sortHook={refsSort} align="left" />
                        <SortTh label="Referencia 2" sortKey="ref2" sortHook={refsSort} align="left" />
                        <th className="px-2.5 py-2.5 text-left text-[11px] font-extrabold uppercase text-slate-600">
                          Género / Tipo
                        </th>
                        <SortTh label="Tdas" sortKey="storesCount" sortHook={refsSort} />
                        <SortTh label="Venta" sortKey="sales" sortHook={refsSort} />
                        <SortTh label="Unds" sortKey="units" sortHook={refsSort} />
                        <SortTh label="Stock" sortKey="stock" sortHook={refsSort} />
                        <SortTh label="Política" sortKey="policyStock" sortHook={refsSort} />
                        <SortTh label="Sell-Through" sortKey="sellThrough" sortHook={refsSort} />
                        <SortTh label="Rentab." sortKey="marginPct" sortHook={refsSort} />
                        <SortTh label="Precio Prom." sortKey="avgPrice" sortHook={refsSort} />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {refsSort.sortedRows.slice(0, 100).map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="px-2.5 py-2 font-extrabold text-slate-950">
                            {r.descLinea}
                            {r.talla ? ` · Talla ${r.talla}` : ''}
                          </td>
                          <td className="px-2.5 py-2 font-mono text-[11px] font-bold text-slate-800">
                            {r.ref2}
                          </td>
                          <td className="px-2.5 py-2">
                            <span className="text-[11px] font-semibold text-slate-700">
                              {r.genderLabel}
                            </span>{' '}
                            <span
                              className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                r.isBasic
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {r.isBasic ? 'Básico' : 'Línea'}
                            </span>
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {fmtInt(r.storesCount)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-extrabold text-slate-950">
                            {fmtMillions(r.sales)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold">
                            {fmtInt(r.units)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold">
                            {fmtInt(r.stock)}
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {fmtInt(r.policyStock)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-black text-[#0D9488]">
                            {r.sellThrough.toFixed(1)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold">
                            {r.marginPct !== null ? `${r.marginPct.toFixed(1)}%` : '—'}
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-700">
                            ${fmtInt(Math.round(r.avgPrice))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* FILTRO Y VISUAL INDEPENDIENTE POR REFERENCIA AL FINAL DE LA HOJA */}
          <ProductReferenceSection
            productStoresData={storesData}
            filteredStores={analytics.filteredStores}
            genderFilter={genderFilter}
            lineFilter={lineFilter}
            tallaFilter={tallaFilter}
            scopeTitle={scopeMeta.title}
            periodKey={periodKey}
          />
        </>
      )}
    </div>
  );
}
