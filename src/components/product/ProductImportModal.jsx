import React, { useState, useRef } from 'react';
import {
  X,
  FileSpreadsheet,
  Upload,
  ClipboardPaste,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Store,
  Sparkles,
} from 'lucide-react';
import {
  parseProductReportFromText,
  parseProductReportFromXlsxBuffer,
} from '../../engine/productEngine';
import { fmtMillions, fmtInt } from '../../data';

export default function ProductImportModal({
  isOpen,
  onClose,
  catalogStores = [],
  storeNames = {},
  activeMonthLabel = '',
  existingStoresCount = 0,
  onSaveDataset,
}) {
  const [inputMode, setInputMode] = useState('file'); // 'file' | 'paste'
  const [mergeMode, setMergeMode] = useState('replace'); // 'replace' | 'merge'
  const [pasteText, setPasteText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [lastFileBuffer, setLastFileBuffer] = useState(null);
  const [fallbackStoreId, setFallbackStoreId] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsStorePick, setNeedsStorePick] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const resetState = () => {
    setPasteText('');
    setSelectedFileName('');
    setLastFileBuffer(null);
    setFallbackStoreId('');
    setPreview(null);
    setErrorMsg('');
    setNeedsStorePick(false);
  };

  const handleClose = () => {
    if (saving) return;
    resetState();
    onClose();
  };

  const runParseBuffer = async (buffer, fileName, storeIdOverride = '') => {
    setParsing(true);
    setErrorMsg('');
    setPreview(null);
    try {
      const res = await parseProductReportFromXlsxBuffer(
        buffer,
        catalogStores,
        storeNames,
        {
          fallbackStoreId: storeIdOverride || null,
          sourceName: fileName,
        }
      );
      if (!res.ok) {
        setNeedsStorePick(Boolean(res.needsStoreSelection));
        setErrorMsg(res.error || 'No se pudo leer el archivo.');
      } else {
        setNeedsStorePick(false);
        setPreview(res);
      }
    } catch (err) {
      setErrorMsg(
        `No se pudo procesar el archivo Excel (${err?.message || 'formato no compatible'}).`
      );
    } finally {
      setParsing(false);
    }
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    const buffer = await file.arrayBuffer();
    setLastFileBuffer(buffer);
    await runParseBuffer(buffer, file.name, fallbackStoreId);
    e.target.value = '';
  };

  const handleParsePaste = () => {
    setErrorMsg('');
    setPreview(null);
    const res = parseProductReportFromText(pasteText, catalogStores, storeNames, {
      fallbackStoreId: fallbackStoreId || null,
      sourceName: 'Pegado desde Excel',
    });
    if (!res.ok) {
      setNeedsStorePick(Boolean(res.needsStoreSelection));
      setErrorMsg(res.error || 'No se pudo interpretar el texto pegado.');
    } else {
      setNeedsStorePick(false);
      setPreview(res);
    }
  };

  const handleFallbackStoreChange = async (newStoreId) => {
    setFallbackStoreId(newStoreId);
    if (!newStoreId) return;
    if (inputMode === 'file' && lastFileBuffer) {
      await runParseBuffer(lastFileBuffer, selectedFileName, newStoreId);
    } else if (inputMode === 'paste' && pasteText.trim()) {
      const res = parseProductReportFromText(pasteText, catalogStores, storeNames, {
        fallbackStoreId: newStoreId,
        sourceName: 'Pegado desde Excel',
      });
      if (res.ok) {
        setErrorMsg('');
        setNeedsStorePick(false);
        setPreview(res);
      }
    }
  };

  const handleConfirmSave = async () => {
    if (!preview?.ok || saving) return;
    setSaving(true);
    setErrorMsg('');
    try {
      const result = await onSaveDataset(preview.storesData, preview.meta, mergeMode);
      if (result?.ok) {
        resetState();
        onClose();
      } else {
        setErrorMsg(result?.error || 'No se pudo guardar en la nube.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-4 sm:px-6 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-teal-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Cargar Informe de Producto e Inventario
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                Periodo activo: {activeMonthLabel} · Independiente de tus KPIs Comerciales
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {/* Selector de método: Subir Excel vs Pegar desde Excel */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setInputMode('file');
                setPreview(null);
                setErrorMsg('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                inputMode === 'file'
                  ? 'bg-white text-[#0F172A] shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-4 h-4 text-[#0D9488]" />
              <span>Subir archivo Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode('paste');
                setPreview(null);
                setErrorMsg('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                inputMode === 'paste'
                  ? 'bg-white text-[#0F172A] shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardPaste className="w-4 h-4 text-[#4F46E5]" />
              <span>Pegar desde Excel (Ctrl+V)</span>
            </button>
          </div>

          {/* Nota informativa */}
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-xs text-slate-800 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold text-slate-950">
                Lectura inteligente automática:
              </span>{' '}
              Reconoce la tabla dinámica nacional tal como sale del sistema (
              <span className="font-bold">
                C.O., Género, Línea, Referencia, Venta, Presupuesto, Rentabilidad, Política de Stock y Stock
              </span>
              ), ignora las filas de subtotales para no duplicar y asigna el{' '}
              <span className="font-bold">clima de cada tienda</span> automáticamente. También
              está listo para leer columna de <span className="font-bold">Talla</span> cuando la
              incluyas.
            </div>
          </div>

          {/* Modo reemplazar vs combinar (si ya existen datos) */}
          {existingStoresCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
              <span className="font-extrabold text-slate-700">Al guardar:</span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-slate-900">
                <input
                  type="radio"
                  name="prodMergeMode"
                  checked={mergeMode === 'replace'}
                  onChange={() => setMergeMode('replace')}
                  className="accent-[#0D9488]"
                />
                <span>Reemplazar todo el informe del mes</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold text-slate-900 ml-2">
                <input
                  type="radio"
                  name="prodMergeMode"
                  checked={mergeMode === 'merge'}
                  onChange={() => setMergeMode('merge')}
                  className="accent-[#0D9488]"
                />
                <span>Combinar (actualizar solo tiendas del archivo)</span>
              </label>
            </div>
          )}

          {/* ÁREA DE CARGA: ARCHIVO O PEGAR */}
          {inputMode === 'file' ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-[#0D9488] hover:bg-teal-50/30 rounded-2xl p-6 text-center cursor-pointer transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelected}
                className="hidden"
              />
              {parsing ? (
                <div className="flex flex-col items-center gap-2 py-2">
                  <Loader2 className="w-8 h-8 text-[#0D9488] animate-spin" />
                  <p className="font-extrabold text-slate-900">
                    Analizando archivo Excel ({selectedFileName})...
                  </p>
                  <p className="text-xs text-slate-500">
                    Agrupando tiendas, líneas, rotación y clima...
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center">
                    <Upload className="w-6 h-6 text-[#0D9488]" />
                  </div>
                  <p className="font-extrabold text-slate-950 text-sm">
                    {selectedFileName
                      ? `Archivo cargado: ${selectedFileName} (clic para cambiar)`
                      : 'Toca aquí para elegir tu archivo Excel (.xlsx)'}
                  </p>
                  <p className="text-xs text-slate-500 max-w-md">
                    Sube directamente el informe nacional o de una tienda. Se procesa en tu
                    dispositivo en segundos y se guarda liviano en la nube.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                rows={7}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Copia en Excel desde los encabezados (C.O., Genero., LINEA QST, Referencia 2, Desc. Linea...) y pega aquí con Ctrl+V..."
                className="w-full rounded-xl border border-slate-300 p-3 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleParsePaste}
                  disabled={!pasteText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  <span>Validar datos pegados</span>
                </button>
              </div>
            </div>
          )}

          {/* Selector de tienda destino si el archivo es de 1 sola tienda sin columna C.O. */}
          {needsStorePick && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-amber-950 text-xs">
                <Store className="w-4 h-4 text-amber-700" />
                <span>Este archivo es de una sola tienda (sin columna C.O.)</span>
              </div>
              <p className="text-xs text-amber-900">
                Elige a qué tienda del catálogo corresponde este inventario:
              </p>
              <select
                value={fallbackStoreId}
                onChange={(e) => handleFallbackStoreChange(e.target.value)}
                className="w-full rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">-- Selecciona la tienda destino --</option>
                {catalogStores.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.id} · {storeNames[st.id] || st.name} ({st.leader})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Error */}
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-900">
              <AlertTriangle className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Vista previa validada */}
          {preview?.ok && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-[#059669]" />
                  <span>¡Informe listo para cargar!</span>
                </div>
                {preview.meta.hasTallas && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-100 text-indigo-900 border border-indigo-200">
                    ✓ Incluye detalle por Tallas
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white rounded-xl p-2.5 border border-emerald-200">
                  <div className="text-[10px] font-extrabold uppercase text-slate-500">
                    Tiendas reconocidas
                  </div>
                  <div className="text-lg font-black text-slate-950">
                    {fmtInt(preview.meta.matchedStoresCount)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {fmtInt(preview.meta.totalRows)} filas de producto
                  </div>
                </div>
                <div className="bg-white rounded-xl p-2.5 border border-emerald-200">
                  <div className="text-[10px] font-extrabold uppercase text-slate-500">
                    Venta total leída
                  </div>
                  <div className="text-lg font-black text-[#059669]">
                    {fmtMillions(preview.meta.totalSales)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Ppto: {fmtMillions(preview.meta.totalPpto)}
                  </div>
                </div>
                <div className="bg-white rounded-xl p-2.5 border border-emerald-200">
                  <div className="text-[10px] font-extrabold uppercase text-slate-500">
                    Stock total
                  </div>
                  <div className="text-lg font-black text-slate-950">
                    {fmtInt(preview.meta.totalStock)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Política: {fmtInt(preview.meta.totalPolicyStock)} unds
                  </div>
                </div>
                <div className="bg-white rounded-xl p-2.5 border border-emerald-200">
                  <div className="text-[10px] font-extrabold uppercase text-slate-500">
                    Limpieza automática
                  </div>
                  <div className="text-lg font-black text-[#0284C7]">
                    {fmtInt(preview.meta.skippedTotals)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    subtotales omitidos
                  </div>
                </div>
              </div>

              {preview.meta.unmatchedCount > 0 && (
                <div className="bg-white/90 rounded-xl p-3 border border-amber-200 text-xs">
                  <div className="font-extrabold text-amber-900 mb-1">
                    {preview.meta.unmatchedCount} centro(s) de operación no están en el catálogo de
                    tiendas y se omitieron:
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-0.5 text-[11px] text-slate-700">
                    {preview.meta.unmatchedLabels.map((u) => (
                      <div key={u.label} className="flex justify-between gap-2">
                        <span className="truncate font-semibold">{u.label}</span>
                        <span className="shrink-0 text-slate-500">
                          Venta: {fmtMillions(u.sales)} · Stock: {fmtInt(u.stock)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmSave}
            disabled={!preview?.ok || saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-[#0D9488] hover:bg-teal-700 disabled:opacity-40 shadow-sm cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Guardando en la nube...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Guardar y actualizar Análisis de Producto</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
