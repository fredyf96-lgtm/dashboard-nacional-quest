import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  MapPin,
  Maximize2,
  Minimize2,
  Search,
  Globe2,
  Store,
  TrendingUp,
  X,
  Eye,
  ArrowLeft,
  Navigation,
} from 'lucide-react';
import {
  fmtCOP,
  fmtMillions,
  fmtThousandsK,
  fmtPct,
  fmtDec,
  fmtInt,
} from '../../data';
import {
  COLOMBIA_REGIONS,
  REGION_BY_ID,
  aggregateRegionalAnalytics,
} from '../../config/colombiaGeo';
import { getSignedTextColor } from '../../utils/chartHelpers';
import { useSortableRows } from '../../hooks/useSortableRows';
import SortTh from '../common/SortTh';
import ScopeFilterBar from '../layout/ScopeFilterBar';
import ColombiaInteractiveMap from '../map/ColombiaInteractiveMap';
import ExportImageButton from '../common/ExportImageButton';
import { useDashboard } from '../../context/DashboardContext';

const INDICATOR_OPTIONS = [
  { id: 'sales', label: 'Venta ($M)', short: 'Venta' },
  { id: 'compliance', label: '% Cumplimiento', short: '% Cump.' },
  { id: 'varSalesYoY', label: 'Crec. vs Año Pasado (%) · Comp.', short: 'Crec. LY' },
  { id: 'debt', label: 'Deuda / Colchón ($M)', short: 'Deuda/Col.' },
  { id: 'conversion', label: 'Conversión (%)', short: 'Conv.' },
  { id: 'apf', label: 'APF (Art./Fact.)', short: 'APF' },
  { id: 'ppf', label: 'PPF (Ticket $k)', short: 'PPF' },
  { id: 'impactNet', label: 'Venta Perdida / A Favor ($M)', short: 'Vta Perd.' },
];

function getMetricNumericValue(item, indicator) {
  if (!item) return null;
  if (indicator === 'sales') return item.sales;
  if (indicator === 'compliance') return item.compliance;
  if (indicator === 'varSalesYoY') return item.varSalesYoY;
  if (indicator === 'debt') return item.debt;
  if (indicator === 'conversion') return item.conversion;
  if (indicator === 'apf') return item.apf;
  if (indicator === 'ppf') return item.ppf;
  if (indicator === 'impactNet') return item.impactNet;
  return item.sales;
}

function formatMetricBadge(item, indicator) {
  if (!item) return '—';
  if (indicator === 'sales') return fmtMillions(item.sales, 1);
  if (indicator === 'compliance') return fmtPct(item.compliance, 1);
  if (indicator === 'varSalesYoY') {
    if (item.varSalesYoY === null) {
      return item.isAllNewStores || item.isNewStore ? 'Nueva' : '—';
    }
    return fmtPct(item.varSalesYoY, 1, true);
  }
  if (indicator === 'debt') return fmtMillions(item.debt, 1, true);
  if (indicator === 'conversion') {
    return item.conversion !== null ? fmtPct(item.conversion, 1) : 'N/A';
  }
  if (indicator === 'apf') return fmtDec(item.apf, 2);
  if (indicator === 'ppf') return fmtThousandsK(item.ppf);
  if (indicator === 'impactNet') return fmtMillions(item.impactNet, 1, true);
  return fmtMillions(item.sales, 1);
}

function getMarkerColor(item, indicator, config) {
  if (!item) return '#64748B';
  if (indicator === 'sales') {
    return item.compliance >= 100
      ? '#059669'
      : item.compliance >= 90
      ? '#0284C7'
      : '#0D9488';
  }
  if (indicator === 'compliance') {
    if (item.ppto <= 0) return '#64748B';
    if (item.compliance >= 100) return '#059669';
    if (item.compliance >= 92) return '#D97706';
    return '#E11D48';
  }
  if (indicator === 'varSalesYoY') {
    if (item.varSalesYoY === null) {
      return item.isAllNewStores || item.isNewStore ? '#0284C7' : '#94A3B8';
    }
    return item.varSalesYoY >= 0 ? '#059669' : '#E11D48';
  }
  if (indicator === 'debt' || indicator === 'impactNet') {
    const val = indicator === 'debt' ? item.debt : item.impactNet;
    return val >= 0 ? '#059669' : '#E11D48';
  }
  if (indicator === 'conversion') {
    if (item.conversion === null) return '#94A3B8';
    const target = Number(config?.targetConversion) || 20;
    return item.conversion >= target
      ? '#059669'
      : item.conversion >= target - 3
      ? '#D97706'
      : '#E11D48';
  }
  if (indicator === 'apf') {
    const target = Number(config?.targetAPF) || 2.1;
    return item.apf >= target
      ? '#059669'
      : item.apf >= target - 0.15
      ? '#D97706'
      : '#E11D48';
  }
  if (indicator === 'ppf') {
    const target = Number(config?.targetPPF) || 185000;
    return item.ppf >= target
      ? '#059669'
      : item.ppf >= target * 0.92
      ? '#D97706'
      : '#E11D48';
  }
  return '#0D9488';
}

