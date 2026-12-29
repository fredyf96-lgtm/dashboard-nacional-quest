import React, { useState } from 'react';
import { ImageDown, Check, Loader2, AlertCircle } from 'lucide-react';
import { exportElementAsPng } from '../../utils/exportImage';

/**
 * Botón reutilizable para descargar cualquier gráfica o cuadro de análisis como PNG.
 * Se oculta automáticamente de la imagen capturada gracias a data-export-ignore="1".
 */
export default function ExportImageButton({
  filename = 'analisis',
  targetRef = null,
  variant = 'light',
  label = 'PNG',
  title = 'Descargar este análisis como imagen PNG',
  backgroundColor = '#FFFFFF',
  className = '',
}) {
  const [status, setStatus] = useState('idle'); // idle | busy | done | error

  const handleExport = async (e) => {
    e.stopPropagation();
    if (status === 'busy') return;

    const targetEl =
      targetRef?.current || e.currentTarget.closest('[data-export-card]');

    if (!targetEl) {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2200);
      return;
    }

    setStatus('busy');
    try {
      await exportElementAsPng(targetEl, filename, { backgroundColor });
      setStatus('done');
      setTimeout(() => setStatus('idle'), 2000);
    } catch (err) {
      console.error('Error al exportar imagen PNG:', err);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2600);
    }
  };

  const baseTone =
    variant === 'dark'
      ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-600/80'
      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300';

  const statusTone =
    status === 'done'
      ? 'bg-[#059669] hover:bg-[#059669] text-white border-[#059669]'
      : status === 'error'
      ? 'bg-[#E11D48] hover:bg-[#E11D48] text-white border-[#E11D48]'
      : baseTone;

  return (
    <button
      type="button"
      data-export-ignore="1"
      onClick={handleExport}
      disabled={status === 'busy'}
      title={title}
      aria-label={title}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-extrabold transition-colors cursor-pointer shrink-0 disabled:opacity-70 ${statusTone} ${className}`}
    >
      {status === 'busy' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : status === 'done' ? (
        <Check className="w-3.5 h-3.5" />
      ) : status === 'error' ? (
        <AlertCircle className="w-3.5 h-3.5" />
      ) : (
        <ImageDown className="w-3.5 h-3.5" />
      )}
      <span className="hidden sm:inline">
        {status === 'busy'
          ? 'Creando...'
          : status === 'done'
          ? 'Descargado'
          : status === 'error'
          ? 'Reintentar'
          : label}
      </span>
    </button>
  );
}
