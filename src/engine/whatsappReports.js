import {
  fmtCOP,
  fmtMillions,
  fmtThousandsK,
  fmtPct,
  fmtDec,
  fmtInt,
} from '../data';

export function buildExecutiveWhatsAppMessage({
  config,
  analytics,
  activeScopeLabel,
  dateRangeLabel,
  activeMonthName,
  activationFilterLabel,
  isGroupedByLeader,
}) {
  const getActivationFilterLabel = () => activationFilterLabel;
    const bossName = (config.managerName || 'Clara').trim();
    const prevYear = (Number(config.year) || 2026) - 1;

    const newStoresNote =
      analytics.newStoresCount > 0 && !analytics.isSingleNewStore
        ? ` · Comparables (excl. ${analytics.newStoresCount} nueva${analytics.newStoresCount === 1 ? '' : 's'})`
        : '';

    const yoyZoneLine = analytics.isSingleNewStore
      ? `• Var. vs ${prevYear}: *Tienda Nueva* (sin base ${prevYear})`
      : analytics.lySalesCutoff > 0
      ? `• Var. vs ${prevYear}: *${fmtPct(
          analytics.varSalesYoY,
          1,
          true
        )}* (${fmtMillions(analytics.comparableSalesCutoff, 1)} vs ${fmtMillions(
          analytics.lySalesCutoff,
          1
        )}${newStoresNote}) · Unds *${fmtPct(analytics.varUnitsYoY, 1, true)}* | Fact *${fmtPct(
          analytics.varTicketsYoY,
          1,
          true
        )}* | PPF *${fmtPct(analytics.varPPFYoY, 1, true)}*`
      : `• Var. vs ${prevYear}: *Sin base ${prevYear} cargada*`;

    const focusZoneTxt = analytics.topLosingLever
      ? `*${analytics.topLosingLever.name}* (*${fmtMillions(
          analytics.topLosingLever.impact,
          2
        )}*)`
      : `*En meta ✓*`;

    const convLeverLine = analytics.hasTrafficScope
      ? `• Conv. (con sensor): *${fmtPct(
          analytics.cumConversion,
          1
        )}* vs ${fmtPct(config.targetConversion, 1)} -> *${fmtMillions(
          analytics.impactConv,
          2,
          true
        )}*`
      : `• Conv.: *N/A* (sin tráfico cargado)`;

    const storesWithPpto = analytics.storesList.filter((st) => st.ppto > 0);
    const topBestComp = [...storesWithPpto]
      .sort((a, b) => b.compliance - a.compliance)
      .slice(0, 3);
    const bestCompIds = new Set(topBestComp.map((st) => st.id));

    const worstPool =
      storesWithPpto.length > 3
        ? storesWithPpto.filter((st) => !bestCompIds.has(st.id))
        : storesWithPpto;
    const topWorstComp = [...worstPool]
      .sort((a, b) => a.debt - b.debt)
      .slice(0, 3);

    const hasAnyLY = analytics.storesList.some((st) => st.salesLY > 0);
    const topDecreasing = analytics.storesList
      .filter((st) => st.salesLY > 0 && st.varSalesYoY < 0)
      .sort((a, b) => a.varSalesYoY - b.varSalesYoY)
      .slice(0, 3);

    const topOpportunity = analytics.storesList
      .filter((st) => st.topLosingLever !== null)
      .sort((a, b) => a.topLosingLever.impact - b.topLosingLever.impact)
      .slice(0, 3);

    const getLeverDetailTxt = (st) => {
      if (!st.topLosingLever) return '';
      if (st.topLosingLever.name === 'Conversión') {
        return `Conv ${fmtPct(st.conversion || 0, 1)} vs ${fmtPct(
          config.targetConversion,
          1
        )}`;
      }
      if (st.topLosingLever.name === 'APF') {
        return `APF ${fmtDec(st.apf, 2)} vs ${fmtDec(config.targetAPF, 2)}`;
      }
      return `PPF ${fmtCOP(st.ppf)} vs ${fmtCOP(config.targetPPF)}`;
    };

    const leaderRankBlock =
      isGroupedByLeader && analytics.leadersSummary.some((l) => l.ppto > 0)
        ? [
            ``,
            `*TOP 3 LÍDERES (CUMPLIMIENTO / MAYOR DEUDA)*`,
            ...[...analytics.leadersSummary]
              .filter((l) => l.ppto > 0)
              .sort((a, b) => b.compliance - a.compliance)
              .slice(0, 3)
              .map(
                (l) =>
                  `▲ *${l.shortName}*: *${fmtPct(l.compliance, 1)}* (${fmtMillions(
                    l.debt,
                    1,
                    true
                  )})`
              ),
            ...[...analytics.leadersSummary]
              .filter((l) => l.ppto > 0 && l.debt < 0)
              .sort((a, b) => a.debt - b.debt)
              .slice(0, 3)
              .map(
                (l) =>
                  `▼ *${l.shortName}*: *${fmtPct(l.compliance, 1)}* (${fmtMillions(
                    l.debt,
                    1,
                    true
                  )})`
              ),
          ]
        : [];

    const bestCompLines =
      topBestComp.length > 0
        ? topBestComp.map(
            (st) =>
              `▲ *${st.name}*: *${fmtPct(st.compliance, 1)}* (${fmtMillions(
                st.debt,
                1,
                true
              )})`
          )
        : [`• Sin presupuesto cargado en el rango.`];

    const worstCompLines =
      topWorstComp.length > 0
        ? topWorstComp.map(
            (st) =>
              `▼ *${st.name}*: *${fmtPct(st.compliance, 1)}* (${fmtMillions(
                st.debt,
                1,
                true
              )})`
          )
        : [`• Sin tiendas por debajo.`];

    const decreasingLines =
      topDecreasing.length > 0
        ? topDecreasing.map(
            (st) =>
              `▼ *${st.name}*: *${fmtPct(st.varSalesYoY, 1, true)}* (${fmtMillions(
                st.sales,
                1
              )} vs ${fmtMillions(st.salesLY, 1)})`
          )
        : [
            hasAnyLY
              ? `✓ Ninguna tienda decrece vs ${prevYear}.`
              : `• Sin base ${prevYear} cargada.`,
          ];

    const opportunityLines =
      topOpportunity.length > 0
        ? topOpportunity.map(
            (st) =>
              `▼ *${st.name}*: *${st.topLosingLever.name}* (${fmtMillions(
                st.topLosingLever.impact,
                2
              )}) · ${getLeverDetailTxt(st)}`
          )
        : [`✓ Todas las tiendas están en meta en sus indicadores.`];

    const lines = [
      `Hola *${bossName}*, reporte ejecutivo de *${config.zoneCode}* (${dateRangeLabel} · ${activeMonthName} ${config.year}).`,
      `▪ Vista: ${activeScopeLabel} | Filtro: ${getActivationFilterLabel()}`,
      ``,
      `*1. RESUMEN EJECUTIVO*`,
      `• Venta: *${fmtMillions(analytics.cumSalesCutoff, 1)}* vs Ppto *${fmtMillions(
        analytics.cumPptoCutoff,
        1
      )}* (*${fmtPct(analytics.cumCompliance, 1)}* | ${
        analytics.cumDebt < 0 ? 'Deuda' : 'Colchón'
      } *${fmtMillions(analytics.cumDebt, 1, true)}*)`,
      yoyZoneLine,
      `• Venta Perdida Neta: *${fmtMillions(
        analytics.impactAllThree,
        2,
        true
      )}* | Foco: ${focusZoneTxt}`,
      ``,
      `*2. PALANCAS (REAL VS META)*`,
      convLeverLine,
      `• APF: *${fmtDec(analytics.cumAPF, 2)}* vs ${fmtDec(
        config.targetAPF,
        2
      )} -> *${fmtMillions(analytics.impactAPF, 2, true)}*`,
      `• PPF: *${fmtCOP(analytics.cumPPF)}* vs ${fmtCOP(
        config.targetPPF
      )} -> *${fmtMillions(analytics.impactPPF, 2, true)}*`,
      ...leaderRankBlock,
      ``,
      `*3. TOP 3 TIENDAS MEJOR CUMPLIMIENTO*`,
      ...bestCompLines,
      ``,
      `*4. TOP 3 TIENDAS MAYOR DEUDA*`,
      ...worstCompLines,
      ``,
      `*5. TOP 3 MAYOR DECRECIMIENTO VS ${prevYear}*`,
      ...decreasingLines,
      ``,
      `*6. TOP 3 MAYOR OPORTUNIDAD POR INDICADOR*`,
      ...opportunityLines,
      ``,
      `Quedo atento a tus comentarios.`,
    ];

    return lines.join('\n');
}

