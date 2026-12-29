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

  it('filtra dispositivos activos por TTL y cuenta correos únicos correctamente', () => {
    const now = 1_700_000_000_000;
    const sampleDocs = [
      { sessionId: 'dev_1', email: 'fredy@quest.com.co', online: true, lastSeenMs: now - 10_000 },
      { sessionId: 'dev_2', email: 'fredy@quest.com.co', online: true, lastSeenMs: now - 25_000 },
      { sessionId: 'dev_3', email: 'clara@quest.com.co', online: true, lastSeenMs: now - 5_000 },
      { sessionId: 'dev_old', email: 'viejo@quest.com.co', online: true, lastSeenMs: now - 120_000 },
      { sessionId: 'dev_off', email: 'salio@quest.com.co', online: false, lastSeenMs: now - 2_000 },
    ];

    const res = filterActiveViewers(sampleDocs, now, 95_000);
    expect(res.activeCount).toBe(3);
    expect(res.uniqueEmailsCount).toBe(2);
    expect(res.viewers[0].sessionId).toBe('dev_3');
  });
});
