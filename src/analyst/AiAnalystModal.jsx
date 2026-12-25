import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  X,
  Copy,
  Check,
  RotateCcw,
  Bot,
  Store,
  ChevronRight,
} from 'lucide-react';
import { fmtPct } from '../data';
import { QUICK_PROMPTS, KPI_COACH_CONFIG, normalizeQuery } from './coachBank';
import { createAnalystEngine } from './createAnalystEngine';

export default function AiAnalystModal({
  isOpen,
  onClose,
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
  activationFilterLabel,
}) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [coachSession, setCoachSession] = useState(null);
  const bottomRef = useRef(null);

  const prevYear = (Number(config.year) || 2026) - 1;
  const remainingDays = Math.max(0, daysCount - effectiveCutoffDay);
  const scopedStores =
    analytics.storesList && analytics.storesList.length > 0
      ? analytics.storesList
      : analytics.allStoresMetrics || [];

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'ai',
          title: `Coach Comercial · ${config.zoneCode}`,
          lines: [
            `¡Hola! Estoy conectado en vivo con tus cifras de *${activeScopeLabel}* (${dateRangeLabel} · ${activeMonthName} ${config.year}).`,
            `Te puedo contar la **historia completa del mes** (qué pasó día a día y lo que viene), armar el **Plan 360° por KPI** para tu equipo o calcular en cuántas facturas borramos la deuda.`,
            `¿Por dónde arrancamos hoy?`,
          ],
          actions: [
            {
              label: 'Cuéntame la historia del mes',
              type: 'preset',
              presetId: 'historia_mes',
              tone: 'primary',
            },
            {
              label: 'Armar Plan 360° (APF / PPF / Conv.)',
              type: 'preset',
              presetId: 'plan_accion',
              tone: 'secondary',
            },
            {
              label: 'Proyección y reto facturas',
              type: 'preset',
              presetId: 'proyeccion',
              tone: 'subtle',
            },
          ],
          onlyWhenLatest: false,
          copyable: false,
        },
      ]);
    }
  }, [
    isOpen,
    messages.length,
    config.zoneCode,
    activeScopeLabel,
    dateRangeLabel,
    activeMonthName,
    config.year,
  ]);

  useEffect(() => {
    if (isOpen && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;


  const {
    getLeaderSummaries,
    buildHistoriaPromptOrResult,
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
  } = createAnalystEngine({
    analytics,
    config,
    records,
    eventsMap,
    dateRangeLabel,
    activeScopeLabel,
    activeMonthName,
    effectiveStartDay,
    effectiveCutoffDay,
    daysCount,
    selectedStoreId,
    prevYear,
    remainingDays,
    scopedStores,
  });

  // ==========================================================================
  // ORQUESTADOR DE MENSAJES Y ACCIONES
  // ==========================================================================

  const pushExchange = (userText, aiMsg) => {
    const ts = Date.now();
    setMessages((prev) => [
      ...prev,
      ...(userText ? [{ id: `u_${ts}`, role: 'user', text: userText }] : []),
      { id: `a_${ts + 1}`, role: 'ai', ...aiMsg },
    ]);
  };

  const handleAction = (action) => {
    if (!action) return;

    if (action.type === 'preset') {
      handlePresetClick(action.presetId, action.label);
      return;
    }

    if (action.type === 'show_historia_global') {
      setCoachSession(null);
      pushExchange(action.label, buildHistoriaPromptOrResult('result', null));
      return;
    }

    if (action.type === 'open_plan_menu') {
      setCoachSession(null);
      pushExchange(action.label, buildPlanKpiMenuMsg(action.storeId || null));
      return;
    }

    if (action.type === 'start_coach') {
      const kpi = action.kpi || 'apf';
      const stId = action.storeId || null;
      setCoachSession({ kpi, storeId: stId, stepIndex: 0, answers: [] });
      pushExchange(action.label, buildCoachQuestionMsg(kpi, stId, 0));
      return;
    }

    if (action.type === 'coach_answer') {
      const cfg = KPI_COACH_CONFIG[action.kpi];
      const q = cfg.questions[action.stepIndex];
      const reaction = q.reactions[action.score];
      const prevAnswers =
        coachSession &&
        coachSession.kpi === action.kpi &&
        coachSession.storeId === action.storeId
          ? coachSession.answers.filter((a) => a.qId !== action.qId)
          : [];
      const nextAnswers = [...prevAnswers, { qId: action.qId, score: action.score }];
      const nextStep = action.stepIndex + 1;

      if (nextStep < cfg.questions.length) {
        setCoachSession({
          kpi: action.kpi,
          storeId: action.storeId,
          stepIndex: nextStep,
          answers: nextAnswers,
        });
        pushExchange(
          action.label,
          buildCoachQuestionMsg(action.kpi, action.storeId, nextStep, reaction)
        );
      } else {
        setCoachSession(null);
        pushExchange(
          action.label,
          buildCoachFinalPlanMsg(action.kpi, action.storeId, nextAnswers, reaction)
        );
      }
      return;
    }

    if (action.type === 'coach_finish_all') {
      const prevAnswers =
        coachSession && coachSession.kpi === action.kpi ? coachSession.answers : [];
      setCoachSession(null);
      pushExchange(
        action.label,
        buildCoachFinalPlanMsg(
          action.kpi,
          action.storeId,
          prevAnswers,
          'Perfecto, vamos directo al grano con tu Plan 360° completo.'
        )
      );
      return;
    }

    if (action.type === 'pick_store_menu') {
      setCoachSession(null);
      const introMap = {
        historia: '¿De cuál tienda quieres que te cuente la historia completa del mes?',
        proyeccion: '¿De cuál tienda quieres ver la proyección de cierre por % de cumplimiento?',
        challenge: '¿Para cuál tienda calculamos el reto de facturas para borrar la deuda?',
        store_radiografia: '¿De cuál tienda quieres sacar la radiografía completa?',
        store_hub: '¿Con qué tienda quieres trabajar hoy?',
      };
      pushExchange(
        action.label,
        buildStorePickerMsg(
          action.targetTopic || 'store_hub',
          introMap[action.targetTopic] || '¿Qué tienda revisamos?'
        )
      );
      return;
    }

    if (action.type === 'store_topic_selected') {
      setCoachSession(null);
      const st = analytics.allStoresMetrics.find((s) => s.id === action.storeId);
      if (!st) return;
      setSelectedStoreId(st.id);
      if (action.targetTopic === 'historia') {
        pushExchange(
          `Historia del mes · ${st.name}`,
          buildHistoriaPromptOrResult('result', st.id)
        );
      } else if (action.targetTopic === 'proyeccion') {
        pushExchange(
          `Proyección de ${st.name}`,
          buildProyeccionPromptOrResult('result', st.id)
        );
      } else if (action.targetTopic === 'challenge') {
        pushExchange(`Reto facturas · ${st.name}`, buildChallengeMsg(st.id));
      } else if (action.targetTopic === 'store_radiografia') {
        pushExchange(`Radiografía · ${st.name}`, buildStoreRadiografia(st));
      } else {
        pushExchange(`Revisar ${st.name}`, buildStoreHubMsg(st));
      }
      return;
    }

    if (action.type === 'show_proyeccion_global') {
      setCoachSession(null);
      pushExchange(action.label, buildProyeccionPromptOrResult('result', null));
      return;
    }

    if (action.type === 'show_diagnostico_global') {
      setCoachSession(null);
      pushExchange(action.label, buildDiagnosticoPromptOrResult('result', null));
      return;
    }

    if (action.type === 'show_challenge') {
      setCoachSession(null);
      pushExchange(action.label, buildChallengeMsg(action.storeId || null));
    }
  };

  const handlePresetClick = (presetId, labelOverride = null) => {
    setCoachSession(null);
    const label =
      labelOverride ||
      QUICK_PROMPTS.find((p) => p.id === presetId)?.label ||
      presetId;

    if (presetId === 'historia_mes') {
      pushExchange(
        label,
        buildHistoriaPromptOrResult(
          selectedStoreId ? 'result' : 'ask',
          selectedStoreId || null
        )
      );
    } else if (presetId === 'plan_accion') {
      pushExchange(label, buildPlanKpiMenuMsg(selectedStoreId || null));
    } else if (presetId === 'service_viaje') {
      pushExchange(label, buildServiceViajeMsg());
    } else if (presetId === 'proyeccion') {
      pushExchange(
        label,
        buildProyeccionPromptOrResult(
          selectedStoreId ? 'result' : 'ask',
          selectedStoreId || null
        )
      );
    } else if (presetId === 'diagnostico') {
      pushExchange(
        label,
        buildDiagnosticoPromptOrResult(
          selectedStoreId ? 'result' : 'ask',
          selectedStoreId || null
        )
      );
    } else if (presetId === 'venta_perdida') {
      pushExchange(label, buildVentaPerdidaMsg());
    } else if (presetId === 'ranking') {
      pushExchange(label, buildRankingMsg());
    } else if (presetId === 'yoy') {
      pushExchange(label, buildYoYMsg());
    } else if (presetId === 'activaciones') {
      pushExchange(label, buildActivacionesMsg());
    } else if (presetId === 'dias_semana') {
      pushExchange(label, buildDiasSemanaMsg());
    }
  };

  const handleFreeTextSubmit = (rawText) => {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    setInputText('');

    const q = normalizeQuery(clean);

    // 1. Detectar tienda mencionada (en todo el país)
    const matchedStore = analytics.allStoresMetrics.find((st) => {
      const idNorm = normalizeQuery(st.id);
      const idCompact = idNorm.replace(/0+(\d+)$/, '$1');
      const nameNorm = normalizeQuery(st.name);
      const tokens = nameNorm
        .split(/[\s-]+/)
        .filter(
          (t) =>
            t.length >= 4 &&
            ![
              'bogota',
              'cali',
              'medellin',
              'plaza',
              'outlet',
              'centro',
              'unico',
              'valle',
              'cauca',
              'norte',
              'santander',
            ].includes(t)
        );
      return (
        (idNorm.length >= 3 && (q.includes(idNorm) || q.includes(idCompact))) ||
        (nameNorm.length >= 4 && q.includes(nameNorm)) ||
        tokens.some((tok) => q.includes(tok))
      );
    });

    if (matchedStore) {
      setSelectedStoreId(matchedStore.id);
      if (/(histor|paso|pasado|cuento|pelicula|avance|que ha pasado)/.test(q)) {
        pushExchange(clean, buildHistoriaPromptOrResult('result', matchedStore.id));
        return;
      }
      if (/(proyec|cierre)/.test(q)) {
        pushExchange(clean, buildProyeccionPromptOrResult('result', matchedStore.id));
        return;
      }
      if (/(factura|reto|cuantas)/.test(q)) {
        pushExchange(clean, buildChallengeMsg(matchedStore.id));
        return;
      }
      if (/(apf)/.test(q)) {
        setCoachSession({ kpi: 'apf', storeId: matchedStore.id, stepIndex: 0, answers: [] });
        pushExchange(clean, buildCoachQuestionMsg('apf', matchedStore.id, 0));
        return;
      }
      if (/(ppf|ticket|costos)/.test(q)) {
        setCoachSession({ kpi: 'ppf', storeId: matchedStore.id, stepIndex: 0, answers: [] });
        pushExchange(clean, buildCoachQuestionMsg('ppf', matchedStore.id, 0));
        return;
      }
      if (/(conver|multicliente)/.test(q)) {
        setCoachSession({ kpi: 'conv', storeId: matchedStore.id, stepIndex: 0, answers: [] });
        pushExchange(clean, buildCoachQuestionMsg('conv', matchedStore.id, 0));
        return;
      }
      pushExchange(clean, buildStoreHubMsg(matchedStore));
      return;
    }

    // 2. Detectar Líder mencionado (ej. "Tulia", "Anyela", "Yoryani", "Osorio", "Palechor")
    const leaders = getLeaderSummaries();
    const matchedLeader = leaders.find((ld) => {
      const words = normalizeQuery(ld.leader)
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !['andres', 'almacenes'].includes(w));
      return words.some((w) => q.includes(w));
    });

    if (matchedLeader) {
      pushExchange(clean, buildLeaderSummaryMsg(matchedLeader));
      return;
    }

    // 3. Historia del mes
    if (/(histor|pasado|que paso|cuento|pelicula|avance|lo que viene)/.test(q)) {
      pushExchange(
        clean,
        buildHistoriaPromptOrResult(selectedStoreId ? 'result' : 'ask', selectedStoreId || null)
      );
      return;
    }

    // 4. Intenciones específicas de KPI coach
    if (/(apf|unidades|mas prendas|complemento)/.test(q)) {
      const stId = selectedStoreId || null;
      setCoachSession({ kpi: 'apf', storeId: stId, stepIndex: 0, answers: [] });
      pushExchange(clean, buildCoachQuestionMsg('apf', stId, 0));
      return;
    }
    if (/(ppf|ticket|costoso|caro|cbv)/.test(q)) {
      const stId = selectedStoreId || null;
      setCoachSession({ kpi: 'ppf', storeId: stId, stepIndex: 0, answers: [] });
      pushExchange(clean, buildCoachQuestionMsg('ppf', stId, 0));
      return;
    }
    if (/(conver|multicliente|no hay|probador)/.test(q)) {
      const stId = selectedStoreId || null;
      setCoachSession({ kpi: 'conv', storeId: stId, stepIndex: 0, answers: [] });
      pushExchange(clean, buildCoachQuestionMsg('conv', stId, 0));
      return;
    }

    // 5. Otras consultas analíticas
    if (/(factura|reto|cuantas)/.test(q)) {
      pushExchange(clean, buildChallengeMsg(selectedStoreId || null));
      return;
    }
    if (/(proyec|cierre|como cerramos|cuanto falta)/.test(q)) {
      pushExchange(clean, buildProyeccionPromptOrResult('ask', selectedStoreId || null));
      return;
    }
    if (/(service|minuto|protocolo|viaje|saludo)/.test(q)) {
      pushExchange(clean, buildServiceViajeMsg());
      return;
    }
    if (/(plan|accion|mejorar|como hago|estrateg)/.test(q)) {
      pushExchange(clean, buildPlanKpiMenuMsg(selectedStoreId || null));
      return;
    }
    if (/(perdid|plata|palanca|ppa|indicador)/.test(q)) {
      pushExchange(clean, buildVentaPerdidaMsg());
      return;
    }
    if (/(2025|ano pasado|anterior|yoy|crec|decrec|variacion)/.test(q)) {
      pushExchange(clean, buildYoYMsg());
      return;
    }
    if (/(activac|promo|evento|campana|base)/.test(q)) {
      pushExchange(clean, buildActivacionesMsg());
      return;
    }
    if (/(dia|semana|lunes|martes|miercoles|jueves|viernes|sabado|domingo|festivo)/.test(q)) {
      pushExchange(clean, buildDiasSemanaMsg());
      return;
    }
    if (/(top|mejor|peor|apretar|rank|critic|lider)/.test(q)) {
      pushExchange(clean, buildRankingMsg());
      return;
    }
    if (/(resumen|diagnost|como vamos|deuda|colchon|venta)/.test(q)) {
      pushExchange(clean, buildDiagnosticoPromptOrResult('ask', selectedStoreId || null));
      return;
    }

    pushExchange(clean, {
      title: '¿Por dónde quieres que arranquemos?',
      lines: [
        `Dime qué quieres revisar de *${activeScopeLabel}* (${dateRangeLabel}), escribe un código de tienda (ej. *Q039*, *FQ043*) o el apellido de un líder:`,
      ],
      actions: [
        {
          label: 'Historia del mes',
          type: 'preset',
          presetId: 'historia_mes',
          tone: 'primary',
        },
        {
          label: 'Plan 360° (APF / PPF / Conv.)',
          type: 'preset',
          presetId: 'plan_accion',
          tone: 'secondary',
        },
        {
          label: 'Elegir una tienda',
          type: 'pick_store_menu',
          targetTopic: 'store_hub',
          tone: 'subtle',
        },
      ],
      onlyWhenLatest: false,
      copyable: false,
    });
  };

  const handleStoreDropdownChange = (newId) => {
    setSelectedStoreId(newId);
    if (!newId) return;
    const st = analytics.allStoresMetrics.find((s) => s.id === newId);
    if (st) {
      setCoachSession(null);
      pushExchange(`Quiero revisar ${st.name}`, buildStoreHubMsg(st));
    }
  };

  const handleCopyMessage = async (msg) => {
    const fullText = `*${msg.title}*\n${msg.lines.join('\n')}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (e) {}
  };

  const renderFormattedLine = (line) => {
    const parts = String(line).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-extrabold text-slate-950">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <strong key={idx} className="font-extrabold text-slate-950">
            {part.slice(1, -1)}
          </strong>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2.5 sm:p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* ENCABEZADO */}
        <div className="bg-[#0F172A] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-teal-500/20 text-teal-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide truncate">
                  Coach Comercial IA · SERVICE 360°
                </h3>
                <span className="hidden sm:inline-block text-[9.5px] font-bold tracking-[0.18em] uppercase text-slate-400 border-l border-slate-700 pl-2">
                  BY FABIAN FLOREZ · QUEST
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {activeScopeLabel} · {dateRangeLabel} · {activationFilterLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCoachSession(null);
                setSelectedStoreId('');
                setMessages([]);
              }}
              title="Reiniciar conversación"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* SELECTOR RÁPIDO DE TIENDA (EN EL ALCANCE ACTUAL) */}
        <div className="px-4 py-2 bg-teal-50/70 border-b border-teal-200 flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-teal-950 shrink-0">
            <Store className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>Enfocar tienda ({scopedStores.length}):</span>
          </div>
          <div className="flex items-center gap-2 flex-1">
            <select
              value={selectedStoreId}
              onChange={(e) => handleStoreDropdownChange(e.target.value)}
              className="flex-1 px-2.5 py-1.5 bg-white border border-teal-300 rounded-lg text-xs font-bold text-slate-950 focus:outline-none cursor-pointer"
            >
              <option value="">Vista actual ({activeScopeLabel}) · o elige una tienda...</option>
              {scopedStores.map((st) => (
                <option key={st.id} value={st.id}>
                  [{st.canal}] {st.name} · {fmtPct(st.compliance, 1)}
                  {st.topLosingLever ? ` · Apretar ${st.topLosingLever.name}` : ' · En meta'}
                </option>
              ))}
            </select>
            {selectedStoreId && (
              <button
                type="button"
                onClick={() => setSelectedStoreId('')}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-teal-300 text-teal-950 text-[11px] font-extrabold shrink-0 cursor-pointer"
              >
                Volver a vista
              </button>
            )}
          </div>
        </div>

        {/* BOTONES DE PREGUNTAS PREDETERMINADAS */}
        <div className="px-4 py-2 bg-slate-50 border-b border-slate-200">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePresetClick(item.id)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                  item.highlight
                    ? 'bg-[#0D9488] hover:bg-teal-700 text-white border-[#0D9488]'
                    : 'bg-white hover:bg-teal-50 text-slate-900 hover:text-teal-900 border-slate-300 hover:border-teal-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* ÁREA DE CONVERSACIÓN INTERACTIVA */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
          {messages.map((msg, msgIdx) => {
            const isLatest = msgIdx === messages.length - 1;
            const showActions =
              Array.isArray(msg.actions) &&
              msg.actions.length > 0 &&
              (!msg.onlyWhenLatest || isLatest);

            return msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] px-3.5 py-2 rounded-2xl rounded-br-sm bg-[#0D9488] text-white text-xs sm:text-sm font-bold shadow-xs">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-teal-50 border border-teal-200 text-[#0D9488] shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                    <span className="text-xs font-extrabold uppercase text-[#0F172A]">
                      {msg.title}
                    </span>
                    {msg.copyable && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white hover:bg-teal-50 border border-slate-300 text-[11px] font-bold text-slate-700 cursor-pointer"
                        title="Copiar listo para WhatsApp"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#059669]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiar WA</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                    {msg.lines.map((ln, idx) =>
                      ln === '' ? (
                        <div key={idx} className="h-1" />
                      ) : (
                        <div key={idx}>{renderFormattedLine(ln)}</div>
                      )
                    )}
                  </div>

                  {showActions && (
                    <div className="pt-2 border-t border-slate-200/80 flex flex-wrap gap-1.5">
                      {msg.actions.map((act, aIdx) => (
                        <button
                          key={aIdx}
                          type="button"
                          onClick={() => handleAction(act)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer ${
                            act.tone === 'primary'
                              ? 'bg-[#0D9488] hover:bg-teal-700 text-white shadow-2xs'
                              : act.tone === 'secondary'
                              ? 'bg-[#0F172A] hover:bg-slate-800 text-white'
                              : 'bg-white hover:bg-teal-50 text-slate-900 border border-slate-300 hover:border-teal-400'
                          }`}
                        >
                          <span>{act.label}</span>
                          <ChevronRight className="w-3 h-3 opacity-80" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* BARRA DE ENTRADA + MARCA DE AGUA DISCRETA */}
        <div className="bg-slate-50 border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleFreeTextSubmit(inputText);
            }}
            className="p-3 pb-2 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Escribe tienda (Q039, Arauca), líder (Tulia, Anyela) o pregunta (historia, APF, PPF)..."
              className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-teal-700 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </form>
          <div className="pb-2 text-center text-[9.5px] font-bold tracking-[0.22em] uppercase text-slate-400 select-none">
            BY FABIAN FLOREZ · QUEST
          </div>
        </div>
      </div>
    </div>
  );
}
