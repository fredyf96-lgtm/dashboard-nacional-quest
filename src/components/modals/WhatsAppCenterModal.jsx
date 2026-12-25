import React from 'react';
import {
  Copy,
  Check,
  X,
  MessageCircle,
  Send,
  Phone,
  UserCheck,
  Search,
} from 'lucide-react';
import {
  normalizeWhatsAppPhone,
  fmtMillions,
  fmtPct,
} from '../../data';
import {
  getSignedTextColor,
} from '../../utils/chartHelpers';
import { useDashboard } from '../../context/DashboardContext';

export default function WhatsAppCenterModal() {
  const {
    analytics,
    dateRangeLabel,
    activeScopeLabel,
    buildExecutiveWhatsAppMessage,
    buildStoreWhatsAppMessage,
    handleCopyText,
    handleSendWhatsApp,
    whatsappFilteredStores,
    sentStoresCount,
    config,
    setActiveTab,
    whatsappModalOpen,
    setWhatsappModalOpen,
    whatsappSearch,
    setWhatsappSearch,
    sentWhatsAppIds,
    setSentWhatsAppIds,
    copiedKey,
  } = useDashboard();

  return (
    <>
      {/* MODAL: CENTRO DE ENVÍO WHATSAPP (EJECUTIVO + TIENDAS EN VISTA CON BUSCADOR) */}
      {whatsappModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                    Centro de Envío WhatsApp · {dateRangeLabel}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-300">
                    Envía el informe directivo de {activeScopeLabel} a {config.managerName || 'Clara'} o el reporte puntual a cada tienda.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setWhatsappModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[11px] font-extrabold uppercase">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Jefe / Gerencia</span>
                    </span>
                    <span className="text-sm sm:text-base font-black text-slate-950">
                      {config.managerName || 'Clara'}
                    </span>
                    {sentWhatsAppIds.MANAGER && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                        Enviado ✓
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                    <Phone className="w-3.5 h-3.5 text-emerald-700" />
                    {config.managerPhone
                      ? config.managerPhone
                      : 'Sin número guardado'}
                  </span>
                </div>

                <p className="text-xs text-slate-700">
                  Reporte directivo de <strong>{activeScopeLabel}</strong>: cumplimiento, variación vs año anterior, <strong>Venta Perdida Real</strong> y bloques <strong>Top 3</strong>.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSendWhatsApp(
                        'MANAGER',
                        config.managerPhone,
                        buildExecutiveWhatsAppMessage(),
                        config.managerName || 'Clara'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar WhatsApp a {config.managerName || 'Clara'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        buildExecutiveWhatsAppMessage(),
                        'MANAGER',
                        `Reporte ejecutivo para ${config.managerName || 'Clara'} copiado.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-emerald-100 text-slate-950 border border-emerald-300 text-xs font-bold cursor-pointer"
                  >
                    {copiedKey === 'MANAGER' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#059669]" />
                        <span>¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar mensaje</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase text-slate-950">
                    Tiendas en vista ({sentStoresCount}/{analytics.storesList.length} enviadas)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWhatsappModalOpen(false);
                        setActiveTab('parametros');
                      }}
                      className="text-[11px] font-bold text-[#0284C7] underline hover:text-sky-800 cursor-pointer"
                    >
                      Editar números en Parámetros
                    </button>
                    {Object.keys(sentWhatsAppIds).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSentWhatsAppIds({})}
                        className="text-[11px] font-bold text-slate-600 hover:text-rose-700 underline cursor-pointer"
                      >
                        Reiniciar marcas
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={whatsappSearch}
                    onChange={(e) => setWhatsappSearch(e.target.value)}
                    placeholder="Buscar tienda por código, ciudad o líder (ej. Q039, Arauca, Tulia)..."
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>

                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden max-h-[360px] overflow-y-auto">
                  {whatsappFilteredStores.map((st) => {
                    const isSent = Boolean(sentWhatsAppIds[st.id]);
                    const hasPhone = Boolean(normalizeWhatsAppPhone(st.phone));
                    return (
                      <div
                        key={st.id}
                        className={`p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 ${
                          isSent ? 'bg-emerald-50/40' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-slate-900 text-white">
                              {st.canal}
                            </span>
                            <span className="font-extrabold text-xs sm:text-sm text-slate-950 truncate">
                              {st.name}
                            </span>
                            <span className="text-[10px] font-bold text-slate-500">
                              · {st.leaderShort}
                            </span>
                            {isSent && (
                              <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                                Enviado ✓
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-700">
                            <span>
                              Venta: <strong className="text-slate-950">{fmtMillions(st.sales, 1)}</strong>{' '}
                              ({fmtPct(st.compliance, 1)})
                            </span>
                            <span className={getSignedTextColor(st.debt)}>
                              <strong>{fmtMillions(st.debt, 1, true)}</strong>
                            </span>
                            <span className="inline-flex items-center gap-1 text-slate-600">
                              <Phone className="w-3 h-3" />
                              {hasPhone ? st.phone : 'Sin número'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                buildStoreWhatsAppMessage(st),
                                st.id,
                                `Reporte de ${st.name} copiado.`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold cursor-pointer"
                          >
                            {copiedKey === st.id ? (
                              <Check className="w-3.5 h-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copiar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleSendWhatsApp(
                                st.id,
                                st.phone,
                                buildStoreWhatsAppMessage(st),
                                st.name
                              )
                            }
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold text-white shadow-xs cursor-pointer ${
                              isSent
                                ? 'bg-teal-600 hover:bg-teal-700'
                                : 'bg-[#059669] hover:bg-emerald-700'
                            }`}
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isSent ? 'Reenviar' : 'Enviar'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setWhatsappModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0F172A] text-white hover:bg-slate-800 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
