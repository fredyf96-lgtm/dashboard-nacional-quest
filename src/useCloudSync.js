import { useState, useEffect, useRef, useCallback } from 'react';
import {
  doc,
  collection,
  query,
  where,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  STORAGE_KEY_PREFIX,
  INITIAL_CONFIG,
  getEffectiveStores,
  getPeriodKey,
  createEmptyStoreRecords,
  normalizeStoreRecords,
} from './data';

export const FIRESTORE_COLLECTION = 'nacional_quest_dashboard';
const GLOBAL_DOC_ID = 'global_config';

export function slugifyLeader(leaderName) {
  const clean = String(leaderName || 'sin_lider')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || 'sin_lider';
}

export function formatFirebaseError(err) {
  const code = err?.code || '';
  const rawMsg = err?.message || 'Error desconocido de Firebase';

  if (
    code === 'permission-denied' ||
    rawMsg.includes('Missing or insufficient permissions')
  ) {
    return {
      code: 'permission-denied',
      short: 'Permiso denegado en Firestore',
      detail: `Revisa tu sesión de administrador y las reglas de Cloud Firestore para la colección "${FIRESTORE_COLLECTION}".`,
    };
  }

  if (code === 'unavailable' || rawMsg.includes('offline')) {
    return {
      code: 'unavailable',
      short: 'Sin conexión con la nube',
      detail: 'No se pudo contactar a Firebase. Se guardó copia local.',
    };
  }

  return {
    code: code || 'unknown',
    short: 'Error de sincronización',
    detail: rawMsg,
  };
}

export function buildGlobalPayload(cfg) {
  const storesList = getEffectiveStores(cfg);
  const storeNames = {};
  const storeCanals = {};
  const storeLeaders = {};
  const storePhones = {};

  storesList.forEach((st) => {
    storeNames[st.id] = st.name;
    storeCanals[st.id] = st.canal;
    storeLeaders[st.id] = st.leader;
    storePhones[st.id] = st.phone || '';
  });

  const leaderPhones = {};
  if (cfg.leaderPhones && typeof cfg.leaderPhones === 'object') {
    Object.entries(cfg.leaderPhones).forEach(([ld, ph]) => {
      const cleanKey = String(ld || '').trim();
      if (cleanKey) leaderPhones[cleanKey] = String(ph || '').trim();
    });
  }

  return {
    docType: 'global_config',
    zoneCode: cfg.zoneCode || INITIAL_CONFIG.zoneCode,
    zoneName: cfg.zoneName || INITIAL_CONFIG.zoneName,
    channel: cfg.channel || INITIAL_CONFIG.channel,
    leader: cfg.leader || INITIAL_CONFIG.leader,
    managerName: cfg.managerName ?? INITIAL_CONFIG.managerName,
    managerPhone: String(cfg.managerPhone || ''),
    targetConversion: Number(cfg.targetConversion) || INITIAL_CONFIG.targetConversion,
    maxValidConversion:
      Number(cfg.maxValidConversion) > 0
        ? Number(cfg.maxValidConversion)
        : INITIAL_CONFIG.maxValidConversion,
    targetAPF: Number(cfg.targetAPF) || INITIAL_CONFIG.targetAPF,
    targetPPF: Number(cfg.targetPPF) || INITIAL_CONFIG.targetPPF,
    holidays: Array.isArray(cfg.holidays) ? cfg.holidays : [],
    storesList,
    storeNames,
    storeCanals,
    storeLeaders,
    storePhones,
    leaderPhones,
  };
}

export function groupStoresByLeaderChunk(effStores, recs) {
  const groupedBySlug = {};
  (effStores || []).forEach((st) => {
    const slug = slugifyLeader(st.leader);
    if (!groupedBySlug[slug]) {
      groupedBySlug[slug] = { leader: st.leader, stores: {} };
    }
    if (recs?.stores?.[st.id]) {
      groupedBySlug[slug].stores[st.id] = recs.stores[st.id];
    }
  });
  return groupedBySlug;
}

