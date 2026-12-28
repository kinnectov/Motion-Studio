'use strict';

const TYPE_LABELS = {
  hero: 'Хук',
  chalkboard: 'Доска',
  card: 'Карточка',
  metric: 'Цифра',
  chart: 'График',
  gauge: 'Датчик',
  toggle: 'Свитч',
  steps: 'Шаги',
  chat: 'Чат',
  diagram: 'Схема',
  equation: 'Формула',
  vs: 'Баттл VS',
  'before-after': 'До / После',
  quote: 'Цитата',
  timeline: 'Таймлайн',
  progress: 'Прогресс',
  donut: 'Круговая',
  bars: 'Столбцы',
  funnel: 'Воронка',
  podium: 'Пьедестал',
  'pros-cons': 'Плюсы/Минусы',
  'myth-fact': 'Миф/Правда',
  rating: 'Отзыв 5★',
  pricing: 'Оффер',
  alert: 'Важно',
  poll: 'Опрос',
  checklist: 'Чек-лист',
  notification: 'Push',
  'kpi-grid': 'KPI 2×2',
  calendar: 'Календарь',
  code: 'Код',
  phone: 'Смартфон',
  roadmap: 'Roadmap',
  cta: 'CTA',
};

const CLASSIC_STICKMAN_CFG = {
  bodyColor: '#f4f6ff',
  accentColor: '#6366f1',
  outlineColor: 'rgba(15, 23, 42, 0.42)',
  thickness: 'normal',
  headStyle: 'solid',
  expression: 'smile',
  outfit: 'hoodie',
  outfitColor: '#3b82f6',
  accessory: 'none',
  shoes: true,
  glow: false,
};

const STYLE_SWATCHES = [
  { id: 'emerald-dark', label: 'Изумруд', dot: '#10f59b' },
  { id: 'editorial-light', label: 'Светлый', dot: '#2563eb' },
  { id: 'indigo-dark', label: 'Индиго', dot: '#7c86ff' },
  { id: 'sunset-dark', label: 'Закат', dot: '#fb923c' },
  { id: 'new-year', label: '🎄 Новогодний', dot: 'linear-gradient(135deg,#ef4444,#fbbf24)', badge: 'Новое!' },
];

const $ = (id) => document.getElementById(id);

const state = {
  health: { ffmpeg: { available: false }, ai: { provider: 'local' } },
  stickmanPacks: [],
  stickmanImages: {}, // active pack pose -> HTMLImageElement
  stickmanAssets: { headImg: null, bodyImg: null },
  mediaImages: {}, // uploaded overlay photo id/url -> HTMLImageElement
  styleFiles: [],
  defaultAvatarUrl: null,
  avatarImg: null,
  // Current project
  project: makeEmptyProject(),
  selectedSceneIdx: 0,
  isPlaying: false,
  muted: false,
  currentTime: 0,
  undoStack: [],
  redoStack: [],
  exportSessionId: null,
  exportCancelled: false,
  // Stickman Generator state
  smGenConfig: { ...StickmanGen.DEFAULT_CONFIG },
  smGenPose: '4',
  smGenLightBg: false,
  // Photo-to-Stickman state
  pgSourceImg: null,
  pgResult: null,
  pgConfig: null,
  pgHeadImg: null,
  pgBodyImg: null,
  pgAnimating: true,
  pgLightBg: false,
  // Paragraph Montage overrides
  paraOverrides: {},
  paraDurOverrides: {},
  paraOpenFromWizard: false,
};

function makeEmptyProject() {
  return {
    projectName: 'Новый ролик',
    slug: 'test-video',
    videoType: 'explainer',
    aspect: '9:16',
    stylePreset: 'emerald-dark',
    authorName: 'Motion Studio',
    watermark: '@motion_studio',
    bgWatermark: 'GROWTH',
    watermarkMode: 'throughout', // throughout | end | both | off
    watermarkPos: 'bottom-center',
    watermarkOpacity: 0.85,
    outroDuration: 2.8,
    outroText: 'Подписывайся, чтобы не пропустить новое',
    outroButton: 'Подписаться',
    avatarFile: null,
    avatarUrl: null,
    showCaptions: true,
    showProgress: true,
    showCounter: true,
    endFadeOut: true,
    liveStickman: true,
    talkMode: 'auto',
    lipSyncEnvelope: null,
    lipSyncHz: 30,
    soundEnabled: true,
    musicStyle: 'ambient',
    sfxVolume: 0.65,
    voiceoverFile: null,
    voiceoverVolume: 1.0,
    stickmanPackId: 'default',
    defaultStickman: '1',
    media: [],
    overlays: [],
    widgets: [],
    chatHistory: [],
    scenes: [],
  };
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(text) {
  return (
    String(text || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9а-яё_-]/gi, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'test-video'
  );
}

let toastTimer = null;
function toast(msg, ms = 2400) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(id).classList.add('active');
}

function cloneProjectSnapshot() {
  return JSON.parse(
    JSON.stringify({
      videoType: state.project.videoType,
      aspect: state.project.aspect,
      stylePreset: state.project.stylePreset,
      watermark: state.project.watermark,
      bgWatermark: state.project.bgWatermark,
      watermarkMode: state.project.watermarkMode,
      stickmanPackId: state.project.stickmanPackId,
      showCaptions: state.project.showCaptions,
      showProgress: state.project.showProgress,
      showCounter: state.project.showCounter,
      scenes: state.project.scenes,
    })
  );
}

function pushUndo() {
  state.undoStack.push(cloneProjectSnapshot());
  if (state.undoStack.length > 30) state.undoStack.shift();
  state.redoStack = [];
  updateUndoButtons();
}

function applySnapshot(snap) {
  Object.assign(state.project, JSON.parse(JSON.stringify(snap)));
  state.selectedSceneIdx = Math.max(0, Math.min(state.project.scenes.length - 1, state.selectedSceneIdx));
  state.currentTime = Math.min(state.currentTime, totalDuration());
  loadActiveStickmanPack(state.project.stickmanPackId || 'default');
  syncAllControls();
  renderScenesStrip();
  loadSceneIntoEditor(state.selectedSceneIdx);
  renderFrame();
}

function undo() {
  if (!state.undoStack.length) return;
  state.redoStack.push(cloneProjectSnapshot());
  applySnapshot(state.undoStack.pop());
  updateUndoButtons();
  toast('Отменено');
}

function redo() {
  if (!state.redoStack.length) return;
  state.undoStack.push(cloneProjectSnapshot());
  applySnapshot(state.redoStack.pop());
  updateUndoButtons();
  toast('Повторено');
}

function updateUndoButtons() {
  $('btn-undo').disabled = !state.undoStack.length;
  $('btn-redo').disabled = !state.redoStack.length;
  if ($('btn-strike-undo')) $('btn-strike-undo').disabled = !state.undoStack.length;
}

function totalDuration() {
  return MotionEngine.getTotalDuration(state.project.scenes, state.project);
}

function scenesOnlyDuration() {
  return state.project.scenes.reduce((acc, s) => acc + Math.max(0.8, Number(s.duration) || 3.5), 0);
}

function getSceneStartTime(idx) {
  let t = 0;
  for (let i = 0; i < idx && i < state.project.scenes.length; i++) {
    t += Math.max(0.8, Number(state.project.scenes[i].duration) || 3.5);
  }
  return t;
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function makeDefaultData(type) {
  switch (type) {
    case 'metric':
      return { value: '100', unit: 'чел', numericTarget: 100 };
    case 'chart':
      return { badge: 'В долгую', stat: '+320%', points: [14, 20, 29, 44, 62, 81, 100] };
    case 'gauge':
      return { percent: 17, label: 'Устойчивость темпа' };
    case 'toggle':
      return { leftLabel: 'Ждать', rightLabel: 'Продавать', activeRight: true, badge: 'Продавать', caption: 'Деньги с первых постов' };
    case 'steps':
      return {
        items: [
          { num: '01', title: 'Реальные задачи', desc: 'Решай боль зрителя' },
          { num: '02', title: 'Рабочий процесс', desc: 'Без лишнего пафоса' },
          { num: '03', title: 'Итоги работы', desc: 'Прозрачный результат' },
        ],
        activeIndex: 1,
      };
    case 'chat':
      return {
        avatar: 'TG',
        sender: 'Живой клиент',
        role: 'Подписчик из ленты',
        time: 'Сейчас',
        message: 'У меня есть конкретная задача. Поможете?',
        tag: 'Целевой лид',
        status: 'Готов платить',
      };
    case 'diagram':
      return {
        rootTag: 'ДЕНЬ 1',
        rootTitle: 'Профиль-витрина',
        children: [
          { tag: 'КТО', title: 'Ниша' },
          { tag: 'ОФФЕР', title: 'Какую боль решаешь' },
          { tag: 'ВХОД', title: 'Куда писать' },
        ],
        activeChild: 1,
      };
    case 'equation':
      return {
        leftTag: 'Оплата',
        leftValue: 'Живые ₽',
        rightTag: 'Пруфы',
        rightValue: 'Кейсы',
        resultTag: 'РЕЗУЛЬТАТ',
        resultValue: 'Деньги и доверие',
      };
    case 'chalkboard':
      return {
        sketch: 'growth',
        chalkColor: '#f8fafc',
        accentChalk: '#7ef9b4',
        note: 'Вот как работает система!',
        highlightText: '+320%',
      };
    case 'card':
      return { rightLabel: 'Логика алгоритмов' };
    case 'vs':
      return { leftTitle: 'Обычный путь', leftSub: 'Много хаоса', rightTitle: 'Система', rightSub: 'Чёткий результат', winner: 'right' };
    case 'before-after':
      return { beforeLabel: 'ДО', beforeText: 'Выгорание и 0 заявок', afterLabel: 'ПОСЛЕ', afterText: 'Стабильный поток и рост' };
    case 'quote':
      return { quote: 'Дисциплина всегда побеждает мотивацию на длинной дистанции.', author: 'Правило роста', role: 'Заметка дня' };
    case 'timeline':
      return { items: [{ tag: 'ДЕНЬ 1', title: 'Старт и идея' }, { tag: 'ДЕНЬ 7', title: 'Первые тесты' }, { tag: 'ДЕНЬ 30', title: 'Система и рост' }] };
    case 'progress':
      return { bars: [{ label: 'Стабильность', value: 92 }, { label: 'Охваты', value: 78 }, { label: 'Конверсия', value: 64 }] };
    case 'donut':
      return { percent: 74, centerLabel: 'результат', segments: [{ label: 'Практика', value: 74 }, { label: 'Теория', value: 26 }] };
    case 'bars':
      return { items: [{ label: 'Пн', value: 28 }, { label: 'Вт', value: 44 }, { label: 'Ср', value: 62 }, { label: 'Чт', value: 85 }, { label: 'Пт', value: 100 }], unit: '%' };
    case 'funnel':
      return { stages: [{ label: 'Просмотры', value: '10 000', ratio: 1 }, { label: 'Вовлечение', value: '2 400', ratio: 0.78 }, { label: 'Переходы', value: '520', ratio: 0.56 }, { label: 'Заявки', value: '84', ratio: 0.36 }] };
    case 'podium':
      return { first: 'Регулярность', second: 'Подача', third: 'Тренды' };
    case 'pros-cons':
      return { pros: ['Быстрый запуск', 'Понятная система', 'Рост на дистанции'], cons: ['Нужен ритм', 'Без магии за 1 день'] };
    case 'myth-fact':
      return { myth: 'Нужно 100k подписчиков', fact: 'Достаточно 100 живых людей' };
    case 'rating':
      return { stars: 5, reviewer: 'Алексей К.', role: 'Клиент', text: 'За две недели выстроили понятный план и получили первые заявки!' };
    case 'pricing':
      return { oldPrice: '9 900 ₽', newPrice: '2 990 ₽', badge: '-70%', features: ['Полный разбор', 'Готовые шаблоны', 'Поддержка'] };
    case 'alert':
      return { badge: 'ОШИБКА №1', tip: 'Не пропускай больше двух дней подряд' };
    case 'poll':
      return { question: 'Что важнее для роста?', options: [{ label: 'Регулярность', percent: 76 }, { label: 'Идеальный монтаж', percent: 24 }] };
    case 'checklist':
      return { items: ['Выбрать одну тему', 'Снять короткий ролик', 'Опубликовать без правок', 'Замерить отклик'] };
    case 'notification':
      return { app: 'Motion Studio', time: 'только что', head: 'Новая заявка!', body: 'Хочу такой же ролик для своего проекта 🚀' };
    case 'kpi-grid':
      return { items: [{ label: 'Охваты', value: '+320%' }, { label: 'Заявки', value: '48' }, { label: 'Удержание', value: '81%' }, { label: 'Ритм', value: '3×/нед' }] };
    case 'calendar':
      return { month: 'ПЛАН НА НЕДЕЛЮ', activeDays: [0, 2, 4, 6], streak: '4 выпуска' };
    case 'code':
      return { file: 'growth.js', lines: ['const step = "1 ролик в 2 дня";', 'const consistency = true;', 'if (consistency) grow("+320%");', 'export default result;'] };
    case 'phone':
      return { screenTag: 'LIVE', screenValue: '+1 240', screenLabel: 'новых подписчиков', cta: 'Открыть разбор' };
    case 'roadmap':
      return { steps: [{ num: '1', label: 'Идея' }, { num: '2', label: 'Сценарий' }, { num: '3', label: 'Монтаж' }, { num: '4', label: 'Релиз' }], activeStep: 2 };
    case 'cta':
      return { badge: 'ФИНАЛ', button: 'Подписаться →', hint: 'Сохрани, чтобы не потерять' };
    default:
      return { showBar: true };
  }
}

function createStarterScenes() {
  const pose = state.project.defaultStickman || '4';
  const title = state.project.projectName || state.project.slug;
  return [
    {
      id: `scene-1-${Date.now()}`,
      type: 'hero',
      duration: 3.6,
      kicker: 'СТАРТ',
      pill: 'Ловушка новичка',
      title: 'Жду первые [10 тысяч] подписчиков',
      subtitle: `${title} — разбор по шагам`,
      narration: 'Жду первые десять тысяч подписчиков, чтобы начать продавать.',
      animation: 'zoom-in',
      stickmanPose: pose,
      stickmanTalkPose: '6',
      data: { showBar: true },
    },
    {
      id: `scene-2-${Date.now()}`,
      type: 'gauge',
      duration: 3.6,
      kicker: 'РЫВОК НА ИЗНОС',
      pill: 'Знакомо?',
      title: 'Режим «пашу каждый день»',
      subtitle: 'Без системы запал заканчивается за 2 недели',
      narration: 'На рывке без системы удерживают темп всего семнадцать процентов.',
      animation: 'slide-up',
      stickmanPose: '5',
      stickmanTalkPose: '1',
      data: { percent: 17, label: 'Устойчивость темпа' },
    },
    {
      id: `scene-3-${Date.now()}`,
      type: 'toggle',
      duration: 3.8,
      kicker: 'СМЕНА ФОКУСА',
      pill: 'Монетизация',
      title: 'Как забирать результат сразу',
      subtitle: 'Переключаем фокус на действие',
      narration: 'Вместо ожидания охватов включай реальные продажи с первых постов.',
      animation: 'blur-pop',
      stickmanPose: '2',
      stickmanTalkPose: '6',
      data: makeDefaultData('toggle'),
    },
    {
      id: `scene-4-${Date.now()}`,
      type: 'metric',
      duration: 3.5,
      kicker: 'МИНИМУМ',
      pill: 'Минимум аудитории',
      title: 'Достаточно для первых продаж',
      subtitle: 'Начни с сотни живых подписчиков',
      narration: 'Даже сто человек уже достаточно для первых продаж.',
      animation: 'zoom-in',
      stickmanPose: '8',
      stickmanTalkPose: '2',
      data: { value: '100', unit: 'чел', numericTarget: 100 },
    },
    {
      id: `scene-5-${Date.now()}`,
      type: 'chart',
      duration: 3.9,
      kicker: 'СИЛА ДИСТАНЦИИ',
      pill: 'Главный фактор',
      title: 'Охваты на дистанции',
      subtitle: 'Решает только регулярность на длинном отрезке',
      narration: 'На длинном отрезке решает только регулярная дистанция.',
      animation: 'slide-up',
      stickmanPose: '3',
      stickmanTalkPose: '7',
      data: { badge: 'В долгую', stat: '+320%', points: [12, 18, 26, 38, 56, 78, 100] },
    },
    {
      id: `scene-6-${Date.now()}`,
      type: 'equation',
      duration: 3.8,
      kicker: 'ДВОЙНАЯ ВЫГОДА',
      pill: 'Маховик дохода',
      title: 'Что дают первые клиенты',
      subtitle: 'Сохраняй формулу',
      narration: 'Живая оплата плюс кейсы дают деньги и доверие.',
      animation: 'zoom-in',
      stickmanPose: '7',
      stickmanTalkPose: '6',
      data: makeDefaultData('equation'),
    },
  ];
}

/* ================================================================
   BOOTSTRAP & ASSETS
   ================================================================ */

async function loadHealth() {
  const res = await fetch('/api/health');
  const data = await res.json();
  state.health = data;

  const ffEl = $('status-ffmpeg');
  if (data.ffmpeg?.available) {
    ffEl.textContent = 'FFmpeg: MP4 готов';
    ffEl.className = 'status-pill ok';
  } else {
    ffEl.textContent = 'FFmpeg не найден (WebM)';
    ffEl.className = 'status-pill warn';
  }
  updateAiBadges(data.ai);
}

function updateAiBadges(ai) {
  const p = ai?.provider || 'local';
  let label = 'Strike AI · Умный';
  let isLlm = false;
  if (p === 'gemini') {
    label = `Strike · Gemini (${ai.model || 'flash'})`;
    isLlm = true;
  } else if (p === 'openai') {
    label = `Strike · OpenAI (${ai.model || 'gpt'})`;
    isLlm = true;
  } else if (p === 'ollama') {
    label = `Strike · Ollama (${ai.model || 'local'})`;
    isLlm = true;
  }
  const wBadge = $('status-ai');
  wBadge.textContent = `⚡ ${label}`;
  wBadge.className = `status-pill status-pill-btn ${isLlm ? 'ok' : ''}`;

  const aBadge = $('agent-mode-badge');
  aBadge.textContent = label;
  aBadge.classList.toggle('llm', isLlm);
}

function renderPresetSwatches(containerId) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = STYLE_SWATCHES.map(
    (sw) => `
    <button type="button" class="preset-chip ${sw.id === 'new-year' ? 'new-year-chip' : ''} ${state.project.stylePreset === sw.id ? 'active' : ''}" data-style="${sw.id}">
      <span class="preset-dot" style="background:${sw.dot}"></span>
      <span>${sw.label}</span>
      ${sw.badge ? `<span class="preset-new-badge">${sw.badge}</span>` : ''}
    </button>`
  ).join('');
  el.querySelectorAll('.preset-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.project.stylePreset = btn.dataset.style;
      renderPresetSwatches('wizard-style-presets');
      renderPresetSwatches('proj-style-presets');
      $('quick-style').value = state.project.stylePreset;
      renderFrame();
    });
  });
}

function getActiveStickmanConfig() {
  const pack = getActivePack();
  if (pack && !pack.builtIn && pack.config && Object.keys(pack.config).length) {
    return pack.config;
  }
  return CLASSIC_STICKMAN_CFG;
}