export function buildStoreWhatsAppMessage(
  st,
  {
    config,
    analytics,
    dateRangeLabel,
    cutoffDateFormatted,
    activeMonthName,
  }
) {
    const prevYear = (Number(config.year) || 2026) - 1;
    const hasConv = st.conversion !== null && st.sTraffic > 0;

    const yoyLine =
      st.salesLY > 0
        ? `• Variación vs ${prevYear}: *${fmtPct(
            st.varSalesYoY,
            1,
            true
          )}* (${fmtMillions(st.sales, 1)} vs ${fmtMillions(
            st.salesLY,
            1
          )} en ${prevYear})`
        : st.isNewStore
        ? `• Variación vs ${prevYear}: *Tienda Nueva* (sin base ${prevYear})`
        : `• Variación vs ${prevYear}: *Sin base ${prevYear}*`;

    const convLine = hasConv
      ? `• Conversión: *${fmtPct(st.conversion, 1)}* (Meta: ${fmtPct(
          config.targetConversion,
          1
        )})`
      : null;

    const lostConvLine = hasConv
      ? `• Por Conversión: *${fmtMillions(st.impactConv, 2, true)}*`
      : null;

    const focusLine = st.topLosingLever
      ? `▼ *Foco prioritario:* Mejorar *${
          st.topLosingLever.name
        }* (${fmtMillions(st.topLosingLever.impact, 2)}) para recuperar venta.`
      : `✓ *Excelente gestión:* Todos los indicadores están en meta.`;

    const lines = [
      `Hola equipo *${st.name}*,`,
      `Te comparto el seguimiento de tu tienda (${dateRangeLabel} · ${activeMonthName} ${config.year}):`,
      ``,
      `*1. PRESUPUESTO, VENTA Y VARIACIÓN ${prevYear}*`,
      `• Ppto Mes: *${fmtMillions(st.monthPptoStore, 1)}*`,
      `• Ppto Rango (${dateRangeLabel}): *${fmtMillions(st.ppto, 1)}*`,
      `• Venta Rango: *${fmtMillions(st.sales, 1)}*`,
      `• % Cumplimiento: *${fmtPct(st.compliance, 1)}*`,
      `• ${st.debt < 0 ? 'Deuda' : 'Colchón'} vs Ppto: *${fmtMillions(
        st.debt,
        2,
        true
      )}*`,
      `• Día de corte (${cutoffDateFormatted}): Venta *${fmtCOP(
        st.cutoffSales
      )}* vs Ppto *${fmtCOP(st.cutoffPpto)}*`,
      yoyLine,
      ``,
      `*2. TUS KPIs COMERCIALES*`,
      ...(convLine ? [convLine] : []),
      `• APF (Art./Fact.): *${fmtDec(st.apf, 2)}* (Meta: ${fmtDec(
        config.targetAPF,
        2
      )})`,
      `• PPF (Ticket Prom.): *${fmtCOP(st.ppf)}* (Meta: ${fmtCOP(
        config.targetPPF
      )})`,
      `• PPA (Precio/Art.): *${fmtCOP(st.ppa)}* (Meta: ${fmtCOP(
        analytics.ppaTarget
      )})`,
      `• Facturas: *${fmtInt(st.tickets)}* | Unidades: *${fmtInt(st.units)}*`,
      ``,
      `*3. VENTA PERDIDA REAL / OPORTUNIDAD*`,
      ...(lostConvLine ? [lostConvLine] : []),
      `• Por APF: *${fmtMillions(st.impactAPF, 2, true)}*`,
      `• Por PPF: *${fmtMillions(st.impactPPF, 2, true)}*`,
      `• Neto tienda: *${fmtMillions(st.impactNet, 2, true)}*`,
      ``,
      focusLine,
      `Vamos con toda por ese cumplimiento.`,
    ];

    return lines.join('\n');
}

