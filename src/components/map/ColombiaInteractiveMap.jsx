import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const COLOMBIA_CENTER = [4.6, -74.1];
const COLOMBIA_ZOOM = 6;

const REGION_BOUNDS = {
  ALL: [
    [-4.3, -79.1],
    [12.5, -66.9],
  ],
  CARIBE: [
    [7.6, -76.5],
    [11.9, -72.2],
  ],
  ANTIOQUIA_CHOCO: [
    [4.9, -77.3],
    [8.2, -74.5],
  ],
  EJE_CAFETERO: [
    [4.3, -76.1],
    [5.6, -74.5],
  ],
  VALLE_PACIFICO: [
    [0.6, -78.9],
    [4.9, -75.7],
  ],
  CENTRO_BOGOTA: [
    [1.6, -76.3],
    [6.2, -72.6],
  ],
  SANTANDERES: [
    [5.7, -74.1],
    [8.5, -72.2],
  ],
  ORINOQUIA_AMAZONIA: [
    [-4.3, -77.2],
    [7.3, -67.3],
  ],
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function boxesOverlap(a, b, pad = 6) {
  return !(
    a.x2 + pad < b.x1 ||
    a.x1 - pad > b.x2 ||
    a.y2 + pad < b.y1 ||
    a.y1 - pad > b.y2
  );
}

/**
 * Mapa interactivo real (Leaflet + CartoDB Voyager) con dos modos:
 * 1) Vista Colombia / Región: un punto por ciudad con anti-colisión real en píxeles de pantalla.
 * 2) Vista Ciudad seleccionada: zoom a nivel de calles/barrios mostrando cada tienda en su ubicación real.
 */
const TILE_LAYERS = {
  clean: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    options: {
      maxZoom: 16,
      crossOrigin: 'anonymous',
      attribution: 'Tiles &copy; Esri &mdash; Light Gray Canvas',
    },
  },
  streets: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      crossOrigin: 'anonymous',
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
};