function createChalkDemoScenes() {
  return [
    {
      id: `scene-chalk-1-${Date.now()}`,
      type: 'hero',
      duration: 3.4,
      kicker: 'РАЗБОР У ДОСКИ',
      pill: 'Живой ведущий',
      title: 'Смотри, как [быстро] растёт канал',
      subtitle: 'Сейчас возьму мел и нарисую всю схему',
      narration: 'Привет! Сейчас я возьму мел и прямо на доске нарисую, как растёт канал.',
      animation: 'zoom-in',
      stickmanPose: '4',
      stickmanTalkPose: '6',
      stickmanAction: 'wave',
      data: { showBar: true },
    },
    {
      id: `scene-chalk-2-${Date.now()}`,
      type: 'chalkboard',
      duration: 4.8,
      kicker: 'РИСУЕМ МЕЛОМ',
      pill: 'Шаг 1 · Схема',
      title: 'Рост на длинной дистанции',
      subtitle: '',
      narration: 'Смотри на доску: регулярные шаги складываются и дают мощный рост плюс триста двадцать процентов.',
      animation: 'slide-up',
      stickmanPose: '2',
      stickmanTalkPose: '6',
      stickmanAction: 'chalk',
      data: {
        sketch: 'growth',
        chalkColor: '#f8fafc',
        accentChalk: '#10f59b',
        note: 'Регулярность × качество = рост',
        highlightText: '+320%',
      },
    },
    {
      id: `scene-chalk-3-${Date.now()}`,
      type: 'chalkboard',
      duration: 4.4,
      kicker: 'ИДЕЯ',
      pill: 'Шаг 2 · Фокус',
      title: 'Одна сильная идея в ролик',
      subtitle: '',
      narration: 'Не перегружай зрителя: одна яркая идея и понятный пример работают лучше всего.',
      animation: 'blur-pop',
      stickmanPose: '5',
      stickmanTalkPose: '8',
      stickmanAction: 'chalk',
      data: {
        sketch: 'bulb',
        chalkColor: '#f8fafc',
        accentChalk: '#fde047',
        note: '1 ролик = 1 главная мысль',
        highlightText: 'ХИТ',
      },
    },
    {
      id: `scene-chalk-4-${Date.now()}`,
      type: 'equation',
      duration: 3.8,
      kicker: 'ИТОГ',
      pill: 'Забирай формулу',
      title: 'Твой результат с первого дня',
      subtitle: 'Подписывайся и пробуй!',
      narration: 'Классная идея плюс регулярный выпуск дают взрывной результат и живую аудиторию!',
      animation: 'zoom-in',
      stickmanPose: '7',
      stickmanTalkPose: '6',
      stickmanAction: 'celebrate',
      data: {
        leftTag: 'Подача',
        leftValue: 'Просто',
        rightTag: 'Ритм',
        rightValue: '3×/нед',
        resultTag: 'РЕЗУЛЬТАТ',
        resultValue: 'Рост и подписчики',
      },
    },
  ];
}

async function analyzeVoiceoverLipSync(source) {
  const statusEl = $('lipsync-status');
  if (statusEl) {
    statusEl.textContent = 'Анализ речи для липсинка...';
    statusEl.className = 'lipsync-badge';
  }
  try {
    const arrBuf = source instanceof Blob ? await source.arrayBuffer() : await fetch(source).then((r) => r.arrayBuffer());
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error('AudioContext недоступен');
    const actx = new AudioCtx();
    const audioBuf = await actx.decodeAudioData(arrBuf.slice(0));
    const ch = audioBuf.getChannelData(0);
    const sr = audioBuf.sampleRate;
    const hz = 30;
    const win = Math.max(1, Math.floor(sr / hz));
    const raw = [];
    for (let i = 0; i < ch.length; i += win) {
      let sum = 0;
      const end = Math.min(ch.length, i + win);
      for (let j = i; j < end; j++) sum += ch[j] * ch[j];
      raw.push(Math.sqrt(sum / Math.max(1, end - i)));
    }
    try { await actx.close(); } catch {}

    // Normalize using 95th percentile so loud peaks don't crush normal words
    const sorted = [...raw].sort((a, b) => a - b);
    const peak = Math.max(0.01, sorted[Math.floor(sorted.length * 0.95)] || 0.01);
    const env = raw.map((v, i) => {
      const prev = raw[Math.max(0, i - 1)];
      const next = raw[Math.min(raw.length - 1, i + 1)];
      const smooth = prev * 0.22 + v * 0.56 + next * 0.22;
      return Math.round(Math.min(1, smooth / peak) * 100);
    });
    state.project.lipSyncEnvelope = env;
    state.project.lipSyncHz = hz;
    await saveProject(true);
    if (statusEl) {
      statusEl.textContent = `Липсинк по озвучке: ${audioBuf.duration.toFixed(1)}с ✅`;
      statusEl.className = 'lipsync-badge ready';
    }
    renderFrame();
    return env;
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = 'Липсинк: авто по тексту';
      statusEl.className = 'lipsync-badge';
    }
    return null;
  }
}

function getActivePack() {
  const id = state.project.stickmanPackId || 'default';
  return state.stickmanPacks.find((p) => p.id === id) || state.stickmanPacks[0] || { id: 'default', name: 'Классический', builtIn: true, poses: ['1','2','3','4','5','6','7','8'], baseUrl: '/stickmens' };
}

