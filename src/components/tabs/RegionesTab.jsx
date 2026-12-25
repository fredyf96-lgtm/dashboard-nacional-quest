import React, { useState, useMemo, useRef } from 'react';
import colombiaMap from '@svg-maps/colombia';
import {
  MapPin,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Globe2,
  Store,
  TrendingUp,
  X,
  Eye,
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
  DEPARTMENT_INFO,
  aggregateRegionalAnalytics,
} from '../../config/colombiaGeo';
import { getSignedTextColor } from '../../utils/chartHelpers';
import { useSortableRows } from '../../hooks/useSortableRows';
import SortTh from '../common/SortTh';
import ScopeFilterBar from '../layout/ScopeFilterBar';
import { useDashboard } from '../../context/DashboardContext';

const MAP_WIDTH = 613;
const MAP_HEIGHT = 694;

// Encuadres (viewBox: [x, y, w, h]) para hacer zoom automático al elegir una región
const REGION_VIEWBOX = {
  ALL: [70, 0, 540, 694],
  CARIBE: [195, 0, 250, 235],
  ANTIOQUIA_CHOCO: [140, 145, 200, 225],
  EJE_CAFETERO: [200, 270, 125, 110],
  VALLE_PACIFICO: [100, 305, 180, 215],
  CENTRO_BOGOTA: [200, 225, 210, 240],
  SANTANDERES: [280, 130, 145, 165],
  ORINOQUIA_AMAZONIA: [185, 220, 425, 474],
  NACIONAL_DIGITAL: [70, 0, 540, 694],
};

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
    if (item.varSalesYoY === null) return item.isAllNewStores ? 'Nueva' : '—';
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
    if (item.varSalesYoY === null) return item.isAllNewStores ? '#0284C7' : '#94A3B8';
    return item.varSalesYoY >= 0 ? '#059669' : '#E11D48';
  }
  if (indicator === 'debt' || indicator === 'impactNet') {
    const val = indicator === 'debt' ? item.debt : item.impactNet;
    return val >= 0 ? '#059669' : '#E11D48';
  }
  if (indicator === 'conversion') {
    if (item.conversion === null) return '#94A3B8';
    const target = Number(config?.targetConversion) || 20;
    return item.conversion >= target ? '#059669' : item.conversion >= target - 3 ? '#D97706' : '#E11D48';
  }
  if (indicator === 'apf') {
    const target = Number(config?.targetAPF) || 2.1;
    return item.apf >= target ? '#059669' : item.apf >= target - 0.15 ? '#D97706' : '#E11D48';
  }
  if (indicator === 'ppf') {
    const target = Number(config?.targetPPF) || 185000;
    return item.ppf >= target ? '#059669' : item.ppf >= target * 0.92 ? '#D97706' : '#E11D48';
  }
  return '#0D9488';
}

