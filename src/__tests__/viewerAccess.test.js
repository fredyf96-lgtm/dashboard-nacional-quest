import { describe, it, expect } from 'vitest';
import {
  isValidQuestEmail,
  normalizeViewerEmail,
  filterActiveViewers,
} from '../utils/viewerAccess';

describe('Acceso corporativo @quest.com.co y presencia en vivo', () => {
  it('acepta únicamente correos válidos del dominio @quest.com.co', () => {
    expect(isValidQuestEmail('fredy.florez@quest.com.co')).toBe(true);
    expect(isValidQuestEmail('  GERENCIA.COMERCIAL@QUEST.COM.CO  ')).toBe(true);
    expect(isValidQuestEmail('tienda_129@quest.com.co')).toBe(true);

    expect(isValidQuestEmail('usuario@gmail.com')).toBe(false);
    expect(isValidQuestEmail('usuario@hotmail.com')).toBe(false);
    expect(isValidQuestEmail('usuario@quest.com')).toBe(false);
    expect(isValidQuestEmail('usuario@fakequest.com.co')).toBe(false);
    expect(isValidQuestEmail('a@quest.com.co')).toBe(false);
    expect(isValidQuestEmail('sin-arroba')).toBe(false);
    expect(isValidQuestEmail('')).toBe(false);
  });

  it('normaliza correos en minúsculas sin espacios', () => {
    expect(normalizeViewerEmail('  Fredy@Quest.Com.Co ')).toBe('fredy@quest.com.co');
  });

  it('deduplica múltiples ingresos desde el mismo celular y conserva dispositivos distintos (Celular + PC)', () => {
    const now = 1_700_000_000_000;
    const sampleDocs = [
      // Mismo correo entrando 3 veces desde Celular -> debe contar como 1 solo dispositivo
      { sessionId: 'dev_cel_1', email: 'fredy@quest.com.co', deviceType: 'Celular', online: true, lastSeenMs: now - 30_000 },
      { sessionId: 'dev_cel_2', email: 'fredy@quest.com.co', deviceType: 'Celular', online: true, lastSeenMs: now - 10_000 },
      { sessionId: 'dev_cel_3', email: 'FREDY@quest.com.co', deviceType: 'Celular', online: true, lastSeenMs: now - 45_000 },
      // Mismo correo desde PC -> sí cuenta como otro dispositivo
      { sessionId: 'dev_pc_1', email: 'fredy@quest.com.co', deviceType: 'PC', online: true, lastSeenMs: now - 15_000 },
      // Otro correo desde Celular -> sí cuenta
      { sessionId: 'dev_clara', email: 'clara@quest.com.co', deviceType: 'Celular', online: true, lastSeenMs: now - 5_000 },
      // Expirado y desconectado -> se ignoran
      { sessionId: 'dev_old', email: 'viejo@quest.com.co', deviceType: 'Celular', online: true, lastSeenMs: now - 120_000 },
      { sessionId: 'dev_off', email: 'salio@quest.com.co', deviceType: 'PC', online: false, lastSeenMs: now - 2_000 },
    ];

    const res = filterActiveViewers(sampleDocs, now, 95_000);
    expect(res.activeCount).toBe(3);
    expect(res.uniqueEmailsCount).toBe(2);
    expect(res.viewers[0].sessionId).toBe('dev_clara');
    expect(res.viewers.find((v) => v.deviceType === 'Celular' && v.email === 'fredy@quest.com.co')?.sessionId).toBe('dev_cel_2');
  });
});