function syncPackSelectors() {
  const opts = state.stickmanPacks
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}${p.builtIn ? '' : ' ★'}</option>`)
    .join('');
  ['wizard-stickman-pack', 'ed-stickman-pack'].forEach((id) => {
    const sel = $(id);
    if (!sel) return;
    sel.innerHTML = opts;
    const valid = state.stickmanPacks.some((p) => p.id === state.project.stickmanPackId);
    sel.value = valid ? state.project.stickmanPackId : 'default';
  });
  const delBtn = $('btn-del-stickman-pack');
  if (delBtn) {
    const pack = getActivePack();
    delBtn.classList.toggle('hidden', Boolean(pack.builtIn));
  }
}

function loadActiveStickmanPack(packId) {
  if (packId) state.project.stickmanPackId = packId;
  const pack = getActivePack();
  state.project.stickmanPackId = pack.id;
  state.stickmanImages = {};
  state.stickmanAssets = { headImg: null, bodyImg: null };

  (pack.poses || []).forEach((pose) => {
    const img = new Image();
    img.onload = () => renderFrame();
    img.src = `${pack.baseUrl}/${encodeURIComponent(pose)}.png?v=${encodeURIComponent(pack.updatedAt || '1')}`;
    state.stickmanImages[pose] = img;
  });

  if (pack.photoHeadUrl) {
    const hImg = new Image();
    hImg.onload = () => renderFrame();
    hImg.src = `${pack.photoHeadUrl}?v=${encodeURIComponent(pack.updatedAt || '1')}`;
    state.stickmanAssets.headImg = hImg;
  }
  if (pack.photoBodyUrl) {
    const bImg = new Image();
    bImg.onload = () => renderFrame();
    bImg.src = `${pack.photoBodyUrl}?v=${encodeURIComponent(pack.updatedAt || '1')}`;
    state.stickmanAssets.bodyImg = bImg;
  }

  syncPackSelectors();
  renderStickmanGrid($('stickman-picker-grid'), state.project.defaultStickman, pack, (pose) => {
    state.project.defaultStickman = pose;
  });
  renderStickmanGrid($('ed-stickman-grid'), state.project.scenes[state.selectedSceneIdx]?.stickmanPose || state.project.defaultStickman, pack, (pose) => {
    const s = state.project.scenes[state.selectedSceneIdx];
    if (s) {
      s.stickmanPose = pose;
      renderFrame();
    }
  });
}

function renderStickmanGrid(container, selectedVal, pack, onSelect) {
  if (!container) return;
  container.innerHTML = (pack.poses || [])
    .map((num) => {
      const sel = num === String(selectedVal) ? 'selected' : '';
      return `
      <div class="stickman-item ${sel}" data-pose="${escapeHtml(num)}">
        <img src="${pack.baseUrl}/${encodeURIComponent(num)}.png?v=${encodeURIComponent(pack.updatedAt || '1')}" alt="Pose ${escapeHtml(num)}" />
        <span>Поза ${escapeHtml(num)}</span>
      </div>`;
    })
    .join('');

  container.querySelectorAll('.stickman-item').forEach((el) => {
    el.addEventListener('click', () => {
      container.querySelectorAll('.stickman-item').forEach((x) => x.classList.remove('selected'));
      el.classList.add('selected');
      onSelect(el.dataset.pose);
    });
  });
}

function updateProfilePillUi() {
  const name = String(state.project.authorName || 'Motion Studio').trim() || 'Motion Studio';
  const handle = String(state.project.watermark || '@motion_studio').trim() || '@motion_studio';
  const url = state.project.avatarUrl || (state.project.avatarFile ? `/projects/${encodeURIComponent(state.project.slug)}/${encodeURIComponent(state.project.avatarFile)}` : state.defaultAvatarUrl);
  const initials = name.slice(0, 2).toUpperCase() || 'MS';

  const setAvatarEl = (el) => {
    if (!el) return;
    if (url) el.innerHTML = `<img src="${escapeHtml(url)}" alt="avatar" />`;
    else el.textContent = initials;
  };

  if ($('top-pill-name')) $('top-pill-name').textContent = name;
  if ($('top-pill-handle')) $('top-pill-handle').textContent = handle;
  setAvatarEl($('top-pill-avatar'));

  if ($('prof-preview-name')) $('prof-preview-name').textContent = $('prof-name')?.value?.trim() || name;
  if ($('prof-preview-handle')) $('prof-preview-handle').textContent = $('prof-handle')?.value?.trim() || handle;
  setAvatarEl($('prof-preview-avatar'));

  if ($('prof-btn-default-avatar')) $('prof-btn-default-avatar').classList.toggle('hidden', !state.project.avatarFile);
  if ($('prof-btn-remove-avatar')) $('prof-btn-remove-avatar').classList.toggle('hidden', !state.project.avatarFile);
}

function openProfileModal() {
  $('prof-name').value = state.project.authorName ?? 'Motion Studio';
  $('prof-handle').value = state.project.watermark ?? '@motion_studio';
  $('prof-wm-mode').value = state.project.watermarkMode || 'throughout';
  updateProfilePillUi();
  $('modal-profile').classList.remove('hidden');
}

function loadAvatarImage() {
  const url = state.project.avatarUrl || (state.project.avatarFile ? `/projects/${encodeURIComponent(state.project.slug)}/${encodeURIComponent(state.project.avatarFile)}` : state.defaultAvatarUrl);
  const preview = $('proj-avatar-preview');
  const initials = String(state.project.authorName || state.project.watermark || 'MS').replace(/^@/, '').trim().slice(0, 2).toUpperCase() || 'MS';

  if (url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      state.avatarImg = img;
      preview.innerHTML = `<img src="${escapeHtml(url)}" alt="avatar" />`;
      updateProfilePillUi();
      renderFrame();
    };
    img.onerror = () => {
      state.avatarImg = null;
      preview.textContent = initials;
      updateProfilePillUi();
    };
    img.src = url;
    $('btn-save-default-avatar').classList.toggle('hidden', !state.project.avatarFile);
    $('btn-remove-avatar').classList.toggle('hidden', !state.project.avatarFile);
  } else {
    state.avatarImg = null;
    preview.textContent = initials;
    $('btn-save-default-avatar').classList.add('hidden');
    $('btn-remove-avatar').classList.add('hidden');
    updateProfilePillUi();
  }
}

async function loadAssets() {
  const res = await fetch('/api/assets');
  const { styles, stickmanPacks, defaultAvatarUrl } = await res.json();
  state.styleFiles = styles || [];
  state.stickmanPacks = stickmanPacks || [];
  state.defaultAvatarUrl = defaultAvatarUrl || null;

  const stylesGrid = $('style-videos-grid');
  stylesGrid.innerHTML = state.styleFiles.length
    ? state.styleFiles
        .map(
          (f) => `
      <div class="style-video-box">
        <video src="/styles/${encodeURIComponent(f)}" muted loop autoplay playsinline></video>
        <span>${escapeHtml(f)}</span>
      </div>`
        )
        .join('')
    : '<div class="muted-text" style="font-size:12px;">Нет видео в папке styles</div>';

  loadActiveStickmanPack(state.project.stickmanPackId || 'default');
  loadAvatarImage();
}

async function loadProjects() {
  const res = await fetch('/api/projects');
  const { projects = [] } = await res.json();
  const wrap = $('recent-projects-wrap');
  const list = $('recent-projects-list');
  if (!projects.length) {
    wrap.classList.add('hidden');
    return;
  }
  wrap.classList.remove('hidden');
  $('recent-count').textContent = `${projects.length} шт.`;

  list.innerHTML = projects
    .map((p) => {
      const typeTxt = p.videoType === 'presenter' ? 'Стикмен' : 'Блоки';
      const aspectTxt = p.aspect || '9:16';
      const cnt = p.scenes?.length || 0;
      const expBadge = p.hasExport ? `<span class="mini-badge exported">MP4 ${formatBytes(p.exportSize)}</span>` : '';
      return `
      <div class="recent-card" data-slug="${escapeHtml(p.slug)}">
        <div class="recent-card-top">
          <div class="recent-card-title">${escapeHtml(p.projectName || p.slug)}</div>
          <span class="mini-badge">${escapeHtml(aspectTxt)}</span>
        </div>
        <div class="recent-badges">
          <span class="mini-badge">${typeTxt}</span>
          <span class="mini-badge">${cnt} сцен</span>
          ${expBadge}
        </div>
        <div class="recent-card-actions">
          <button class="btn-primary btn-sm act-open">Открыть</button>
          <button class="btn-secondary btn-sm act-dup" title="Дублировать">Копия</button>
          <button class="btn-danger btn-sm act-del" title="Удалить">✕</button>
        </div>
      </div>`;
    })
    .join('');

  list.querySelectorAll('.recent-card').forEach((card, i) => {
    const p = projects[i];
    card.querySelector('.act-open').addEventListener('click', () => {
      state.project = { ...makeEmptyProject(), ...p };
      state.selectedSceneIdx = 0;
      state.currentTime = 0;
      state.isPlaying = false;
      state.undoStack = [];
      state.redoStack = [];
      updateUndoButtons();
      loadActiveStickmanPack(state.project.stickmanPackId || 'default');
      loadAvatarImage();
      enterStudio();
    });
    card.querySelector('.act-dup').addEventListener('click', async () => {
      await fetch(`/api/projects/${encodeURIComponent(p.slug)}/duplicate`, { method: 'POST' });
      toast('Проект скопирован');
      loadProjects();
    });
    card.querySelector('.act-del').addEventListener('click', async () => {
      if (!confirm(`Удалить проект «${p.slug}»?`)) return;
      await fetch(`/api/projects/${encodeURIComponent(p.slug)}`, { method: 'DELETE' });
      toast('Проект удалён');
      loadProjects();
    });
  });
}

/* ================================================================
   STUDIO ENTER & SYNC
   ================================================================ */

function enterStudio() {
  if (!Array.isArray(state.project.scenes) || !state.project.scenes.length) {
    state.project.scenes = createStarterScenes();
  }
  if (!Array.isArray(state.project.chatHistory) || !state.project.chatHistory.length) {
    state.project.chatHistory = [
      {
        role: 'bot',
        text: '⚡ Привет! Я Strike AI v1.1. Вставь абзацы — я прочитаю каждый, подумаю и подберу лучшую из 34 карточек! Также теперь можно создать объёмного стикмена прямо из фото в полный рост (кнопка 📸).',
        actions: [],
        reasoning: [],
      },
    ];
  }

  syncAllControls();
  renderChatHistory();
  renderScenesStrip();
  loadSceneIntoEditor(Math.max(0, Math.min(state.project.scenes.length - 1, state.selectedSceneIdx)));
  renderFrame();
  showScreen('screen-studio');
}

function syncAllControls() {
  const p = state.project;
  $('studio-project-title').textContent = p.projectName || p.slug;
  $('studio-type-badge').textContent = p.videoType === 'presenter' ? 'Показывающийся' : 'Объяснительный';
  $('quick-aspect').value = p.aspect || '9:16';
  $('quick-style').value = p.stylePreset || 'emerald-dark';
  $('proj-video-type').value = p.videoType || 'explainer';
  $('proj-aspect').value = p.aspect || '9:16';
  if ($('proj-author-name')) $('proj-author-name').value = p.authorName ?? '';
  $('proj-watermark').value = p.watermark || '';
  $('proj-bg-watermark').value = p.bgWatermark || '';
  $('proj-wm-mode').value = p.watermarkMode || 'throughout';
  $('proj-wm-pos').value = p.watermarkPos || 'bottom-center';
  $('proj-wm-opacity').value = p.watermarkOpacity ?? 0.85;
  $('lbl-wm-op').textContent = `${Math.round((p.watermarkOpacity ?? 0.85) * 100)}%`;
  $('proj-outro-dur').value = p.outroDuration ?? 2.8;
  $('proj-outro-btn').value = p.outroButton || 'Подписаться';
  $('proj-outro-text').value = p.outroText || '';
  $('proj-show-captions').checked = p.showCaptions !== false;
  $('proj-show-progress').checked = p.showProgress !== false;
  $('proj-show-counter').checked = p.showCounter !== false;
  $('proj-live-stickman').checked = p.liveStickman !== false;
  $('proj-talk-mode').value = p.talkMode || 'auto';
  $('proj-end-fade').checked = p.endFadeOut !== false;
  const lsEl = $('lipsync-status');
  if (lsEl) {
    if (Array.isArray(p.lipSyncEnvelope) && p.lipSyncEnvelope.length > 4) {
      lsEl.textContent = `Липсинк по озвучке: ${(p.lipSyncEnvelope.length / (p.lipSyncHz || 30)).toFixed(1)}с ✅`;
      lsEl.className = 'lipsync-badge ready';
    } else if (p.talkMode === 'off') {
      lsEl.textContent = 'Рот выключен';
      lsEl.className = 'lipsync-badge';
    } else {
      lsEl.textContent = 'Липсинк: авто по тексту';
      lsEl.className = 'lipsync-badge';
    }
  }
  const curTot = totalDuration().toFixed(1);
  if ($('proj-target-dur') && document.activeElement !== $('proj-target-dur')) $('proj-target-dur').value = curTot;
  if ($('strip-target-dur') && document.activeElement !== $('strip-target-dur')) $('strip-target-dur').value = Math.round(totalDuration());
  $('proj-sound-enabled').checked = p.soundEnabled !== false;
  $('proj-music-style').value = p.musicStyle || 'ambient';
  $('proj-sfx-vol').value = p.sfxVolume ?? 0.65;
  $('lbl-sfx-vol').textContent = `${Math.round((p.sfxVolume ?? 0.65) * 100)}%`;
  $('proj-vo-vol').value = p.voiceoverVolume ?? 1;
  $('lbl-vo-vol').textContent = `${Math.round((p.voiceoverVolume ?? 1) * 100)}%`;

  const wmMode = p.watermarkMode || 'throughout';
  $('wm-pos-wrap').classList.toggle('hidden', wmMode === 'end' || wmMode === 'off');
  $('wm-outro-wrap').classList.toggle('hidden', wmMode !== 'end' && wmMode !== 'both');

  renderPresetSwatches('proj-style-presets');
  syncPackSelectors();
  $('ed-stickman-wrap').style.display = p.videoType === 'presenter' ? 'block' : 'none';
  loadAvatarImage();

  const voEl = $('audio-vo-player');
  if (p.voiceoverFile) {
    const url = `/projects/${encodeURIComponent(p.slug)}/${encodeURIComponent(p.voiceoverFile)}`;
    if (!voEl.src.endsWith(url)) voEl.src = url;
    $('voiceover-status').textContent = `Загружена: ${p.voiceoverFile}`;
    $('btn-remove-voiceover').classList.remove('hidden');
    if (!Array.isArray(p.lipSyncEnvelope) || p.lipSyncEnvelope.length < 4) {
      analyzeVoiceoverLipSync(url);
    }
  } else {
    voEl.removeAttribute('src');
    $('voiceover-status').textContent = 'Не загружена (рот двигается по тексту)';
    $('btn-remove-voiceover').classList.add('hidden');
  }

  const dims = MotionEngine.ASPECT_DIMS[p.aspect || '9:16'] || MotionEngine.ASPECT_DIMS['9:16'];
  $('stage-meta').textContent = `${dims.width}×${dims.height} · 30fps`;

  preloadMediaImages();
  renderMediaAndOverlays();
  renderWidgetsList();
}

function preloadMediaImages() {
  const list = Array.isArray(state.project.media) ? state.project.media : [];
  list.forEach((m) => {
    if (!m?.url) return;
    if (!state.mediaImages[m.id]) {
      const img = new Image();
      img.onload = () => renderFrame();
      img.src = m.url;
      state.mediaImages[m.id] = img;
      state.mediaImages[m.url] = img;
    }
  });
}

function renderMediaAndOverlays() {
  const lib = $('media-library-grid');
  const ovWrap = $('overlays-list');
  if (!lib || !ovWrap) return;

  const media = Array.isArray(state.project.media) ? state.project.media : [];
  lib.innerHTML = media
    .map(
      (m) => `
    <div class="media-thumb-card">
      <img src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name)}" />
      <div class="media-thumb-acts">
        <button type="button" class="btn-primary m-add-ov" data-mid="${escapeHtml(m.id)}">+ В видео</button>
        <button type="button" class="btn-danger m-del-ov" data-mid="${escapeHtml(m.id)}">✕</button>
      </div>
    </div>`
    )
    .join('');

  lib.querySelectorAll('.m-add-ov').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = media.find((x) => x.id === btn.dataset.mid);
      if (!m) return;
      if (!Array.isArray(state.project.overlays)) state.project.overlays = [];
      const st = Math.round(state.currentTime * 10) / 10;
      state.project.overlays.push({
        id: `ov-${Date.now().toString(36)}`,
        mediaId: m.id,
        url: m.url,
        name: m.name,
        startTime: st,
        endTime: Math.round((st + 3.5) * 10) / 10,
        x: 0.72,
        y: 0.36,
        width: 0.36,
        rotation: 0,
        rounded: true,
        border: true,
        animation: 'pop',
      });
      renderMediaAndOverlays();
      renderFrame();
      toast(`Фото «${m.name}» добавлено на ${st.toFixed(1)}с!`);
    });
  });

  lib.querySelectorAll('.m-del-ov').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mid = btn.dataset.mid;
      await fetch(`/api/projects/${encodeURIComponent(state.project.slug)}/media/${encodeURIComponent(mid)}`, { method: 'DELETE' });
      state.project.media = (state.project.media || []).filter((x) => x.id !== mid);
      state.project.overlays = (state.project.overlays || []).filter((o) => o.mediaId !== mid);
      renderMediaAndOverlays();
      renderFrame();
    });
  });

  const overlays = Array.isArray(state.project.overlays) ? state.project.overlays : [];
  const posButtons = [
    ['↖', 0.22, 0.24], ['↑', 0.5, 0.22], ['↗', 0.78, 0.24],
    ['←', 0.22, 0.48], ['•', 0.5, 0.48], ['→', 0.78, 0.48],
    ['↙', 0.22, 0.70], ['↓', 0.5, 0.72], ['↘', 0.78, 0.70],
  ];
  ovWrap.innerHTML = overlays
    .map(
      (ov, idx) => `
    <div class="ov-card" data-oi="${idx}">
      <div class="ov-head">
        <span>🖼 ${escapeHtml(ov.name || `Фото ${idx + 1}`)}</span>
        <button type="button" class="btn-danger btn-sm ov-del">✕</button>
      </div>
      <div class="row-2">
        <label>С (сек) <input type="number" class="ov-st" min="0" max="300" step="0.1" value="${Number(ov.startTime || 0).toFixed(1)}" /></label>
        <label>По (сек) <input type="number" class="ov-en" min="0.5" max="300" step="0.1" value="${Number(ov.endTime || 3).toFixed(1)}" /></label>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <div class="pos-grid-9">
          ${posButtons.map(([sym, px, py]) => `<button type="button" class="ov-pos" data-px="${px}" data-py="${py}">${sym}</button>`).join('')}
        </div>
        <div style="flex:1;display:flex;flex-direction:column;gap:5px;">
          <label>Размер: ${Math.round((Number(ov.width) || 0.36) * 100)}%
            <input type="range" class="ov-sz" min="0.12" max="0.92" step="0.02" value="${Number(ov.width) || 0.36}" />
          </label>
          <select class="ov-anim">
            <option value="pop" ${ov.animation === 'pop' ? 'selected' : ''}>Pop</option>
            <option value="slide-up" ${ov.animation === 'slide-up' ? 'selected' : ''}>Снизу</option>
            <option value="zoom" ${ov.animation === 'zoom' ? 'selected' : ''}>Zoom</option>
            <option value="fade" ${ov.animation === 'fade' ? 'selected' : ''}>Fade</option>
          </select>
        </div>
      </div>
    </div>`
    )
    .join('');

  ovWrap.querySelectorAll('.ov-card').forEach((card) => {
    const ov = overlays[Number(card.dataset.oi)];
    card.querySelector('.ov-del').addEventListener('click', () => {
      state.project.overlays.splice(Number(card.dataset.oi), 1);
      renderMediaAndOverlays();
      renderFrame();
    });
    card.querySelector('.ov-st').addEventListener('input', (e) => {
      ov.startTime = Math.max(0, parseFloat(e.target.value) || 0);
      renderFrame();
    });
    card.querySelector('.ov-en').addEventListener('input', (e) => {
      ov.endTime = Math.max(ov.startTime + 0.2, parseFloat(e.target.value) || 1);
      renderFrame();
    });
    card.querySelector('.ov-sz').addEventListener('input', (e) => {
      ov.width = Number(e.target.value);
      renderFrame();
    });
    card.querySelector('.ov-anim').addEventListener('change', (e) => {
      ov.animation = e.target.value;
      renderFrame();
    });
    card.querySelectorAll('.ov-pos').forEach((pb) => {
      pb.addEventListener('click', () => {
        ov.x = Number(pb.dataset.px);
        ov.y = Number(pb.dataset.py);
        state.currentTime = ov.startTime + 0.5;
        renderFrame();
      });
    });
  });
}

const WIDGET_NAMES = {
  'live-badge': 'Плашка',
  'like-cta': 'Лайк / CTA',
  timer: 'Таймер',
  'quote-tag': 'Тег #',
  'progress-ring': 'Кольцо %',
  'snow-garland': 'Снег и гирлянда',
};

function renderWidgetsList() {
  const wrap = $('widgets-list');
  if (!wrap) return;
  const list = Array.isArray(state.project.widgets) ? state.project.widgets : [];
  if (!list.length) {
    wrap.innerHTML = '<div class="muted-text" style="font-size:11px;">Нет виджетов. Нажмите «+», чтобы добавить.</div>';
    return;
  }
  wrap.innerHTML = list
    .map(
      (wg, i) => `
    <div class="wg-card" data-wi="${i}">
      <div class="wg-head">
        <input type="checkbox" class="wg-en" ${wg.enabled !== false ? 'checked' : ''} style="width:14px;height:14px;" />
        <span>${escapeHtml(WIDGET_NAMES[wg.type] || wg.type)}</span>
        <button type="button" class="btn-danger btn-sm wg-del">✕</button>
      </div>
      ${wg.type !== 'snow-garland' ? `
      <div class="row-2">
        ${wg.type !== 'progress-ring' ? `<input type="text" class="wg-txt" value="${escapeHtml(wg.text || '')}" placeholder="Текст" />` : `<span class="muted-text" style="font-size:10px;align-self:center;">Прогресс ролика</span>`}
        <select class="wg-pos">
          <option value="top-left" ${wg.position === 'top-left' ? 'selected' : ''}>Сверху слева</option>
          <option value="top-right" ${wg.position === 'top-right' ? 'selected' : ''}>Сверху справа</option>
          <option value="bottom-left" ${wg.position === 'bottom-left' ? 'selected' : ''}>Снизу слева</option>
          <option value="bottom-right" ${wg.position === 'bottom-right' ? 'selected' : ''}>Снизу справа</option>
        </select>
      </div>
      <div class="row-2">
        <input type="color" class="wg-col" value="${escapeHtml(wg.color || '#10f59b')}" />
        <label style="flex-direction:row;align-items:center;gap:4px;">Масш. <input type="range" class="wg-sc" min="0.7" max="1.5" step="0.1" value="${Number(wg.scale) || 1}" /></label>
      </div>` : ''}
    </div>`
    )
    .join('');

  wrap.querySelectorAll('.wg-card').forEach((card) => {
    const idx = Number(card.dataset.wi);
    const wg = list[idx];
    card.querySelector('.wg-en').addEventListener('change', (e) => {
      wg.enabled = e.target.checked;
      renderFrame();
    });
    card.querySelector('.wg-del').addEventListener('click', () => {
      state.project.widgets.splice(idx, 1);
      renderWidgetsList();
      renderFrame();
    });
    const txt = card.querySelector('.wg-txt');
    if (txt) txt.addEventListener('input', (e) => { wg.text = e.target.value; renderFrame(); });
    const pos = card.querySelector('.wg-pos');
    if (pos) pos.addEventListener('change', (e) => { wg.position = e.target.value; renderFrame(); });
    const col = card.querySelector('.wg-col');
    if (col) col.addEventListener('input', (e) => { wg.color = e.target.value; renderFrame(); });
    const sc = card.querySelector('.wg-sc');
    if (sc) sc.addEventListener('input', (e) => { wg.scale = Number(e.target.value); renderFrame(); });
  });
}

/* ================================================================
   COVER / THUMBNAIL MODAL (NO STICKMAN!)
   ================================================================ */

function renderCoverPreview() {
  const c = $('cover-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const t = Number($('cover-scrubber').value) || 0;
  $('cover-time-lbl').textContent = `${t.toFixed(1)}с`;

  MotionEngine.renderProjectFrame(ctx, state.project, t, state.stickmanImages, state.avatarImg, getActiveStickmanConfig(), {
    hideStickman: true,
    isCover: true,
    hideCaptions: $('cover-hide-captions').checked,
    hideWatermark: $('cover-hide-wm').checked,
    coverBadge: $('cover-badge').value.trim(),
    coverHeadline: $('cover-headline').value.trim(),
    mediaImages: state.mediaImages,
    stickmanAssets: state.stickmanAssets,
  });

  $('btn-cover-png').href = c.toDataURL('image/png');
  $('btn-cover-png').download = `${state.project.slug}-cover.png`;
  $('btn-cover-jpg').href = c.toDataURL('image/jpeg', 0.94);
  $('btn-cover-jpg').download = `${state.project.slug}-cover.jpg`;
}

function openCoverModal() {
  const tot = Math.max(0.5, totalDuration());
  $('cover-scrubber').max = String(tot.toFixed(1));
  $('cover-scrubber').value = String(Math.min(tot, Math.max(0.8, state.currentTime)).toFixed(1));
  $('modal-cover').classList.remove('hidden');
  renderCoverPreview();
}

function renderFrame() {
  const canvas = $('studio-canvas');
  const ctx = canvas.getContext('2d');
  const info = MotionEngine.renderProjectFrame(
    ctx,
    state.project,
    state.currentTime,
    state.stickmanImages,
    state.avatarImg,
    getActiveStickmanConfig(),
    { mediaImages: state.mediaImages, stickmanAssets: state.stickmanAssets }
  );

  // Update live animated talking meter in player controls
  const meter = $('live-talk-meter');
  if (meter && info) {
    const lvl = Number(info.speechLevel || 0);
    meter.classList.toggle('talking', Boolean(info.isTalking && state.project.videoType === 'presenter'));
    const bars = meter.querySelectorAll('span');
    if (bars.length === 3) {
      const w1 = state.project.videoType === 'presenter' ? 4 + lvl * 11 : 4;
      const w2 = state.project.videoType === 'presenter' ? 4 + lvl * 14 * (0.7 + 0.3 * Math.sin(state.currentTime * 18)) : 4;
      const w3 = state.project.videoType === 'presenter' ? 4 + lvl * 9 : 4;
      bars[0].style.height = `${Math.round(w1)}px`;
      bars[1].style.height = `${Math.round(Math.max(4, w2))}px`;
      bars[2].style.height = `${Math.round(w3)}px`;
    }
  }

  const total = totalDuration();
  $('time-display').textContent = `${state.currentTime.toFixed(1)}s / ${total.toFixed(1)}s`;
  const scrubber = $('timeline-scrubber');
  scrubber.max = String(Math.max(0.1, total));
  scrubber.value = String(Math.min(total, state.currentTime));

  if (info) {
    $('timeline-ticks')
      .querySelectorAll('.timeline-tick')
      .forEach((tk, i) => tk.classList.toggle('active', i === info.index));
  }
}

function renderScenesStrip() {
  const scenes = state.project.scenes;
  const outroDur = MotionEngine.getOutroDuration(state.project);
  const total = Math.max(0.1, totalDuration());
  $('scenes-count-label').textContent = `(${scenes.length}${outroDur ? ' + аутро' : ''} · ${total.toFixed(1)}с)`;

  let html = scenes
    .map((s, i) => {
      const cleanTitle = String(s.title || 'Сцена').replace(/[\[\]]/g, '');
      return `
      <div class="scene-chip ${i === state.selectedSceneIdx ? 'active' : ''}" data-idx="${i}">
        <div class="sc-top">
          <span class="sc-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="sc-type">${escapeHtml(TYPE_LABELS[s.type] || s.type)}</span>
        </div>
        <div class="sc-title">${escapeHtml(cleanTitle)}</div>
        <div class="sc-dur">${Number(s.duration || 3.5).toFixed(1)}s</div>
      </div>`;
    })
    .join('');

  if (outroDur > 0) {
    html += `
      <div class="scene-chip outro-chip" data-outro="1">
        <div class="sc-top">
          <span class="sc-num">END</span>
          <span class="sc-type">Аутро</span>
        </div>
        <div class="sc-title">${escapeHtml(state.project.watermark || '@motion_studio')}</div>
        <div class="sc-dur">${outroDur.toFixed(1)}s</div>
      </div>`;
  }
  $('scenes-strip').innerHTML = html;

  $('scenes-strip').querySelectorAll('.scene-chip[data-idx]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.dataset.idx);
      loadSceneIntoEditor(idx);
      state.currentTime = getSceneStartTime(idx) + Math.min(0.65, Number(state.project.scenes[idx].duration || 3) * 0.45);
      renderFrame();
    });
  });

  const outroChip = $('scenes-strip').querySelector('.outro-chip');
  if (outroChip) {
    outroChip.addEventListener('click', () => {
      state.currentTime = scenesOnlyDuration() + 0.85;
      renderFrame();
    });
  }

  let ticksHtml = scenes
    .map((s, i) => {
      const pct = ((Number(s.duration) || 3.5) / total) * 100;
      return `<div class="timeline-tick ${i === state.selectedSceneIdx ? 'active' : ''}" style="flex-basis:${pct.toFixed(2)}%"></div>`;
    })
    .join('');
  if (outroDur > 0) {
    ticksHtml += `<div class="timeline-tick" style="flex-basis:${((outroDur / total) * 100).toFixed(2)}%;background:rgba(16,216,139,0.3)"></div>`;
  }
  $('timeline-ticks').innerHTML = ticksHtml;
}

function loadSceneIntoEditor(idx) {
  state.selectedSceneIdx = Math.max(0, Math.min(state.project.scenes.length - 1, idx));
  const s = state.project.scenes[state.selectedSceneIdx];
  if (!s) return;

  $('ed-type').value = s.type || 'card';
  $('ed-duration').value = s.duration || 3.5;
  $('ed-title').value = s.title || '';
  $('ed-subtitle').value = s.subtitle || '';
  $('ed-narration').value = s.narration || '';
  $('ed-kicker').value = s.kicker || '';
  $('ed-pill').value = s.pill || '';
  $('ed-animation').value = s.animation || 'slide-up';
  $('ed-stickman-action').value = s.stickmanAction || 'auto';
  $('ed-stickman-talk').value = String(s.stickmanTalkPose || '6');

  $('ed-stickman-grid')
    .querySelectorAll('.stickman-item')
    .forEach((el) => {
      el.classList.toggle('selected', el.dataset.pose === String(s.stickmanPose || '1'));
    });

  renderDynamicFields(s);
  renderScenesStrip();
}

function renderDynamicFields(scene) {
  const box = $('ed-dynamic-data');
  const d = scene.data || (scene.data = {});
  const t = scene.type;

  const bind = (id, handler, evt = 'input') => {
    const el = $(id);
    if (!el) return;
    el.addEventListener(evt, () => {
      handler(el);
      renderFrame();
    });
  };

  if (t === 'metric') {
    box.innerHTML = `
      <div class="dynamic-box-title">Настройки цифры</div>
      <div class="row-2">
        <label>Значение <input id="dy-val" type="text" value="${escapeHtml(d.value ?? '100')}" /></label>
        <label>Единица <input id="dy-unit" type="text" value="${escapeHtml(d.unit ?? 'чел')}" /></label>
      </div>`;
    bind('dy-val', (el) => {
      d.value = el.value;
      const num = parseFloat(el.value.replace(/[^0-9.,-]/g, '').replace(',', '.'));
      d.numericTarget = Number.isFinite(num) ? num : null;
    });
    bind('dy-unit', (el) => (d.unit = el.value));
  } else if (t === 'chart') {
    box.innerHTML = `
      <div class="dynamic-box-title">Настройки графика</div>
      <div class="row-2">
        <label>Бейдж (лента) <input id="dy-badge" type="text" value="${escapeHtml(d.badge ?? 'В долгую')}" /></label>
        <label>Показатель <input id="dy-stat" type="text" value="${escapeHtml(d.stat ?? '+320%')}" /></label>
      </div>
      <label>Точки графика (через запятую, 0–100)
        <input id="dy-pts" type="text" value="${escapeHtml((d.points || []).join(', '))}" />
      </label>`;
    bind('dy-badge', (el) => (d.badge = el.value));
    bind('dy-stat', (el) => (d.stat = el.value));
    bind('dy-pts', (el) => {
      const nums = el.value
        .split(',')
        .map((x) => parseFloat(x.trim()))
        .filter((n) => Number.isFinite(n))
        .map((n) => Math.max(0, Math.min(100, n)));
      if (nums.length >= 2) d.points = nums.slice(0, 10);
    });
  } else if (t === 'gauge') {
    box.innerHTML = `
      <div class="dynamic-box-title">Настройки датчика</div>
      <label>Процент: <strong id="dy-pct-lbl">${Number(d.percent ?? 17)}%</strong>
        <input id="dy-pct" type="range" min="0" max="100" value="${Number(d.percent ?? 17)}" />
      </label>
      <label>Подпись снизу <input id="dy-glbl" type="text" value="${escapeHtml(d.label ?? '')}" /></label>`;
    bind('dy-pct', (el) => {
      d.percent = Number(el.value);
      $('dy-pct-lbl').textContent = `${d.percent}%`;
    });
    bind('dy-glbl', (el) => (d.label = el.value));
  } else if (t === 'toggle') {
    box.innerHTML = `
      <div class="dynamic-box-title">Настройки переключателя</div>
      <div class="row-2">
        <label>Слева <input id="dy-tl" type="text" value="${escapeHtml(d.leftLabel ?? '')}" /></label>
        <label>Справа <input id="dy-tr" type="text" value="${escapeHtml(d.rightLabel ?? '')}" /></label>
      </div>
      <div class="row-2">
        <label>Бейдж <input id="dy-tb" type="text" value="${escapeHtml(d.badge ?? '')}" /></label>
        <label>Подпись <input id="dy-tc" type="text" value="${escapeHtml(d.caption ?? '')}" /></label>
      </div>
      <label class="switch-row"><input id="dy-ta" type="checkbox" ${d.activeRight !== false ? 'checked' : ''} /><span>Переключать вправо</span></label>`;
    bind('dy-tl', (el) => (d.leftLabel = el.value));
    bind('dy-tr', (el) => (d.rightLabel = el.value));
    bind('dy-tb', (el) => (d.badge = el.value));
    bind('dy-tc', (el) => (d.caption = el.value));
    bind('dy-ta', (el) => (d.activeRight = el.checked), 'change');
  } else if (t === 'steps') {
    const items = Array.isArray(d.items) ? d.items : [];
    box.innerHTML = `
      <div class="dynamic-box-title">Шаги чеклиста</div>
      ${items
        .map(
          (it, i) => `
        <div class="mini-item-card">
          <div class="row-2">
            <input type="text" data-si="${i}" data-sf="num" value="${escapeHtml(it.num || `0${i + 1}`)}" placeholder="01" />
            <input type="text" data-si="${i}" data-sf="title" value="${escapeHtml(it.title || '')}" placeholder="Заголовок" />
          </div>
          <input type="text" data-si="${i}" data-sf="desc" value="${escapeHtml(it.desc || '')}" placeholder="Описание" />
        </div>`
        )
        .join('')}
      <label>Активный шаг (подсвечен)
        <select id="dy-sact">
          ${items.map((_, i) => `<option value="${i}" ${Number(d.activeIndex ?? 1) === i ? 'selected' : ''}>Шаг ${i + 1}</option>`).join('')}
        </select>
      </label>`;
    box.querySelectorAll('input[data-si]').forEach((inp) => {
      inp.addEventListener('input', () => {
        d.items[Number(inp.dataset.si)][inp.dataset.sf] = inp.value;
        renderFrame();
      });
    });
    bind('dy-sact', (el) => (d.activeIndex = Number(el.value)), 'change');
  } else if (t === 'chat') {
    box.innerHTML = `
      <div class="dynamic-box-title">Карточка сообщения</div>
      <div class="row-2">
        <label>Аватар (2 буквы) <input id="dy-cav" type="text" value="${escapeHtml(d.avatar ?? 'TG')}" /></label>
        <label>Время <input id="dy-ctm" type="text" value="${escapeHtml(d.time ?? 'Сейчас')}" /></label>
      </div>
      <div class="row-2">
        <label>Имя <input id="dy-csn" type="text" value="${escapeHtml(d.sender ?? '')}" /></label>
        <label>Роль <input id="dy-crl" type="text" value="${escapeHtml(d.role ?? '')}" /></label>
      </div>
      <label>Текст сообщения <textarea id="dy-cmsg" rows="2">${escapeHtml(d.message ?? '')}</textarea></label>
      <div class="row-2">
        <label>Тег снизу <input id="dy-ctg" type="text" value="${escapeHtml(d.tag ?? '')}" /></label>
        <label>Статус <input id="dy-cst" type="text" value="${escapeHtml(d.status ?? '')}" /></label>
      </div>`;
    bind('dy-cav', (el) => (d.avatar = el.value));
    bind('dy-ctm', (el) => (d.time = el.value));
    bind('dy-csn', (el) => (d.sender = el.value));
    bind('dy-crl', (el) => (d.role = el.value));
    bind('dy-cmsg', (el) => (d.message = el.value));
    bind('dy-ctg', (el) => (d.tag = el.value));
    bind('dy-cst', (el) => (d.status = el.value));
  } else if (t === 'diagram') {
    const kids = Array.isArray(d.children) ? d.children : [];
    box.innerHTML = `
      <div class="dynamic-box-title">Схема с ветками</div>
      <div class="row-2">
        <label>Тег корня <input id="dy-drt" type="text" value="${escapeHtml(d.rootTag ?? '')}" /></label>
        <label>Корень <input id="dy-drn" type="text" value="${escapeHtml(d.rootTitle ?? '')}" /></label>
      </div>
      ${kids
        .map(
          (k, i) => `
        <div class="row-2">
          <input type="text" data-di="${i}" data-df="tag" value="${escapeHtml(k.tag || '')}" placeholder="Тег" />
          <input type="text" data-di="${i}" data-df="title" value="${escapeHtml(k.title || '')}" placeholder="Название" />
        </div>`
        )
        .join('')}
      <label>Активная ветка
        <select id="dy-dact">
          ${kids.map((_, i) => `<option value="${i}" ${Number(d.activeChild ?? 1) === i ? 'selected' : ''}>Ветка ${i + 1}</option>`).join('')}
        </select>
      </label>`;
    bind('dy-drt', (el) => (d.rootTag = el.value));
    bind('dy-drn', (el) => (d.rootTitle = el.value));
    box.querySelectorAll('input[data-di]').forEach((inp) => {
      inp.addEventListener('input', () => {
        d.children[Number(inp.dataset.di)][inp.dataset.df] = inp.value;
        renderFrame();
      });
    });
    bind('dy-dact', (el) => (d.activeChild = Number(el.value)), 'change');
  } else if (t === 'equation') {
    box.innerHTML = `
      <div class="dynamic-box-title">Формула (A + B = C)</div>
      <div class="row-2">
        <label>Тег A <input id="dy-elt" type="text" value="${escapeHtml(d.leftTag ?? '')}" /></label>
        <label>Значение A <input id="dy-elv" type="text" value="${escapeHtml(d.leftValue ?? '')}" /></label>
      </div>
      <div class="row-2">
        <label>Тег B <input id="dy-ert" type="text" value="${escapeHtml(d.rightTag ?? '')}" /></label>
        <label>Значение B <input id="dy-erv" type="text" value="${escapeHtml(d.rightValue ?? '')}" /></label>
      </div>
      <div class="row-2">
        <label>Тег итога <input id="dy-est" type="text" value="${escapeHtml(d.resultTag ?? '')}" /></label>
        <label>Итог <input id="dy-esv" type="text" value="${escapeHtml(d.resultValue ?? '')}" /></label>
      </div>`;
    bind('dy-elt', (el) => (d.leftTag = el.value));
    bind('dy-elv', (el) => (d.leftValue = el.value));
    bind('dy-ert', (el) => (d.rightTag = el.value));
    bind('dy-erv', (el) => (d.rightValue = el.value));
    bind('dy-est', (el) => (d.resultTag = el.value));
    bind('dy-esv', (el) => (d.resultValue = el.value));
  } else if (t === 'chalkboard') {
    box.innerHTML = `
      <div class="dynamic-box-title">🖍 Доска с мелом</div>
      <label>Рисунок мелом
        <select id="dy-sketch">
          <option value="growth" ${(d.sketch || 'growth') === 'growth' ? 'selected' : ''}>График роста (стрелка)</option>
          <option value="bulb" ${d.sketch === 'bulb' ? 'selected' : ''}>Лампочка-идея</option>
          <option value="rocket" ${d.sketch === 'rocket' ? 'selected' : ''}>Ракета вверх</option>
          <option value="steps" ${d.sketch === 'steps' ? 'selected' : ''}>Лестница + флаг</option>
          <option value="target" ${d.sketch === 'target' ? 'selected' : ''}>Мишень + стрела</option>
          <option value="flow" ${d.sketch === 'flow' ? 'selected' : ''}>Схема [A] → [B] → [✓]</option>
          <option value="heart" ${d.sketch === 'heart' ? 'selected' : ''}>Сердце / лайк</option>
          <option value="custom" ${d.sketch === 'custom' ? 'selected' : ''}>Свой текст в круге</option>
        </select>
      </label>
      <label>Надпись мелом <input id="dy-cnote" type="text" value="${escapeHtml(d.note ?? 'Вот как работает система!')}" /></label>
      <label>Акцент справа (напр. +320%) <input id="dy-chigh" type="text" value="${escapeHtml(d.highlightText ?? '+320%')}" /></label>
      <div class="row-2">
        <label>Мел основной <input id="dy-ccol" type="color" value="${escapeHtml(d.chalkColor ?? '#f8fafc')}" /></label>
        <label>Мел акцент <input id="dy-cacc" type="color" value="${escapeHtml(d.accentChalk ?? '#10f59b')}" /></label>
      </div>`;
    bind('dy-sketch', (el) => (d.sketch = el.value), 'change');
    bind('dy-cnote', (el) => (d.note = el.value));
    bind('dy-chigh', (el) => (d.highlightText = el.value));
    bind('dy-ccol', (el) => (d.chalkColor = el.value));
    bind('dy-cacc', (el) => (d.accentChalk = el.value));
  } else if (t === 'card') {
    box.innerHTML = `
      <div class="dynamic-box-title">Опции карточки</div>
      <label>Подпись справа сверху <input id="dy-crl" type="text" value="${escapeHtml(d.rightLabel ?? '')}" /></label>`;
    bind('dy-crl', (el) => (d.rightLabel = el.value));
  } else if (t === 'vs') {
    box.innerHTML = `
      <div class="dynamic-box-title">⚔️ Баттл VS</div>
      <div class="row-2">
        <label>Слева <input id="dy-vlt" type="text" value="${escapeHtml(d.leftTitle ?? '')}" /></label>
        <label>Подзаг. слева <input id="dy-vls" type="text" value="${escapeHtml(d.leftSub ?? '')}" /></label>
      </div>
      <div class="row-2">
        <label>Справа <input id="dy-vrt" type="text" value="${escapeHtml(d.rightTitle ?? '')}" /></label>
        <label>Подзаг. справа <input id="dy-vrs" type="text" value="${escapeHtml(d.rightSub ?? '')}" /></label>
      </div>
      <label>Победитель <select id="dy-vw"><option value="right" ${d.winner !== 'left' ? 'selected' : ''}>Справа</option><option value="left" ${d.winner === 'left' ? 'selected' : ''}>Слева</option></select></label>`;
    bind('dy-vlt', (el) => (d.leftTitle = el.value));
    bind('dy-vls', (el) => (d.leftSub = el.value));
    bind('dy-vrt', (el) => (d.rightTitle = el.value));
    bind('dy-vrs', (el) => (d.rightSub = el.value));
    bind('dy-vw', (el) => (d.winner = el.value), 'change');
  } else if (t === 'before-after') {
    box.innerHTML = `
      <div class="dynamic-box-title">До / После</div>
      <div class="row-2">
        <label>Бейдж ДО <input id="dy-bl" type="text" value="${escapeHtml(d.beforeLabel ?? 'ДО')}" /></label>
        <label>Бейдж ПОСЛЕ <input id="dy-al" type="text" value="${escapeHtml(d.afterLabel ?? 'ПОСЛЕ')}" /></label>
      </div>
      <label>Текст ДО <input id="dy-bt" type="text" value="${escapeHtml(d.beforeText ?? '')}" /></label>
      <label>Текст ПОСЛЕ <input id="dy-at" type="text" value="${escapeHtml(d.afterText ?? '')}" /></label>`;
    bind('dy-bl', (el) => (d.beforeLabel = el.value));
    bind('dy-al', (el) => (d.afterLabel = el.value));
    bind('dy-bt', (el) => (d.beforeText = el.value));
    bind('dy-at', (el) => (d.afterText = el.value));
  } else if (t === 'myth-fact') {
    box.innerHTML = `
      <div class="dynamic-box-title">Миф / Правда</div>
      <label>Миф (будет зачёркнут) <input id="dy-mfm" type="text" value="${escapeHtml(d.myth ?? '')}" /></label>
      <label>Правда <input id="dy-mff" type="text" value="${escapeHtml(d.fact ?? '')}" /></label>`;
    bind('dy-mfm', (el) => (d.myth = el.value));
    bind('dy-mff', (el) => (d.fact = el.value));
  } else if (t === 'quote') {
    box.innerHTML = `
      <div class="dynamic-box-title">Цитата</div>
      <label>Текст цитаты <textarea id="dy-qq" rows="2">${escapeHtml(d.quote ?? '')}</textarea></label>
      <div class="row-2">
        <label>Автор <input id="dy-qa" type="text" value="${escapeHtml(d.author ?? '')}" /></label>
        <label>Подпись <input id="dy-qr" type="text" value="${escapeHtml(d.role ?? '')}" /></label>
      </div>`;
    bind('dy-qq', (el) => (d.quote = el.value));
    bind('dy-qa', (el) => (d.author = el.value));
    bind('dy-qr', (el) => (d.role = el.value));
  } else if (t === 'pricing') {
    box.innerHTML = `
      <div class="dynamic-box-title">Цена / Оффер</div>
      <div class="row-2">
        <label>Старая цена <input id="dy-po" type="text" value="${escapeHtml(d.oldPrice ?? '')}" /></label>
        <label>Новая цена <input id="dy-pn" type="text" value="${escapeHtml(d.newPrice ?? '')}" /></label>
      </div>
      <label>Бейдж скидки <input id="dy-pb" type="text" value="${escapeHtml(d.badge ?? '-70%')}" /></label>
      <label>Пункты (через ;) <input id="dy-pf" type="text" value="${escapeHtml((d.features || []).join('; '))}" /></label>`;
    bind('dy-po', (el) => (d.oldPrice = el.value));
    bind('dy-pn', (el) => (d.newPrice = el.value));
    bind('dy-pb', (el) => (d.badge = el.value));
    bind('dy-pf', (el) => (d.features = el.value.split(';').map((x) => x.trim()).filter(Boolean)));
  } else if (t === 'rating') {
    box.innerHTML = `
      <div class="dynamic-box-title">Отзыв 5★</div>
      <div class="row-2">
        <label>Звёзды <input id="dy-rs" type="number" min="1" max="5" value="${Number(d.stars ?? 5)}" /></label>
        <label>Имя <input id="dy-rn" type="text" value="${escapeHtml(d.reviewer ?? '')}" /></label>
      </div>
      <label>Роль <input id="dy-rr" type="text" value="${escapeHtml(d.role ?? '')}" /></label>
      <label>Текст отзыва <textarea id="dy-rt" rows="2">${escapeHtml(d.text ?? '')}</textarea></label>`;
    bind('dy-rs', (el) => (d.stars = Math.max(1, Math.min(5, Number(el.value) || 5))));
    bind('dy-rn', (el) => (d.reviewer = el.value));
    bind('dy-rr', (el) => (d.role = el.value));
    bind('dy-rt', (el) => (d.text = el.value));
  } else if (t === 'alert') {
    box.innerHTML = `
      <div class="dynamic-box-title">Важно / Ошибка</div>
      <label>Бейдж <input id="dy-alb" type="text" value="${escapeHtml(d.badge ?? 'ОШИБКА №1')}" /></label>
      <label>Совет снизу <input id="dy-alt" type="text" value="${escapeHtml(d.tip ?? '')}" /></label>`;
    bind('dy-alb', (el) => (d.badge = el.value));
    bind('dy-alt', (el) => (d.tip = el.value));
  } else if (t === 'notification') {
    box.innerHTML = `
      <div class="dynamic-box-title">Push-уведомление</div>
      <div class="row-2">
        <label>Приложение <input id="dy-na" type="text" value="${escapeHtml(d.app ?? 'Motion Studio')}" /></label>
        <label>Время <input id="dy-nt" type="text" value="${escapeHtml(d.time ?? 'сейчас')}" /></label>
      </div>
      <label>Заголовок <input id="dy-nh" type="text" value="${escapeHtml(d.head ?? '')}" /></label>
      <label>Текст <input id="dy-nb" type="text" value="${escapeHtml(d.body ?? '')}" /></label>`;
    bind('dy-na', (el) => (d.app = el.value));
    bind('dy-nt', (el) => (d.time = el.value));
    bind('dy-nh', (el) => (d.head = el.value));
    bind('dy-nb', (el) => (d.body = el.value));
  } else if (t === 'podium') {
    box.innerHTML = `
      <div class="dynamic-box-title">Пьедестал Топ-3</div>
      <label>1 место 👑 <input id="dy-pd1" type="text" value="${escapeHtml(d.first ?? '')}" /></label>
      <div class="row-2">
        <label>2 место <input id="dy-pd2" type="text" value="${escapeHtml(d.second ?? '')}" /></label>
        <label>3 место <input id="dy-pd3" type="text" value="${escapeHtml(d.third ?? '')}" /></label>
      </div>`;
    bind('dy-pd1', (el) => (d.first = el.value));
    bind('dy-pd2', (el) => (d.second = el.value));
    bind('dy-pd3', (el) => (d.third = el.value));
  } else if (t === 'cta') {
    box.innerHTML = `
      <div class="dynamic-box-title">Призыв к действию (CTA)</div>
      <div class="row-2">
        <label>Бейдж <input id="dy-ctb" type="text" value="${escapeHtml(d.badge ?? 'ФИНАЛ')}" /></label>
        <label>Кнопка <input id="dy-ctbt" type="text" value="${escapeHtml(d.button ?? 'Подписаться →')}" /></label>
      </div>
      <label>Подсказка снизу <input id="dy-cth" type="text" value="${escapeHtml(d.hint ?? '')}" /></label>`;
    bind('dy-ctb', (el) => (d.badge = el.value));
    bind('dy-ctbt', (el) => (d.button = el.value));
    bind('dy-cth', (el) => (d.hint = el.value));
  } else if (t === 'checklist') {
    box.innerHTML = `
      <div class="dynamic-box-title">Чек-лист ✓ (каждый пункт с новой строки)</div>
      <textarea id="dy-cki" rows="4">${escapeHtml((d.items || []).join('\n'))}</textarea>`;
    bind('dy-cki', (el) => (d.items = el.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5)));
  } else if (t === 'pros-cons') {
    box.innerHTML = `
      <div class="dynamic-box-title">Плюсы и Минусы (через ;)</div>
      <label>Плюсы ✓ <input id="dy-prp" type="text" value="${escapeHtml((d.pros || []).join('; '))}" /></label>
      <label>Минусы ✕ <input id="dy-prc" type="text" value="${escapeHtml((d.cons || []).join('; '))}" /></label>`;
    bind('dy-prp', (el) => (d.pros = el.value.split(';').map((x) => x.trim()).filter(Boolean)));
    bind('dy-prc', (el) => (d.cons = el.value.split(';').map((x) => x.trim()).filter(Boolean)));
  } else if (t === 'code') {
    box.innerHTML = `
      <div class="dynamic-box-title">Окно кода</div>
      <label>Имя файла <input id="dy-cdf" type="text" value="${escapeHtml(d.file ?? 'app.js')}" /></label>
      <label>Строки кода <textarea id="dy-cdl" rows="4" style="font-family:var(--font-mono);font-size:11px;">${escapeHtml((d.lines || []).join('\n'))}</textarea></label>`;
    bind('dy-cdf', (el) => (d.file = el.value));
    bind('dy-cdl', (el) => (d.lines = el.value.split('\n').slice(0, 6)));
  } else if (t === 'donut') {
    box.innerHTML = `
      <div class="dynamic-box-title">Круговая диаграмма</div>
      <label>Процент: <strong id="dy-dpl">${Number(d.percent ?? 74)}%</strong>
        <input id="dy-dp" type="range" min="1" max="100" value="${Number(d.percent ?? 74)}" />
      </label>
      <label>Подпись в центре <input id="dy-dcl" type="text" value="${escapeHtml(d.centerLabel ?? '')}" /></label>`;
    bind('dy-dp', (el) => {
      d.percent = Number(el.value);
      $('dy-dpl').textContent = `${d.percent}%`;
      if (Array.isArray(d.segments) && d.segments.length >= 2) {
        d.segments[0].value = d.percent;
        d.segments[1].value = Math.max(0, 100 - d.percent);
      }
    });
    bind('dy-dcl', (el) => (d.centerLabel = el.value));
  } else if (t === 'phone') {
    box.innerHTML = `
      <div class="dynamic-box-title">Экран смартфона</div>
      <div class="row-2">
        <label>Тег <input id="dy-pht" type="text" value="${escapeHtml(d.screenTag ?? 'LIVE')}" /></label>
        <label>Цифра <input id="dy-phv" type="text" value="${escapeHtml(d.screenValue ?? '+1 240')}" /></label>
      </div>
      <label>Подпись <input id="dy-phl" type="text" value="${escapeHtml(d.screenLabel ?? '')}" /></label>
      <label>Кнопка <input id="dy-phc" type="text" value="${escapeHtml(d.cta ?? 'Открыть')}" /></label>`;
    bind('dy-pht', (el) => (d.screenTag = el.value));
    bind('dy-phv', (el) => (d.screenValue = el.value));
    bind('dy-phl', (el) => (d.screenLabel = el.value));
    bind('dy-phc', (el) => (d.cta = el.value));
  } else if (t === 'poll') {
    const opts = Array.isArray(d.options) && d.options.length >= 2 ? d.options : [{ label: 'Вариант А', percent: 70 }, { label: 'Вариант Б', percent: 30 }];
    box.innerHTML = `
      <div class="dynamic-box-title">Опрос</div>
      <label>Вопрос <input id="dy-plq" type="text" value="${escapeHtml(d.question ?? '')}" /></label>
      <div class="row-2">
        <input id="dy-pl1" type="text" value="${escapeHtml(opts[0].label)}" placeholder="Вариант 1" />
        <input id="dy-pp1" type="number" min="0" max="100" value="${Number(opts[0].percent)}" />
      </div>
      <div class="row-2">
        <input id="dy-pl2" type="text" value="${escapeHtml(opts[1].label)}" placeholder="Вариант 2" />
        <input id="dy-pp2" type="number" min="0" max="100" value="${Number(opts[1].percent)}" />
      </div>`;
    bind('dy-plq', (el) => (d.question = el.value));
    bind('dy-pl1', (el) => { d.options = opts; opts[0].label = el.value; });
    bind('dy-pp1', (el) => { d.options = opts; opts[0].percent = Number(el.value) || 0; });
    bind('dy-pl2', (el) => { d.options = opts; opts[1].label = el.value; });
    bind('dy-pp2', (el) => { d.options = opts; opts[1].percent = Number(el.value) || 0; });
  } else if (t === 'calendar') {
    box.innerHTML = `
      <div class="dynamic-box-title">Календарь недели</div>
      <div class="row-2">
        <label>Заголовок <input id="dy-clm" type="text" value="${escapeHtml(d.month ?? '')}" /></label>
        <label>Серия <input id="dy-cls" type="text" value="${escapeHtml(d.streak ?? '')}" /></label>
      </div>
      <label>Активные дни (0=Пн..6=Вс, через ,) <input id="dy-cld" type="text" value="${escapeHtml((d.activeDays || [0,2,4,6]).join(', '))}" /></label>`;
    bind('dy-clm', (el) => (d.month = el.value));
    bind('dy-cls', (el) => (d.streak = el.value));
    bind('dy-cld', (el) => (d.activeDays = el.value.split(',').map((x) => parseInt(x.trim(), 10)).filter((n) => n >= 0 && n <= 6)));
  } else if (t === 'bars' || t === 'progress' || t === 'kpi-grid' || t === 'timeline' || t === 'funnel' || t === 'roadmap') {
    const jsonVal = JSON.stringify(d, null, 2);
    box.innerHTML = `
      <div class="dynamic-box-title">Данные блока (${escapeHtml(TYPE_LABELS[t] || t)})</div>
      <label>JSON параметры (применяются сразу)
        <textarea id="dy-json" rows="5" style="font-family:var(--font-mono);font-size:10.5px;">${escapeHtml(jsonVal)}</textarea>
      </label>`;
    bind('dy-json', (el) => {
      try {
        const parsed = JSON.parse(el.value);
        if (parsed && typeof parsed === 'object') scene.data = parsed;
      } catch {}
    });
  } else {
    box.innerHTML = '';
  }
}

/* ================================================================
   CUSTOM STICKMAN GENERATOR MODAL
   ================================================================ */

function readSmGenConfigFromUi() {
  return {
    bodyColor: $('sg-body-color').value,
    accentColor: $('sg-accent-color').value,
    outlineColor: 'rgba(15, 23, 42, 0.42)',
    thickness: $('sg-thickness').value,
    headStyle: $('sg-head-style').value,
    expression: $('sg-expression').value,
    outfit: $('sg-outfit').value,
    outfitColor: $('sg-outfit-color').value,
    accessory: $('sg-accessory').value,
    shoes: $('sg-shoes').checked,
    glow: $('sg-glow').checked,
  };
}

function writeSmGenConfigToUi(cfg) {
  $('sg-body-color').value = cfg.bodyColor || '#f4f6ff';
  $('sg-accent-color').value = cfg.accentColor || '#10f59b';
  $('sg-thickness').value = cfg.thickness || 'normal';
  $('sg-head-style').value = cfg.headStyle || 'solid';
  $('sg-expression').value = cfg.expression || 'smile';
  $('sg-outfit').value = cfg.outfit || 'hoodie';
  $('sg-outfit-color').value = cfg.outfitColor || '#3b82f6';
  $('sg-accessory').value = cfg.accessory || 'none';
  $('sg-shoes').checked = cfg.shoes !== false;
  $('sg-glow').checked = Boolean(cfg.glow);
}

function renderSmGenPreview() {
  state.smGenConfig = readSmGenConfigFromUi();
  const mainC = $('smgen-main-canvas');
  StickmanGen.drawStickmanPose(mainC.getContext('2d'), state.smGenPose, state.smGenConfig);

  const strip = $('smgen-poses-strip');
  if (!strip.children.length) {
    strip.innerHTML = Object.keys(StickmanGen.POSES)
      .map(
        (id) => `
      <div class="smgen-pose-thumb ${id === state.smGenPose ? 'active' : ''}" data-pose="${id}">
        <canvas width="160" height="200"></canvas>
        <span>${id} · ${escapeHtml(StickmanGen.POSES[id].label)}</span>
      </div>`
      )
      .join('');
    strip.querySelectorAll('.smgen-pose-thumb').forEach((th) => {
      th.addEventListener('click', () => {
        state.smGenPose = th.dataset.pose;
        renderSmGenPreview();
      });
    });
  }
  strip.querySelectorAll('.smgen-pose-thumb').forEach((th) => {
    th.classList.toggle('active', th.dataset.pose === state.smGenPose);
    const c = th.querySelector('canvas');
    StickmanGen.drawStickmanPose(c.getContext('2d'), th.dataset.pose, state.smGenConfig);
  });
}

function openStickmanGenerator(initialTab = 'builder') {
  writeSmGenConfigToUi(state.smGenConfig);
  switchSmGenTab(initialTab);
  $('modal-stickman-gen').classList.remove('hidden');
  renderSmGenPreview();
}

function switchSmGenTab(tab) {
  const isPhoto = tab === 'photo';
  document.querySelectorAll('#smgen-mode-tabs .ws-tab').forEach((b) => b.classList.toggle('active', b.dataset.smtab === tab));
  if ($('smgen-pane-builder')) $('smgen-pane-builder').classList.toggle('hidden', isPhoto);
  if ($('smgen-pane-photo')) $('smgen-pane-photo').classList.toggle('hidden', !isPhoto);
  if (isPhoto) renderPhotoAnimFrame(performance.now() / 1000);
}

/* ================================================================
   PHOTO-TO-STICKMAN (FULL BODY -> CHUNKY ANIMATED STICKMAN)
   ================================================================ */

function runPhotoAnalysis(syncColorsFromAnalysis = false) {
  if (!state.pgSourceImg || !window.PhotoPuppet) return;
  const vol = Number($('pg-volume').value) || 1.0;
  const thresh = Number($('pg-bg-thresh').value) || 24;
  const mouthY = Number($('pg-mouth-y').value) || 0.73;
  const removeBg = $('pg-remove-bg').checked;
  const renderMode = $('pg-render-mode').value;
  const usePhotoHead = $('pg-use-photo-head').checked;

  $('pg-vol-lbl').textContent = `${vol.toFixed(2)}×`;
  $('pg-thresh-lbl').textContent = String(thresh);
  $('pg-mouth-lbl').textContent = `${Math.round(mouthY * 100)}%`;

  const res = PhotoPuppet.analyzePhoto(state.pgSourceImg, {
    threshold: thresh,
    removeBg,
    volumeMult: vol,
    mouthYFrac: mouthY,
    renderMode,
    usePhotoHead,
  });
  state.pgResult = res;

  if (syncColorsFromAnalysis || !state.pgConfig) {
    state.pgConfig = { ...res.config };
    $('pg-skin').value = state.pgConfig.skinColor || '#f1c2a2';
    $('pg-top').value = state.pgConfig.outfitColor || '#3b82f6';
    $('pg-pants').value = state.pgConfig.pantsColor || '#1e293b';
    $('pg-shoes').value = state.pgConfig.shoeColor || '#f8fafc';
    $('pg-hair').value = state.pgConfig.hairColor || '#27272a';
  } else {
    state.pgConfig = {
      ...res.config,
      skinColor: $('pg-skin').value,
      bodyColor: $('pg-skin').value,
      outfitColor: $('pg-top').value,
      pantsColor: $('pg-pants').value,
      shoeColor: $('pg-shoes').value,
      hairColor: $('pg-hair').value,
    };
  }

  const bt = $('pg-body-thumb');
  const ht = $('pg-head-thumb');
  bt.src = res.photoBodyDataUrl;
  bt.classList.remove('hidden');
  ht.src = res.photoHeadDataUrl;
  ht.classList.remove('hidden');

  const hImg = new Image();
  hImg.onload = () => renderPhotoAnimFrame(performance.now() / 1000);
  hImg.src = res.photoHeadDataUrl;
  state.pgHeadImg = hImg;

  const bImg = new Image();
  bImg.onload = () => renderPhotoAnimFrame(performance.now() / 1000);
  bImg.src = res.photoBodyDataUrl;
  state.pgBodyImg = bImg;

  const st = res.stats;
  $('pg-stats-box').textContent =
    `Телосложение: ${st.buildLabel} (${st.bodyRatio}×) · Плечи ${st.shoulderPx}px · Талия ${st.waistPx}px · Руки ${st.armPx}px · Ноги ${st.legPx}px · Объект ${st.fgPercent}% кадра`;
  $('btn-pg-save').disabled = false;
  renderPhotoAnimFrame(performance.now() / 1000);
}

function loadPhotoFileForStickman(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      state.pgSourceImg = img;
      state.pgConfig = null;
      const baseName = String(file.name || 'Герой').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 26);
      if (!$('pg-name').value.trim() || $('pg-name').value === 'Мой персонаж') {
        $('pg-name').value = baseName || 'Герой из фото';
      }
      runPhotoAnalysis(true);
      toast('Фото проанализировано! Проверь телосложение и анимацию рта/рук.');
    };
    img.onerror = () => toast('Не удалось прочитать изображение');
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function renderPhotoAnimFrame(sec) {
  const c = $('pg-anim-canvas');
  if (!c || $('modal-stickman-gen').classList.contains('hidden') || $('smgen-pane-photo').classList.contains('hidden')) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  if (!state.pgConfig || !window.LiveStickman) {
    ctx.save();
    ctx.font = `700 18px 'Montserrat', 'Segoe UI', sans-serif`;
    ctx.fillStyle = state.pgLightBg ? '#334155' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Загрузите фото слева →', 200, 240);
    ctx.restore();
    return;
  }

  const fakeSpeech = {
    level: Math.max(0, Math.sin(sec * 7.5) * 0.65 + 0.35),
    isTalking: true,
    vowelPhase: Math.sin(sec * 14) * 0.5 + 0.5,
  };
  const fakeTheme = {
    isLight: state.pgLightBg,
    stickmanBackdrop: state.pgLightBg ? '#0f172a' : 'rgba(16, 245, 155, 0.14)',
    stickmanBorder: 'rgba(37, 99, 235, 0.25)',
  };
  const actionCycle = ['talk', 'wave', 'talk', 'celebrate'];
  const curAction = actionCycle[Math.floor(sec / 2.8) % actionCycle.length];

  LiveStickman.drawLiveStickman(
    ctx,
    { x: 10, y: 10, w: 380, h: 480 },
    { type: 'card', stickmanAction: curAction },
    sec + 1.0,
    sec,
    4.0,
    state.pgConfig,
    fakeTheme,
    fakeSpeech,
    null,
    null,
    { headImg: state.pgHeadImg, bodyImg: state.pgBodyImg }
  );
}

let pgLastAnim = 0;
function photoAnimLoop(now) {
  if (state.pgAnimating && !$('modal-stickman-gen').classList.contains('hidden') && !$('smgen-pane-photo').classList.contains('hidden')) {
    if (now - pgLastAnim > 30) {
      pgLastAnim = now;
      renderPhotoAnimFrame(now / 1000);
    }
  }
  requestAnimationFrame(photoAnimLoop);
}
requestAnimationFrame(photoAnimLoop);

async function savePhotoStickmanPack() {
  if (!state.pgConfig || !state.pgResult) return;
  const name = $('pg-name').value.trim() || 'Персонаж из фото';
  const btn = $('btn-pg-save');
  btn.disabled = true;
  btn.textContent = '⏳ Сохраняю 8 поз...';
  try {
    const assets = { headImg: state.pgHeadImg, bodyImg: state.pgBodyImg };
    const poses = StickmanGen.generateAllPosesDataUrls(state.pgConfig, assets);
    const res = await fetch('/api/stickmen/packs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        config: state.pgConfig,
        poses,
        photoHead: state.pgResult.photoHeadDataUrl,
        photoBody: state.pgResult.photoBodyDataUrl,
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Не удалось сохранить персонажа');
    state.stickmanPacks = data.stickmanPacks || state.stickmanPacks;
    state.project.videoType = 'presenter';
    loadActiveStickmanPack(data.pack.id);
    syncAllControls();
    renderFrame();
    $('modal-stickman-gen').classList.add('hidden');
    toast(`Персонаж «${data.pack.name}» создан из фото!`);
  } catch (err) {
    toast(`Ошибка: ${err.message}`, 3500);
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ Создать стикмена из фото и выбрать';
  }
}

async function saveGeneratedStickmanPack() {
  const name = $('sg-name').value.trim() || 'Мой стикмен';
  const btn = $('btn-smgen-save');
  btn.disabled = true;
  btn.textContent = '⏳ Генерация PNG...';
  try {
    const cfg = readSmGenConfigFromUi();
    const poses = StickmanGen.generateAllPosesDataUrls(cfg);
    const res = await fetch('/api/stickmen/packs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, config: cfg, poses }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Не удалось сохранить набор');

    state.stickmanPacks = data.stickmanPacks || state.stickmanPacks;
    state.project.videoType = 'presenter';
    loadActiveStickmanPack(data.pack.id);
    syncAllControls();
    renderFrame();
    $('modal-stickman-gen').classList.add('hidden');
    toast(`Стикмен «${data.pack.name}» создан (8 поз)!`);
  } catch (err) {
    toast(`Ошибка: ${err.message}`, 3500);
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ Сгенерировать 8 поз и выбрать';
  }
}

/* ================================================================
   EXACT PARAGRAPH-BY-PARAGRAPH MONTAGE MODAL
   ================================================================ */

function splitParagraphChunks(text, mode) {
  return (mode === 'lines' ? text.split(/\r?\n+/) : text.split(/\r?\n\s*\r?\n+/))
    .map((x) => x.replace(/\r?\n+/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter((x) => x.length > 0)
    .slice(0, 30);
}

function renderParagraphPreview() {
  const text = $('para-input').value;
  const mode = $('para-split-mode').value;
  const wpm = Number($('para-wpm').value) || 150;
  const targetVal = parseFloat($('para-target-dur').value);
  const hasTarget = Number.isFinite(targetVal) && targetVal >= 1;
  $('para-wpm-lbl').textContent = `${wpm} сл/мин`;

  const chunks = splitParagraphChunks(text, mode);
  if (!chunks.length) {
    $('para-stats').textContent = '0 сцен · 0.0 сек';
    $('para-preview-list').innerHTML =
      '<div class="muted-text" style="font-size:12px;">Вставьте текст слева — здесь появится точный список сцен и длительности.</div>';
    return;
  }

  const baseDurs = chunks.map((para, i) => {
    const manual = Number(state.paraDurOverrides[i]);
    if (Number.isFinite(manual) && manual >= 0.5) return Math.round(manual * 10) / 10;
    const wc = para.split(/\s+/).filter(Boolean).length;
    return Math.round(Math.max(2.2, Math.min(14, wc / (wpm / 60) + 0.65)) * 10) / 10;
  });

  const outroDur = MotionEngine.getOutroDuration(state.project);
  let finalDurs = [...baseDurs];
  if (hasTarget) {
    const avail = Math.max(chunks.length * 0.5, targetVal - outroDur);
    const sum = baseDurs.reduce((a, b) => a + b, 0) || chunks.length;
    let acc = 0;
    finalDurs = baseDurs.map((d, i) => {
      if (i < chunks.length - 1) {
        const nd = Math.max(0.5, Math.round(((d / sum) * avail) * 10) / 10);
        acc += nd;
        return nd;
      }
      return Math.max(0.5, Math.round((avail - acc) * 10) / 10);
    });
  }

  let totalSec = 0;
  const html = chunks
    .map((para, i) => {
      const wc = para.split(/\s+/).filter(Boolean).length;
      const dur = finalDurs[i];
      totalSec += dur;
      const ov = state.paraOverrides[i] || '';
      const opts = [
        `<option value="" ${!ov ? 'selected' : ''}>Авто</option>`,
        ...Object.entries(TYPE_LABELS).map(([k, v]) => `<option value="${k}" ${ov === k ? 'selected' : ''}>${v}</option>`),
      ].join('');
      return `
      <div class="para-item">
        <div class="para-item-head">
          <span class="para-item-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="para-item-meta">${wc} сл.</span>
          <input type="number" class="para-dur-input" data-pdur="${i}" min="0.5" max="60" step="0.1" value="${dur.toFixed(1)}" title="Длительность сцены (сек)" />
          <span class="muted-text" style="font-size:10px;">с</span>
          <select class="para-item-type" data-pidx="${i}">${opts}</select>
        </div>
        <div class="para-item-text">${escapeHtml(para)}</div>
      </div>`;
    })
    .join('');

  $('para-stats').textContent = `${chunks.length} сцен · ${totalSec.toFixed(1)} сек${outroDur ? ` + ${outroDur.toFixed(1)}с аутро = ${(totalSec + outroDur).toFixed(1)}с` : ''}`;
  $('para-preview-list').innerHTML = html;

  $('para-preview-list').querySelectorAll('select[data-pidx]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const i = Number(sel.dataset.pidx);
      if (sel.value) state.paraOverrides[i] = sel.value;
      else delete state.paraOverrides[i];
    });
  });

  $('para-preview-list').querySelectorAll('input[data-pdur]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const i = Number(inp.dataset.pdur);
      const val = parseFloat(inp.value);
      if (Number.isFinite(val) && val >= 0.5) {
        state.paraDurOverrides[i] = Math.min(60, Math.round(val * 10) / 10);
        $('para-target-dur').value = '';
      } else {
        delete state.paraDurOverrides[i];
      }
      renderParagraphPreview();
    });
  });
}

function openParagraphsModal(fromWizard = false) {
  state.paraOpenFromWizard = fromWizard;
  state.paraDurOverrides = {};
  $('modal-paragraphs').classList.remove('hidden');
  renderParagraphPreview();
  setTimeout(() => $('para-input').focus(), 40);
}

async function mountFromParagraphs() {
  const text = $('para-input').value.trim();
  if (!text) {
    toast('Сначала вставьте текст с абзацами');
    return;
  }
  const btn = $('btn-para-mount');
  btn.disabled = true;
  btn.textContent = '⏳ Монтирую...';
  try {
    const rawTarget = parseFloat($('para-target-dur').value);
    const outroDur = MotionEngine.getOutroDuration(state.project);
    const targetScenesDur = Number.isFinite(rawTarget) && rawTarget >= 1 ? Math.max(0.5, rawTarget - outroDur) : undefined;

    const res = await fetch('/api/montage/paragraphs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        splitMode: $('para-split-mode').value,
        wordsPerMin: Number($('para-wpm').value) || 150,
        videoType: state.project.videoType,
        stylePreset: state.project.stylePreset,
        aspect: state.project.aspect,
        defaultStickman: state.project.defaultStickman,
        sceneOverrides: state.paraOverrides,
        durationOverrides: state.paraDurOverrides,
        targetTotalDuration: targetScenesDur,
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Ошибка монтажа');

    if (state.paraOpenFromWizard) {
      state.project.projectName = $('input-project-name').value.trim() || state.project.projectName || 'Ролик по тексту';
      state.project.slug = slugify(state.project.projectName);
    } else {
      pushUndo();
    }

    if (data.projectPatch) Object.assign(state.project, data.projectPatch);
    state.project.scenes = data.scenes;
    state.selectedSceneIdx = 0;
    state.currentTime = 0.7;
    state.project.chatHistory.push({
      role: 'bot',
      text: `⚡ Strike AI смонтировал видео ровно по ${data.scenes.length} абзацам (${data.totalDuration}с)! Весь текст сохранён в субтитрах 1-в-1.`,
      reasoning: data.reasoning || [],
      actions: data.actions,
      undoable: !state.paraOpenFromWizard,
    });

    $('modal-paragraphs').classList.add('hidden');
    enterStudio();
    await saveProject(true);
    toast(`Готово: ${data.scenes.length} сцен!`);
  } catch (err) {
    toast(`Ошибка: ${err.message}`, 3500);
  } finally {
    btn.disabled = false;
    btn.textContent = '🎬 Смонтировать видео по тексту';
  }
}

/* ================================================================
   AI AGENT CHAT
   ================================================================ */

function renderChatHistory() {
  const chat = $('agent-chat');
  chat.innerHTML = (state.project.chatHistory || [])
    .map((m, idx) => {
      const actionsHtml =
        Array.isArray(m.actions) && m.actions.length
          ? `<div class="msg-actions">${m.actions.slice(0, 8).map((a) => `<span class="msg-action-pill">${escapeHtml(a)}</span>`).join('')}</div>`
          : '';
      const reasonHtml =
        Array.isArray(m.reasoning) && m.reasoning.length
          ? `<div class="strike-reasoning-box"><div class="strike-reasoning-title">🧠 Почему выбраны эти карточки</div>${m.reasoning.slice(0, 6).map((r) => `<div class="strike-reason-line">• ${escapeHtml(r)}</div>`).join('')}</div>`
          : '';
      const undoHtml =
        m.role === 'bot' && m.undoable && idx === state.project.chatHistory.length - 1
          ? `<button class="msg-undo" data-act="undo">↩ Отменить это изменение</button>`
          : '';
      return `<div class="agent-msg ${m.role === 'user' ? 'user' : 'bot'}">${escapeHtml(m.text)}${reasonHtml}${actionsHtml}${undoHtml}</div>`;
    })
    .join('');

  chat.querySelectorAll('.msg-undo').forEach((btn) => btn.addEventListener('click', undo));
  chat.scrollTop = chat.scrollHeight;
  renderStrikeAiWorkspace();
}

const STRIKE_TEMPLATES = {
  viral: `Миф: нужно 100 тысяч подписчиков, чтобы зарабатывать на роликах. На самом деле достаточно 100 живых людей.

