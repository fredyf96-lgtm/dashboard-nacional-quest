import { useState, useEffect, useRef, useCallback } from 'react';
import {
  doc,
  collection,
  query,
  where,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  FIRESTORE_COLLECTION,
  slugifyLeader,
  formatFirebaseError,
} from '../useCloudSync';

const PRODUCT_LOCAL_PREFIX = 'quest_nacional_product_v1';
const MAX_CHUNK_JSON_BYTES = 650000; // Seguro muy por debajo del límite de 1 MB de Firestore

/**
 * Empaqueta los registros compactos de producto por líder en documentos JSON seguros
 * (evita arreglos anidados en Firestore y respeta el límite de 1 MB por documento).
 */
export function buildProductFirestoreChunks(storesData = {}, catalogStores = []) {
  const leaderByStoreId = new Map(
    (catalogStores || []).map((st) => [st.id, st.leader || 'Sin Líder'])
  );

  const groupedByLeader = {};
  Object.entries(storesData || {}).forEach(([storeId, tuples]) => {
    if (!Array.isArray(tuples) || tuples.length === 0) return;
    const leader = leaderByStoreId.get(storeId) || 'Otros';
    const baseSlug = slugifyLeader(leader);
    if (!groupedByLeader[baseSlug]) {
      groupedByLeader[baseSlug] = { leader, entries: [] };
    }
    groupedByLeader[baseSlug].entries.push([storeId, tuples]);
  });

  const chunks = [];
  Object.entries(groupedByLeader).forEach(([baseSlug, group]) => {
    let part = 1;
    let currentObj = {};
    let currentSize = 2;

    const flush = () => {
      if (Object.keys(currentObj).length === 0) return;
      const chunkKey = part === 1 ? baseSlug : `${baseSlug}_p${part}`;
      chunks.push({
        chunkKey,
        leader: group.leader,
        storesCount: Object.keys(currentObj).length,
        payloadJson: JSON.stringify(currentObj),
      });
      part += 1;
      currentObj = {};
      currentSize = 2;
    };

    group.entries.forEach(([storeId, tuples]) => {
      const entryJson = JSON.stringify(tuples);
      const addedBytes = storeId.length + entryJson.length + 6;
      if (currentSize + addedBytes > MAX_CHUNK_JSON_BYTES && Object.keys(currentObj).length > 0) {
        flush();
      }
      currentObj[storeId] = tuples;
      currentSize += addedBytes;
    });

    flush();
  });

  return chunks;
}

/**
 * Reconstruye el mapa storesData ({ [storeId]: tuples[] }) desde documentos de Firestore.
 */
export function mergeProductFirestoreChunks(chunkDocs = []) {
  const merged = {};
  (chunkDocs || []).forEach((d) => {
    if (!d?.payloadJson || typeof d.payloadJson !== 'string') return;
    try {
      const parsed = JSON.parse(d.payloadJson);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([storeId, tuples]) => {
          if (Array.isArray(tuples)) {
            merged[storeId] = tuples;
          }
        });
      }
    } catch {
      // Ignorar bloque corrupto sin afectar los demás
    }
  });
  return merged;
}

/**
 * Hook de sincronización independiente y bajo demanda para el módulo Análisis de Producto.
 * - Cuando enabled=false (pestaña KPIs Comerciales), NO abre lecturas ni consume memoria/red.
 * - Usa el campo `productPeriodKey` (nunca `periodKey`), por lo que el tablero comercial nunca
 *   descarga ni mezcla documentos de producto.
 */