const MAX_LEADER_WHATSAPP_CHARS = 2200;

function formatSignedPP(val) {
  const n = Number(val) || 0;
  const sign = n > 0 ? '+' : '';
  return `${sign}${fmtDec(n, 1)} pp`;
}

export function buildLeaderWhatsAppMessage(
  leaderObj,
  {
    leaderStores = [],
    config,
    analytics,
    dateRangeLabel,
    cutoffDateFormatted,
    activeMonthName,
    activationFilterLabel = '',
  }
) {
  const prevYear = (Number(config?.year) || 2026) - 1;
  const targetConv = Number(config?.targetConversion) || 20;
  const targetAPF = Number(config?.targetAPF) || 2.1;
  const targetPPF = Number(config?.targetPPF) || 185000;
  const stores = Array.isArray(leaderStores) ? leaderStores : [];
  const leaderName =
    (leaderObj?.shortName || leaderObj?.leader || 'Jefe de Zona').trim();

  const monthPptoZone = stores.reduce(
    (acc, st) => acc + (Number(st.monthPptoStore) || 0),
    0
  );
  const ppto =
    stores.length > 0
      ? stores.reduce((acc, st) => acc + (Number(st.ppto) || 0), 0)
      : Number(leaderObj?.ppto) || 0;
  const sales =
    stores.length > 0
      ? stores.reduce((acc, st) => acc + (Number(st.sales) || 0), 0)
      : Number(leaderObj?.sales) || 0;
  const cutoffSalesZone = stores.reduce(
    (acc, st) => acc + (Number(st.cutoffSales) || 0),
    0
  );
  const cutoffPptoZone = stores.reduce(
    (acc, st) => acc + (Number(st.cutoffPpto) || 0),
    0
  );
  const compliance = ppto > 0 ? (sales / ppto) * 100 : 0;
  const debt = sales - ppto;

  const comparableStores = stores.filter((st) => (Number(st.salesLY) || 0) > 0);
  const newStores = stores.filter(
    (st) => (Number(st.salesLY) || 0) <= 0 && (Number(st.sales) || 0) !== 0
  );
  const comparableSales = comparableStores.reduce(
    (acc, st) => acc + (Number(st.sales) || 0),
    0
  );
  const salesLY = comparableStores.reduce(
    (acc, st) => acc + (Number(st.salesLY) || 0),
    0
  );
  const units = stores.reduce((acc, st) => acc + (Number(st.units) || 0), 0);
  const tickets = stores.reduce(
    (acc, st) => acc + (Number(st.tickets) || 0),
    0
  );
  const compUnits = comparableStores.reduce(
    (acc, st) => acc + (Number(st.units) || 0),
    0
  );
  const unitsLY = comparableStores.reduce(
    (acc, st) => acc + (Number(st.unitsLY) || 0),
    0
  );
  const compTickets = comparableStores.reduce(
    (acc, st) => acc + (Number(st.tickets) || 0),
    0
  );
  const ticketsLY = comparableStores.reduce(
    (acc, st) => acc + (Number(st.ticketsLY) || 0),
    0
  );

  const sTickets = stores.reduce(
    (acc, st) => acc + (Number(st.sTickets) || 0),
    0
  );
  const sTraffic = stores.reduce(
    (acc, st) => acc + (Number(st.sTraffic) || 0),
    0
  );

  const hasConv = sTraffic > 0;
  const conversion = hasConv ? (sTickets / sTraffic) * 100 : null;
  const apf = tickets > 0 ? units / tickets : 0;
  const ppf = tickets > 0 ? sales / tickets : 0;
  const ppa = units > 0 ? sales / units : 0;
  const compPPF = compTickets > 0 ? comparableSales / compTickets : 0;
  const ppfLY = ticketsLY > 0 ? salesLY / ticketsLY : 0;

  const varSalesYoY =
    salesLY > 0 ? ((comparableSales - salesLY) / salesLY) * 100 : null;
  const varUnitsYoY =
    unitsLY > 0 ? ((compUnits - unitsLY) / unitsLY) * 100 : null;
  const varTicketsYoY =
    ticketsLY > 0 ? ((compTickets - ticketsLY) / ticketsLY) * 100 : null;
  const varPPFYoY = ppfLY > 0 ? ((compPPF - ppfLY) / ppfLY) * 100 : null;

  const impactConv = stores.reduce(
    (acc, st) => acc + (Number(st.impactConv) || 0),
    0
  );
  const impactAPF = stores.reduce(
    (acc, st) => acc + (Number(st.impactAPF) || 0),
    0
  );
  const impactPPF = stores.reduce(
    (acc, st) => acc + (Number(st.impactPPF) || 0),
    0
  );
  const impactNet = stores.reduce(
    (acc, st) => acc + (Number(st.impactNet) || 0),
    0
  );

  const zoneLevers = [
    ...(hasConv ? [{ name: 'Conversión', impact: impactConv }] : []),
    { name: 'APF', impact: impactAPF },
    { name: 'PPF', impact: impactPPF },
  ]
    .filter((lv) => lv.impact < 0)
    .sort((a, b) => a.impact - b.impact);
  const topZoneLever = zoneLevers[0] || null;

  const newStoresNote =
    newStores.length > 0
      ? ` · Comp. (excl. ${newStores.length} nueva${
          newStores.length === 1 ? '' : 's'
        })`
      : '';

  const yoyDetails = [];
  if (varUnitsYoY !== null) yoyDetails.push(`Unds *${fmtPct(varUnitsYoY, 1, true)}*`);
  if (varTicketsYoY !== null) yoyDetails.push(`Fact *${fmtPct(varTicketsYoY, 1, true)}*`);
  if (varPPFYoY !== null) yoyDetails.push(`PPF *${fmtPct(varPPFYoY, 1, true)}*`);

  const yoyZoneLine =
    salesLY > 0
      ? `• Crec. vs ${prevYear}: *${fmtPct(
          varSalesYoY,
          1,
          true
        )}* (${fmtMillions(comparableSales, 1)} vs ${fmtMillions(
          salesLY,
          1
        )}${newStoresNote})${
          yoyDetails.length > 0 ? ` · ${yoyDetails.join(' | ')}` : ''
        }`
      : newStores.length > 0
      ? `• Crec. vs ${prevYear}: *Tiendas Nuevas* (sin base ${prevYear})`
      : `• Crec. vs ${prevYear}: *Sin base ${prevYear} cargada*`;

  // ============================================================================
  // ANÁLISIS CRECEN / DECRECEN POR CADA KPI (VENTA, APF, PPF, CONVERSIÓN)
  // ============================================================================

  // 1) VENTA (vs LY si hay base; si no, vs Ppto)
  const hasSalesLYAny = comparableStores.length > 0;
  const salesGrow = [];
  const salesDrop = [];
  if (hasSalesLYAny) {
    comparableStores.forEach((st) => {
      const v = Number(st.varSalesYoY);
      if (!Number.isFinite(v)) return;
      const entry = {
        name: st.name,
        metric: v,
        line: `• *${st.name}*: *${fmtPct(v, 1, true)}* (${fmtMillions(
          st.sales,
          1
        )} vs ${fmtMillions(st.salesLY, 1)})`,
      };
      if (v > 0) salesGrow.push(entry);
      else if (v < 0) salesDrop.push(entry);
    });
  } else {
    stores
      .filter((st) => st.ppto > 0)
      .forEach((st) => {
        const diff = st.compliance - 100;
        const entry = {
          name: st.name,
          metric: diff,
          line: `• *${st.name}*: *${fmtPct(st.compliance, 1)}* (${fmtMillions(
            st.debt,
            1,
            true
          )})`,
        };
        if (st.compliance >= 100) salesGrow.push(entry);
        else salesDrop.push(entry);
      });
  }
  salesGrow.sort((a, b) => b.metric - a.metric);
  salesDrop.sort((a, b) => a.metric - b.metric);

  // 2) APF (vs LY si hay unitsLY & ticketsLY; si no, vs Meta APF)
  const apfComparableStores = stores.filter(
    (st) => (Number(st.tickets) || 0) > 0 && (Number(st.ticketsLY) || 0) > 0 && (Number(st.unitsLY) || 0) > 0
  );
  const hasAPFLYAny = apfComparableStores.length > 0;
  const apfGrow = [];
  const apfDrop = [];
  if (hasAPFLYAny) {
    apfComparableStores.forEach((st) => {
      const apfLY = st.unitsLY / st.ticketsLY;
      if (apfLY <= 0) return;
      const v = ((st.apf - apfLY) / apfLY) * 100;
      const entry = {
        name: st.name,
        metric: v,
        line: `• *${st.name}*: *${fmtPct(v, 1, true)}* (${fmtDec(
          st.apf,
          2
        )} vs ${fmtDec(apfLY, 2)})`,
      };
      if (v > 0.05) apfGrow.push(entry);
      else if (v < -0.05) apfDrop.push(entry);
    });
  } else {
    stores
      .filter((st) => (Number(st.tickets) || 0) > 0)
      .forEach((st) => {
        const diff = st.apf - targetAPF;
        const entry = {
          name: st.name,
          metric: diff,
          line: `• *${st.name}*: *${fmtDec(st.apf, 2)}* (vs ${fmtDec(
            targetAPF,
            2
          )} meta)`,
        };
        if (diff >= 0) apfGrow.push(entry);
        else apfDrop.push(entry);
      });
  }
  apfGrow.sort((a, b) => b.metric - a.metric);
  apfDrop.sort((a, b) => a.metric - b.metric);

  // 3) PPF (vs LY si hay salesLY & ticketsLY; si no, vs Meta PPF)
  const ppfComparableStores = stores.filter(
    (st) => (Number(st.tickets) || 0) > 0 && (Number(st.ticketsLY) || 0) > 0 && (Number(st.salesLY) || 0) > 0
  );
  const hasPPFLYAny = ppfComparableStores.length > 0;
  const ppfGrow = [];
  const ppfDrop = [];
  if (hasPPFLYAny) {
    ppfComparableStores.forEach((st) => {
      const stPpfLY = st.salesLY / st.ticketsLY;
      if (stPpfLY <= 0) return;
      const v = ((st.ppf - stPpfLY) / stPpfLY) * 100;
      const entry = {
        name: st.name,
        metric: v,
        line: `• *${st.name}*: *${fmtPct(v, 1, true)}* (${fmtThousandsK(
          st.ppf
        )} vs ${fmtThousandsK(stPpfLY)})`,
      };
      if (v > 0.05) ppfGrow.push(entry);
      else if (v < -0.05) ppfDrop.push(entry);
    });
  } else {
    stores
      .filter((st) => (Number(st.tickets) || 0) > 0)
      .forEach((st) => {
        const diff = st.ppf - targetPPF;
        const entry = {
          name: st.name,
          metric: diff,
          line: `• *${st.name}*: *${fmtThousandsK(st.ppf)}* (vs ${fmtThousandsK(
            targetPPF
          )} meta)`,
        };
        if (diff >= 0) ppfGrow.push(entry);
        else ppfDrop.push(entry);
      });
  }
  ppfGrow.sort((a, b) => b.metric - a.metric);
  ppfDrop.sort((a, b) => a.metric - b.metric);

  // 4) CONVERSIÓN (vs LY si hay trafficLY & ticketsLY; si no, vs Meta Conversión)
  const convSensorStores = stores.filter(
    (st) => st.conversion !== null && (Number(st.sTraffic) || 0) > 0
  );
  const convLYStores = convSensorStores.filter(
    (st) => (Number(st.trafficLY) || 0) > 0 && (Number(st.ticketsLY) || 0) > 0
  );
  const hasConvLYAny = convLYStores.length > 0;
  const convGrow = [];
  const convDrop = [];
  if (hasConvLYAny) {
    convLYStores.forEach((st) => {
      const convLY = (st.ticketsLY / st.trafficLY) * 100;
      const diffPP = st.conversion - convLY;
      const entry = {
        name: st.name,
        metric: diffPP,
        line: `• *${st.name}*: *${fmtPct(st.conversion, 1)}* (${formatSignedPP(
          diffPP
        )} vs ${fmtPct(convLY, 1)})`,
      };
      if (diffPP > 0.05) convGrow.push(entry);
      else if (diffPP < -0.05) convDrop.push(entry);
    });
  } else if (convSensorStores.length > 0) {
    convSensorStores.forEach((st) => {
      const diffPP = st.conversion - targetConv;
      const entry = {
        name: st.name,
        metric: diffPP,
        line: `• *${st.name}*: *${fmtPct(st.conversion, 1)}* (${formatSignedPP(
          diffPP
        )} vs meta)`,
      };
      if (diffPP >= 0) convGrow.push(entry);
      else convDrop.push(entry);
    });
  }
  convGrow.sort((a, b) => b.metric - a.metric);
  convDrop.sort((a, b) => a.metric - b.metric);

  const buildKpiSection = ({
    title,
    growLabel,
    dropLabel,
    growList,
    dropList,
    emptyNote,
    limit,
  }) => {
    const out = [``, `*${title}*`];
    if (growList.length === 0 && dropList.length === 0) {
      out.push(`• ${emptyNote}`);
      return out;
    }

    if (growList.length > 0) {
      const shown = growList.slice(0, limit);
      out.push(`🏆 *${growLabel} (${growList.length}):*`);
      shown.forEach((item) => out.push(item.line));
      if (growList.length > shown.length) {
        out.push(`_(+${growList.length - shown.length} más)_`);
      }
    } else {
      out.push(`🏆 *${growLabel} (0)*`);
    }

    if (dropList.length > 0) {
      const shown = dropList.slice(0, limit);
      out.push(`🔻 *${dropLabel} (${dropList.length}):*`);
      shown.forEach((item) => out.push(item.line));
      if (dropList.length > shown.length) {
        out.push(`_(+${dropList.length - shown.length} más)_`);
      }
    } else {
      out.push(`✓ *Ninguna decrece*`);
    }

    return out;
  };

  const filterNote =
    activationFilterLabel &&
    !activationFilterLabel.toLowerCase().includes('sin filtro') &&
    !activationFilterLabel.toLowerCase().includes('todos los días')
      ? [`▪ Filtro activo: ${activationFilterLabel}`]
      : [];

  const newStoresBlock =
    newStores.length > 0
      ? [
          ``,
          `🆕 *Tienda${newStores.length === 1 ? '' : 's'} nueva${
            newStores.length === 1 ? '' : 's'
          } (sin base ${prevYear}):* ${newStores
            .map((st) => `*${st.name}* (${fmtMillions(st.sales, 1)})`)
            .join(', ')}`,
        ]
      : [];

  const closingLine =
    compliance >= 100
      ? `¡Felicitaciones a los equipos que vienen creciendo! Sigamos cuidando los KPIs foco en las tiendas que decrecen para cerrar aún más fuerte.`
      : topZoneLever
      ? `¡Felicitaciones a las tiendas en crecimiento! Enfoquemos plan de acción en las tiendas que decrecen y en mejorar *${topZoneLever.name}* para recuperar la venta. ¡Vamos con toda!`
      : `¡Felicitaciones a las tiendas en crecimiento! Enfoquemos seguimiento en las tiendas que decrecen para cerrar arriba de meta. ¡Vamos con toda!`;

  const renderMessage = (limit) => {
    const isTop3 = Number.isFinite(limit);
    const kpiBlocks = [
      ...buildKpiSection({
        title: hasSalesLYAny ? `VENTA (vs ${prevYear})` : 'VENTA (vs Presupuesto)',
        growLabel: hasSalesLYAny ? 'Crecen' : 'Cumplen meta',
        dropLabel: hasSalesLYAny ? 'Decrecen' : 'Bajo presupuesto',
        growList: salesGrow,
        dropList: salesDrop,
        emptyNote: 'Sin datos de venta comparables aún.',
        limit,
      }),
      ...buildKpiSection({
        title: hasAPFLYAny
          ? `APF (vs ${prevYear})`
          : `APF (vs Meta ${fmtDec(targetAPF, 2)})`,
        growLabel: hasAPFLYAny ? 'Crecen' : 'Sobre meta',
        dropLabel: hasAPFLYAny ? 'Decrecen' : 'Bajo meta',
        growList: apfGrow,
        dropList: apfDrop,
        emptyNote: 'Sin facturas registradas para calcular APF.',
        limit,
      }),
      ...buildKpiSection({
        title: hasPPFLYAny
          ? `PPF (vs ${prevYear})`
          : `PPF (vs Meta ${fmtThousandsK(targetPPF)})`,
        growLabel: hasPPFLYAny ? 'Crecen' : 'Sobre meta',
        dropLabel: hasPPFLYAny ? 'Decrecen' : 'Bajo meta',
        growList: ppfGrow,
        dropList: ppfDrop,
        emptyNote: 'Sin facturas registradas para calcular PPF.',
        limit,
      }),
      ...buildKpiSection({
        title: hasConvLYAny
          ? `CONVERSIÓN (vs ${prevYear})`
          : `CONVERSIÓN (vs Meta ${fmtPct(targetConv, 1)})`,
        growLabel: hasConvLYAny ? 'Crecen' : 'Sobre meta',
        dropLabel: hasConvLYAny ? 'Decrecen' : 'Bajo meta',
        growList: convGrow,
        dropList: convDrop,
        emptyNote: 'Sin datos de tráfico/conversión cargados en esta zona.',
        limit,
      }),
    ];

    const lines = [
      `Hola *${leaderName}*,`,
      `Te comparto el resumen ejecutivo de tu zona (*${stores.length} tienda${
        stores.length === 1 ? '' : 's'
      }*) del *${dateRangeLabel}* (${activeMonthName} ${config.year}).`,
      ...filterNote,
      ``,
      `*1. RESUMEN EJECUTIVO DE TU ZONA*`,
      `• Ppto Mes: *${fmtMillions(monthPptoZone, 1)}* | Ppto Rango: *${fmtMillions(
        ppto,
        1
      )}*`,
      `• Venta Rango: *${fmtMillions(sales, 1)}* (*${fmtPct(compliance, 1)}* | ${
        debt < 0 ? 'Deuda' : 'Colchón'
      } *${fmtMillions(debt, 1, true)}*)`,
      `• Corte (${cutoffDateFormatted}): Venta *${fmtMillions(
        cutoffSalesZone,
        1
      )}* vs Ppto *${fmtMillions(cutoffPptoZone, 1)}*`,
      yoyZoneLine,
      ``,
      `*2. KPIs PRINCIPALES Y OPORTUNIDAD*`,
      hasConv
        ? `• Conversión: *${fmtPct(conversion, 1)}* (Meta: ${fmtPct(
            targetConv,
            1
          )}) -> *${fmtMillions(impactConv, 2, true)}*`
        : `• Conversión: *N/A* (sin tráfico cargado)`,
      `• APF: *${fmtDec(apf, 2)}* (Meta: ${fmtDec(
        targetAPF,
        2
      )}) -> *${fmtMillions(impactAPF, 2, true)}*`,
      `• PPF: *${fmtCOP(ppf)}* (Meta: ${fmtCOP(
        targetPPF
      )}) -> *${fmtMillions(impactPPF, 2, true)}*`,
      `• PPA: *${fmtCOP(ppa)}* (Meta: ${fmtCOP(
        analytics?.ppaTarget || 0
      )}) | Fact: *${fmtInt(tickets)}* · Unds: *${fmtInt(units)}*`,
      `• Venta Perdida Neta: *${fmtMillions(impactNet, 2, true)}* | Foco: ${
        topZoneLever
          ? `*${topZoneLever.name}* (*${fmtMillions(topZoneLever.impact, 2)}*)`
          : `*En meta ✓*`
      }`,
      ``,
      `*3. FELICITACIONES Y FOCO POR KPI${isTop3 ? ' (TOP 3)' : ''}*`,
      ...kpiBlocks,
      ...newStoresBlock,
      ``,
      closingLine,
    ];

    return lines.join('\n');
  };

  const fullMessage = renderMessage(Infinity);
  if (fullMessage.length <= MAX_LEADER_WHATSAPP_CHARS) {
    return fullMessage;
  }
  return renderMessage(3);
}