export function findOrphanChunkSlugs(knownSlugs, activeGroupedBySlug) {
  const activeSet = new Set(Object.keys(activeGroupedBySlug || {}));
  const orphans = [];
  (knownSlugs || []).forEach((slug) => {
    if (slug && slug !== 'meta' && !activeSet.has(slug)) {
      orphans.push(slug);
    }
  });
  return orphans;
}

/**
 * Combina chunks remotos de un periodo dando prioridad al chunk del líder vigente
 * para evitar que un chunk antiguo o reasignado sobrescriba datos más recientes.
 */
export function mergeRemotePeriodChunks(chunkDocs, currentStores) {
  const expectedSlugByStore = {};
  (currentStores || []).forEach((st) => {
    expectedSlugByStore[st.id] = slugifyLeader(st.leader);
  });

  const mergedStores = {};
  const fallbackStores = {};

  (chunkDocs || []).forEach((d) => {
    if (!d?.stores || typeof d.stores !== 'object') return;
    const docSlug = d.chunkKey || slugifyLeader(d.leader);
    Object.entries(d.stores).forEach(([storeId, storeData]) => {
      if (expectedSlugByStore[storeId] === docSlug) {
        mergedStores[storeId] = storeData;
      } else if (!fallbackStores[storeId]) {
        fallbackStores[storeId] = storeData;
      }
    });
  });

  Object.entries(fallbackStores).forEach(([storeId, storeData]) => {
    if (!mergedStores[storeId]) {
      mergedStores[storeId] = storeData;
    }
  });

  return mergedStores;
}

