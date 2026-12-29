import {
  fmtCOP,
  fmtMillions,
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
      ? `• Crecimiento vs ${prevYear}: *${fmtPct(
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
      ? `• Crecimiento vs ${prevYear}: *Tiendas Nuevas* (sin base ${prevYear})`
      : `• Crecimiento vs ${prevYear}: *Sin base ${prevYear} cargada*`;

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

  // 3. FELICITACIONES: Tiendas que crecen vs LY (y/o cumplen >= 100%)
  const growingStores = comparableStores
    .filter((st) => (Number(st.varSalesYoY) || 0) > 0)
    .sort((a, b) => b.varSalesYoY - a.varSalesYoY);
  const compliantStores = stores
    .filter((st) => st.ppto > 0 && st.compliance >= 100)
    .sort((a, b) => b.compliance - a.compliance);

  const congratsLines = [];
  if (growingStores.length > 0) {
    growingStores.slice(0, 5).forEach((st) => {
      congratsLines.push(
        `🏆 *${st.name}*: Crec. *${fmtPct(st.varSalesYoY, 1, true)}* | Cump. *${fmtPct(
          st.compliance,
          1
        )}* (${fmtMillions(st.sales, 1)})`
      );
    });
    if (growingStores.length > 5) {
      congratsLines.push(
        `• ¡Y *+${growingStores.length - 5} tienda(s) más* creciendo vs ${prevYear}!`
      );
    }
  } else if (compliantStores.length > 0) {
    compliantStores.slice(0, 5).forEach((st) => {
      congratsLines.push(
        `🏆 *${st.name}*: Cump. *${fmtPct(st.compliance, 1)}* (${fmtMillions(
          st.debt,
          1,
          true
        )} vs Ppto)`
      );
    });
  } else {
    const topCompFallback = [...stores]
      .filter((st) => st.ppto > 0)
      .sort((a, b) => b.compliance - a.compliance)
      .slice(0, 2);
    if (topCompFallback.length > 0) {
      topCompFallback.forEach((st) => {
        congratsLines.push(
          `⭐ *${st.name}* lidera la zona con *${fmtPct(
            st.compliance,
            1
          )}* de cumplimiento (${fmtMillions(st.sales, 1)}).`
        );
      });
    } else {
      congratsLines.push(`• Sin tiendas con crecimiento o cumplimiento registrado aún.`);
    }
  }

  if (newStores.length > 0) {
    const newNames = newStores
      .slice(0, 3)
      .map((st) => `*${st.name}* (${fmtMillions(st.sales, 1)})`)
      .join(', ');
    congratsLines.push(
      `🆕 Tienda${newStores.length === 1 ? '' : 's'} nueva${
        newStores.length === 1 ? '' : 's'
      }: ${newNames}${newStores.length > 3 ? ` +${newStores.length - 3} más` : ''}`
    );
  }

  // 4. FOCO PRIORITARIO: Tiendas que decrecen vs LY y/o con mayor deuda vs Ppto
  const decreasingStores = comparableStores
    .filter((st) => (Number(st.varSalesYoY) || 0) < 0)
    .sort((a, b) => a.varSalesYoY - b.varSalesYoY);
  const focusLines = [];
  const listedFocusIds = new Set();

  if (decreasingStores.length > 0) {
    decreasingStores.slice(0, 5).forEach((st) => {
      listedFocusIds.add(st.id);
      const leverTxt = st.topLosingLever
        ? ` · Foco: *${st.topLosingLever.name}* (${getLeverDetailTxt(st)})`
        : '';
      focusLines.push(
        `🔻 *${st.name}*: *${fmtPct(st.varSalesYoY, 1, true)}* vs ${prevYear} | Cump. *${fmtPct(
          st.compliance,
          1
        )}* (${fmtMillions(st.debt, 1, true)})${leverTxt}`
      );
    });
    if (decreasingStores.length > 5) {
      focusLines.push(
        `• (+${decreasingStores.length - 5} tienda(s) más decreciendo vs ${prevYear})`
      );
    }
  } else if (comparableStores.length > 0) {
    focusLines.push(`✓ ¡Excelente! Ninguna tienda comparable decrece vs ${prevYear}.`);
  }

  const extraDebtStores = stores
    .filter((st) => st.ppto > 0 && st.debt < 0 && !listedFocusIds.has(st.id))
    .sort((a, b) => a.debt - b.debt)
    .slice(0, 3);

  extraDebtStores.forEach((st) => {
    const leverTxt = st.topLosingLever
      ? ` · Foco: *${st.topLosingLever.name}* (${getLeverDetailTxt(st)})`
      : '';
    focusLines.push(
      `⚠️ *${st.name}*: Cump. *${fmtPct(st.compliance, 1)}* (Deuda *${fmtMillions(
        st.debt,
        1,
        true
      )}*)${leverTxt}`
    );
  });

  if (focusLines.length === 0) {
    focusLines.push(`✓ ¡Todas las tiendas de la zona van al día en presupuesto y crecimiento!`);
  }

  // 5. ESTADO RÁPIDO TIENDA POR TIENDA
  const storeQuickLines = [...stores]
    .sort((a, b) => b.compliance - a.compliance || b.sales - a.sales)
    .map((st) => {
      const dot =
        st.ppto <= 0
          ? '⚪'
          : st.compliance >= 100
          ? '🟢'
          : st.compliance >= 92
          ? '🟡'
          : '🔴';
      const yoyTag =
        st.salesLY > 0
          ? `LY ${fmtPct(st.varSalesYoY, 1, true)}`
          : st.isNewStore
          ? 'Nueva'
          : 'Sin LY';
      return `${dot} *${st.name}*: *${fmtPct(st.compliance, 1)}* | ${fmtMillions(
        st.sales,
        1
      )} | ${yoyTag}`;
    });

  const filterNote =
    activationFilterLabel &&
    !activationFilterLabel.toLowerCase().includes('sin filtro') &&
    !activationFilterLabel.toLowerCase().includes('todos los días')
      ? [`▪ Filtro activo: ${activationFilterLabel}`]
      : [];

  const closingLine =
    compliance >= 100
      ? `¡Felicitaciones por el resultado de la zona! Mantengamos el ritmo en las ganadoras y acompañemos de cerca las tiendas foco para cerrar aún más fuerte.`
      : topZoneLever
      ? `Enfoquemos plan de acción inmediato en las tiendas con oportunidad y en mejorar *${topZoneLever.name}* para recuperar la venta. ¡Vamos con toda!`
      : `Enfoquemos seguimiento diario en las tiendas con mayor brecha para cerrar arriba de meta. ¡Vamos con toda!`;

  const lines = [
    `Hola *${leaderName}*,`,
    `Te comparto el resumen ejecutivo de tu zona (*${stores.length} tienda${
      stores.length === 1 ? '' : 's'
    }*) del *${dateRangeLabel}* (${activeMonthName} ${config.year}).`,
    ...filterNote,
    ``,
    `*1. RESUMEN EJECUTIVO DE TU ZONA*`,
    `• Ppto Mes Zona: *${fmtMillions(monthPptoZone, 1)}* | Ppto Rango: *${fmtMillions(
      ppto,
      1
    )}*`,
    `• Venta Rango: *${fmtMillions(sales, 1)}* (*${fmtPct(compliance, 1)}* | ${
      debt < 0 ? 'Deuda' : 'Colchón'
    } *${fmtMillions(debt, 1, true)}*)`,
    `• Día de corte (${cutoffDateFormatted}): Venta *${fmtMillions(
      cutoffSalesZone,
      1
    )}* vs Ppto *${fmtMillions(cutoffPptoZone, 1)}*`,
    yoyZoneLine,
    ``,
    `*2. KPIs PRINCIPALES Y OPORTUNIDAD*`,
    hasConv
      ? `• Conversión (con sensor): *${fmtPct(conversion, 1)}* (Meta: ${fmtPct(
          config.targetConversion,
          1
        )}) -> *${fmtMillions(impactConv, 2, true)}*`
      : `• Conversión: *N/A* (sin tráfico cargado)`,
    `• APF (Art./Fact.): *${fmtDec(apf, 2)}* (Meta: ${fmtDec(
      config.targetAPF,
      2
    )}) -> *${fmtMillions(impactAPF, 2, true)}*`,
    `• PPF (Ticket Prom.): *${fmtCOP(ppf)}* (Meta: ${fmtCOP(
      config.targetPPF
    )}) -> *${fmtMillions(impactPPF, 2, true)}*`,
    `• PPA: *${fmtCOP(ppa)}* (Meta: ${fmtCOP(
      analytics?.ppaTarget || 0
    )}) | Fact: *${fmtInt(tickets)}* · Unds: *${fmtInt(units)}*`,
    `• Venta Perdida Neta Zona: *${fmtMillions(impactNet, 2, true)}* | Foco: ${
      topZoneLever
        ? `*${topZoneLever.name}* (*${fmtMillions(topZoneLever.impact, 2)}*)`
        : `*En meta ✓*`
    }`,
    ``,
    `*3. ¡FELICITACIONES! TIENDAS QUE CRECEN / DESTACAN*`,
    ...congratsLines,
    ``,
    `*4. FOCO PRIORITARIO (DECRECIMIENTO / DEUDA)*`,
    ...focusLines,
    ...(storeQuickLines.length > 0
      ? [``, `*5. ESTADO POR TIENDA (${stores.length} PDV)*`, ...storeQuickLines]
      : []),
    ``,
    closingLine,
  ];

  return lines.join('\n');
}
