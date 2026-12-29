import { useState, useEffect, useRef, useMemo } from 'react';
import {
  doc,
  collection,
  query,
  where,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { FIRESTORE_COLLECTION } from '../useCloudSync';
import {
  isValidQuestEmail,
  getOrCreatePresenceSessionId,
  detectDeviceType,
  filterActiveViewers,
  PRESENCE_ACTIVE_TTL_MS,
  PRESENCE_STALE_DELETE_MS,
} from '../utils/viewerAccess';

const PRESENCE_DOC_TYPE = 'live_presence';
const HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * Mantiene la presencia en tiempo real del dispositivo actual dentro de Firestore
 * sin tocar los documentos de ventas ni la configuración global.
 */
export function useLivePresence({ viewerEmail, activeTab = 'dashboard', enabled = true }) {
  const sessionIdRef = useRef(getOrCreatePresenceSessionId());
  const startedAtRef = useRef(Date.now());
  const activeTabRef = useRef(activeTab);
  const [rawDocs, setRawDocs] = useState([]);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const [presenceReady, setPresenceReady] = useState(false);

  const isActive = Boolean(enabled && isValidQuestEmail(viewerEmail));

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  // 1. Publicar latido del dispositivo actual y limpiar al salir
  useEffect(() => {
    if (!isActive) return undefined;

    const sessionId = sessionIdRef.current;
    const presenceDocRef = doc(db, FIRESTORE_COLLECTION, `presence_${sessionId}`);
    const deviceType = detectDeviceType();

    const sendHeartbeat = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      try {
        await setDoc(
          presenceDocRef,
          {
            docType: PRESENCE_DOC_TYPE,
            sessionId,
            email: viewerEmail,
            deviceType,
            activeTab: activeTabRef.current || 'dashboard',
            online: true,
            startedAtMs: startedAtRef.current,
            lastSeenMs: Date.now(),
          },
          { merge: true }
        );
      } catch {
        // Silencioso: nunca interrumpir el dashboard si la red falla
      }
    };

    const markOffline = () => {
      try {
        deleteDoc(presenceDocRef).catch(() => {});
      } catch {
        // Ignorar errores al cerrar pestaña
      }
    };

    sendHeartbeat();

    const intervalId = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    };

    window.addEventListener('pagehide', markOffline);
    window.addEventListener('beforeunload', markOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('pagehide', markOffline);
      window.removeEventListener('beforeunload', markOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      markOffline();
    };
  }, [isActive, viewerEmail]);

  // Actualizar pestaña activa inmediatamente cuando el usuario navega
  useEffect(() => {
    if (!isActive) return;
    const sessionId = sessionIdRef.current;
    const presenceDocRef = doc(db, FIRESTORE_COLLECTION, `presence_${sessionId}`);
    setDoc(
      presenceDocRef,
      {
        docType: PRESENCE_DOC_TYPE,
        sessionId,
        email: viewerEmail,
        deviceType: detectDeviceType(),
        activeTab,
        online: true,
        startedAtMs: startedAtRef.current,
        lastSeenMs: Date.now(),
      },
      { merge: true }
    ).catch(() => {});
  }, [isActive, viewerEmail, activeTab]);

  // 2. Escuchar todos los dispositivos activos en tiempo real
  useEffect(() => {
    if (!isActive) return undefined;

    const q = query(
      collection(db, FIRESTORE_COLLECTION),
      where('docType', '==', PRESENCE_DOC_TYPE)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const docs = [];
        let staleCleaned = 0;

        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const lastSeen = Number(data?.lastSeenMs) || 0;
          if (lastSeen && now - lastSeen > PRESENCE_STALE_DELETE_MS && staleCleaned < 5) {
            staleCleaned += 1;
            deleteDoc(docSnap.ref).catch(() => {});
            return;
          }
          docs.push({ id: docSnap.id, ...data });
        });

        setRawDocs(docs);
        setClockTick(now);
        setPresenceReady(true);
      },
      () => {
        // Silencioso: si falla presencia, el tablero sigue operando normal
      }
    );

    const tickId = setInterval(() => {
      setClockTick(Date.now());
    }, 15_000);

    return () => {
      unsub();
      clearInterval(tickId);
    };
  }, [isActive]);

  const summary = useMemo(() => {
    const filtered = filterActiveViewers(rawDocs, clockTick, PRESENCE_ACTIVE_TTL_MS);
    if (!isActive) {
      return { activeCount: 0, uniqueEmailsCount: 0, viewers: [] };
    }
    // Garantizar al menos el dispositivo actual en el conteo local inmediato
    const hasSelf = filtered.viewers.some(
      (v) => v.sessionId === sessionIdRef.current
    );
    if (!hasSelf) {
      const selfEntry = {
        id: `presence_${sessionIdRef.current}`,
        sessionId: sessionIdRef.current,
        email: viewerEmail,
        deviceType: detectDeviceType(),
        activeTab,
        online: true,
        startedAtMs: startedAtRef.current,
        lastSeenMs: clockTick,
      };
      const merged = [selfEntry, ...filtered.viewers];
      const uniqueEmails = new Set(merged.map((v) => v.email).filter(Boolean));
      return {
        activeCount: merged.length,
        uniqueEmailsCount: uniqueEmails.size,
        viewers: merged,
      };
    }
    return filtered;
  }, [rawDocs, clockTick, isActive, viewerEmail, activeTab]);

  return {
    ...summary,
    currentSessionId: sessionIdRef.current,
    presenceReady,
  };
}
