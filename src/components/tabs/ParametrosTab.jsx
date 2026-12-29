import React, { useState } from 'react';
import {
  Save,
  Calendar,
  Plus,
  Trash2,
  Zap,
  Phone,
  UserCheck,
  Users,
  ChevronDown,
  Lock,
  Search,
  AlertTriangle,
} from 'lucide-react';
import {
  getWeekDefinitions,
  getMaxValidConversion,
} from '../../data';
import SortTh from '../../components/common/SortTh';
import { useDashboard } from '../../context/DashboardContext';

export default function ParametrosTab() {
  const [showLeaderPhones, setShowLeaderPhones] = useState(false);
  const {
    analytics,
    activeCatalogStores,
    daysCount,
    activeMonthName,
    activeMonthShort,
    activeMonthHolidaysList,
    allLeadersList,
    monthUniqueEvents,
    eventSuggestions,
    handleApplyWeeklyActivation,
    handleResetRangeToBase,
    handleSelectWeekShortcut,
    handleAddStore,
    handleRemoveStore,
    handleUpdateStoreCanal,
    handleUpdateStoreLeader,
    handleUpdateStoreName,
    handleUpdateStorePhone,
    handleUpdateLeaderPhone,
    handleCommitStoreCodeRename,
    handleSaveAllParams,
    paramsFilteredStores,
    paramsCalendarSort,
    config,
    setConfig,
    eventsMap,
    setEventsMap,
    localPinDraft,
    setLocalPinDraft,
    newStoreCanal,
    setNewStoreCanal,
    newStoreLeader,
    setNewStoreLeader,
    newStoreCode,
    setNewStoreCode,
    newStoreName,
    setNewStoreName,
    newStorePhone,
    setNewStorePhone,
    codeDrafts,
    setCodeDrafts,
    hasUnsavedParams,
    setHasUnsavedParams,
    paramsStoreSearch,
    setParamsStoreSearch,
    paramsLeaderFilter,
    setParamsLeaderFilter,
    weeklyEventText,
    setWeeklyEventText,
    weekStartDay,
    setWeekStartDay,
    weekEndDay,
    setWeekEndDay,
    isAdminUnlocked,
    requireAdmin,
  } = useDashboard();

  return (
    <>
          <div className="space-y-5 sm:space-y-6">
            <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-4 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-lg font-extrabold uppercase">
                  PARÁMETROS NACIONALES · PIN, TIENDAS ({activeCatalogStores.length}), WHATSAPP Y ACTIVACIONES
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                  Administra el PIN de seguridad, contactos de WhatsApp, líderes por tienda y activaciones semanales con festivos de Colombia.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {!isAdminUnlocked && (
                  <button
                    type="button"
                    onClick={() => requireAdmin(() => {})}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Desbloquear con PIN</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveAllParams}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-white shadow-md transition-all cursor-pointer ${
                    hasUnsavedParams
                      ? 'bg-emerald-600 hover:bg-emerald-700 ring-2 ring-emerald-300'
                      : 'bg-[#0284C7] hover:bg-sky-700'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {hasUnsavedParams ? 'Guardar cambios pendientes' : 'Guardar cambios'}
                  </span>
                </button>
              </div>
            </div>

            {!isAdminUnlocked && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  🔒 Parámetros protegidos en Modo Consulta. Pulsa "Desbloquear con PIN" para editar tiendas, líderes, PIN o activaciones.
                </span>
                <button
                  type="button"
                  onClick={() => requireAdmin(() => {})}
                  className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold cursor-pointer"
                >
                  Ingresar PIN
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
              {/* COLUMNA IZQUIERDA: PIN, GERENCIA Y DIRECTORIO DE TIENDAS */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-xs sm:text-sm font-extrabold uppercase text-[#0F172A]">
                    Seguridad PIN, Gerencia y Maestro ({activeCatalogStores.length} tiendas)
                  </h3>
                  {hasUnsavedParams && (
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      Sin guardar
                    </span>
                  )}
                </div>

                {/* CONTACTO GERENCIA + PIN DE ADMINISTRADOR */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-emerald-900">
                    <UserCheck className="w-4 h-4 text-[#059669]" />
                    <span>Gerencia (WhatsApp) y PIN de Administrador</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Nombre Jefe
                      </label>
                      <input
                        type="text"
                        readOnly={!isAdminUnlocked}
                        value={config.managerName ?? 'Clara'}
                        onChange={(e) => {
                          if (!isAdminUnlocked) return;
                          setConfig({ ...config, managerName: e.target.value });
                          setHasUnsavedParams(true);
                        }}
                        placeholder="Ej. Clara"
                        className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-bold text-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        WhatsApp Jefe
                      </label>
                      <input
                        type="tel"
                        readOnly={!isAdminUnlocked}
                        value={config.managerPhone || ''}
                        onChange={(e) => {
                          if (!isAdminUnlocked) return;
                          setConfig({ ...config, managerPhone: e.target.value });
                          setHasUnsavedParams(true);
                        }}
                        placeholder="Ej. 3001234567"
                        className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-bold text-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Cambiar PIN Admin (guardado local)
                      </label>
                      <input
                        type="password"
                        readOnly={!isAdminUnlocked}
                        value={isAdminUnlocked ? localPinDraft : '••••'}
                        onChange={(e) => {
                          if (!isAdminUnlocked) return;
                          setLocalPinDraft(e.target.value);
                          setHasUnsavedParams(true);
                        }}
                        placeholder="Nuevo PIN local (opcional)"
                        className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-black tracking-widest text-slate-950"
                      />
                    </div>
                  </div>
                </div>

                {/* CONTACTOS WHATSAPP JEFES DE ZONA */}
                <div className="rounded-xl bg-teal-50/55 border border-teal-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowLeaderPhones((v) => !v)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-teal-100/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-teal-900">
                      <Users className="w-4 h-4 text-[#0D9488]" />
                      <span>WhatsApp Jefes de Zona ({allLeadersList.length})</span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-teal-700 transition-transform ${
                        showLeaderPhones ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {showLeaderPhones && (
                    <div className="px-3.5 pb-3.5 pt-1 space-y-2 border-t border-teal-200/70 max-h-[260px] overflow-y-auto">
                      <p className="text-[11px] text-slate-600">
                        Guarda el número de cada jefe de zona para abrir su chat directamente al enviar su resumen ejecutivo.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {allLeadersList.map((ld) => (
                          <div
                            key={ld}
                            className="bg-white rounded-lg border border-teal-200/80 p-2 space-y-1"
                          >
                            <div
                              className="text-[11px] font-extrabold text-slate-900 truncate"
                              title={ld}
                            >
                              {ld}
                            </div>
                            <div className="relative">
                              <Phone className="w-3 h-3 text-teal-700 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="tel"
                                readOnly={!isAdminUnlocked}
                                value={config.leaderPhones?.[ld] || ''}
                                onChange={(e) =>
                                  handleUpdateLeaderPhone(ld, e.target.value)
                                }
                                placeholder="Ej. 3001234567"
                                className="w-full pl-6 pr-2 py-1 bg-teal-50/40 border border-teal-200 rounded-md font-bold text-[11px] text-slate-950"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* VALIDACIÓN DE TRÁFICO: CONVERSIÓN MÁXIMA REAL JUSTIFICADA */}
                <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-rose-900">
                      <AlertTriangle className="w-4 h-4 text-[#E11D48]" />
                      <span>Validación de Tráfico · Conversión Máxima Real</span>
                    </div>
                    {analytics?.excludedTrafficCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#E11D48] text-white text-[10px] font-extrabold">
                        {analytics.excludedTrafficCount} dato(s) &gt; {getMaxValidConversion(config)}% excluidos
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                        ✓ Sin tráfico atípico
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Conversión máxima real (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="100"
                        readOnly={!isAdminUnlocked}
                        value={config.maxValidConversion ?? 30}
                        onChange={(e) => {
                          if (!isAdminUnlocked) return;
                          const val = Number(e.target.value);
                          setConfig({
                            ...config,
                            maxValidConversion: Number.isFinite(val) && val > 0 ? val : 30,
                          });
                          setHasUnsavedParams(true);
                        }}
                        className="w-full px-3 py-2 bg-white border border-rose-300 rounded-lg text-xs font-black text-slate-950"
                      />
                    </div>
                    <p className="sm:col-span-8 text-[11px] text-slate-700 leading-snug">
                      Si el tráfico cargado en una tienda/día arroja una conversión superior a{' '}
                      <strong>{getMaxValidConversion(config)}%</strong>, se resalta el tráfico en{' '}
                      <strong className="text-[#E11D48]">rojo para validar</strong> y se{' '}
                      <strong>excluye automáticamente</strong> del cálculo de Conversión y Venta Perdida para no distorsionar los indicadores.
                    </p>
                  </div>
                </div>

                {/* FORMULARIO PARA AGREGAR NUEVA TIENDA */}
                <form
                  onSubmit={handleAddStore}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                >
                  <div className="text-xs font-extrabold uppercase text-[#0F172A]">
                    + Agregar Nueva Tienda al Maestro Nacional
                  </div>
                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Canal
                      </label>
                      <select
                        disabled={!isAdminUnlocked}
                        value={newStoreCanal}
                        onChange={(e) => setNewStoreCanal(e.target.value)}
                        className="w-full px-2 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                      >
                        <option value="Q">Q (Cia 1)</option>
                        <option value="QST">QST (Cia 1)</option>
                        <option value="FQ">FQ (Cia 2)</option>
                        <option value="FT">FT (Cia 2)</option>
                      </select>
                    </div>
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Código
                      </label>
                      <input
                        type="text"
                        readOnly={!isAdminUnlocked}
                        value={newStoreCode}
                        onChange={(e) => setNewStoreCode(e.target.value)}
                        placeholder="Ej. N10, Q160"
                        className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold uppercase text-slate-950"
                      />
                    </div>
                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Líder / Coordinador
                      </label>
                      <input
                        type="text"
                        list="lideres-sugeridos-nacional"
                        readOnly={!isAdminUnlocked}
                        value={newStoreLeader}
                        onChange={(e) => setNewStoreLeader(e.target.value)}
                        placeholder="Nombre del líder..."
                        className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                      />
                    </div>
                    <div className="col-span-6 sm:col-span-6">
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        Nombre Tienda
                      </label>
                      <input
                        type="text"
                        readOnly={!isAdminUnlocked}
                        value={newStoreName}
                        onChange={(e) => setNewStoreName(e.target.value)}
                        placeholder="Ej. Q160 - Bogotá - CC..."
                        className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                      />
                    </div>
                    <div className="col-span-6 sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-950 mb-1">
                        WhatsApp
                      </label>
                      <input
                        type="tel"
                        readOnly={!isAdminUnlocked}
                        value={newStorePhone}
                        onChange={(e) => setNewStorePhone(e.target.value)}
                        placeholder="300..."
                        className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-950"
                      />
                    </div>
                    <div className="col-span-12 sm:col-span-3">
                      <button
                        type="submit"
                        className="w-full px-3 py-2 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  </div>
                </form>

                <datalist id="lideres-sugeridos-nacional">
                  {allLeadersList.map((ld) => (
                    <option key={ld} value={ld} />
                  ))}
                </datalist>

                {/* BUSCADOR Y FILTRO DE LÍDER PARA EDITAR TODAS LAS TIENDAS */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={paramsStoreSearch}
                        onChange={(e) => setParamsStoreSearch(e.target.value)}
                        placeholder="Buscar tienda (código o ciudad)..."
                        className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-950"
                      />
                    </div>
                    <select
                      value={paramsLeaderFilter}
                      onChange={(e) => setParamsLeaderFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      <option value="ALL">
                        Todos los líderes ({activeCatalogStores.length} tiendas)
                      </option>
                      {allLeadersList.map((ld) => (
                        <option key={ld} value={ld}>
                          {ld}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-slate-700 px-1">
                    <span>Mostrando {paramsFilteredStores.length} tienda(s)</span>
                    <span className="hidden sm:inline">Canal · Código · Nombre · Líder · WA</span>
                  </div>

                  <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                    {paramsFilteredStores.map((st, idx) => {
                      const codeInputVal =
                        codeDrafts[st.id] !== undefined ? codeDrafts[st.id] : st.id;
                      const phoneVal =
                        config.storePhones?.[st.id] !== undefined
                          ? config.storePhones[st.id]
                          : st.phone || '';
                      return (
                        <div
                          key={st.id}
                          className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200 space-y-1.5"
                        >
                          <div className="grid grid-cols-12 gap-1.5 items-center">
                            <div className="col-span-3 sm:col-span-2">
                              <select
                                disabled={!isAdminUnlocked}
                                value={config.storeCanals?.[st.id] || st.canal}
                                onChange={(e) =>
                                  handleUpdateStoreCanal(st.id, e.target.value)
                                }
                                className="w-full px-1 py-1 bg-sky-50 border border-sky-200 rounded-lg font-bold text-xs text-slate-950"
                              >
                                <option value="Q">Q</option>
                                <option value="QST">QST</option>
                                <option value="FQ">FQ</option>
                                <option value="FT">FT</option>
                              </select>
                            </div>

                            <div className="col-span-4 sm:col-span-3">
                              <input
                                type="text"
                                readOnly={!isAdminUnlocked}
                                value={codeInputVal}
                                onChange={(e) => {
                                  if (!isAdminUnlocked) return;
                                  setCodeDrafts((prev) => ({
                                    ...prev,
                                    [st.id]: e.target.value,
                                  }));
                                }}
                                onBlur={() => handleCommitStoreCodeRename(st.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleCommitStoreCodeRename(st.id);
                                  }
                                }}
                                title={`Tienda #${idx + 1}`}
                                className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg font-extrabold text-xs uppercase text-slate-950"
                              />
                            </div>

                            <div className="col-span-4 sm:col-span-6">
                              <input
                                type="text"
                                readOnly={!isAdminUnlocked}
                                value={config.storeNames[st.id] ?? st.name}
                                onChange={(e) =>
                                  handleUpdateStoreName(st.id, e.target.value)
                                }
                                placeholder="Nombre tienda"
                                className="w-full px-2 py-1 bg-sky-50 border border-sky-200 rounded-lg font-bold text-xs text-slate-950"
                              />
                            </div>

                            <div className="col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleRemoveStore(st.id)}
                                title={`Quitar ${st.id}`}
                                className="p-1 rounded-lg text-slate-500 hover:text-[#E11D48] hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-12 gap-1.5 items-center">
                            <div className="col-span-7">
                              <select
                                disabled={!isAdminUnlocked}
                                value={config.storeLeaders?.[st.id] || st.leader}
                                onChange={(e) =>
                                  handleUpdateStoreLeader(st.id, e.target.value)
                                }
                                className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800"
                              >
                                {allLeadersList.map((ld) => (
                                  <option key={ld} value={ld}>
                                    {ld}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="col-span-5 relative">
                              <Phone className="w-3 h-3 text-emerald-700 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="tel"
                                readOnly={!isAdminUnlocked}
                                value={phoneVal}
                                onChange={(e) =>
                                  handleUpdateStorePhone(st.id, e.target.value)
                                }
                                placeholder="WhatsApp..."
                                className="w-full pl-6 pr-2 py-1 bg-emerald-50/50 border border-emerald-200 rounded-lg font-bold text-[11px] text-slate-950"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveAllParams}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-[#0F172A] hover:bg-slate-800 text-white cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Guardar maestro nacional</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: CALENDARIO MANUAL DE ACTIVACIONES + FESTIVOS COLOMBIA */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                <div className="bg-slate-200/80 text-[#0F172A] px-4 py-2.5 font-extrabold text-xs uppercase flex items-center justify-between">
                  <span>
                    CALENDARIO MANUAL DE ACTIVACIONES ({activeMonthName} {config.year})
                  </span>
                  <span className="text-[11px] font-bold text-teal-800">
                    {monthUniqueEvents.activations.length} activación(es)
                  </span>
                </div>

                <div className="px-3.5 py-2 bg-amber-50/70 border-b border-amber-200 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-extrabold text-amber-950 uppercase inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-700" />
                    <span>Festivos Colombia ({activeMonthShort} {config.year}):</span>
                  </span>
                  {activeMonthHolidaysList.length > 0 ? (
                    activeMonthHolidaysList.map((h) => (
                      <span
                        key={h.day}
                        className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-bold"
                      >
                        {h.day} {activeMonthShort} · {h.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-700 font-semibold">
                      Sin festivos oficiales este mes
                    </span>
                  )}
                </div>

                <form
                  onSubmit={handleApplyWeeklyActivation}
                  className="p-3.5 bg-teal-50/50 border-b border-slate-200 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-extrabold uppercase text-teal-900 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      <span>Aplicar activación a una semana o rango</span>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {getWeekDefinitions(config.year, config.monthNum).map((w) => (
                        <button
                          key={w.week}
                          type="button"
                          onClick={() => handleSelectWeekShortcut(w)}
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold border cursor-pointer ${
                            Number(weekStartDay) === w.start && Number(weekEndDay) === w.end
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-slate-800 border-slate-300 hover:bg-teal-50'
                          }`}
                        >
                          S{w.week} ({w.start}-{w.end})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-12 sm:col-span-6">
                      <label className="block text-[10px] font-bold text-slate-800 mb-0.5">
                        Nombre de la activación de la semana
                      </label>
                      <input
                        type="text"
                        list="eventos-comerciales-sugeridos"
                        readOnly={!isAdminUnlocked}
                        value={weeklyEventText}
                        onChange={(e) => setWeeklyEventText(e.target.value)}
                        placeholder="Ej: 2x1 Jeans, Black Days..."
                        className="w-full px-2.5 py-1.5 bg-white border border-teal-300 rounded-lg text-xs font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-800 mb-0.5">
                        Desde día
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={daysCount}
                        readOnly={!isAdminUnlocked}
                        value={weekStartDay}
                        onChange={(e) => setWeekStartDay(Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center text-slate-950"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-800 mb-0.5">
                        Hasta día
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={daysCount}
                        readOnly={!isAdminUnlocked}
                        value={weekEndDay}
                        onChange={(e) => setWeekEndDay(Number(e.target.value))}
                        className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center text-slate-950"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2 flex gap-1">
                      <button
                        type="submit"
                        className="w-full py-1.5 px-2 rounded-lg bg-[#0D9488] hover:bg-teal-700 text-white font-extrabold text-xs cursor-pointer"
                      >
                        Aplicar
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-600">
                    <span>
                      Todo texto distinto a <strong>Día Regular / Fin de Semana / Festivo</strong> cuenta como <strong>Activación</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={handleResetRangeToBase}
                      className="text-slate-700 hover:text-rose-700 font-bold underline cursor-pointer"
                    >
                      Quitar activación del rango
                    </button>
                  </div>
                </form>

                <datalist id="eventos-comerciales-sugeridos">
                  {eventSuggestions.map((ev) => (
                    <option key={ev} value={ev} />
                  ))}
                </datalist>

                <div className="overflow-y-auto max-h-[560px]">
                  <table className="w-full text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-100 font-bold text-slate-950 border-b border-slate-200 z-10">
                      <tr>
                        <SortTh label="Día" sortKey="day" sortCfg={paramsCalendarSort.sortCfg} onSort={paramsCalendarSort.toggleSort} align="center" />
                        <SortTh label="Día de la semana" sortKey="dayType" sortCfg={paramsCalendarSort.sortCfg} onSort={paramsCalendarSort.toggleSort} align="left" />
                        <SortTh label="Activación / Evento (Manual)" sortKey="event" sortCfg={paramsCalendarSort.sortCfg} onSort={paramsCalendarSort.toggleSort} align="left" />
                        <th className="py-2 px-2 text-center">Clasif.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {paramsCalendarSort.sortedRows.map((d) => (
                        <tr
                          key={d.day}
                          className={
                            d.isHoliday
                              ? 'bg-amber-50/55'
                              : d.hasActivation
                              ? 'bg-teal-50/35'
                              : 'bg-white'
                          }
                        >
                          <td className="py-1.5 px-2 text-center font-bold text-slate-950 whitespace-nowrap">
                            {d.shortLabel}
                          </td>
                          <td className="py-1.5 px-2 whitespace-nowrap">
                            {d.isHoliday ? (
                              <div className="leading-tight">
                                <span className="inline-block px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 font-extrabold text-[10.5px]">
                                  {d.dayType}
                                </span>
                                {d.holidayName && (
                                  <div className="text-[10px] text-amber-900 font-semibold mt-0.5">
                                    {d.holidayName}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="font-semibold text-slate-900">
                                {d.dayType}
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              list="eventos-comerciales-sugeridos"
                              readOnly={!isAdminUnlocked}
                              value={
                                eventsMap[d.day] !== undefined
                                  ? eventsMap[d.day]
                                  : d.event
                              }
                              onChange={(e) => {
                                if (!isAdminUnlocked) return;
                                setEventsMap({
                                  ...eventsMap,
                                  [d.day]: e.target.value,
                                });
                                setHasUnsavedParams(true);
                              }}
                              placeholder="Escribe la activación o deja base..."
                              className="w-full px-2.5 py-1 bg-white border border-sky-200 focus:border-teal-600 focus:ring-1 focus:ring-teal-600 rounded font-semibold text-slate-950 focus:outline-none"
                            />
                          </td>
                          <td className="py-1.5 px-2 text-center whitespace-nowrap">
                            {d.hasActivation ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-extrabold">
                                Activación
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                                Base
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
    </>
  );
}