function readProductLocalCache(periodKey) {
  if (!periodKey || typeof localStorage === 'undefined') return null;
  try {
    const cached = JSON.parse(
      localStorage.getItem(`${PRODUCT_LOCAL_PREFIX}_${periodKey}`) || 'null'
    );
    if (cached?.storesData && typeof cached.storesData === 'object') {
      return {
        storesData: cached.storesData,
        meta: cached.meta || null,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function useProductCloudSync({
  enabled = false,
  periodKey,
  catalogStores = [],
  canWrite = false,
}) {
  const [storesData, setStoresData] = useState(() => {
    if (!enabled) return {};
    return readProductLocalCache(periodKey)?.storesData || {};
  });
  const [productMeta, setProductMeta] = useState(() => {
    if (!enabled) return null;
    return readProductLocalCache(periodKey)?.meta || null;
  });
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | loading | synced | saving | error
  const [syncError, setSyncError] = useState(null);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  const knownChunkKeysRef = useRef(new Set());
  const clientIdRef = useRef(
    `prod_${Math.random().toString(36).slice(2, 9)}_${Date.now()}`
  );
  const catalogRef = useRef(catalogStores);
  useEffect(() => {
    catalogRef.current = catalogStores;
  }, [catalogStores]);

  // Cargar caché local rápido al activar el módulo o cambiar de periodo
  useEffect(() => {
    if (!enabled || !periodKey) return;
    try {
      const cached = JSON.parse(
        localStorage.getItem(`${PRODUCT_LOCAL_PREFIX}_${periodKey}`) || 'null'
      );
      if (cached?.storesData && typeof cached.storesData === 'object') {
        setStoresData(cached.storesData);
        setProductMeta(cached.meta || null);
      } else {
        setStoresData({});
        setProductMeta(null);
      }
    } catch {
      setStoresData({});
      setProductMeta(null);
    }
  }, [enabled, periodKey]);

  // Suscripción en tiempo real a Firestore SOLO cuando el usuario entra a Análisis de Producto
  useEffect(() => {
    if (!enabled || !periodKey) return;

    setSyncStatus('loading');
    setSyncError(null);
    knownChunkKeysRef.current = new Set();

    const q = query(
      collection(db, FIRESTORE_COLLECTION),
      where('productPeriodKey', '==', periodKey)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        let metaDoc = null;
        const chunkDocs = [];
        const seenKeys = new Set();

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data?.docType === 'product_meta') {
            metaDoc = data.meta || null;
            if (Array.isArray(data.chunkKeys)) {
              data.chunkKeys.forEach((k) => seenKeys.add(k));
            }
          } else if (data?.docType === 'product_chunk') {
            chunkDocs.push(data);
            if (data.chunkKey) seenKeys.add(data.chunkKey);
          }
        });

        knownChunkKeysRef.current = seenKeys;
        const merged = mergeProductFirestoreChunks(chunkDocs);

        setStoresData(merged);
        setProductMeta(metaDoc);
        setSyncStatus('synced');
        setSyncError(null);
        setLastSyncTime(new Date());

        try {
          localStorage.setItem(
            `${PRODUCT_LOCAL_PREFIX}_${periodKey}`,
            JSON.stringify({ storesData: merged, meta: metaDoc })
          );
        } catch {
          // Si localStorage está lleno en celular, operamos normal desde memoria + Firestore
        }
      },
      (err) => {
        setSyncStatus('error');
        setSyncError(formatFirebaseError(err));
      }
    );

    return () => unsub();
  }, [enabled, periodKey]);

  // Guardar nuevo informe de producto en Firestore (solo Admin)
  const saveProductDataset = useCallback(
    async (nextStoresData, nextMeta) => {
      if (!canWrite) {
        return {
          ok: false,
          error: 'Debes desbloquear el modo Administrador (PIN) para cargar datos de producto.',
        };
      }
      if (!periodKey) {
        return { ok: false, error: 'Periodo no válido.' };
      }

      setSyncStatus('saving');
      setSyncError(null);

      try {
        const chunks = buildProductFirestoreChunks(nextStoresData, catalogRef.current);
        const newKeys = chunks.map((c) => c.chunkKey);
        const newKeySet = new Set(newKeys);
        const orphanKeys = Array.from(knownChunkKeysRef.current).filter(
          (k) => !newKeySet.has(k)
        );

        const nowIso = new Date().toISOString();
        const batch = writeBatch(db);

        // Guardar chunks por líder
        chunks.forEach((ch) => {
          const ref = doc(
            db,
            FIRESTORE_COLLECTION,
            `product_${periodKey}_chunk_${ch.chunkKey}`
          );
          batch.set(ref, {
            docType: 'product_chunk',
            productPeriodKey: periodKey,
            chunkKey: ch.chunkKey,
            leader: ch.leader,
            storesCount: ch.storesCount,
            payloadJson: ch.payloadJson,
            updatedAt: nowIso,
            clientId: clientIdRef.current,
          });
        });

        // Borrar chunks huérfanos de cargas previas
        orphanKeys.forEach((oldKey) => {
          const ref = doc(
            db,
            FIRESTORE_COLLECTION,
            `product_${periodKey}_chunk_${oldKey}`
          );
          batch.delete(ref);
        });

        // Guardar documento de metadatos del informe
        const metaRef = doc(db, FIRESTORE_COLLECTION, `product_${periodKey}_meta`);
        batch.set(metaRef, {
          docType: 'product_meta',
          productPeriodKey: periodKey,
          meta: nextMeta || {},
          chunkKeys: newKeys,
          updatedAt: nowIso,
          clientId: clientIdRef.current,
        });

        await batch.commit();

        knownChunkKeysRef.current = newKeySet;
        setStoresData(nextStoresData);
        setProductMeta(nextMeta);
        setSyncStatus('synced');
        setLastSyncTime(new Date());

        try {
          localStorage.setItem(
            `${PRODUCT_LOCAL_PREFIX}_${periodKey}`,
            JSON.stringify({ storesData: nextStoresData, meta: nextMeta })
          );
        } catch {
          // Ignorar cuota de almacenamiento local
        }

        return { ok: true, chunksWritten: chunks.length };
      } catch (err) {
        const formatted = formatFirebaseError(err);
        setSyncStatus('error');
        setSyncError(formatted);
        return { ok: false, error: `${formatted.short}: ${formatted.detail}` };
      }
    },
    [canWrite, periodKey]
  );

  // Limpiar informe de producto del periodo activo (solo Admin)
  const clearProductDataset = useCallback(async () => {
    if (!canWrite || !periodKey) return { ok: false };
    setSyncStatus('saving');
    setSyncError(null);
    try {
      const batch = writeBatch(db);
      knownChunkKeysRef.current.forEach((k) => {
        batch.delete(doc(db, FIRESTORE_COLLECTION, `product_${periodKey}_chunk_${k}`));
      });
      batch.delete(doc(db, FIRESTORE_COLLECTION, `product_${periodKey}_meta`));
      await batch.commit();

      knownChunkKeysRef.current = new Set();
      setStoresData({});
      setProductMeta(null);
      setSyncStatus('synced');
      setLastSyncTime(new Date());
      try {
        localStorage.removeItem(`${PRODUCT_LOCAL_PREFIX}_${periodKey}`);
      } catch {
        // Ignorar error al limpiar caché local
      }
      return { ok: true };
    } catch (err) {
      const formatted = formatFirebaseError(err);
      setSyncStatus('error');
      setSyncError(formatted);
      return { ok: false, error: formatted.detail };
    }
  }, [canWrite, periodKey]);

  return {
    storesData,
    productMeta,
    syncStatus,
    syncError,
    lastSyncTime,
    saveProductDataset,
    clearProductDataset,
  };
}
