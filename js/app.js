import { DEFAULT_QA_ITEMS, CHAPTERS } from './data.js';
import {
  askQuickQuestion,
  askMissionHelp,
  fetchChapterConsensusTips,
  listAvailableModels,
} from './gemini.js';

const STORAGE_KEY = 'leonida_companion_v1';
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const ALLOWED_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
  'gemini-2.5-flash-lite',
];

const defaultState = {
  apiKey: '',
  model: DEFAULT_MODEL,
  useGrounding: true,
  currentChapter: 1,
  allowSpoilers: false,
  selectedChapterTab: 1,
  customQa: [],
  deletedBuiltinIds: [],
  checkedPrep: {},
  chapterAiTips: {},
  missionHistory: [],
};

let state = loadState();
let lastQuickAiResult = null;
let activeMissionResult = null;
let chapterSpoilerUnlocked = {};

// DOM Refs
const headerStatusEl = document.getElementById('header-status');
const globalSpoilerPill = document.getElementById('global-spoiler-pill');
const spoilerPillLabel = document.getElementById('spoiler-pill-label');

const qaSearchInput = document.getElementById('qa-search-input');
const voiceBtn = document.getElementById('voice-btn');
const askGeminiBtn = document.getElementById('ask-gemini-btn');
const addCustomBtn = document.getElementById('add-custom-btn');
const customQaForm = document.getElementById('custom-qa-form');
const cancelCustomBtn = document.getElementById('cancel-custom-btn');
const customQInput = document.getElementById('custom-q-input');
const customAInput = document.getElementById('custom-a-input');
const customTagsInput = document.getElementById('custom-tags-input');
const geminiQaResultEl = document.getElementById('gemini-qa-result');
const qaListEl = document.getElementById('qa-list');
const qaCountEl = document.getElementById('qa-count');
const quickChipsEl = document.getElementById('quick-chips');

const chapterPillsEl = document.getElementById('chapter-pills');
const chapterDetailEl = document.getElementById('chapter-detail');

const missionInput = document.getElementById('mission-input');
const missionContextInput = document.getElementById('mission-context-input');
const askMissionBtn = document.getElementById('ask-mission-btn');
const missionResultArea = document.getElementById('mission-result-area');
const missionHistoryList = document.getElementById('mission-history-list');

const apiKeyInput = document.getElementById('api-key-input');
const toggleKeyVisBtn = document.getElementById('toggle-key-vis');
const modelSelect = document.getElementById('model-select');
const groundingToggle = document.getElementById('grounding-toggle');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const testApiBtn = document.getElementById('test-api-btn');
const settingsFeedback = document.getElementById('settings-feedback');
const currentChapterSelect = document.getElementById('current-chapter-select');
const exportBtn = document.getElementById('export-btn');
const importInput = document.getElementById('import-input');

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultState };
    const merged = { ...defaultState, ...JSON.parse(raw) };
    if (!ALLOWED_MODELS.includes(merged.model)) {
      merged.model = DEFAULT_MODEL;
    }
    return merged;
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getEffectiveModel() {
  return ALLOWED_MODELS.includes(state.model) ? state.model : DEFAULT_MODEL;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPs5Text(str) {
  const escaped = escapeHtml(str);
  return escaped.replace(/\[([^\]]+)\]/g, (_, token) => `<span class="ps-btn">${token}</span>`);
}

function renderSources(sources) {
  if (!sources || !sources.length) return '';
  const links = sources
    .slice(0, 4)
    .map(
      (s) =>
        `<a class="source-link" href="${escapeHtml(s.uri)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title)} ↗</a>`
    )
    .join('');
  return `<div class="sources-list">${links}</div>`;
}

// Header & Spoiler Pill
function updateHeader() {
  const spoilerText = state.allowSpoilers ? 'Spoilers Allowed' : 'Spoilers Hidden';
  headerStatusEl.textContent = `Chapter ${state.currentChapter} · ${spoilerText}`;
  globalSpoilerPill.setAttribute('aria-pressed', String(state.allowSpoilers));
  spoilerPillLabel.textContent = state.allowSpoilers ? 'Spoilers On' : 'Spoilers Off';
}

