import React, { useState, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import {
  getShortLeaderName,
  getMaxValidConversion,
  isTrafficValidForConversion,
} from './data';

export function useChartReplay(startDay, endDay, stepMs = 380) {
  const safeStart = Math.max(1, Number(startDay) || 1);
  const safeEnd = Math.max(safeStart, Number(endDay) || safeStart);

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentDay, setCurrentDay] = useState(safeEnd);

  useEffect(() => {
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentDay(safeEnd);
  }, [safeStart, safeEnd]);

  useEffect(() => {
    if (!isPlaying) return;
    if (currentDay >= safeEnd) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setCurrentDay((d) => {
        const next = d + 1;
        if (next >= safeEnd) {
          setIsPlaying(false);
          return safeEnd;
        }
        return next;
      });
    }, stepMs);
    return () => clearTimeout(timer);
  }, [isPlaying, currentDay, safeEnd, stepMs]);

  const togglePlay = useCallback(() => {
    if (safeEnd <= safeStart) return;
    setIsPlaying((prev) => {
      if (prev) return false;
      setHasStarted(true);
      setCurrentDay((curr) => (curr >= safeEnd ? safeStart : curr));
      return true;
    });
  }, [safeStart, safeEnd]);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentDay(safeEnd);
  }, [safeEnd]);

  const isActive = isPlaying || (hasStarted && currentDay < safeEnd);
  const activeEndDay = isActive ? currentDay : safeEnd;

  return {
    isPlaying,
    isActive,
    currentDay,
    activeEndDay,
    canReplay: safeEnd > safeStart,
    togglePlay,
    reset,
  };
}

