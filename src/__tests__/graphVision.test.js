/**
 * __tests__/graphVision.test.js
 * Unit tests for Gemini Vision graph extraction helper (src/utils/graphVision.js).
 */

import { cleanEdgeListOutput, extractGraphFromImage } from '../utils/graphVision';

describe('cleanEdgeListOutput', () => {
  test('nettoie les blocs markdown, puces et commentaires', () => {
    const raw = '```text\n- A->B:3\n• B->C:-2\n# commentaire\n\nA->C:7\n```';
    expect(cleanEdgeListOutput(raw)).toBe('A->B:3\nB->C:-2\nA->C:7');
  });

  test('retourne chaîne vide si entrée vide', () => {
    expect(cleanEdgeListOutput('')).toBe('');
    expect(cleanEdgeListOutput(null)).toBe('');
  });
});

describe('extractGraphFromImage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('refuse sans clé API configurée', async () => {
    const res = await extractGraphFromImage({ apiKey: '', base64: 'abc' });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('clé API');
  });

  test('extrait une liste d’arêtes depuis une réponse Gemini valide', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '```\nA-B:5\nB-C:2\n```' }],
            },
          },
        ],
      }),
    }));

    const res = await extractGraphFromImage({ apiKey: 'test-key', base64: 'ZmFrZQ==' });
    expect(res.ok).toBe(true);
    expect(res.edgeList).toBe('A-B:5\nB-C:2');
  });

  test('gère une clé API refusée (403) et un quota dépassé (429)', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({ error: { message: 'API key not valid' } }),
    }));
    const badKey = await extractGraphFromImage({ apiKey: 'bad', base64: 'ZmFrZQ==' });
    expect(badKey.ok).toBe(false);
    expect(badKey.error).toContain('invalide');

    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 429,
      json: async () => ({}),
    }));
    const rateLimited = await extractGraphFromImage({ apiKey: 'ok', base64: 'ZmFrZQ==' });
    expect(rateLimited.ok).toBe(false);
    expect(rateLimited.error).toContain('429');
  });
});
