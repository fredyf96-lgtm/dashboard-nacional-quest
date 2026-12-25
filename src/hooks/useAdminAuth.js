import { useState, useCallback } from 'react';
import { STORAGE_KEY_PREFIX, INITIAL_CONFIG } from '../data';

const SESSION_KEY = `${STORAGE_KEY_PREFIX}_admin_local`;
const LOCAL_PIN_HASH_KEY = `${STORAGE_KEY_PREFIX}_local_pin_hash`;

function fallbackHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export async function hashLocalPin(pin) {
  const clean = String(pin || '').trim();
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(`quest_pin_v1:${clean}`);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback determinista si WebCrypto no está disponible en HTTP local
  }
  return fallbackHash(`quest_pin_v1:${clean}`);
}

export function useAdminAuth({ showToast }) {
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [_pendingAction, setPendingAction] = useState(null);

  const runPendingAction = useCallback(() => {
    setPendingAction((currentFn) => {
      if (typeof currentFn === 'function') {
        setTimeout(() => currentFn(), 0);
      }
      return null;
    });
  }, []);

  const requireAdmin = useCallback(
    (onAuthorized) => {
      if (isAdminUnlocked) {
        onAuthorized();
        return;
      }
      setPendingAction(() => onAuthorized);
      setAuthError('');
      setAuthModalOpen(true);
    },
    [isAdminUnlocked]
  );

  const openAuthModal = useCallback(() => {
    setAuthError('');
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setPendingAction(null);
    setAuthError('');
  }, []);

  const loginWithLocalPin = useCallback(
    async (pinInput) => {
      const candidate = String(pinInput || '').trim();
      if (!candidate) {
        setAuthError('Digita el PIN de administrador.');
        return false;
      }
      setAuthLoading(true);
      setAuthError('');
      try {
        const storedHash = (() => {
          try {
            return localStorage.getItem(LOCAL_PIN_HASH_KEY) || '';
          } catch {
            return '';
          }
        })();

        const envPin = (import.meta.env?.VITE_LOCAL_ADMIN_PIN || '').trim();
        const defaultPin = envPin || String(INITIAL_CONFIG.adminPin || '2026');
        const expectedHash = storedHash || (await hashLocalPin(defaultPin));
        const inputHash = await hashLocalPin(candidate);

        if (inputHash === expectedHash) {
          setIsAdminUnlocked(true);
          try {
            sessionStorage.setItem(SESSION_KEY, '1');
          } catch {
            // Ignorar si sessionStorage está restringido
          }
          setAuthModalOpen(false);
          showToast?.('Modo Administrador desbloqueado. Ya puedes cargar Excel, editar y guardar.');
          runPendingAction();
          return true;
        }
        setAuthError('PIN incorrecto. Intenta nuevamente.');
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [runPendingAction, showToast]
  );

  const updateLocalTransitionPin = useCallback(
    async (newPin) => {
      const clean = String(newPin || '').trim();
      if (clean.length < 4) {
        showToast?.('El PIN debe tener al menos 4 caracteres.');
        return false;
      }
      const hashed = await hashLocalPin(clean);
      try {
        localStorage.setItem(LOCAL_PIN_HASH_KEY, hashed);
      } catch {
        return false;
      }
      showToast?.('PIN actualizado (guardado con cifrado local en este dispositivo).');
      return true;
    },
    [showToast]
  );

  const lockAdmin = useCallback(() => {
    setIsAdminUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignorar si sessionStorage está restringido
    }
    showToast?.('Tablero bloqueado en Modo Consulta (solo lectura).');
  }, [showToast]);

  return {
    isAdminUnlocked,
    authModalOpen,
    authLoading,
    authError,
    setAuthError,
    requireAdmin,
    openAuthModal,
    closeAuthModal,
    loginWithLocalPin,
    updateLocalTransitionPin,
    lockAdmin,
  };
}