Обычный путь vs Система: хаотичные посты ведут к выгоранию, а чёткая система даёт стабильный рост.

Ошибка №1 — ждать идеальный момент вместо первых тестов. Не пропускай больше двух дней подряд!

Напишите в комментарии СТАРТ и сохраните это видео, чтобы не потерять план!`,
  sales: `До и после: раньше заявки приходили случайно раз в месяц, а после запуска системы стал стабильный поток каждый день.

Отзыв клиента: «За две недели мы выстроили понятный план и получили первые оплаты без рекламы!»

Стоимость полного разбора 9 900 ₽, но сегодня действует скидка -70% — всего 2 990 ₽!

Подпишись и забери шаблон прямо сейчас!`,
  tech: `Как работает скрипт роста в Motion Studio? Сначала задаём ритм, затем запускаем цикл публикаций.

const step = "1 ролик в 2 дня"; if (consistency) grow("+320%"); export default result;

Около 74% результата даёт регулярная практика, а остальные 26% — теория и инструменты.

Пройди 4 шага: идея, сценарий, монтаж и релиз. Сохрани и попробуй сегодня!`,
};

function renderStrikeAiWorkspace() {
  const feed = $('strike-chat-feed');
  const sb = $('strike-storyboard-grid');
  if (!feed || !sb) return;

  if ($('strike-project-title')) $('strike-project-title').textContent = state.project.projectName || state.project.slug;
  if ($('strike-stats-pill')) $('strike-stats-pill').textContent = `${state.project.scenes.length} сцен · ${totalDuration().toFixed(1)}с`;
  if ($('strike-sb-count')) $('strike-sb-count').textContent = String(state.project.scenes.length);
  if ($('strike-video-type')) $('strike-video-type').value = state.project.videoType || 'explainer';

  feed.innerHTML = (state.project.chatHistory || [])
    .map((m, idx) => {
      const reasonHtml =
        Array.isArray(m.reasoning) && m.reasoning.length
          ? `<div class="strike-reasoning-box"><div class="strike-reasoning-title">🧠 Ход мыслей Strike AI (${m.reasoning.length} сцен)</div>${m.reasoning.map((r) => `<div class="strike-reason-line">• ${escapeHtml(r)}</div>`).join('')}</div>`
          : '';
      const actionsHtml =
        Array.isArray(m.actions) && m.actions.length
          ? `<div class="msg-actions" style="margin-top:8px;">${m.actions.slice(0, 12).map((a) => `<span class="msg-action-pill">${escapeHtml(a)}</span>`).join('')}</div>`
          : '';
      const undoHtml =
        m.role === 'bot' && m.undoable && idx === state.project.chatHistory.length - 1
          ? `<button class="msg-undo" data-act="undo">↩ Отменить это изменение</button>`
          : '';
      return `<div class="strike-msg ${m.role === 'user' ? 'user' : 'bot'}">${escapeHtml(m.text)}${reasonHtml}${actionsHtml}${undoHtml}</div>`;
    })
    .join('');

  feed.querySelectorAll('.msg-undo').forEach((btn) => btn.addEventListener('click', undo));
  feed.scrollTop = feed.scrollHeight;

  sb.innerHTML = (state.project.scenes || [])
    .map(
      (s, i) => `
      <button type="button" class="sb-card" data-sbidx="${i}">
        <div class="sb-card-top">
          <span>#${String(i + 1).padStart(2, '0')}</span>
          <span class="sb-card-type">${escapeHtml(TYPE_LABELS[s.type] || s.type)}</span>
        </div>
        <div class="sb-card-title">${escapeHtml(String(s.title || '').replace(/[\[\]]/g, ''))}</div>
        <div class="sb-card-dur">${Number(s.duration || 3.5).toFixed(1)}s</div>
      </button>`
    )
    .join('');

  sb.querySelectorAll('.sb-card').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.sbidx);
      state.selectedSceneIdx = idx;
      state.currentTime = getSceneStartTime(idx) + 0.7;
      switchWorkspace('studio');
    });
  });
}

function switchWorkspace(target) {
  if (target === 'strike') {
    setPlaying(false);
    if (!Array.isArray(state.project.scenes) || !state.project.scenes.length) {
      state.project.scenes = createStarterScenes();
    }
    if (!Array.isArray(state.project.chatHistory) || !state.project.chatHistory.length) {
      state.project.chatHistory = [{
        role: 'bot',
        text: '⚡ Добро пожаловать в большое окно Strike AI! Вставьте абзацы слева или выберите готовый шаблон — я прочитаю каждый абзац, объясню выбор карточки и соберу видео.',
        actions: [],
        reasoning: [],
      }];
    }
    renderStrikeAiWorkspace();
    showScreen('screen-strike-ai');
  } else {
    enterStudio();
  }
}

async function runStrikeAiComposer() {
  const txt = $('strike-input').value.trim();
  if (!txt) {
    toast('Вставьте абзацы или напишите запрос для Strike AI');
    return;
  }
  const mode = $('strike-mode').value;
  state.project.videoType = $('strike-video-type').value || state.project.videoType;

  const btn = $('btn-strike-run');
  btn.disabled = true;
  btn.textContent = '⏳ Strike AI думает...';
  try {
    if (mode === 'lines') {
      state.project.chatHistory.push({ role: 'user', text: txt });
      const res = await fetch('/api/montage/paragraphs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: txt,
          splitMode: 'lines',
          wordsPerMin: 150,
          videoType: state.project.videoType,
          stylePreset: state.project.stylePreset,
          aspect: state.project.aspect,
          defaultStickman: state.project.defaultStickman,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Ошибка Strike AI');
      pushUndo();
      if (data.projectPatch) Object.assign(state.project, data.projectPatch);
      state.project.scenes = data.scenes;
      state.selectedSceneIdx = 0;
      state.currentTime = 0.7;
      state.project.chatHistory.push({
        role: 'bot',
        text: `⚡ Strike AI разобрал ${data.scenes.length} строк и собрал ролик (${data.totalDuration}с)!`,
        reasoning: data.reasoning || [],
        actions: data.actions || [],
        undoable: true,
      });
      syncAllControls();
      renderChatHistory();
      renderScenesStrip();
      loadSceneIntoEditor(0);
      renderFrame();
      await saveProject(true);
    } else {
      await sendToAgent(txt);
    }
    toast(`⚡ Готово: ${state.project.scenes.length} сцен!`);
  } catch (err) {
    toast(`Ошибка Strike AI: ${err.message}`, 3500);
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ Запустить Strike AI';
  }
}

async function sendToAgent(promptText) {
  const prompt = String(promptText || '').trim();
  if (!prompt) return;

  state.project.chatHistory.push({ role: 'user', text: prompt });
  renderChatHistory();
  $('agent-prompt').value = '';
  const btn = $('btn-agent-generate');
  const prevTxt = btn.textContent;
  btn.disabled = true;
  btn.textContent = '⏳ Думаю...';

  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        project: state.project,
        history: state.project.chatHistory.slice(-8),
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Agent error');

    pushUndo();
    let changed = false;

    if (data.projectPatch && typeof data.projectPatch === 'object') {
      Object.assign(state.project, data.projectPatch);
      changed = true;
    }
    if (Array.isArray(data.scenes) && data.scenes.length) {
      state.project.scenes = data.scenes;
      state.selectedSceneIdx = 0;
      state.currentTime = 0.7;
      changed = true;
    }

    state.project.chatHistory.push({
      role: 'bot',
      text: data.message,
      reasoning: data.reasoning || [],
      actions: data.actions || [],
      undoable: changed,
    });

    syncAllControls();
    renderChatHistory();
    renderScenesStrip();
    loadSceneIntoEditor(state.selectedSceneIdx);
    renderFrame();
    await saveProject(true);
  } catch (err) {
    state.project.chatHistory.push({ role: 'bot', text: `Ошибка: ${err.message}` });
    renderChatHistory();
  } finally {
    btn.disabled = false;
    btn.textContent = prevTxt;
  }
}

/* ================================================================
   PLAYBACK & AUDIO SYNC
   ================================================================ */

function fitTotalDuration(targetSec, equalMode = false) {
  const scenes = state.project.scenes;
  if (!scenes.length) return;
  const target = Math.max(0.5 * scenes.length, Math.min(300, Number(targetSec)));
  if (!Number.isFinite(target)) return;

  pushUndo();
  const outroDur = MotionEngine.getOutroDuration(state.project);
  const avail = Math.max(0.5 * scenes.length, target - outroDur);

  if (equalMode) {
    const each = Math.max(0.5, Math.round((avail / scenes.length) * 10) / 10);
    let acc = 0;
    scenes.forEach((s, i) => {
      if (i < scenes.length - 1) {
        s.duration = each;
        acc += each;
      } else {
        s.duration = Math.max(0.5, Math.round((avail - acc) * 10) / 10);
      }
    });
  } else {
    const curSum = scenes.reduce((a, s) => a + Math.max(0.5, Number(s.duration) || 3.5), 0) || scenes.length;
    let acc = 0;
    scenes.forEach((s, i) => {
      if (i < scenes.length - 1) {
        s.duration = Math.max(0.5, Math.round(((Math.max(0.5, Number(s.duration) || 3.5) / curSum) * avail) * 10) / 10);
        acc += s.duration;
      } else {
        s.duration = Math.max(0.5, Math.round((avail - acc) * 10) / 10);
      }
    });
  }

  state.currentTime = Math.min(state.currentTime, totalDuration());
  loadSceneIntoEditor(state.selectedSceneIdx);
  syncAllControls();
  renderScenesStrip();
  renderFrame();
  toast(`${equalMode ? 'Поровну' : 'Подогнано'}: итого ${totalDuration().toFixed(1)}с (${scenes.length} сцен)`);
}

let lastTick = performance.now();
function tick(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (state.isPlaying) {
    state.currentTime += dt;
    const total = totalDuration();
    if (state.currentTime >= total) {
      state.currentTime = total;
      setPlaying(false);
    }
    renderFrame();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

function setPlaying(play) {
  if (play && state.currentTime >= totalDuration() - 0.05) {
    state.currentTime = 0;
  }
  state.isPlaying = Boolean(play);
  $('btn-play-pause').textContent = state.isPlaying ? '⏸ Пауза' : '▶ Играть';

  const vo = $('audio-vo-player');
  if (state.isPlaying && !state.muted && state.project.voiceoverFile && vo.src) {
    vo.volume = Math.max(0, Math.min(1, Number(state.project.voiceoverVolume ?? 1)));
    try {
      vo.currentTime = Math.min(vo.duration || state.currentTime, state.currentTime);
      vo.play().catch(() => {});
    } catch {}
  } else {
    vo.pause();
  }
}

/* ================================================================
   SAVE / EXPORT
   ================================================================ */

async function saveProject(silent = false) {
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.project),
    });
    const data = await res.json();
    if (data.ok && !silent) {
      $('btn-save-project').textContent = '✅ Сохранено';
      setTimeout(() => ($('btn-save-project').textContent = '💾 Сохранить'), 1400);
    }
  } catch (err) {
    if (!silent) toast(`Ошибка сохранения: ${err.message}`);
  }
}

function openExportModal() {
  setPlaying(false);
  const dims = MotionEngine.ASPECT_DIMS[state.project.aspect || '9:16'];
  const total = totalDuration();
  const outroDur = MotionEngine.getOutroDuration(state.project);
  $('export-setup').classList.remove('hidden');
  $('export-progress-view').classList.add('hidden');
  $('export-done-view').classList.add('hidden');
  $('exp-engine').value = state.health.ffmpeg?.available ? 'mp4' : 'webm';
  $('exp-engine').options[0].disabled = !state.health.ffmpeg?.available;

  $('export-summary').textContent =
    `Проект: ${state.project.slug}\n` +
    `Размер: ${dims.width}×${dims.height} (${state.project.aspect})\n` +
    `Сцены: ${state.project.scenes.length} шт.${outroDur ? ` + аутро ${outroDur.toFixed(1)}с` : ''} · ${total.toFixed(1)} сек\n` +
    `Звук: ${state.project.voiceoverFile ? 'Озвучка + ' : ''}${state.project.soundEnabled !== false ? `SFX / ${state.project.musicStyle || 'ambient'}` : 'выключен'}`;

  $('modal-export').classList.remove('hidden');
}

async function runFfmpegExport() {
  const fps = Number($('exp-fps').value) || 30;
  const includeAudio = $('exp-audio').checked;
  const dims = MotionEngine.ASPECT_DIMS[state.project.aspect || '9:16'];
  const total = Math.max(0.5, totalDuration());
  const totalFrames = Math.max(1, Math.round(total * fps));

  state.exportCancelled = false;
  $('export-setup').classList.add('hidden');
  $('export-progress-view').classList.remove('hidden');
  $('exp-bar-fill').style.width = '0%';
  $('exp-status-text').textContent = 'Инициализация рендера...';
  $('exp-detail-text').textContent = `0 / ${totalFrames} кадров`;

  await saveProject(true);

  const startRes = await fetch('/api/export/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      slug: state.project.slug,
      fps,
      width: dims.width,
      height: dims.height,
      project: state.project,
      includeAudio,
    }),
  });
  const startData = await startRes.json();
  if (!startData.ok) throw new Error(startData.error || 'Не удалось начать экспорт');
  state.exportSessionId = startData.sessionId;

  const offCanvas = document.createElement('canvas');
  offCanvas.width = dims.width;
  offCanvas.height = dims.height;
  const offCtx = offCanvas.getContext('2d');

  try {
    await document.fonts.ready;
  } catch {}

  for (let i = 0; i < totalFrames; i++) {
    if (state.exportCancelled) {
      await fetch('/api/export/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: state.exportSessionId }),
      });
      state.exportSessionId = null;
      return;
    }

    const t = i / fps;
    MotionEngine.renderProjectFrame(offCtx, state.project, t, state.stickmanImages, state.avatarImg, getActiveStickmanConfig(), {
      mediaImages: state.mediaImages,
      stickmanAssets: state.stickmanAssets,
    });
    const blob = await new Promise((resolve) => offCanvas.toBlob(resolve, 'image/jpeg', 0.92));

    const fRes = await fetch('/api/export/frame', {
      method: 'POST',
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Session-Id': state.exportSessionId,
        'X-Frame-Index': String(i),
      },
      body: blob,
    });
    if (!fRes.ok) throw new Error(`Ошибка отправки кадра ${i}`);

    const pct = Math.round(((i + 1) / totalFrames) * 85);
    $('exp-bar-fill').style.width = `${pct}%`;
    $('exp-status-text').textContent = `Рендер кадров (${pct}%)...`;
    $('exp-detail-text').textContent = `${i + 1} / ${totalFrames} кадров · ${dims.width}×${dims.height} @ ${fps}fps`;
  }

  $('exp-bar-fill').style.width = '92%';
  $('exp-status-text').textContent = 'Сборка MP4 (FFmpeg H.264 + аудио)...';
  const finRes = await fetch('/api/export/finish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: state.exportSessionId,
      project: state.project,
      includeAudio,
    }),
  });
  const fin = await finRes.json();
  state.exportSessionId = null;
  if (!fin.ok) throw new Error(fin.error || 'Ошибка сборки MP4');

  $('exp-bar-fill').style.width = '100%';
  $('export-progress-view').classList.add('hidden');
  $('export-done-view').classList.remove('hidden');
  $('exp-result-video').src = fin.url;
  $('exp-done-info').textContent = `${fin.filePath} · ${formatBytes(fin.sizeBytes)} · ${fin.duration.toFixed(1)}s · ${fin.frames} кадров${fin.hasAudio ? ' · с аудио' : ''}`;
  $('btn-exp-download').href = fin.url;
  $('btn-exp-download').download = `${state.project.slug}.mp4`;
  toast('MP4 готов!');
}

async function runWebmExport() {
  const fps = Number($('exp-fps').value) || 30;
  const total = Math.max(0.5, totalDuration());
  const canvas = $('studio-canvas');
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  $('export-setup').classList.add('hidden');
  $('export-progress-view').classList.remove('hidden');
  $('exp-status-text').textContent = 'Запись WebM в реальном времени...';

  state.exportCancelled = false;
  state.currentTime = 0;
  setPlaying(true);
  recorder.start();

  const startMs = performance.now();
  await new Promise((resolve) => {
    const iv = setInterval(() => {
      const elapsed = (performance.now() - startMs) / 1000;
      const pct = Math.min(100, Math.round((elapsed / total) * 100));
      $('exp-bar-fill').style.width = `${pct}%`;
      $('exp-detail-text').textContent = `${elapsed.toFixed(1)}s / ${total.toFixed(1)}s`;
      if (state.exportCancelled || elapsed >= total + 0.15) {
        clearInterval(iv);
        resolve();
      }
    }, 100);
  });

  setPlaying(false);
  await new Promise((resolve) => {
    recorder.onstop = resolve;
    recorder.stop();
  });
  if (state.exportCancelled) return;

  const blob = new Blob(chunks, { type: 'video/webm' });
  const url = URL.createObjectURL(blob);
  $('export-progress-view').classList.add('hidden');
  $('export-done-view').classList.remove('hidden');
  $('exp-result-video').src = url;
  $('exp-done-info').textContent = `${state.project.slug}.webm · ${formatBytes(blob.size)}`;
  $('btn-exp-download').href = url;
  $('btn-exp-download').download = `${state.project.slug}.webm`;
}

/* ================================================================
   AI SETTINGS MODAL
   ================================================================ */

async function openAiSettings() {
  const res = await fetch('/api/config');
  const { config } = await res.json();
  $('cfg-provider').value = config.provider || 'local';
  $('cfg-model').value = config.model || 'gemini-2.5-flash';
  $('cfg-baseurl').value = config.baseUrl || 'https://api.openai.com/v1';
  $('cfg-apikey').value = '';
  $('cfg-key-status').textContent = config.hasApiKey ? `(уже сохранён: ${config.apiKeyMasked})` : '(не задан)';
  syncAiCfgFields();
  $('modal-ai').classList.remove('hidden');
}

function syncAiCfgFields() {
  const p = $('cfg-provider').value;
  $('cfg-llm-fields').classList.toggle('hidden', p === 'local');
  $('cfg-baseurl-wrap').classList.toggle('hidden', p === 'gemini');
  $('cfg-key-wrap').classList.toggle('hidden', p === 'ollama');
  $('cfg-ollama-wrap').classList.toggle('hidden', p !== 'ollama');
  if (p === 'gemini' && !$('cfg-model').value) $('cfg-model').value = 'gemini-2.5-flash';
  if (p === 'ollama') {
    if (!$('cfg-baseurl').value || $('cfg-baseurl').value.includes('openai')) {
      $('cfg-baseurl').value = 'http://127.0.0.1:11434';
    }
    if (!$('cfg-model').value || $('cfg-model').value.includes('gemini')) {
      $('cfg-model').value = 'qwen2.5:7b';
    }
  }
  if (p === 'openai' && (!$('cfg-baseurl').value || $('cfg-baseurl').value.includes('11434'))) {
    $('cfg-baseurl').value = 'https://api.openai.com/v1';
  }
}

/* ================================================================
   EVENT LISTENERS
   ================================================================ */

// Welcome / Wizard
$('btn-create-new').addEventListener('click', () => {
  state.project = makeEmptyProject();
  $('input-project-name').value = '';
  $('slug-preview-text').textContent = 'test-video';
  $('wizard-initial-prompt').value = '';
  renderPresetSwatches('wizard-style-presets');
  loadActiveStickmanPack('default');
  showScreen('screen-name');
});

$('btn-welcome-chalk').addEventListener('click', async () => {
  state.project = makeEmptyProject();
  state.project.projectName = 'Урок у доски';
  state.project.slug = `chalk-${Date.now().toString(36).slice(-4)}`;
  state.project.videoType = 'presenter';
  state.project.stylePreset = 'emerald-dark';
  state.project.bgWatermark = 'LEARN';
  state.project.scenes = createChalkDemoScenes();
  state.selectedSceneIdx = 1;
  state.currentTime = getSceneStartTime(1) + 1.85;
  state.undoStack = [];
  state.redoStack = [];
  updateUndoButtons();
  // Keep user's own stickman pack if they created one!
  const customPack = state.stickmanPacks.find((p) => !p.builtIn);
  loadActiveStickmanPack(customPack ? customPack.id : 'default');
  enterStudio();
  await saveProject(true);
  toast('Готов пример со стикменом и мелом у доски!');
});

$('btn-welcome-paragraphs').addEventListener('click', () => {
  state.project = makeEmptyProject();
  state.project.projectName = 'Ролик по тексту';
  state.project.slug = `script-${Date.now().toString(36).slice(-4)}`;
  openParagraphsModal(true);
});

if ($('btn-welcome-strike')) {
  $('btn-welcome-strike').addEventListener('click', () => {
    state.project = makeEmptyProject();
    state.project.projectName = 'Strike AI проект';
    state.project.slug = `strike-${Date.now().toString(36).slice(-4)}`;
    state.project.videoType = 'presenter';
    const customPack = state.stickmanPacks.find((p) => !p.builtIn);
    loadActiveStickmanPack(customPack ? customPack.id : 'default');
    switchWorkspace('strike');
  });
}

// Workspace tab switcher (Editor <-> Strike AI)
document.querySelectorAll('.ws-tab').forEach((btn) => {
  btn.addEventListener('click', () => switchWorkspace(btn.dataset.ws));
});
if ($('btn-expand-strike')) $('btn-expand-strike').addEventListener('click', () => switchWorkspace('strike'));
if ($('btn-strike-home')) {
  $('btn-strike-home').addEventListener('click', () => {
    showScreen('screen-welcome');
    loadProjects();
  });
}
if ($('btn-strike-to-editor')) $('btn-strike-to-editor').addEventListener('click', () => switchWorkspace('studio'));
if ($('btn-strike-play')) {
  $('btn-strike-play').addEventListener('click', () => {
    switchWorkspace('studio');
    state.currentTime = 0;
    setPlaying(true);
  });
}
if ($('btn-strike-export')) $('btn-strike-export').addEventListener('click', openExportModal);
if ($('btn-strike-undo')) $('btn-strike-undo').addEventListener('click', undo);
if ($('btn-strike-clear')) {
  $('btn-strike-clear').addEventListener('click', () => {
    $('strike-input').value = '';
  });
}
if ($('btn-strike-run')) $('btn-strike-run').addEventListener('click', runStrikeAiComposer);
document.querySelectorAll('.strike-tpl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.tpl;
    if (STRIKE_TEMPLATES[key]) {
      $('strike-input').value = STRIKE_TEMPLATES[key];
      toast('Шаблон вставлен — нажмите «⚡ Запустить Strike AI»!');
    }
  });
});

$('btn-open-projects-dir').addEventListener('click', () => {
  fetch('/api/open-folder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
});

document.querySelectorAll('.btn-back').forEach((btn) => {
  btn.addEventListener('click', () => showScreen(btn.dataset.back));
});

$('input-project-name').addEventListener('input', (e) => {
  state.project.projectName = e.target.value;
  state.project.slug = slugify(e.target.value);
  $('slug-preview-text').textContent = state.project.slug;
});

$('wizard-aspect-picker').querySelectorAll('.aspect-card').forEach((card) => {
  card.addEventListener('click', () => {
    $('wizard-aspect-picker').querySelectorAll('.aspect-card').forEach((c) => c.classList.remove('active'));
    card.classList.add('active');
    state.project.aspect = card.dataset.aspect;
  });
});

$('btn-name-next').addEventListener('click', () => {
  state.project.projectName = $('input-project-name').value.trim() || 'Новый ролик';
  state.project.slug = slugify($('input-project-name').value);
  $('type-project-slug').textContent = state.project.slug;
  renderPresetSwatches('wizard-style-presets');
  syncPackSelectors();
  showScreen('screen-type');
});

document.querySelectorAll('.btn-select-type').forEach((btn) => {
  btn.addEventListener('click', async () => {
    state.project.videoType = btn.dataset.type;
    state.project.scenes = createStarterScenes();
    state.project.chatHistory = [];
    state.selectedSceneIdx = 0;
    state.currentTime = 0.7;
    state.undoStack = [];
    state.redoStack = [];
    updateUndoButtons();
    enterStudio();

    const initPrompt = $('wizard-initial-prompt').value.trim();
    if (initPrompt) {
      await sendToAgent(initPrompt);
    } else {
      await saveProject(true);
    }
  });
});

// Stickman packs & generator
$('wizard-stickman-pack').addEventListener('change', (e) => loadActiveStickmanPack(e.target.value));
$('ed-stickman-pack').addEventListener('change', (e) => {
  pushUndo();
  loadActiveStickmanPack(e.target.value);
  renderFrame();
});
$('btn-del-stickman-pack').addEventListener('click', async () => {
  const pack = getActivePack();
  if (pack.builtIn) return;
  if (!confirm(`Удалить стикмен-набор «${pack.name}»?`)) return;
  const res = await fetch(`/api/stickmen/packs/${encodeURIComponent(pack.id)}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.ok) {
    state.stickmanPacks = data.stickmanPacks;
    loadActiveStickmanPack('default');
    renderFrame();
    toast('Набор удалён');
  }
});

