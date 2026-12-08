const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';

function buildPayload(promptText, systemInstruction, useGrounding, responseMimeType) {
  const body = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: promptText }],
      },
    ],
  };

  if (useGrounding) {
    body.tools = [{ google_search: {} }];
  }

  if (responseMimeType) {
    body.generationConfig = { responseMimeType };
  }

  return body;
}

function extractResponse(data) {
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const text = parts.map((p) => p.text || '').join('\n').trim();

  const chunks = candidate?.groundingMetadata?.groundingChunks || [];
  const sources = [];
  const seen = new Set();

  for (const chunk of chunks) {
    const web = chunk?.web;
    if (web?.uri && !seen.has(web.uri)) {
      seen.add(web.uri);
      sources.push({
        title: web.title || 'Source',
        uri: web.uri,
      });
    }
  }

  return { text, sources };
}

async function callGemini({ apiKey, model, promptText, systemInstruction, useGrounding = true, responseMimeType = null }) {
  if (!apiKey) {
    throw new Error('Add your Gemini API key in Setup first.');
  }

  const cleanModel = (model || 'gemini-3.5-flash-lite').trim();
  const url = `${GEMINI_BASE}/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildPayload(promptText, systemInstruction, useGrounding, responseMimeType)),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini API error (${res.status})`;
    throw new Error(msg);
  }

  return extractResponse(data);
}

export async function askQuickQuestion({ apiKey, model, useGrounding, question, currentChapter, allowSpoilers }) {
  const spoilerRule = allowSpoilers
    ? `The player is on Chapter ${currentChapter} of 5 and has allowed spoilers if relevant.`
    : `STRICT SPOILER GUARD: The player is currently on Chapter ${currentChapter} of 5. You may reference general gameplay mechanics and earlier story context (before Chapter ${currentChapter}), but do NOT reveal story twists, character fates, endings, or mission spoilers for Chapter ${currentChapter} or any later chapter.`;

  const systemInstruction = [
    'You are a concise, accurate PlayStation 5 (DualSense) companion guide for Grand Theft Auto VI (GTA VI).',
    'Always give the direct PS5 controls/steps immediately in 1–4 short lines—no SEO fluff.',
    'Highlight Tap vs. Hold or Double-Tap distinctions explicitly (e.g., [Triangle], [X], [L1], [Left D-Pad]).',
    spoilerRule,
  ].join(' ');

  return callGemini({
    apiKey,
    model,
    useGrounding,
    promptText: `GTA VI (PS5, player is on Chapter ${currentChapter}) question: ${question}`,
    systemInstruction,
  });
}

export async function askMissionHelp({ apiKey, model, useGrounding, missionQuery, troubleContext, currentChapter, allowSpoilers }) {
  const systemInstruction = [
    'You are a spoiler-aware PS5 mission helper for Grand Theft Auto VI (GTA VI).',
    'Return ONLY valid JSON (no markdown fences) with keys:',
    '"missionLabel" (string: mission title or sanitized label),',
    '"nudge" (string: 1-2 sentence gentle hint with ZERO plot/cutscene spoilers),',
    '"steps" (array of 3-5 short PS5 gameplay action strings with minimal story context),',
    '"fullSpoiler" (string: complete walkthrough details, choices, missable pickups, and story/consequence notes).',
    `The player is on Chapter ${currentChapter}. Keep "nudge" and "steps" strictly spoiler-safe even if Allow Spoilers is ${allowSpoilers}.`,
  ].join(' ');

  const prompt = troubleContext
    ? `Mission / situation: "${missionQuery}". Where the player is stuck: "${troubleContext}". Platform: PS5.`
    : `Mission / situation: "${missionQuery}". Platform: PS5.`;

  // Note: Google Search grounding + responseMimeType JSON can conflict on some Gemini endpoints,
  // so we request JSON in the prompt and parse defensively.
  const result = await callGemini({
    apiKey,
    model,
    useGrounding,
    promptText: prompt,
    systemInstruction,
  });

  const parsed = parseLooseJson(result.text);
  return {
    ...parsed,
    sources: result.sources,
  };
}

export async function fetchChapterConsensusTips({ apiKey, model, useGrounding, chapter, allowSpoilers }) {
  const spoilerRule = allowSpoilers
    ? 'Include specific mission names for points of no return and missables.'
    : 'DO NOT spoil plot twists, character deaths, or ending outcomes. Keep prep advice focused on missables, money/save warnings, and collectibles without ruining story beats.';

  const systemInstruction = [
    'You are summarizing community consensus "tips before starting" for a GTA VI (PS5) chapter.',
    'Return ONLY valid JSON (no markdown fences) with keys:',
    '"tips" (array of 4-6 concise bullet strings players wish they knew before starting this chapter),',
    '"pointOfNoReturn" (string: brief warning about what locks the chapter, respecting the spoiler rule).',
    spoilerRule,
  ].join(' ');

  const result = await callGemini({
    apiKey,
    model,
    useGrounding,
    promptText: `What do most players and guides on the internet say you should know before starting GTA VI Chapter ${chapter.id}: "${chapter.title}" (${chapter.setting})?`,
    systemInstruction,
  });

  const parsed = parseLooseJson(result.text);
  return {
    tips: Array.isArray(parsed.tips) ? parsed.tips : [result.text],
    pointOfNoReturn: parsed.pointOfNoReturn || '',
    sources: result.sources,
  };
}

export async function listAvailableModels(apiKey) {
  if (!apiKey) {
    throw new Error('Enter an API key first.');
  }
  const allModels = [];
  let pageToken = '';

  do {
    const tokenParam = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
    const url = `${GEMINI_BASE}/models?pageSize=100${tokenParam}&key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Failed to verify key (${res.status})`);
    }
    for (const m of data.models || []) {
      if ((m.supportedGenerationMethods || []).includes('generateContent')) {
        allModels.push(m.name.replace(/^models\//, ''));
      }
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return allModels;
}

function parseLooseJson(raw) {
  const cleaned = (raw || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through
      }
    }
    return {
      missionLabel: 'Mission Help',
      nudge: cleaned,
      steps: [],
      fullSpoiler: cleaned,
      tips: [cleaned],
    };
  }
}