function getDepartmentFill(deptMetric, regionId, isRegionActive, indicator, config) {
  if (!isRegionActive) return '#F1F5F9';
  if (!deptMetric || deptMetric.storesCount === 0) {
    const reg = REGION_BY_ID[regionId];
    return reg ? `${reg.mapFill}66` : '#F8FAFC';
  }
  if (indicator === 'compliance' && deptMetric.ppto > 0) {
    if (deptMetric.compliance >= 100) return '#A7F3D0';
    if (deptMetric.compliance >= 92) return '#FDE68A';
    return '#FECDD3';
  }
  if (indicator === 'varSalesYoY') {
    if (deptMetric.varSalesYoY === null) {
      return deptMetric.isAllNewStores ? '#BAE6FD' : '#E2E8F0';
    }
    return deptMetric.varSalesYoY >= 0 ? '#A7F3D0' : '#FECDD3';
  }
  if (indicator === 'debt' || indicator === 'impactNet') {
    const v = indicator === 'debt' ? deptMetric.debt : deptMetric.impactNet;
    return v >= 0 ? '#A7F3D0' : '#FECDD3';
  }
  if (indicator === 'conversion' && deptMetric.conversion !== null) {
    const target = Number(config?.targetConversion) || 20;
    return deptMetric.conversion >= target ? '#A7F3D0' : '#FECDD3';
  }
  if (indicator === 'apf' && deptMetric.tickets > 0) {
    const target = Number(config?.targetAPF) || 2.1;
    return deptMetric.apf >= target ? '#A7F3D0' : '#FECDD3';
  }
  if (indicator === 'ppf' && deptMetric.tickets > 0) {
    const target = Number(config?.targetPPF) || 185000;
    return deptMetric.ppf >= target ? '#A7F3D0' : '#FECDD3';
  }
  const reg = REGION_BY_ID[regionId];
  return reg ? reg.mapFill : '#CCFBF1';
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
  const [citySearch, setCitySearch] = useState('');
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [hoveredCityId, setHoveredCityId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [labelMode, setLabelMode] = useState('smart'); // 'smart' | 'all' | 'none'

  // Estado de vista interactiva (zoom y desplazamiento libre sin distorsión)
  const [viewBox, setViewBox] = useState(REGION_VIEWBOX.ALL);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origVb: REGION_VIEWBOX.ALL });
  const svgRef = useRef(null);

  const mapIndicator = INDICATOR_OPTIONS.some((o) => o.id === rankingIndicator)
    ? rankingIndicator
    : 'sales';

  const regionalData = useMemo(
    () => aggregateRegionalAnalytics(analytics.storesList || []),
    [analytics.storesList]
  );

  const filteredCities = useMemo(() => {
    const q = citySearch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

    return regionalData.cities
      .filter((c) => {
        if (regionFilter !== 'ALL' && c.regionId !== regionFilter) return false;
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
  }, [regionalData.cities, regionFilter, citySearch, mapIndicator]);

  const physicalCities = useMemo(
    () => filteredCities.filter((c) => !c.isVirtual),
    [filteredCities]
  );

  const virtualCity = useMemo(
    () => filteredCities.find((c) => c.isVirtual) || null,
    [filteredCities]
  );

  const maxCitySales = useMemo(
    () => Math.max(1, ...physicalCities.map((c) => c.sales || c.ppto || 1)),
    [physicalCities]
  );

  const activeCity = useMemo(() => {
    const targetId = selectedCityId || hoveredCityId;
    if (!targetId) return filteredCities[0] || null;
    return (
      regionalData.cities.find((c) => c.id === targetId) ||
      filteredCities[0] ||
      null
    );
  }, [selectedCityId, hoveredCityId, filteredCities, regionalData.cities]);

  const citiesTableSort = useSortableRows(filteredCities, 'sales', 'desc');

  const zoomScale = useMemo(
    () => Math.max(1, REGION_VIEWBOX.ALL[2] / Math.max(40, viewBox[2])),
    [viewBox]
  );

  const handleSelectRegion = (nextRegionId) => {
    setRegionFilter(nextRegionId);
    setViewBox(REGION_VIEWBOX[nextRegionId] || REGION_VIEWBOX.ALL);
    setSelectedCityId(null);
  };

  const handleZoom = (factor) => {
    setViewBox(([vx, vy, vw, vh]) => {
      const nextW = Math.max(70, Math.min(MAP_WIDTH, vw * factor));
      const nextH = (nextW / MAP_WIDTH) * MAP_HEIGHT;
      const cx = vx + vw / 2;
      const cy = vy + vh / 2;
      const nx = Math.max(-40, Math.min(MAP_WIDTH - nextW + 40, cx - nextW / 2));
      const ny = Math.max(-40, Math.min(MAP_HEIGHT - nextH + 40, cy - nextH / 2));
      return [nx, ny, nextW, nextH];
    });
  };

  const handleResetView = () => {
    setRegionFilter('ALL');
    setCitySearch('');
    setViewBox(REGION_VIEWBOX.ALL);
    setSelectedCityId(null);
  };

  const handleFocusCity = (city) => {
    if (!city) return;
    setSelectedCityId(city.id);
    if (!city.isVirtual) {
      const w = 135;
      const h = (w / MAP_WIDTH) * MAP_HEIGHT;
      const nx = Math.max(-20, Math.min(MAP_WIDTH - w + 20, city.x - w / 2));
      const ny = Math.max(-20, Math.min(MAP_HEIGHT - h + 20, city.y - h / 2));
      setViewBox([nx, ny, w, h]);
    }
  };

  const handlePointerDown = (e) => {
    if (e.target.closest('[data-city-marker="1"]')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origVb: viewBox,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const [ox, oy, ow, oh] = dragRef.current.origVb;
    const dx = ((e.clientX - dragRef.current.startX) / rect.width) * ow;
    const dy = ((e.clientY - dragRef.current.startY) / rect.height) * oh;
    setViewBox([
      Math.max(-80, Math.min(MAP_WIDTH - ow + 80, ox - dx)),
      Math.max(-80, Math.min(MAP_HEIGHT - oh + 80, oy - dy)),
      ow,
      oh,
    ]);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e) => {
    if (!e.ctrlKey && !isFullscreen) return;
    e.preventDefault();
    handleZoom(e.deltaY > 0 ? 1.18 : 0.84);
  };

  // Qué ciudades muestran etiqueta fija para evitar sobreposición
  const visibleLabelIds = useMemo(() => {
    if (labelMode === 'none') return new Set();
    if (labelMode === 'all' || zoomScale >= 2.2) {
      return new Set(physicalCities.map((c) => c.id));
    }
    // En vista nacional: top 14 por ventas/presupuesto + seleccionada + hover
    const topIds = [...physicalCities]
      .sort((a, b) => (b.sales || b.ppto) - (a.sales || a.ppto))
      .slice(0, 14)
      .map((c) => c.id);
    if (selectedCityId) topIds.push(selectedCityId);
    if (hoveredCityId) topIds.push(hoveredCityId);
    return new Set(topIds);
  }, [labelMode, zoomScale, physicalCities, selectedCityId, hoveredCityId]);

  const activeIndicatorMeta =
    INDICATOR_OPTIONS.find((o) => o.id === mapIndicator) || INDICATOR_OPTIONS[0];

  return (
    <div className="space-y-5">
      {/* BARRA DE FILTROS GLOBALES (LÍDER, CANAL, TIENDA, ACTIVACIONES, FECHAS) */}
      <ScopeFilterBar />

      {/* ENCABEZADO + CONTROLES DINÁMICOS ESTILO RANKING */}
      <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 rounded-xl shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-teal-500/20 text-teal-300">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                ANÁLISIS POR REGIÓN Y CIUDADES DE COLOMBIA · {dateRangeLabel}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300">
                {activeScopeLabel} · {physicalCities.length} ciudades mapeadas ·{' '}
                {filteredCities.reduce((a, c) => a + c.storesCount, 0)} tiendas
              </p>
            </div>
          </div>

          {/* SELECTOR DINÁMICO DE INDICADOR (IGUAL AL RANKING DE DASHBOARD) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-teal-300">Indicador ►</span>
            <div className="bg-white/10 border border-white/20 rounded-lg px-2.5 py-1.5">
              <select
                value={mapIndicator}
                onChange={(e) => setRankingIndicator(e.target.value)}
                className="bg-transparent text-xs sm:text-sm font-extrabold text-white focus:outline-none cursor-pointer"
              >
                {INDICATOR_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="text-slate-950">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#0D9488] hover:bg-teal-600 text-white cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Salir pantalla completa</span>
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

        {/* PÍLDORAS DE FILTRO POR REGIÓN + BUSCADOR DE CIUDAD */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectRegion('ALL')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                regionFilter === 'ALL'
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

          <div className="relative min-w-[190px] flex-1 sm:flex-initial">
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
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 px-2 text-white">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase">
              <MapPin className="w-4 h-4 text-teal-400" />
              <span>
                Mapa de Colombia · {activeIndicatorMeta.label} ·{' '}
                {regionFilter === 'ALL'
                  ? 'Toda Colombia'
                  : REGION_BY_ID[regionFilter]?.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={mapIndicator}
                onChange={(e) => setRankingIndicator(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-extrabold text-white cursor-pointer"
              >
                {INDICATOR_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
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
          className={`grid grid-cols-1 xl:grid-cols-12 ${
            isFullscreen
              ? 'flex-1 min-h-0 bg-white rounded-xl overflow-hidden'
              : 'min-h-[78vh] lg:min-h-[84vh]'
          }`}
        >
          {/* LIENZO GIGANTE DEL MAPA DE COLOMBIA (OCUPA 8 DE 12 COLS EN DESKTOP Y 100% EN MÓVIL) */}
          <div
            className="xl:col-span-8 relative bg-gradient-to-br from-sky-50 via-slate-50 to-teal-50/40 border-b xl:border-b-0 xl:border-r border-slate-200 flex flex-col select-none overflow-hidden"
            style={{ minHeight: isFullscreen ? '100%' : '76vh' }}
          >
            {/* CONTROLES FLOTANTES DE ZOOM, ETIQUETAS Y RESET */}
            <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-sm p-1 gap-1">
                <button
                  type="button"
                  onClick={() => handleZoom(0.75)}
                  title="Acercar mapa"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-900 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom(1.32)}
                  title="Alejar mapa"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-900 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Centrar toda Colombia"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-extrabold text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Centrar</span>
                </button>
              </div>

              <div className="inline-flex items-center bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-sm p-1 gap-1 text-[11px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setLabelMode('smart')}
                  className={`px-2 py-1 rounded-lg cursor-pointer ${
                    labelMode === 'smart'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Top ciudades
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
                  Solo puntos
                </button>
              </div>
            </div>

            {/* LEYENDA FLOTANTE DEL INDICADOR ACTIVO */}
            <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-sm px-3 py-2 text-[11px] space-y-1 max-w-xs">
              <div className="font-extrabold text-slate-950 uppercase flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#0D9488]" />
                <span>{activeIndicatorMeta.label}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-bold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
                  En meta / Positivo
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
                  Cerca
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
                  Alerta / Negativo
                </span>
                {mapIndicator === 'varSalesYoY' && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" />
                    Tienda Nueva
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-500">
                Arrastra el mapa o haz zoom para ver ciudades cercanas sin cruce.
              </div>
            </div>

            {/* TARJETA E-COMMERCE / CANALES ESPECIALES SI APLICA */}
            {virtualCity && (
              <button
                type="button"
                onClick={() => setSelectedCityId(virtualCity.id)}
                className={`absolute top-3 right-3 z-10 text-left px-3 py-2 rounded-xl border shadow-sm transition-all cursor-pointer ${
                  activeCity?.id === virtualCity.id
                    ? 'bg-slate-900 text-white border-teal-400 ring-2 ring-teal-300'
                    : 'bg-white/95 text-slate-950 border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="text-[10px] font-extrabold uppercase opacity-75">
                  Canales Digitales ({virtualCity.storesCount})
                </div>
                <div className="text-xs font-black mt-0.5">
                  {formatMetricBadge(virtualCity, mapIndicator)}
                </div>
              </button>
            )}

            {/* SVG VECTORIAL DE COLOMBIA (33 DEPARTAMENTOS + MARCADORES DE CIUDADES) */}
            <svg
              ref={svgRef}
              viewBox={viewBox.join(' ')}
              preserveAspectRatio="xMidYMid meet"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onWheel={handleWheel}
              className="w-full h-full flex-1 cursor-grab active:cursor-grabbing touch-none"
              style={{ minHeight: isFullscreen ? '65vh' : '74vh' }}
              role="img"
              aria-label="Mapa interactivo de Colombia por departamentos y ciudades"
            >
              {/* CAPA 1: DEPARTAMENTOS DE COLOMBIA */}
              <g>
                {colombiaMap.locations.map((loc) => {
                  const deptInfo = DEPARTMENT_INFO[loc.id] || {
                    name: loc.name,
                    region: 'CENTRO_BOGOTA',
                  };
                  const deptMetric = regionalData.departments[loc.id];
                  const isRegionActive =
                    regionFilter === 'ALL' || deptInfo.region === regionFilter;
                  const fill = getDepartmentFill(
                    deptMetric,
                    deptInfo.region,
                    isRegionActive,
                    mapIndicator,
                    config
                  );
                  return (
                    <path
                      key={loc.id}
                      d={loc.path}
                      fill={fill}
                      stroke={isRegionActive ? '#475569' : '#CBD5E1'}
                      strokeWidth={Math.max(0.35, 0.9 / Math.sqrt(zoomScale))}
                      className="transition-colors duration-200 hover:brightness-95"
                      onClick={() => {
                        if (deptMetric?.stores?.length) {
                          const topCity = physicalCities.find(
                            (c) => c.departmentId === loc.id
                          );
                          if (topCity) handleFocusCity(topCity);
                        } else if (isRegionActive && regionFilter === 'ALL') {
                          handleSelectRegion(deptInfo.region);
                        }
                      }}
                    >
                      <title>
                        {deptInfo.name} ({REGION_BY_ID[deptInfo.region]?.shortName})
                        {deptMetric
                          ? ` · ${deptMetric.storesCount} tiendas · Venta: ${fmtMillions(
                              deptMetric.sales,
                              1
                            )} · Cump: ${fmtPct(deptMetric.compliance, 1)}`
                          : ' · Sin tiendas en filtro actual'}
                      </title>
                    </path>
                  );
                })}
              </g>

              {/* CAPA 2: PUNTOS DE CIUDADES (ESCALADOS POR ZOOM PARA CERO DISTORSIÓN) */}
              <g>
                {physicalCities.map((city) => {
                  const isSelected = activeCity?.id === city.id;
                  const isHovered = hoveredCityId === city.id;
                  const ratio = Math.sqrt((city.sales || city.ppto || 0) / maxCitySales);
                  const baseRadius = 3.8 + ratio * 7.5;
                  const r = (baseRadius / Math.pow(zoomScale, 0.55)) * (isSelected ? 1.25 : 1);
                  const color = getMarkerColor(city, mapIndicator, config);
                  const showLabel = visibleLabelIds.has(city.id) || isSelected || isHovered;
                  const fontSize = Math.max(4.5, 9.5 / Math.pow(zoomScale, 0.65));
                  const valFontSize = Math.max(4, 8.2 / Math.pow(zoomScale, 0.65));

                  return (
                    <g
                      key={city.id}
                      data-city-marker="1"
                      transform={`translate(${city.x}, ${city.y})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCityId(city.id);
                      }}
                      onMouseEnter={() => setHoveredCityId(city.id)}
                      onMouseLeave={() => setHoveredCityId(null)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <circle
                          r={r * 1.85}
                          fill={color}
                          fillOpacity={0.22}
                          stroke={color}
                          strokeWidth={1.1 / Math.sqrt(zoomScale)}
                        />
                      )}
                      <circle
                        r={r}
                        fill={color}
                        fillOpacity={isSelected || isHovered ? 0.98 : 0.86}
                        stroke="#FFFFFF"
                        strokeWidth={Math.max(0.6, 1.4 / Math.sqrt(zoomScale))}
                      />
                      {showLabel && (
                        <g
                          transform={`translate(0, ${-(r + 2.5 / Math.sqrt(zoomScale))})`}
                          className="pointer-events-none"
                        >
                          <text
                            textAnchor="middle"
                            y={-valFontSize * 1.1}
                            fontSize={fontSize}
                            fontWeight={800}
                            fill="#0F172A"
                            stroke="#FFFFFF"
                            strokeWidth={fontSize * 0.34}
                            paintOrder="stroke"
                          >
                            {city.name}
                          </text>
                          <text
                            textAnchor="middle"
                            y={0}
                            fontSize={valFontSize}
                            fontWeight={900}
                            fill={color}
                            stroke="#FFFFFF"
                            strokeWidth={valFontSize * 0.36}
                            paintOrder="stroke"
                          >
                            {formatMetricBadge(city, mapIndicator)}
                          </text>
                        </g>
                      )}
                      <title>
                        {city.name} ({city.departmentName}) · {city.storesCount} tienda(s) ·{' '}
                        {activeIndicatorMeta.short}: {formatMetricBadge(city, mapIndicator)}
                      </title>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* PANEL LATERAL DE DETALLE DE CIUDAD SELECCIONADA Y SUS TIENDAS */}
          <div className="xl:col-span-4 bg-white flex flex-col max-h-[84vh] overflow-y-auto">
            {activeCity ? (
              <div className="p-4 space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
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
                  {!activeCity.isVirtual && (
                    <button
                      type="button"
                      onClick={() => handleFocusCity(activeCity)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-[11px] font-extrabold cursor-pointer shrink-0"
                    >
                      Enfocar
                    </button>
                  )}
                </div>

                {/* KPI PRINCIPAL RESALTADO */}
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

                {/* TIENDAS DE ESTA CIUDAD */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold uppercase text-slate-800">
                    <span className="inline-flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-[#0D9488]" />
                      Tiendas en {activeCity.name} ({activeCity.stores.length})
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold normal-case">
                      Clic para abrir detalle
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {[...activeCity.stores]
                      .sort((a, b) => b.sales - a.sales)
                      .map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setStoreFilter(st.id);
                            setActiveTab('dashboard');
                          }}
                          className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors cursor-pointer"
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
                            <span>
                              Venta <strong>{fmtMillions(st.sales, 1)}</strong> ·{' '}
                              {st.leaderShort}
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
                      ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">
                No hay ciudades para los filtros seleccionados.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TARJETAS RESUMEN POR REGIÓN DE COLOMBIA */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-extrabold uppercase text-slate-950 tracking-wider">
            Consolidado por Región de Colombia (clic en una región para enfocar en el mapa)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {regionalData.regions.map((reg) => {
            const isSelected = regionFilter === reg.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() =>
                  handleSelectRegion(isSelected ? 'ALL' : reg.id)
                }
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
                  <div className="text-lg font-black">
                    {fmtMillions(reg.sales, 1)}
                  </div>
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

      {/* TABLA RANKING DE CIUDADES (ORDENABLE POR CUALQUIER INDICADOR) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider">
            Ranking Nacional de Ciudades ({filteredCities.length} ciudades · Crec. LY sobre comparables)
          </div>
          <span className="text-[11px] text-slate-300">
            Clic en cualquier columna para ordenar · Clic en el ojo para hacer zoom en el mapa
          </span>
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
                  onClick={() => handleFocusCity(c)}
                  className={`cursor-pointer transition-colors ${
                    activeCity?.id === c.id
                      ? 'bg-teal-50/80'
                      : 'hover:bg-slate-50'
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
                        handleFocusCity(c);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      title={`Ver ${c.name} en el mapa`}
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
