import React, { useState, useRef, useEffect } from 'react';
import { Users, Smartphone, Monitor, Tablet, LogOut } from 'lucide-react';
import { TAB_DISPLAY_LABELS } from '../../utils/viewerAccess';

function formatRelativeSeen(lastSeenMs) {
  const diffSec = Math.max(0, Math.round((Date.now() - (Number(lastSeenMs) || 0)) / 1000));
  if (diffSec < 40) return 'Ahora';
  const mins = Math.max(1, Math.round(diffSec / 60));
  return `hace ${mins} min`;
}

export default function LiveViewersBadge({
  activeCount = 1,
  uniqueEmailsCount = 1,
  viewers = [],
  currentSessionId = '',
  viewerEmail = '',
  onChangeEmail,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={`${activeCount} ${activeCount === 1 ? 'dispositivo viendo' : 'dispositivos viendo'} ahora · Clic para ver detalle`}
        className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-extrabold border bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap"
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#059669]" />
        </span>
        <Users className="w-3.5 h-3.5 text-sky-700 shrink-0 hidden sm:inline" />
        <span>{activeCount}</span>
        <span className="hidden md:inline">
          {activeCount === 1 ? 'en línea' : 'en línea'}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 sm:left-auto sm:right-0 top-9 w-72 sm:w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
          <div className="bg-[#0F172A] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider">
                Dispositivos viendo ahora ({activeCount})
              </div>
              <div className="text-[10px] text-teal-300 font-semibold">
                {uniqueEmailsCount}{' '}
                {uniqueEmailsCount === 1 ? 'correo @quest.com.co' : 'correos @quest.com.co'}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              En vivo
            </span>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {viewers.map((v) => {
              const isSelf = v.sessionId === currentSessionId;
              const tabName = TAB_DISPLAY_LABELS[v.activeTab] || 'Dashboard';
              return (
                <div
                  key={v.id || v.sessionId}
                  className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                    isSelf ? 'bg-teal-50/50' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                      {v.deviceType === 'Celular' ? (
                        <Smartphone className="w-3.5 h-3.5" />
                      ) : v.deviceType === 'Tablet' ? (
                        <Tablet className="w-3.5 h-3.5" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-950 truncate flex items-center gap-1">
                        <span className="truncate">{v.email}</span>
                        {isSelf && (
                          <span className="px-1.5 py-0.2 rounded bg-teal-600 text-white text-[9px] font-extrabold shrink-0">
                            Tú
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-slate-500 font-semibold truncate">
                        {v.deviceType || 'PC'} · {tabName}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#059669] shrink-0">
                    {formatRelativeSeen(v.lastSeenMs)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-600 font-semibold truncate">
              {viewerEmail}
            </span>
            {onChangeEmail && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onChangeEmail();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-[#E11D48] font-extrabold shrink-0 cursor-pointer"
                title="Salir y cerrar acceso en este dispositivo"
              >
                <LogOut className="w-3 h-3" />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
