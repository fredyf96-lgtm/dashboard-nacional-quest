import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Table2,
  Store,
  Target,
  Settings,
  Download,
  Upload,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  Save,
  FileUp,
  Calendar,
  RefreshCw,
  CloudOff,
  Folder,
  Lock,
  Unlock,
  MapPin,
  LogOut,
  Package,
  BarChart3,
  Loader2,
} from 'lucide-react';
import {
  STORAGE_KEY_PREFIX,
  CLOSED_STORES_LEADER,
  MONTHS_CATALOG,
  CANAL_LABELS,
  STORES_CATALOG,
  getEffectiveStores,
  getShortLeaderName,
  normalizeWhatsAppPhone,
  buildWhatsAppUrl,
  getDaysInMonth,
  getPeriodKey,
  getMonthLabel,
  getMonthShortLabel,
  getDefaultStoreDailyPpto,
  getColombiaHolidaysForMonth,
  INITIAL_CONFIG,
  EVENT_ORDER,
  matchesEventFilter,
  matchesCanalFilter,
  inferCiaFromCanal,
  normalizeStoreId,
  getDayMetadata,
  getMonthUniqueEvents,
  createEmptyStoreRecords,
  normalizeStoreRecords,
  parseNationalPivotBudgetFromExcel,
  parseTrafficReportFromExcel,
  parseBulkMatrixFromExcel,
  parseDailySalesReportFromExcel,
  fmtMillions,
  fmtInt,
  getMaxValidConversion,
  isTrafficOutlier,
} from './data';
import { useCloudSync } from './useCloudSync';
import { FIRESTORE_RULES_SNIPPET } from './config/firestoreRules';
import { useAdminAuth } from './hooks/useAdminAuth';
import AdminAuthModal from './components/modals/AdminAuthModal';
import AiAnalystModal from './analyst/AiAnalystModal';
import WhatsAppLogoSvg from './components/common/WhatsAppLogoSvg';
import { useIsMobile } from './hooks/useIsMobile';
import { useSortableRows } from './hooks/useSortableRows';
import { computeDashboardAnalytics } from './engine/metricsEngine';
import {
  buildExecutiveWhatsAppMessage as generateExecutiveWhatsAppMessage,
  buildStoreWhatsAppMessage as generateStoreWhatsAppMessage,
  buildLeaderWhatsAppMessage as generateLeaderWhatsAppMessage,
} from './engine/whatsappReports';
import {
  useChartReplay,
  maskDailySeries,
  computeFixedMaxDomain,
} from './ChartReplayControl';
import { DashboardContext } from './context/DashboardContext';
import ConfirmModal from './components/modals/ConfirmModal';
import ClearDataModal from './components/modals/ClearDataModal';
import WhatsAppCenterModal from './components/modals/WhatsAppCenterModal';
import BulkImportModal from './components/modals/BulkImportModal';
import DashboardTab from './components/tabs/DashboardTab';
import RegionesTab from './components/tabs/RegionesTab';
import ResumenTab from './components/tabs/ResumenTab';
import CapturaTab from './components/tabs/CapturaTab';
import TiendasTab from './components/tabs/TiendasTab';
import PerdidaTab from './components/tabs/PerdidaTab';
import ParametrosTab from './components/tabs/ParametrosTab';
import DomainAccessGate from './components/common/DomainAccessGate';
import LiveViewersBadge from './components/common/LiveViewersBadge';
import { useLivePresence } from './hooks/useLivePresence';
import {
  getStoredViewerEmail,
  saveViewerEmail,
  clearViewerEmail,
} from './utils/viewerAccess';
import {
  ALL_FILTER,
  normalizeMultiFilter,
  matchesMultiFilter,
  isFilterActive,
  getSingleIncludedItem,
  pruneMultiFilter,
  formatMultiFilterSummary,
} from './utils/multiFilter';

const ProductModule = lazy(() => import('./components/product/ProductModule'));

export default function App() {
  const [viewerEmail, setViewerEmail] = useState(() => getStoredViewerEmail());

  const handleGrantAccess = useCallback((validEmail) => {
    const saved = saveViewerEmail(validEmail);
    if (saved) setViewerEmail(saved);
  }, []);

  const handleChangeViewerEmail = useCallback(() => {
    clearViewerEmail();
    setViewerEmail('');
  }, []);

  if (!viewerEmail) {
    return <DomainAccessGate onGrantAccess={handleGrantAccess} />;
  }

  return (
    <DashboardWorkspace
      viewerEmail={viewerEmail}
      onChangeViewerEmail={handleChangeViewerEmail}
    />
  );
}