export default function RegionesTab() {
  const {
    analytics,
    config,
    dateRangeLabel,
    activeScopeLabel,
    rankingIndicator,
    setRankingIndicator,
    setStoreFilter,
    setActiveTab,
  } = useDashboard();

  const [regionFilter, setRegionFilter] = useState('ALL');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [citySearch, setCitySearch] = useState('');
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [selectedStoreId, setSelectedStoreId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [labelMode, setLabelMode] = useState('smart'); // 'smart' | 'all' | 'none'
  const [focusTrigger, setFocusTrigger] = useState(0);
  const mapExportRef = useRef(null);

  const mapIndicator = INDICATOR_OPTIONS.some((o) => o.id === rankingIndicator)
    ? rankingIndicator
    : 'sales';

  const regionalData = useMemo(
    () => aggregateRegionalAnalytics(analytics.storesList || []),
    [analytics.storesList]
  );

  // Ciudades disponibles en la región seleccionada para el filtro desplegable de Ciudad
  const cityDropdownOptions = useMemo(() => {
    return regionalData.cities
      .filter((c) => !c.isVirtual && (regionFilter === 'ALL' || c.regionId === regionFilter))
      .sort((a, b) => b.storesCount - a.storesCount || b.sales - a.sales);
  }, [regionalData.cities, regionFilter]);

  const filteredCities = useMemo(() => {
    const q = citySearch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

    return regionalData.cities
      .filter((c) => {
        if (regionFilter !== 'ALL' && c.regionId !== regionFilter) return false;
        if (cityFilter !== 'ALL' && c.id !== cityFilter) return false;
        if (!q) return true;
        const normCity = `${c.name} ${c.departmentName} ${c.regionName}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        return normCity.includes(q);
      })
      .sort((a, b) => {
        const va = getMetricNumericValue(a, mapIndicator);
        const vb = getMetricNumericValue(b, mapIndicator);
        if (va === null && vb === null) return b.sales - a.sales;
        if (va === null) return 1;
        if (vb === null) return -1;
        return vb - va;
      });
  }, [regionalData.cities, regionFilter, cityFilter, citySearch, mapIndicator]);

  const physicalCities = useMemo(
    () => filteredCities.filter((c) => !c.isVirtual),
    [filteredCities]
  );

  const virtualCity = useMemo(
    () => filteredCities.find((c) => c.isVirtual) || null,
    [filteredCities]
  );

  // Ciudad enfocada en modo tiendas (cuando se selecciona una ciudad en el filtro)
  const focusedCityObj = useMemo(() => {
    if (cityFilter === 'ALL') return null;
    return regionalData.cities.find((c) => c.id === cityFilter) || null;
  }, [cityFilter, regionalData.cities]);

  const mapMode = focusedCityObj && !focusedCityObj.isVirtual ? 'stores' : 'cities';

  const activeCity = useMemo(() => {
    if (focusedCityObj) return focusedCityObj;
    if (selectedCityId) {
      return filteredCities.find((c) => c.id === selectedCityId) || null;
    }
    return null;
  }, [focusedCityObj, selectedCityId, filteredCities]);

  const activeStore = useMemo(() => {
    if (!focusedCityObj || !selectedStoreId) return null;
    return focusedCityObj.stores.find((s) => s.id === selectedStoreId) || null;
  }, [focusedCityObj, selectedStoreId]);

  const citiesTableSort = useSortableRows(filteredCities, 'sales', 'desc');

  const handleSelectRegion = useCallback((nextRegionId) => {
    setRegionFilter(nextRegionId);
    setCityFilter('ALL');
    setSelectedCityId(null);
    setSelectedStoreId(null);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleSelectCityFilter = useCallback((nextCityId) => {
    setCityFilter(nextCityId);
    setSelectedCityId(nextCityId === 'ALL' ? null : nextCityId);
    setSelectedStoreId(null);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleMarkerClickCity = useCallback((city) => {
    if (!city) return;
    setSelectedCityId((prev) => (prev === city.id ? null : city.id));
    setSelectedStoreId(null);
  }, []);

  const handleMarkerClickStore = useCallback((st) => {
    if (!st) return;
    setSelectedStoreId((prev) => (prev === st.id ? null : st.id));
  }, []);

  const handleClearMapSelection = useCallback(() => {
    if (mapMode === 'stores') {
      setSelectedStoreId(null);
    } else {
      setSelectedCityId(null);
    }
  }, [mapMode]);

  const handleCloseSummaryPanel = useCallback(() => {
    if (cityFilter !== 'ALL') {
      setCityFilter('ALL');
      setFocusTrigger((n) => n + 1);
    }
    setSelectedCityId(null);
    setSelectedStoreId(null);
  }, [cityFilter]);

  const handleBackToColombia = useCallback(() => {
    setCityFilter('ALL');
    setSelectedCityId(null);
    setSelectedStoreId(null);
    setFocusTrigger((n) => n + 1);
  }, []);

  const activeIndicatorMeta =
    INDICATOR_OPTIONS.find((o) => o.id === mapIndicator) || INDICATOR_OPTIONS[0];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* BARRA DE FILTROS GLOBALES (LÍDER, CANAL, TIENDA, ACTIVACIONES, FECHAS) */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <ScopeFilterBar standalone />
      </div>

      {/* ENCABEZADO + SELECTOR DINÁMICO DE INDICADOR + FILTRO POR CIUDAD Y REGIÓN */}
      <div className="bg-[#0F172A] text-white px-3.5 sm:px-5 py-3.5 rounded-xl shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-teal-500/20 text-teal-300 shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base font-extrabold uppercase tracking-wide truncate">
                MAPA INTERACTIVO POR REGIONES, CIUDADES Y TIENDAS · {dateRangeLabel}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                {focusedCityObj
                  ? `Vista por ubicación en ${focusedCityObj.name} (${focusedCityObj.storesCount} tiendas)`
                  : `${activeScopeLabel} · ${physicalCities.length} ciudades · ${filteredCities.reduce(
                      (a, c) => a + c.storesCount,
                      0
                    )} tiendas`}
              </p>
            </div>
          </div>

          {/* SELECTORES DINÁMICOS: INDICADOR + CIUDAD + PNG + PANTALLA COMPLETA */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-lg px-2.5 py-1.5 flex-1 sm:flex-initial">
              <span className="text-[11px] font-extrabold text-teal-300 shrink-0">Indicador:</span>
              <select
                value={mapIndicator}
                onChange={(e) => setRankingIndicator(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer w-full sm:w-auto"
              >
                {INDICATOR_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="text-slate-950">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-teal-500/20 border border-teal-400/50 rounded-lg px-2.5 py-1.5 flex-1 sm:flex-initial">
              <MapPin className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <select
                value={cityFilter}
                onChange={(e) => handleSelectCityFilter(e.target.value)}
                aria-label="Filtrar por ciudad"
                className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer w-full sm:w-auto"
              >
                <option value="ALL" className="text-slate-950">
                  Todas las ciudades ({cityDropdownOptions.length})
                </option>
                {cityDropdownOptions.map((c) => (
                  <option key={c.id} value={c.id} className="text-slate-950">
                    {c.name} ({c.storesCount} {c.storesCount === 1 ? 'tienda' : 'tiendas'})
                  </option>
                ))}
              </select>
            </div>

            <ExportImageButton
              targetRef={mapExportRef}
              filename={`mapa-${focusedCityObj ? focusedCityObj.name : regionFilter}-${mapIndicator}`}
              variant="dark"
              label="Imagen"
              title="Descargar mapa actual como imagen PNG"
              className="py-1.5 px-2.5"
            />

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#0D9488] hover:bg-teal-600 text-white cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Salir</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Pantalla completa</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* PÍLDORAS DE REGIÓN + BUSCADOR */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectRegion('ALL')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                regionFilter === 'ALL' && cityFilter === 'ALL'
                  ? 'bg-teal-400 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              Toda Colombia ({regionalData.cities.length})
            </button>
            {COLOMBIA_REGIONS.map((reg) => {
              const found = regionalData.regions.find((r) => r.id === reg.id);
              if (!found) return null;
              const isSelected = regionFilter === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => handleSelectRegion(reg.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: reg.accent }}
                  />
                  <span>{reg.shortName}</span>
                  <span className="opacity-70">({found.storesCount})</span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[180px] flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="Buscar ciudad o depto..."
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
            {citySearch && (
              <button
                type="button"
                onClick={() => setCitySearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* CONTENEDOR PRINCIPAL DEL MAPA GIGANTE A PANTALLA COMPLETA */}
      <div
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-slate-950/95 p-2 sm:p-4 flex flex-col'
            : 'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden'
        }
      >
        {isFullscreen && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 px-1 text-white">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase">
              <MapPin className="w-4 h-4 text-teal-400" />
              <span>
                {focusedCityObj
                  ? `Tiendas en ${focusedCityObj.name}`
                  : regionFilter === 'ALL'
                  ? 'Mapa de Colombia'
                  : REGION_BY_ID[regionFilter]?.name}{' '}
                · {activeIndicatorMeta.short}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={cityFilter}
                onChange={(e) => handleSelectCityFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs font-extrabold text-white cursor-pointer"
              >
                <option value="ALL">Todas las ciudades</option>
                {cityDropdownOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.storesCount})
                  </option>
                ))}
              </select>
              <select
                value={mapIndicator}
                onChange={(e) => setRankingIndicator(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs font-extrabold text-white cursor-pointer"
              >
                {INDICATOR_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ExportImageButton
                targetRef={mapExportRef}
                filename={`mapa-${focusedCityObj ? focusedCityObj.name : regionFilter}-${mapIndicator}`}
                variant="dark"
                label="PNG"
              />
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                Cerrar
              </button>
            </div>
          </div>
        )}

        <div
          ref={mapExportRef}
          className={`grid grid-cols-1 xl:grid-cols-12 ${
            isFullscreen
              ? 'flex-1 min-h-0 bg-white rounded-xl overflow-hidden'
              : 'min-h-[72vh] lg:min-h-[82vh]'
          }`}
        >
          {/* LIENZO INTERACTIVO LEAFLET (12 COLS SIN SELECCIÓN, 8 DE 12 COLS CON RESUMEN ABIERTO) */}
          <div
            className={`${
              activeCity
                ? 'xl:col-span-8 border-b xl:border-b-0 xl:border-r border-slate-200'
                : 'xl:col-span-12'
            } relative flex flex-col overflow-hidden`}
          >
            {/* BARRA SUPERIOR FLOTANTE DE MODO ETIQUETAS + VOLVER A COLOMBIA */}
            <div
              data-export-ignore="1"
              className="absolute top-3 right-3 z-[400] flex flex-wrap items-center justify-end gap-1.5 max-w-[65%]"
            >
              {focusedCityObj && (
                <button
                  type="button"
                  onClick={handleBackToColombia}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold shadow-md cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-teal-300" />
                  <span>Ver toda Colombia</span>
                </button>
              )}

              <div className="inline-flex items-center bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-md p-1 gap-0.5 text-[10px] sm:text-[11px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setLabelMode('smart')}
                  title="Oculta automáticamente etiquetas que se puedan encimar"
                  className={`px-2 py-1 rounded-lg cursor-pointer ${
                    labelMode === 'smart'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Sin cruce
                </button>
                <button
                  type="button"
                  onClick={() => setLabelMode('all')}
                  className={`px-2 py-1 rounded-lg cursor-pointer ${
                    labelMode === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setLabelMode('none')}
                  className={`px-2 py-1 rounded-lg cursor-pointer ${
                    labelMode === 'none'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Puntos
                </button>
              </div>
            </div>

            {/* BANNER INFORMATIVO EN MODO TIENDAS POR CIUDAD */}
            {focusedCityObj && (
              <div className="absolute top-14 left-3 z-[400] bg-slate-900/90 text-white px-3 py-1.5 rounded-xl shadow-md text-[11px] font-bold flex items-center gap-1.5 max-w-[85%]">
                <Navigation className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">
                  {focusedCityObj.name}: {focusedCityObj.storesCount} tiendas ubicadas por centro comercial/sector
                </span>
              </div>
            )}

            {/* AVISO SUTIL CUANDO NO HAY UBICACIÓN SELECCIONADA O SIN RESULTADOS */}
            {!activeCity && (
              <div
                data-export-ignore="1"
                className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-[400] hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/85 text-white text-[11px] font-bold shadow-md backdrop-blur-xs"
              >
                <MapPin className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                <span>
                  {filteredCities.length === 0
                    ? 'No hay ciudades para los filtros seleccionados'
                    : 'Toca una ubicación en el mapa para ver su resumen'}
                </span>
              </div>
            )}

            {/* LEYENDA COMPACTA */}
            <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-md px-2.5 py-1.5 text-[10px] space-y-1 max-w-[260px]">
              <div className="font-extrabold text-slate-950 uppercase flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-[#0D9488]" />
                <span className="truncate">{activeIndicatorMeta.label}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-bold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#059669]" />
                  Meta/Pos.
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                  Cerca
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
                  Alerta
                </span>
                {mapIndicator === 'varSalesYoY' && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
                    Nueva
                  </span>
                )}
              </div>
            </div>

            {/* TARJETA CANALES DIGITALES SI ESTÁN EN FILTRO */}
            {virtualCity && !focusedCityObj && (
              <button
                type="button"
                onClick={() =>
                  setSelectedCityId((prev) =>
                    prev === virtualCity.id ? null : virtualCity.id
                  )
                }
                className={`absolute bottom-3 right-3 z-[400] text-left px-2.5 py-1.5 rounded-xl border shadow-md transition-all cursor-pointer ${
                  activeCity?.id === virtualCity.id
                    ? 'bg-slate-900 text-white border-teal-400'
                    : 'bg-white/95 text-slate-950 border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="text-[9px] font-extrabold uppercase opacity-75">
                  Digitales ({virtualCity.storesCount})
                </div>
                <div className="text-xs font-black">
                  {formatMetricBadge(virtualCity, mapIndicator)}
                </div>
              </button>
            )}

            <ColombiaInteractiveMap
              mode={mapMode}
              cities={physicalCities}
              stores={focusedCityObj?.stores || []}
              regionFilter={regionFilter}
              selectedCityId={activeCity?.id || null}
              selectedStoreId={selectedStoreId}
              mapIndicator={mapIndicator}
              config={config}
              isFullscreen={isFullscreen}
              hasDetailPanel={Boolean(activeCity)}
              labelMode={labelMode}
              formatCityValue={formatMetricBadge}
              formatStoreValue={formatMetricBadge}
              getCityColor={getMarkerColor}
              getStoreColor={getMarkerColor}
              onSelectCity={handleMarkerClickCity}
              onSelectStore={handleMarkerClickStore}
              onClearSelection={handleClearMapSelection}
              focusTrigger={focusTrigger}
            />
          </div>

          {/* PANEL LATERAL DE DETALLE DE CIUDAD Y TIENDAS (SOLO AL SELECCIONAR UNA UBICACIÓN) */}
          {activeCity && (
            <div className="xl:col-span-4 bg-white flex flex-col max-h-[82vh] overflow-y-auto">
              <div className="p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {activeCity.regionName} · {activeCity.departmentName}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-slate-950 mt-0.5">
                      {activeCity.name}
                    </h3>
                    <div className="text-xs text-slate-600 font-semibold">
                      {activeCity.storesCount}{' '}
                      {activeCity.storesCount === 1 ? 'tienda' : 'tiendas'} · Participación{' '}
                      <strong>{fmtPct(activeCity.share, 1)}</strong>
                      {activeCity.newStoresCount > 0 && (
                        <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-extrabold">
                          {activeCity.newStoresCount} nueva
                          {activeCity.newStoresCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!activeCity.isVirtual && cityFilter !== activeCity.id && (
                      <button
                        type="button"
                        onClick={() => handleSelectCityFilter(activeCity.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0D9488] hover:bg-teal-700 text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        {activeCity.storesCount > 1 ? 'Ver tiendas en mapa' : 'Ver en mapa'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCloseSummaryPanel}
                      title="Quitar selección"
                      aria-label="Quitar selección"
                      className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* SI TOCÓ UNA TIENDA ESPECÍFICA EN EL MAPA, DESTACARLA ARRIBA */}
                {activeStore && (
                  <div className="p-3 rounded-xl bg-teal-50 border-2 border-teal-400 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-extrabold uppercase text-teal-800">
                          Tienda seleccionada · {activeStore.zoneLabel}
                        </div>
                        <div className="text-sm font-black text-slate-950">
                          {activeStore.name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStoreId(null)}
                        className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                      <div className="bg-white rounded-lg p-1.5 border border-teal-200">
                        <div className="text-[9px] text-slate-500 font-bold uppercase">Venta</div>
                        <div className="font-black text-slate-950">{fmtMillions(activeStore.sales, 1)}</div>
                      </div>
                      <div className="bg-white rounded-lg p-1.5 border border-teal-200">
                        <div className="text-[9px] text-slate-500 font-bold uppercase">% Cump.</div>
                        <div className="font-black text-slate-950">{fmtPct(activeStore.compliance, 1)}</div>
                      </div>
                      <div className="bg-white rounded-lg p-1.5 border border-teal-200">
                        <div className="text-[9px] text-slate-500 font-bold uppercase">Crec. LY</div>
                        <div className="font-black text-slate-950">
                          {activeStore.salesLY > 0
                            ? fmtPct(activeStore.varSalesYoY, 1, true)
                            : activeStore.isNewStore
                            ? 'Nueva'
                            : '—'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStoreFilter(activeStore.id);
                        setActiveTab('dashboard');
                      }}
                      className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Abrir Dashboard de esta tienda
                    </button>
                  </div>
                )}

                {/* KPI PRINCIPAL RESALTADO DE LA CIUDAD */}
                <div className="p-3.5 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase text-teal-300">
                      {activeIndicatorMeta.label}
                    </div>
                    <div className="text-2xl font-black mt-0.5">
                      {formatMetricBadge(activeCity, mapIndicator)}
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="text-slate-300">Venta acumulada</div>
                    <div className="font-extrabold text-white">
                      {fmtMillions(activeCity.sales, 1)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Ppto: {fmtMillions(activeCity.ppto, 1)}
                    </div>
                  </div>
                </div>

                {/* GRILLA COMPLETA DE KPIS DE LA CIUDAD */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Cumplimiento
                    </div>
                    <div
                      className={`text-sm font-black mt-0.5 ${
                        activeCity.compliance >= 100
                          ? 'text-[#059669]'
                          : activeCity.compliance >= 92
                          ? 'text-amber-700'
                          : 'text-[#E11D48]'
                      }`}
                    >
                      {fmtPct(activeCity.compliance, 1)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Deuda / Colchón
                    </div>
                    <div
                      className={`text-sm font-black mt-0.5 ${getSignedTextColor(
                        activeCity.debt
                      )}`}
                    >
                      {fmtMillions(activeCity.debt, 1, true)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Crec. LY (Comp.)
                    </div>
                    <div
                      className={`text-sm font-black mt-0.5 ${
                        activeCity.varSalesYoY !== null
                          ? getSignedTextColor(activeCity.varSalesYoY)
                          : 'text-sky-800'
                      }`}
                    >
                      {activeCity.varSalesYoY !== null
                        ? fmtPct(activeCity.varSalesYoY, 1, true)
                        : activeCity.isAllNewStores
                        ? 'Tienda Nueva'
                        : '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Venta Perdida Neta
                    </div>
                    <div
                      className={`text-sm font-black mt-0.5 ${getSignedTextColor(
                        activeCity.impactNet
                      )}`}
                    >
                      {fmtMillions(activeCity.impactNet, 1, true)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      Conv. / APF
                    </div>
                    <div className="text-sm font-black text-slate-950 mt-0.5">
                      {activeCity.conversion !== null
                        ? fmtPct(activeCity.conversion, 1)
                        : 'N/A'}{' '}
                      · {fmtDec(activeCity.apf, 2)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      PPF (Ticket)
                    </div>
                    <div className="text-sm font-black text-slate-950 mt-0.5">
                      {fmtCOP(activeCity.ppf)}
                    </div>
                  </div>
                </div>

                {/* LISTA DE TIENDAS DE ESTA CIUDAD CON UBICACIÓN */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold uppercase text-slate-800">
                    <span className="inline-flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-[#0D9488]" />
                      Tiendas en {activeCity.name} ({activeCity.stores.length})
                    </span>
                    {!activeCity.isVirtual && cityFilter !== activeCity.id && activeCity.storesCount > 1 && (
                      <button
                        type="button"
                        onClick={() => handleSelectCityFilter(activeCity.id)}
                        className="text-[11px] font-extrabold text-[#0D9488] hover:underline normal-case cursor-pointer"
                      >
                        Ubicar todas en el mapa →
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {[...activeCity.stores]
                      .sort((a, b) => b.sales - a.sales)
                      .map((st) => {
                        const isPicked = selectedStoreId === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              if (cityFilter === activeCity.id) {
                                setSelectedStoreId((prev) => (prev === st.id ? null : st.id));
                              } else {
                                setStoreFilter(st.id);
                                setActiveTab('dashboard');
                              }
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              isPicked
                                ? 'border-teal-500 bg-teal-50/70'
                                : 'border-slate-200 hover:border-teal-400 hover:bg-teal-50/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-extrabold text-slate-950 truncate">
                                {st.name}
                              </div>
                              <span
                                className={`text-xs font-black shrink-0 ${
                                  st.compliance >= 100
                                    ? 'text-[#059669]'
                                    : st.compliance >= 92
                                    ? 'text-amber-700'
                                    : 'text-[#E11D48]'
                                }`}
                              >
                                {fmtPct(st.compliance, 1)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600 mt-1">
                              <span className="truncate">
                                {st.zoneLabel} · <strong>{fmtMillions(st.sales, 1)}</strong>
                              </span>
                              <span>
                                {st.salesLY > 0 ? (
                                  <strong className={getSignedTextColor(st.varSalesYoY)}>
                                    LY {fmtPct(st.varSalesYoY, 1, true)}
                                  </strong>
                                ) : st.isNewStore ? (
                                  <span className="px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-900 font-extrabold text-[10px]">
                                    Tienda Nueva
                                  </span>
                                ) : (
                                  <span className="text-slate-400">Sin base LY</span>
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TARJETAS RESUMEN POR REGIÓN DE COLOMBIA */}
      <div
        data-export-card="1"
        className="space-y-2.5 bg-white/80 rounded-xl p-3 sm:p-4 border border-slate-200/80"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-extrabold uppercase text-slate-950 tracking-wider">
            Consolidado por Región de Colombia (clic para enfocar en el mapa)
          </h3>
          <ExportImageButton
            filename={`consolidado-regiones-${activeScopeLabel}`}
            variant="light"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {regionalData.regions.map((reg) => {
            const isSelected = regionFilter === reg.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => handleSelectRegion(isSelected ? 'ALL' : reg.id)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white border-teal-400 shadow-md ring-2 ring-teal-300/50'
                    : 'bg-white text-slate-950 border-slate-200 hover:border-teal-400 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: reg.accent }}
                    />
                    <span className="text-xs font-extrabold uppercase truncate">
                      {reg.shortName}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-white/15 text-teal-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {reg.storesCount} tiendas
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <div className="text-lg font-black">{fmtMillions(reg.sales, 1)}</div>
                  <div
                    className={`text-xs font-extrabold ${
                      isSelected
                        ? 'text-teal-300'
                        : reg.compliance >= 100
                        ? 'text-[#059669]'
                        : 'text-[#E11D48]'
                    }`}
                  >
                    {fmtPct(reg.compliance, 1)}
                  </div>
                </div>

                <div
                  className={`mt-1.5 flex items-center justify-between text-[11px] ${
                    isSelected ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <span>Part. {fmtPct(reg.share, 1)}</span>
                  <span>
                    {reg.varSalesYoY !== null ? (
                      <strong
                        className={
                          isSelected
                            ? reg.varSalesYoY >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                            : getSignedTextColor(reg.varSalesYoY)
                        }
                      >
                        LY {fmtPct(reg.varSalesYoY, 1, true)}
                      </strong>
                    ) : reg.isAllNewStores ? (
                      <span className="text-sky-600 font-extrabold">Tiendas Nuevas</span>
                    ) : (
                      '—'
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* TABLA RANKING DE CIUDADES */}
      <div
        data-export-card="1"
        className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider">
            Ranking Nacional de Ciudades ({filteredCities.length} ciudades · Crec. LY comparables)
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-300 hidden sm:inline">
              Clic en una ciudad para ver sus tiendas ubicadas en el mapa
            </span>
            <ExportImageButton
              filename={`ranking-ciudades-${activeScopeLabel}`}
              variant="dark"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-950 font-extrabold border-b border-slate-200">
                <th className="py-2.5 px-2.5 text-center">#</th>
                <SortTh label="Ciudad" sortKey="name" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} align="left" />
                <SortTh label="Región" sortKey="regionName" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} align="left" />
                <SortTh label="Tiendas" sortKey="storesCount" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="Venta ($)" sortKey="sales" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="Ppto ($)" sortKey="ppto" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="% Cump." sortKey="compliance" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="Deuda / Col." sortKey="debt" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="Crec. LY" sortKey="varSalesYoY" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="Part." sortKey="share" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="Conv." sortKey="conversion" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="APF" sortKey="apf" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <SortTh label="PPF" sortKey="ppf" sortCfg={citiesTableSort.sortCfg} onSort={citiesTableSort.toggleSort} />
                <th className="py-2.5 px-2.5 text-center">Mapa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {citiesTableSort.sortedRows.map((c, idx) => (
                <tr
                  key={c.id}
                  onClick={() => {
                    if (!c.isVirtual) handleSelectCityFilter(c.id);
                    else setSelectedCityId(c.id);
                  }}
                  className={`cursor-pointer transition-colors ${
                    activeCity?.id === c.id ? 'bg-teal-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2 px-2.5 text-center font-bold text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-2.5 font-extrabold text-slate-950 whitespace-nowrap">
                    {c.name}
                    <span className="block text-[10px] font-semibold text-slate-500">
                      {c.departmentName}
                    </span>
                  </td>
                  <td className="py-2 px-2.5 text-slate-700 font-semibold whitespace-nowrap">
                    {REGION_BY_ID[c.regionId]?.shortName || c.regionName}
                  </td>
                  <td className="py-2 px-2.5 text-right font-bold text-slate-950 whitespace-nowrap">
                    {fmtInt(c.storesCount)}
                    {c.newStoresCount > 0 && (
                      <span className="ml-1 text-[10px] font-extrabold text-sky-700">
                        (+{c.newStoresCount}N)
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2.5 text-right font-extrabold text-slate-950 whitespace-nowrap">
                    {fmtCOP(c.sales)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-700 whitespace-nowrap">
                    {fmtCOP(c.ppto)}
                  </td>
                  <td
                    className={`py-2 px-2.5 text-right font-extrabold whitespace-nowrap ${
                      c.compliance >= 100
                        ? 'text-[#059669]'
                        : c.compliance >= 92
                        ? 'text-amber-700'
                        : 'text-[#E11D48]'
                    }`}
                  >
                    {fmtPct(c.compliance, 1)}
                  </td>
                  <td
                    className={`py-2 px-2.5 text-right font-bold whitespace-nowrap ${getSignedTextColor(
                      c.debt
                    )}`}
                  >
                    {fmtMillions(c.debt, 1, true)}
                  </td>
                  <td
                    className={`py-2 px-2.5 text-right font-extrabold whitespace-nowrap ${
                      c.varSalesYoY !== null
                        ? getSignedTextColor(c.varSalesYoY)
                        : 'text-slate-500'
                    }`}
                  >
                    {c.varSalesYoY !== null ? (
                      fmtPct(c.varSalesYoY, 1, true)
                    ) : c.isAllNewStores ? (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-extrabold">
                        Tienda Nueva
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-900 whitespace-nowrap">
                    {fmtPct(c.share, 1)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-900 whitespace-nowrap">
                    {c.conversion !== null ? fmtPct(c.conversion, 1) : 'N/A'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-900 whitespace-nowrap">
                    {fmtDec(c.apf, 2)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-900 whitespace-nowrap">
                    {fmtCOP(c.ppf)}
                  </td>
                  <td className="py-2 px-2.5 text-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!c.isVirtual) handleSelectCityFilter(c.id);
                        else setSelectedCityId(c.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      title={`Ver tiendas de ${c.name} en el mapa`}
                      className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-[#0D9488] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