export function useCloudSync({
  config,
  setConfig,
  records,
  setRecords,
  eventsMap,
  setEventsMap,
  canWrite = true,
}) {
  const [syncStatus, setSyncStatus] = useState('connecting');
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const [clientId] = useState(
    () => `cli_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`
  );
  const clientIdRef = useRef(clientId);
  const isHydratingGlobalRef = useRef(true);
  const isHydratingPeriodRef = useRef(true);
  const lastSavedGlobalHashRef = useRef('');
  const lastSavedPeriodHashesRef = useRef({});
  const remoteChunkSlugsRef = useRef(new Set());
  const activePeriodKey = getPeriodKey(config.year, config.monthNum);

  const configRef = useRef(config);
  const recordsRef = useRef(records);
  const eventsMapRef = useRef(eventsMap);
  const canWriteRef = useRef(canWrite);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    recordsRef.current = records;
  }, [records]);

  useEffect(() => {
    eventsMapRef.current = eventsMap;
  }, [eventsMap]);

  useEffect(() => {
    canWriteRef.current = canWrite;
  }, [canWrite]);

  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus((prev) => (prev === 'offline' ? 'connecting' : prev));
    };
    const handleOffline = () => {
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 1. Escucha en tiempo real de la configuración global (tiendas, líderes, metas)
  useEffect(() => {
    const globalDocRef = doc(db, FIRESTORE_COLLECTION, GLOBAL_DOC_ID);
    const unsub = onSnapshot(
      globalDocRef,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.data();
          if (remote?.clientId !== clientIdRef.current) {
            const merged = {
              ...INITIAL_CONFIG,
              ...configRef.current,
              ...remote,
              year: configRef.current.year,
              monthNum: configRef.current.monthNum,
            };
            const payload = buildGlobalPayload(merged);
            lastSavedGlobalHashRef.current = JSON.stringify(payload);

            setConfig((prev) => ({
              ...prev,
              ...payload,
            }));

            try {
              localStorage.setItem(
                `${STORAGE_KEY_PREFIX}_global`,
                JSON.stringify(payload)
              );
            } catch {
              // Ignorar límites de cuota de localStorage
            }
          }
        }
        isHydratingGlobalRef.current = false;
        setSyncError(null);
        setSyncStatus('synced');
        setLastSyncTime(new Date());
      },
      (err) => {
        isHydratingGlobalRef.current = false;
        setSyncStatus('error');
        setSyncError(formatFirebaseError(err));
      }
    );

    return () => unsub();
  }, [setConfig]);

  // 2. Escucha en tiempo real del mes activo (particionado por Líder para no superar 1 MB)
  useEffect(() => {
    isHydratingPeriodRef.current = true;
    lastSavedPeriodHashesRef.current = {};
    remoteChunkSlugsRef.current = new Set();

    const effStores = getEffectiveStores(configRef.current);

    // Carga instantánea desde caché local mientras responde Firebase
    try {
      const cached = JSON.parse(
        localStorage.getItem(`${STORAGE_KEY_PREFIX}_${activePeriodKey}`) || 'null'
      );
      if (cached?.records?.stores) {
        setRecords(
          normalizeStoreRecords(
            cached.records,
            config.year,
            config.monthNum,
            effStores
          )
        );
      } else {
        setRecords(createEmptyStoreRecords(config.year, config.monthNum, effStores));
      }
      setEventsMap(cached?.eventsMap || {});
    } catch {
      setRecords(createEmptyStoreRecords(config.year, config.monthNum, effStores));
      setEventsMap({});
    }

    const periodQuery = query(
      collection(db, FIRESTORE_COLLECTION),
      where('periodKey', '==', activePeriodKey)
    );

    const unsub = onSnapshot(
      periodQuery,
      (querySnap) => {
        const seenRemoteSlugs = new Set();
        if (!querySnap.empty) {
          let hasForeignChange = false;
          let remoteEvents = null;
          const chunkDocs = [];

          querySnap.forEach((docSnap) => {
            const d = docSnap.data();
            if (d?.clientId !== clientIdRef.current) {
              hasForeignChange = true;
            }
            if (d?.docType === 'period_meta') {
              remoteEvents = d.eventsMap || {};
            } else if (d?.docType === 'period_chunk' && d?.stores) {
              const slug = d.chunkKey || slugifyLeader(d.leader);
              if (slug) seenRemoteSlugs.add(slug);
              chunkDocs.push(d);
            }
          });

          remoteChunkSlugsRef.current = seenRemoteSlugs;

          if (hasForeignChange || isHydratingPeriodRef.current) {
            const currentStores = getEffectiveStores(configRef.current);
            const mergedStores = mergeRemotePeriodChunks(chunkDocs, currentStores);
            const normalized = normalizeStoreRecords(
              { stores: mergedStores },
              config.year,
              config.monthNum,
              currentStores
            );
            setRecords(normalized);
            if (remoteEvents !== null) {
              setEventsMap(remoteEvents);
            }

            // Registrar hashes para no re-escribir inmediatamente lo que acaba de llegar
            const nextHashes = {
              meta: JSON.stringify(remoteEvents || {}),
            };
            const grouped = groupStoresByLeaderChunk(currentStores, normalized);
            Object.entries(grouped).forEach(([slug, group]) => {
              nextHashes[slug] = JSON.stringify(group.stores);
            });
            lastSavedPeriodHashesRef.current = nextHashes;

            try {
              localStorage.setItem(
                `${STORAGE_KEY_PREFIX}_${activePeriodKey}`,
                JSON.stringify({
                  records: normalized,
                  eventsMap: remoteEvents || {},
                })
              );
            } catch {
              // Ignorar límites de cuota de localStorage
            }
          }
        } else {
          remoteChunkSlugsRef.current = seenRemoteSlugs;
        }

        isHydratingPeriodRef.current = false;
        setSyncError(null);
        setSyncStatus('synced');
        setLastSyncTime(new Date());
      },
      (err) => {
        isHydratingPeriodRef.current = false;
        setSyncStatus('error');
        setSyncError(formatFirebaseError(err));
      }
    );

    return () => unsub();
  }, [activePeriodKey, config.year, config.monthNum, setRecords, setEventsMap]);

  // 3. Función central de escritura por lotes (solo sube bloques modificados y limpia huérfanos)
  const persistToCloud = useCallback(async (forceAll = false) => {
    const cfg = configRef.current;
    const recs = recordsRef.current;
    const evMap = eventsMapRef.current || {};
    const pKey = getPeriodKey(cfg.year, cfg.monthNum);
    const effStores = getEffectiveStores(cfg);

    const globalPayload = buildGlobalPayload(cfg);
    const globalHash = JSON.stringify(globalPayload);

    // Respaldo inmediato en localStorage
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}_global`, globalHash);
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}_${pKey}`,
        JSON.stringify({ records: recs, eventsMap: evMap })
      );
    } catch {
      // Ignorar límites de cuota de localStorage
    }

    if (!canWriteRef.current && !forceAll) {
      return false;
    }

    const batch = writeBatch(db);
    let opsCount = 0;
    const nowIso = new Date().toISOString();

    if (forceAll || globalHash !== lastSavedGlobalHashRef.current) {
      batch.set(doc(db, FIRESTORE_COLLECTION, GLOBAL_DOC_ID), {
        ...globalPayload,
        clientId: clientIdRef.current,
        updatedAt: nowIso,
      });
      opsCount += 1;
    }

    const metaHash = JSON.stringify(evMap);
    if (forceAll || metaHash !== lastSavedPeriodHashesRef.current.meta) {
      batch.set(doc(db, FIRESTORE_COLLECTION, `period_${pKey}_meta`), {
        docType: 'period_meta',
        periodKey: pKey,
        year: cfg.year,
        monthNum: cfg.monthNum,
        eventsMap: evMap,
        clientId: clientIdRef.current,
        updatedAt: nowIso,
      });
      opsCount += 1;
    }

    // Agrupar tiendas por Líder (cada bloque pesa < 160 KB, lejos del límite de 1 MB)
    const groupedBySlug = groupStoresByLeaderChunk(effStores, recs);

    const pendingChunkHashes = {};
    Object.entries(groupedBySlug).forEach(([slug, group]) => {
      const chunkHash = JSON.stringify(group.stores);
      if (forceAll || chunkHash !== lastSavedPeriodHashesRef.current[slug]) {
        batch.set(
          doc(db, FIRESTORE_COLLECTION, `period_${pKey}_chunk_${slug}`),
          {
            docType: 'period_chunk',
            periodKey: pKey,
            year: cfg.year,
            monthNum: cfg.monthNum,
            leader: group.leader,
            chunkKey: slug,
            stores: group.stores,
            clientId: clientIdRef.current,
            updatedAt: nowIso,
          }
        );
        pendingChunkHashes[slug] = chunkHash;
        opsCount += 1;
      }
    });

    // Eliminar chunks huérfanos en Firestore si algún líder quedó sin tiendas
    const knownSlugs = new Set([
      ...remoteChunkSlugsRef.current,
      ...Object.keys(lastSavedPeriodHashesRef.current),
    ]);
    const orphanSlugs = findOrphanChunkSlugs(Array.from(knownSlugs), groupedBySlug);
    orphanSlugs.forEach((slug) => {
      batch.delete(doc(db, FIRESTORE_COLLECTION, `period_${pKey}_chunk_${slug}`));
      opsCount += 1;
    });

    if (opsCount === 0) {
      setSyncStatus('synced');
      return true;
    }

    setSyncStatus('saving');
    try {
      await batch.commit();
      lastSavedGlobalHashRef.current = globalHash;
      const updatedHashes = {
        ...lastSavedPeriodHashesRef.current,
        meta: metaHash,
        ...pendingChunkHashes,
      };
      orphanSlugs.forEach((slug) => {
        delete updatedHashes[slug];
        remoteChunkSlugsRef.current.delete(slug);
      });
      Object.keys(groupedBySlug).forEach((slug) => {
        remoteChunkSlugsRef.current.add(slug);
      });
      lastSavedPeriodHashesRef.current = updatedHashes;
      setSyncError(null);
      setSyncStatus('synced');
      setLastSyncTime(new Date());
      return true;
    } catch (err) {
      setSyncStatus('error');
      setSyncError(formatFirebaseError(err));
      return false;
    }
  }, []);

  // 4. Autoguardado con debounce (1.2s) tras cualquier cambio local
  useEffect(() => {
    if (isHydratingGlobalRef.current || isHydratingPeriodRef.current) return;
    if (!canWriteRef.current) return;
    const timer = setTimeout(() => {
      persistToCloud(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, [config, records, eventsMap, persistToCloud]);

  const forceSyncNow = useCallback(async () => {
    return persistToCloud(true);
  }, [persistToCloud]);

  return {
    syncStatus,
    lastSyncTime,
    syncError,
    forceSyncNow,
    firestoreCollection: FIRESTORE_COLLECTION,
  };
}
