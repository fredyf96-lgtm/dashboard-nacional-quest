import React from 'react';
import {
  AlertTriangle,
  X,
  ShieldAlert,
} from 'lucide-react';
import {
  getDayMetadata,
} from '../../data';
import { isFilterActive } from '../../utils/multiFilter';
import { useDashboard } from '../../context/DashboardContext';

export default function ClearDataModal() {
  const {
    daysCount,
    activeMonthName,
    activeMonthShort,
    activeLeaderTitle,
    visibleStores,
    getClearSummaryText,
    handleExecuteClearSales,
    config,
    eventsMap,
    leaderFilter,
    clearModalOpen,
    setClearModalOpen,
    clearStoreId,
    setClearStoreId,
    clearDateMode,
    setClearDateMode,
    clearSingleDay,
    setClearSingleDay,
    clearRangeStart,
    setClearRangeStart,
    clearRangeEnd,
    setClearRangeEnd,
    clearStep,
    setClearStep,
  } = useDashboard();

  return (
    <>
      {/* MODAL BLINDADO: LIMPIAR VENTAS CON 3 CONFIRMACIONES (TIENDA + FECHA) */}
      {clearModalOpen && (() => {
        const { storeTxt, dateTxt } = getClearSummaryText();
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-rose-200 overflow-hidden">
              <div className="bg-[#0F172A] text-white px-5 py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                      Limpiar Ventas · Confirmación {clearStep} de 3
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Borrado protegido en Firebase · Presupuestos y activaciones se conservan
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setClearModalOpen(false);
                    setClearStep(1);
                  }}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 px-5 pt-3.5 bg-slate-50">
                {[1, 2, 3].map((stepNum) => (
                  <div
                    key={stepNum}
                    className={`h-1.5 rounded-full transition-colors ${
                      clearStep >= stepNum ? 'bg-[#E11D48]' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              <div className="p-5 space-y-4">
                {clearStep === 1 && (
                  <>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-extrabold text-slate-950 mb-1">
                          1. ¿Qué tienda deseas limpiar?
                        </label>
                        <select
                          value={clearStoreId}
                          onChange={(e) => setClearStoreId(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-950 cursor-pointer"
                        >
                          <option value="ALL">
                            {isFilterActive(leaderFilter)
                              ? `Todas las tiendas de ${activeLeaderTitle} (${visibleStores.length})`
                              : `Todas las tiendas visibles (${visibleStores.length})`}
                          </option>
                          {visibleStores.map((st) => (
                            <option key={st.id} value={st.id}>
                              [{st.canal}] {config.storeNames?.[st.id] || st.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-slate-950 mb-1.5">
                          2. ¿Qué fecha(s) de {activeMonthName} {config.year} deseas limpiar?
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'single', label: 'Un solo día' },
                            { id: 'range', label: 'Rango de días' },
                            { id: 'month', label: 'Todo el mes' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setClearDateMode(opt.id)}
                              className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                                clearDateMode === opt.id
                                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {clearDateMode === 'single' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Selecciona el día exacto:
                          </label>
                          <select
                            value={clearSingleDay}
                            onChange={(e) => setClearSingleDay(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-sky-50 border border-sky-200 rounded-xl text-xs sm:text-sm font-extrabold text-slate-950 cursor-pointer"
                          >
                            {Array.from({ length: daysCount }, (_, i) => {
                              const d = i + 1;
                              const m = getDayMetadata(
                                d,
                                config.year,
                                config.monthNum,
                                config.holidays,
                                eventsMap
                              );
                              return (
                                <option key={d} value={d}>
                                  {m.dateStr} ({m.dayType})
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      )}

                      {clearDateMode === 'range' && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Desde el día:
                            </label>
                            <select
                              value={clearRangeStart}
                              onChange={(e) => setClearRangeStart(Number(e.target.value))}
                              className="w-full px-2.5 py-2 bg-sky-50 border border-sky-200 rounded-xl text-xs font-extrabold text-slate-950 cursor-pointer"
                            >
                              {Array.from({ length: daysCount }, (_, i) => (
                                <option key={i + 1} value={i + 1}>
                                  Día {String(i + 1).padStart(2, '0')} {activeMonthShort}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Hasta el día:
                            </label>
                            <select
                              value={clearRangeEnd}
                              onChange={(e) => setClearRangeEnd(Number(e.target.value))}
                              className="w-full px-2.5 py-2 bg-sky-50 border border-sky-200 rounded-xl text-xs font-extrabold text-slate-950 cursor-pointer"
                            >
                              {Array.from({ length: daysCount }, (_, i) => (
                                <option key={i + 1} value={i + 1}>
                                  Día {String(i + 1).padStart(2, '0')} {activeMonthShort}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
                      <strong>Paso 1 de 3:</strong> Se dejarán en cero las ventas, unidades, facturas, tráfico y base LY de <strong>{storeTxt}</strong> en <strong>{dateTxt}</strong>. Los presupuestos y activaciones no se borran.
                    </div>
                  </>
                )}

                {clearStep === 2 && (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs sm:text-sm text-slate-900">
                    <div className="font-extrabold text-[#E11D48] flex items-center gap-1.5 uppercase">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Segunda verificación (2 de 3)</span>
                    </div>
                    <p>
                      Verifica que realmente quieres borrar las ventas registradas en:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 font-bold text-slate-950">
                      <li>Alcance: {storeTxt}</li>
                      <li>Fechas: {dateTxt}</li>
                    </ul>
                    <p className="text-xs text-slate-700 pt-1">
                      Este cambio se sincronizará de inmediato con Firebase en todos los dispositivos.
                    </p>
                  </div>
                )}

                {clearStep === 3 && (
                  <div className="p-4 rounded-xl bg-rose-600 text-white space-y-2 text-xs sm:text-sm shadow-inner">
                    <div className="font-black flex items-center gap-1.5 uppercase tracking-wide">
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                      <span>Confirmación final irreversible (3 de 3)</span>
                    </div>
                    <p className="leading-relaxed">
                      Al pulsar el botón rojo abajo se borrarán definitivamente las ventas de{' '}
                      <strong className="underline">{storeTxt}</strong> correspondientes a{' '}
                      <strong className="underline">{dateTxt}</strong>.
                    </p>
                    <p className="text-xs text-rose-100">
                      Si tienes dudas, pulsa Cancelar y no se modificará ningún dato.
                    </p>
                  </div>
                )}
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (clearStep > 1) {
                      setClearStep((s) => s - 1);
                    } else {
                      setClearModalOpen(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  {clearStep > 1 ? '← Volver' : 'Cancelar'}
                </button>

                <div className="flex items-center gap-2">
                  {clearStep > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setClearModalOpen(false);
                        setClearStep(1);
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-950 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}

                  {clearStep === 1 && (
                    <button
                      type="button"
                      onClick={() => setClearStep(2)}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#0F172A] hover:bg-slate-800 text-white cursor-pointer"
                    >
                      Continuar (1 de 3) →
                    </button>
                  )}

                  {clearStep === 2 && (
                    <button
                      type="button"
                      onClick={() => setClearStep(3)}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                    >
                      Sí, pasar a confirmación final (2 de 3) →
                    </button>
                  )}

                  {clearStep === 3 && (
                    <button
                      type="button"
                      onClick={handleExecuteClearSales}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-[#E11D48] hover:bg-rose-800 text-white shadow-md cursor-pointer"
                    >
                      BORRAR DEFINITIVAMENTE (3 de 3)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