['btn-wizard-gen-stickman', 'btn-open-stickman-gen', 'btn-open-stickman-gen-left'].forEach((id) => {
  const el = $(id);
  if (el) el.addEventListener('click', () => openStickmanGenerator('builder'));
});
if ($('btn-open-photo-stickman-left')) {
  $('btn-open-photo-stickman-left').addEventListener('click', () => openStickmanGenerator('photo'));
}
document.querySelectorAll('#smgen-mode-tabs .ws-tab').forEach((btn) => {
  btn.addEventListener('click', () => switchSmGenTab(btn.dataset.smtab));
});
if ($('pg-file-input')) {
  $('pg-file-input').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) loadPhotoFileForStickman(f);
    e.target.value = '';
  });
}
if ($('pg-drop-zone')) {
  const dz = $('pg-drop-zone');
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    const f = e.dataTransfer?.files?.[0];
    if (f) loadPhotoFileForStickman(f);
  });
}
['pg-volume', 'pg-bg-thresh', 'pg-mouth-y', 'pg-remove-bg', 'pg-render-mode', 'pg-use-photo-head'].forEach((id) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('input', () => runPhotoAnalysis(false));
  el.addEventListener('change', () => runPhotoAnalysis(false));
});
['pg-skin', 'pg-top', 'pg-pants', 'pg-shoes', 'pg-hair'].forEach((id) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('input', () => {
    if (!state.pgConfig) return;
    state.pgConfig.skinColor = $('pg-skin').value;
    state.pgConfig.bodyColor = $('pg-skin').value;
    state.pgConfig.outfitColor = $('pg-top').value;
    state.pgConfig.pantsColor = $('pg-pants').value;
    state.pgConfig.shoeColor = $('pg-shoes').value;
    state.pgConfig.hairColor = $('pg-hair').value;
    renderPhotoAnimFrame(performance.now() / 1000);
  });
});
if ($('btn-pg-anim-toggle')) {
  $('btn-pg-anim-toggle').addEventListener('click', () => {
    state.pgAnimating = !state.pgAnimating;
    $('btn-pg-anim-toggle').textContent = state.pgAnimating ? '⏸ Пауза анимации' : '▶ Пустить анимацию';
  });
}
if ($('btn-pg-bg-toggle')) {
  $('btn-pg-bg-toggle').addEventListener('click', () => {
    state.pgLightBg = !state.pgLightBg;
    $('pg-stage').classList.toggle('light', state.pgLightBg);
    $('btn-pg-bg-toggle').textContent = state.pgLightBg ? 'Фон: светлый' : 'Фон: тёмный';
    renderPhotoAnimFrame(performance.now() / 1000);
  });
}
if ($('btn-pg-save')) $('btn-pg-save').addEventListener('click', savePhotoStickmanPack);

