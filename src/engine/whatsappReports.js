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
