import React from 'react';
import { Zap } from 'lucide-react';
import {
  fmtMillions,
  fmtThousandsK,
  fmtPct,
  fmtDec,
} from '../../data';
import { getSignedTextColor } from '../../utils/chartHelpers';
import ExportImageButton from './ExportImageButton';
import { useDashboard } from '../../context/DashboardContext';

export default function ActivationComparisonCard() {
  const {
    analytics,
    dateRangeLabel,
    activeScopeLabel,
  } = useDashboard();

    const { con, sin, deltas } = analytics.activationComparison;
    return (
      <div
        data-export-card="1"
        className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="bg-slate-900 text-white px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span>ACTIVACIONES VS. BASE ({dateRangeLabel})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] sm:text-[11px] text-slate-300 font-semibold">
              Prom. diario · {activeScopeLabel}
            </span>
            <ExportImageButton
              filename={`activaciones-vs-base-${activeScopeLabel}`}
              variant="dark"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-xs">
          <div className="p-3 bg-teal-50/40 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-teal-900 uppercase">
                CON ACTIVACIONES
              </span>
              <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white font-extrabold text-[10px]">
                {con.dias} días
              </span>
            </div>
            <div className="text-base sm:text-lg font-black text-slate-950">
              {fmtMillions(con.ventaDiaria, 2)}{' '}
              <span className="text-[11px] font-semibold text-slate-600">/ día</span>
            </div>
            <div className="grid grid-cols-4 gap-1 pt-1 text-[11px]">
              <div>
                <span className="block text-slate-500">Cumpl.</span>
                <strong className="text-slate-950">{fmtPct(con.compliance, 1)}</strong>
              </div>
              <div>
                <span className="block text-slate-500">Conv.</span>
                <strong className="text-slate-950">
                  {con.traffic > 0 ? fmtPct(con.conversion, 1) : 'N/A'}
                </strong>
              </div>
              <div>
                <span className="block text-slate-500">APF</span>
                <strong className="text-slate-950">{fmtDec(con.apf, 2)}</strong>
              </div>
              <div>
                <span className="block text-slate-500">PPF</span>
                <strong className="text-slate-950">{fmtThousandsK(con.ppf)}</strong>
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50/70 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-slate-800 uppercase">
                SIN ACTIVACIONES (BASE)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-700 text-white font-extrabold text-[10px]">
                {sin.dias} días
              </span>
            </div>
            <div className="text-base sm:text-lg font-black text-slate-950">
              {fmtMillions(sin.ventaDiaria, 2)}{' '}
              <span className="text-[11px] font-semibold text-slate-600">/ día</span>
            </div>
            <div className="grid grid-cols-4 gap-1 pt-1 text-[11px]">
              <div>
                <span className="block text-slate-500">Cumpl.</span>
                <strong className="text-slate-950">{fmtPct(sin.compliance, 1)}</strong>
              </div>
              <div>
                <span className="block text-slate-500">Conv.</span>
                <strong className="text-slate-950">
                  {sin.traffic > 0 ? fmtPct(sin.conversion, 1) : 'N/A'}
                </strong>
              </div>
              <div>
                <span className="block text-slate-500">APF</span>
                <strong className="text-slate-950">{fmtDec(sin.apf, 2)}</strong>
              </div>
              <div>
                <span className="block text-slate-500">PPF</span>
                <strong className="text-slate-950">{fmtThousandsK(sin.ppf)}</strong>
              </div>
            </div>
          </div>

          <div className="p-3 bg-white space-y-1.5">
            <div className="font-extrabold text-slate-950 uppercase">
              IMPACTO ACTIVACIÓN VS. BASE
            </div>
            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Venta prom. diaria:</span>
                <strong
                  className={
                    deltas.ventaDiariaPct !== null
                      ? getSignedTextColor(deltas.ventaDiariaPct)
                      : 'text-slate-950'
                  }
                >
                  {deltas.ventaDiariaPct !== null
                    ? fmtPct(deltas.ventaDiariaPct, 1, true)
                    : 'N/A'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Cumplimiento Ppto:</span>
                <strong
                  className={
                    deltas.compliancePts !== null
                      ? getSignedTextColor(deltas.compliancePts)
                      : 'text-slate-950'
                  }
                >
                  {deltas.compliancePts !== null
                    ? `${deltas.compliancePts > 0 ? '+' : ''}${fmtDec(
                        deltas.compliancePts,
                        1
                      )} pp`
                    : 'N/A'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Conversión (sensor):</span>
                <strong
                  className={
                    deltas.conversionPts !== null
                      ? getSignedTextColor(deltas.conversionPts)
                      : 'text-slate-950'
                  }
                >
                  {deltas.conversionPts !== null
                    ? `${deltas.conversionPts > 0 ? '+' : ''}${fmtDec(
                        deltas.conversionPts,
                        1
                      )} pp`
                    : 'N/A'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">APF / PPF:</span>
                <strong className="text-slate-950">
                  <span
                    className={
                      deltas.apfPct !== null
                        ? getSignedTextColor(deltas.apfPct)
                        : 'text-slate-950'
                    }
                  >
                    {deltas.apfPct !== null ? fmtPct(deltas.apfPct, 1, true) : 'N/A'}
                  </span>
                  {' · '}
                  <span
                    className={
                      deltas.ppfPct !== null
                        ? getSignedTextColor(deltas.ppfPct)
                        : 'text-slate-950'
                    }
                  >
                    {deltas.ppfPct !== null ? fmtPct(deltas.ppfPct, 1, true) : 'N/A'}
                  </span>
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
}
