import { describe, it, expect, vi } from 'vitest';

vi.mock('../firebase', () => ({
  db: {},
  auth: {},
}));

import { FIRESTORE_RULES_SNIPPET } from '../config/firestoreRules';
import { hashLocalPin } from '../hooks/useAdminAuth';

describe('Seguridad Firestore y PIN local', () => {
  it('las reglas recomendadas de Firestore no permiten escritura pública', () => {
    expect(FIRESTORE_RULES_SNIPPET).not.toMatch(/allow\s+read\s*,\s*write\s*:\s*if\s+true/i);
    expect(FIRESTORE_RULES_SNIPPET).toContain('allow write: if isAdmin()');
    expect(FIRESTORE_RULES_SNIPPET).toContain("sign_in_provider != 'anonymous'");
  });

  it('hashea el PIN local de forma determinista y sin devolver el texto plano', async () => {
    const h1 = await hashLocalPin('2026');
    const h2 = await hashLocalPin('2026');
    const h3 = await hashLocalPin('9999');

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain('2026');
    expect(h1.length).toBeGreaterThanOrEqual(8);
  });
});