globalSpoilerPill.addEventListener('click', () => {
  state.allowSpoilers = !state.allowSpoilers;
  saveState();
  updateHeader();
  renderChapters();
  if (activeMissionResult) renderMissionResult(activeMissionResult);
});

// Bottom Navigation
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
  });
});

// TAB 1: QUICK Q&A
function getAllQaItems() {
  const deleted = new Set(state.deletedBuiltinIds || []);
  const builtins = DEFAULT_QA_ITEMS.filter((item) => !deleted.has(item.id));
  return [...(state.customQa || []), ...builtins];
}

function renderQaList() {
  const query = qaSearchInput.value.trim().toLowerCase();
  const terms = query ? query.split(/\s+/).filter(Boolean) : [];
  const all = getAllQaItems();

  const filtered = terms.length
    ? all.filter((item) => {
        const haystack = `${item.question} ${item.answer} ${(item.tags || []).join(' ')}`.toLowerCase();
        return terms.every((t) => haystack.includes(t));
      })
    : all;

  qaCountEl.textContent = String(filtered.length);

  if (!filtered.length) {
    qaListEl.innerHTML = `
      <div class="card">
        <p class="muted" style="margin:0;">
          No saved card matched "<strong>${escapeHtml(qaSearchInput.value)}</strong>". Tap <strong>✨ Ask Gemini (Search)</strong> above to look it up and save it here!
        </p>
      </div>`;
    return;
  }

  qaListEl.innerHTML = filtered
    .map(
      (item) => `
      <article class="card qa-card">
        <div class="card-header">
          <h3>${escapeHtml(item.question)}</h3>
          ${
            item.builtin
              ? ''
              : `<button class="text-btn delete-qa-btn" type="button" data-id="${escapeHtml(item.id)}">Delete</button>`
          }
        </div>
        <p class="qa-answer">${formatPs5Text(item.answer)}</p>
        ${
          item.tags?.length
            ? `<div class="tag-row">${item.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>`
            : ''
        }
      </article>`
    )
    .join('');

  qaListEl.querySelectorAll('.delete-qa-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      state.customQa = (state.customQa || []).filter((q) => q.id !== id);
      saveState();
      renderQaList();
    });
  });
}

qaSearchInput.addEventListener('input', renderQaList);
qaSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runGeminiQuickAsk();
  }
});

quickChipsEl.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  qaSearchInput.value = chip.dataset.query || '';
  renderQaList();
});

addCustomBtn.addEventListener('click', () => {
  customQaForm.classList.toggle('hidden');
  if (!customQaForm.classList.contains('hidden')) {
    customQInput.value = qaSearchInput.value.trim();
    customQInput.focus();
  }
});

cancelCustomBtn.addEventListener('click', () => {
  customQaForm.classList.add('hidden');
});

customQaForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const question = customQInput.value.trim();
  const answer = customAInput.value.trim();
  const tags = customTagsInput.value
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (!question || !answer) return;

  state.customQa.unshift({
    id: `custom-${Date.now()}`,
    question,
    answer,
    tags,
    builtin: false,
  });
  saveState();
  customQaForm.reset();
  customQaForm.classList.add('hidden');
  renderQaList();
});