['sg-body-color', 'sg-accent-color', 'sg-thickness', 'sg-head-style', 'sg-outfit', 'sg-outfit-color', 'sg-expression', 'sg-accessory', 'sg-shoes', 'sg-glow'].forEach((id) => {
  $(id).addEventListener('input', renderSmGenPreview);
  $(id).addEventListener('change', renderSmGenPreview);
});

$('btn-smgen-bg-toggle').addEventListener('click', () => {
  state.smGenLightBg = !state.smGenLightBg;
  $('smgen-stage').classList.toggle('light', state.smGenLightBg);
  $('btn-smgen-bg-toggle').textContent = state.smGenLightBg ? 'Фон: светлый' : 'Фон: тёмный';
});
$('btn-smgen-random').addEventListener('click', () => {
  writeSmGenConfigToUi(StickmanGen.randomConfig());
  renderSmGenPreview();
});
$('btn-smgen-santa').addEventListener('click', () => {
  $('sg-name').value = 'Новогодний герой';
  writeSmGenConfigToUi({
    bodyColor: '#fff7ed',
    accentColor: '#fbbf24',
    thickness: 'normal',
    headStyle: 'solid',
    expression: 'happy',
    outfit: 'santa',
    outfitColor: '#dc2626',
    accessory: 'santa-hat',
    shoes: true,
    glow: true,
  });
  renderSmGenPreview();
});
$('btn-smgen-save').addEventListener('click', saveGeneratedStickmanPack);