export default function ColombiaInteractiveMap({
  mode = 'cities', // 'cities' | 'stores'
  cities = [],
  stores = [],
  regionFilter = 'ALL',
  selectedCityId = null,
  selectedStoreId = null,
  mapIndicator = 'sales',
  config,
  isFullscreen = false,
  hasDetailPanel = false,
  labelMode = 'smart', // 'smart' | 'all' | 'none'
  formatCityValue,
  formatStoreValue,
  getCityColor,
  getStoreColor,
  onSelectCity,
  onSelectStore,
  onClearSelection,
  focusTrigger = 0,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const onClearSelectionRef = useRef(onClearSelection);
  const [mapStyle, setMapStyle] = useState('clean'); // 'clean' | 'streets'
  const [zoomTick, setZoomTick] = useState(0);

  useEffect(() => {
    onClearSelectionRef.current = onClearSelection;
  }, [onClearSelection]);

  // 1. Inicializar instancia de Leaflet una sola vez
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: COLOMBIA_CENTER,
      zoom: COLOMBIA_ZOOM,
      minZoom: 5,
      maxZoom: 16,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
    });

    const initialLayer = L.tileLayer(
      TILE_LAYERS.clean.url,
      TILE_LAYERS.clean.options
    ).addTo(map);
    tileLayerRef.current = initialLayer;

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    const triggerRecalc = () => setZoomTick((t) => t + 1);
    const handleMapClick = () => onClearSelectionRef.current?.();
    map.on('zoomend', triggerRecalc);
    map.on('moveend', triggerRecalc);
    map.on('click', handleMapClick);

    // Ajuste inicial de tamaño
    setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(REGION_BOUNDS.ALL, { padding: [24, 24] });
    }, 80);

    return () => {
      map.off('zoomend', triggerRecalc);
      map.off('moveend', triggerRecalc);
      map.off('click', handleMapClick);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // 1b. Cambiar mapa base entre Limpio (ejecutivo) y Calles (OpenStreetMap)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const cfg = TILE_LAYERS[mapStyle] || TILE_LAYERS.clean;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(cfg.url, cfg.options).addTo(map);
    map.setMaxZoom(cfg.options.maxZoom || 16);
  }, [mapStyle]);

  // 2. Recalcular dimensiones cuando entra/sale de pantalla completa o abre/cierra panel lateral
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = setTimeout(() => {
      map.invalidateSize();
      setZoomTick((v) => v + 1);
    }, 120);
    return () => clearTimeout(t);
  }, [isFullscreen, hasDetailPanel]);

  // 3. Ajustar encuadre (fitBounds) cuando cambia región, modo ciudad o solicitud explícita de enfoque
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (mode === 'stores' && stores.length > 0) {
      const pts = stores
        .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lon))
        .map((s) => [s.lat, s.lon]);
      if (pts.length === 1) {
        map.setView(pts[0], 14, { animate: true });
      } else if (pts.length > 1) {
        const bounds = L.latLngBounds(pts);
        map.fitBounds(bounds, {
          padding: [56, 56],
          maxZoom: 14,
          animate: true,
        });
      }
      return;
    }

    if (regionFilter && REGION_BOUNDS[regionFilter]) {
      map.fitBounds(REGION_BOUNDS[regionFilter], {
        padding: [36, 36],
        maxZoom: 10,
        animate: true,
      });
    } else if (cities.length > 0) {
      const pts = cities
        .filter((c) => !c.isVirtual && Number.isFinite(c.lat) && Number.isFinite(c.lon))
        .map((c) => [c.lat, c.lon]);
      if (pts.length > 0) {
        map.fitBounds(L.latLngBounds(pts), {
          padding: [36, 36],
          maxZoom: 10,
          animate: true,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, regionFilter, focusTrigger]);

  // 4. Pintar marcadores y etiquetas con detección REAL de colisiones en píxeles de pantalla
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const placedBoxes = [];

    const canPlaceLabel = (lat, lon, labelText, valText, forceShow = false) => {
      if (labelMode === 'none' && !forceShow) return false;
      if (labelMode === 'all' || forceShow) return true;
      const pt = map.latLngToContainerPoint([lat, lon]);
      const estW = Math.max(76, Math.min(148, Math.max(labelText.length, valText.length) * 6.5 + 22));
      const estH = 30;
      const box = {
        x1: pt.x - estW / 2,
        x2: pt.x + estW / 2,
        y1: pt.y - estH - 10,
        y2: pt.y - 6,
      };
      if (placedBoxes.some((prev) => boxesOverlap(box, prev, 6))) {
        return false;
      }
      placedBoxes.push(box);
      return true;
    };

    if (mode === 'stores') {
      // Ordenar prioridad: tienda seleccionada primero, luego mayores ventas
      const ordered = [...stores].sort((a, b) => {
        if (a.id === selectedStoreId) return -1;
        if (b.id === selectedStoreId) return 1;
        return (b.sales || b.ppto || 0) - (a.sales || a.ppto || 0);
      });

      ordered.forEach((st) => {
        if (!Number.isFinite(st.lat) || !Number.isFinite(st.lon)) return;
        const isSelected = st.id === selectedStoreId;
        const color = getStoreColor(st, mapIndicator, config);
        const valText = formatStoreValue(st, mapIndicator);
        const shortPlace = st.zoneLabel || st.id;
        const labelTitle = `${st.id} · ${shortPlace.replace(/^CC\s+/i, '')}`;
        const showLabel = canPlaceLabel(st.lat, st.lon, labelTitle, valText, isSelected);

        const html = `
          <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
            ${
              showLabel
                ? `<div style="position:absolute;bottom:14px;white-space:nowrap;background:${
                    isSelected ? '#0F172A' : 'rgba(255,255,255,0.96)'
                  };color:${
                    isSelected ? '#FFFFFF' : '#0F172A'
                  };border:1.5px solid ${color};border-radius:8px;padding:2px 6px;box-shadow:0 3px 10px rgba(15,23,42,0.18);text-align:center;line-height:1.15;pointer-events:auto;">
                    <div style="font-size:10px;font-weight:800;max-width:136px;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                      labelTitle
                    )}</div>
                    <div style="font-size:10px;font-weight:900;color:${
                      isSelected ? '#5EEAD4' : color
                    };">${escapeHtml(valText)}</div>
                  </div>`
                : ''
            }
            <div style="width:${isSelected ? 18 : 14}px;height:${
          isSelected ? 18 : 14
        }px;border-radius:9999px;background:${color};border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,23,42,0.38);"></div>
          </div>
        `;

        const icon = L.divIcon({
          className: 'quest-map-divicon',
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker([st.lat, st.lon], {
          icon,
          zIndexOffset: isSelected ? 900 : showLabel ? 300 : 100,
        });
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectStore?.(st);
        });
        marker.addTo(layer);
      });
    } else {
      const physicalCities = cities.filter(
        (c) => !c.isVirtual && Number.isFinite(c.lat) && Number.isFinite(c.lon)
      );
      const maxSales = Math.max(1, ...physicalCities.map((c) => c.sales || c.ppto || 1));

      // Prioridad de etiquetas: ciudad seleccionada primero, luego mayores ventas
      const ordered = [...physicalCities].sort((a, b) => {
        if (a.id === selectedCityId) return -1;
        if (b.id === selectedCityId) return 1;
        return (b.sales || b.ppto || 0) - (a.sales || a.ppto || 0);
      });

      ordered.forEach((city) => {
        const isSelected = city.id === selectedCityId;
        const color = getCityColor(city, mapIndicator, config);
        const valText = formatCityValue(city, mapIndicator);
        const ratio = Math.sqrt((city.sales || city.ppto || 0) / maxSales);
        const dotSize = Math.round(12 + ratio * 12) + (isSelected ? 4 : 0);
        const showLabel = canPlaceLabel(city.lat, city.lon, city.name, valText, isSelected);
        const badgeCount =
          city.storesCount > 1
            ? `<span style="font-size:9px;font-weight:900;color:#FFFFFF;">${city.storesCount}</span>`
            : '';

        const html = `
          <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
            ${
              showLabel
                ? `<div style="position:absolute;bottom:${
                    Math.round(dotSize / 2) + 4
                  }px;white-space:nowrap;background:${
                    isSelected ? '#0F172A' : 'rgba(255,255,255,0.95)'
                  };color:${
                    isSelected ? '#FFFFFF' : '#0F172A'
                  };border:1.5px solid ${color};border-radius:8px;padding:2px 6px;box-shadow:0 3px 10px rgba(15,23,42,0.16);text-align:center;line-height:1.15;pointer-events:auto;">
                    <div style="font-size:10px;font-weight:800;">${escapeHtml(
                      city.name
                    )}</div>
                    <div style="font-size:10px;font-weight:900;color:${
                      isSelected ? '#5EEAD4' : color
                    };">${escapeHtml(valText)}</div>
                  </div>`
                : ''
            }
            <div style="width:${dotSize}px;height:${dotSize}px;border-radius:9999px;background:${color};border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,23,42,0.34);display:flex;align-items:center;justify-content:center;">
              ${badgeCount}
            </div>
          </div>
        `;

        const icon = L.divIcon({
          className: 'quest-map-divicon',
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker([city.lat, city.lon], {
          icon,
          zIndexOffset: isSelected ? 900 : showLabel ? 300 : 100,
        });
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectCity?.(city);
        });
        marker.addTo(layer);
      });
    }
  }, [
    mode,
    cities,
    stores,
    selectedCityId,
    selectedStoreId,
    mapIndicator,
    config,
    labelMode,
    zoomTick,
    formatCityValue,
    formatStoreValue,
    getCityColor,
    getStoreColor,
    onSelectCity,
    onSelectStore,
  ]);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut();
  }, []);

  const handleCenterColombia = useCallback(() => {
    mapRef.current?.fitBounds(REGION_BOUNDS.ALL, { padding: [24, 24], animate: true });
  }, []);

  return (
    <div className="relative w-full h-full min-h-[68vh] sm:min-h-[76vh] bg-[#E8F1F8]">
      <div
        ref={containerRef}
        className="w-full h-full min-h-[68vh] sm:min-h-[76vh] z-0"
      />
      {/* Botones de zoom y estilo de mapa (Limpio ejecutivo vs Calles) */}
      <div
        data-export-ignore="1"
        className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-1.5"
      >
        <div className="inline-flex items-center bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-md p-1 gap-0.5">
          <button
            type="button"
            onClick={handleZoomIn}
            title="Acercar"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg hover:bg-slate-100 text-slate-900 font-black text-base flex items-center justify-center cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Alejar"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg hover:bg-slate-100 text-slate-900 font-black text-base flex items-center justify-center cursor-pointer"
          >
            −
          </button>
          <button
            type="button"
            onClick={handleCenterColombia}
            title="Centrar Colombia"
            className="px-2 h-7 sm:h-8 rounded-lg hover:bg-slate-100 text-slate-800 font-extrabold text-[10px] sm:text-[11px] flex items-center justify-center cursor-pointer"
          >
            Colombia
          </button>
        </div>

        <div className="inline-flex items-center bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-md p-1 gap-0.5 text-[10px] sm:text-[11px] font-extrabold">
          <button
            type="button"
            onClick={() => setMapStyle('clean')}
            title="Mapa limpio estilo ejecutivo (sin ruido visual)"
            className={`px-2 py-1 rounded-lg cursor-pointer ${
              mapStyle === 'clean'
                ? 'bg-[#0D9488] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Limpio
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('streets')}
            title="Mapa con nombres detallados de calles y barrios"
            className={`px-2 py-1 rounded-lg cursor-pointer ${
              mapStyle === 'streets'
                ? 'bg-[#0D9488] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Calles
          </button>
        </div>
      </div>
    </div>
  );
}
