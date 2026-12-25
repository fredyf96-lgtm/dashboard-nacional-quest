import React, { useState } from 'react';
import { Lock, X, ShieldCheck, KeyRound } from 'lucide-react';

export default function AdminAuthModal({
  isOpen,
  authLoading,
  authError,
  onClearError,
  onClose,
  onLoginFirebase,
  onLoginLocalPin,
}) {
  const [tab, setTab] = useState('firebase');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pinInput, setPinInput] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (tab === 'firebase') {
      const ok = await onLoginFirebase(email, password);
      if (ok) setPassword('');
    } else {
      const ok = await onLoginLocalPin(pinInput);
      if (ok) setPinInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-900 text-teal-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-950 uppercase">
                Modo Administrador
              </h3>
              <p className="text-[11px] text-slate-600">
                Inicia sesión para cargar Excel, editar o guardar cambios en la nube.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setTab('firebase');
              onClearError?.();
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
              tab === 'firebase'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Cuenta Firebase
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('pin');
              onClearError?.();
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
              tab === 'pin'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            PIN Local
          </button>
        </div>

        {tab === 'firebase' ? (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Correo de administrador
              </label>
              <input
                type="email"
                autoFocus
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  onClearError?.();
                }}
                placeholder="admin@empresa.com"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Contraseña
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  onClearError?.();
                }}
                placeholder="••••••••"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Recomendado: autentica con Firebase Auth para cumplir las reglas seguras de escritura en Firestore.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                onClearError?.();
              }}
              placeholder="Digita el PIN local..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-center text-base font-black tracking-[0.35em] text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
              Modo de transición local (el PIN no se guarda en la nube). Al activar las reglas seguras de Firestore, usa la pestaña <strong>Cuenta Firebase</strong>.
            </p>
          </div>
        )}

        {authError && (
          <p className="text-xs font-bold text-[#E11D48] text-center">{authError}</p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
          >
            Solo consulta
          </button>
          <button
            type="submit"
            disabled={authLoading}
            className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0D9488] hover:bg-teal-700 disabled:opacity-60 text-white cursor-pointer"
          >
            {authLoading ? 'Verificando...' : 'Desbloquear'}
          </button>
        </div>
      </form>
    </div>
  );
}
