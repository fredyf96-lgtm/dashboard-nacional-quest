// Banco de prompts rápidos y guiones de coaching 360° (QUEST SERVICE)

export const QUICK_PROMPTS = [
  { id: 'historia_mes', label: 'Historia del mes', highlight: true },
  { id: 'plan_accion', label: 'Plan de acción 360° (KPIs)', highlight: true },
  { id: 'service_viaje', label: 'Viaje Minuto 0 · SERVICE' },
  { id: 'proyeccion', label: 'Proyección y reto facturas' },
  { id: 'diagnostico', label: 'Diagnóstico ejecutivo' },
  { id: 'venta_perdida', label: '¿Dónde dejamos ir la plata?' },
  { id: 'ranking', label: 'Top 3 mejores vs apretar' },
  { id: 'yoy', label: 'Variación vs año anterior' },
  { id: 'activaciones', label: 'Activaciones vs Base' },
  { id: 'dias_semana', label: 'Rendimiento por día' },
];

// ============================================================================
// BANCO 360° DE AUTOCUESTIONAMIENTO Y HERRAMIENTAS ATEMPORALES (QUEST SERVICE)
// ============================================================================

export const KPI_COACH_CONFIG = {
  apf: {
    name: 'APF (Más unidades por factura)',
    shortName: 'APF',
    serviceLetters: 'E · V · I · C',
    introTag: 'Vender bien · Más unidades por cliente',
    questions: [
      {
        id: 'afan_pago',
        topic: 'El afán de llevar al punto de pago',
        question:
          'Pregunta 1 de 5 (Seamos sinceros): cuando un cliente ya eligió su primera prenda, *¿tu equipo se afana por llevarlo rápido al punto de pago por miedo a que se arrepienta, o frena ese afán y le ofrece un complemento con sentido?*',
        options: [
          { score: 'low', label: 'Se afanan a cobrar' },
          { score: 'mid', label: 'Solo a veces' },
          { score: 'high', label: 'Frenan y complementan' },
        ],
        reactions: {
          low: 'Ahí se nos están quedando muchas segundas prendas. Cuando el cliente ya dijo "me la llevo", es justo el momento de mayor confianza para seguir construyendo la compra.',
          mid: 'Esa inconsistencia entre asesores es la que frena el indicador. Vamos a volverlo hábito de todo el equipo.',
          high: 'Excelente base. Si ya manejan bien el ritmo en piso, revisemos qué pasa en el probador.',
        },
        toolTitle: '1. Frenar el afán — Regla de "Manos Libres" [Letra I · SERVICE]',
        toolLines: [
          '• Cuando el cliente elija su primera prenda, *NO lo mandes todavía al punto de pago*. Recíbesela con seguridad: *"Excelente elección, te la voy guardando en el punto de pago para que tengas las manos libres mientras miramos con qué combinarla"*.',
          '• Un cliente con las manos ocupadas deja de tocar ropa; con las manos libres sigue explorando y comprando.',
        ],
      },
      {
        id: 'outfits_probador',
        topic: 'Armado de outfits con sentido',
        question:
          'Pregunta 2 de 5: cuando un cliente pasa al probador o recorre la tienda, *¿tus asesores arman outfits completos con sentido (combinando prendas que realmente conversan entre sí) o solo pasan la talla que pidió el cliente?*',
        options: [
          { score: 'low', label: 'Solo pasan lo que pidió' },
          { score: 'mid', label: 'A veces llevan 2 prendas' },
          { score: 'high', label: 'Siempre arman outfit' },
        ],
        reactions: {
          low: 'Un probador de 1 sola prenda casi siempre termina en factura de 1 sola prenda. El cliente compra lo que se ve puesto completo.',
          mid: 'Bien, pero hay que sistematizarlo: el complemento nunca debe ser al azar, siempre con sentido de color, horma y ocasión.',
          high: 'Muy bien. Ese es el corazón de la letra [V] de SERVICE.',
        },
        toolTitle: '2. Outfits con sentido en piso y probador [Letras E + V · SERVICE]',
        toolLines: [
          '• *Nunca pasar una sola prenda al probador:* por cada prenda que el cliente toque, el asesor muestra su pareja natural (parte inferior + superior + tercera pieza o complemento que realmente combine).',
          '• Cuando el cliente salga al espejo, ya debes tener en la mano el complemento exacto para que se vea vestido completo, no a medias.',
        ],
      },
      {
        id: 'regalos_novedades',
        topic: 'Ocasiones de regalo y novedades',
        question:
          'Pregunta 3 de 5: mucha gente entra comprando para sí misma, pero tiene un cumpleaños, una fecha pendiente o ganas de ver novedades. *¿El equipo pregunta por opciones de regalo y muestra nuevas colecciones, o se conforma con despachar lo primero que señaló el cliente?*',
        options: [
          { score: 'low', label: 'Despachan solo lo pedido' },
          { score: 'mid', label: 'Rara vez preguntan' },
          { score: 'high', label: 'Sí indagan regalos/novedades' },
        ],
        reactions: {
          low: 'Ahí hay unidades fáciles sin presionar al cliente. Una pregunta abierta a tiempo abre una segunda necesidad.',
          mid: 'Meter esa pregunta en la conversación natural cambia por completo el volumen de unidades del turno.',
          high: 'Súper. Aprovechar regalos y novedades mantiene el piso vivo.',
        },
        toolTitle: '3. Abrir nuevas ocasiones: regalos, novedades y dinámicas [Letras E + R]',
        toolLines: [
          '• Incluir siempre una pregunta abierta natural: *"¿Hoy vienes por algo solo para ti o tienes algún regalo pendiente?"* y guiar hacia novedades recién llegadas.',
          '• Conectar con las *dinámicas comerciales vigentes* (beneficios por segunda prenda, combos o escalonados) haciendo la cuenta clara frente al cliente para que vea el ahorro real de sumar otra unidad.',
        ],
      },
      {
        id: 'punto_pago_economico',
        topic: 'Artículos de punto de precio económico en punto de pago',
        question:
          'Pregunta 4 de 5: miremos el punto de pago. *¿Tu equipo tiene siempre visibles artículos de punto de precio bien económico (complementos/impulso) y los ofrece en el 100% de las facturas, o solo preguntan "efectivo o tarjeta"?*',
        options: [
          { score: 'low', label: 'Solo cobran y ya' },
          { score: 'mid', label: 'Ofrecen solo a veces' },
          { score: 'high', label: 'Ofrecen en cada factura' },
        ],
        reactions: {
          low: 'Un punto de pago mudo regala el indicador todos los días. Con que 3 de cada 10 clientes acepten un artículo económico de complemento, el APF despega solo.',
          mid: 'Si se ofrece en 3 de cada 10 clientes no alcanza; la regla tiene que ser 10 de cada 10.',
          high: 'Excelente disciplina en punto de pago.',
        },
        toolTitle: '4. Regla 100% en punto de pago con punto de precio económico [Letra C]',
        toolLines: [
          '• Mantener impecables y a la mano los artículos de *punto de precio más accesible* (accesorios, básicos de impulso y detalles de regalo).',
          '• Guion obligatorio en el 100% de las facturas: *"¡Gran elección! Para completar el look —o para un detalle— mira este complemento que está a muy buen precio, ¿lo sumamos de una vez?"*.',
        ],
      },
      {
        id: 'control_turno_apf',
        topic: 'Control en vivo de facturas de 1 prenda',
        question:
          'Última pregunta (5 de 5 · Gestión del encargado): *¿revisan a mitad de turno cuántas facturas de 1 sola prenda lleva cada asesor para corregir ahí mismo, o se enteran del APF al cierre cuando ya no hay nada que hacer?*',
        options: [
          { score: 'low', label: 'Solo lo miramos al cierre' },
          { score: 'mid', label: 'Revisamos de vez en cuando' },
          { score: 'high', label: 'Hacemos cortes en turno' },
        ],
        reactions: {
          low: '¡Listo! Ya tenemos la radiografía exacta. Medir al cierre es hacer autopsia; corregir a las 2:00 p.m. es ganar el partido.',
          mid: 'Con dos cortes fijos en el turno la disciplina del equipo cambia de inmediato.',
          high: 'Gran control de turno. Ya tengo listo tu plan 360° a la medida.',
        },
        toolTitle: '5. Control 360° en turno (Cero autopsias al cierre)',
        toolLines: [
          '• Llevar conteo visible en turno por asesor de *"Facturas de 1 prenda vs. Facturas múltiples"*.',
          '• Corte rápido a mitad de jornada: si un asesor suma varias facturas de 1 unidad, hacer un ejercicio de 2 minutos en piso repasando *Manos Libres + Ofrecimiento en punto de pago* antes del siguiente cliente.',
        ],
      },
    ],
  },

  ppf: {
    name: 'PPF (Vender más costoso / Ticket alto)',
    shortName: 'PPF',
    serviceLetters: 'E · V · R · I',
    introTag: 'Vender bien · Subir el valor de cada factura',
    questions: [
      {
        id: 'top_down',
        topic: 'Anclaje Top-Down (No mostrar lo más económico primero)',
        question:
          'Pregunta 1 de 5 (Sin filtro): cuando un cliente pregunta por una categoría, *¿tus asesores arrancan mostrándole lo más costoso y de mejor propuesta, o le muestran primero lo más económico prejuzgando su bolsillo?*',
        options: [
          { score: 'low', label: 'Arrancan por lo económico' },
          { score: 'mid', label: 'Depende del asesor' },
          { score: 'high', label: 'Arrancan por lo de mayor valor' },
        ],
        reactions: {
          low: 'Ese es el error #1 que tumba el PPF: vender con el bolsillo propio. Si arrancas abajo, el cliente casi nunca sube; si arrancas arriba, fijas un estándar alto.',
          mid: 'Cuando depende del asesor, el ticket de la tienda oscila demasiado. Hay que volver estándar el arranque de arriba hacia abajo.',
          high: 'Excelente hábito comercial. Ahora veamos cómo defienden ese precio.',
        },
        toolTitle: '1. Venta Top-Down: siempre de arriba hacia abajo [Letras E + V]',
        toolLines: [
          '• *Prohibido iniciar por lo más barato:* ante cualquier búsqueda, presenta primero la prenda de *mayor valor y mejor diseño/confección*.',
          '• Psicológicamente eso ancla la percepción de calidad: si la compra, el PPF se dispara; si pide algo más suave, baja a un rango medio-alto y no al piso más económico.',
        ],
      },
      {
        id: 'cbv_producto',
        topic: 'Dominio de Características, Beneficios y Ventajas (CBV)',
        question:
          'Pregunta 2 de 5: si le pasas hoy a tu equipo las 3 prendas más costosas de la tienda, *¿saben explicar con precisión sus Características, Beneficios y Ventajas (tela, horma, confección, durabilidad), o solo dicen "está bonita y sale buena"?*',
        options: [
          { score: 'low', label: 'Dicen "está bonita" y ya' },
          { score: 'mid', label: 'Conocen solo algunas' },
          { score: 'high', label: 'Dominan CBV al detalle' },
        ],
        reactions: {
          low: 'Nadie paga más por algo que el vendedor no sabe explicar. Quien no domina el producto termina refugiándose en vender lo más económico.',
          mid: 'Hay que cerrar ese vacío de producto en los 5 minutos de apertura cada mañana.',
          high: 'Dominar el producto da autoridad inmediata frente al cliente.',
        },
        toolTitle: '2. Método CBV para justificar productos costosos [Letra V · SERVICE]',
        toolLines: [
          '• Entrenar cada argumento en 3 frases claras: *Característica* (qué tiene: tela, gramaje, tecnología, costuras) -> *Beneficio* (qué hace por el cliente: no pierde horma ni color, frescura, fit superior) -> *Ventaja* (por qué supera a una básica: dura más y sirve para varias ocasiones, mejor costo por uso).',
          '• *Briefing de apertura (5 min):* cada mañana elegir 2 prendas de alto valor y que cada asesor diga su CBV en 20 segundos antes de abrir la tienda.',
        ],
      },
      {
        id: 'seguridad_precio',
        topic: 'Hablar con seguridad y sostener el precio',
        question:
          'Pregunta 3 de 5: cuando el cliente pregunta cuánto vale una prenda costosa y hace una pausa o dice "está cariñosa", *¿tu asesor responde con seguridad defendiendo el valor, o se asusta y lo baja corriendo a algo barato?*',
        options: [
          { score: 'low', label: 'Se asustan y bajan rápido' },
          { score: 'mid', label: 'Dudan un poco' },
          { score: 'high', label: 'Defienden valor con firmeza' },
        ],
        reactions: {
          low: 'Si el asesor duda al decir el precio, el cliente siente que está caro. La seguridad en el tono y el contacto visual venden tanto como la prenda.',
          mid: 'Con un guion claro de respuesta ante el "está costoso" se acaba la duda.',
          high: 'Esa seguridad es oro puro para cuidar el ticket promedio.',
        },
        toolTitle: '3. Postura, seguridad y escudo ante el "está costoso" [Letras V + R]',
        toolLines: [
          '• *Decir el precio sin pena ni bajar la voz:* tono firme, sonrisa y contacto visual. Quien se disculpa por el precio, destruye el valor.',
          '• *Escudo en 3 pasos:* Validar + Reencuadrar con CBV + Facilitar el pago: *"Entiendo que es una inversión mayor, justamente por [beneficio CBV] que te va a durar muchísimo. Y con nuestros medios de pago a cuotas / dinámicas vigentes te la llevas hoy sin desacomodar tu presupuesto"*.',
        ],
      },
      {
        id: 'upselling_probador',
        topic: 'Up-selling comparativo en probador',
        question:
          'Pregunta 4 de 5: si un cliente entra buscando una prenda básica o de precio medio, *¿tu equipo le pasa al probador esa opción junto a una versión de mayor valor para que sienta la diferencia puesta, o solo entrega lo básico?*',
        options: [
          { score: 'low', label: 'Entregan solo lo básico' },
          { score: 'mid', label: 'A veces hacen up-selling' },
          { score: 'high', label: 'Siempre comparan en probador' },
        ],
        reactions: {
          low: 'En el gancho todas las prendas parecen iguales; en el cuerpo la de mayor valor se vende sola. El probador es la mejor herramienta de up-selling.',
          mid: 'Convertir esa comparación en rutina sube el PPF sin que el cliente sienta presión.',
          high: 'Muy bien aplicado. Dejar que el cliente compare la horma cierra tickets altos con naturalidad.',
        },
        toolTitle: '4. Up-selling en probador y dinámicas de ticket alto [Letras V + I]',
        toolLines: [
          '• *Comparación en el cuerpo:* llevar al probador lo que pidió el cliente + la versión superior (*"Pruébate también esta para que sientas la caída de la tela y la diferencia en la horma"*).',
          '• Usar la *financiación a cuotas, programas de fidelización y dinámicas por monto* de forma proactiva cuando el cliente se enamoró de la prenda de alto valor, no solo cuando ya dijo que no le alcanza.',
        ],
      },
      {
        id: 'exhibicion_ppf',
        topic: 'Exhibición que jala el ticket hacia arriba',
        question:
          'Última pregunta (5 de 5 · Visual en tienda): al cruzar la puerta de tu tienda hoy, *¿lo primero que impacta la vista son outfits completos de ticket alto, o mesas llenas de lo más económico que anclan al cliente hacia abajo?*',
        options: [
          { score: 'low', label: 'Se ve más lo económico' },
          { score: 'mid', label: 'Está mezclado' },
          { score: 'high', label: 'Outfits de alto valor al frente' },
        ],
        reactions: {
          low: 'Lo primero que ve el cliente al entrar define cuánto está dispuesto a gastar. Ya tenemos el mapa completo para subir ese PPF.',
          mid: 'Ordenar los focos visuales con prendas hero al frente te hace la mitad del trabajo antes de hablar.',
          high: 'Excelente visual. Aquí tienes tu plan 360° de PPF listo para ejecutar.',
        },
        toolTitle: '5. Visual aspiracional y foco de piso [Minuto 0 · Control 360°]',
        toolLines: [
          '• Ubicar en vitrina, maniquíes y mesas frontales los *outfits de mayor valor* (prendas protagonistas, capas y combinaciones completas); los básicos económicos van como apoyo estratégico, no como primera impresión.',
          '• Revisar a mitad de turno el ticket promedio por asesor para detectar quién está vendiendo solo prendas de precio bajo y acompañarlo en su siguiente atención.',
        ],
      },
    ],
  },

  conv: {
    name: 'Conversión (Que el que entre, compre)',
    shortName: 'Conversión',
    serviceLetters: 'S · E · R · V · I',
    introTag: 'Vender · Convertir cada visita en factura',
    questions: [
      {
        id: 'multicliente',
        topic: 'Atención Multicliente (Regla 10–3)',
        question:
          'Pregunta 1 de 5 (Clave en horas pico): cuando entran 4 o 5 clientes al tiempo y hay pocos asesores, *¿tu equipo aplica atención multicliente (contacto visual, saludo a menos de 10 segundos y rotación entre clientes), o atienden de a uno dejando que el resto dé la vuelta y se vaya?*',
        options: [
          { score: 'low', label: 'Atienden de a uno y se van' },
          { score: 'mid', label: 'A veces se les escapan' },
          { score: 'high', label: 'Dominan multicliente' },
        ],
        reactions: {
          low: 'Cada cliente que se va sin que nadie lo mire es tráfico perdido que ya pagó la tienda para atraer. El multicliente se entrena.',
          mid: 'En horas pico esos 15 segundos sin saludo son la diferencia entre convertir o perder el cliente.',
          high: 'Muy bien. El contacto visual inmediato abre la mitad de la venta.',
        },
        toolTitle: '1. Atención Multicliente — Regla 10–3 [Letra S · SERVICE]',
        toolLines: [
          '• *Regla de oro:* nadie pasa más de *10 segundos o 3 metros* sin contacto visual, sonrisa y bienvenida a la marca.',
          '• Si estás atendiendo a un cliente y entra otro, saluda sin soltar al primero: *"¡Hola, bienvenido! Ya termino aquí un segundo y paso contigo; mientras tanto mira que hoy tenemos [actividad vigente] en esa zona"*. Así el cliente se siente atendido y espera.',
        ],
      },
      {
        id: 'pivot_no_hay',
        topic: 'Manejo del "No hay" + Dinámicas y descuentos',
        question:
          'Pregunta 2 de 5: cuando un cliente pregunta por una talla o prenda que no tienes disponible, *¿tu asesor suelta un "no hay" seco y se acaba la charla, o le ofrece de inmediato un sustituto, descuentos o actividades vigentes para que no se vaya?*',
        options: [
          { score: 'low', label: 'Dicen "no hay" y se va' },
          { score: 'mid', label: 'Ofrecen alternativa a veces' },
          { score: 'high', label: 'Siempre dan sustituto y gancho' },
        ],
        reactions: {
          low: 'El "no hay" seco es el asesino silencioso de la conversión. El cliente ya venía con intención de compra; no podemos regalarlo a la competencia.',
          mid: 'Hay que quitar la palabra "no hay" del vocabulario de todo el equipo y atarla siempre a una alternativa en mano.',
          high: 'Brutal. Retener al cliente en un quiebre demuestra oficio comercial.',
        },
        toolTitle: '2. Pivot de Quiebre: "No hay, pero mira..." [Letras R + V]',
        toolLines: [
          '• *Borrar el "no hay" seco.* Aplicar siempre 3 pasos en 5 segundos: (1) *Validar* ("Esa referencia gustó muchísimo"), (2) *Sustituto en mano* ("Mira esta opción con la misma horma/estilo que acaba de llegar"), (3) *Gancho comercial* ("Además hoy aplica en nuestros descuentos/actividades vigentes o medios de pago").',
          '• Todo asesor debe saber de memoria las *actividades, descuentos y beneficios activos del día* antes de abrir la tienda.',
        ],
      },
      {
        id: 'solo_mirando',
        topic: 'Romper el "solo estoy mirando"',
        question:
          'Pregunta 3 de 5: cuando el cliente responde "gracias, solo estoy mirando", *¿tu equipo se aleja y no vuelve a hablarle, o le da 30 segundos de aire y regresa con un gancho real (una actividad vigente, un beneficio o una prenda ganadora)?*',
        options: [
          { score: 'low', label: 'Lo dejan solo y se va' },
          { score: 'mid', label: 'Depende del cliente' },
          { score: 'high', label: 'Vuelven con gancho comercial' },
        ],
        reactions: {
          low: 'El "solo estoy mirando" es reflejo automático frente al típico "¿en qué te ayudo?". Si no cambiamos la pregunta ni volvemos con un gancho, lo perdemos.',
          mid: 'Un segundo acercamiento suave con un beneficio real recupera muchísimas ventas.',
          high: 'Gran lectura del cliente. Dar espacio sin soltarlo es clave.',
        },
        toolTitle: '3. Superar el "solo estoy mirando" sin invadir [Letras E + R]',
        toolLines: [
          '• Cambiar el *"¿en qué te ayudo?"* (que invita al "no") por preguntas abiertas de marca: *"¿Es primera vez que nos visitas?"* o *"¿Buscas algo para un plan puntual o explorando novedades?"*.',
          '• Si dice que solo mira: dale 30 segundos de espacio y vuelve con un gancho real de *Letra [R]*: *"Te cuento rápido para que aproveches: hoy tenemos [actividad/descuento vigente] y facilidades de pago; si quieres probarte alguna talla me avisas"*.',
        ],
      },
      {
        id: 'probador_conv',
        topic: 'Paso activo al probador',
        question:
          'Pregunta 4 de 5: el cliente que entra al probador triplica la probabilidad de comprar. *¿Tu equipo está invitando activamente a probarse las prendas resaltando atributos, o deja que el cliente decida solo mirando en el gancho?*',
        options: [
          { score: 'low', label: 'Deciden en el gancho' },
          { score: 'mid', label: 'Pocos pasan a probador' },
          { score: 'high', label: 'Llevan fuerte al probador' },
        ],
        reactions: {
          low: 'Llevar al probador es el puente más corto hacia la factura. Sin probador, la duda gana.',
          mid: 'Proponer el probador sin presión dispara la conversión en menos de un turno.',
          high: 'Perfecto. Un probador activo siempre cierra ventas.',
        },
        toolTitle: '4. Dominio del probador y acompañamiento al cierre [Letras V + I]',
        toolLines: [
          '• No esperar a que el cliente pida probárselo; invitar con naturalidad: *"La horma de esta prenda cambia totalmente puesta; pruébatela sin compromiso mientras te paso otra talla por si acaso"*.',
          '• Cuando decida, acompañarlo hasta el punto de pago presentándolo por nombre al compañero para evitar abandonos de último segundo.',
        ],
      },
      {
        id: 'disciplina_piso_conv',
        topic: 'Barreras invisibles en piso y postventa',
        question:
          'Última pregunta (5 de 5 · Disciplina 360°): siendo críticos, *¿hay momentos del día con asesores pegados al celular, en corrillos en el punto de pago o dándole la espalda a la puerta, y están guardando datos de clientes para generar tráfico propio?*',
        options: [
          { score: 'low', label: 'Nos falta disciplina en piso' },
          { score: 'mid', label: 'En horas suaves se relajan' },
          { score: 'high', label: 'Piso impecable y fidelizan' },
        ],
        reactions: {
          low: 'Qué bueno reconocerlo a tiempo: un equipo mirando el celular le dice al cliente "no me molestes". Ya armé tu plan 360°.',
          mid: 'Las horas suaves son justo donde hay que sostener postura y activar contactos de clientes frecuentes.',
          high: 'Excelente disciplina. Aquí tienes tu plan 360° de Conversión listo para aplicar.',
        },
        toolTitle: '5. Postura de piso + Recompra en postventa [Minuto 0 + Letra E]',
        toolLines: [
          '• *Cero barreras en entrada:* nada de celulares en piso, cero corrillos en el punto de pago y en horas pico el encargado actúa como director de tráfico asignando clientes y vigilando que nadie quede solo.',
          '• *Letra [E] Postventa:* explicar garantías y cambios con claridad, invitar a redes y pedir autorización de datos para avisar futuras dinámicas comerciales (tráfico propio para días suaves).',
        ],
      },
    ],
  },
};

export function normalizeQuery(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
