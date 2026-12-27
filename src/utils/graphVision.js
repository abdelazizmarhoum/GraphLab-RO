/**
 * utils/graphVision.js
 * Converts a graph photo/screenshot into GraphLab RO edge-list syntax
 * (e.g. A-B, A->B, A-B:5, A->B:-2) using the user's own Gemini API key (BYOK).
 */

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SYSTEM_PROMPT = [
  'You are an Operations Research graph transcription assistant.',
  'Inspect the provided image of a mathematical graph (hand-drawn or printed).',
  'Output ONLY the graph edges in this exact plain-text edge-list format, one edge per line:',
  '  - Undirected, unweighted: A-B',
  '  - Directed, unweighted:   A->B',
  '  - Undirected, weighted:   A-B:5',
  '  - Directed, weighted:     A->B:3  (negative weights allowed, e.g. A->B:-2)',
  'Rules:',
  '  1. Do NOT mix "-" and "->" in the same graph. If edges have arrowheads, use "->" for all edges; otherwise use "-" for all edges.',
  '  2. Use concise vertex names without spaces, "-", ">", or ":" (e.g. A, B, S, E, V1, M1).',
  '  3. If the graph is weighted, include ":<number>" on every edge. Preserve negative signs accurately.',
  '  4. Output ONLY the edge lines. No explanations, no markdown code fences, no bullet points.',
].join('\n');

/**
 * Cleans raw LLM output by stripping markdown fences and keeping valid-looking edge lines.
 * @param {string} rawText
 * @returns {string}
 */
export function cleanEdgeListOutput(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  return rawText
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/```/g, '')
    .split('\n')
    .map((line) => line.trim().replace(/^[-*•]\s+/, ''))
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .join('\n')
    .trim();
}

/**
 * Calls Gemini Vision API directly from the device using the user's API key.
 * @param {{ apiKey: string, base64: string, mimeType?: string }} params
 * @returns {Promise<{ ok: boolean, edgeList?: string, error?: string }>}
 */
export async function extractGraphFromImage({
  apiKey,
  base64,
  mimeType = 'image/jpeg',
}) {
  const cleanKey = String(apiKey ?? '').trim();
  if (!cleanKey) {
    return {
      ok: false,
      error: 'Aucune clé API Gemini configurée. Ajoutez votre clé dans Paramètres.',
    };
  }
  if (!base64) {
    return {
      ok: false,
      error: 'Image invalide ou vide.',
    };
  }

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(cleanKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: SYSTEM_PROMPT },
              {
                inlineData: {
                  mimeType,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!response.ok) {
      let apiMessage = '';
      try {
        const errJson = await response.json();
        apiMessage = errJson?.error?.message || '';
      } catch {
        // ignore JSON parse error
      }

      if (response.status === 400 || response.status === 401 || response.status === 403) {
        return {
          ok: false,
          error: 'Clé API Gemini invalide ou refusée. Vérifiez votre clé dans Paramètres.',
        };
      }
      if (response.status === 429) {
        return {
          ok: false,
          error: 'Quota temporairement atteint (429). Réessayez dans quelques secondes.',
        };
      }
      return {
        ok: false,
        error: apiMessage || `Erreur API Gemini (${response.status}).`,
      };
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n') || '';
    const edgeList = cleanEdgeListOutput(rawText);

    if (!edgeList) {
      return {
        ok: false,
        error: 'Aucun graphe détecté dans cette image. Essayez de recadrer plus près du graphe.',
      };
    }

    return { ok: true, edgeList };
  } catch {
    return {
      ok: false,
      error: 'Impossible de contacter Gemini. Vérifiez votre connexion Internet.',
    };
  }
}
