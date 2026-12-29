import React from 'react';
import {
  Download,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  getDayMetadata,
  fmtCOP,
  fmtInt,
} from '../../data';
import { useDashboard } from '../../context/DashboardContext';

export default function BulkImportModal() {
  const {
    activeCatalogStores,
    daysCount,
    activeMonthName,
    visibleStores,
    dailyReportPreview,
    trafficReportPreview,
    pivotBudgetPreview,
    bulkPreview,
    handleDownloadBulkTemplate,
    handleApplyBulkUpload,
    config,
    eventsMap,
    bulkModalOpen,
    setBulkModalOpen,
    bulkField,
    setBulkField,
    bulkRawText,
    setBulkRawText,
    bulkMode,
    setBulkMode,
    bulkTargetDay,
    setBulkTargetDay,
    bulkDailyIncludeLY,
    setBulkDailyIncludeLY,
    bulkDailyIncludePpto,
    setBulkDailyIncludePpto,
    bulkTrafficIncludeSales,
    setBulkTrafficIncludeSales,
  } = useDashboard();

  return (
    <>
      {/* MODAL DE CARGUE MASIVO DESDE EXCEL (4 MODOS NACIONALES) */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                  Cargue Masivo Nacional (Excel) · {activeMonthName} {config.year} ({daysCount} días)
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Actualiza en segundos las {activeCatalogStores.length} tiendas/cuentas del país: Ventas Diarias, Tráfico Masivo (2025/2026) o Tabla Dinámica de Presupuesto.
                </p>
              </div>
              <button
                onClick={() => setBulkModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* SELECTOR DE 4 MODOS */}
            <div className="px-5 pt-3.5 pb-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
              {[
                { id: 'daily_report', label: '1. Ventas Diario (Excel)' },
                { id: 'traffic_report', label: '2. Tráfico Masivo (Entradas)' },
                { id: 'pivot_budget', label: '3. Ppto Nacional (Tabla Dinámica)' },
                { id: 'matrix', label: `4. Matriz Mensual (1-${daysCount})` },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setBulkMode(m.id);
                    setBulkRawText('');
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    bulkMode === m.id
                      ? 'bg-[#0D9488] text-white shadow-xs'
                      : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* MODO 1: INFORME DE VENTAS DIARIO */}
              {bulkMode === 'daily_report' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-teal-50/50 border border-teal-200 rounded-xl p-3.5">
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-extrabold text-slate-950 mb-1">
                        ¿A qué día de {activeMonthName} {config.year} corresponde?
                      </label>
                      <select
                        value={bulkTargetDay}
                        onChange={(e) => setBulkTargetDay(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-teal-300 rounded-lg text-xs sm:text-sm font-extrabold text-slate-950 cursor-pointer"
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

                    <div className="sm:col-span-8 flex flex-col gap-1.5 text-xs font-semibold text-slate-900">
                      <div className="text-[11px] font-extrabold text-teal-900 uppercase">
                        Carga automática: Venta + Unidades + Facturas (24 cols Power BI / Sucursal Principal / Camila)
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bulkDailyIncludeLY}
                          onChange={(e) => setBulkDailyIncludeLY(e.target.checked)}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span>
                          Incluir <strong>Año Anterior (Venta LY, Unidades LY y Facturas LY)</strong>
                        </span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bulkDailyIncludePpto}
                          onChange={(e) => setBulkDailyIncludePpto(e.target.checked)}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span>
                          Sobrescribir también <strong>Ppto del día</strong> con la columna del informe
                        </span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      Copia (Ctrl + C) de tu Informe de ventas diario y pega aquí (Ctrl + V):
                    </label>
                    <textarea
                      rows={6}
                      value={bulkRawText}
                      onChange={(e) => setBulkRawText(e.target.value)}
                      placeholder={`Q039 - Cali - Cc Unico 2\t...\nFQ93 - Sogamoso - Boyacá\t...`}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>

                  {bulkRawText.trim().length > 0 && dailyReportPreview && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs space-y-3 ${
                        dailyReportPreview.ok
                          ? 'bg-emerald-50/70 border-emerald-200 text-slate-950'
                          : 'bg-rose-50 border-rose-200 text-[#E11D48]'
                      }`}
                    >
                      {dailyReportPreview.ok ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-extrabold text-[#059669] flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {dailyReportPreview.matchedRows.length} tiendas reconocidas para el{' '}
                                {String(bulkTargetDay).padStart(2, '0')}/
                                {String(config.monthNum).padStart(2, '0')}/{config.year}
                              </span>
                            </div>
                            <div className="text-[11px] font-extrabold text-slate-950">
                              Venta: {fmtCOP(dailyReportPreview.totals.sales)} · Unds:{' '}
                              {fmtInt(dailyReportPreview.totals.units)} · Fact:{' '}
                              {fmtInt(dailyReportPreview.totals.tickets)}
                            </div>
                          </div>

                          <div className="overflow-x-auto max-h-48 rounded-lg border border-emerald-200 bg-white">
                            <table className="w-full text-[11px] border-collapse">
                              <thead className="sticky top-0 bg-slate-100 text-slate-950 font-extrabold border-b border-slate-200">
                                <tr>
                                  <th className="py-1.5 px-2 text-left">Tienda</th>
                                  <th className="py-1.5 px-2 text-right">Venta</th>
                                  <th className="py-1.5 px-2 text-right">Unds</th>
                                  <th className="py-1.5 px-2 text-right">Fact.</th>
                                  {bulkDailyIncludeLY && (
                                    <th className="py-1.5 px-2 text-right">Venta LY</th>
                                  )}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {dailyReportPreview.matchedRows.slice(0, 60).map((row) => (
                                  <tr key={row.storeId}>
                                    <td className="py-1 px-2 font-bold text-slate-950 whitespace-nowrap">
                                      {row.storeName}
                                    </td>
                                    <td
                                      className={`py-1 px-2 text-right font-extrabold whitespace-nowrap ${
                                        row.sales < 0 ? 'text-[#E11D48]' : 'text-slate-950'
                                      }`}
                                    >
                                      {fmtCOP(row.sales)}
                                    </td>
                                    <td className="py-1 px-2 text-right text-slate-950">
                                      {fmtInt(row.units)}
                                    </td>
                                    <td className="py-1 px-2 text-right text-slate-950">
                                      {fmtInt(row.tickets)}
                                    </td>
                                    {bulkDailyIncludeLY && (
                                      <td className="py-1 px-2 text-right text-slate-700 whitespace-nowrap">
                                        {fmtCOP(row.salesLY)}
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {dailyReportPreview.unmatchedLabels?.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px]">
                              <strong>Omitidas / No emparejadas ({dailyReportPreview.unmatchedLabels.length}):</strong>{' '}
                              {dailyReportPreview.unmatchedLabels.slice(0, 12).join(', ')}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="font-bold">{dailyReportPreview.error}</div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* MODO 2: TRÁFICO MASIVO (SOPORTA 2026 ACTUAL Y 2025 LY POR FECHA) */}
              {bulkMode === 'traffic_report' && (
                <>
                  <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 space-y-2 text-xs text-slate-900">
                    <div className="font-extrabold text-slate-950 uppercase">
                      Cargue Masivo de Tráfico (1 día o varios días · {config.year} y LY {config.year - 1})
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      Copia directamente las columnas de tu reporte: <strong>Fecha · Tienda · Codigo Tienda · Entradas · Venta · Facturas · Articulos</strong>. La app lee la columna <strong>Fecha</strong> y guarda automáticamente en <strong>{config.year}</strong> (Actual) o en <strong>{config.year - 1}</strong> (Tráfico LY) dentro de <strong>{activeMonthName} {config.year}</strong>.
                    </p>
                    <label className="inline-flex items-center gap-2 font-bold text-slate-950 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={bulkTrafficIncludeSales}
                        onChange={(e) => setBulkTrafficIncludeSales(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>
                        Actualizar también <strong>Venta, Facturas y Artículos</strong> desde este mismo archivo de tráfico (por defecto solo carga <strong>Entradas</strong> para no pisar tu informe oficial de ventas).
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      Pega aquí tu tabla de tráfico (Ctrl + V):
                    </label>
                    <textarea
                      rows={6}
                      value={bulkRawText}
                      onChange={(e) => setBulkRawText(e.target.value)}
                      placeholder={`Fecha\tTienda\tCodigo Tienda\tEntradas\tVenta\tFacturas\tArticulos\n20/12/2026\tQ039 - Cali - Cc Unico 2\tQ039\t5648\t118329252\t706\t1497`}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>

                  {bulkRawText.trim().length > 0 && trafficReportPreview && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs space-y-3 ${
                        trafficReportPreview.ok
                          ? 'bg-emerald-50/70 border-emerald-200 text-slate-950'
                          : 'bg-rose-50 border-rose-200 text-[#E11D48]'
                      }`}
                    >
                      {trafficReportPreview.ok ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-extrabold text-[#059669] flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {trafficReportPreview.matchedRows.length} registros ·{' '}
                                {trafficReportPreview.storesUpdatedCount} tiendas · Día(s):{' '}
                                {trafficReportPreview.daysDetected.join(', ')}
                              </span>
                            </div>
                            <div className="text-[11px] font-extrabold text-slate-950 flex flex-wrap gap-2">
                              {trafficReportPreview.countCurrent > 0 && (
                                <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-950">
                                  {config.year}: {fmtInt(trafficReportPreview.totalEntradas)} entr.
                                </span>
                              )}
                              {trafficReportPreview.countLY > 0 && (
                                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-950">
                                  LY {config.year - 1}: {fmtInt(trafficReportPreview.totalEntradasLY)} entr.
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="overflow-x-auto max-h-48 rounded-lg border border-emerald-200 bg-white">
                            <table className="w-full text-[11px] border-collapse">
                              <thead className="sticky top-0 bg-slate-100 text-slate-950 font-extrabold border-b border-slate-200">
                                <tr>
                                  <th className="py-1.5 px-2 text-center">Fecha</th>
                                  <th className="py-1.5 px-2 text-left">Tienda</th>
                                  <th className="py-1.5 px-2 text-right">Entradas</th>
                                  {bulkTrafficIncludeSales && (
                                    <>
                                      <th className="py-1.5 px-2 text-right">Venta</th>
                                      <th className="py-1.5 px-2 text-right">Fact.</th>
                                      <th className="py-1.5 px-2 text-right">Unds</th>
                                    </>
                                  )}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {trafficReportPreview.matchedRows.slice(0, 60).map((r, i) => (
                                  <tr key={`${r.storeId}-${r.day}-${r.year}-${i}`}>
                                    <td className="py-1 px-2 text-center font-bold text-slate-700 whitespace-nowrap">
                                      {r.dateStr}
                                      {r.isLY && (
                                        <span className="ml-1 px-1 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[9px] font-extrabold">
                                          LY
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-1 px-2 font-bold text-slate-950 whitespace-nowrap">
                                      {r.storeName}
                                    </td>
                                    <td
                                      className={`py-1 px-2 text-right font-extrabold ${
                                        r.isLY ? 'text-indigo-700' : 'text-[#0D9488]'
                                      }`}
                                    >
                                      {fmtInt(r.traffic)}
                                    </td>
                                    {bulkTrafficIncludeSales && (
                                      <>
                                        <td className="py-1 px-2 text-right whitespace-nowrap">
                                          {fmtCOP(r.sales)}
                                        </td>
                                        <td className="py-1 px-2 text-right">{fmtInt(r.tickets)}</td>
                                        <td className="py-1 px-2 text-right">{fmtInt(r.units)}</td>
                                      </>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {trafficReportPreview.unmatchedLabels?.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px]">
                              <strong>Omitidas (carpas / móviles / no catalogadas — {trafficReportPreview.unmatchedLabels.length}):</strong>{' '}
                              {trafficReportPreview.unmatchedLabels.slice(0, 10).join(', ')}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="font-bold">{trafficReportPreview.error}</div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* MODO 3: PRESUPUESTO NACIONAL DESDE TABLA DINÁMICA */}
              {bulkMode === 'pivot_budget' && (
                <>
                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5 space-y-1.5 text-xs text-slate-900">
                    <div className="font-extrabold text-indigo-950 uppercase">
                      Cargue Directo de Tabla Dinámica Nacional (Ppto + Líderes + Cia)
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      Copia toda tu tabla dinámica de Excel (<strong>Lider · cia · co · Desc C.O. · 2026-12-01 ... 2026-12-31</strong>) sin borrar los subtotales. La app ignora automáticamente <em>Total 1</em>, <em>Total 2</em> y <em>Total general</em>, actualiza los líderes/tiendas y carga los {daysCount} días de presupuesto de una sola vez.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      Pega aquí tu tabla dinámica completa (Ctrl + V):
                    </label>
                    <textarea
                      rows={6}
                      value={bulkRawText}
                      onChange={(e) => setBulkRawText(e.target.value)}
                      placeholder={`Lider\tcia\tco\tDesc C.O.\t2026-12-01\t2026-12-02...\nFLOREZ PEÑA FREDY FABIAN\t1\t129\tQ129-Bogota-cc plaza de las americas\t$ 5.862.670...`}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {bulkRawText.trim().length > 0 && pivotBudgetPreview && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs space-y-2.5 ${
                        pivotBudgetPreview.ok
                          ? 'bg-emerald-50/70 border-emerald-200 text-slate-950'
                          : 'bg-rose-50 border-rose-200 text-[#E11D48]'
                      }`}
                    >
                      {pivotBudgetPreview.ok ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-extrabold text-[#059669] flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {pivotBudgetPreview.parsedStores.length} tiendas ·{' '}
                                {pivotBudgetPreview.leadersCount} líderes ·{' '}
                                {pivotBudgetPreview.daysDetected} días detectados
                              </span>
                            </div>
                            <div className="font-black text-slate-950">
                              Total Ppto Mes: {fmtCOP(pivotBudgetPreview.totalBudget)}
                            </div>
                          </div>
                          {pivotBudgetPreview.newStoresCount > 0 && (
                            <div className="text-[11px] font-bold text-indigo-900">
                              Se agregarán {pivotBudgetPreview.newStoresCount} tienda(s) nueva(s) automáticamente al maestro.
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="font-bold">{pivotBudgetPreview.error}</div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* MODO 4: MATRIZ MENSUAL */}
              {bulkMode === 'matrix' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-950 mb-1">
                        ¿Qué base mensual vas a cargar para {activeMonthName} {config.year}?
                      </label>
                      <select
                        value={bulkField}
                        onChange={(e) => setBulkField(e.target.value)}
                        className="w-full px-3 py-2 bg-sky-50 border border-sky-200 rounded-lg text-xs sm:text-sm font-extrabold text-slate-950"
                      >
                        <option value="ppto">1. Presupuesto Diario del Mes ($)</option>
                        <option value="sales">2. Ventas 2026 ($)</option>
                        <option value="units">3. Unidades 2026 (#)</option>
                        <option value="tickets">4. Facturas 2026 (#)</option>
                        <option value="traffic">5. Tráfico 2026 (#)</option>
                        <option value="salesLY">6. Venta Año Pasado LY ($)</option>
                        <option value="unitsLY">7. Unidades Año Pasado LY (#)</option>
                        <option value="ticketsLY">8. Facturas Año Pasado LY (#)</option>
                        <option value="trafficLY">9. Tráfico Año Pasado LY (#)</option>
                      </select>
                    </div>

                    <div className="flex justify-start sm:justify-end">
                      <button
                        type="button"
                        onClick={handleDownloadBulkTemplate}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-950 border border-slate-300 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar Plantilla ({visibleStores.length} tiendas)</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-950 mb-1">
                      Pega aquí las celdas copiadas desde Excel (Ctrl + V):
                    </label>
                    <textarea
                      rows={6}
                      value={bulkRawText}
                      onChange={(e) => setBulkRawText(e.target.value)}
                      placeholder={`Q129\t5862670\t1879569...\nFQ043\t6557795\t6976530...`}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                    />
                  </div>

                  {bulkRawText.trim().length > 0 && bulkPreview && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs ${
                        bulkPreview.ok
                          ? 'bg-emerald-50 border-emerald-200 text-slate-950'
                          : 'bg-rose-50 border-rose-200 text-[#E11D48]'
                      }`}
                    >
                      {bulkPreview.ok ? (
                        <div className="space-y-1.5">
                          <div className="font-extrabold text-[#059669] flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              Lectura exitosa: {bulkPreview.matchedStores.length} tiendas reconocidas
                            </span>
                          </div>
                          <div className="font-semibold text-slate-950">
                            Total acumulado detectado:{' '}
                            <strong>
                              {['ppto', 'sales', 'salesLY'].includes(bulkField)
                                ? fmtCOP(bulkPreview.totalAmount)
                                : fmtInt(bulkPreview.totalAmount)}
                            </strong>
                          </div>
                        </div>
                      ) : (
                        <div className="font-bold">{bulkPreview.error}</div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  bulkMode === 'daily_report'
                    ? !dailyReportPreview?.ok
                    : bulkMode === 'traffic_report'
                    ? !trafficReportPreview?.ok
                    : bulkMode === 'pivot_budget'
                    ? !pivotBudgetPreview?.ok
                    : !bulkPreview?.ok
                }
                onClick={handleApplyBulkUpload}
                className="px-4 py-2 text-xs font-extrabold text-white bg-[#0D9488] hover:bg-teal-700 disabled:opacity-40 rounded-xl shadow-xs cursor-pointer"
              >
                {bulkMode === 'daily_report'
                  ? `Cargar Ventas del ${String(bulkTargetDay).padStart(
                      2,
                      '0'
                    )}/${String(config.monthNum).padStart(2, '0')}/${config.year}`
                  : bulkMode === 'traffic_report'
                  ? `Cargar Tráfico (${trafficReportPreview?.storesUpdatedCount || 0} tiendas)`
                  : bulkMode === 'pivot_budget'
                  ? `Cargar Ppto Nacional (${pivotBudgetPreview?.parsedStores?.length || 0} tiendas)`
                  : `Aplicar a ${activeMonthName} ${config.year}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