async function runGeminiQuickAsk() {
  const question = qaSearchInput.value.trim();
  if (!question) {
    qaSearchInput.focus();
    return;
  }

  geminiQaResultEl.classList.remove('hidden');
  geminiQaResultEl.innerHTML = `<p class="muted" style="margin:0;">Searching PS5 answer for Chapter ${state.currentChapter} (${state.allowSpoilers ? 'Spoilers On' : 'Spoilers Off'}) with ${escapeHtml(getEffectiveModel())}...</p>`;
  askGeminiBtn.disabled = true;

  try {
    const res = await askQuickQuestion({
      apiKey: state.apiKey,
      model: getEffectiveModel(),
      useGrounding: state.useGrounding,
      question,
      currentChapter: state.currentChapter,
      allowSpoilers: state.allowSpoilers,
    });

    lastQuickAiResult = { question, answer: res.text, sources: res.sources };
    geminiQaResultEl.innerHTML = `
      <div class="card-header">
        <div>
          <span class="tier-badge tier-2">Gemini PS5 Answer</span>
          <h3 style="margin:0;">${escapeHtml(question)}</h3>
        </div>
        <button id="save-ai-qa-btn" class="text-btn" type="button">+ Save Card</button>
      </div>
      <p class="qa-answer">${formatPs5Text(res.text)}</p>
      ${renderSources(res.sources)}
    `;

    document.getElementById('save-ai-qa-btn')?.addEventListener('click', () => {
      if (!lastQuickAiResult) return;
      state.customQa.unshift({
        id: `ai-${Date.now()}`,
        question: lastQuickAiResult.question,
        answer: lastQuickAiResult.answer,
        tags: ['gemini', 'saved'],
        builtin: false,
      });
      saveState();
      renderQaList();
      const btn = document.getElementById('save-ai-qa-btn');
      if (btn) btn.textContent = 'Saved ✓';
    });
  } catch (err) {
    geminiQaResultEl.innerHTML = `
      <p style="margin:0;color:#ffb4c2;"><strong>Error:</strong> ${escapeHtml(err.message)}</p>
      <p class="muted small">Go to <strong>Setup</strong> tab to add or verify your Gemini API key.</p>
    `;
  } finally {
    askGeminiBtn.disabled = false;
  }
}

askGeminiBtn.addEventListener('click', runGeminiQuickAsk);

// Voice Search (works on HTTPS / supported browsers)
voiceBtn.addEventListener('click', () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert('Voice input requires HTTPS (e.g., Cloudflare Pages / GitHub Pages) or a supported browser.');
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  voiceBtn.classList.add('listening');

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    qaSearchInput.value = transcript;
    renderQaList();
  };
  recognition.onerror = () => {
    voiceBtn.classList.remove('listening');
  };
  recognition.onend = () => {
    voiceBtn.classList.remove('listening');
  };
  recognition.start();
});

