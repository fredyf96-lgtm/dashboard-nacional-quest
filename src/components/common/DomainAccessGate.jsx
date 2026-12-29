import React, { useState } from 'react';
import { Mail, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import {
  ALLOWED_EMAIL_DOMAIN,
  normalizeViewerEmail,
  isValidQuestEmail,
} from '../../utils/viewerAccess';

export default function DomainAccessGate({ onGrantAccess }) {
  const [rawEmail, setRawEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const trimmed = normalizeViewerEmail(rawEmail);
  const canSuggestDomain =
    trimmed.length >= 2 &&
    !trimmed.includes('@') &&
    /^[a-z0-9._%+-]+$/.test(trimmed);

  const handleSubmit = (e) => {
    e.preventDefault();
    const candidate = normalizeViewerEmail(rawEmail);

    if (!candidate) {
      setErrorMsg(`Escribe tu correo corporativo @${ALLOWED_EMAIL_DOMAIN}.`);
      return;
    }

    if (!candidate.includes('@')) {
      setErrorMsg(
        `Incluye el dominio completo: ${candidate}@${ALLOWED_EMAIL_DOMAIN}`
      );
      return;
    }

    if (!isValidQuestEmail(candidate)) {
      setErrorMsg(
        `Solo se permite el acceso con correos corporativos @${ALLOWED_EMAIL_DOMAIN}.`
      );
      return;
    }

    setErrorMsg('');
    onGrantAccess(candidate);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-br from-[#0F172A] via-slate-900 to-[#0D9488] px-6 py-7 text-white text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white/15 border border-white/25 mx-auto">
            <ShieldCheck className="w-6 h-6 text-teal-300" />
          </div>
          <h1 className="text-lg sm:text-xl font-black uppercase tracking-wide">
            Dashboard Nacional QUEST
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Acceso exclusivo para equipo Quest. Ingresa tu correo corporativo para consultar las cifras en tiempo real.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="quest-viewer-email"
              className="block text-xs font-extrabold uppercase tracking-wider text-slate-800"
            >
              Correo corporativo Quest
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="quest-viewer-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoFocus
                value={rawEmail}
                onChange={(e) => {
                  setRawEmail(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={`tunombre@${ALLOWED_EMAIL_DOMAIN}`}
                className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-950 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488]"
              />
            </div>

            {canSuggestDomain && (
              <button
                type="button"
                onClick={() => {
                  const completed = `${trimmed}@${ALLOWED_EMAIL_DOMAIN}`;
                  setRawEmail(completed);
                  setErrorMsg('');
                  onGrantAccess(completed);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-xs font-extrabold text-teal-900 cursor-pointer transition-colors"
              >
                <span>Usar {trimmed}@{ALLOWED_EMAIL_DOMAIN}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-[#E11D48]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Ingresar al Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-center text-slate-500 font-medium leading-relaxed">
            Sin contraseñas ni códigos de verificación · Tu correo quedará recordado automáticamente en este dispositivo.
          </p>
        </form>
      </div>
    </div>
  );
}
