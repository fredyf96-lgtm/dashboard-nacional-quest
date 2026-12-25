import { describe, it, expect, vi } from 'vitest';

vi.mock('../firebase', () => ({
  db: {},
  auth: {},
}));

import {
  slugifyLeader,
  buildGlobalPayload,
  groupStoresByLeaderChunk,
  findOrphanChunkSlugs,
  mergeRemotePeriodChunks,
  formatFirebaseError,
} from '../useCloudSync';

describe('Helpers de sincronización Firestore (useCloudSync)', () => {
  it('excluye adminPin del payload global enviado a Firestore', () => {
    const payload = buildGlobalPayload({
      zoneCode: 'NACIONAL',
      adminPin: '9999',
      storesList: [{ id: 'Q001', canal: 'Q', cia: '1', leader: 'Ana', name: 'Q001', phone: '' }],
    });
    expect(payload).not.toHaveProperty('adminPin');
    expect(payload.zoneCode).toBe('NACIONAL');
  });

  it('genera slugs limpios y deterministas para líderes', () => {
    expect(slugifyLeader('PEREZ GOMEZ MARIA JOSE')).toBe('perez_gomez_maria_jose');
    expect(slugifyLeader('  Ángel Peña #1  ')).toBe('angel_pena_1');
    expect(slugifyLeader('')).toBe('sin_lider');
  });

  it('agrupa tiendas por chunk de líder', () => {
    const stores = [
      { id: 'Q001', leader: 'Ana López' },
      { id: 'Q002', leader: 'Ana López' },
      { id: 'FQ010', leader: 'Carlos Ruiz' },
    ];
    const recs = {
      stores: {
        Q001: { 1: { sales: 100 } },
        Q002: { 1: { sales: 200 } },
        FQ010: { 1: { sales: 300 } },
      },
    };

    const grouped = groupStoresByLeaderChunk(stores, recs);
    expect(Object.keys(grouped)).toEqual(['ana_lopez', 'carlos_ruiz']);
    expect(Object.keys(grouped.ana_lopez.stores)).toEqual(['Q001', 'Q002']);
    expect(grouped.carlos_ruiz.stores.FQ010[1].sales).toBe(300);
  });

  it('detecta chunks huérfanos cuando un líder queda sin tiendas e ignora meta', () => {
    const known = ['meta', 'ana_lopez', 'carlos_ruiz', 'lider_antiguo'];
    const active = {
      ana_lopez: { leader: 'Ana López', stores: {} },
    };
    expect(findOrphanChunkSlugs(known, active)).toEqual([
      'carlos_ruiz',
      'lider_antiguo',
    ]);
  });

  it('prioriza el chunk del líder actual al fusionar chunks remotos', () => {
    const currentStores = [{ id: 'Q001', leader: 'Nuevo Lider' }];
    const chunkDocs = [
      {
        chunkKey: 'viejo_lider',
        leader: 'Viejo Lider',
        stores: { Q001: { 1: { sales: 100 } } },
      },
      {
        chunkKey: 'nuevo_lider',
        leader: 'Nuevo Lider',
        stores: { Q001: { 1: { sales: 999 } } },
      },
    ];

    const merged = mergeRemotePeriodChunks(chunkDocs, currentStores);
    expect(merged.Q001[1].sales).toBe(999);
  });

  it('formatea errores de permisos y conexión de Firebase', () => {
    expect(formatFirebaseError({ code: 'permission-denied' }).code).toBe(
      'permission-denied'
    );
    expect(formatFirebaseError({ code: 'unavailable' }).code).toBe('unavailable');
    expect(formatFirebaseError({ message: 'otro fallo' }).code).toBe('unknown');
  });
});