// TAB 2: CHAPTERS ("Tips Before Starting")
function renderChapters() {
  chapterPillsEl.innerHTML = CHAPTERS.map(
    (ch) => `
      <button
        type="button"
        class="chapter-pill ${state.selectedChapterTab === ch.id ? 'active' : ''}"
        data-chapter="${ch.id}"
      >
        Ch. ${ch.id}
      </button>`
  ).join('');

  chapterPillsEl.querySelectorAll('.chapter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const chNum = Number(btn.dataset.chapter);
      state.selectedChapterTab = chNum;
      state.currentChapter = chNum;
      saveState();
      updateHeader();
      syncSettingsUi();
      renderChapters();
    });
  });

  const chapter = CHAPTERS.find((c) => c.id === state.selectedChapterTab) || CHAPTERS[0];
  const isBeyondProgress = chapter.id > state.currentChapter;
  const showSpoilersHere = state.allowSpoilers || Boolean(chapterSpoilerUnlocked[chapter.id]);
  const aiTips = state.chapterAiTips?.[chapter.id];

  const checklistHtml = chapter.prepChecklist
    .map((item) => {
      const checked = Boolean(state.checkedPrep?.[item.id]);
      return `
        <label class="checklist-item ${checked ? 'checked' : ''}">
          <input type="checkbox" data-prep-id="${escapeHtml(item.id)}" ${checked ? 'checked' : ''} />
          <span>${escapeHtml(item.text)}</span>
        </label>`;
    })
    .join('');

  chapterDetailEl.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <span class="tier-badge tier-1">Tips Before Starting</span>
          <h2>Chapter ${chapter.id}: ${escapeHtml(chapter.title)}</h2>
          <p class="muted small">Setting: ${escapeHtml(chapter.setting)}${isBeyondProgress ? ' · Ahead of your current chapter' : ''}</p>
        </div>
      </div>
      <div>${checklistHtml}</div>

      <div class="spoiler-box">
        ${
          showSpoilersHere
            ? `
              <div class="card-header" style="margin-bottom:4px;">
                <strong style="color:#ff9eb0;">Point of No Return &amp; Specific Missables</strong>
                ${
                  state.allowSpoilers
                    ? ''
                    : `<button type="button" class="text-btn hide-ch-spoiler-btn">Hide</button>`
                }
              </div>
              <p class="small" style="color:#ffd8df;margin:0 0 6px;"><strong>Cutoff:</strong> ${escapeHtml(chapter.spoilerDetails.pointOfNoReturn)}</p>
              <p class="qa-answer" style="font-size:0.86rem;margin:0;">${escapeHtml(chapter.spoilerDetails.specificMissables)}</p>
            `
            : `
              <div class="spoiler-locked">
                <span class="small" style="color:#ffb4c2;">Mission cutoff names &amp; specific missables hidden</span>
                <button type="button" class="danger-btn unlock-ch-spoiler-btn" style="min-height:36px;padding:6px 12px;font-size:0.82rem;">
                  Allow Spoilers
                </button>
              </div>
            `
        }
      </div>

      <div style="margin-top:12px;">
        <button id="refresh-ch-tips-btn" class="ghost-btn full-width" type="button">
          ✨ Fetch Internet Consensus Tips via Gemini
        </button>
      </div>
      ${
        aiTips
          ? `
            <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
              <span class="tier-badge tier-2">Community Consensus (Gemini)</span>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:0.9rem;">
                ${(aiTips.tips || []).map((t) => `<li style="margin-bottom:6px;">${escapeHtml(t)}</li>`).join('')}
              </ul>
              ${
                aiTips.pointOfNoReturn
                  ? `<p class="small" style="color:var(--amber);margin-top:8px;"><strong>Cutoff note:</strong> ${escapeHtml(aiTips.pointOfNoReturn)}</p>`
                  : ''
              }
              ${renderSources(aiTips.sources)}
            </div>
          `
          : ''
      }
    </div>
  `;

  chapterDetailEl.querySelectorAll('input[data-prep-id]').forEach((cb) => {
    cb.addEventListener('change', () => {
      state.checkedPrep[cb.dataset.prepId] = cb.checked;
      saveState();
      renderChapters();
    });
  });

  chapterDetailEl.querySelector('.unlock-ch-spoiler-btn')?.addEventListener('click', () => {
    chapterSpoilerUnlocked[chapter.id] = true;
    renderChapters();
  });

  chapterDetailEl.querySelector('.hide-ch-spoiler-btn')?.addEventListener('click', () => {
    chapterSpoilerUnlocked[chapter.id] = false;
    renderChapters();
  });

  document.getElementById('refresh-ch-tips-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Fetching consensus tips...';
    try {
      const res = await fetchChapterConsensusTips({
        apiKey: state.apiKey,
        model: getEffectiveModel(),
        useGrounding: state.useGrounding,
        chapter,
        allowSpoilers: showSpoilersHere,
      });
      state.chapterAiTips[chapter.id] = res;
      saveState();
      renderChapters();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = `Error: ${err.message}`;
    }
  });
}

// TAB 3: MISSION HELPER (LAYERED SPOILERS)
function renderMissionResult(entry) {
  if (!entry) {
    missionResultArea.innerHTML = '';
    return;
  }

  const stepsOpen = Boolean(entry.stepsUnlocked || state.allowSpoilers);
  const fullOpen = Boolean(entry.spoilerUnlocked || state.allowSpoilers);

  missionResultArea.innerHTML = `
    <div class="tier-card">
      <div class="card-header">
        <h3 style="margin:0;">${escapeHtml(entry.missionLabel || entry.query)}</h3>
        <span class="tag">${escapeHtml(entry.createdAt || '')}</span>
      </div>

      <div style="margin-top:10px;">
        <span class="tier-badge tier-1">1 · Spoiler-Free Nudge</span>
        <p class="qa-answer">${formatPs5Text(entry.nudge || '')}</p>
      </div>

      <div class="spoiler-box" style="border-color:rgba(56,232,255,0.35);background:rgba(56,232,255,0.06);">
        ${
          stepsOpen
            ? `
              <span class="tier-badge tier-2">2 · Gameplay Steps</span>
              <ol style="margin:6px 0 0;padding-left:20px;font-size:0.92rem;">
                ${(entry.steps || []).map((s) => `<li style="margin-bottom:5px;">${formatPs5Text(s)}</li>`).join('')}
              </ol>
            `
            : `
              <div class="spoiler-locked">
                <span class="small" style="color:var(--cyan);">Need more help? Reveal objective steps</span>
                <button id="reveal-steps-btn" type="button" class="ghost-btn" style="min-height:36px;padding:6px 12px;font-size:0.82rem;">
                  Show Steps
                </button>
              </div>
            `
        }
      </div>

      <div class="spoiler-box">
        ${
          fullOpen
            ? `
              <span class="tier-badge tier-3">3 · Full Walkthrough &amp; Spoilers</span>
              <p class="qa-answer">${formatPs5Text(entry.fullSpoiler || '')}</p>
            `
            : `
              <div class="spoiler-locked">
                <span class="small" style="color:#ffb4c2;">Plot twists, choices &amp; full walkthrough locked</span>
                <button id="allow-mission-spoiler-btn" type="button" class="danger-btn" style="min-height:36px;padding:6px 12px;font-size:0.82rem;">
                  Allow Spoilers
                </button>
              </div>
            `
        }
      </div>

      ${renderSources(entry.sources)}
    </div>
  `;

  document.getElementById('reveal-steps-btn')?.addEventListener('click', () => {
    entry.stepsUnlocked = true;
    saveState();
    renderMissionResult(entry);
  });

  document.getElementById('allow-mission-spoiler-btn')?.addEventListener('click', () => {
    entry.spoilerUnlocked = true;
    saveState();
    renderMissionResult(entry);
  });
}

function renderMissionHistory() {
  const list = state.missionHistory || [];
  if (!list.length) {
    missionHistoryList.innerHTML = `<div class="card"><p class="muted" style="margin:0;">No mission lookups yet.</p></div>`;
    return;
  }

  missionHistoryList.innerHTML = list
    .map(
      (item, idx) => `
      <button type="button" class="card" style="text-align:left;cursor:pointer;" data-m-idx="${idx}">
        <div class="card-header" style="margin:0;">
          <strong style="color:var(--text);">${escapeHtml(item.missionLabel || item.query)}</strong>
          <span class="tag">${item.spoilerUnlocked ? 'Spoilers Opened' : 'Spoiler-Safe'}</span>
        </div>
        <p class="muted small" style="margin-top:4px;">${escapeHtml(item.query)}</p>
      </button>`
    )
    .join('');

  missionHistoryList.querySelectorAll('button[data-m-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMissionResult = state.missionHistory[Number(btn.dataset.mIdx)];
      renderMissionResult(activeMissionResult);
      missionResultArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

askMissionBtn.addEventListener('click', async () => {
  const missionQuery = missionInput.value.trim();
  if (!missionQuery) {
    missionInput.focus();
    return;
  }
  const troubleContext = missionContextInput.value.trim();

  askMissionBtn.disabled = true;
  missionResultArea.innerHTML = `<div class="card"><p class="muted" style="margin:0;">Looking up spoiler-safe hints...</p></div>`;

  try {
    const res = await askMissionHelp({
      apiKey: state.apiKey,
      model: getEffectiveModel(),
      useGrounding: state.useGrounding,
      missionQuery,
      troubleContext,
      currentChapter: state.currentChapter,
      allowSpoilers: state.allowSpoilers,
    });

    const entry = {
      id: `m-${Date.now()}`,
      query: missionQuery,
      missionLabel: res.missionLabel || missionQuery,
      nudge: res.nudge,
      steps: Array.isArray(res.steps) ? res.steps : [],
      fullSpoiler: res.fullSpoiler,
      sources: res.sources || [],
      stepsUnlocked: false,
      spoilerUnlocked: state.allowSpoilers,
      createdAt: new Date().toLocaleDateString(),
    };

    state.missionHistory = [entry, ...(state.missionHistory || [])].slice(0, 12);
    saveState();
    activeMissionResult = entry;
    renderMissionResult(entry);
    renderMissionHistory();
  } catch (err) {
    missionResultArea.innerHTML = `<div class="card"><p style="margin:0;color:#ffb4c2;"><strong>Error:</strong> ${escapeHtml(err.message)}</p></div>`;
  } finally {
    askMissionBtn.disabled = false;
  }
});

// TAB 4: SETTINGS & BACKUP
function syncSettingsUi() {
  apiKeyInput.value = state.apiKey || '';
  modelSelect.value = getEffectiveModel();
  groundingToggle.checked = Boolean(state.useGrounding);
  currentChapterSelect.value = String(state.currentChapter || 1);
}

toggleKeyVisBtn.addEventListener('click', () => {
  const hidden = apiKeyInput.type === 'password';
  apiKeyInput.type = hidden ? 'text' : 'password';
  toggleKeyVisBtn.textContent = hidden ? 'Hide' : 'Show';
});

currentChapterSelect.addEventListener('change', () => {
  const chNum = Number(currentChapterSelect.value);
  state.currentChapter = chNum;
  state.selectedChapterTab = chNum;
  saveState();
  updateHeader();
  renderChapters();
});

saveSettingsBtn.addEventListener('click', () => {
  state.apiKey = apiKeyInput.value.trim();
  state.model = ALLOWED_MODELS.includes(modelSelect.value) ? modelSelect.value : DEFAULT_MODEL;
  state.useGrounding = groundingToggle.checked;
  state.currentChapter = Number(currentChapterSelect.value);
  saveState();
  updateHeader();
  settingsFeedback.textContent = `Saved! Using ${getEffectiveModel()}.`;
});

testApiBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  settingsFeedback.textContent = 'Checking Gemini API key & models...';
  try {
    const models = await listAvailableModels(key);
    const chatModels = models.filter(
      (m) => m.includes('gemini') && !/-(tts|image|embedding|robotics|computer-use)/i.test(m)
    );
    const displayList = chatModels.length ? chatModels : models;
    settingsFeedback.textContent = `Key works! Available text models: ${displayList.join(', ')}`;
  } catch (err) {
    settingsFeedback.textContent = `Check failed: ${err.message}`;
  }
});

exportBtn.addEventListener('click', () => {
  const backup = {
    exportedAt: new Date().toISOString(),
    currentChapter: state.currentChapter,
    customQa: state.customQa,
    checkedPrep: state.checkedPrep,
    chapterAiTips: state.chapterAiTips,
    missionHistory: state.missionHistory,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'leonida-companion-backup.json';
  a.click();
  URL.revokeObjectURL(url);
});

importInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state = {
      ...state,
      currentChapter: parsed.currentChapter ?? state.currentChapter,
      customQa: Array.isArray(parsed.customQa) ? parsed.customQa : state.customQa,
      checkedPrep: parsed.checkedPrep || state.checkedPrep,
      chapterAiTips: parsed.chapterAiTips || state.chapterAiTips,
      missionHistory: Array.isArray(parsed.missionHistory) ? parsed.missionHistory : state.missionHistory,
    };
    saveState();
    updateHeader();
    syncSettingsUi();
    renderQaList();
    renderChapters();
    renderMissionHistory();
    settingsFeedback.textContent = 'Backup imported!';
  } catch {
    settingsFeedback.textContent = 'Invalid JSON backup file.';
  }
});

// Service Worker (HTTPS/localhost)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Initial Render
updateHeader();
syncSettingsUi();
renderQaList();
renderChapters();
renderMissionHistory();