// Paragraph Montage modal
$('btn-open-paragraphs').addEventListener('click', () => openParagraphsModal(false));
$('btn-wizard-paragraphs').addEventListener('click', () => openParagraphsModal(true));
$('para-input').addEventListener('input', renderParagraphPreview);
$('para-split-mode').addEventListener('change', renderParagraphPreview);
$('para-wpm').addEventListener('input', renderParagraphPreview);
$('para-target-dur').addEventListener('input', renderParagraphPreview);
$('btn-para-reset-dur').addEventListener('click', () => {
  state.paraDurOverrides = {};
  $('para-target-dur').value = '';
  renderParagraphPreview();
});
document.querySelectorAll('.para-fit-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    $('para-target-dur').value = chip.dataset.pfit;
    renderParagraphPreview();
  });
});
$('btn-para-mount').addEventListener('click', mountFromParagraphs);

// Duration quick chips & total video fit controls
document.querySelectorAll('.dur-chip[data-dur]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const s = state.project.scenes[state.selectedSceneIdx];
    if (!s) return;
    pushUndo();
    s.duration = Number(chip.dataset.dur);
    $('ed-duration').value = s.duration;
    renderScenesStrip();
    syncAllControls();
    renderFrame();
  });
});
$('btn-strip-fit').addEventListener('click', () => fitTotalDuration($('strip-target-dur').value, false));
$('btn-proj-fit').addEventListener('click', () => fitTotalDuration($('proj-target-dur').value, false));
$('btn-proj-equal').addEventListener('click', () => fitTotalDuration($('proj-target-dur').value || totalDuration(), true));
document.querySelectorAll('.fit-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    $('proj-target-dur').value = chip.dataset.fit;
    fitTotalDuration(chip.dataset.fit, false);
  });
});
$('proj-end-fade').addEventListener('change', (e) => {
  state.project.endFadeOut = e.target.checked;
  renderFrame();
});

// Topbar
$('btn-home').addEventListener('click', () => {
  setPlaying(false);
  $('audio-sfx-player').pause();
  showScreen('screen-welcome');
  loadProjects();
});

$('quick-aspect').addEventListener('change', (e) => {
  pushUndo();
  state.project.aspect = e.target.value;
  syncAllControls();
  renderFrame();
});

$('quick-style').addEventListener('change', (e) => {
  pushUndo();
  state.project.stylePreset = e.target.value;
  syncAllControls();
  renderFrame();
});

$('btn-undo').addEventListener('click', undo);
$('btn-redo').addEventListener('click', redo);
$('btn-save-project').addEventListener('click', () => saveProject(false));
$('studio-profile-pill').addEventListener('click', openProfileModal);
$('btn-cover-open').addEventListener('click', openCoverModal);
$('btn-export-open').addEventListener('click', openExportModal);

// Author Profile Pill Modal bindings
['prof-name', 'prof-handle'].forEach((id) => {
  $(id).addEventListener('input', () => {
    const nm = $('prof-name').value.trim() || 'Motion Studio';
    $('prof-preview-name').textContent = nm;
    $('prof-preview-handle').textContent = $('prof-handle').value.trim() || '@motion_studio';
    if (!state.avatarImg) {
      $('prof-preview-avatar').textContent = nm.slice(0, 2).toUpperCase() || 'MS';
    }
  });
});