function DashboardWorkspace({ viewerEmail, onChangeViewerEmail }) {
  const isMobile = useIsMobile(768);

  const [config, setConfig] = useState(() => {
    try {
      const savedGlobal = JSON.parse(
        localStorage.getItem(`${STORAGE_KEY_PREFIX}_global`) || 'null'
      );
      if (savedGlobal) {
        const merged = {
          ...INITIAL_CONFIG,
          ...savedGlobal,
        };
        const effStores = getEffectiveStores(merged);
        const sNames = {};
        const sCanals = {};
        const sLeaders = {};
        const sPhones = {};
        effStores.forEach((s) => {
          sNames[s.id] = s.name;
          sCanals[s.id] = s.canal;
          sLeaders[s.id] = s.leader;
          sPhones[s.id] = s.phone || '';
        });
        return {
          ...merged,
          storesList: effStores,
          storeNames: sNames,
          storeCanals: sCanals,
          storeLeaders: sLeaders,
          storePhones: sPhones,
        };
      }
    } catch (e) {}
    return INITIAL_CONFIG;
  });

  const activeCatalogStores = useMemo(
    () => getEffectiveStores(config),
    [config]
  );

  const [records, setRecords] = useState(() => {
    const pKey = getPeriodKey(INITIAL_CONFIG.year, INITIAL_CONFIG.monthNum);
    let initStores = STORES_CATALOG;
    try {
      const savedGlobal = JSON.parse(
        localStorage.getItem(`${STORAGE_KEY_PREFIX}_global`) || 'null'
      );
      if (savedGlobal) {
        initStores = getEffectiveStores(savedGlobal);
      }
    } catch (e) {}

    try {
      const savedPeriod = JSON.parse(
        localStorage.getItem(`${STORAGE_KEY_PREFIX}_${pKey}`) || 'null'
      );
      if (savedPeriod?.records?.stores) {
        return normalizeStoreRecords(
          savedPeriod.records,
          INITIAL_CONFIG.year,
          INITIAL_CONFIG.monthNum,
          initStores
        );
      }
    } catch (e) {}
    return createEmptyStoreRecords(
      INITIAL_CONFIG.year,
      INITIAL_CONFIG.monthNum,
      initStores
    );
  });

  const [eventsMap, setEventsMap] = useState(() => {
    const pKey = getPeriodKey(INITIAL_CONFIG.year, INITIAL_CONFIG.monthNum);
    try {
      const savedPeriod = JSON.parse(
        localStorage.getItem(`${STORAGE_KEY_PREFIX}_${pKey}`) || 'null'
      );
      if (savedPeriod?.eventsMap) return savedPeriod.eventsMap;
    } catch (e) {}
    return {};
  });

  const [toast, setToast] = useState(null);
  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  }, []);

  const {
    isAdminUnlocked,
    authModalOpen,
    authLoading,
    authError,
    setAuthError,
    requireAdmin,
    closeAuthModal,
    loginWithLocalPin,
    updateLocalTransitionPin,
    lockAdmin: handleLockAdmin,
  } = useAdminAuth({ showToast });

  const [localPinDraft, setLocalPinDraft] = useState('');

  const { syncStatus, lastSyncTime, syncError, forceSyncNow } = useCloudSync({
    config,
    setConfig,
    records,
    setRecords,
    eventsMap,
    setEventsMap,
    canWrite: isAdminUnlocked,
  });

  const daysCount = useMemo(
    () => getDaysInMonth(config.year, config.monthNum),
    [config.year, config.monthNum]
  );

  const activeMonthName = useMemo(
    () => getMonthLabel(config.monthNum),
    [config.monthNum]
  );

  const activeMonthShort = useMemo(
    () => getMonthShortLabel(config.monthNum),
    [config.monthNum]
  );

  const activeMonthHolidaysList = useMemo(() => {
    const map = getColombiaHolidaysForMonth(config.year, config.monthNum);
    return Object.entries(map)
      .map(([d, name]) => ({ day: Number(d), name }))
      .sort((a, b) => a.day - b.day);
  }, [config.year, config.monthNum]);

  // Lista única de líderes (con Almacenes Cerrados visible al final para filtrar fácil)
  const allLeadersList = useMemo(() => {
    const set = new Set();
    activeCatalogStores.forEach((st) => {
      set.add(st.leader || 'Sin Líder');
    });
    return Array.from(set).sort((a, b) => {
      if (a === CLOSED_STORES_LEADER) return 1;
      if (b === CLOSED_STORES_LEADER) return -1;
      return a.localeCompare(b, 'es');
    });
  }, [activeCatalogStores]);

  // Dos módulos principales independientes: KPIs Comerciales vs Análisis de Producto
  const [activeModule, setActiveModule] = useState('comercial'); // 'comercial' | 'producto'
  // Navegación y filtros en cascada (Líder -> Canal/Cia -> Tienda -> Activaciones -> Fechas)
  const [activeTab, setActiveTab] = useState('dashboard');
  const livePresence = useLivePresence({
    viewerEmail,
    activeTab: activeModule === 'producto' ? 'producto' : activeTab,
    enabled: Boolean(viewerEmail),
  });
  const [startDay, setStartDay] = useState(1);
  const [cutoffDay, setCutoffDay] = useState(21);
  const [leaderFilter, setLeaderFilterState] = useState(ALL_FILTER);
  const [canalFilter, setCanalFilter] = useState('ALL');
  const [storeFilter, setStoreFilterState] = useState(ALL_FILTER);

  const setLeaderFilter = useCallback((next) => {
    setLeaderFilterState(normalizeMultiFilter(next));
  }, []);

  const setStoreFilter = useCallback((next) => {
    setStoreFilterState(normalizeMultiFilter(next));
  }, []);
  const [activationFilter, setActivationFilter] = useState('ALL');
  const [capturaStore, setCapturaStore] = useState(
    () => activeCatalogStores[0]?.id || 'Q129'
  );
  const [storeTabFilter, setStoreTabFilter] = useState('ALL');
  const [rankingIndicator, setRankingIndicator] = useState('sales');

  // Formulario rápido en Venta por Tienda
  const [quickStore, setQuickStore] = useState(
    () => activeCatalogStores[0]?.id || 'Q129'
  );
  const [quickDay, setQuickDay] = useState(1);
  const [quickOperated, setQuickOperated] = useState(true);
  const [quickSales, setQuickSales] = useState('');
  const [quickUnits, setQuickUnits] = useState('');
  const [quickTickets, setQuickTickets] = useState('');
  const [quickTraffic, setQuickTraffic] = useState('');
  const [quickSalesLY, setQuickSalesLY] = useState('');
  const [quickUnitsLY, setQuickUnitsLY] = useState('');
  const [quickTicketsLY, setQuickTicketsLY] = useState('');
  const [quickTrafficLY, setQuickTrafficLY] = useState('');

  // Estados para Parámetros (Tiendas, Líderes, PIN y Activaciones)
  const [newStoreCanal, setNewStoreCanal] = useState('Q');
  const [newStoreLeader, setNewStoreLeader] = useState('FLOREZ PEÑA FREDY FABIAN');
  const [newStoreCode, setNewStoreCode] = useState('');
  const [newStoreName, setNewStoreName] = useState('');
  const [newStorePhone, setNewStorePhone] = useState('');
  const [codeDrafts, setCodeDrafts] = useState({});
  const [hasUnsavedParams, setHasUnsavedParams] = useState(false);
  const [paramsStoreSearch, setParamsStoreSearch] = useState('');
  const [paramsLeaderFilter, setParamsLeaderFilter] = useState('ALL');

  const [weeklyEventText, setWeeklyEventText] = useState('');
  const [weekStartDay, setWeekStartDay] = useState(1);
  const [weekEndDay, setWeekEndDay] = useState(6);

  // Modales: Cargue Masivo Excel (4 modos), Carpeta, WhatsApp, IA y Limpiar 3 pasos
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkField, setBulkField] = useState('ppto');
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkMode, setBulkMode] = useState('daily_report'); // 'daily_report' | 'traffic_report' | 'pivot_budget' | 'matrix'
  const [bulkTargetDay, setBulkTargetDay] = useState(1);
  const [bulkDailyIncludeLY, setBulkDailyIncludeLY] = useState(true);
  const [bulkDailyIncludePpto, setBulkDailyIncludePpto] = useState(false);
  const [bulkTrafficIncludeSales, setBulkTrafficIncludeSales] = useState(false);

  const [filesMenuOpen, setFilesMenuOpen] = useState(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappSearch, setWhatsappSearch] = useState('');
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [sentWhatsAppIds, setSentWhatsAppIds] = useState({});
  const [copiedKey, setCopiedKey] = useState(null);

  // Modal de borrado seguro con 3 confirmaciones
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearStoreId, setClearStoreId] = useState('ALL');
  const [clearDateMode, setClearDateMode] = useState('single'); // 'single' | 'range' | 'month'
  const [clearSingleDay, setClearSingleDay] = useState(1);
  const [clearRangeStart, setClearRangeStart] = useState(1);
  const [clearRangeEnd, setClearRangeEnd] = useState(1);
  const [clearStep, setClearStep] = useState(1);

  const [confirmModal, setConfirmModal] = useState(null);
  const [copiedRules, setCopiedRules] = useState(false);
  const fileInputRef = useRef(null);

  const effectiveCutoffDay = Math.min(Math.max(1, cutoffDay), daysCount);
  const effectiveStartDay = Math.min(Math.max(1, startDay), effectiveCutoffDay);

  const handleStartDayChange = (val) => {
    const next = Math.min(Math.max(1, Number(val) || 1), daysCount);
    setStartDay(next);
    if (next > cutoffDay) setCutoffDay(next);
  };

  const handleCutoffDayChange = (val) => {
    const next = Math.min(Math.max(1, Number(val) || 1), daysCount);
    setCutoffDay(next);
    if (next < startDay) setStartDay(next);
  };

  useEffect(() => {
    if (cutoffDay > daysCount) setCutoffDay(daysCount);
    if (startDay > daysCount) setStartDay(1);
    if (startDay > cutoffDay) setStartDay(cutoffDay);
    if (quickDay > daysCount) setQuickDay(daysCount);
    if (weekEndDay > daysCount) setWeekEndDay(daysCount);
  }, [daysCount, startDay, cutoffDay, quickDay, weekEndDay]);

  useEffect(() => {
    if (bulkModalOpen) {
      setBulkTargetDay(effectiveCutoffDay);
    }
  }, [bulkModalOpen, effectiveCutoffDay]);

  // Tiendas filtradas por Líder (selección múltiple o "Todos menos...") + Canal/Cia
  const visibleStores = useMemo(() => {
    return activeCatalogStores.filter((st) => {
      if (!matchesMultiFilter(leaderFilter, st.leader)) return false;
      return matchesCanalFilter(st, canalFilter);
    });
  }, [activeCatalogStores, leaderFilter, canalFilter]);

  const monthUniqueEvents = useMemo(
    () =>
      getMonthUniqueEvents(
        config.year,
        config.monthNum,
        config.holidays,
        eventsMap
      ),
    [config.year, config.monthNum, config.holidays, eventsMap]
  );

  const eventSuggestions = useMemo(() => {
    const set = new Set([
      ...EVENT_ORDER,
      ...monthUniqueEvents.activations,
      ...monthUniqueEvents.baseEvents,
    ]);
    return Array.from(set);
  }, [monthUniqueEvents]);

  useEffect(() => {
    if (activationFilter.startsWith('EVENT:')) {
      const target = activationFilter.slice(6).trim().toLowerCase();
      const allNow = [
        ...monthUniqueEvents.activations,
        ...monthUniqueEvents.baseEvents,
      ].map((x) => x.toLowerCase());
      if (!allNow.includes(target)) {
        setActivationFilter('ALL');
      }
    }
  }, [activationFilter, monthUniqueEvents]);

  useEffect(() => {
    if (isFilterActive(storeFilter)) {
      const visibleIdsSet = new Set(visibleStores.map((s) => s.id));
      const pruned = pruneMultiFilter(storeFilter, visibleIdsSet);
      if (
        pruned.mode !== storeFilter.mode ||
        pruned.items.length !== storeFilter.items.length
      ) {
        setStoreFilterState(pruned);
      }
    }
    if (
      visibleStores.length > 0 &&
      !visibleStores.some((s) => s.id === capturaStore)
    ) {
      setCapturaStore(visibleStores[0].id);
    }
    if (
      visibleStores.length > 0 &&
      !visibleStores.some((s) => s.id === quickStore)
    ) {
      setQuickStore(visibleStores[0].id);
    }
    if (
      storeTabFilter !== 'ALL' &&
      !visibleStores.some((s) => s.id === storeTabFilter)
    ) {
      setStoreTabFilter('ALL');
    }
  }, [visibleStores, storeFilter, capturaStore, quickStore, storeTabFilter]);

  useEffect(() => {
    const arr = records.stores[quickStore] || [];
    const row = arr[quickDay - 1];
    if (row) {
      setQuickOperated(row.operated);
      setQuickSales(row.sales !== 0 ? String(row.sales) : '');
      setQuickUnits(row.units !== 0 ? String(row.units) : '');
      setQuickTickets(row.tickets !== 0 ? String(row.tickets) : '');
      setQuickTraffic(row.traffic > 0 ? String(row.traffic) : '');
      setQuickSalesLY(row.salesLY !== 0 ? String(row.salesLY) : '');
      setQuickUnitsLY(row.unitsLY !== 0 ? String(row.unitsLY) : '');
      setQuickTicketsLY(row.ticketsLY !== 0 ? String(row.ticketsLY) : '');
      setQuickTrafficLY(row.trafficLY > 0 ? String(row.trafficLY) : '');
    }
  }, [quickStore, quickDay, records]);

  useEffect(() => {
    if (!isAdminUnlocked && activeTab === 'captura') {
      setActiveTab('dashboard');
    }
  }, [isAdminUnlocked, activeTab]);

  const handleCopyFirestoreRules = async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      setCopiedRules(true);
      showToast('Reglas de Firestore copiadas al portapapeles.');
      setTimeout(() => setCopiedRules(false), 3000);
    } catch (e) {
      showToast('No se pudo copiar automáticamente.');
    }
  };

  // ============================================================================
  // ACTIVACIONES SEMANALES MANUALES EN PARÁMETROS
  // ============================================================================

  const handleApplyWeeklyActivation = (e) => {
    if (e) e.preventDefault();
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    const label = weeklyEventText.trim();
    if (!label) {
      showToast('Escribe el nombre de la activación de la semana antes de aplicar.');
      return;
    }
    const start = Math.max(1, Math.min(daysCount, Number(weekStartDay) || 1));
    const end = Math.max(start, Math.min(daysCount, Number(weekEndDay) || start));

    setEventsMap((prev) => {
      const next = { ...prev };
      for (let d = start; d <= end; d++) {
        next[d] = label;
      }
      return next;
    });
    setHasUnsavedParams(true);
    showToast(
      `Activación "${label}" aplicada del día ${start} al ${end} de ${activeMonthName}.`
    );
  };

  const handleResetRangeToBase = () => {
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    const start = Math.max(1, Math.min(daysCount, Number(weekStartDay) || 1));
    const end = Math.max(start, Math.min(daysCount, Number(weekEndDay) || start));

    setEventsMap((prev) => {
      const next = { ...prev };
      for (let d = start; d <= end; d++) {
        next[d] = 'Día Regular';
      }
      return next;
    });
    setHasUnsavedParams(true);
    showToast(`Días ${start} al ${end} marcados como "Día Regular" (sin activación).`);
  };

  const handleSelectWeekShortcut = (weekObj) => {
    setWeekStartDay(weekObj.start);
    setWeekEndDay(weekObj.end);
  };

  // ============================================================================
  // GESTIÓN DE TIENDAS, LÍDERES Y TELÉFONOS WHATSAPP EN PARÁMETROS
  // ============================================================================

  const handleAddStore = (e) => {
    e.preventDefault();
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    const cleanCode = normalizeStoreId(newStoreCode, inferCiaFromCanal(newStoreCanal));
    const cleanName = (newStoreName.trim() || cleanCode).trim();
    const cleanPhone = newStorePhone.trim();
    const cleanLeader = (newStoreLeader || 'Sin Líder').replace(/\s+/g, ' ').trim();
    const cleanCia = inferCiaFromCanal(newStoreCanal);

    if (!cleanCode) {
      showToast('Escribe un código para la tienda (ej. Q160, QST511 o FQ120).');
      return;
    }

    if (
      activeCatalogStores.some(
        (s) => s.id.toUpperCase() === cleanCode.toUpperCase()
      )
    ) {
      showToast(`Ya existe una tienda con el código ${cleanCode}.`);
      return;
    }

    const updatedStoresList = [
      ...activeCatalogStores,
      {
        id: cleanCode,
        canal: newStoreCanal,
        cia: cleanCia,
        leader: cleanLeader,
        name: cleanName,
        phone: cleanPhone,
      },
    ];

    setConfig((prev) => ({
      ...prev,
      storesList: updatedStoresList,
      storeNames: { ...prev.storeNames, [cleanCode]: cleanName },
      storeCanals: { ...prev.storeCanals, [cleanCode]: newStoreCanal },
      storeLeaders: { ...(prev.storeLeaders || {}), [cleanCode]: cleanLeader },
      storePhones: { ...(prev.storePhones || {}), [cleanCode]: cleanPhone },
    }));

    setRecords((prev) => {
      if (prev.stores[cleanCode]) return prev;
      const defaultPptos = getDefaultStoreDailyPpto(cleanCode, daysCount);
      return {
        ...prev,
        stores: {
          ...prev.stores,
          [cleanCode]: Array.from({ length: daysCount }, (_, idx) => ({
            day: idx + 1,
            operated: true,
            ppto: defaultPptos[idx] || 0,
            sales: 0,
            units: 0,
            tickets: 0,
            traffic: 0,
            salesLY: 0,
            unitsLY: 0,
            ticketsLY: 0,
            trafficLY: 0,
          })),
        },
      };
    });

    setNewStoreCode('');
    setNewStoreName('');
    setNewStorePhone('');
    setHasUnsavedParams(true);
    showToast(
      `Tienda [${newStoreCanal}] ${cleanName} agregada a ${getShortLeaderName(cleanLeader)}.`
    );
  };

  const handleRemoveStore = (storeId) => {
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    if (activeCatalogStores.length <= 1) {
      showToast('Debe quedar al menos una tienda activa.');
      return;
    }
    const storeLabel = config.storeNames?.[storeId] || storeId;
    setConfirmModal({
      title: `Quitar tienda ${storeLabel} (${storeId})`,
      message: `Se quitará la tienda "${storeLabel}" (${storeId}) del maestro nacional.`,
      confirmText: 'Quitar tienda',
      type: 'danger',
      onConfirm: () => {
        const updatedStoresList = activeCatalogStores.filter(
          (s) => s.id !== storeId
        );
        const updatedNames = { ...config.storeNames };
        const updatedCanals = { ...config.storeCanals };
        const updatedLeaders = { ...(config.storeLeaders || {}) };
        const updatedPhones = { ...(config.storePhones || {}) };
        delete updatedNames[storeId];
        delete updatedCanals[storeId];
        delete updatedLeaders[storeId];
        delete updatedPhones[storeId];

        setConfig((prev) => ({
          ...prev,
          storesList: updatedStoresList,
          storeNames: updatedNames,
          storeCanals: updatedCanals,
          storeLeaders: updatedLeaders,
          storePhones: updatedPhones,
        }));

        setRecords((prev) => {
          const nextStores = { ...prev.stores };
          delete nextStores[storeId];
          return { ...prev, stores: nextStores };
        });

        setConfirmModal(null);
        setHasUnsavedParams(true);
        showToast(`Tienda ${storeLabel} quitada. Pulsa "Guardar cambios" para confirmar.`);
      },
    });
  };

  const handleUpdateStoreCanal = (storeId, newCanal) => {
    if (!isAdminUnlocked) return;
    const newCia = inferCiaFromCanal(newCanal);
    const updatedStoresList = activeCatalogStores.map((s) =>
      s.id === storeId ? { ...s, canal: newCanal, cia: newCia } : s
    );
    setConfig((prev) => ({
      ...prev,
      storesList: updatedStoresList,
      storeCanals: { ...prev.storeCanals, [storeId]: newCanal },
    }));
    setHasUnsavedParams(true);
  };

  const handleUpdateStoreLeader = (storeId, newLeader) => {
    if (!isAdminUnlocked) return;
    const updatedStoresList = activeCatalogStores.map((s) =>
      s.id === storeId ? { ...s, leader: newLeader } : s
    );
    setConfig((prev) => ({
      ...prev,
      storesList: updatedStoresList,
      storeLeaders: { ...(prev.storeLeaders || {}), [storeId]: newLeader },
    }));
    setHasUnsavedParams(true);
  };

  const handleUpdateStoreName = (storeId, newName) => {
    if (!isAdminUnlocked) return;
    const updatedStoresList = activeCatalogStores.map((s) =>
      s.id === storeId ? { ...s, name: newName } : s
    );
    setConfig((prev) => ({
      ...prev,
      storesList: updatedStoresList,
      storeNames: { ...prev.storeNames, [storeId]: newName },
    }));
    setHasUnsavedParams(true);
  };

  const handleUpdateStorePhone = (storeId, newPhone) => {
    if (!isAdminUnlocked) return;
    const updatedStoresList = activeCatalogStores.map((s) =>
      s.id === storeId ? { ...s, phone: newPhone } : s
    );
    setConfig((prev) => ({
      ...prev,
      storesList: updatedStoresList,
      storePhones: { ...(prev.storePhones || {}), [storeId]: newPhone },
    }));
    setHasUnsavedParams(true);
  };

  const handleUpdateLeaderPhone = (leaderName, newPhone) => {
    if (!isAdminUnlocked) return;
    setConfig((prev) => ({
      ...prev,
      leaderPhones: { ...(prev.leaderPhones || {}), [leaderName]: newPhone },
    }));
    setHasUnsavedParams(true);
  };

  const handleCommitStoreCodeRename = (oldId) => {
    if (!isAdminUnlocked) return;
    const draft = codeDrafts[oldId];
    if (draft === undefined) return;

    const cleanNewId = normalizeStoreId(draft);
    setCodeDrafts((prev) => {
      const copy = { ...prev };
      delete copy[oldId];
      return copy;
    });

    if (!cleanNewId || cleanNewId === oldId) return;

    if (
      activeCatalogStores.some(
        (s) => s.id.toUpperCase() === cleanNewId.toUpperCase()
      )
    ) {
      showToast(`El código ${cleanNewId} ya está en uso por otra tienda.`);
      return;
    }

    const oldStore = activeCatalogStores.find((s) => s.id === oldId);
    const currentName = config.storeNames?.[oldId] || oldStore?.name || oldId;
    const currentCanal = config.storeCanals?.[oldId] || oldStore?.canal || 'Q';
    const currentLeader = config.storeLeaders?.[oldId] || oldStore?.leader || 'Sin Líder';
    const currentPhone = config.storePhones?.[oldId] || oldStore?.phone || '';
    const nextName =
      currentName.toUpperCase() === oldId.toUpperCase()
        ? cleanNewId
        : currentName;

    const updatedStoresList = activeCatalogStores.map((s) =>
      s.id === oldId
        ? {
            id: cleanNewId,
            canal: currentCanal,
            cia: inferCiaFromCanal(currentCanal),
            leader: currentLeader,
            name: nextName,
            phone: currentPhone,
          }
        : s
    );

    const updatedNames = { ...config.storeNames };
    const updatedCanals = { ...config.storeCanals };
    const updatedLeaders = { ...(config.storeLeaders || {}) };
    const updatedPhones = { ...(config.storePhones || {}) };
    delete updatedNames[oldId];
    delete updatedCanals[oldId];
    delete updatedLeaders[oldId];
    delete updatedPhones[oldId];
    updatedNames[cleanNewId] = nextName;
    updatedCanals[cleanNewId] = currentCanal;
    updatedLeaders[cleanNewId] = currentLeader;
    updatedPhones[cleanNewId] = currentPhone;

    setConfig((prev) => ({
      ...prev,
      storesList: updatedStoresList,
      storeNames: updatedNames,
      storeCanals: updatedCanals,
      storeLeaders: updatedLeaders,
      storePhones: updatedPhones,
    }));

    setRecords((prev) => {
      const nextStores = { ...prev.stores };
      const existingRows = nextStores[oldId];
      delete nextStores[oldId];
      if (existingRows) {
        nextStores[cleanNewId] = existingRows;
      }
      return { ...prev, stores: nextStores };
    });

    if (capturaStore === oldId) setCapturaStore(cleanNewId);
    if (quickStore === oldId) setQuickStore(cleanNewId);
    if (storeFilter.items.includes(oldId)) {
      setStoreFilter({
        ...storeFilter,
        items: storeFilter.items.map((id) => (id === oldId ? cleanNewId : id)),
      });
    }
    if (storeTabFilter === oldId) setStoreTabFilter(cleanNewId);

    setHasUnsavedParams(true);
    showToast(`Código actualizado de ${oldId} a ${cleanNewId}.`);
  };

  const handleSaveAllParams = async () => {
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    const cleanStoresList = activeCatalogStores.map((st) => {
      const name =
        (config.storeNames?.[st.id] || st.name || st.id).trim() || st.id;
      const canal = config.storeCanals?.[st.id] || st.canal || 'Q';
      const cia = inferCiaFromCanal(canal);
      const leader = String(
        config.storeLeaders?.[st.id] || st.leader || 'Sin Líder'
      )
        .replace(/\s+/g, ' ')
        .trim();
      const phone = String(config.storePhones?.[st.id] ?? st.phone ?? '').trim();
      return { id: st.id, canal, cia, leader, name, phone };
    });

    const cleanNames = {};
    const cleanCanals = {};
    const cleanLeaders = {};
    const cleanPhones = {};
    cleanStoresList.forEach((s) => {
      cleanNames[s.id] = s.name;
      cleanCanals[s.id] = s.canal;
      cleanLeaders[s.id] = s.leader;
      cleanPhones[s.id] = s.phone;
    });

    const cleanLeaderPhones = {};
    if (config.leaderPhones && typeof config.leaderPhones === 'object') {
      Object.entries(config.leaderPhones).forEach(([ld, ph]) => {
        const cleanKey = String(ld || '').trim();
        if (cleanKey) cleanLeaderPhones[cleanKey] = String(ph || '').trim();
      });
    }

    const nextConfig = {
      ...config,
      managerName: (config.managerName || 'Clara').trim(),
      managerPhone: String(config.managerPhone || '').trim(),
      maxValidConversion: getMaxValidConversion(config),
      storesList: cleanStoresList,
      storeNames: cleanNames,
      storeCanals: cleanCanals,
      storeLeaders: cleanLeaders,
      storePhones: cleanPhones,
      leaderPhones: cleanLeaderPhones,
    };
    delete nextConfig.adminPin;

    if (localPinDraft.trim()) {
      await updateLocalTransitionPin(localPinDraft);
      setLocalPinDraft('');
    }

    setConfig(nextConfig);
    setHasUnsavedParams(false);

    try {
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}_global`,
        JSON.stringify({
          zoneCode: nextConfig.zoneCode,
          zoneName: nextConfig.zoneName,
          channel: nextConfig.channel,
          leader: nextConfig.leader,
          managerName: nextConfig.managerName,
          managerPhone: nextConfig.managerPhone,
          targetConversion: nextConfig.targetConversion,
          maxValidConversion: nextConfig.maxValidConversion,
          targetAPF: nextConfig.targetAPF,
          targetPPF: nextConfig.targetPPF,
          storesList: cleanStoresList,
          storeNames: cleanNames,
          storeCanals: cleanCanals,
          storeLeaders: cleanLeaders,
          storePhones: cleanPhones,
          leaderPhones: cleanLeaderPhones,
        })
      );
    } catch {
      // Ignorar límites de cuota de localStorage
    }

    const synced = await forceSyncNow();
    if (synced) {
      showToast(
        `¡Guardado! ${cleanStoresList.length} tiendas, WhatsApp y activaciones sincronizados.`
      );
    } else {
      showToast(
        `Guardado localmente. Inicia sesión con Cuenta Firebase y verifica las reglas de Firestore.`
      );
    }
  };

  // ============================================================================
  // CARGUE MASIVO DESDE EXCEL (4 MODOS: VENTAS DIARIO · TRÁFICO · PPTO DINÁMICO · MATRIZ)
  // ============================================================================

  const dailyReportPreview = useMemo(() => {
    if (!bulkModalOpen || bulkMode !== 'daily_report') return null;
    return parseDailySalesReportFromExcel(
      bulkRawText,
      activeCatalogStores,
      config.storeNames
    );
  }, [bulkModalOpen, bulkMode, bulkRawText, activeCatalogStores, config.storeNames]);

  const trafficReportPreview = useMemo(() => {
    if (!bulkModalOpen || bulkMode !== 'traffic_report') return null;
    return parseTrafficReportFromExcel(
      bulkRawText,
      activeCatalogStores,
      config.storeNames,
      config.year,
      config.monthNum
    );
  }, [
    bulkModalOpen,
    bulkMode,
    bulkRawText,
    activeCatalogStores,
    config.storeNames,
    config.year,
    config.monthNum,
  ]);

  const pivotBudgetPreview = useMemo(() => {
    if (!bulkModalOpen || bulkMode !== 'pivot_budget') return null;
    return parseNationalPivotBudgetFromExcel(
      bulkRawText,
      activeCatalogStores,
      daysCount
    );
  }, [bulkModalOpen, bulkMode, bulkRawText, activeCatalogStores, daysCount]);

  const bulkPreview = useMemo(() => {
    if (!bulkModalOpen || bulkMode !== 'matrix') return null;
    return parseBulkMatrixFromExcel(
      bulkRawText,
      activeCatalogStores,
      config.storeNames,
      daysCount
    );
  }, [
    bulkModalOpen,
    bulkMode,
    bulkRawText,
    activeCatalogStores,
    config.storeNames,
    daysCount,
  ]);

  const handleDownloadBulkTemplate = () => {
    const dayHeaders = Array.from({ length: daysCount }, (_, i) => `Dia_${i + 1}`);
    const header = ['Codigo_Tienda', 'Nombre_Tienda', ...dayHeaders].join(';');
    const rows = visibleStores.map((st) => {
      const storeRows = records.stores[st.id] || [];
      const vals = Array.from({ length: daysCount }, (_, idx) => {
        const v = storeRows[idx]?.[bulkField] ?? 0;
        return Math.round(v);
      });
      return [st.id, `"${config.storeNames[st.id] || st.name}"`, ...vals].join(';');
    });

    const csv = '\uFEFF' + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Plantilla_${bulkField.toUpperCase()}_${activeMonthName}_${config.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Plantilla CSV descargada.');
  };

  const handleApplyBulkUpload = () => {
    // 1. INFORME DE VENTAS DIARIO
    if (bulkMode === 'daily_report') {
      if (!dailyReportPreview?.ok) return;
      const targetDay = Math.min(Math.max(1, Number(bulkTargetDay) || 1), daysCount);

      setRecords((prev) => {
        const nextStores = { ...prev.stores };
        Object.entries(dailyReportPreview.updatesByStore).forEach(
          ([storeId, entry]) => {
            const currentArr =
              nextStores[storeId] ||
              createEmptyStoreRecords(
                config.year,
                config.monthNum,
                activeCatalogStores
              ).stores[storeId];

            nextStores[storeId] = currentArr.map((row) => {
              if (row.day !== targetDay) return row;
              return {
                ...row,
                operated: entry.sales !== 0 || entry.tickets !== 0 ? true : row.operated,
                sales: entry.sales,
                units: entry.units,
                tickets: entry.tickets,
                ...(bulkDailyIncludeLY
                  ? {
                      salesLY: entry.salesLY,
                      unitsLY: entry.unitsLY,
                      ticketsLY: entry.ticketsLY,
                    }
                  : {}),
                ...(bulkDailyIncludePpto ? { ppto: entry.ppto } : {}),
              };
            });
          }
        );
        return { ...prev, stores: nextStores };
      });

      const targetDateTxt = `${String(targetDay).padStart(2, '0')}/${String(
        config.monthNum
      ).padStart(2, '0')}/${config.year}`;
      showToast(
        `Ventas del ${targetDateTxt} cargadas en ${dailyReportPreview.matchedStores.length} tiendas y sincronizadas en Firebase.`
      );
      setBulkModalOpen(false);
      setBulkRawText('');
      return;
    }

    // 2. TRÁFICO MASIVO (Detecta automáticamente Año Actual y Año Anterior LY por Fecha)
    if (bulkMode === 'traffic_report') {
      if (!trafficReportPreview?.ok) return;

      setRecords((prev) => {
        const nextStores = { ...prev.stores };
        Object.entries(trafficReportPreview.updatesByStoreDay).forEach(
          ([storeId, daysObj]) => {
            const currentArr =
              nextStores[storeId] ||
              createEmptyStoreRecords(
                config.year,
                config.monthNum,
                activeCatalogStores
              ).stores[storeId];

            nextStores[storeId] = currentArr.map((row) => {
              const entry = daysObj[row.day];
              if (!entry) return row;
              let updated = { ...row };
              if (entry.current) {
                updated = {
                  ...updated,
                  operated:
                    entry.current.traffic > 0 || entry.current.sales !== 0
                      ? true
                      : updated.operated,
                  traffic: entry.current.traffic,
                  ...(bulkTrafficIncludeSales
                    ? {
                        sales: entry.current.sales,
                        tickets: entry.current.tickets,
                        units: entry.current.units,
                      }
                    : {}),
                };
              }
              if (entry.ly) {
                updated = {
                  ...updated,
                  trafficLY: entry.ly.traffic,
                  ...(bulkTrafficIncludeSales
                    ? {
                        salesLY: entry.ly.sales,
                        ticketsLY: entry.ly.tickets,
                        unitsLY: entry.ly.units,
                      }
                    : {}),
                };
              }
              return updated;
            });
          }
        );
        return { ...prev, stores: nextStores };
      });

      const daysTxt =
        trafficReportPreview.daysDetected.length === 1
          ? `día ${trafficReportPreview.daysDetected[0]}`
          : `${trafficReportPreview.daysDetected.length} días`;
      const parts = [];
      if (trafficReportPreview.countCurrent > 0) {
        parts.push(`${config.year}: ${fmtInt(trafficReportPreview.totalEntradas)} entr.`);
      }
      if (trafficReportPreview.countLY > 0) {
        parts.push(`LY ${config.year - 1}: ${fmtInt(trafficReportPreview.totalEntradasLY)} entr.`);
      }
      showToast(
        `Tráfico cargado en ${trafficReportPreview.storesUpdatedCount} tiendas (${daysTxt} · ${parts.join(' | ')}).`
      );
      setBulkModalOpen(false);
      setBulkRawText('');
      return;
    }

    // 3. PRESUPUESTO NACIONAL DESDE TABLA DINÁMICA (Lider | cia | co | Desc | Fechas...)
    if (bulkMode === 'pivot_budget') {
      if (!pivotBudgetPreview?.ok) return;

      const existingMap = new Map(activeCatalogStores.map((s) => [s.id, s]));
      pivotBudgetPreview.parsedStores.forEach((ps) => {
        const prevSt = existingMap.get(ps.id);
        existingMap.set(ps.id, {
          id: ps.id,
          canal: ps.canal,
          cia: ps.cia,
          leader: ps.leader,
          name: ps.name,
          phone: prevSt?.phone || ps.phone || '',
        });
      });

      const mergedStoresList = Array.from(existingMap.values());
      const nextNames = {};
      const nextCanals = {};
      const nextLeaders = {};
      const nextPhones = {};
      mergedStoresList.forEach((s) => {
        nextNames[s.id] = s.name;
        nextCanals[s.id] = s.canal;
        nextLeaders[s.id] = s.leader;
        nextPhones[s.id] = s.phone || '';
      });

      setConfig((prev) => ({
        ...prev,
        storesList: mergedStoresList,
        storeNames: nextNames,
        storeCanals: nextCanals,
        storeLeaders: nextLeaders,
        storePhones: nextPhones,
      }));

      setRecords((prev) => {
        const base = normalizeStoreRecords(
          prev,
          config.year,
          config.monthNum,
          mergedStoresList
        );
        const nextStores = { ...base.stores };

        Object.entries(pivotBudgetPreview.updatesByStore).forEach(
          ([storeId, daysMap]) => {
            const currentArr = nextStores[storeId] || [];
            nextStores[storeId] = currentArr.map((row) => {
              if (daysMap[row.day] !== undefined) {
                return { ...row, ppto: daysMap[row.day] };
              }
              return row;
            });
          }
        );

        return { stores: nextStores };
      });

      showToast(
        `Presupuesto Nacional cargado: ${pivotBudgetPreview.parsedStores.length} tiendas (${pivotBudgetPreview.leadersCount} líderes · ${fmtMillions(
          pivotBudgetPreview.totalBudget,
          1
        )}).`
      );
      setBulkModalOpen(false);
      setBulkRawText('');
      return;
    }

    // 4. MATRIZ MENSUAL
    if (!bulkPreview?.ok) return;
    const isNonNegMatrixField =
      bulkField === 'ppto' || bulkField === 'traffic' || bulkField === 'trafficLY';
    setRecords((prev) => {
      const nextStores = { ...prev.stores };
      Object.entries(bulkPreview.updatesByStore).forEach(([storeId, daysMap]) => {
        const currentArr =
          nextStores[storeId] ||
          createEmptyStoreRecords(config.year, config.monthNum, activeCatalogStores)
            .stores[storeId];
        nextStores[storeId] = currentArr.map((row) => {
          if (daysMap[row.day] !== undefined) {
            const rawVal = daysMap[row.day];
            const finalVal = isNonNegMatrixField ? Math.max(0, rawVal) : rawVal;
            return {
              ...row,
              ...(bulkField === 'sales' && finalVal !== 0
                ? { operated: true }
                : {}),
              [bulkField]: finalVal,
            };
          }
          return row;
        });
      });
      return { ...prev, stores: nextStores };
    });

    const fieldLabelMap = {
      ppto: 'Presupuesto diario',
      sales: 'Venta 2026 ($)',
      units: 'Unidades 2026 (#)',
      tickets: 'Facturas 2026 (#)',
      traffic: 'Tráfico 2026 (#)',
      salesLY: 'Venta Año Pasado (LY)',
      unitsLY: 'Unidades Año Pasado (LY)',
      ticketsLY: 'Facturas Año Pasado (LY)',
      trafficLY: 'Tráfico Año Pasado (LY)',
    };

    showToast(
      `${fieldLabelMap[bulkField]} actualizado en ${bulkPreview.matchedStores.length} tiendas.`
    );
    setBulkModalOpen(false);
    setBulkRawText('');
  };

  // ============================================================================
  // LIMPIAR BLINDADO (3 CONFIRMACIONES POR TIENDA/FILTRO Y FECHA), CSV Y JSON
  // ============================================================================

  const handleOpenClearModal = () => {
    setFilesMenuOpen(false);
    requireAdmin(() => {
      const singleStore = getSingleIncludedItem(storeFilter);
      setClearStoreId(singleStore || 'ALL');
      setClearDateMode('single');
      setClearSingleDay(effectiveCutoffDay);
      setClearRangeStart(effectiveStartDay);
      setClearRangeEnd(effectiveCutoffDay);
      setClearStep(1);
      setClearModalOpen(true);
    });
  };

  const getClearSummaryText = () => {
    const leaderTxt = formatMultiFilterSummary({
      filter: leaderFilter,
      allLabel: 'Nacional',
      singularNoun: 'zona',
      pluralNoun: 'zonas',
      genderAllWord: 'Todos',
      getItemLabel: (ld) => getShortLeaderName(ld),
    });
    const storeTxt =
      clearStoreId === 'ALL'
        ? isFilterActive(leaderFilter)
          ? `todas las tiendas de ${leaderTxt} (${visibleStores.length})`
          : `TODAS las tiendas visibles (${visibleStores.length})`
        : config.storeNames?.[clearStoreId] || clearStoreId;

    const rStart = Math.min(clearRangeStart, clearRangeEnd);
    const rEnd = Math.max(clearRangeStart, clearRangeEnd);

    const dateTxt =
      clearDateMode === 'single'
        ? `el día ${String(clearSingleDay).padStart(2, '0')} de ${activeMonthName} ${config.year}`
        : clearDateMode === 'range'
        ? `del día ${String(rStart).padStart(2, '0')} al ${String(rEnd).padStart(
            2,
            '0'
          )} de ${activeMonthName} ${config.year}`
        : `TODO el mes de ${activeMonthName} ${config.year} (días 1 al ${daysCount})`;

    return { storeTxt, dateTxt, rStart, rEnd };
  };

  const handleExecuteClearSales = () => {
    const { storeTxt, dateTxt, rStart, rEnd } = getClearSummaryText();
    const targetStoreIds =
      clearStoreId === 'ALL'
        ? visibleStores.map((s) => s.id)
        : [clearStoreId];

    setRecords((prev) => {
      const nextStores = { ...prev.stores };
      targetStoreIds.forEach((stId) => {
        const current =
          nextStores[stId] ||
          createEmptyStoreRecords(config.year, config.monthNum, activeCatalogStores)
            .stores[stId] ||
          [];
        nextStores[stId] = current.map((r) => {
          const shouldClear =
            clearDateMode === 'month'
              ? true
              : clearDateMode === 'single'
              ? r.day === clearSingleDay
              : r.day >= rStart && r.day <= rEnd;
          if (!shouldClear) return r;
          return {
            ...r,
            operated: true,
            sales: 0,
            units: 0,
            tickets: 0,
            traffic: 0,
            salesLY: 0,
            unitsLY: 0,
            ticketsLY: 0,
            trafficLY: 0,
          };
        });
      });
      return { stores: nextStores };
    });

    setClearModalOpen(false);
    setClearStep(1);
    showToast(`Ventas limpiadas en ${storeTxt} (${dateTxt}). Presupuestos conservados.`);
  };

  const handleExportCSV = () => {
    setFilesMenuOpen(false);
    const headers = [
      'Lider',
      'Cia',
      'Canal',
      'Codigo',
      'Tienda',
      'Fecha',
      'Dia_Semana',
      'Semana',
      'Evento',
      'Ppto',
      'Venta',
      'Unidades',
      'Facturas',
      'Trafico',
      'Venta_LY',
    ];

    const rows = [headers.join(';')];
    visibleStores.forEach((st) => {
      const stRows = records.stores[st.id] || [];
      for (let d = effectiveStartDay - 1; d < effectiveCutoffDay; d++) {
        const meta = getDayMetadata(
          d + 1,
          config.year,
          config.monthNum,
          config.holidays,
          eventsMap
        );
        if (!matchesEventFilter(meta, activationFilter)) continue;
        const r = stRows[d] || {
          ppto: 0,
          sales: 0,
          units: 0,
          tickets: 0,
          traffic: 0,
          salesLY: 0,
        };
        rows.push(
          [
            `"${st.leader}"`,
            st.cia,
            st.canal,
            st.id,
            `"${config.storeNames[st.id] || st.name}"`,
            meta.dateStr,
            `"${meta.dayType}"`,
            meta.week,
            `"${meta.event}"`,
            r.ppto,
            r.sales,
            r.units,
            r.tickets,
            r.traffic,
            r.salesLY,
          ].join(';')
        );
      }
    });

    const blob = new Blob(['\uFEFF' + rows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Nacional_QUEST_${activeMonthName}_${config.year}_Corte_${effectiveCutoffDay}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sábana CSV exportada correctamente.');
  };

  const handleExportJSON = () => {
    setFilesMenuOpen(false);
    const payload = {
      version: 'Nacional_QUEST_v1',
      exportedAt: new Date().toISOString(),
      config,
      records,
      eventsMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Respaldo_Nacional_QUEST_${activeMonthName}_${config.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado.');
  };

  const handleImportJSON = (e) => {
    setFilesMenuOpen(false);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (parsed?.records?.stores) {
          const targetYear = parsed.config?.year || config.year;
          const targetMonth = parsed.config?.monthNum || config.monthNum;
          let importedStores = activeCatalogStores;
          if (parsed.config) {
            importedStores = getEffectiveStores(parsed.config);
            const sNames = {};
            const sCanals = {};
            const sLeaders = {};
            const sPhones = {};
            importedStores.forEach((s) => {
              sNames[s.id] = s.name;
              sCanals[s.id] = s.canal;
              sLeaders[s.id] = s.leader;
              sPhones[s.id] = s.phone || '';
            });
            setConfig({
              ...INITIAL_CONFIG,
              ...parsed.config,
              storesList: importedStores,
              storeNames: sNames,
              storeCanals: sCanals,
              storeLeaders: sLeaders,
              storePhones: sPhones,
            });
          }
          setRecords(
            normalizeStoreRecords(
              parsed.records,
              targetYear,
              targetMonth,
              importedStores
            )
          );
          if (parsed.eventsMap) setEventsMap(parsed.eventsMap);
          showToast('Respaldo JSON restaurado y sincronizado en Firebase.');
        } else {
          showToast('El archivo JSON no tiene una estructura válida.');
        }
      } catch (err) {
        showToast('Error al leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const getActivationFilterLabel = () => {
    if (activationFilter === 'WITH_ACT') return 'Solo días CON Activación';
    if (activationFilter === 'WITHOUT_ACT') return 'Solo días SIN Activación (Base)';
    if (activationFilter.startsWith('EVENT:')) {
      return `Evento: ${activationFilter.slice(6)}`;
    }
    return 'Todos los días';
  };

  // ============================================================================
  // MOTOR DE CÁLCULOS FINANCIEROS NACIONAL (CON PROTECCIÓN NaN)
  // ============================================================================

  const analytics = useMemo(
    () =>
      computeDashboardAnalytics({
        records,
        config,
        eventsMap,
        effectiveStartDay,
        effectiveCutoffDay,
        storeFilter,
        activationFilter,
        visibleStores,
        activeCatalogStores,
        daysCount,
      }),
    [
      records,
      config,
      eventsMap,
      effectiveStartDay,
      effectiveCutoffDay,
      storeFilter,
      activationFilter,
      visibleStores,
      activeCatalogStores,
      daysCount,
    ]
  );

  const isScopeFiltered =
    isFilterActive(leaderFilter) ||
    canalFilter !== 'ALL' ||
    isFilterActive(storeFilter);

  // Referencia País (Nacional) para el mismo rango de fechas y activaciones, solo calculada cuando hay filtro de alcance
  const nationalAnalytics = useMemo(() => {
    if (!isScopeFiltered) return null;
    return computeDashboardAnalytics({
      records,
      config,
      eventsMap,
      effectiveStartDay,
      effectiveCutoffDay,
      storeFilter: ALL_FILTER,
      activationFilter,
      visibleStores: activeCatalogStores,
      activeCatalogStores,
      daysCount,
    });
  }, [
    isScopeFiltered,
    records,
    config,
    eventsMap,
    effectiveStartDay,
    effectiveCutoffDay,
    activationFilter,
    activeCatalogStores,
    daysCount,
  ]);

  // Agrupamos por Líder cuando hay más de 1 líder activo y no estamos enfocando un grupo pequeño de tiendas puntuales
  const isGroupedByLeader =
    analytics.leadersSummary.length > 1 &&
    (!isFilterActive(storeFilter) || analytics.activeStores.length > 18);

  // ============================================================================
  // GENERADORES DE MENSAJES WHATSAPP (EJECUTIVO TOP 3 + CADA TIENDA)
  // ============================================================================

  const startDateFormatted = `${String(effectiveStartDay).padStart(
    2,
    '0'
  )}/${String(config.monthNum).padStart(2, '0')}/${config.year}`;

  const cutoffDateFormatted = `${String(effectiveCutoffDay).padStart(
    2,
    '0'
  )}/${String(config.monthNum).padStart(2, '0')}/${config.year}`;

  const dateRangeLabel =
    effectiveStartDay === 1
      ? `al ${cutoffDateFormatted}`
      : `del ${startDateFormatted} al ${cutoffDateFormatted}`;

  const activeCanalTitle = CANAL_LABELS[canalFilter] || canalFilter;
  const activeLeaderTitle = formatMultiFilterSummary({
    filter: leaderFilter,
    allLabel: 'Nacional',
    singularNoun: 'zona',
    pluralNoun: 'zonas',
    genderAllWord: 'Todos',
    getItemLabel: (ld) => getShortLeaderName(ld),
  });

  const activeStoreSummary = formatMultiFilterSummary({
    filter: storeFilter,
    allLabel: 'Todas',
    singularNoun: 'tienda',
    pluralNoun: 'tiendas',
    genderAllWord: 'Todas',
    getItemLabel: (id) => config.storeNames[id] || id,
  });

  const hasLeaderFilter = isFilterActive(leaderFilter);
  const hasStoreFilter = isFilterActive(storeFilter);

  const activeStoreTitleSuffix = hasStoreFilter
    ? ` · ${activeStoreSummary}`
    : hasLeaderFilter
    ? ` · ${activeLeaderTitle}${canalFilter !== 'ALL' ? ` (${canalFilter})` : ''}`
    : ` · ${activeCanalTitle}`;

  const activeScopeLabel = hasStoreFilter
    ? getSingleIncludedItem(storeFilter)
      ? activeStoreSummary
      : `${activeStoreSummary} (${analytics.activeStores.length} tiendas)`
    : hasLeaderFilter
    ? `${activeLeaderTitle} (${analytics.activeStores.length} tiendas)`
    : `${activeCanalTitle} (${analytics.activeStores.length} tiendas)`;

  const buildExecutiveWhatsAppMessage = () =>
    generateExecutiveWhatsAppMessage({
      config,
      analytics,
      activeScopeLabel,
      dateRangeLabel,
      activeMonthName,
      activationFilterLabel: getActivationFilterLabel(),
      isGroupedByLeader,
    });

  const buildStoreWhatsAppMessage = (st) =>
    generateStoreWhatsAppMessage(st, {
      config,
      analytics,
      dateRangeLabel,
      cutoffDateFormatted,
      activeMonthName,
    });

  const buildLeaderWhatsAppMessage = (leaderObj) => {
    const leaderKey = leaderObj?.leader || '';
    const leaderStores = analytics.storesList.filter(
      (st) => st.leader === leaderKey
    );
    return generateLeaderWhatsAppMessage(leaderObj, {
      leaderStores,
      config,
      analytics,
      dateRangeLabel,
      cutoffDateFormatted,
      activeMonthName,
      activationFilterLabel: getActivationFilterLabel(),
    });
  };

  const handleCopyText = async (text, keyLabel, toastMsg) => {
    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (e) {
      copied = false;
    }

    if (!copied) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (e) {
        copied = false;
      }
    }

    if (copied) {
      setCopiedKey(keyLabel);
      showToast(toastMsg || 'Mensaje copiado al portapapeles.');
      setTimeout(() => setCopiedKey(null), 2200);
    } else {
      showToast('No se pudo copiar automáticamente.');
    }
  };

  const handleSendWhatsApp = (targetKey, rawPhone, messageText, targetLabel) => {
    const url = buildWhatsAppUrl(rawPhone, messageText);
    window.open(url, '_blank', 'noopener,noreferrer');
    setSentWhatsAppIds((prev) => ({ ...prev, [targetKey]: true }));
    if (!normalizeWhatsAppPhone(rawPhone)) {
      showToast(
        `Abriendo WhatsApp para ${targetLabel} (sin número guardado; elige el contacto en WhatsApp).`
      );
    } else {
      showToast(`Abriendo chat de WhatsApp con ${targetLabel}.`);
    }
  };

  // ============================================================================
  // DATOS ORDENABLES PARA TODAS LAS TABLAS (OPTIMIZADO PARA 189+ TIENDAS)
  // ============================================================================

  const storesSummaryRanked = useMemo(() => {
    const sorted = [...analytics.storesList].sort((a, b) => b.sales - a.sales);
    return sorted.map((s, idx) => ({ ...s, rank: idx + 1 }));
  }, [analytics.storesList]);

  const capturaStoreObj = useMemo(
    () => activeCatalogStores.find((s) => s.id === capturaStore) || activeCatalogStores[0],
    [activeCatalogStores, capturaStore]
  );
  const capturaStoreCanal =
    config.storeCanals?.[capturaStore] || capturaStoreObj?.canal || 'Q';
  const capturaIsFQ = capturaStoreCanal === 'FQ' || capturaStoreCanal === 'FT';

  const capturaStoreRows = useMemo(() => {
    const stRows = records.stores[capturaStore] || [];
    const maxValidConv = getMaxValidConversion(config);
    return Array.from({ length: daysCount }, (_, idx) => {
      const day = idx + 1;
      const meta = getDayMetadata(
        day,
        config.year,
        config.monthNum,
        config.holidays,
        eventsMap
      );
      const r = stRows[idx] || {};
      const rPpto = Number(r.ppto) || 0;
      const rSales = Number(r.sales) || 0;
      const rUnits = Number(r.units) || 0;
      const rTickets = Number(r.tickets) || 0;
      const rTraffic = Number(r.traffic) || 0;
      const rSalesLY = Number(r.salesLY) || 0;
      const rUnitsLY = Number(r.unitsLY) || 0;
      const rTicketsLY = Number(r.ticketsLY) || 0;
      const rTrafficLY = Number(r.trafficLY) || 0;
      const complianceDay = rPpto > 0 ? (rSales / rPpto) * 100 : 0;
      const varYoY = rSalesLY > 0 ? ((rSales - rSalesLY) / rSalesLY) * 100 : 0;
      const rawConv = rTraffic > 0 ? (rTickets / rTraffic) * 100 : null;
      const trafficOutlier = isTrafficOutlier(rTickets, rTraffic, maxValidConv);
      const rawConvLY = rTrafficLY > 0 ? (rTicketsLY / rTrafficLY) * 100 : null;
      const trafficLYOutlier = isTrafficOutlier(rTicketsLY, rTrafficLY, maxValidConv);
      return {
        ...meta,
        day,
        operated: r.operated !== undefined ? Boolean(r.operated) : true,
        ppto: rPpto,
        sales: rSales,
        units: rUnits,
        tickets: rTickets,
        traffic: rTraffic,
        salesLY: rSalesLY,
        unitsLY: rUnitsLY,
        ticketsLY: rTicketsLY,
        trafficLY: rTrafficLY,
        idx,
        complianceDay,
        varYoY,
        rawConv,
        trafficOutlier,
        rawConvLY,
        trafficLYOutlier,
      };
    }).filter((row) => matchesEventFilter(row, activationFilter));
  }, [records.stores, capturaStore, daysCount, config, eventsMap, activationFilter]);

  const storeDetailIsCutoffOnly =
    storeTabFilter === 'ALL' && visibleStores.length > 20;

  const storeDetailFlatRows = useMemo(() => {
    const targetStores = visibleStores.filter(
      (st) => storeTabFilter === 'ALL' || storeTabFilter === st.id
    );
    const minDay = storeDetailIsCutoffOnly ? effectiveCutoffDay : effectiveStartDay;
    const maxDay = effectiveCutoffDay;
    const maxValidConv = getMaxValidConversion(config);

    return targetStores.flatMap((st) => {
      const stCanal = config.storeCanals?.[st.id] || st.canal;
      return (records.stores[st.id] || [])
        .map((r, idx) => {
          const rPpto = Number(r?.ppto) || 0;
          const rSales = Number(r?.sales) || 0;
          const rUnits = Number(r?.units) || 0;
          const rTickets = Number(r?.tickets) || 0;
          const rTraffic = Number(r?.traffic) || 0;
          const rSalesLY = Number(r?.salesLY) || 0;
          const meta = getDayMetadata(
            r.day,
            config.year,
            config.monthNum,
            config.holidays,
            eventsMap
          );
          const comp = rPpto > 0 ? (rSales / rPpto) * 100 : 0;
          const rawConv = rTraffic > 0 ? (rTickets / rTraffic) * 100 : null;
          const trafficOutlier = isTrafficOutlier(rTickets, rTraffic, maxValidConv);
          const conv = trafficOutlier ? null : rawConv;
          const apf = rTickets > 0 ? rUnits / rTickets : 0;
          const ppf = rTickets > 0 ? rSales / rTickets : 0;
          const ppa = rUnits > 0 ? rSales / rUnits : 0;
          const debt = rSales - rPpto;
          return {
            ...r,
            ppto: rPpto,
            sales: rSales,
            units: rUnits,
            tickets: rTickets,
            traffic: rTraffic,
            salesLY: rSalesLY,
            idx,
            storeId: st.id,
            canal: stCanal,
            leaderShort: getShortLeaderName(st.leader),
            storeName: config.storeNames[st.id] || st.name,
            dateStr: meta.dateStr,
            dayName: meta.dayName,
            dayType: meta.dayType,
            isHoliday: meta.isHoliday,
            holidayName: meta.holidayName,
            event: meta.event,
            hasActivation: meta.hasActivation,
            comp,
            conv,
            rawConv,
            trafficOutlier,
            apf,
            ppf,
            ppa,
            debt,
          };
        })
        .filter(
          (row) =>
            row.day >= minDay &&
            row.day <= maxDay &&
            matchesEventFilter(row, activationFilter)
        );
    });
  }, [
    visibleStores,
    storeTabFilter,
    storeDetailIsCutoffOnly,
    records.stores,
    config,
    eventsMap,
    activationFilter,
    effectiveStartDay,
    effectiveCutoffDay,
  ]);

  const paramsFilteredStores = useMemo(() => {
    const q = paramsStoreSearch.trim().toLowerCase();
    return activeCatalogStores.filter((st) => {
      if (paramsLeaderFilter !== 'ALL' && st.leader !== paramsLeaderFilter) {
        return false;
      }
      if (!q) return true;
      const nm = (config.storeNames?.[st.id] || st.name || '').toLowerCase();
      return (
        st.id.toLowerCase().includes(q) ||
        nm.includes(q) ||
        st.leader.toLowerCase().includes(q)
      );
    });
  }, [activeCatalogStores, paramsLeaderFilter, paramsStoreSearch, config.storeNames]);

  const whatsappFilteredStores = useMemo(() => {
    const q = whatsappSearch.trim().toLowerCase();
    return analytics.storesList.filter((st) => {
      if (!q) return true;
      return (
        st.id.toLowerCase().includes(q) ||
        st.name.toLowerCase().includes(q) ||
        st.leader.toLowerCase().includes(q)
      );
    });
  }, [analytics.storesList, whatsappSearch]);

  const whatsappFilteredLeaders = useMemo(() => {
    const q = whatsappSearch.trim().toLowerCase();
    return analytics.leadersSummary.filter((ld) => {
      if (!q) return true;
      return (
        ld.leader.toLowerCase().includes(q) ||
        (ld.shortName || '').toLowerCase().includes(q)
      );
    });
  }, [analytics.leadersSummary, whatsappSearch]);

  const semaforoSort = useSortableRows(analytics.levers);
  const weeklySort = useSortableRows(analytics.weeklySummary);
  const eventSort = useSortableRows(analytics.eventSummary);
  const quincenaSort = useSortableRows(analytics.quincenaSummary);
  const dayTypeSort = useSortableRows(analytics.dayTypeSummary);
  const capturaSort = useSortableRows(capturaStoreRows, 'day', 'asc');
  const storesSummarySort = useSortableRows(storesSummaryRanked, 'rank', 'asc');
  const leadersSummarySort = useSortableRows(analytics.leadersSummary, 'sales', 'desc');
  const storeDetailSort = useSortableRows(storeDetailFlatRows);
  const leversDetailSort = useSortableRows(analytics.levers);
  const dailyLostSort = useSortableRows(analytics.daily, 'day', 'asc');
  const paramsCalendarSort = useSortableRows(analytics.dailyAll, 'day', 'asc');

  // ============================================================================
  // HANDLERS DE EDICIÓN (PROTEGIDOS POR CANDADO PIN)
  // ============================================================================

  const NON_NEGATIVE_FIELDS = new Set(['ppto', 'traffic', 'trafficLY']);

  const handleStoreCellEdit = (storeId, dayIdx, field, value) => {
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    setRecords((prev) => {
      const copy = [...(prev.stores[storeId] || [])];
      const numVal = Number(value) || 0;
      copy[dayIdx] = {
        ...copy[dayIdx],
        [field]:
          field === 'operated'
            ? Boolean(value)
            : NON_NEGATIVE_FIELDS.has(field)
            ? Math.max(0, numVal)
            : numVal,
      };
      return {
        ...prev,
        stores: {
          ...prev.stores,
          [storeId]: copy,
        },
      };
    });
  };

  const handleQuickSave = (e) => {
    e.preventDefault();
    if (!isAdminUnlocked) {
      requireAdmin(() => {});
      return;
    }
    setRecords((prev) => {
      const copy = [...(prev.stores[quickStore] || [])];
      copy[quickDay - 1] = {
        ...copy[quickDay - 1],
        operated: quickOperated,
        sales: Number(quickSales) || 0,
        units: Number(quickUnits) || 0,
        tickets: Number(quickTickets) || 0,
        traffic: Math.max(0, Number(quickTraffic) || 0),
        salesLY: Number(quickSalesLY) || 0,
        unitsLY: Number(quickUnitsLY) || 0,
        ticketsLY: Number(quickTicketsLY) || 0,
        trafficLY: Math.max(0, Number(quickTrafficLY) || 0),
      };
      return {
        ...prev,
        stores: {
          ...prev.stores,
          [quickStore]: copy,
        },
      };
    });
    const label = config.storeNames[quickStore] || quickStore;
    showToast(
      `Guardado y sincronizado: ${label} · ${String(quickDay).padStart(
        2,
        '0'
      )}/${String(config.monthNum).padStart(2, '0')}/${config.year}`
    );
  };

  const handleManualSyncClick = async () => {
    const ok = await forceSyncNow();
    if (ok) {
      showToast('Base Nacional sincronizada correctamente con Firebase en todos los dispositivos.');
    } else {
      showToast(
        syncError?.short
          ? `Error Firebase: ${syncError.short}`
          : 'No se pudo conectar con Firebase.'
      );
    }
  };

  // ============================================================================
  // BARRA DE FILTROS EN CASCADA (LÍDER + CIA/CANAL + TIENDA + ACTIVACIONES + FECHAS)
  // ============================================================================

  const hasAnyScopeFilter =
    hasLeaderFilter ||
    canalFilter !== 'ALL' ||
    hasStoreFilter ||
    activationFilter !== 'ALL';

  // ============================================================================
  // RENDERIZADO PRINCIPAL
  // ============================================================================

  // Datos preparados para curvas suaves en el rango Desde — Hasta
  const dailyAreaSalesData = useMemo(
    () =>
      analytics.daily.map((d) => ({
        ...d,
        dayLabel: String(d.day).padStart(2, '0'),
        salesPlot: d.hasData || d.day <= effectiveCutoffDay ? d.sales : null,
        salesLYPlot: d.salesLY > 0 || d.day <= effectiveCutoffDay ? d.salesLY : null,
      })),
    [analytics.daily, effectiveCutoffDay]
  );

  const dailyTrendData = useMemo(
    () =>
      analytics.daily.map((d) => {
        const activeDay = d.hasData && d.day <= effectiveCutoffDay;
        return {
          day: String(d.day).padStart(2, '0'),
          event: d.event,
          conv:
            activeDay && d.sensorTraffic > 0
              ? Number(d.conversion.toFixed(1))
              : null,
          apf: activeDay && d.tickets > 0 ? Number(d.apf.toFixed(2)) : null,
          ppf: activeDay && d.tickets > 0 ? Math.round(d.ppf) : null,
        };
      }),
    [analytics.daily, effectiveCutoffDay]
  );

  // Reproductores individuales de avance mensual por gráfico
  const salesReplay = useChartReplay(effectiveStartDay, effectiveCutoffDay, 380);
  const convReplay = useChartReplay(effectiveStartDay, effectiveCutoffDay, 380);
  const apfReplay = useChartReplay(effectiveStartDay, effectiveCutoffDay, 380);
  const ppfReplay = useChartReplay(effectiveStartDay, effectiveCutoffDay, 380);
  const yoyReplay = useChartReplay(effectiveStartDay, effectiveCutoffDay, 380);
  const rankingReplay = useChartReplay(effectiveStartDay, effectiveCutoffDay, 1650);

  const salesChartPlotData = useMemo(
    () =>
      salesReplay.isActive
        ? maskDailySeries(dailyAreaSalesData, salesReplay.activeEndDay, ['salesPlot'])
        : dailyAreaSalesData,
    [dailyAreaSalesData, salesReplay.isActive, salesReplay.activeEndDay]
  );

  const salesYDomain = useMemo(
    () => computeFixedMaxDomain(dailyAreaSalesData, ['ppto', 'salesPlot'], 1.12),
    [dailyAreaSalesData]
  );

  const convChartPlotData = useMemo(
    () =>
      convReplay.isActive
        ? maskDailySeries(dailyTrendData, convReplay.activeEndDay, ['conv'])
        : dailyTrendData,
    [dailyTrendData, convReplay.isActive, convReplay.activeEndDay]
  );
  const convYDomain = useMemo(
    () => computeFixedMaxDomain(dailyTrendData, ['conv'], 1.15),
    [dailyTrendData]
  );

  const apfChartPlotData = useMemo(
    () =>
      apfReplay.isActive
        ? maskDailySeries(dailyTrendData, apfReplay.activeEndDay, ['apf'])
        : dailyTrendData,
    [dailyTrendData, apfReplay.isActive, apfReplay.activeEndDay]
  );
  const apfYDomain = useMemo(
    () => computeFixedMaxDomain(dailyTrendData, ['apf'], 1.15),
    [dailyTrendData]
  );

  const ppfChartPlotData = useMemo(
    () =>
      ppfReplay.isActive
        ? maskDailySeries(dailyTrendData, ppfReplay.activeEndDay, ['ppf'])
        : dailyTrendData,
    [dailyTrendData, ppfReplay.isActive, ppfReplay.activeEndDay]
  );
  const ppfYDomain = useMemo(
    () => computeFixedMaxDomain(dailyTrendData, ['ppf'], 1.15),
    [dailyTrendData]
  );

  const yoyChartPlotData = useMemo(
    () =>
      yoyReplay.isActive
        ? maskDailySeries(dailyAreaSalesData, yoyReplay.activeEndDay, [
            'salesPlot',
            'salesLYPlot',
          ])
        : dailyAreaSalesData,
    [dailyAreaSalesData, yoyReplay.isActive, yoyReplay.activeEndDay]
  );
  const yoyYDomain = useMemo(
    () => computeFixedMaxDomain(dailyAreaSalesData, ['salesPlot', 'salesLYPlot'], 1.12),
    [dailyAreaSalesData]
  );

  const sentStoresCount = useMemo(
    () =>
      analytics.storesList.filter((st) => Boolean(sentWhatsAppIds[st.id])).length,
    [analytics.storesList, sentWhatsAppIds]
  );

  const sentLeadersCount = useMemo(
    () =>
      analytics.leadersSummary.filter((ld) =>
        Boolean(sentWhatsAppIds[`LEADER:${ld.leader}`])
      ).length,
    [analytics.leadersSummary, sentWhatsAppIds]
  );

  const dashboardContextValue = {
    isMobile,
    activeCatalogStores,
    showToast,
    daysCount,
    activeMonthName,
    activeMonthShort,
    activeMonthHolidaysList,
    allLeadersList,
    fileInputRef,
    effectiveCutoffDay,
    effectiveStartDay,
    handleStartDayChange,
    handleCutoffDayChange,
    visibleStores,
    monthUniqueEvents,
    eventSuggestions,
    handleCopyFirestoreRules,
    handleApplyWeeklyActivation,
    handleResetRangeToBase,
    handleSelectWeekShortcut,
    handleAddStore,
    handleRemoveStore,
    handleUpdateStoreCanal,
    handleUpdateStoreLeader,
    handleUpdateStoreName,
    handleUpdateStorePhone,
    handleUpdateLeaderPhone,
    handleCommitStoreCodeRename,
    handleSaveAllParams,
    dailyReportPreview,
    trafficReportPreview,
    pivotBudgetPreview,
    bulkPreview,
    handleDownloadBulkTemplate,
    handleApplyBulkUpload,
    handleOpenClearModal,
    getClearSummaryText,
    handleExecuteClearSales,
    handleExportCSV,
    handleExportJSON,
    handleImportJSON,
    getActivationFilterLabel,
    analytics,
    isGroupedByLeader,
    startDateFormatted,
    cutoffDateFormatted,
    dateRangeLabel,
    activeCanalTitle,
    activeLeaderTitle,
    activeStoreTitleSuffix,
    activeScopeLabel,
    buildExecutiveWhatsAppMessage,
    buildStoreWhatsAppMessage,
    buildLeaderWhatsAppMessage,
    handleCopyText,
    handleSendWhatsApp,
    storesSummaryRanked,
    capturaStoreObj,
    capturaStoreCanal,
    capturaIsFQ,
    capturaStoreRows,
    storeDetailIsCutoffOnly,
    storeDetailFlatRows,
    paramsFilteredStores,
    whatsappFilteredStores,
    whatsappFilteredLeaders,
    sentLeadersCount,
    semaforoSort,
    weeklySort,
    eventSort,
    quincenaSort,
    dayTypeSort,
    capturaSort,
    storesSummarySort,
    leadersSummarySort,
    storeDetailSort,
    leversDetailSort,
    dailyLostSort,
    paramsCalendarSort,
    handleStoreCellEdit,
    handleQuickSave,
    handleManualSyncClick,
    hasAnyScopeFilter,
    isScopeFiltered,
    nationalAnalytics,
    dailyAreaSalesData,
    dailyTrendData,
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
    sentStoresCount,
    config,
    setConfig,
    records,
    setRecords,
    eventsMap,
    setEventsMap,
    toast,
    setToast,
    localPinDraft,
    setLocalPinDraft,
    activeTab,
    setActiveTab,
    startDay,
    setStartDay,
    cutoffDay,
    setCutoffDay,
    leaderFilter,
    setLeaderFilter,
    canalFilter,
    setCanalFilter,
    storeFilter,
    setStoreFilter,
    activationFilter,
    setActivationFilter,
    capturaStore,
    setCapturaStore,
    storeTabFilter,
    setStoreTabFilter,
    rankingIndicator,
    setRankingIndicator,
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
    newStoreCanal,
    setNewStoreCanal,
    newStoreLeader,
    setNewStoreLeader,
    newStoreCode,
    setNewStoreCode,
    newStoreName,
    setNewStoreName,
    newStorePhone,
    setNewStorePhone,
    codeDrafts,
    setCodeDrafts,
    hasUnsavedParams,
    setHasUnsavedParams,
    paramsStoreSearch,
    setParamsStoreSearch,
    paramsLeaderFilter,
    setParamsLeaderFilter,
    weeklyEventText,
    setWeeklyEventText,
    weekStartDay,
    setWeekStartDay,
    weekEndDay,
    setWeekEndDay,
    bulkModalOpen,
    setBulkModalOpen,
    bulkField,
    setBulkField,
    bulkRawText,
    setBulkRawText,
    bulkMode,
    setBulkMode,
    bulkTargetDay,
    setBulkTargetDay,
    bulkDailyIncludeLY,
    setBulkDailyIncludeLY,
    bulkDailyIncludePpto,
    setBulkDailyIncludePpto,
    bulkTrafficIncludeSales,
    setBulkTrafficIncludeSales,
    filesMenuOpen,
    setFilesMenuOpen,
    whatsappModalOpen,
    setWhatsappModalOpen,
    whatsappSearch,
    setWhatsappSearch,
    aiModalOpen,
    setAiModalOpen,
    sentWhatsAppIds,
    setSentWhatsAppIds,
    copiedKey,
    setCopiedKey,
    clearModalOpen,
    setClearModalOpen,
    clearStoreId,
    setClearStoreId,
    clearDateMode,
    setClearDateMode,
    clearSingleDay,
    setClearSingleDay,
    clearRangeStart,
    setClearRangeStart,
    clearRangeEnd,
    setClearRangeEnd,
    clearStep,
    setClearStep,
    confirmModal,
    setConfirmModal,
    copiedRules,
    setCopiedRules,
    isAdminUnlocked,
    authModalOpen,
    authLoading,
    authError,
    setAuthError,
    requireAdmin,
    closeAuthModal,
    loginWithLocalPin,
    updateLocalTransitionPin,
    handleLockAdmin,
    syncStatus,
    lastSyncTime,
    syncError,
    forceSyncNow,
  };

  const handleSignOutViewer = async () => {
    setFilesMenuOpen(false);
    await livePresence.leavePresenceNow();
    if (isAdminUnlocked) handleLockAdmin();
    onChangeViewerEmail();
  };

  return (
    <DashboardContext.Provider value={dashboardContextValue}>
    <div className="min-h-screen bg-[#F8FAFC] text-slate-950 font-sans pb-24 tabular-nums">
      {/* TOAST DE NOTIFICACIÓN */}
      {toast && (
        <div className="fixed bottom-4 left-3 right-20 sm:left-5 sm:right-auto sm:bottom-5 z-50 flex items-center gap-2.5 bg-[#0F172A] text-white px-4 py-3 rounded-xl shadow-2xl border border-sky-400/40 max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* MODAL: PREGÚNTALE A LA IA (COACH COMERCIAL SERVICE 360° + HISTORIA DEL MES) */}
      <AiAnalystModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        analytics={analytics}
        config={config}
        records={records}
        eventsMap={eventsMap}
        dateRangeLabel={dateRangeLabel}
        activeScopeLabel={activeScopeLabel}
        activeMonthName={activeMonthName}
        effectiveStartDay={effectiveStartDay}
        effectiveCutoffDay={effectiveCutoffDay}
        daysCount={daysCount}
        activationFilterLabel={getActivationFilterLabel()}
      />

      {/* MODAL: PIN DE ADMINISTRADOR */}
      <AdminAuthModal
        isOpen={authModalOpen}
        authLoading={authLoading}
        authError={authError}
        onClearError={() => setAuthError('')}
        onClose={closeAuthModal}
        onLoginLocalPin={loginWithLocalPin}
      />

      <ConfirmModal />
      <ClearDataModal />
      <WhatsAppCenterModal />
      <BulkImportModal />

      {/* ======================================================================
          BARRA SUPERIOR LIMPIA (MES/AÑO + NUBE | CANDADO PIN + EXCEL + LIMPIAR + CARPETA)
         ====================================================================== */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6">
          <div className="py-2 flex items-center justify-between gap-2 border-b border-slate-200">
            {/* IZQUIERDA: MES/AÑO + ESTADO NUBE */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <div className="inline-flex items-center gap-1 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1 shrink-0">
                <Calendar className="w-3.5 h-3.5 text-[#0284C7] hidden sm:block" />
                <select
                  value={config.monthNum}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      monthNum: Number(e.target.value),
                    }))
                  }
                  className="bg-transparent text-xs font-extrabold text-slate-950 focus:outline-none cursor-pointer"
                  title="Cambiar mes de operación"
                >
                  {MONTHS_CATALOG.map((m) => (
                    <option key={m.num} value={m.num}>
                      {isMobile ? m.short : m.name}
                    </option>
                  ))}
                </select>
                <select
                  value={config.year}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      year: Number(e.target.value),
                    }))
                  }
                  className="bg-transparent text-xs font-extrabold text-slate-950 focus:outline-none cursor-pointer"
                  title="Cambiar año"
                >
                  {[2025, 2026, 2027, 2028].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleManualSyncClick}
                title={
                  syncError?.detail
                    ? `${syncError.short}: ${syncError.detail}`
                    : 'Conectado en tiempo real con Firebase Firestore (Colección Nacional). Clic para verificar.'
                }
                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer shrink-0 ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-50 text-[#059669] border-emerald-200 hover:bg-emerald-100'
                    : syncStatus === 'saving' || syncStatus === 'connecting'
                    ? 'bg-sky-50 text-slate-950 border-sky-200'
                    : 'bg-rose-50 text-[#E11D48] border-rose-200 hover:bg-rose-100'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    syncStatus === 'synced'
                      ? 'bg-[#059669]'
                      : syncStatus === 'saving' || syncStatus === 'connecting'
                      ? 'bg-[#0284C7] animate-pulse'
                      : 'bg-[#E11D48]'
                  }`}
                />
                <span className="hidden sm:inline">
                  {syncStatus === 'synced'
                    ? `Nube sincronizada${
                        lastSyncTime
                          ? ` · ${lastSyncTime.toLocaleTimeString('es-CO', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : ''
                      }`
                    : syncStatus === 'saving'
                    ? 'Guardando...'
                    : syncStatus === 'connecting'
                    ? 'Conectando...'
                    : syncError?.short || 'Sin conexión'}
                </span>
                <span className="sm:hidden">
                  {syncStatus === 'synced'
                    ? 'OK'
                    : syncStatus === 'saving'
                    ? '...'
                    : syncStatus === 'connecting'
                    ? '...'
                    : 'Err'}
                </span>
                <RefreshCw className="hidden sm:inline w-3 h-3 opacity-70" />
              </button>

              <LiveViewersBadge
                activeCount={livePresence.activeCount}
                uniqueEmailsCount={livePresence.uniqueEmailsCount}
                viewers={livePresence.viewers}
                currentSessionId={livePresence.currentSessionId}
                viewerEmail={viewerEmail}
                onChangeEmail={handleSignOutViewer}
              />
            </div>

            {/* DERECHA: CANDADO PIN + CARGUE EXCEL + LIMPIAR + CARPETA + SALIR */}
            <div className="flex items-center gap-1 sm:gap-1.5 relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isAdminUnlocked) handleLockAdmin();
                  else requireAdmin(() => {});
                }}
                title={
                  isAdminUnlocked
                    ? 'Modo Administrador activo · Clic para volver a Modo Consulta'
                    : 'Modo Consulta · Clic para desbloquear edición con PIN'
                }
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                  isAdminUnlocked
                    ? 'bg-emerald-50 text-[#059669] border-emerald-300 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                }`}
              >
                {isAdminUnlocked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Admin</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Consulta</span>
                  </>
                )}
              </button>

              {activeModule === 'comercial' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setFilesMenuOpen(false);
                      requireAdmin(() => setBulkModalOpen(true));
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#4F46E5] hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
                    title="Cargue Masivo: Ventas Diario, Tráfico Masivo, Ppto Tabla Dinámica o Matriz"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Cargue Masivo (Excel)</span>
                    <span className="sm:hidden">Excel</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenClearModal}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-rose-50 text-slate-900 hover:text-[#E11D48] border border-slate-300 transition-colors cursor-pointer"
                    title="Limpiar ventas seleccionando tienda y fechas (requiere 3 confirmaciones)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Limpiar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilesMenuOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      filesMenuOpen
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                    }`}
                    title="Carpeta de exportaciones y respaldos (CSV / JSON)"
                  >
                    <Folder className="w-4 h-4" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleSignOutViewer}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-[#E11D48] border border-rose-200 transition-colors cursor-pointer"
                title={`Salir (${viewerEmail})`}
                aria-label="Salir del tablero"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Salir</span>
              </button>

              {filesMenuOpen && activeModule === 'comercial' && (
                <div className="absolute right-0 top-10 w-56 bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 z-50 text-xs font-bold text-slate-900">
                  <div className="px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Archivos y Respaldos
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="w-full px-3.5 py-2.5 text-left flex items-center gap-2 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#0F172A]" />
                    <span>Exportar sábana CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJSON}
                    className="w-full px-3.5 py-2.5 text-left flex items-center gap-2 hover:bg-slate-50 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#0284C7]" />
                    <span>Guardar respaldo JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilesMenuOpen(false);
                      requireAdmin(() => fileInputRef.current?.click());
                    }}
                    className="w-full px-3.5 py-2.5 text-left flex items-center gap-2 hover:bg-slate-50 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-slate-700" />
                    <span>Restaurar respaldo JSON</span>
                  </button>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </div>

          {/* SELECTOR PRINCIPAL DE DOS MÓDULOS: KPIS COMERCIALES vs ANÁLISIS DE PRODUCTO */}
          <div className="py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveModule('comercial');
                  setFilesMenuOpen(false);
                }}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  activeModule === 'comercial'
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white hover:text-slate-950'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>KPIs Comerciales</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveModule('producto');
                  setFilesMenuOpen(false);
                }}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  activeModule === 'producto'
                    ? 'bg-[#0D9488] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white hover:text-slate-950'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Análisis de Producto</span>
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 text-[11px] font-bold text-slate-500">
              {activeModule === 'comercial' ? (
                <span>Seguimiento diario de ventas, tráfico, conversión y metas</span>
              ) : (
                <span>Rotación (Sell-Through), clima por tienda, alertas, traslados y correos</span>
              )}
            </div>
          </div>

          {activeModule === 'comercial' && (
            <nav className="flex items-center gap-1 overflow-x-auto pt-1.5 no-scrollbar">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'regiones', label: 'Regiones · Mapa', icon: MapPin },
                { id: 'resumen', label: 'Resumen Zona', icon: FileSpreadsheet },
                ...(isAdminUnlocked
                  ? [{ id: 'captura', label: 'Captura', icon: Table2 }]
                  : []),
                { id: 'tiendas', label: 'Tiendas', icon: Store },
                { id: 'perdida', label: 'Venta Perdida', icon: Target },
                { id: 'parametros', label: 'Parámetros', icon: Settings },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setFilesMenuOpen(false);
                    }}
                    className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold rounded-t-lg border-t border-x transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs'
                        : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200/70 hover:text-slate-950'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* BANNER DE DIAGNÓSTICO FIREBASE */}
      {activeModule === 'comercial' && syncStatus === 'error' && syncError && (
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6 mt-3">
          <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-start gap-2">
              <CloudOff className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-[#E11D48]">
                  Alerta Nube Firebase: {syncError.short}
                </div>
                <div className="text-slate-950 mt-0.5">{syncError.detail}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {syncError.code === 'permission-denied' && (
                <button
                  type="button"
                  onClick={handleCopyFirestoreRules}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold bg-white text-slate-950 border border-rose-300 hover:bg-rose-100 cursor-pointer"
                >
                  {copiedRules ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#059669]" />
                      <span>¡Copiadas!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar reglas</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={handleManualSyncClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold bg-[#E11D48] text-white hover:bg-rose-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reintentar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONTENEDOR CENTRAL (ANCHO COMPLETO PARA EL MAPA DE REGIONES) */}
      <div
        className={
          activeModule === 'comercial' && activeTab === 'regiones'
            ? 'max-w-[1840px] mx-auto px-2 sm:px-4 mt-3 sm:mt-4'
            : 'max-w-[1440px] mx-auto px-2.5 sm:px-6 mt-3 sm:mt-4'
        }
      >
        {activeModule === 'producto' ? (
          <Suspense
            fallback={
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center gap-2 text-slate-600">
                <Loader2 className="w-7 h-7 text-[#0D9488] animate-spin" />
                <span className="text-xs font-extrabold">
                  Cargando módulo Análisis de Producto 360°...
                </span>
              </div>
            }
          >
            <ProductModule
              config={config}
              activeCatalogStores={activeCatalogStores}
              isAdminUnlocked={isAdminUnlocked}
              requireAdmin={requireAdmin}
              showToast={showToast}
              viewerEmail={viewerEmail}
            />
          </Suspense>
        ) : (
          <>
            {/* ====================================================================
                PESTAÑA 1: DASHBOARD EJECUTIVO NACIONAL / LÍDER / TIENDA
               ==================================================================== */}
            {activeTab === 'dashboard' && <DashboardTab />}
            {activeTab === 'regiones' && <RegionesTab />}
            {activeTab === 'resumen' && <ResumenTab />}
            {activeTab === 'captura' && isAdminUnlocked && <CapturaTab />}
            {activeTab === 'tiendas' && <TiendasTab />}
            {activeTab === 'perdida' && <PerdidaTab />}
            {activeTab === 'parametros' && <ParametrosTab />}
          </>
        )}
      </div>

      {/* MARCA DE AGUA DISCRETA Y ESTÉTICA */}
      <footer className="max-w-[1440px] mx-auto px-4 pt-8 pb-4 text-center select-none">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-slate-200/80 bg-white/75 text-[10px] sm:text-[11px] font-extrabold tracking-[0.22em] uppercase text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]/65" />
          <span>BY FABIAN FLOREZ · QUEST</span>
        </div>
      </footer>

      {/* BOTONES FLOTANTES: COACH IA (ARRIBA) + SOLO LOGO WHATSAPP (ABAJO) */}
      {activeModule === 'comercial' &&
        !aiModalOpen &&
        !whatsappModalOpen &&
        !bulkModalOpen &&
        !clearModalOpen &&
        !authModalOpen && (
          <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
            <button
              type="button"
              onClick={() => {
                setFilesMenuOpen(false);
                setAiModalOpen(true);
              }}
              aria-label="Pregúntale a la IA"
              title="Pregúntale a la IA · Coach SERVICE 360° e Historia del mes"
              className="group relative flex items-center justify-center w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#0D9488] hover:bg-teal-700 text-white shadow-xl hover:shadow-2xl ring-4 ring-white/90 transition-all hover:scale-105 cursor-pointer"
            >
              <Sparkles className="w-6 h-6" />
              <span className="pointer-events-none hidden sm:block absolute right-16 whitespace-nowrap px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-extrabold shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                Pregúntale a la IA
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilesMenuOpen(false);
                setWhatsappModalOpen(true);
              }}
              aria-label="Enviar WhatsApp"
              title="Abrir Centro de Envío WhatsApp"
              className="group relative flex items-center justify-center w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-xl hover:shadow-2xl ring-4 ring-white/90 transition-all hover:scale-105 cursor-pointer"
            >
              <WhatsAppLogoSvg className="w-7 h-7" />
            </button>
          </div>
        )}
    </div>
    </DashboardContext.Provider>
  );
}

