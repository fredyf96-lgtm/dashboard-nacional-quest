import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';

export default function AdminAuthModal({
  isOpen,
  authLoading,
  authError,
  onClearError,
  onClose,
  onLoginLocalPin,
}) {
  const [pinInput, setPinInput] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onLoginLocalPin(pinInput);
    if (ok) setPinInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4"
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
                Digita el PIN para cargar Excel, editar o guardar cambios.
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

        <div>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              onClearError?.();
            }}
            placeholder="Digita el PIN..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-center text-base font-black tracking-[0.35em] text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />
          {authError && (
            <p className="text-xs font-bold text-[#E11D48] mt-1.5 text-center">
              {authError}
            </p>
          )}
        </div>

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
