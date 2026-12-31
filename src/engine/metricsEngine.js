import {
  getWeekDefinitions,
  getDayMetadata,
  matchesEventFilter,
  isActivationEvent,
  getShortLeaderName,
  getMaxValidConversion,
  isTrafficValidForConversion,
  EVENT_ORDER,
  DAY_TYPE_SORT_ORDER,
} from '../data';
import { filterListByMultiFilter } from '../utils/multiFilter';

/**
 * Motor puro de cálculos financieros y KPIs nacionales (con protección NaN).
 */
export function computeDashboardAnalytics({
  records,
  config,
  eventsMap,
  effectiveStartDay,
  effectiveCutoffDay,
  storeFilter,
  activationFilter,
  visibleStores,
  activeCatalogStores,
  daysCount,
}) {
    const convTargetPct = Number(config.targetConversion) || 20;
    const convTargetFrac = convTargetPct / 100;
    const maxValidConvPct = getMaxValidConversion(config);
    const apfTarget = Number(config.targetAPF) || 2.1;
    const ppfTarget = Number(config.targetPPF) || 185000;
    const ppaTarget = apfTarget > 0 ? ppfTarget / apfTarget : 90000;
    const weekDefs = getWeekDefinitions(config.year, config.monthNum);

    const activeStores = filterListByMultiFilter(
      visibleStores,
      storeFilter,
      (s) => s.id
    );

    const dayMetaList = Array.from({ length: daysCount }, (_, idx) => {
      const day = idx + 1;
      const meta = getDayMetadata(
        day,
        config.year,
        config.monthNum,
        config.holidays,
        eventsMap
      );
      return {
        ...meta,
        matchesFilter: matchesEventFilter(meta, activationFilter),
      };
    });

    // Tiendas comparables (con base LY en el rango activo) para variaciones diarias consistentes con el acumulado
    const comparableStoreIdSet = new Set();
    activeStores.forEach((st) => {
      const rows = records.stores[st.id] || [];
      let stSalesLY = 0;
      for (let idx = effectiveStartDay - 1; idx < effectiveCutoffDay; idx++) {
        const r = rows[idx];
        if (!r || !dayMetaList[idx]?.matchesFilter) continue;
        stSalesLY += Number(r.salesLY) || 0;
      }
      if (stSalesLY > 0) comparableStoreIdSet.add(st.id);
    });

    let cumPpto = 0;
    let cumSales = 0;

    const dailyAll = dayMetaList.map((meta, idx) => {
      const day = meta.day;
      const matchesFilter = meta.matchesFilter;

      let ppto = 0;
      let sales = 0;
      let units = 0;
      let tickets = 0;
      let traffic = 0;
      let salesLY = 0;
      let unitsLY = 0;
      let ticketsLY = 0;
      let trafficLY = 0;

      let comparableSales = 0;
      let comparableUnits = 0;
      let comparableTickets = 0;
      let comparableSensorTickets = 0;
      let comparableSensorTraffic = 0;
      let lySensorTickets = 0;
      let lySensorTraffic = 0;

      let sensorSales = 0;
      let sensorTickets = 0;
      let sensorTraffic = 0;
      let excludedTrafficCount = 0;

      let noSensorSales = 0;
      let noSensorTickets = 0;

      activeStores.forEach((st) => {
        const r = records.stores[st.id]?.[idx] || {};
        const rPpto = Number(r.ppto) || 0;
        const rSales = Number(r.sales) || 0;
        const rUnits = Number(r.units) || 0;
        const rTickets = Number(r.tickets) || 0;
        const rTraffic = Number(r.traffic) || 0;
        const rSalesLY = Number(r.salesLY) || 0;
        const rUnitsLY = Number(r.unitsLY) || 0;
        const rTicketsLY = Number(r.ticketsLY) || 0;
        const rTrafficLY = Number(r.trafficLY) || 0;

        const validTraffic = isTrafficValidForConversion(
          rTickets,
          rTraffic,
          maxValidConvPct
        );
        const validTrafficLY = isTrafficValidForConversion(
          rTicketsLY,
          rTrafficLY,
          maxValidConvPct
        );

        ppto += rPpto;
        sales += rSales;
        units += rUnits;
        tickets += rTickets;
        traffic += rTraffic;
        salesLY += rSalesLY;
        unitsLY += rUnitsLY;
        ticketsLY += rTicketsLY;
        trafficLY += rTrafficLY;

        if (comparableStoreIdSet.has(st.id)) {
          comparableSales += rSales;
          comparableUnits += rUnits;
          comparableTickets += rTickets;
          if (validTraffic) {
            comparableSensorTickets += rTickets;
            comparableSensorTraffic += rTraffic;
          }
          if (validTrafficLY) {
            lySensorTickets += rTicketsLY;
            lySensorTraffic += rTrafficLY;
          }
        }

        // La conversión solo incluye días con tráfico válido (Entradas > 0 y Conv <= tope máximo real)
        if (validTraffic) {
          sensorSales += rSales;
          sensorTickets += rTickets;
          sensorTraffic += rTraffic;
        } else {
          noSensorSales += rSales;
          noSensorTickets += rTickets;
          if (rTraffic > 0) {
            excludedTrafficCount += 1;
          }
        }
      });

      if (matchesFilter && day >= effectiveStartDay && day <= effectiveCutoffDay) {
        cumPpto += ppto;
        cumSales += sales;
      }

      const complianceDay = ppto > 0 ? (sales / ppto) * 100 : 0;
      const complianceCum = cumPpto > 0 ? (cumSales / cumPpto) * 100 : 0;
      const debtDay = sales - ppto;
      const debtCum = cumSales - cumPpto;

      const conversion =
        sensorTraffic > 0 ? (sensorTickets / sensorTraffic) * 100 : 0;
      const apf = tickets > 0 ? units / tickets : 0;
      const ppf = tickets > 0 ? sales / tickets : 0;
      const ppa = units > 0 ? sales / units : 0;
      const sensorPPF = sensorTickets > 0 ? sensorSales / sensorTickets : ppf;

      const compAPF = comparableTickets > 0 ? comparableUnits / comparableTickets : apf;
      const compPPF = comparableTickets > 0 ? comparableSales / comparableTickets : ppf;
      const compConv =
        comparableSensorTraffic > 0
          ? (comparableSensorTickets / comparableSensorTraffic) * 100
          : conversion;

      const apfLY = ticketsLY > 0 && unitsLY > 0 ? unitsLY / ticketsLY : null;
      const ppfLY = ticketsLY > 0 && salesLY > 0 ? salesLY / ticketsLY : null;
      const convLY =
        lySensorTraffic > 0 && lySensorTickets > 0
          ? (lySensorTickets / lySensorTraffic) * 100
          : null;

      const varSalesYoY =
        salesLY > 0 ? ((comparableSales - salesLY) / salesLY) * 100 : null;
      const varAPFYoY =
        apfLY !== null && comparableTickets > 0
          ? ((compAPF - apfLY) / apfLY) * 100
          : null;
      const varPPFYoY =
        ppfLY !== null && comparableTickets > 0
          ? ((compPPF - ppfLY) / ppfLY) * 100
          : null;
      const varConvPP =
        convLY !== null && sensorTraffic > 0 ? compConv - convLY : null;

      const varConvVsMetaPP =
        sensorTraffic > 0 ? conversion - convTargetPct : null;
      const varAPFVsMetaPct =
        tickets > 0 && apfTarget > 0 ? ((apf - apfTarget) / apfTarget) * 100 : null;
      const varPPFVsMetaPct =
        tickets > 0 && ppfTarget > 0 ? ((ppf - ppfTarget) / ppfTarget) * 100 : null;

      const hasData = sales !== 0 || tickets !== 0 || traffic > 0;
      const lostConv =
        sensorTraffic > 0 && sensorTickets > 0
          ? (sensorTickets - sensorTraffic * convTargetFrac) * sensorPPF
          : 0;
      const lostAPF =
        tickets > 0 && units !== 0 ? (units - tickets * apfTarget) * ppa : 0;
      const lostPPF =
        tickets > 0 && sales !== 0 ? sales - tickets * ppfTarget : 0;
      const lostPPA =
        units > 0 && sales !== 0 ? sales - units * ppaTarget : 0;

      const lostSensorAllThree =
        sensorTraffic > 0
          ? sensorSales - sensorTraffic * convTargetFrac * ppfTarget
          : 0;
      const lostNoSensorNet =
        noSensorTickets > 0 ? noSensorSales - noSensorTickets * ppfTarget : 0;
      const lostAllThree = hasData ? lostSensorAllThree + lostNoSensorNet : 0;

      return {
        ...meta,
        matchesFilter,
        ppto,
        sales,
        pptoM: Number((ppto / 1_000_000).toFixed(2)),
        salesM: Number((sales / 1_000_000).toFixed(2)),
        units,
        tickets,
        traffic,
        salesLY,
        unitsLY,
        ticketsLY,
        trafficLY,
        comparableSales,
        apfLY,
        ppfLY,
        convLY,
        varSalesYoY,
        varAPFYoY,
        varPPFYoY,
        varConvPP,
        varConvVsMetaPP,
        varAPFVsMetaPct,
        varPPFVsMetaPct,
        sensorSales,
        sensorTickets,
        sensorTraffic,
        excludedTrafficCount,
        noSensorSales,
        noSensorTickets,
        cumPpto,
        cumSales,
        complianceDay,
        complianceCum,
        debtDay,
        debtCum,
        conversion,
        apf,
        ppf,
        ppa,
        hasData,
        lostConv,
        lostAPF,
        lostPPF,
        lostPPA,
        lostAllThree,
      };
    });

    const sliceToCutoffAll = dailyAll.slice(
      effectiveStartDay - 1,
      effectiveCutoffDay
    );
    const sliceToCutoff = sliceToCutoffAll.filter((d) => d.matchesFilter);
    const daily = sliceToCutoff;
    const cutoffRow = dailyAll[effectiveCutoffDay - 1] || dailyAll[0];

    const cumSensorTrafficCutoff = sliceToCutoff.reduce(
      (acc, d) => acc + (Number(d.sensorTraffic) || 0),
      0
    );
    const hasTrafficScope =
      cumSensorTrafficCutoff > 0 || activeStores.some((s) => s.cia === '1');

    const summarizeBucket = (bucketDays) => {
      const dias = bucketDays.length;
      const diasConVenta = bucketDays.filter((d) => d.sales !== 0).length;
      const divisor = diasConVenta > 0 ? diasConVenta : dias;
      const ppto = bucketDays.reduce((a, d) => a + (Number(d.ppto) || 0), 0);
      const sales = bucketDays.reduce((a, d) => a + (Number(d.sales) || 0), 0);
      const units = bucketDays.reduce((a, d) => a + (Number(d.units) || 0), 0);
      const tickets = bucketDays.reduce((a, d) => a + (Number(d.tickets) || 0), 0);
      const sTickets = bucketDays.reduce((a, d) => a + (Number(d.sensorTickets) || 0), 0);
      const sTraffic = bucketDays.reduce((a, d) => a + (Number(d.sensorTraffic) || 0), 0);
      const ventaDiaria = divisor > 0 ? sales / divisor : 0;
      const compliance = ppto > 0 ? (sales / ppto) * 100 : 0;
      const conversion = sTraffic > 0 ? (sTickets / sTraffic) * 100 : 0;
      const apf = tickets > 0 ? units / tickets : 0;
      const ppf = tickets > 0 ? sales / tickets : 0;

      return {
        dias,
        diasConVenta,
        ppto,
        sales,
        ventaDiaria,
        compliance,
        conversion,
        apf,
        ppf,
        traffic: sTraffic,
      };
    };

    const conStats = summarizeBucket(sliceToCutoffAll.filter((d) => d.hasActivation));
    const sinStats = summarizeBucket(sliceToCutoffAll.filter((d) => !d.hasActivation));
    const calcRelDelta = (a, b) => (b > 0 ? ((a - b) / b) * 100 : null);

    const activationComparison = {
      con: conStats,
      sin: sinStats,
      deltas: {
        ventaDiariaPct: calcRelDelta(conStats.ventaDiaria, sinStats.ventaDiaria),
        compliancePts:
          conStats.dias > 0 && sinStats.dias > 0
            ? conStats.compliance - sinStats.compliance
            : null,
        conversionPts:
          hasTrafficScope && conStats.traffic > 0 && sinStats.traffic > 0
            ? conStats.conversion - sinStats.conversion
            : null,
        apfPct: calcRelDelta(conStats.apf, sinStats.apf),
        ppfPct: calcRelDelta(conStats.ppf, sinStats.ppf),
      },
    };

    const monthPpto = dailyAll
      .filter((d) => d.matchesFilter)
      .reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);
    const cumPptoCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);
    const cumSalesCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.sales) || 0), 0);
    const cumUnitsCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.units) || 0), 0);
    const cumTicketsCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.tickets) || 0), 0);
    const cumTrafficCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.traffic) || 0), 0);

    const cumSensorSalesCutoff = sliceToCutoff.reduce(
      (acc, d) => acc + (Number(d.sensorSales) || 0),
      0
    );
    const cumSensorTicketsCutoff = sliceToCutoff.reduce(
      (acc, d) => acc + (Number(d.sensorTickets) || 0),
      0
    );
    const cumNoSensorSalesCutoff = sliceToCutoff.reduce(
      (acc, d) => acc + (Number(d.noSensorSales) || 0),
      0
    );
    const cumNoSensorTicketsCutoff = sliceToCutoff.reduce(
      (acc, d) => acc + (Number(d.noSensorTickets) || 0),
      0
    );

    const lySalesCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.salesLY) || 0), 0);
    const lyUnitsCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.unitsLY) || 0), 0);
    const lyTicketsCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.ticketsLY) || 0), 0);
    const lyTrafficCutoff = sliceToCutoff.reduce((acc, d) => acc + (Number(d.trafficLY) || 0), 0);

    // Crecimiento YoY Comparables (Same-Store): excluye tiendas nuevas sin ventas el año pasado
    let comparableSalesCutoff = 0;
    let comparableUnitsCutoff = 0;
    let comparableTicketsCutoff = 0;
    let comparableTrafficCutoff = 0;
    let comparableSensorTicketsCutoff = 0;
    let comparableSensorTrafficCutoff = 0;
    let lySensorTicketsCutoff = 0;
    let lySensorTrafficCutoff = 0;
    let comparableStoresCount = 0;
    let newStoresCount = 0;
    let newStoresSales = 0;

    activeStores.forEach((st) => {
      const rows = records.stores[st.id] || [];
      let stSales = 0;
      let stUnits = 0;
      let stTickets = 0;
      let stTraffic = 0;
      let stSensorTickets = 0;
      let stSensorTraffic = 0;
      let stSalesLY = 0;
      let stSensorTicketsLY = 0;
      let stSensorTrafficLY = 0;

      for (let idx = effectiveStartDay - 1; idx < effectiveCutoffDay; idx++) {
        const r = rows[idx];
        if (!r || !dailyAll[idx]?.matchesFilter) continue;
        const rSales = Number(r.sales) || 0;
        const rUnits = Number(r.units) || 0;
        const rTickets = Number(r.tickets) || 0;
        const rTraffic = Number(r.traffic) || 0;
        const rSalesLY = Number(r.salesLY) || 0;
        const rTrafficLY = Number(r.trafficLY) || 0;

        stSales += rSales;
        stUnits += rUnits;
        stTickets += rTickets;
        stTraffic += rTraffic;
        stSalesLY += rSalesLY;

        if (isTrafficValidForConversion(rTickets, rTraffic, maxValidConvPct)) {
          stSensorTickets += rTickets;
          stSensorTraffic += rTraffic;
        }
        const rTicketsLY = Number(r.ticketsLY) || 0;
        if (isTrafficValidForConversion(rTicketsLY, rTrafficLY, maxValidConvPct)) {
          stSensorTicketsLY += rTicketsLY;
          stSensorTrafficLY += rTrafficLY;
        }
      }

      if (stSalesLY > 0) {
        comparableStoresCount += 1;
        comparableSalesCutoff += stSales;
        comparableUnitsCutoff += stUnits;
        comparableTicketsCutoff += stTickets;
        comparableTrafficCutoff += stTraffic;
        comparableSensorTicketsCutoff += stSensorTickets;
        comparableSensorTrafficCutoff += stSensorTraffic;
        lySensorTicketsCutoff += stSensorTicketsLY;
        lySensorTrafficCutoff += stSensorTrafficLY;
      } else if (stSales !== 0) {
        newStoresCount += 1;
        newStoresSales += stSales;
      }
    });

    const isSingleNewStore = activeStores.length === 1 && newStoresCount === 1;

    const cumCompliance =
      cumPptoCutoff > 0 ? (cumSalesCutoff / cumPptoCutoff) * 100 : 0;
    const cumDebt = cumSalesCutoff - cumPptoCutoff;

    const cumConversion =
      cumSensorTrafficCutoff > 0
        ? (cumSensorTicketsCutoff / cumSensorTrafficCutoff) * 100
        : 0;
    const cumAPF = cumTicketsCutoff > 0 ? cumUnitsCutoff / cumTicketsCutoff : 0;
    const cumPPF = cumTicketsCutoff > 0 ? cumSalesCutoff / cumTicketsCutoff : 0;
    const cumPPA = cumUnitsCutoff > 0 ? cumSalesCutoff / cumUnitsCutoff : 0;
    const cumSensorPPF =
      cumSensorTicketsCutoff > 0
        ? cumSensorSalesCutoff / cumSensorTicketsCutoff
        : cumPPF;

    const compConvCutoff =
      comparableSensorTrafficCutoff > 0
        ? (comparableSensorTicketsCutoff / comparableSensorTrafficCutoff) * 100
        : 0;
    const compAPFCutoff =
      comparableTicketsCutoff > 0
        ? comparableUnitsCutoff / comparableTicketsCutoff
        : 0;
    const compPPFCutoff =
      comparableTicketsCutoff > 0
        ? comparableSalesCutoff / comparableTicketsCutoff
        : 0;
    const compPPACutoff =
      comparableUnitsCutoff > 0
        ? comparableSalesCutoff / comparableUnitsCutoff
        : 0;

    const lyConvCutoff =
      lySensorTrafficCutoff > 0
        ? (lySensorTicketsCutoff / lySensorTrafficCutoff) * 100
        : 0;
    const lyAPFCutoff =
      lyTicketsCutoff > 0 ? lyUnitsCutoff / lyTicketsCutoff : 0;
    const lyPPFCutoff =
      lyTicketsCutoff > 0 ? lySalesCutoff / lyTicketsCutoff : 0;
    const lyPPACutoff =
      lyUnitsCutoff > 0 ? lySalesCutoff / lyUnitsCutoff : 0;

    const varSalesYoY =
      lySalesCutoff > 0
        ? ((comparableSalesCutoff - lySalesCutoff) / lySalesCutoff) * 100
        : 0;
    const varUnitsYoY =
      lyUnitsCutoff > 0
        ? ((comparableUnitsCutoff - lyUnitsCutoff) / lyUnitsCutoff) * 100
        : 0;
    const varTicketsYoY =
      lyTicketsCutoff > 0
        ? ((comparableTicketsCutoff - lyTicketsCutoff) / lyTicketsCutoff) * 100
        : 0;
    const varTrafficYoY =
      lyTrafficCutoff > 0
        ? ((comparableTrafficCutoff - lyTrafficCutoff) / lyTrafficCutoff) * 100
        : 0;
    const varConvPP =
      lyConvCutoff > 0 || compConvCutoff > 0 ? compConvCutoff - lyConvCutoff : 0;
    const varPPFYoY =
      lyPPFCutoff > 0 ? ((compPPFCutoff - lyPPFCutoff) / lyPPFCutoff) * 100 : 0;
    const varAPFYoY =
      lyAPFCutoff > 0 ? ((compAPFCutoff - lyAPFCutoff) / lyAPFCutoff) * 100 : 0;
    const varPPAYoY =
      lyPPACutoff > 0 ? ((compPPACutoff - lyPPACutoff) / lyPPACutoff) * 100 : 0;

    const hasActivityCutoff =
      cumSalesCutoff !== 0 || cumTicketsCutoff !== 0 || cumTrafficCutoff > 0;

    const impactConv =
      cumSensorTrafficCutoff > 0 && cumSensorTicketsCutoff > 0
        ? (cumSensorTicketsCutoff - cumSensorTrafficCutoff * convTargetFrac) *
          cumSensorPPF
        : 0;
    const impactAPF =
      cumTicketsCutoff > 0 && cumUnitsCutoff !== 0
        ? (cumUnitsCutoff - cumTicketsCutoff * apfTarget) * cumPPA
        : 0;
    const impactPPF =
      cumTicketsCutoff > 0 && cumSalesCutoff !== 0
        ? cumSalesCutoff - cumTicketsCutoff * ppfTarget
        : 0;
    const impactPPA =
      cumUnitsCutoff > 0 && cumSalesCutoff !== 0
        ? cumSalesCutoff - cumUnitsCutoff * ppaTarget
        : 0;

    const impactAllThreeSensor =
      cumSensorTrafficCutoff > 0
        ? cumSensorSalesCutoff -
          cumSensorTrafficCutoff * convTargetFrac * ppfTarget
        : 0;
    const impactAllThreeNoSensor =
      cumNoSensorTicketsCutoff > 0
        ? cumNoSensorSalesCutoff - cumNoSensorTicketsCutoff * ppfTarget
        : 0;
    const impactAllThree = hasActivityCutoff
      ? impactAllThreeSensor + impactAllThreeNoSensor
      : 0;

    const getLeverStatus = (hasData, impactVal, isNotApplicable = false) => {
      if (isNotApplicable) return { label: 'SIN TRÁFICO', tone: 'neutral' };
      if (!hasData) return { label: 'SIN DATOS', tone: 'neutral' };
      if (impactVal >= 0) return { label: 'EN META', tone: 'green' };
      return { label: 'NEGATIVO', tone: 'red' };
    };

    const levers = [
      {
        key: 'conv',
        name: 'Conversión',
        impact: impactConv,
        actual: cumConversion,
        target: config.targetConversion,
        simulatedSales: cumSalesCutoff - impactConv,
        notApplicable: !hasTrafficScope,
        status: getLeverStatus(
          cumSensorTrafficCutoff > 0 && cumSensorTicketsCutoff > 0,
          impactConv,
          !hasTrafficScope
        ),
      },
      {
        key: 'apf',
        name: 'APF',
        impact: impactAPF,
        actual: cumAPF,
        target: apfTarget,
        simulatedSales: cumSalesCutoff - impactAPF,
        notApplicable: false,
        status: getLeverStatus(
          cumTicketsCutoff > 0 && cumUnitsCutoff !== 0,
          impactAPF
        ),
      },
      {
        key: 'ppf',
        name: 'PPF',
        impact: impactPPF,
        actual: cumPPF,
        target: ppfTarget,
        simulatedSales: cumSalesCutoff - impactPPF,
        notApplicable: false,
        status: getLeverStatus(
          cumTicketsCutoff > 0 && cumSalesCutoff !== 0,
          impactPPF
        ),
      },
    ];

    const losingLevers = levers.filter((l) => !l.notApplicable && l.impact < -1);
    losingLevers.sort((a, b) => a.impact - b.impact);
    const topLosingLever = losingLevers[0] || null;

    // Resúmenes al rango seleccionado (Desde — Hasta)
    const weeklySummary = weekDefs
      .map((w) => {
        const daysInWeek = sliceToCutoff.filter((d) => d.week === w.week);
        const ppto = daysInWeek.reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);
        const sales = daysInWeek.reduce((acc, d) => acc + (Number(d.sales) || 0), 0);
        return {
          ...w,
          daysCount: daysInWeek.length,
          ppto,
          sales,
          pptoM: Number((ppto / 1_000_000).toFixed(1)),
          salesM: Number((sales / 1_000_000).toFixed(1)),
          compliance: ppto > 0 ? (sales / ppto) * 100 : 0,
          debt: sales - ppto,
        };
      })
      .filter((w) => w.daysCount > 0);

    const dynamicEventNames = Array.from(
      new Set(sliceToCutoff.map((d) => d.event).filter(Boolean))
    );
    const eventSummary = dynamicEventNames.map((evName) => {
      const daysInEv = sliceToCutoff.filter((d) => d.event === evName);
      const ppto = daysInEv.reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);
      const sales = daysInEv.reduce((acc, d) => acc + (Number(d.sales) || 0), 0);
      return {
        event: evName,
        isActivation: isActivationEvent(evName),
        daysCount: daysInEv.length,
        ppto,
        sales,
        pptoM: Number((ppto / 1_000_000).toFixed(1)),
        salesM: Number((sales / 1_000_000).toFixed(1)),
        compliance: ppto > 0 ? (sales / ppto) * 100 : 0,
        debt: sales - ppto,
      };
    });

    const quincenaSummary = [1, 2]
      .map((q) => {
        const daysInQ = sliceToCutoff.filter((d) => d.quincena === q);
        const ppto = daysInQ.reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);
        const sales = daysInQ.reduce((acc, d) => acc + (Number(d.sales) || 0), 0);
        return {
          quincenaNum: q,
          daysCount: daysInQ.length,
          label:
            q === 1
              ? 'Quincena 1 (1 al 15)'
              : `Quincena 2 (16 al ${daysCount})`,
          ppto,
          sales,
          compliance: ppto > 0 ? (sales / ppto) * 100 : 0,
          debt: sales - ppto,
        };
      })
      .filter((q) => q.daysCount > 0);

    const dayTypeSummary = DAY_TYPE_SORT_ORDER.map((dt) => {
      const daysInDt = sliceToCutoff.filter((d) => d.dayType === dt);
      const ppto = daysInDt.reduce((acc, d) => acc + (Number(d.ppto) || 0), 0);
      const sales = daysInDt.reduce((acc, d) => acc + (Number(d.sales) || 0), 0);
      return {
        dayType: dt,
        isHoliday: dt.toLowerCase().includes('festivo'),
        count: daysInDt.length,
        ppto,
        sales,
        compliance: ppto > 0 ? (sales / ppto) * 100 : 0,
        debt: sales - ppto,
      };
    }).filter((item) => item.count > 0);

    const totalScopeSalesCutoff = activeStores.reduce((sum, st) => {
      const rows = records.stores[st.id] || [];
      let storeSum = 0;
      for (let idx = effectiveStartDay - 1; idx < effectiveCutoffDay; idx++) {
        if (dailyAll[idx]?.matchesFilter && rows[idx]) {
          storeSum += Number(rows[idx].sales) || 0;
        }
      }
      return sum + storeSum;
    }, 0);

    const computeStoreMetric = (st) => {
      const stCanal = config.storeCanals?.[st.id] || st.canal;
      const stLeader = config.storeLeaders?.[st.id] || st.leader || 'Sin Líder';
      const rows = records.stores[st.id] || [];
      const monthPptoStore = rows.reduce(
        (acc, r, idx) =>
          dailyAll[idx]?.matchesFilter ? acc + (Number(r?.ppto) || 0) : acc,
        0
      );
      const slice = rows
        .slice(effectiveStartDay - 1, effectiveCutoffDay)
        .filter(
          (_, offset) => dailyAll[effectiveStartDay - 1 + offset]?.matchesFilter
        );

      const cutoffDayRec = rows[effectiveCutoffDay - 1] || { ppto: 0, sales: 0 };
      const operatedDays = slice.filter((r) => Boolean(r?.operated)).length;
      const ppto = slice.reduce((acc, r) => acc + (Number(r?.ppto) || 0), 0);
      const sales = slice.reduce((acc, r) => acc + (Number(r?.sales) || 0), 0);
      const units = slice.reduce((acc, r) => acc + (Number(r?.units) || 0), 0);
      const tickets = slice.reduce((acc, r) => acc + (Number(r?.tickets) || 0), 0);
      const traffic = slice.reduce((acc, r) => acc + (Number(r?.traffic) || 0), 0);
      const salesLY = slice.reduce((acc, r) => acc + (Number(r?.salesLY) || 0), 0);
      const unitsLY = slice.reduce((acc, r) => acc + (Number(r?.unitsLY) || 0), 0);
      const ticketsLY = slice.reduce((acc, r) => acc + (Number(r?.ticketsLY) || 0), 0);
      const trafficLY = slice.reduce((acc, r) => acc + (Number(r?.trafficLY) || 0), 0);

      // Sensor solo sobre días con tráfico válido (Entradas > 0 y Conv <= tope máximo real)
      let sTickets = 0;
      let sTraffic = 0;
      let sSales = 0;
      let excludedTrafficDays = 0;
      slice.forEach((r) => {
        const rTraf = Number(r?.traffic) || 0;
        const rTk = Number(r?.tickets) || 0;
        if (isTrafficValidForConversion(rTk, rTraf, maxValidConvPct)) {
          sTickets += rTk;
          sTraffic += rTraf;
          sSales += Number(r?.sales) || 0;
        } else if (rTraf > 0) {
          excludedTrafficDays += 1;
        }
      });

      const hasSensor = sTraffic > 0 || st.cia === '1';
      const compliance = ppto > 0 ? (sales / ppto) * 100 : 0;
      const debt = sales - ppto;
      const isNewStore = sales !== 0 && salesLY <= 0;
      const isComparableYoY = salesLY > 0;
      const varSalesYoYStore =
        salesLY > 0 ? ((sales - salesLY) / salesLY) * 100 : null;
      const conversion = sTraffic > 0 ? (sTickets / sTraffic) * 100 : null;
      const apf = tickets > 0 ? units / tickets : 0;
      const ppf = tickets > 0 ? sales / tickets : 0;
      const ppa = units > 0 ? sales / units : 0;
      const share =
        totalScopeSalesCutoff > 0 ? (sales / totalScopeSalesCutoff) * 100 : 0;

      const sPPF = sTickets > 0 ? sSales / sTickets : ppf;
      const sImpactConv =
        sTraffic > 0 && sTickets > 0
          ? (sTickets - sTraffic * convTargetFrac) * sPPF
          : 0;
      const sImpactAPF =
        tickets > 0 && units !== 0 ? (units - tickets * apfTarget) * ppa : 0;
      const sImpactPPF =
        tickets > 0 && sales !== 0 ? sales - tickets * ppfTarget : 0;
      const sImpactNet =
        sTraffic > 0
          ? sSales -
            sTraffic * convTargetFrac * ppfTarget +
            (sales - sSales - (tickets - sTickets) * ppfTarget)
          : sImpactPPF;

      const sLevers = [
        ...(sTraffic > 0 ? [{ name: 'Conversión', impact: sImpactConv }] : []),
        { name: 'APF', impact: sImpactAPF },
        { name: 'PPF', impact: sImpactPPF },
      ]
        .filter((l) => l.impact < -1)
        .sort((a, b) => a.impact - b.impact);

      return {
        id: st.id,
        canal: stCanal,
        cia: st.cia,
        leader: stLeader,
        leaderShort: getShortLeaderName(stLeader),
        hasSensor,
        name: config.storeNames?.[st.id] || st.name,
        phone: String(config.storePhones?.[st.id] ?? st.phone ?? '').trim(),
        operatedDays,
        monthPptoStore,
        cutoffSales: Number(cutoffDayRec.sales) || 0,
        cutoffPpto: Number(cutoffDayRec.ppto) || 0,
        ppto,
        sales,
        salesLY,
        unitsLY,
        ticketsLY,
        trafficLY,
        isNewStore,
        isComparableYoY,
        varSalesYoY: varSalesYoYStore,
        units,
        tickets,
        traffic,
        sTickets,
        sTraffic,
        excludedTrafficDays,
        compliance,
        debt,
        conversion,
        apf,
        ppf,
        ppa,
        share,
        impactConv: sImpactConv,
        impactAPF: sImpactAPF,
        impactPPF: sImpactPPF,
        impactNet: sImpactNet,
        topLosingLever: sLevers[0] || null,
      };
    };

    const allStoresMetrics = activeCatalogStores.map(computeStoreMetric);
    const activeIds = new Set(activeStores.map((s) => s.id));
    const storesList = allStoresMetrics.filter((s) => activeIds.has(s.id));

    // Resumen consolidado por Líder (crecimiento YoY sobre tiendas comparables)
    const leadersMap = {};
    storesList.forEach((st) => {
      const ld = st.leader || 'Sin Líder';
      if (!leadersMap[ld]) {
        leadersMap[ld] = {
          leader: ld,
          shortName: getShortLeaderName(ld),
          storesCount: 0,
          storesWithSales: 0,
          comparableStoresCount: 0,
          newStoresCount: 0,
          newStoresSales: 0,
          ppto: 0,
          sales: 0,
          comparableSales: 0,
          salesLY: 0,
          units: 0,
          tickets: 0,
          traffic: 0,
          sTickets: 0,
          sTraffic: 0,
          impactNet: 0,
        };
      }
      const b = leadersMap[ld];
      b.storesCount += 1;
      if (st.sales !== 0) b.storesWithSales += 1;
      b.ppto += Number(st.ppto) || 0;
      b.sales += Number(st.sales) || 0;
      b.salesLY += Number(st.salesLY) || 0;
      if (st.salesLY > 0) {
        b.comparableStoresCount += 1;
        b.comparableSales += Number(st.sales) || 0;
      } else if (st.sales !== 0) {
        b.newStoresCount += 1;
        b.newStoresSales += Number(st.sales) || 0;
      }
      b.units += Number(st.units) || 0;
      b.tickets += Number(st.tickets) || 0;
      b.traffic += Number(st.traffic) || 0;
      b.sTickets += Number(st.sTickets) || 0;
      b.sTraffic += Number(st.sTraffic) || 0;
      b.impactNet += Number(st.impactNet) || 0;
    });

    const leadersSummary = Object.values(leadersMap)
      .map((b) => ({
        ...b,
        pptoM: Number((b.ppto / 1_000_000).toFixed(1)),
        salesM: Number((b.sales / 1_000_000).toFixed(1)),
        compliance: b.ppto > 0 ? (b.sales / b.ppto) * 100 : 0,
        debt: b.sales - b.ppto,
        varSalesYoY:
          b.salesLY > 0 ? ((b.comparableSales - b.salesLY) / b.salesLY) * 100 : null,
        conversion: b.sTraffic > 0 ? (b.sTickets / b.sTraffic) * 100 : null,
        apf: b.tickets > 0 ? b.units / b.tickets : 0,
        ppf: b.tickets > 0 ? b.sales / b.tickets : 0,
        ppa: b.units > 0 ? b.sales / b.units : 0,
        share:
          totalScopeSalesCutoff > 0 ? (b.sales / totalScopeSalesCutoff) * 100 : 0,
      }))
      .sort((a, b) => b.ppto - a.ppto);

    // Resumen dinámico por Canal (solo muestra los canales presentes en el alcance filtrado)
    const CANAL_DISPLAY_NAMES = {
      Q: 'Quest Propias',
      FQ: 'Franquicias Quest',
      QST: 'QST Propias',
      FT: 'Franquicias QST',
    };

    const channelsMap = {};
    storesList.forEach((st) => {
      const c = String(st.canal || 'Q').toUpperCase();
      if (!channelsMap[c]) {
        channelsMap[c] = {
          canal: c,
          label: CANAL_DISPLAY_NAMES[c] || `Canal ${c}`,
          cia: st.cia || (c === 'FQ' || c === 'FT' ? 2 : 1),
          storesCount: 0,
          storesWithSales: 0,
          comparableStoresCount: 0,
          newStoresCount: 0,
          newStoresSales: 0,
          ppto: 0,
          sales: 0,
          comparableSales: 0,
          salesLY: 0,
          units: 0,
          tickets: 0,
          traffic: 0,
          sTickets: 0,
          sTraffic: 0,
          impactNet: 0,
        };
      }
      const b = channelsMap[c];
      b.storesCount += 1;
      if (st.sales !== 0) b.storesWithSales += 1;
      b.ppto += Number(st.ppto) || 0;
      b.sales += Number(st.sales) || 0;
      b.salesLY += Number(st.salesLY) || 0;
      if (st.salesLY > 0) {
        b.comparableStoresCount += 1;
        b.comparableSales += Number(st.sales) || 0;
      } else if (st.sales !== 0) {
        b.newStoresCount += 1;
        b.newStoresSales += Number(st.sales) || 0;
      }
      b.units += Number(st.units) || 0;
      b.tickets += Number(st.tickets) || 0;
      b.traffic += Number(st.traffic) || 0;
      b.sTickets += Number(st.sTickets) || 0;
      b.sTraffic += Number(st.sTraffic) || 0;
      b.impactNet += Number(st.impactNet) || 0;
    });

    const channelsSummary = Object.values(channelsMap)
      .map((b) => ({
        ...b,
        pptoM: Number((b.ppto / 1_000_000).toFixed(1)),
        salesM: Number((b.sales / 1_000_000).toFixed(1)),
        compliance: b.ppto > 0 ? (b.sales / b.ppto) * 100 : 0,
        debt: b.sales - b.ppto,
        varSalesYoY:
          b.salesLY > 0 ? ((b.comparableSales - b.salesLY) / b.salesLY) * 100 : null,
        isAllNewStores: b.salesLY <= 0 && b.newStoresCount > 0,
        conversion: b.sTraffic > 0 ? (b.sTickets / b.sTraffic) * 100 : null,
        apf: b.tickets > 0 ? b.units / b.tickets : 0,
        ppf: b.tickets > 0 ? b.sales / b.tickets : 0,
        ppa: b.units > 0 ? b.sales / b.units : 0,
        share:
          totalScopeSalesCutoff > 0 ? (b.sales / totalScopeSalesCutoff) * 100 : 0,
        pptoShare: cumPptoCutoff > 0 ? (b.ppto / cumPptoCutoff) * 100 : 0,
      }))
      .sort((a, b) => b.sales - a.sales || b.ppto - a.ppto);

    const storesWithSales = storesList.filter((s) => s.sales !== 0);
    const bestSalesStore =
      storesWithSales.length > 0
        ? [...storesWithSales].sort((a, b) => b.sales - a.sales)[0]
        : null;
    const bestCompStore =
      storesWithSales.filter((s) => s.ppto > 0).length > 0
        ? [...storesWithSales.filter((s) => s.ppto > 0)].sort(
            (a, b) => b.compliance - a.compliance
          )[0]
        : null;
    const sensorStoresWithConv = storesWithSales.filter(
      (s) => s.conversion !== null && s.conversion > 0
    );
    const bestConvStore =
      sensorStoresWithConv.length > 0
        ? [...sensorStoresWithConv].sort((a, b) => b.conversion - a.conversion)[0]
        : null;
    const bestPPFStore =
      storesWithSales.filter((s) => s.ppf > 0).length > 0
        ? [...storesWithSales].sort((a, b) => b.ppf - a.ppf)[0]
        : null;
    const avgSalesPerStore =
      activeStores.length > 0 ? totalScopeSalesCutoff / activeStores.length : 0;

    const warnings = [];
    activeStores.forEach((st) => {
      const storeLabel = config.storeNames[st.id] || st.id;
      const rows = records.stores[st.id] || [];
      for (let idx = effectiveStartDay - 1; idx < effectiveCutoffDay; idx++) {
        const r = rows[idx];
        if (!r) continue;
        if ((Number(r.sales) || 0) > 0 && (Number(r.tickets) || 0) <= 0) {
          warnings.push(`${storeLabel} Día ${r.day}: Venta registrada sin facturas.`);
        }
        if (!r.operated && (Number(r.sales) || 0) > 0) {
          warnings.push(`${storeLabel} Día ${r.day}: Marcado como NO operó pero tiene venta.`);
        }
      }
    });

    const excludedTrafficCount = sliceToCutoff.reduce(
      (acc, d) => acc + (Number(d.excludedTrafficCount) || 0),
      0
    );

    return {
      activeStores,
      hasTrafficScope,
      maxValidConversion: maxValidConvPct,
      excludedTrafficCount,
      dailyAll,
      daily,
      cutoffRow,
      activationComparison,
      monthPpto,
      cumPptoCutoff,
      cumSalesCutoff,
      cumUnitsCutoff,
      cumTicketsCutoff,
      cumTrafficCutoff,
      cumCompliance,
      cumDebt,
      cumConversion,
      cumAPF,
      cumPPF,
      cumPPA,
      ppaTarget,
      impactConv,
      impactAPF,
      impactPPF,
      impactPPA,
      impactAllThree,
      levers,
      topLosingLever,
      weeklySummary,
      eventSummary,
      quincenaSummary,
      dayTypeSummary,
      lySalesCutoff,
      lyUnitsCutoff,
      lyTicketsCutoff,
      lyTrafficCutoff,
      comparableSalesCutoff,
      comparableUnitsCutoff,
      comparableTicketsCutoff,
      comparableTrafficCutoff,
      comparableStoresCount,
      newStoresCount,
      newStoresSales,
      isSingleNewStore,
      lyConvCutoff,
      lyAPFCutoff,
      lyPPFCutoff,
      lyPPACutoff,
      varSalesYoY,
      varUnitsYoY,
      varTicketsYoY,
      varTrafficYoY,
      varConvPP,
      varPPFYoY,
      varAPFYoY,
      varPPAYoY,
      allStoresMetrics,
      storesList,
      leadersSummary,
      channelsSummary,
      storesWithSales,
      bestSalesStore,
      bestCompStore,
      bestConvStore,
      bestPPFStore,
      avgSalesPerStore,
      warnings,
    };
}