async function uploadAvatarFile(file) {
  await saveProject(true);
  const res = await fetch(
    `/api/projects/${encodeURIComponent(state.project.slug)}/avatar?filename=${encodeURIComponent(file.name)}`,
    { method: 'POST', body: file }
  );
  const data = await res.json();
  if (data.ok) {
    state.project.avatarFile = data.avatarFile;
    state.project.avatarUrl = data.url;
    loadAvatarImage();
    toast('Аватарка обновлена!');
  } else {
    toast(`Ошибка: ${data.error}`);
  }
}

$('prof-input-avatar').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (file) await uploadAvatarFile(file);
  e.target.value = '';
});
$('prof-btn-default-avatar').addEventListener('click', () => $('btn-save-default-avatar').click());
$('prof-btn-remove-avatar').addEventListener('click', () => $('btn-remove-avatar').click());

$('btn-prof-save').addEventListener('click', async () => {
  state.project.authorName = $('prof-name').value.trim();
  state.project.watermark = $('prof-handle').value.trim();
  state.project.watermarkMode = $('prof-wm-mode').value;
  syncAllControls();
  renderScenesStrip();
  renderFrame();
  await saveProject(true);
  $('modal-profile').classList.add('hidden');
  toast('Профиль автора обновлён!');
});

// Cover modal bindings
['cover-scrubber', 'cover-badge', 'cover-headline', 'cover-hide-captions', 'cover-hide-wm'].forEach((id) => {
  $(id).addEventListener('input', renderCoverPreview);
  $(id).addEventListener('change', renderCoverPreview);
});
$('btn-cover-save').addEventListener('click', async () => {
  await saveProject(true);
  const blob = await new Promise((resolve) => $('cover-canvas').toBlob(resolve, 'image/png'));
  const res = await fetch(`/api/projects/${encodeURIComponent(state.project.slug)}/cover`, {
    method: 'POST',
    body: blob,
  });
  const data = await res.json();
  if (data.ok) toast(`Обложка сохранена: ${data.filePath}`, 3200);
  else toast(`Ошибка: ${data.error}`);
});

// Media Photo Upload
$('input-media-photo').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await saveProject(true);
  const res = await fetch(
    `/api/projects/${encodeURIComponent(state.project.slug)}/media?filename=${encodeURIComponent(file.name)}`,
    { method: 'POST', body: file }
  );
  const data = await res.json();
  if (data.ok) {
    if (!Array.isArray(state.project.media)) state.project.media = [];
    state.project.media.push(data.media);
    preloadMediaImages();
    renderMediaAndOverlays();
    toast(`Фото «${data.media.name}» загружено! Нажмите «+ В видео» или скажите агенту.`);
  } else {
    toast(`Ошибка: ${data.error}`);
  }
  e.target.value = '';
});

// Add customizable widget
$('btn-add-widget').addEventListener('click', () => {
  const type = $('add-widget-type').value;
  if (!Array.isArray(state.project.widgets)) state.project.widgets = [];
  const defaults = {
    'live-badge': { text: 'НОВОЕ!', position: 'top-left', color: '#ef4444', scale: 1 },
    'like-cta': { text: '❤ Лайк', position: 'bottom-right', color: '#fb7185', scale: 1 },
    timer: { text: '', position: 'top-right', color: '#fbbf24', scale: 1 },
    'quote-tag': { text: '#советдня', position: 'bottom-left', color: '#10f59b', scale: 1 },
    'progress-ring': { text: '', position: 'top-right', color: '#10f59b', scale: 1 },
    'snow-garland': { text: '', position: 'top-left', color: '#fbbf24', scale: 1 },
  };
  state.project.widgets.push({
    id: `wg-${Date.now().toString(36)}`,
    type,
    enabled: true,
    ...(defaults[type] || { text: 'Тег', position: 'top-left', color: '#10f59b', scale: 1 }),
  });
  renderWidgetsList();
  renderFrame();
  toast('Виджет добавлен!');
});
$('btn-ai-settings').addEventListener('click', openAiSettings);
$('btn-welcome-ai-settings').addEventListener('click', openAiSettings);
$('status-ai').addEventListener('click', openAiSettings);
$('agent-mode-badge').addEventListener('click', openAiSettings);

// Agent
$('btn-agent-generate').addEventListener('click', () => sendToAgent($('agent-prompt').value));
$('agent-prompt').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendToAgent($('agent-prompt').value);
  }
});
document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => sendToAgent(chip.dataset.prompt));
});
$('btn-clear-chat').addEventListener('click', () => {
  state.project.chatHistory = [{ role: 'bot', text: 'История очищена. Напиши новую задачу для видео!' }];
  renderChatHistory();
});

// Playback
$('btn-play-pause').addEventListener('click', () => setPlaying(!state.isPlaying));
$('btn-prev-scene').addEventListener('click', () => {
  const idx = Math.max(0, state.selectedSceneIdx - 1);
  loadSceneIntoEditor(idx);
  state.currentTime = getSceneStartTime(idx) + 0.55;
  renderFrame();
});
$('btn-next-scene').addEventListener('click', () => {
  const idx = Math.min(state.project.scenes.length - 1, state.selectedSceneIdx + 1);
  loadSceneIntoEditor(idx);
  state.currentTime = getSceneStartTime(idx) + 0.55;
  renderFrame();
});
$('timeline-scrubber').addEventListener('input', (e) => {
  state.currentTime = Number(e.target.value);
  const info = MotionEngine.getSceneAtTime(state.project.scenes, state.currentTime, state.project);
  if (info && !info.isOutro && info.index !== state.selectedSceneIdx) {
    loadSceneIntoEditor(info.index);
  }
  renderFrame();
});
$('btn-toggle-mute').addEventListener('click', () => {
  state.muted = !state.muted;
  $('btn-toggle-mute').textContent = state.muted ? '🔇' : '🔊';
  if (state.muted) {
    $('audio-vo-player').pause();
    $('audio-sfx-player').pause();
  }
});

// Scenes strip actions
$('btn-add-scene').addEventListener('click', () => {
  pushUndo();
  const type = $('add-scene-type').value;
  state.project.scenes.push({
    id: `scene-${Date.now()}`,
    type,
    duration: 3.6,
    kicker: `ШАГ 0${state.project.scenes.length + 1}`,
    pill: 'Новый блок',
    title: 'Новая [ключевая] мысль',
    subtitle: 'Отредактируйте текст справа или через AI-агента',
    narration: 'Новая ключевая мысль в этом блоке.',
    animation: 'slide-up',
    stickmanPose: state.project.defaultStickman || '1',
    stickmanTalkPose: '6',
    data: makeDefaultData(type),
  });
  loadSceneIntoEditor(state.project.scenes.length - 1);
  state.currentTime = getSceneStartTime(state.selectedSceneIdx) + 0.65;
  renderFrame();
});

$('btn-move-left').addEventListener('click', () => {
  const i = state.selectedSceneIdx;
  if (i <= 0) return;
  pushUndo();
  const arr = state.project.scenes;
  [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
  loadSceneIntoEditor(i - 1);
  renderFrame();
});

$('btn-move-right').addEventListener('click', () => {
  const i = state.selectedSceneIdx;
  const arr = state.project.scenes;
  if (i >= arr.length - 1) return;
  pushUndo();
  [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
  loadSceneIntoEditor(i + 1);
  renderFrame();
});

$('btn-dup-scene').addEventListener('click', () => {
  pushUndo();
  const copy = JSON.parse(JSON.stringify(state.project.scenes[state.selectedSceneIdx]));
  copy.id = `scene-${Date.now()}`;
  state.project.scenes.splice(state.selectedSceneIdx + 1, 0, copy);
  loadSceneIntoEditor(state.selectedSceneIdx + 1);
  renderFrame();
});

$('btn-delete-scene').addEventListener('click', () => {
  if (state.project.scenes.length <= 1) {
    toast('Должна остаться минимум 1 сцена');
    return;
  }
  pushUndo();
  state.project.scenes.splice(state.selectedSceneIdx, 1);
  loadSceneIntoEditor(Math.max(0, state.selectedSceneIdx - 1));
  state.currentTime = Math.min(state.currentTime, totalDuration());
  renderFrame();
});

// Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// Scene editor bindings
$('ed-type').addEventListener('change', (e) => {
  const s = state.project.scenes[state.selectedSceneIdx];
  if (!s) return;
  pushUndo();
  s.type = e.target.value;
  s.data = makeDefaultData(s.type);
  renderDynamicFields(s);
  renderScenesStrip();
  renderFrame();
});

['ed-duration', 'ed-title', 'ed-subtitle', 'ed-narration', 'ed-kicker', 'ed-pill', 'ed-animation', 'ed-stickman-action', 'ed-stickman-talk'].forEach((id) => {
  $(id).addEventListener('input', () => {
    const s = state.project.scenes[state.selectedSceneIdx];
    if (!s) return;
    s.duration = Math.max(0.5, Math.min(60, Number($('ed-duration').value) || 3.5));
    s.title = $('ed-title').value;
    s.subtitle = $('ed-subtitle').value;
    s.narration = $('ed-narration').value;
    s.kicker = $('ed-kicker').value;
    s.pill = $('ed-pill').value;
    s.animation = $('ed-animation').value;
    s.stickmanAction = $('ed-stickman-action').value;
    s.stickmanTalkPose = $('ed-stickman-talk').value;
    renderScenesStrip();
    renderFrame();
  });
});

// Project, avatar watermark & audio tab bindings
$('proj-video-type').addEventListener('change', (e) => {
  state.project.videoType = e.target.value;
  syncAllControls();
  renderFrame();
});
$('proj-aspect').addEventListener('change', (e) => {
  state.project.aspect = e.target.value;
  syncAllControls();
  renderFrame();
});
if ($('proj-author-name')) {
  $('proj-author-name').addEventListener('input', (e) => {
    state.project.authorName = e.target.value;
    updateProfilePillUi();
    renderFrame();
  });
}
$('proj-watermark').addEventListener('input', (e) => {
  state.project.watermark = e.target.value;
  if (!state.avatarImg) loadAvatarImage();
  else updateProfilePillUi();
  renderScenesStrip();
  renderFrame();
});
$('proj-bg-watermark').addEventListener('input', (e) => {
  state.project.bgWatermark = e.target.value;
  renderFrame();
});
$('proj-wm-mode').addEventListener('change', (e) => {
  state.project.watermarkMode = e.target.value;
  syncAllControls();
  renderScenesStrip();
  if (e.target.value === 'end') {
    state.currentTime = scenesOnlyDuration() + 0.85;
  }
  renderFrame();
});
$('proj-wm-pos').addEventListener('change', (e) => {
  state.project.watermarkPos = e.target.value;
  renderFrame();
});
$('proj-wm-opacity').addEventListener('input', (e) => {
  state.project.watermarkOpacity = Number(e.target.value);
  $('lbl-wm-op').textContent = `${Math.round(state.project.watermarkOpacity * 100)}%`;
  renderFrame();
});
$('proj-outro-dur').addEventListener('input', (e) => {
  state.project.outroDuration = Math.max(1.2, Math.min(8, Number(e.target.value) || 2.8));
  renderScenesStrip();
  renderFrame();
});
$('proj-outro-btn').addEventListener('input', (e) => {
  state.project.outroButton = e.target.value;
  renderFrame();
});
$('proj-outro-text').addEventListener('input', (e) => {
  state.project.outroText = e.target.value;
  renderFrame();
});
$('btn-preview-outro').addEventListener('click', () => {
  if (state.project.watermarkMode === 'off' || state.project.watermarkMode === 'throughout') {
    state.project.watermarkMode = 'both';
    syncAllControls();
  }
  state.currentTime = scenesOnlyDuration() + 0.85;
  renderScenesStrip();
  renderFrame();
});

$('input-avatar').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await saveProject(true);
  const res = await fetch(
    `/api/projects/${encodeURIComponent(state.project.slug)}/avatar?filename=${encodeURIComponent(file.name)}`,
    { method: 'POST', body: file }
  );
  const data = await res.json();
  if (data.ok) {
    state.project.avatarFile = data.avatarFile;
    state.project.avatarUrl = data.url;
    loadAvatarImage();
    toast('Аватарка загружена!');
  } else {
    toast(`Ошибка: ${data.error}`);
  }
});

$('btn-save-default-avatar').addEventListener('click', async () => {
  if (!state.project.avatarUrl && !state.project.avatarFile) return;
  const srcUrl = state.project.avatarUrl || `/projects/${encodeURIComponent(state.project.slug)}/${encodeURIComponent(state.project.avatarFile)}`;
  const blob = await fetch(srcUrl).then((r) => r.blob());
  const fname = state.project.avatarFile || 'avatar.png';
  const res = await fetch(`/api/avatar/default?filename=${encodeURIComponent(fname)}`, { method: 'POST', body: blob });
  const data = await res.json();
  if (data.ok) {
    state.defaultAvatarUrl = data.url;
    toast('Аватарка сохранена по умолчанию для новых проектов!');
  }
});

$('btn-remove-avatar').addEventListener('click', async () => {
  await fetch(`/api/projects/${encodeURIComponent(state.project.slug)}/avatar`, { method: 'DELETE' });
  state.project.avatarFile = null;
  state.project.avatarUrl = null;
  loadAvatarImage();
  toast('Аватарка удалена');
});

$('proj-live-stickman').addEventListener('change', (e) => {
  state.project.liveStickman = e.target.checked;
  renderFrame();
});
$('proj-talk-mode').addEventListener('change', (e) => {
  state.project.talkMode = e.target.value;
  syncAllControls();
  renderFrame();
});
$('proj-show-captions').addEventListener('change', (e) => {
  state.project.showCaptions = e.target.checked;
  renderFrame();
});
$('proj-show-progress').addEventListener('change', (e) => {
  state.project.showProgress = e.target.checked;
  renderFrame();
});
$('proj-show-counter').addEventListener('change', (e) => {
  state.project.showCounter = e.target.checked;
  renderFrame();
});
$('proj-sound-enabled').addEventListener('change', (e) => {
  state.project.soundEnabled = e.target.checked;
});
$('proj-music-style').addEventListener('change', (e) => {
  state.project.musicStyle = e.target.value;
});
$('proj-sfx-vol').addEventListener('input', (e) => {
  state.project.sfxVolume = Number(e.target.value);
  $('lbl-sfx-vol').textContent = `${Math.round(state.project.sfxVolume * 100)}%`;
});
$('proj-vo-vol').addEventListener('input', (e) => {
  state.project.voiceoverVolume = Number(e.target.value);
  $('lbl-vo-vol').textContent = `${Math.round(state.project.voiceoverVolume * 100)}%`;
});

$('btn-preview-audio').addEventListener('click', async () => {
  const btn = $('btn-preview-audio');
  const player = $('audio-sfx-player');
  if (!player.paused) {
    player.pause();
    btn.textContent = '🎧 Прослушать сгенерированный звук';
    return;
  }
  btn.textContent = '⏳ Генерация WAV...';
  try {
    const res = await fetch('/api/audio/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: state.project }),
    });
    const blob = await res.blob();
    player.src = URL.createObjectURL(blob);
    player.onended = () => (btn.textContent = '🎧 Прослушать сгенерированный звук');
    await player.play();
    btn.textContent = '⏹ Остановить звук';
  } catch (err) {
    toast(`Ошибка звука: ${err.message}`);
    btn.textContent = '🎧 Прослушать сгенерированный звук';
  }
});

$('input-voiceover').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await saveProject(true);
  const res = await fetch(
    `/api/projects/${encodeURIComponent(state.project.slug)}/voiceover?filename=${encodeURIComponent(file.name)}`,
    { method: 'POST', body: file }
  );
  const data = await res.json();
  if (data.ok) {
    state.project.voiceoverFile = data.voiceoverFile;
    await analyzeVoiceoverLipSync(file);
    syncAllControls();
    toast('Озвучка загружена и проанализирована для липсинка!');
  } else {
    toast(`Ошибка: ${data.error}`);
  }
});

$('btn-remove-voiceover').addEventListener('click', async () => {
  await fetch(`/api/projects/${encodeURIComponent(state.project.slug)}/voiceover`, { method: 'DELETE' });
  state.project.voiceoverFile = null;
  state.project.lipSyncEnvelope = null;
  syncAllControls();
  toast('Озвучка удалена');
});

$('btn-open-cur-folder').addEventListener('click', () => {
  fetch('/api/open-folder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: state.project.slug }),
  });
});

// Modals
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => $(btn.dataset.close).classList.add('hidden'));
});
$('btn-export-close').addEventListener('click', () => {
  state.exportCancelled = true;
  $('modal-export').classList.add('hidden');
});

$('cfg-provider').addEventListener('change', syncAiCfgFields);
$('btn-check-ollama').addEventListener('click', async () => {
  const base = $('cfg-baseurl').value || 'http://127.0.0.1:11434';
  $('ollama-models-list').textContent = 'Проверяю...';
  const res = await fetch(`/api/ollama/models?baseUrl=${encodeURIComponent(base)}`);
  const data = await res.json();
  if (data.ok && data.models?.length) {
    $('ollama-models-list').textContent = `Найдены: ${data.models.join(', ')}`;
    $('cfg-model').value = data.models[0];
  } else {
    $('ollama-models-list').textContent = data.error ? `Недоступно: ${data.error}` : 'Ollama запущена, но модели не найдены';
  }
});

$('btn-save-ai-cfg').addEventListener('click', async () => {
  const rawKey = $('cfg-apikey').value.trim();
  const res = await fetch('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: $('cfg-provider').value,
      model: $('cfg-model').value.trim(),
      baseUrl: $('cfg-baseurl').value.trim(),
      apiKey: rawKey ? rawKey : '__KEEP__',
    }),
  });
  const data = await res.json();
  if (data.ok) {
    state.health.ai = data.config;
    updateAiBadges(data.config);
    $('modal-ai').classList.add('hidden');
    toast('Настройки AI сохранены');
  }
});

// Export actions
$('btn-start-export').addEventListener('click', async () => {
  try {
    if ($('exp-engine').value === 'mp4') {
      await runFfmpegExport();
    } else {
      await runWebmExport();
    }
  } catch (err) {
    $('export-progress-view').classList.add('hidden');
    $('export-setup').classList.remove('hidden');
    toast(`Ошибка экспорта: ${err.message}`, 4000);
  }
});
$('btn-cancel-export').addEventListener('click', () => {
  state.exportCancelled = true;
  $('modal-export').classList.add('hidden');
});
$('btn-exp-open-folder').addEventListener('click', () => {
  fetch('/api/open-folder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: state.project.slug }),
  });
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (!$('screen-studio').classList.contains('active')) return;
  const tag = (document.activeElement?.tagName || '').toLowerCase();
  const isEditingText = tag === 'input' || tag === 'textarea' || tag === 'select';

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveProject(false);
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isEditingText) {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isEditingText) {
    e.preventDefault();
    redo();
  } else if (e.code === 'Space' && !isEditingText) {
    e.preventDefault();
    setPlaying(!state.isPlaying);
  }
});

// Init
Promise.all([loadHealth(), loadAssets(), loadProjects()]).catch((err) => {
  console.error('Init error:', err);
  toast(`Ошибка загрузки: ${err.message}`);
});
