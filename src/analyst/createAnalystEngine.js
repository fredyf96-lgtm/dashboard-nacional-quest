import {
  fmtCOP,
  fmtMillions,
  fmtThousandsK,
  fmtPct,
  fmtDec,
  fmtInt,
  getDayMetadata,
  getShortLeaderName,
  getMaxValidConversion,
  isTrafficValidForConversion,
} from '../data';
import { KPI_COACH_CONFIG } from './coachBank';

/**
 * Motor puro de análisis y generación de reportes del Coach Comercial.
 * Desacoplado de React para facilitar pruebas unitarias y mantenimiento.
 */
export function createAnalystEngine({
  analytics,
  config,
  records = null,
  eventsMap = {},
  dateRangeLabel,
  activeScopeLabel,
  activeMonthName,
  effectiveStartDay,
  effectiveCutoffDay,
  daysCount,
  selectedStoreId = '',
  prevYear,
  remainingDays,
  scopedStores,
}) {
  // ==========================================================================
  // RESUMEN DE LÍDERES EN EL ALCANCE ACTUAL (PARA VISTA NACIONAL)
  // ==========================================================================

  const getLeaderSummaries = () => {
    const map = {};
    scopedStores.forEach((st) => {
      const ld = st.leader || 'Sin Líder';
      if (!map[ld]) {
        map[ld] = {
          leader: ld,
          shortName: getShortLeaderName(ld),
          storesCount: 0,
          ppto: 0,
          sales: 0,
          salesLY: 0,
          units: 0,
          tickets: 0,
          sensorTickets: 0,
          sensorTraffic: 0,
          impactNet: 0,
        };
      }
      const b = map[ld];
      b.storesCount += 1;
      b.ppto += st.ppto || 0;
      b.sales += st.sales || 0;
      b.salesLY += st.salesLY || 0;
      b.units += st.units || 0;
      b.tickets += st.tickets || 0;
      if ((st.sTraffic || 0) > 0) {
        b.sensorTickets += st.sTickets || 0;
        b.sensorTraffic += st.sTraffic || 0;
      }
      b.impactNet += st.impactNet || 0;
    });

    return Object.values(map).map((b) => ({
      ...b,
      compliance: b.ppto > 0 ? (b.sales / b.ppto) * 100 : 0,
      debt: b.sales - b.ppto,
      apf: b.tickets > 0 ? b.units / b.tickets : 0,
      ppf: b.tickets > 0 ? b.sales / b.tickets : 0,
      conversion: b.sensorTraffic > 0 ? (b.sensorTickets / b.sensorTraffic) * 100 : null,
      varYoY: b.salesLY > 0 ? ((b.sales - b.salesLY) / b.salesLY) * 100 : null,
    }));
  };

  // ==========================================================================
  // SERIE DIARIA PARA NARRACIÓN HISTÓRICA (NACIONAL / LÍDER / TIENDA)
  // ==========================================================================

  const getDailySeriesForStory = (storeId = null) => {
    if (!storeId) {
      return {
        label: activeScopeLabel,
        hasSensor: analytics.hasTrafficScope,
        series: analytics.dailyAll || [],
        storeObj: null,
      };
    }

    const st = analytics.allStoresMetrics.find((s) => s.id === storeId);
    const storeRows = records?.stores?.[storeId];
    if (!st) {
      return {
        label: activeScopeLabel,
        hasSensor: analytics.hasTrafficScope,
        series: analytics.dailyAll || [],
        storeObj: null,
      };
    }

    if (!Array.isArray(storeRows)) {
      return {
        label: st.name,
        hasSensor: st.hasSensor || st.sTraffic > 0,
        series: [],
        storeObj: st,
        missingRecords: true,
      };
    }

    const maxValidConv = getMaxValidConversion(config);
    let anyTraffic = false;
    const built = Array.from({ length: daysCount }, (_, idx) => {
      const day = idx + 1;
      const meta = getDayMetadata(
        day,
        config.year,
        config.monthNum,
        config.holidays,
        eventsMap || {}
      );
      const r = storeRows[idx] || {
        ppto: 0,
        sales: 0,
        units: 0,
        tickets: 0,
        traffic: 0,
        salesLY: 0,
      };
      const ppto = Number(r.ppto) || 0;
      const sales = Number(r.sales) || 0;
      const units = Number(r.units) || 0;
      const tickets = Number(r.tickets) || 0;
      const traffic = Number(r.traffic) || 0;
      const salesLY = Number(r.salesLY) || 0;

      const validTraffic = isTrafficValidForConversion(tickets, traffic, maxValidConv);
      if (validTraffic) anyTraffic = true;
      const sensorTickets = validTraffic ? tickets : 0;
      const sensorTraffic = validTraffic ? traffic : 0;

      return {
        ...meta,
        ppto,
        sales,
        units,
        tickets,
        traffic,
        salesLY,
        sensorTickets,
        sensorTraffic,
        complianceDay: ppto > 0 ? (sales / ppto) * 100 : 0,
        debtDay: sales - ppto,
        conversion: sensorTraffic > 0 ? (sensorTickets / sensorTraffic) * 100 : 0,
        apf: tickets > 0 ? units / tickets : 0,
        ppf: tickets > 0 ? sales / tickets : 0,
        hasData: sales !== 0 || tickets !== 0,
      };
    });

    return {
      label: st.name,
      hasSensor: anyTraffic || st.hasSensor,
      series: built,
      storeObj: st,
    };
  };

  const summarizeStoryDays = (daysArr, hasSensor) => {
    const ppto = daysArr.reduce((a, d) => a + (Number(d.ppto) || 0), 0);
    const sales = daysArr.reduce((a, d) => a + (Number(d.sales) || 0), 0);
    const units = daysArr.reduce((a, d) => a + (Number(d.units) || 0), 0);
    const tickets = daysArr.reduce((a, d) => a + (Number(d.tickets) || 0), 0);
    const sTickets = daysArr.reduce((a, d) => a + (Number(d.sensorTickets) || 0), 0);
    const sTraffic = daysArr.reduce((a, d) => a + (Number(d.sensorTraffic) || 0), 0);
    const salesLY = daysArr.reduce((a, d) => a + (Number(d.salesLY) || 0), 0);

    const compliance = ppto > 0 ? (sales / ppto) * 100 : 0;
    const debt = sales - ppto;
    const apf = tickets > 0 ? units / tickets : 0;
    const ppf = tickets > 0 ? sales / tickets : 0;
    const conv = hasSensor && sTraffic > 0 ? (sTickets / sTraffic) * 100 : 0;
    const varYoY = salesLY > 0 ? ((sales - salesLY) / salesLY) * 100 : null;

    return {
      count: daysArr.length,
      ppto,
      sales,
      units,
      tickets,
      sTraffic,
      salesLY,
      compliance,
      debt,
      apf,
      ppf,
      conv,
      varYoY,
    };
  };

  const buildHistoriaPromptOrResult = (mode = 'ask', storeId = null) => {
    if (mode === 'ask' && !storeId && scopedStores.length > 1) {
      return {
        title: `Historia del Mes · ${activeMonthName} ${config.year}`,
        lines: [
          `¡De una! Te cuento la película completa de *${activeMonthName}*: cómo arrancamos, en qué días y por qué indicadores nos movimos, qué pasó con las activaciones y qué se nos viene en los días restantes.`,
          `¿Quieres escuchar la historia de *${activeScopeLabel}* o prefieres una *tienda puntual*?`,
        ],
        actions: [
          {
            label: `Historia completa (${activeScopeLabel})`,
            type: 'show_historia_global',
            tone: 'primary',
          },
          {
            label: 'Elegir una tienda puntual',
            type: 'pick_store_menu',
            targetTopic: 'historia',
            tone: 'secondary',
          },
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const effectiveStoreId =
      storeId || (scopedStores.length === 1 ? scopedStores[0].id : null);
    const { label, hasSensor, series, missingRecords } =
      getDailySeriesForStory(effectiveStoreId);

    if (missingRecords) {
      return {
        title: `Historia de ${label}`,
        lines: [
          `Actualiza primero ` + '`src/App.jsx`' + ` para conectarme el detalle diario de cada tienda y narrarte día por día la historia de *${label}*.`,
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const daysWithSales = series.filter((d) => d.sales !== 0);
    if (daysWithSales.length === 0) {
      return {
        title: `Historia de ${activeMonthName} · ${label}`,
        lines: [
          `Todavía no hay ventas cargadas en *${activeMonthName}* para *${label}*. Apenas subas los primeros días desde *Cargue Masivo (Excel)*, te cuento cómo va la película del mes.`,
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const lastSalesDay = daysWithSales[daysWithSales.length - 1].day;
    const playedDays = series.filter((d) => d.day >= 1 && d.day <= lastSalesDay);
    const totalMonthPpto = series.reduce((a, d) => a + (Number(d.ppto) || 0), 0);
    const overall = summarizeStoryDays(playedDays, hasSensor);

    // 1. ARRANQUE
    const startCut = lastSalesDay >= 5 ? 5 : lastSalesDay;
    const startDays = playedDays.filter((d) => d.day <= startCut);
    const startStats = summarizeStoryDays(startDays, hasSensor);

    const arranqueAdj =
      startStats.compliance >= 105
        ? 'arrancamos volando'
        : startStats.compliance >= 98
        ? 'tuvimos un excelente arranque'
        : startStats.compliance >= 90
        ? 'tuvimos un arranque parejo, peleando el presupuesto'
        : 'nos costó calentar motores en el arranque';

    const startKpiTxt =
      hasSensor && startStats.sTraffic > 0
        ? `Conv. *${fmtPct(startStats.conv, 1)}*, APF *${fmtDec(
            startStats.apf,
            2
          )}* y PPF *${fmtCOP(startStats.ppf)}*`
        : `APF *${fmtDec(startStats.apf, 2)}* y PPF *${fmtCOP(startStats.ppf)}*`;

    const startLine = `En los primeros *${startDays.length} días* (del 1 al ${startCut} de ${activeMonthName}) ${arranqueAdj}, cumpliendo al *${fmtPct(
      startStats.compliance,
      1
    )}* con ventas de *${fmtMillions(startStats.sales, 1)}* (${
      startStats.debt >= 0 ? 'colchón' : 'deuda'
    } de *${fmtMillions(startStats.debt, 1, true)}*) y unos indicadores de ${startKpiTxt}.`;

    // 2. TRAMOS DE ACTIVACIÓN VS BASE
    const runs = [];
    playedDays.forEach((d) => {
      const evName = d.event || 'Día Regular';
      const lastRun = runs[runs.length - 1];
      if (lastRun && lastRun.event === evName) {
        lastRun.days.push(d);
        lastRun.endDay = d.day;
      } else {
        runs.push({
          event: evName,
          hasActivation: Boolean(d.hasActivation),
          startDay: d.day,
          endDay: d.day,
          days: [d],
        });
      }
    });

    const enrichedRuns = runs.map((r) => ({
      ...r,
      stats: summarizeStoryDays(r.days, hasSensor),
    }));

    const transitionLines = [];
    if (enrichedRuns.length >= 2) {
      let sharpestShift = null;
      for (let i = 1; i < enrichedRuns.length; i++) {
        const prev = enrichedRuns[i - 1];
        const curr = enrichedRuns[i];
        if (prev.stats.ppto <= 0 || curr.stats.ppto <= 0) continue;
        const deltaComp = curr.stats.compliance - prev.stats.compliance;
        const isActSwitch = prev.hasActivation !== curr.hasActivation;
        const weight = Math.abs(deltaComp) + (isActSwitch ? 12 : 0);
        if (!sharpestShift || weight > sharpestShift.weight) {
          sharpestShift = { prev, curr, deltaComp, weight };
        }
      }

      if (sharpestShift) {
        const { prev, curr, deltaComp } = sharpestShift;
        const prevRange =
          prev.startDay === prev.endDay
            ? `el día ${prev.startDay}`
            : `del día ${prev.startDay} al ${prev.endDay}`;
        const currRange =
          curr.startDay === curr.endDay
            ? `el día ${curr.startDay}`
            : `del día ${curr.startDay} al ${curr.endDay}`;
        const prevTag = prev.hasActivation
          ? `con la activación *${prev.event}*`
          : `sin activación (*${prev.event}*)`;
        const currTag = curr.hasActivation
          ? `cuando entró *${curr.event}*`
          : `cuando ya no tuvimos activación (*${curr.event}*)`;

        if (deltaComp < -2) {
          transitionLines.push(
            `Después vino un cambio clave en el ritmo: ${prevRange} ${prevTag} veníamos cumpliendo al *${fmtPct(
              prev.stats.compliance,
              1
            )}*, pero ${currRange} ${currTag} el cumplimiento se nos cayó al *${fmtPct(
              curr.stats.compliance,
              1
            )}* (${fmtDec(deltaComp, 1)} pp menos).`
          );
        } else if (deltaComp > 2) {
          transitionLines.push(
            `El impulso más claro se sintió entre tramos: ${prevRange} ${prevTag} estábamos en *${fmtPct(
              prev.stats.compliance,
              1
            )}*, y ${currRange} ${currTag} logramos acelerar hasta el *${fmtPct(
              curr.stats.compliance,
              1
            )}* (+${fmtDec(deltaComp, 1)} pp).`
          );
        }
      }
    }

    // 3. MEJOR DÍA, GOLPE MÁS FUERTE Y CAMBIO DE KPIs
    const scoredDays = daysWithSales.filter((d) => d.ppto > 0);
    const bestDay =
      scoredDays.length > 0
        ? [...scoredDays].sort((a, b) => b.complianceDay - a.complianceDay)[0]
        : daysWithSales[0];
    const worstDay =
      scoredDays.length > 1
        ? [...scoredDays].sort((a, b) => a.debtDay - b.debtDay)[0]
        : null;

    const kpiEventLines = [];
    if (bestDay) {
      kpiEventLines.push(
        `Nuestro punto más alto hasta ahora fue el *${bestDay.shortLabel} (${bestDay.dayType} · ${bestDay.event})*, donde facturamos *${fmtMillions(
          bestDay.sales,
          1
        )}* cumpliendo al *${fmtPct(bestDay.complianceDay, 1)}* (APF ${fmtDec(
          bestDay.apf,
          2
        )} · PPF ${fmtCOP(bestDay.ppf)}).`
      );
    }

    if (worstDay && worstDay.day !== bestDay?.day && worstDay.debtDay < 0) {
      const kpiGlitches = [];
      if (worstDay.apf > 0 && worstDay.apf < config.targetAPF) {
        kpiGlitches.push(`el APF bajó a *${fmtDec(worstDay.apf, 2)}*`);
      }
      if (worstDay.ppf > 0 && worstDay.ppf < config.targetPPF) {
        kpiGlitches.push(`el PPF se nos cayó a *${fmtCOP(worstDay.ppf)}*`);
      }
      if (
        hasSensor &&
        worstDay.sensorTraffic > 0 &&
        worstDay.conversion < config.targetConversion
      ) {
        kpiGlitches.push(`la Conversión bajó al *${fmtPct(worstDay.conversion, 1)}*`);
      }
      const glitchTxt =
        kpiGlitches.length > 0 ? ` —ese día ${kpiGlitches.join(' y ')}` : '';
      const yoyHitTxt =
        worstDay.salesLY > 0 && worstDay.sales < worstDay.salesLY
          ? `, llevándonos a decrecer *${fmtPct(
              ((worstDay.sales - worstDay.salesLY) / worstDay.salesLY) * 100,
              1,
              true
            )}* frente a ${prevYear}`
          : '';

      kpiEventLines.push(
        `Por otro lado, el golpe más fuerte fue el *${worstDay.shortLabel} (${worstDay.dayType} · ${worstDay.event})*, cerrando al *${fmtPct(
          worstDay.complianceDay,
          1
        )}* con una deuda de *${fmtMillions(
          worstDay.debtDay,
          1,
          true
        )}*${glitchTxt}${yoyHitTxt}.`
      );
    }

    if (lastSalesDay >= 8) {
      const recentDays = playedDays.slice(
        -Math.min(5, Math.floor(playedDays.length / 2))
      );
      const recentStats = summarizeStoryDays(recentDays, hasSensor);
      const changes = [];
      const diffApf = recentStats.apf - startStats.apf;
      const diffPpf = recentStats.ppf - startStats.ppf;

      if (Math.abs(diffApf) >= 0.08 && startStats.apf > 0) {
        changes.push(
          diffApf < 0
            ? `el *APF* nos aflojó de *${fmtDec(startStats.apf, 2)}* a *${fmtDec(
                recentStats.apf,
                2
              )}*`
            : `logramos levantar el *APF* de *${fmtDec(
                startStats.apf,
                2
              )}* a *${fmtDec(recentStats.apf, 2)}*`
        );
      }
      if (Math.abs(diffPpf) >= 6000 && startStats.ppf > 0) {
        changes.push(
          diffPpf < 0
            ? `el *PPF* nos bajó de *${fmtCOP(startStats.ppf)}* a *${fmtCOP(
                recentStats.ppf
              )}*`
            : `subimos el *PPF* de *${fmtCOP(startStats.ppf)}* a *${fmtCOP(
                recentStats.ppf
              )}*`
        );
      }
      if (changes.length > 0) {
        kpiEventLines.push(
          `Si comparamos el arranque contra los últimos días (del ${recentDays[0].day} al ${
            recentDays[recentDays.length - 1].day
          }), ${changes.join(' y ')}.`
        );
      }
    }

    // 4. FOTO AL CORTE HOY
    const yoyGlobalTxt =
      overall.varYoY !== null
        ? ` y frente a ${prevYear} vamos en *${fmtPct(overall.varYoY, 1, true)}*`
        : '';

    const todayLine = `Al último día con venta (*${
      playedDays[playedDays.length - 1]?.shortLabel || `día ${lastSalesDay}`
    }*), llevamos acumulados *${fmtMillions(overall.sales, 1)}* frente a un presupuesto de *${fmtMillions(
      overall.ppto,
      1
    )}* (*${fmtPct(overall.compliance, 1)}* · ${
      overall.debt >= 0 ? 'colchón' : 'deuda'
    } de *${fmtMillions(overall.debt, 2, true)}*)${yoyGlobalTxt}.`;

    // 5. LO QUE VIENE
    const upcomingDays = series.filter((d) => d.day > lastSalesDay);
    const upcomingLines = [];

    if (upcomingDays.length === 0) {
      upcomingLines.push(
        `Ya tenemos cargadas las ventas hasta el último día de *${activeMonthName}* (${daysCount}). Cerramos el mes al *${fmtPct(
          overall.compliance,
          1
        )}* (${overall.debt >= 0 ? 'colchón' : 'deuda'} final de *${fmtMillions(
          overall.debt,
          2,
          true
        )}*).`
      );
    } else {
      const upcomingPpto = upcomingDays.reduce((a, d) => a + (Number(d.ppto) || 0), 0);
      const shareUpcoming =
        totalMonthPpto > 0 ? (upcomingPpto / totalMonthPpto) * 100 : 0;
      const saldoMes = Math.max(0, totalMonthPpto - overall.sales);
      const reqCompUpcoming =
        upcomingPpto > 0 ? (saldoMes / upcomingPpto) * 100 : 0;
      const projTotal = overall.sales + upcomingPpto * (overall.compliance / 100);
      const projComp = totalMonthPpto > 0 ? (projTotal / totalMonthPpto) * 100 : 0;

      upcomingLines.push(
        `Todavía nos quedan *${upcomingDays.length} días* por jugar (del ${upcomingDays[0].day} al ${daysCount} de ${activeMonthName}), donde está el *${fmtPct(
          shareUpcoming,
          1
        )}* del presupuesto del mes (*${fmtMillions(upcomingPpto, 1)}*).`
      );

      const upActRuns = [];
      upcomingDays.forEach((d) => {
        if (!d.hasActivation) return;
        const last = upActRuns[upActRuns.length - 1];
        if (last && last.event === d.event && last.endDay === d.day - 1) {
          last.endDay = d.day;
        } else {
          upActRuns.push({ event: d.event, startDay: d.day, endDay: d.day });
        }
      });

      const upHolidays = upcomingDays.filter((d) => d.isHoliday);
      const peakUpcoming = [...upcomingDays].sort((a, b) => b.ppto - a.ppto)[0];

      if (upActRuns.length > 0) {
        const actStr = upActRuns
          .map(
            (r) =>
              `*${r.event}* (${
                r.startDay === r.endDay ? `día ${r.startDay}` : `días ${r.startDay}-${r.endDay}`
              })`
          )
          .join(', ');
        upcomingLines.push(`• *Activaciones que se vienen:* ${actStr}.`);
      } else {
        upcomingLines.push(
          `• *Activaciones pendientes:* no hay activaciones cargadas en el calendario para estos días; el resultado dependerá 100% de ejecución en piso (*SERVICE*) y base de clientes.`
        );
      }

      if (upHolidays.length > 0) {
        upcomingLines.push(
          `• *Festivos Colombia próximos:* ${upHolidays
            .map((h) => `${h.shortLabel}${h.holidayName ? ` (${h.holidayName})` : ''}`)
            .join(', ')}.`
        );
      }

      if (peakUpcoming && peakUpcoming.ppto > 0) {
        upcomingLines.push(
          `• *Día más fuerte en presupuesto que viene:* *${peakUpcoming.shortLabel} (${peakUpcoming.dayType})* con *${fmtMillions(
            peakUpcoming.ppto,
            1
          )}* —clave llegar con equipos completos y atención multicliente.`
        );
      }

      upcomingLines.push(
        `▪ *Escenario de cierre:* manteniendo el cumplimiento actual (*${fmtPct(
          overall.compliance,
          1
        )}*) cerraríamos el mes en *${fmtMillions(projTotal, 1)}* (*${fmtPct(
          projComp,
          1
        )}*). Para cerrar al *100%*, los días que faltan debemos jugarlos al *${fmtPct(
          reqCompUpcoming,
          1
        )}*.`
      );
    }

    return {
      title: `Historia de ${activeMonthName} · ${label}`,
      lines: [
        `*1. Cómo arrancamos:*`,
        startLine,
        ``,
        `*2. Los giros del mes (Activaciones y KPIs):*`,
        ...(transitionLines.length > 0 ? transitionLines : []),
        ...kpiEventLines,
        ``,
        `*3. Dónde estamos parados hoy:*`,
        todayLine,
        ``,
        `*4. Lo que se viene para rematar el mes:*`,
        ...upcomingLines,
      ],
      actions: [
        {
          label: '¿En cuántas facturas cerramos la deuda?',
          type: 'show_challenge',
          storeId: effectiveStoreId,
          tone: 'primary',
        },
        {
          label: 'Armar Plan 360° (APF / PPF / Conv.)',
          type: 'open_plan_menu',
          storeId: effectiveStoreId,
          tone: 'secondary',
        },
        {
          label: 'Historia de otra tienda',
          type: 'pick_store_menu',
          targetTopic: 'historia',
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  // ==========================================================================
  // PROYECCIÓN POR % CUMPLIMIENTO Y RETO EN "X FACTURAS"
  // ==========================================================================

  const getGlobalProjectionStats = () => {
    const remainingPptoCalendar = (analytics.dailyAll || [])
      .filter((d) => d.day > effectiveCutoffDay && d.matchesFilter)
      .reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);

    const salesUpToCutoff = (analytics.dailyAll || [])
      .filter((d) => d.day <= effectiveCutoffDay && d.matchesFilter)
      .reduce((acc, d) => acc + (Number(d.sales) || 0), 0);

    const complianceRate = (Number(analytics.cumCompliance) || 0) / 100;
    const projectedRemainingSales = remainingPptoCalendar * complianceRate;
    const projectedMonthTotal = salesUpToCutoff + projectedRemainingSales;
    const projectedMonthComp =
      analytics.monthPpto > 0
        ? (projectedMonthTotal / analytics.monthPpto) * 100
        : 0;
    const projectedDiff = projectedMonthTotal - analytics.monthPpto;

    const saldoMes = Math.max(0, analytics.monthPpto - salesUpToCutoff);
    const requiredCompRemaining =
      remainingPptoCalendar > 0 ? (saldoMes / remainingPptoCalendar) * 100 : 0;

    return {
      remainingPptoCalendar,
      salesUpToCutoff,
      projectedRemainingSales,
      projectedMonthTotal,
      projectedMonthComp,
      projectedDiff,
      saldoMes,
      requiredCompRemaining,
    };
  };

  const getStoreProjectionStats = (st) => {
    const globalStats = getGlobalProjectionStats();
    const remainingShare =
      analytics.monthPpto > 0
        ? globalStats.remainingPptoCalendar / analytics.monthPpto
        : 0;

    const remainingPptoStore =
      effectiveStartDay === 1
        ? Math.max(0, st.monthPptoStore - st.ppto)
        : Math.max(0, st.monthPptoStore * remainingShare);

    const complianceRate = (Number(st.compliance) || 0) / 100;
    const projectedRemaining = remainingPptoStore * complianceRate;
    const projectedMonthTotal = st.sales + projectedRemaining;
    const projectedMonthComp =
      st.monthPptoStore > 0
        ? (projectedMonthTotal / st.monthPptoStore) * 100
        : st.compliance;
    const projectedDiff = projectedMonthTotal - st.monthPptoStore;

    const saldoMes = Math.max(0, st.monthPptoStore - st.sales);
    const requiredCompRemaining =
      remainingPptoStore > 0 ? (saldoMes / remainingPptoStore) * 100 : 0;

    return {
      remainingPptoStore,
      projectedRemaining,
      projectedMonthTotal,
      projectedMonthComp,
      projectedDiff,
      saldoMes,
      requiredCompRemaining,
    };
  };

  const buildInvoicesChallengeLines = ({
    scopeName,
    compliance,
    debt,
    projectedDiff,
    apf,
    ppf,
    ppa,
  }) => {
    const ppaBase = ppa > 0 ? ppa : analytics.ppaTarget || 95000;
    const targetGap =
      debt < -1000
        ? Math.abs(debt)
        : projectedDiff < -1000
        ? Math.abs(projectedDiff)
        : 0;

    if (targetGap <= 0) {
      const extraGoal = Math.round(ppaBase * 30);
      return [
        `✓ *${scopeName}* va al *${fmtPct(compliance, 1)}* con colchón a favor (*${fmtMillions(
          debt,
          2,
          true
        )}*).`,
        `Para blindar el cierre y agrandar el colchón en *+${fmtMillions(extraGoal, 1)}* adicionales:`,
        `• *Reto APF:* Si meten *1 prenda adicional* en las próximas *30 facturas*, suman *+${fmtMillions(
          extraGoal,
          1
        )}* directos a la venta.`,
        `• *Reto PPF:* Si suben el ticket en *+$25.000* en las próximas *40 facturas* (arrancando siempre por lo de mayor valor), suman *+$1.0M* extra sin necesitar más tráfico.`,
      ];
    }

    const gapLabel =
      debt < -1000
        ? `una deuda de *${fmtMillions(debt, 2, true)}*`
        : `una deuda proyectada al cierre de *${fmtMillions(projectedDiff, 2, true)}*`;

    const facturasMasUna = Math.max(1, Math.ceil(targetGap / ppaBase));
    const facturasMasUnaDia =
      remainingDays > 0
        ? Math.max(1, Math.ceil(facturasMasUna / remainingDays))
        : facturasMasUna;

    const apfGoalStep =
      apf < config.targetAPF
        ? config.targetAPF
        : Number((apf + 0.3).toFixed(2));
    const deltaApf = Math.max(0.2, Number((apfGoalStep - apf).toFixed(2)));
    const facturasSubiendoApf = Math.max(
      1,
      Math.ceil(targetGap / (deltaApf * ppaBase))
    );

    const deltaPpf =
      ppf > 0 && ppf < config.targetPPF
        ? Math.max(15000, Math.round((config.targetPPF - ppf) / 1000) * 1000)
        : 25000;
    const ppfGoalStep = (ppf > 0 ? ppf : config.targetPPF) + deltaPpf;
    const facturasSubiendoPpf = Math.max(1, Math.ceil(targetGap / deltaPpf));
    const facturasPpfDia =
      remainingDays > 0
        ? Math.max(1, Math.ceil(facturasSubiendoPpf / remainingDays))
        : facturasSubiendoPpf;

    return [
      `*${scopeName}* va al *${fmtPct(compliance, 1)}* con ${gapLabel}. Mira cómo se borra esa deuda en el piso de venta:`,
      ``,
      `• *Ruta APF (+1 prenda extra):* Con su precio promedio actual por prenda (*${fmtCOP(
        ppaBase
      )}*), si logran meter *1 prenda adicional* en las siguientes *${fmtInt(
        facturasMasUna
      )} facturas*${
        remainingDays > 0
          ? ` (unas *${fmtInt(facturasMasUnaDia)} por día* en los ${remainingDays} días que quedan)`
          : ''
      }, borran la deuda completa.`,
      `• *Ruta APF gradual:* Subiendo el APF de *${fmtDec(apf, 2)}* a *${fmtDec(
        apfGoalStep,
        2
      )}* (+${fmtDec(deltaApf, 2)} unds/fact.) durante las siguientes *${fmtInt(
        facturasSubiendoApf
      )} facturas*, alcanzan el cierre al 100%.`,
      `• *Ruta PPF (Vender más costoso):* Si suben el ticket promedio en *+${fmtCOP(
        deltaPpf
      )}* (de ${fmtCOP(ppf)} hacia *${fmtCOP(
        ppfGoalStep
      )}*) en las próximas *${fmtInt(facturasSubiendoPpf)} facturas*${
        remainingDays > 0 ? ` (~*${fmtInt(facturasPpfDia)} diarias*)` : ''
      }, también le dan la vuelta al mes.`,
    ];
  };

  // ==========================================================================
  // PLAN DE ACCIÓN 360° POR KPI
  // ==========================================================================

  const getScopeKpiSnapshot = (storeId) => {
    if (storeId) {
      const st = analytics.allStoresMetrics.find((s) => s.id === storeId);
      if (st) {
        return {
          store: st,
          label: st.name,
          apf: st.apf,
          ppf: st.ppf,
          conv: st.conversion,
          hasSensor: st.hasSensor || st.traffic > 0,
        };
      }
    }
    return {
      store: null,
      label: activeScopeLabel,
      apf: analytics.cumAPF,
      ppf: analytics.cumPPF,
      conv: analytics.cumConversion,
      hasSensor: analytics.hasTrafficScope,
    };
  };

  const buildPlanKpiMenuMsg = (storeId = null) => {
    const snap = getScopeKpiSnapshot(storeId);
    const recommendedKey = snap.store?.topLosingLever
      ? snap.store.topLosingLever.name === 'Conversión'
        ? 'conv'
        : snap.store.topLosingLever.name === 'APF'
        ? 'apf'
        : 'ppf'
      : analytics.topLosingLever?.key || 'apf';

    const recLabel =
      recommendedKey === 'conv'
        ? 'Conversión'
        : recommendedKey === 'ppf'
        ? 'PPF'
        : 'APF';

    return {
      title: `Plan de Acción 360° · Enfoque en KPIs`,
      lines: [
        `Dejemos el presupuesto a un lado un momento y concentrémonos en lo que sí controlamos en piso para *${snap.label}*: **Vender (Convertir)** y **Vender bien (APF + PPF)**.`,
        `▪ Hoy donde más oportunidad tenemos de apretar es en *${recLabel}*, pero tú eliges qué indicador entrenamos primero.`,
        `Con 5 preguntas rápidas sin filtro vamos a descubrir qué se está escapando en la tienda y armamos el plan exacto para pasarlo a su mejor versión:`,
      ],
      actions: [
        {
          label: `Subir APF (Actual: ${fmtDec(snap.apf, 2)})`,
          type: 'start_coach',
          kpi: 'apf',
          storeId,
          tone: recommendedKey === 'apf' ? 'primary' : 'secondary',
        },
        {
          label: `Subir PPF (Actual: ${fmtCOP(snap.ppf)})`,
          type: 'start_coach',
          kpi: 'ppf',
          storeId,
          tone: recommendedKey === 'ppf' ? 'primary' : 'secondary',
        },
        {
          label: snap.hasSensor
            ? `Subir Conversión (Actual: ${fmtPct(snap.conv || 0, 1)})`
            : 'Subir Conversión (Multicliente + Pivot)',
          type: 'start_coach',
          kpi: 'conv',
          storeId,
          tone: recommendedKey === 'conv' ? 'primary' : 'secondary',
        },
        {
          label: 'Ver Viaje Minuto 0 · SERVICE',
          type: 'preset',
          presetId: 'service_viaje',
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: false,
    };
  };

  const buildCoachQuestionMsg = (kpi, storeId, stepIndex, prevReaction = null) => {
    const cfg = KPI_COACH_CONFIG[kpi];
    const q = cfg.questions[stepIndex];
    const snap = getScopeKpiSnapshot(storeId);

    const metricHook =
      kpi === 'apf'
        ? `Mira, con este plan te voy a ayudar a pasar tu APF actual (*${fmtDec(
            snap.apf,
            2
          )}*) a tu mejor versión en *${snap.label}*.`
        : kpi === 'ppf'
        ? `Mira, con este plan te voy a ayudar a llevar tu PPF actual (*${fmtCOP(
            snap.ppf
          )}*) a otro nivel vendiendo prendas de mayor valor en *${snap.label}*.`
        : `Mira, con este plan vamos a asegurar que nadie salga con las manos vacías en *${
            snap.label
          }*${
            snap.hasSensor
              ? ` (Conversión actual: *${fmtPct(snap.conv || 0, 1)}*)`
              : ''
          }.`;

    const lines = [];
    if (stepIndex === 0) {
      lines.push(metricHook);
      lines.push(``);
    } else if (prevReaction) {
      lines.push(`▪ ${prevReaction}`);
      lines.push(``);
    }
    lines.push(q.question);

    return {
      title: `Diagnóstico 360° · ${cfg.shortName} (${stepIndex + 1}/5)`,
      lines,
      actions: [
        ...q.options.map((opt) => ({
          label: opt.label,
          type: 'coach_answer',
          kpi,
          storeId,
          stepIndex,
          qId: q.id,
          score: opt.score,
          tone: opt.score === 'low' ? 'secondary' : 'subtle',
        })),
        {
          label: 'Ir directo al Plan 360° completo →',
          type: 'coach_finish_all',
          kpi,
          storeId,
          tone: 'primary',
        },
      ],
      onlyWhenLatest: true,
      copyable: false,
    };
  };

  const buildCoachFinalPlanMsg = (kpi, storeId, answers = [], lastReaction = null) => {
    const cfg = KPI_COACH_CONFIG[kpi];
    const snap = getScopeKpiSnapshot(storeId);
    const answerMap = new Map(answers.map((a) => [a.qId, a.score]));

    const weakQuestions = cfg.questions.filter((q) => {
      const sc = answerMap.get(q.id);
      return sc === 'low' || sc === 'mid' || !sc;
    });

    const strongQuestions = cfg.questions.filter(
      (q) => answerMap.get(q.id) === 'high'
    );

    const priorityList =
      weakQuestions.length > 0 ? weakQuestions : cfg.questions;

    const currentTxt =
      kpi === 'apf'
        ? `APF actual *${fmtDec(snap.apf, 2)}* -> meta *${fmtDec(config.targetAPF, 2)}+*`
        : kpi === 'ppf'
        ? `PPF actual *${fmtCOP(snap.ppf)}* -> meta *${fmtCOP(config.targetPPF)}+*`
        : snap.hasSensor
        ? `Conversión actual *${fmtPct(snap.conv || 0, 1)}* -> meta *${fmtPct(
            config.targetConversion,
            1
          )}+*`
        : `Foco en *Conversión 360°* (que cada visita termine en factura)`;

    const lines = [];
    if (lastReaction) {
      lines.push(`▪ ${lastReaction}`);
      lines.push(``);
    }

    lines.push(
      `Equipo *${snap.label}*, este es nuestro *Plan de Acción 360° en ${cfg.shortName}* (${currentTxt}) anclado al *Protocolo SERVICE* (${cfg.serviceLetters}):`
    );

    if (strongQuestions.length > 0 && weakQuestions.length > 0) {
      lines.push(
        `✓ *Lo que ya hacemos bien y debemos cuidar:* ${strongQuestions
          .map((q) => q.topic)
          .join(', ')}.`
      );
    }

    lines.push(``);
    lines.push(
      `*Dónde vamos a marcar la diferencia hoy (El CÓMO paso a paso):*`
    );

    priorityList.forEach((q) => {
      lines.push(``);
      lines.push(`*${q.toolTitle}*`);
      q.toolLines.forEach((ln) => lines.push(ln));
    });

    lines.push(``);
    lines.push(
      `*Compromiso del turno (Palanca transversal):* Antes de abrir, alinear las *dinámicas comerciales y medios de pago vigentes* del día y hacer corte a mitad de turno para corregir en caliente.`
    );
    lines.push(
      `¡Vamos con toda a llevar ese *${cfg.shortName}* a su mejor versión!`
    );

    const otherKpis = ['apf', 'ppf', 'conv'].filter((k) => k !== kpi);

    return {
      title: `Plan de Acción 360° · ${cfg.shortName} · ${snap.label}`,
      lines,
      actions: [
        ...otherKpis.map((other) => ({
          label: `Ahora trabajar ${KPI_COACH_CONFIG[other].shortName}`,
          type: 'start_coach',
          kpi: other,
          storeId,
          tone: 'secondary',
        })),
        {
          label: 'Ver reto en X facturas',
          type: 'show_challenge',
          storeId,
          tone: 'primary',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  // ==========================================================================
  // VIAJE MINUTO 0 · MODELO SERVICE
  // ==========================================================================

  const buildServiceViajeMsg = () => ({
    title: 'Viaje en Tienda desde el Minuto 0 · Modelo SERVICE 360°',
    lines: [
      `Así se vive una atención que **vende (convierte)** y **vende bien (varias unidades + ticket alto)** desde que el cliente cruza la puerta:`,
      ``,
      `• *Minuto 0 (Antes de abrir):* Vitrina y mesas frontales con *outfits completos de alto valor* (nunca lo más económico al frente), cero celulares en piso y briefing de 5 min repasando 2 prendas de ticket alto (CBV) + dinámicas comerciales vigentes.`,
      `• *[S] Saludo (0 a 15 seg · Regla 10–3):* Contacto visual, sonrisa genuina y bienvenida a la marca. En hora pico aplicar *atención multicliente*: saludas al que entra sin soltar al que atiendes para que nadie se sienta ignorado. -> *Impacta: Conversión.*`,
      `• *[E] Escuchar (Min 1 a 3):* Cambiar el *"¿en qué te ayudo?"* por preguntas abiertas de ocasión de uso (*"¿Vienes buscando para un plan puntual, para renovar o para un regalo?"*). -> *Impacta: Conversión · APF · PPF.*`,
      `• *[R] Resaltar dinámicas (Min 2 a 4):* Contar desde temprano los descuentos, actividades vigentes, beneficios de fidelización y facilidades de pago. Clave cuando un cliente duda o cuando aplicamos el *"No hay, pero mira..."*. -> *Impacta: Conversión · PPF.*`,
      `• *[V] Valor y atributos (Min 3 a 8):* Arrancar siempre por lo de *mayor valor (Top-Down)*, defenderlo con seguridad usando *CBV (Característica–Beneficio–Ventaja)* y entrar al probador con *outfits armados con sentido* (mínimo 2–3 prendas). -> *Impacta: PPF · APF.*`,
      `• *[I] Impulsar el cierre (Min 8 a 10 · Manos libres):* Sin afán de llevar al punto de pago. Recibe la prenda elegida, llévala al punto de pago para liberar sus manos y muestra complementos o novedades. Al cerrar, acompáñalo y preséntalo al cajero. -> *Impacta: APF · Conversión.*`,
      `• *[C] Cierre en punto de pago (Min 10 a 12):* Felicitar su compra, ofrecer en el *100% de las facturas* un artículo de punto de precio económico (impulso/regalo), ofrecer empaque y actualizar datos. -> *Impacta: APF · PPF.*`,
      `• *[E] Experiencia postventa (Salida):* Explicar garantías y cambios, invitar a redes y solicitar autorización de contacto para avisar próximas actividades comerciales (recompra). -> *Impacta: Conversión futura.*`,
    ],
    actions: [
      {
        label: 'Entrenar APF (5 preguntas)',
        type: 'start_coach',
        kpi: 'apf',
        storeId: selectedStoreId || null,
        tone: 'secondary',
      },
      {
        label: 'Entrenar PPF (5 preguntas)',
        type: 'start_coach',
        kpi: 'ppf',
        storeId: selectedStoreId || null,
        tone: 'secondary',
      },
      {
        label: 'Entrenar Conversión (5 preguntas)',
        type: 'start_coach',
        kpi: 'conv',
        storeId: selectedStoreId || null,
        tone: 'secondary',
      },
    ],
    onlyWhenLatest: false,
    copyable: true,
  });

  // ==========================================================================
  // SELECTOR INTELIGENTE DE TIENDA (OPTIMIZADO PARA 182 TIENDAS)
  // ==========================================================================

  const buildStorePickerMsg = (targetTopic, introText) => {
    const withPptoOrSales = scopedStores.filter((s) => s.ppto > 0 || s.sales !== 0);
    const pool = withPptoOrSales.length > 0 ? withPptoOrSales : scopedStores;
    const sorted = [...pool].sort((a, b) => a.debt - b.debt);
    const isLarge = sorted.length > 14;
    const shown = isLarge ? sorted.slice(0, 12) : sorted;

    return {
      title: 'Elige la tienda que quieres revisar',
      lines: [
        introText,
        isLarge
          ? `▪ Aquí tienes las *12 tiendas con mayor deuda* del filtro actual. Para consultar cualquiera de las *${scopedStores.length} tiendas*, selecciónala en la barra verde de arriba o escribe su código/nombre aquí abajo (ej. *Q129*, *Chipichape*, *Arauca*):`
          : `▪ Las ordené priorizando las que tienen mayor deuda para que ubiques rápido dónde apretar:`,
      ],
      actions: shown.map((st) => ({
        label: `${st.id} · ${st.name.replace(/^[^-]+-\s*/, '').slice(0, 18)} (${fmtPct(
          st.compliance,
          0
        )})`,
        type: 'store_topic_selected',
        storeId: st.id,
        targetTopic,
        tone: st.debt < 0 ? 'secondary' : 'subtle',
      })),
      onlyWhenLatest: true,
      copyable: false,
    };
  };

  const buildProyeccionPromptOrResult = (mode = 'ask', storeId = null) => {
    if (mode === 'ask' && !storeId && scopedStores.length > 1) {
      return {
        title: `Proyección de Cierre · ${activeMonthName} ${config.year}`,
        lines: [
          `Veo que quieres revisar la *proyección de cierre de ${activeMonthName}*. Como la venta cambia mucho según el día (fines de semana, quincenas y fechas fuertes), la calculo usando el *% de cumplimiento real sobre el presupuesto que falta del mes*.`,
          `¿Cómo prefieres verla?`,
        ],
        actions: [
          {
            label: `Ver global (${activeScopeLabel})`,
            type: 'show_proyeccion_global',
            tone: 'primary',
          },
          {
            label: 'Elegir una tienda puntual',
            type: 'pick_store_menu',
            targetTopic: 'proyeccion',
            tone: 'secondary',
          },
          {
            label: '¿En cuántas facturas cerramos la deuda?',
            type: 'show_challenge',
            storeId: null,
            tone: 'subtle',
          },
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const effectiveStore =
      storeId
        ? analytics.allStoresMetrics.find((s) => s.id === storeId)
        : scopedStores.length === 1
        ? scopedStores[0]
        : null;

    if (effectiveStore) {
      const sp = getStoreProjectionStats(effectiveStore);
      const statusClose =
        sp.projectedDiff >= 0
          ? `✓ A este ritmo cerraría con un colchón de *${fmtMillions(
              sp.projectedDiff,
              2,
              true
            )}*.`
          : `▼ A este ritmo cerraría con una deuda de *${fmtMillions(
              sp.projectedDiff,
              2,
              true
            )}*.`;

      return {
        title: `Proyección de Cierre · ${effectiveStore.name}`,
        lines: [
          `• Líder: *${getShortLeaderName(effectiveStore.leader)}* · Canal: *${effectiveStore.canal}*`,
          `• Presupuesto del mes: *${fmtMillions(
            effectiveStore.monthPptoStore,
            1
          )}* | Venta acumulada: *${fmtMillions(effectiveStore.sales, 1)}* (*${fmtPct(
            effectiveStore.compliance,
            1
          )}* al corte).`,
          remainingDays > 0
            ? `• Quedan *${remainingDays} días* con un presupuesto pendiente de *${fmtMillions(
                sp.remainingPptoStore,
                1
              )}*.`
            : `• Ya estamos en el último día del mes (${daysCount}).`,
          `• Proyección al cierre (aplicando *${fmtPct(
            effectiveStore.compliance,
            1
          )}* al ppto restante): *${fmtMillions(
            sp.projectedMonthTotal,
            1
          )}* (*${fmtPct(sp.projectedMonthComp, 1)}* del mes).`,
          statusClose,
          remainingDays > 0 && sp.remainingPptoStore > 0
            ? `▪ *Para cerrar al 100% del mes:* los días que faltan deben cumplirse al *${fmtPct(
                sp.requiredCompRemaining,
                1
              )}* (saldo por vender: *${fmtMillions(sp.saldoMes, 1)}*).`
            : `▪ Cierre definitivo sobre ppto mes: *${fmtPct(
                sp.projectedMonthComp,
                1
              )}*.`,
        ],
        actions: [
          {
            label: '¿En cuántas facturas borra la deuda?',
            type: 'show_challenge',
            storeId: effectiveStore.id,
            tone: 'primary',
          },
          {
            label: `Historia del mes · ${effectiveStore.id}`,
            type: 'store_topic_selected',
            storeId: effectiveStore.id,
            targetTopic: 'historia',
            tone: 'secondary',
          },
        ],
        onlyWhenLatest: false,
        copyable: true,
      };
    }

    const gp = getGlobalProjectionStats();
    const statusGlobal =
      gp.projectedDiff >= 0
        ? `✓ A este paso cerramos el mes con un colchón de *${fmtMillions(
            gp.projectedDiff,
            2,
            true
          )}*.`
        : `▼ Si seguimos al mismo cumplimiento, cerraríamos con una deuda de *${fmtMillions(
            gp.projectedDiff,
            2,
            true
          )}*.`;

    return {
      title: `Proyección de Cierre · ${activeScopeLabel} (${activeMonthName})`,
      lines: [
        `• Presupuesto del mes: *${fmtMillions(
          analytics.monthPpto,
          1
        )}* | Venta cargada: *${fmtMillions(gp.salesUpToCutoff, 1)}* (cumplimiento actual: *${fmtPct(
          analytics.cumCompliance,
          1
        )}*).`,
        remainingDays > 0
          ? `• Días restantes: *${remainingDays} días* | Presupuesto que falta por jugar: *${fmtMillions(
              gp.remainingPptoCalendar,
              1
            )}*.`
          : `• El corte está en el último día del mes (${daysCount}).`,
        `• *Proyección al cierre* (manteniendo *${fmtPct(
          analytics.cumCompliance,
          1
        )}* sobre el ppto restante): *${fmtMillions(
          gp.projectedMonthTotal,
          1
        )}* (*${fmtPct(gp.projectedMonthComp, 1)}* del mes).`,
        statusGlobal,
        remainingDays > 0 && gp.remainingPptoCalendar > 0
          ? `▪ *Meta para lograr el 100%:* lo que queda del mes debemos cumplirlo al *${fmtPct(
              gp.requiredCompRemaining,
              1
            )}* (nos faltan por vender *${fmtMillions(gp.saldoMes, 1)}*).`
          : `▪ Cierre frente a presupuesto mes: *${fmtPct(gp.projectedMonthComp, 1)}*.`,
      ],
      actions: [
        {
          label: 'Ver reto en X facturas (Global)',
          type: 'show_challenge',
          storeId: null,
          tone: 'primary',
        },
        {
          label: 'Ver proyección de una tienda',
          type: 'pick_store_menu',
          targetTopic: 'proyeccion',
          tone: 'secondary',
        },
        {
          label: 'Historia del mes',
          type: 'show_historia_global',
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildChallengeMsg = (storeId = null) => {
    const st = storeId
      ? analytics.allStoresMetrics.find((s) => s.id === storeId)
      : scopedStores.length === 1
      ? scopedStores[0]
      : null;

    if (st) {
      const sp = getStoreProjectionStats(st);
      return {
        title: `Reto Táctico en Facturas · ${st.name}`,
        lines: buildInvoicesChallengeLines({
          scopeName: st.name,
          compliance: st.compliance,
          debt: st.debt,
          projectedDiff: sp.projectedDiff,
          apf: st.apf,
          ppf: st.ppf,
          ppa: st.ppa,
        }),
        actions: [
          {
            label: `Plan 360° en APF (${st.id})`,
            type: 'start_coach',
            kpi: 'apf',
            storeId: st.id,
            tone: 'primary',
          },
          {
            label: `Plan 360° en PPF (${st.id})`,
            type: 'start_coach',
            kpi: 'ppf',
            storeId: st.id,
            tone: 'secondary',
          },
          {
            label: 'Elegir otra tienda',
            type: 'pick_store_menu',
            targetTopic: 'challenge',
            tone: 'subtle',
          },
        ],
        onlyWhenLatest: false,
        copyable: true,
      };
    }

    const gp = getGlobalProjectionStats();
    return {
      title: `Reto Táctico en Facturas · ${activeScopeLabel}`,
      lines: buildInvoicesChallengeLines({
        scopeName: activeScopeLabel,
        compliance: analytics.cumCompliance,
        debt: analytics.cumDebt,
        projectedDiff: gp.projectedDiff,
        apf: analytics.cumAPF,
        ppf: analytics.cumPPF,
        ppa: analytics.cumPPA,
      }),
      actions: [
        {
          label: 'Ver este reto para una tienda',
          type: 'pick_store_menu',
          targetTopic: 'challenge',
          tone: 'primary',
        },
        {
          label: 'Trabajar APF (Plan 360°)',
          type: 'start_coach',
          kpi: 'apf',
          storeId: null,
          tone: 'secondary',
        },
        {
          label: 'Trabajar PPF (Plan 360°)',
          type: 'start_coach',
          kpi: 'ppf',
          storeId: null,
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildDiagnosticoPromptOrResult = (mode = 'ask', storeId = null) => {
    if (mode === 'ask' && !storeId && scopedStores.length > 1) {
      return {
        title: 'Diagnóstico Ejecutivo',
        lines: [
          `Veo que quieres revisar cómo vamos (${dateRangeLabel}). ¿Te muestro el pulso global de *${activeScopeLabel}* o prefieres entrar directo a una tienda?`,
        ],
        actions: [
          {
            label: `Ver pulso (${activeScopeLabel})`,
            type: 'show_diagnostico_global',
            tone: 'primary',
          },
          {
            label: 'Elegir una tienda',
            type: 'pick_store_menu',
            targetTopic: 'store_radiografia',
            tone: 'secondary',
          },
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    if (storeId) {
      const st = analytics.allStoresMetrics.find((s) => s.id === storeId);
      if (st) return buildStoreRadiografia(st);
    }

    const hasSales = analytics.cumSalesCutoff > 0;
    if (!hasSales) {
      return {
        title: 'Diagnóstico Ejecutivo',
        lines: [
          `Todavía no hay ventas cargadas para *${activeScopeLabel}* (${dateRangeLabel}).`,
          `• Presupuesto del rango: *${fmtMillions(analytics.cumPptoCutoff, 1)}* (Mes: *${fmtMillions(
            analytics.monthPpto,
            1
          )}*).`,
          `▪ Sube el informe diario desde *Cargue Masivo (Excel)* y revisamos el pulso al instante.`,
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const yoyTxt =
      analytics.lySalesCutoff > 0
        ? `• Frente a ${prevYear}: *${fmtPct(analytics.varSalesYoY, 1, true)}* (${fmtMillions(
            analytics.cumSalesCutoff,
            1
          )} vs ${fmtMillions(analytics.lySalesCutoff, 1)}).`
        : `• Frente a ${prevYear}: sin base ${prevYear} cargada en este rango.`;

    const statusTxt =
      analytics.cumCompliance >= 100
        ? `✓ Vamos *cumpliendo* con un colchón de *${fmtMillions(analytics.cumDebt, 2, true)}*.`
        : `▼ Hoy cargamos una deuda de *${fmtMillions(analytics.cumDebt, 2, true)}* frente al presupuesto del rango.`;

    const leverTxt = analytics.topLosingLever
      ? `• Donde más plata estamos dejando ir: *${analytics.topLosingLever.name}* (*${fmtMillions(
          analytics.topLosingLever.impact,
          2
        )}*).`
      : `• Indicadores comerciales: *todos en meta ✓*.`;

    const kpiSummary = analytics.hasTrafficScope
      ? `• KPIs reales: Conv. *${fmtPct(analytics.cumConversion, 1)}* (meta ${fmtPct(
          config.targetConversion,
          1
        )}) | APF *${fmtDec(analytics.cumAPF, 2)}* (meta ${fmtDec(
          config.targetAPF,
          2
        )}) | PPF *${fmtCOP(analytics.cumPPF)}* (meta ${fmtCOP(config.targetPPF)}).`
      : `• KPIs reales: APF *${fmtDec(analytics.cumAPF, 2)}* (meta ${fmtDec(
          config.targetAPF,
          2
        )}) | PPF *${fmtCOP(analytics.cumPPF)}* (meta ${fmtCOP(
          config.targetPPF
        )}) | PPA *${fmtCOP(analytics.cumPPA)}*.`;

    return {
      title: `Pulso Ejecutivo · ${activeScopeLabel} (${dateRangeLabel})`,
      lines: [
        statusTxt,
        `• Venta: *${fmtMillions(analytics.cumSalesCutoff, 1)}* vs Ppto *${fmtMillions(
          analytics.cumPptoCutoff,
          1
        )}* (*${fmtPct(analytics.cumCompliance, 1)}*).`,
        yoyTxt,
        kpiSummary,
        `• Venta Perdida Real Neta: *${fmtMillions(analytics.impactAllThree, 2, true)}*.`,
        leverTxt,
      ],
      actions: [
        {
          label: 'Ver historia del mes',
          type: 'show_historia_global',
          tone: 'primary',
        },
        {
          label: 'Armar Plan 360° (Cómo mejorar)',
          type: 'preset',
          presetId: 'plan_accion',
          tone: 'secondary',
        },
        {
          label: 'Revisar una tienda',
          type: 'pick_store_menu',
          targetTopic: 'store_radiografia',
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildStoreRadiografia = (st) => {
    const sp = getStoreProjectionStats(st);
    const hasConv = st.conversion !== null && st.traffic > 0;
    const yoyTxt =
      st.salesLY > 0
        ? `• Frente a ${prevYear}: *${fmtPct(st.varSalesYoY, 1, true)}* (${fmtMillions(
            st.sales,
            1
          )} vs ${fmtMillions(st.salesLY, 1)}).`
        : st.isNewStore
        ? `• Frente a ${prevYear}: *Tienda Nueva* (sin venta en ${prevYear}).`
        : `• Frente a ${prevYear}: sin base ${prevYear} cargada.`;

    const convTxt = hasConv
      ? `Conv. *${fmtPct(st.conversion, 1)}* (meta ${fmtPct(
          config.targetConversion,
          1
        )}) | `
      : '';

    const focoTxt = st.topLosingLever
      ? `▼ Donde más plata está dejando ir: *${st.topLosingLever.name}* (*${fmtMillions(
          st.topLosingLever.impact,
          2
        )}*).`
      : `✓ Todos los indicadores de esta tienda están en meta.`;

    return {
      title: `Radiografía · [${st.canal}] ${st.name}`,
      lines: [
        `• Líder: *${getShortLeaderName(st.leader)}* · Cia ${st.cia || '1'}`,
        `• Venta (${dateRangeLabel}): *${fmtMillions(st.sales, 1)}* vs Ppto *${fmtMillions(
          st.ppto,
          1
        )}* (*${fmtPct(st.compliance, 1)}* | ${st.debt < 0 ? 'Deuda' : 'Colchón'} *${fmtMillions(
          st.debt,
          2,
          true
        )}*).`,
        `• Proyección al cierre del mes (por % cumpl.): *${fmtMillions(
          sp.projectedMonthTotal,
          1
        )}* (*${fmtPct(sp.projectedMonthComp, 1)}* del mes).`,
        yoyTxt,
        `• KPIs: ${convTxt}APF *${fmtDec(st.apf, 2)}* | PPF *${fmtCOP(st.ppf)}* | PPA *${fmtCOP(
          st.ppa
        )}*.`,
        focoTxt,
      ],
      actions: [
        {
          label: `Historia del mes · ${st.id}`,
          type: 'store_topic_selected',
          storeId: st.id,
          targetTopic: 'historia',
          tone: 'primary',
        },
        {
          label: `Plan 360° para ${st.id}`,
          type: 'open_plan_menu',
          storeId: st.id,
          tone: 'secondary',
        },
        {
          label: '¿En cuántas facturas borra la deuda?',
          type: 'show_challenge',
          storeId: st.id,
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildLeaderSummaryMsg = (leaderObj) => {
    const leaderStores = scopedStores
      .filter((s) => s.leader === leaderObj.leader)
      .sort((a, b) => a.debt - b.debt);
    const worstStores = leaderStores.filter((s) => s.debt < 0).slice(0, 3);

    return {
      title: `Pulso del Líder · ${leaderObj.shortName} (${leaderObj.storesCount} tiendas)`,
      lines: [
        `• Venta (${dateRangeLabel}): *${fmtMillions(leaderObj.sales, 1)}* vs Ppto *${fmtMillions(
          leaderObj.ppto,
          1
        )}* (*${fmtPct(leaderObj.compliance, 1)}* | ${
          leaderObj.debt < 0 ? 'Deuda' : 'Colchón'
        } *${fmtMillions(leaderObj.debt, 2, true)}*).`,
        leaderObj.varYoY !== null
          ? `• Frente a ${prevYear}: *${fmtPct(leaderObj.varYoY, 1, true)}*`
          : `• Frente a ${prevYear}: sin base ${prevYear} cargada.`,
        `• KPIs: ${
          leaderObj.conversion !== null
            ? `Conv. *${fmtPct(leaderObj.conversion, 1)}* | `
            : ''
        }APF *${fmtDec(leaderObj.apf, 2)}* | PPF *${fmtCOP(leaderObj.ppf)}*`,
        ``,
        `*Tiendas clave para apretar de ${leaderObj.shortName}:*`,
        ...(worstStores.length > 0
          ? worstStores.map(
              (st) =>
                `▼ *${st.name}*: *${fmtPct(st.compliance, 1)}* · Deuda *${fmtMillions(
                  st.debt,
                  1,
                  true
                )}*${
                  st.topLosingLever ? ` · Apretar *${st.topLosingLever.name}*` : ''
                }`
            )
          : [`✓ Todas sus tiendas están cumpliendo presupuesto.`]),
      ],
      actions: worstStores.map((st) => ({
        label: `Revisar ${st.id}`,
        type: 'store_topic_selected',
        storeId: st.id,
        targetTopic: 'store_hub',
        tone: 'secondary',
      })),
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildStoreHubMsg = (st) => {
    const focoTxt = st.topLosingLever
      ? `su mayor oportunidad hoy está en *${st.topLosingLever.name}*`
      : `hoy va en meta en sus palancas`;
    return {
      title: `Tienda seleccionada · ${st.name}`,
      lines: [
        `Listo, ya tengo en pantalla a *${st.name}* (${getShortLeaderName(st.leader)}): va al *${fmtPct(
          st.compliance,
          1
        )}* (${st.debt < 0 ? 'deuda' : 'colchón'} *${fmtMillions(
          st.debt,
          1,
          true
        )}*) y ${focoTxt}.`,
        `¿Qué hacemos con esta tienda?`,
      ],
      actions: [
        {
          label: 'Historia del mes (Día a día)',
          type: 'store_topic_selected',
          storeId: st.id,
          targetTopic: 'historia',
          tone: 'primary',
        },
        {
          label: 'Armar Plan 360° (Preguntas + Guion)',
          type: 'open_plan_menu',
          storeId: st.id,
          tone: 'secondary',
        },
        {
          label: 'Reto en X facturas para cumplir',
          type: 'show_challenge',
          storeId: st.id,
          tone: 'subtle',
        },
        {
          label: 'Proyección al cierre del mes',
          type: 'store_topic_selected',
          storeId: st.id,
          targetTopic: 'proyeccion',
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: false,
    };
  };

  const buildVentaPerdidaMsg = () => {
    const convLine = analytics.hasTrafficScope
      ? `• Conversión (con sensor): *${fmtPct(analytics.cumConversion, 1)}* vs meta ${fmtPct(
          config.targetConversion,
          1
        )} -> *${fmtMillions(analytics.impactConv, 2, true)}*`
      : `• Conversión: *N/A* (sin tráfico cargado en esta vista)`;

    const topLossStores = [...scopedStores]
      .filter((st) => st.impactNet < -1)
      .sort((a, b) => a.impactNet - b.impactNet)
      .slice(0, 3);

    const storeLines =
      topLossStores.length > 0
        ? topLossStores.map(
            (st) =>
              `▼ *${st.name}*: Neto *${fmtMillions(st.impactNet, 2, true)}*${
                st.topLosingLever
                  ? ` · Donde más deja ir: *${st.topLosingLever.name}* (${fmtMillions(
                      st.topLosingLever.impact,
                      2
                    )})`
                  : ''
              }`
          )
        : [`✓ Ninguna tienda registra pérdida neta en el rango.`];

    return {
      title: `¿Dónde estamos dejando ir la plata? (${dateRangeLabel})`,
      lines: [
        `• Impacto neto de palancas: *${fmtMillions(analytics.impactAllThree, 2, true)}*.`,
        convLine,
        `• APF: *${fmtDec(analytics.cumAPF, 2)}* vs meta ${fmtDec(
          config.targetAPF,
          2
        )} -> *${fmtMillions(analytics.impactAPF, 2, true)}*`,
        `• PPF: *${fmtCOP(analytics.cumPPF)}* vs meta ${fmtCOP(
          config.targetPPF
        )} -> *${fmtMillions(analytics.impactPPF, 2, true)}*`,
        `• Efecto PPA (Precio/Art.): *${fmtCOP(analytics.cumPPA)}* vs ${fmtCOP(
          analytics.ppaTarget
        )} -> *${fmtMillions(analytics.impactPPA, 2, true)}*`,
        analytics.topLosingLever
          ? `▪ Si llevamos *${analytics.topLosingLever.name}* a la meta, la venta subiría a *${fmtMillions(
              analytics.topLosingLever.simulatedSales,
              1
            )}* (+${fmtMillions(Math.abs(analytics.topLosingLever.impact), 2)}).`
          : `✓ Todas las palancas están en meta.`,
        ``,
        `*Top 3 tiendas que más plata dejan ir por KPIs:*`,
        ...storeLines,
      ],
      actions: [
        {
          label: analytics.topLosingLever
            ? `Atacar ${analytics.topLosingLever.name} con Plan 360°`
            : 'Entrenar KPIs (Plan 360°)',
          type: analytics.topLosingLever ? 'start_coach' : 'preset',
          kpi: analytics.topLosingLever?.key,
          presetId: 'plan_accion',
          storeId: null,
          tone: 'primary',
        },
        {
          label: 'Ver una tienda puntual',
          type: 'pick_store_menu',
          targetTopic: 'store_hub',
          tone: 'secondary',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildRankingMsg = () => {
    const leaders = getLeaderSummaries().filter((l) => l.ppto > 0);
    const hasMultipleLeaders = leaders.length > 1;

    const withPpto = scopedStores.filter((st) => st.ppto > 0);
    const best3 = [...withPpto].sort((a, b) => b.compliance - a.compliance).slice(0, 3);
    const bestIds = new Set(best3.map((s) => s.id));
    const worstPool =
      withPpto.length > 3 ? withPpto.filter((s) => !bestIds.has(s.id)) : withPpto;
    const worst3 = [...worstPool].sort((a, b) => a.debt - b.debt).slice(0, 3);

    const lines = [];
    if (hasMultipleLeaders) {
      const bestLeaders = [...leaders]
        .sort((a, b) => b.compliance - a.compliance)
        .slice(0, 3);
      const worstLeaders = [...leaders]
        .sort((a, b) => a.debt - b.debt)
        .slice(0, 3);

      lines.push(`*Top 3 Líderes (Mejor Cumplimiento):*`);
      bestLeaders.forEach((l) => {
        lines.push(
          `▲ *${l.shortName}* (${l.storesCount} PDV): *${fmtPct(
            l.compliance,
            1
          )}* · Venta ${fmtMillions(l.sales, 1)} (${fmtMillions(l.debt, 1, true)})`
        );
      });
      lines.push(``);
      lines.push(`*Top 3 Líderes con Mayor Deuda (Para Apretar):*`);
      worstLeaders.forEach((l) => {
        lines.push(
          `▼ *${l.shortName}* (${l.storesCount} PDV): *${fmtPct(
            l.compliance,
            1
          )}* · Deuda *${fmtMillions(l.debt, 1, true)}*`
        );
      });
      lines.push(``);
    }

    lines.push(`*Top 3 Tiendas (Mejor Cumplimiento):*`);
    if (best3.length > 0) {
      best3.forEach((st) =>
        lines.push(
          `▲ *${st.name}*: *${fmtPct(st.compliance, 1)}* · Venta ${fmtMillions(
            st.sales,
            1
          )} (${fmtMillions(st.debt, 1, true)})`
        )
      );
    } else {
      lines.push('• Sin datos de presupuesto en el rango.');
    }

    lines.push(``);
    lines.push(`*Top 3 Tiendas con Mayor Deuda (Para Apretar Hoy):*`);
    if (worst3.length > 0) {
      worst3.forEach((st) =>
        lines.push(
          `▼ *${st.name}*: *${fmtPct(st.compliance, 1)}* · Deuda *${fmtMillions(
            st.debt,
            1,
            true
          )}*${st.topLosingLever ? ` · Apretar en: *${st.topLosingLever.name}*` : ''}`
        )
      );
    } else {
      lines.push('• Sin tiendas rezagadas.');
    }

    return {
      title: `Top 3 Mejores vs. Mayor Deuda (${dateRangeLabel})`,
      lines,
      actions: worst3.map((st) => ({
        label: `Historia · ${st.id}`,
        type: 'store_topic_selected',
        storeId: st.id,
        targetTopic: 'historia',
        tone: 'secondary',
      })),
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildYoYMsg = () => {
    if (analytics.lySalesCutoff <= 0) {
      return {
        title: `Variación vs ${prevYear}`,
        lines: [
          `No hay ventas de *${prevYear}* cargadas para *${activeScopeLabel}* en el rango ${dateRangeLabel}.`,
          `▪ Puedes subir la base ${prevYear} en un clic desde *Cargue Masivo (Excel)*.`,
        ],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const withLY = scopedStores.filter((st) => st.salesLY > 0);
    const topGrow = [...withLY]
      .filter((st) => st.varSalesYoY >= 0)
      .sort((a, b) => b.varSalesYoY - a.varSalesYoY)
      .slice(0, 3);
    const topDrop = [...withLY]
      .filter((st) => st.varSalesYoY < 0)
      .sort((a, b) => a.varSalesYoY - b.varSalesYoY)
      .slice(0, 3);

    let driverMsg = 'comportamiento balanceado entre volumen de facturas y ticket promedio.';
    if (analytics.varSalesYoY < 0) {
      if (analytics.varTicketsYoY < analytics.varPPFYoY) {
        driverMsg = `estamos cayendo sobre todo en *volumen de facturas* (${fmtPct(
          analytics.varTicketsYoY,
          1,
          true
        )}): toca apretar *Conversión* (multicliente + Pivot ante el "no hay") y activar base de clientes frecuentes.`;
      } else {
        driverMsg = `estamos cayendo sobre todo en *ticket promedio PPF* (${fmtPct(
          analytics.varPPFYoY,
          1,
          true
        )}): toca apretar *venta Top-Down* (mostrar primero lo más costoso) y argumentos *CBV*.`;
      }
    } else if (analytics.varTicketsYoY > analytics.varPPFYoY) {
      driverMsg = `crecimiento jalado por *más facturas* (${fmtPct(
        analytics.varTicketsYoY,
        1,
        true
      )}).`;
    } else {
      driverMsg = `crecimiento jalado por *mejor ticket promedio PPF* (${fmtPct(
        analytics.varPPFYoY,
        1,
        true
      )}).`;
    }

    return {
      title: `Comparativo vs ${prevYear} (${dateRangeLabel})`,
      lines: [
        `• Venta comparables: *${fmtPct(analytics.varSalesYoY, 1, true)}* (${fmtMillions(
          analytics.comparableSalesCutoff,
          1
        )} vs ${fmtMillions(analytics.lySalesCutoff, 1)} en ${prevYear}${
          analytics.newStoresCount > 0
            ? ` · excl. ${analytics.newStoresCount} tienda${analytics.newStoresCount === 1 ? '' : 's'} nueva${analytics.newStoresCount === 1 ? '' : 's'}`
            : ''
        }).`,
        `• Facturas: *${fmtPct(analytics.varTicketsYoY, 1, true)}* | Unidades: *${fmtPct(
          analytics.varUnitsYoY,
          1,
          true
        )}* | APF: *${fmtPct(analytics.varAPFYoY, 1, true)}* | PPF: *${fmtPct(
          analytics.varPPFYoY,
          1,
          true
        )}*.`,
        `▪ Lectura directa: ${driverMsg}`,
        ``,
        `*Top 3 que más crecen vs ${prevYear}:*`,
        ...(topGrow.length > 0
          ? topGrow.map(
              (st) =>
                `▲ *${st.name}*: *${fmtPct(st.varSalesYoY, 1, true)}* (${fmtMillions(
                  st.sales,
                  1
                )} vs ${fmtMillions(st.salesLY, 1)})`
            )
          : [`• Ninguna tienda crece vs ${prevYear} en este rango.`]),
        ``,
        `*Top 3 que más decrecen vs ${prevYear}:*`,
        ...(topDrop.length > 0
          ? topDrop.map(
              (st) =>
                `▼ *${st.name}*: *${fmtPct(st.varSalesYoY, 1, true)}* (${fmtMillions(
                  st.sales,
                  1
                )} vs ${fmtMillions(st.salesLY, 1)})`
            )
          : [`✓ Ninguna tienda decrece vs ${prevYear}.`]),
      ],
      actions: [
        {
          label: 'Atacar con Plan 360°',
          type: 'preset',
          presetId: 'plan_accion',
          tone: 'primary',
        },
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildActivacionesMsg = () => {
    const { con, sin, deltas } = analytics.activationComparison;
    const actsOnly = analytics.eventSummary
      .filter((e) => e.isActivation && e.sales !== 0)
      .sort((a, b) => b.compliance - a.compliance);

    return {
      title: `Activaciones vs. Días Base (${dateRangeLabel})`,
      lines: [
        `• Con Activación (${con.dias} días): *${fmtMillions(
          con.ventaDiaria,
          2
        )}/día* · Cumpl. *${fmtPct(con.compliance, 1)}* | APF *${fmtDec(
          con.apf,
          2
        )}* | PPF *${fmtThousandsK(con.ppf)}*.`,
        `• Sin Activación (${sin.dias} días): *${fmtMillions(
          sin.ventaDiaria,
          2
        )}/día* · Cumpl. *${fmtPct(sin.compliance, 1)}* | APF *${fmtDec(
          sin.apf,
          2
        )}* | PPF *${fmtThousandsK(sin.ppf)}*.`,
        deltas.ventaDiariaPct !== null
          ? `▪ Efecto de activar: *${fmtPct(
              deltas.ventaDiariaPct,
              1,
              true
            )}* en venta diaria promedio y *${
              deltas.compliancePts !== null
                ? `${deltas.compliancePts > 0 ? '+' : ''}${fmtDec(deltas.compliancePts, 1)} pp`
                : 'N/A'
            }* en cumplimiento.`
          : `▪ Necesitas días con y sin activación en el rango para comparar el efecto.`,
        ...(actsOnly.length > 0
          ? [
              `• Activación más fuerte del rango: *${actsOnly[0].event}* (*${fmtPct(
                actsOnly[0].compliance,
                1
              )}* · Venta ${fmtMillions(actsOnly[0].sales, 1)}).`,
            ]
          : []),
        `▪ Clave de piso (*Letra [R] SERVICE*): de nada sirve tener una gran activación si el equipo no la comunica desde los primeros segundos a cada cliente que entra.`,
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };

  const buildDiasSemanaMsg = () => {
    const valid = analytics.dayTypeSummary.filter((d) => d.ppto > 0);
    if (valid.length === 0) {
      return {
        title: `Rendimiento por Día de la Semana`,
        lines: [`No hay días con presupuesto en el rango ${dateRangeLabel}.`],
        onlyWhenLatest: false,
        copyable: false,
      };
    }

    const byCompDesc = [...valid].sort((a, b) => b.compliance - a.compliance);
    const best = byCompDesc[0];
    const worst = byCompDesc[byCompDesc.length - 1];

    return {
      title: `Comportamiento por Día de la Semana (${dateRangeLabel})`,
      lines: [
        `▲ Día más fuerte: *${best.dayType}* (${best.count} día(s)) -> *${fmtPct(
          best.compliance,
          1
        )}* · Venta *${fmtMillions(best.sales, 1)}* vs Ppto ${fmtMillions(best.ppto, 1)}.`,
        `▼ Día con mayor deuda: *${worst.dayType}* (${worst.count} día(s)) -> *${fmtPct(
          worst.compliance,
          1
        )}* · ${worst.debt < 0 ? 'Deuda' : 'Colchón'} *${fmtMillions(
          worst.debt,
          2,
          true
        )}*.`,
        `▪ *Cómo jugarlos:* En los *${worst.dayType}* activar seguimiento a clientes frecuentes por WhatsApp y cuidar cada persona que entra; en los *${best.dayType}* asegurar *atención multicliente* y agilidad en probador y punto de pago.`,
        ``,
        `*Detalle completo al corte:*`,
        ...valid.map(
          (d) =>
            `• *${d.dayType}* (${d.count}): *${fmtPct(d.compliance, 1)}* | Venta ${fmtMillions(
              d.sales,
              1
            )} (${fmtMillions(d.debt, 1, true)})`
        ),
      ],
      onlyWhenLatest: false,
      copyable: true,
    };
  };


  return {
    getLeaderSummaries,
    getDailySeriesForStory,
    buildHistoriaPromptOrResult,
    getGlobalProjectionStats,
    getStoreProjectionStats,
    buildInvoicesChallengeLines,
    getScopeKpiSnapshot,
    buildPlanKpiMenuMsg,
    buildCoachQuestionMsg,
    buildCoachFinalPlanMsg,
    buildServiceViajeMsg,
    buildStorePickerMsg,
    buildProyeccionPromptOrResult,
    buildChallengeMsg,
    buildDiagnosticoPromptOrResult,
    buildStoreRadiografia,
    buildLeaderSummaryMsg,
    buildStoreHubMsg,
    buildVentaPerdidaMsg,
    buildRankingMsg,
    buildYoYMsg,
    buildActivacionesMsg,
    buildDiasSemanaMsg,
  };
}
