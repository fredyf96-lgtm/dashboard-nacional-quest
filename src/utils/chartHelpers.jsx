import React from 'react';

export function getSignedTextColor(val) {
  const n = Number(val) || 0;
  if (n < -0.0001) return 'text-[#E11D48]';
  if (n > 0.0001) return 'text-[#059669]';
  return 'text-slate-950';
}

export function getSignedDomain(values, minPad = 15) {
  const nums = (values || []).map((v) => Number(v) || 0);
  const minVal = Math.min(0, ...nums);
  const maxVal = Math.max(0, ...nums);
  const span = Math.max(maxVal - minVal, minPad);
  const left = minVal < 0 ? Math.floor(minVal - span * 0.42) : 0;
  const right =
    maxVal > 0 ? Math.ceil(maxVal + span * 0.38) : Math.ceil(minPad * 0.5);
  return [left, right];
}

export function createSignedBarLabelRenderer(suffix = '%', decimals = 1, isMobile = false) {
  return function SignedBarLabel(props) {
    const { x = 0, y = 0, width = 0, height = 0, value } = props;
    const n = Number(value) || 0;
    const leftEdge = Math.min(x, x + width);
    const rightEdge = Math.max(x, x + width);
    const isNeg = n < -0.0001;
    const textX = isNeg ? leftEdge - 5 : rightEdge + 5;
    const textAnchor = isNeg ? 'end' : 'start';
    const sign = n < -0.0001 ? '-' : n > 0.0001 ? '+' : '';
    const formatted = `${sign}${Math.abs(n).toLocaleString('es-CO', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
    return (
      <text
        x={textX}
        y={y + height / 2}
        dy={4}
        textAnchor={textAnchor}
        fill={isNeg ? '#E11D48' : n > 0.0001 ? '#059669' : '#09090B'}
        fontSize={isMobile ? 9.5 : 11}
        fontWeight={800}
      >
        {formatted}
      </text>
    );
  };
}

export function splitStoreAxisLabel(rawName) {
  const text = String(rawName || '').trim();
  const match = text.match(/^(QST\s*\d+|FQ\s*\d+|FT\s*\d+|Q\s*\d+)\s*[-–]?\s*(.*)$/i);
  if (!match) {
    const words = text.split(/\s+/).filter(Boolean);
    return words.length >= 2
      ? [words[0], words.slice(1).join(' ')]
      : [text];
  }
  const code = match[1].replace(/\s+/g, '').toUpperCase();
  const rest = (match[2] || '').trim();
  if (!rest) return [code];

  const parts = rest
    .split(/\s*[-–]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  let place = parts[0] || rest;
  if (
    parts.length >= 2 &&
    /^(bogot[aá]|cali|medell[ií]n|cartagena|barranquilla|c[uú]cuta|pereira|palmira|pasto|popay[aá]n|neiva)$/i.test(
      parts[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    )
  ) {
    place = parts[1].replace(/^c\.?\s*c\.?\s*/i, '').trim();
  }

  place = place
    .replace(/^san\s+jos[eé]\s+del\s+guaviare$/i, 'San José G.')
    .replace(/^puerto\s+carre[nñ]o$/i, 'Pto. Carreño')
    .replace(/^plaza\s+de\s+las\s+am[eé]ricas$/i, 'Plaza Américas')
    .replace(/^outlet\s+las\s+am[eé]ricas$/i, 'Outlet Américas');

  if (place.length <= 14) return [code, place];
  return [code, `${place.slice(0, 13)}…`];
}

export function createStoreAxisTick(isMobile) {
  return function StoreAxisTick({ x, y, payload }) {
    const lines = splitStoreAxisLabel(payload?.value);
    if (isMobile) {
      return (
        <g transform={`translate(${x},${y + 6})`}>
          <text
            x={0}
            y={0}
            dy={8}
            textAnchor="end"
            transform="rotate(-40)"
            fill="#0F172A"
            fontSize={9}
            fontWeight={800}
          >
            {lines[0]}
          </text>
        </g>
      );
    }
    return (
      <g transform={`translate(${x},${y + 8})`}>
        {lines.map((line, idx) => (
          <text
            key={idx}
            x={0}
            y={idx * 12}
            dy={6}
            textAnchor="middle"
            fill={idx === 0 ? '#0F172A' : '#475569'}
            fontSize={idx === 0 ? 10 : 9}
            fontWeight={idx === 0 ? 800 : 600}
          >
            {line}
          </text>
        ))}
      </g>
    );
  };
}

export function createEventAxisTick(isMobile) {
  return function EventAxisTick({ x, y, payload }) {
    const raw = String(payload?.value || '').trim();
    const maxLen = isMobile ? 12 : 20;
    let lines = [raw];
    if (raw.length > maxLen) {
      const words = raw.split(/\s+/).filter(Boolean);
      const mid = Math.ceil(words.length / 2);
      lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    return (
      <g transform={`translate(${x},${y + 8})`}>
        {lines.map((line, idx) => (
          <text
            key={idx}
            x={0}
            y={idx * 13}
            dy={6}
            textAnchor="middle"
            fill="#0F172A"
            fontSize={isMobile ? 10 : 11.5}
            fontWeight={700}
          >
            {line}
          </text>
        ))}
      </g>
    );
  };
}

export const MODERN_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.98)',
  borderRadius: '12px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.14)',
  fontSize: '12px',
  fontWeight: 600,
  color: '#09090B',
};
