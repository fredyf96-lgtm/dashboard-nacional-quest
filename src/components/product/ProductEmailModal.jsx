import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Mail,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  Thermometer,
  MessageSquare,
} from 'lucide-react';
import { buildProductAreaEmail } from '../../engine/productEngine';

export default function ProductEmailModal({
  isOpen,
  onClose,
  analytics,
  scopeTitle,
  filterSummary,
  periodLabel,
  senderName,
  initialFocusMode = 'completo',
  onShowToast,
}) {
  const [focusMode, setFocusMode] = useState(initialFocusMode);
  const [subjectDraft, setSubjectDraft] = useState('');
  const [bodyDraft, setBodyDraft] = useState('');
  const [copiedType, setCopiedType] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setFocusMode(initialFocusMode || 'completo');
    }
  }, [isOpen, initialFocusMode]);

  const generated = useMemo(
    () =>
      buildProductAreaEmail({
        analytics,
        scopeTitle,
        filterSummary,
        periodLabel,
        focusMode,
        senderName,
      }),
    [analytics, scopeTitle, filterSummary, periodLabel, focusMode, senderName]
  );

  useEffect(() => {
    if (isOpen) {
      setSubjectDraft(generated.subject);
      setBodyDraft(generated.body);
    }
  }, [isOpen, generated.subject, generated.body]);

  if (!isOpen) return null;

  const copyText = async (text, tag, toastMsg) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedType(tag);
      onShowToast?.(toastMsg);
      setTimeout(() => setCopiedType(null), 2200);
    }
  };

  const handleOpenMailClient = () => {
    const truncatedBody =
      bodyDraft.length > 1800
        ? `${bodyDraft.slice(0, 1720)}\n\n[...Usa "Copiar correo completo" para pegar el texto íntegro.]`
        : bodyDraft;
    const url = `mailto:?subject=${encodeURIComponent(
      subjectDraft
    )}&body=${encodeURIComponent(truncatedBody)}`;
    window.location.href = url;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-4 sm:px-6 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Correo Predeterminado al Área de Producto
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                Alcance aplicado: {scopeTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Selector de enfoque del correo */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              {[
                { id: 'completo', label: 'Diagnóstico 360° Completo' },
                { id: 'quiebres', label: 'Solo Quiebres y Reposición' },
                { id: 'sobrestock', label: 'Sobrestock y Traslados' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFocusMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    focusMode === m.id
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSubjectDraft(generated.subject);
                setBodyDraft(generated.body);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-950 cursor-pointer"
              title="Restaurar borrador automático"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar texto</span>
            </button>
          </div>

          {/* Contexto climático detectado */}
          {analytics?.byClimate?.length > 0 && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs text-amber-950">
              <Thermometer className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-extrabold">Contexto climático incluido:</span>
              <div className="flex flex-wrap gap-1.5">
                {analytics.byClimate.map((c) => (
                  <span
                    key={c.id}
                    className="px-2 py-0.5 rounded-full bg-white border border-amber-300 text-[11px] font-bold text-slate-800"
                  >
                    {c.shortLabel}: {c.storesCount} tda(s)
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Campo Asunto */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Asunto del correo
              </label>
              <button
                type="button"
                onClick={() =>
                  copyText(subjectDraft, 'subject', 'Asunto copiado al portapapeles.')
                }
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0284C7] hover:underline cursor-pointer"
              >
                {copiedType === 'subject' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669]" />
                    <span className="text-[#059669]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar asunto</span>
                  </>
                )}
              </button>
            </div>
            <input
              type="text"
              value={subjectDraft}
              onChange={(e) => setSubjectDraft(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          {/* Campo Cuerpo */}
          <div className="space-y-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Mensaje listo para enviar (puedes editarlo si deseas)
            </label>
            <textarea
              rows={14}
              value={bodyDraft}
              onChange={(e) => setBodyDraft(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3.5 text-xs leading-relaxed font-sans text-slate-900 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>
        </div>

        {/* Botones de acción */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              copyText(
                generated.whatsappText,
                'wa',
                'Resumen ejecutivo de producto copiado para WhatsApp.'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-50 hover:bg-emerald-100 text-[#059669] border border-emerald-300 cursor-pointer"
          >
            {copiedType === 'wa' ? (
              <>
                <Check className="w-4 h-4" />
                <span>¡Copiado para WhatsApp!</span>
              </>
            ) : (
              <>
                <MessageSquare className="w-4 h-4" />
                <span>Copiar para WhatsApp</span>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                copyText(
                  `Asunto: ${subjectDraft}\n\n${bodyDraft}`,
                  'full',
                  'Correo completo (asunto y cuerpo) copiado al portapapeles.'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0F172A] hover:bg-slate-800 text-white cursor-pointer"
            >
              {copiedType === 'full' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>¡Correo copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar correo completo</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenMailClient}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0284C7] hover:bg-sky-700 text-white shadow-xs cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir en Correo / Outlook</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