export function ChartReplayButton({
  replay,
  monthShort,
  endDay,
  label = 'Ver avance',
}) {
  if (!replay || !replay.canReplay) return null;

  return (
    <div data-export-ignore="1" className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={replay.togglePlay}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
          replay.isPlaying
            ? 'bg-[#0F172A] text-white shadow-xs'
            : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300'
        }`}
      >
        {replay.isPlaying ? (
          <>
            <Pause className="w-3 h-3" />
            <span>
              Día {String(replay.currentDay).padStart(2, '0')} {monthShort}
            </span>
          </>
        ) : (
          <>
            <Play className="w-3 h-3 fill-current" />
            <span>
              {replay.isActive
                ? `Seguir (${String(replay.currentDay).padStart(2, '0')} ${monthShort})`
                : label}
            </span>
          </>
        )}
      </button>

      {replay.isActive && (
        <button
          type="button"
          onClick={replay.reset}
          title={`Volver al cierre (Día ${endDay})`}
          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

export function maskDailySeries(series, activeEndDay, valueKeys = []) {
  return (series || []).map((row) => {
    const dayNum = Number(row.day);
    if (dayNum <= activeEndDay) return row;
    const masked = { ...row };
    valueKeys.forEach((k) => {
      masked[k] = null;
    });
    return masked;
  });
}

export function computeFixedMaxDomain(series, valueKeys = [], padFactor = 1.12) {
  let minVal = 0;
  let maxVal = 0;
  (series || []).forEach((row) => {
    valueKeys.forEach((k) => {
      const n = Number(row?.[k]);
      if (Number.isFinite(n)) {
        if (n > maxVal) maxVal = n;
        if (n < minVal) minVal = n;
      }
    });
  });
  if (minVal === 0 && maxVal <= 0) return [0, 10];
  const lo = minVal < 0 ? Math.floor(minVal * padFactor) : 0;
  const hi = maxVal > 0 ? Math.ceil(maxVal * padFactor) : 0;
  return [lo, hi];
}

export function computeRankingReplayData({
  visibleStores,
  recordsStores,
  config,
  dailyAll,
  startDay,
  activeEndDay,
  fullEndDay,
  rankingIndicator,
  isMobile,
  isReplayActive,
  groupByLeader = false,
}) {
  const isSignedMetric =
    rankingIndicator === 'debt' || rankingIndicator === 'varSalesYoY';

  const calcEntities = (endLimit) => {
    const startIdx = Math.max(0, (Number(startDay) || 1) - 1);
    const endIdx = Math.max(startIdx, (Number(endLimit) || 1) - 1);

    const calcValue = (agg) => {
      if (rankingIndicator === 'sales') {
        return Number((agg.sales / 1_000_000).toFixed(1));
      }
      if (rankingIndicator === 'compliance') {
        return agg.ppto > 0 ? Number(((agg.sales / agg.ppto) * 100).toFixed(1)) : 0;
      }
      if (rankingIndicator === 'varSalesYoY') {
        const compSales = agg.comparableSales !== undefined ? agg.comparableSales : agg.sales;
        return agg.salesLY > 0
          ? Number((((compSales - agg.salesLY) / agg.salesLY) * 100).toFixed(1))
          : null;
      }
      if (rankingIndicator === 'conversion') {
        return agg.sensorTraffic > 0
          ? Number(((agg.sensorTickets / agg.sensorTraffic) * 100).toFixed(1))
          : 0;
      }
      if (rankingIndicator === 'apf') {
        return agg.tickets > 0 ? Number((agg.units / agg.tickets).toFixed(2)) : 0;
      }
      if (rankingIndicator === 'ppf') {
        return agg.tickets > 0
          ? Number((agg.sales / agg.tickets / 1000).toFixed(0))
          : 0;
      }
      if (rankingIndicator === 'ppa') {
        return agg.units > 0
          ? Number((agg.sales / agg.units / 1000).toFixed(0))
          : 0;
      }
      if (rankingIndicator === 'debt') {
        return Number(((agg.sales - agg.ppto) / 1_000_000).toFixed(1));
      }
      return 0;
    };

    if (groupByLeader) {
      const leaderBuckets = {};
      (visibleStores || []).forEach((st) => {
        const leaderName = config?.storeLeaders?.[st.id] || st.leader || 'Sin Líder';
        if (!leaderBuckets[leaderName]) {
          leaderBuckets[leaderName] = {
            id: leaderName,
            name: getShortLeaderName(leaderName),
            ppto: 0,
            sales: 0,
            comparableSales: 0,
            units: 0,
            tickets: 0,
            salesLY: 0,
            sensorTickets: 0,
            sensorTraffic: 0,
          };
        }
        const b = leaderBuckets[leaderName];
        const rows = recordsStores?.[st.id] || [];
        let stSales = 0;
        let stSalesLY = 0;
        for (let idx = startIdx; idx <= endIdx; idx++) {
          if (dailyAll?.[idx] && !dailyAll[idx].matchesFilter) continue;
          const r = rows[idx];
          if (!r) continue;
          const rSales = Number(r.sales) || 0;
          const rSalesLY = Number(r.salesLY) || 0;
          const rTickets = Number(r.tickets) || 0;
          const rTraffic = Number(r.traffic) || 0;
          b.ppto += Number(r.ppto) || 0;
          b.sales += rSales;
          b.units += Number(r.units) || 0;
          b.tickets += rTickets;
          b.salesLY += rSalesLY;
          stSales += rSales;
          stSalesLY += rSalesLY;
          if (isTrafficValidForConversion(rTickets, rTraffic, getMaxValidConversion(config))) {
            b.sensorTickets += rTickets;
            b.sensorTraffic += rTraffic;
          }
        }
        if (stSalesLY > 0) {
          b.comparableSales += stSales;
        }
      });

      return Object.values(leaderBuckets)
        .map((b) => ({
          id: b.id,
          name: b.name,
          valor: calcValue(b),
        }))
        .filter((item) => item.valor !== null)
        .sort((a, b) => b.valor - a.valor);
    }

    const maxValidConv = getMaxValidConversion(config);
    return (visibleStores || [])
      .map((st) => {
        const rows = recordsStores?.[st.id] || [];
        const agg = {
          ppto: 0,
          sales: 0,
          units: 0,
          tickets: 0,
          salesLY: 0,
          sensorTickets: 0,
          sensorTraffic: 0,
        };
        for (let idx = startIdx; idx <= endIdx; idx++) {
          if (dailyAll?.[idx] && !dailyAll[idx].matchesFilter) continue;
          const r = rows[idx];
          if (!r) continue;
          const rTickets = Number(r.tickets) || 0;
          const rTraffic = Number(r.traffic) || 0;
          agg.ppto += Number(r.ppto) || 0;
          agg.sales += Number(r.sales) || 0;
          agg.units += Number(r.units) || 0;
          agg.tickets += rTickets;
          agg.salesLY += Number(r.salesLY) || 0;
          if (isTrafficValidForConversion(rTickets, rTraffic, maxValidConv)) {
            agg.sensorTickets += rTickets;
            agg.sensorTraffic += rTraffic;
          }
        }
        const fullLabel = config?.storeNames?.[st.id] || st.name || st.id;
        return {
          id: st.id,
          name: isMobile ? st.id : fullLabel.slice(0, 26),
          valor: calcValue(agg),
        };
      })
      .filter((item) => item.valor !== null)
      .sort((a, b) => b.valor - a.valor);
  };

  const rows = calcEntities(activeEndDay);
  const domainSource = isReplayActive ? calcEntities(fullEndDay) : rows;
  const vals = domainSource.map((r) => Number(r.valor) || 0);

  let domain;
  if (isSignedMetric) {
    const minV = Math.min(0, ...vals);
    const maxV = Math.max(0, ...vals);
    const span = Math.max(maxV - minV, rankingIndicator === 'debt' ? 8 : 20);
    domain = [
      minV < 0 ? Math.floor(minV - span * 0.38) : 0,
      maxV > 0 ? Math.ceil(maxV + span * 0.35) : Math.ceil(span * 0.4),
    ];
  } else {
    const maxV = Math.max(0, ...vals);
    domain = [0, maxV > 0 ? Math.ceil(maxV * 1.18) : 10];
  }

  return { rows, domain, isSignedMetric };
}
