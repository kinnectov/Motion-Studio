'use strict';

const { EXTRA_SCENE_TYPES, EXTRA_TYPE_LABELS, defaultExtraData } = require('./cards-meta');

const SCENE_TYPES = [
  'hero',
  'card',
  'metric',
  'chart',
  'gauge',
  'toggle',
  'steps',
  'chat',
  'diagram',
  'equation',
  'chalkboard',
  ...EXTRA_SCENE_TYPES,
];

const STICKMAN_ACTIONS = ['auto', 'talk', 'chalk', 'pointer', 'wave', 'think', 'celebrate'];

const ANIMATIONS = ['slide-up', 'zoom-in', 'fade-in', 'blur-pop'];
const STYLE_PRESETS = ['emerald-dark', 'editorial-light', 'indigo-dark', 'sunset-dark', 'new-year'];
const ASPECTS = ['9:16', '16:9', '1:1'];

const STICKMAN_POSES = {
  neutral: '1',
  pointRight: '2',
  waveUp: '3',
  greet: '4',
  think: '5',
  explain: '6',
  celebrate: '7',
  present: '8',
};

function uid(prefix = 'scene') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function clamp(n, lo, hi, fallback) {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(lo, Math.min(hi, num));
}

function safePose(p, fallback = '1') {
  const s = String(p || fallback).replace(/[^0-9]/g, '');
  const n = parseInt(s, 10);
  if (n >= 1 && n <= 8) return String(n);
  return fallback;
}

function defaultDataForType(type) {
  switch (type) {
    case 'metric':
      return { value: '100', unit: 'чел', numericTarget: 100 };
    case 'chart':
      return {
        badge: 'В долгую',
        stat: '+320%',
        points: [14, 19, 27, 40, 58, 76, 100],
      };
    case 'gauge':
      return { percent: 17, label: 'Устойчивость темпа' };
    case 'toggle':
      return {
        leftLabel: 'Старый подход',
        rightLabel: 'Система',
        activeRight: true,
        badge: 'Система',
        caption: 'Стабильный результат без выгорания',
      };
    case 'steps':
      return {
        items: [
          { num: '01', title: 'Главная идея', desc: 'Короткий фокус без воды' },
          { num: '02', title: 'Рабочий процесс', desc: 'Показывай реальные шаги' },
          { num: '03', title: 'Результат', desc: 'Измеримый итог для зрителя' },
        ],
        activeIndex: 1,
      };
    case 'chat':
      return {
        avatar: 'TG',
        sender: 'Живой клиент',
        role: 'Подписчик из ленты',
        time: 'Сейчас',
        message: 'У меня есть конкретная задача. Поможете решить?',
        tag: 'Целевой лид',
        status: 'Готов платить',
      };
    case 'diagram':
      return {
        rootTag: 'ДЕНЬ 1',
        rootTitle: 'Чёткая система',
        children: [
          { tag: 'КТО', title: 'Аудитория' },
          { tag: 'ОФФЕР', title: 'Какую боль решаешь' },
          { tag: 'ВХОД', title: 'Куда писать' },
        ],
        activeChild: 1,
      };
    case 'equation':
      return {
        leftTag: 'Фокус',
        leftValue: 'Действия',
        rightTag: 'Пруфы',
        rightValue: 'Кейсы',
        resultTag: 'РЕЗУЛЬТАТ',
        resultValue: 'Рост и доверие',
      };
    case 'chalkboard':
      return {
        sketch: 'growth', // growth | bulb | rocket | steps | target | flow | heart | custom
        chalkColor: '#f8fafc',
        accentChalk: '#7ef9b4',
        note: 'Вот как работает система!',
        highlightText: '+320%',
      };
    case 'card':
      return { rightLabel: '' };
    case 'hero':
      return { showBar: true };
    default:
      if (EXTRA_SCENE_TYPES.includes(type)) return defaultExtraData(type);
      return { showBar: true };
  }
}

function normalizeScene(raw, idx = 0, defaultStickman = '1') {
  const type = SCENE_TYPES.includes(raw?.type) ? raw.type : idx === 0 ? 'hero' : 'card';
  const baseData = defaultDataForType(type);
  const incomingData = raw?.data && typeof raw.data === 'object' ? raw.data : {};
  const merged = { ...baseData, ...incomingData };

  if (type === 'steps') {
    const items = Array.isArray(incomingData.items) && incomingData.items.length
      ? incomingData.items.slice(0, 4).map((it, k) => ({
          num: String(it?.num || `0${k + 1}`).slice(0, 4),
          title: String(it?.title || `Шаг ${k + 1}`).slice(0, 48),
          desc: String(it?.desc || '').slice(0, 72),
        }))
      : baseData.items;
    merged.items = items;
    merged.activeIndex = clamp(incomingData.activeIndex ?? 1, 0, Math.max(0, items.length - 1), 0);
  } else if (type === 'chart') {
    const pts = Array.isArray(incomingData.points) && incomingData.points.length >= 3
      ? incomingData.points.slice(0, 10).map((v) => clamp(v, 2, 100, 50))
      : baseData.points;
    merged.points = pts;
    merged.badge = String(merged.badge || 'В долгую').slice(0, 20);
    merged.stat = String(merged.stat || '+320%').slice(0, 18);
  } else if (type === 'gauge') {
    merged.percent = clamp(merged.percent, 0, 100, 17);
    merged.label = String(merged.label || 'Индекс').slice(0, 36);
  } else if (type === 'diagram') {
    const kids = Array.isArray(incomingData.children) && incomingData.children.length
      ? incomingData.children.slice(0, 3).map((c, k) => ({
          tag: String(c?.tag || `0${k + 1}`).slice(0, 14),
          title: String(c?.title || 'Пункт').slice(0, 32),
        }))
      : baseData.children;
    merged.children = kids;
    merged.activeChild = clamp(incomingData.activeChild ?? 1, 0, Math.max(0, kids.length - 1), 0);
  } else if (type === 'metric') {
    const valStr = String(merged.value ?? '100').slice(0, 12);
    const parsedNum = parseFloat(valStr.replace(/[^0-9.,-]/g, '').replace(',', '.'));
    merged.value = valStr;
    merged.numericTarget = Number.isFinite(merged.numericTarget)
      ? merged.numericTarget
      : Number.isFinite(parsedNum)
      ? parsedNum
      : null;
    merged.unit = String(merged.unit || '').slice(0, 14);
  }

  const title = String(raw?.title || `Сцена ${idx + 1}`).trim().slice(0, 110);
  const subtitle = String(raw?.subtitle || '').trim().slice(0, 150);
  const cleanNarration =
    String(raw?.narration || '')
      .trim()
      .slice(0, 240) ||
    `${title.replace(/[\[\]]/g, '')}${subtitle ? '. ' + subtitle : ''}`.trim();

  return {
    id: String(raw?.id || uid()),
    type,
    duration: clamp(raw?.duration, 0.5, 60, 3.6),
    kicker: String(raw?.kicker || '').trim().toUpperCase().slice(0, 28),
    pill: String(raw?.pill || '').trim().slice(0, 28),
    title,
    subtitle,
    narration: cleanNarration,
    animation: ANIMATIONS.includes(raw?.animation) ? raw.animation : idx % 2 === 0 ? 'zoom-in' : 'slide-up',
    stickmanPose: safePose(raw?.stickmanPose, safePose(defaultStickman, '1')),
    stickmanTalkPose: safePose(raw?.stickmanTalkPose, safePose(idx % 2 === 0 ? '6' : '2', '6')),
    stickmanAction: STICKMAN_ACTIONS.includes(raw?.stickmanAction) ? raw.stickmanAction : 'auto',
    data: merged,
  };
}

/* ================================================================
   SMART BUILT-IN LOCAL DIRECTOR (Zero-API-Key RU/EN Engine)
   ================================================================ */

function hasWord(text, pattern) {
  // Unicode-safe boundary check for Russian & English
  const re = new RegExp(`(?:^|[\\s,.;:!?()«»"'])(?:${pattern})(?:$|[\\s,.;:!?()«»"'])`, 'i');
  return re.test(text);
}

function stripBrackets(s) {
  return String(s || '').replace(/[\[\]]/g, '');
}

function highlightKeyPhrase(title) {
  const s = String(title || '').trim();
  if (!s || s.includes('[')) return s;
  // Highlight numbers + full Unicode unit if present
  const numMatch = s.match(/(\+?\-?\d[\d,.]*(?:\s+(?:%|тысяч|тыс|млн|чел|раза|раз|дней|дня|дн|мес|лет|года|год|сек|мин|ч|х))?(?![a-zа-яё0-9%₽$€])|\+?\-?\d[\d,.]*(?:%|₽|\$|€|k|к|x|х)(?![a-zа-яё0-9]))/i);
  if (numMatch && numMatch[0].trim().length >= 1) {
    const token = numMatch[0].trim();
    const start = s.indexOf(token);
    if (start >= 0) {
      return `${s.slice(0, start)}[${token}]${s.slice(start + token.length)}`;
    }
  }
  const words = s.split(/\s+/);
  if (words.length >= 3) {
    return `${words.slice(0, 2).join(' ')} [${words.slice(2, 4).join(' ')}]${
      words.length > 4 ? ' ' + words.slice(4).join(' ') : ''
    }`;
  }
  return s;
}

function parseRuNumber(prompt) {
  const m = prompt.match(/(\+?\-?\d+(?:[.,]\d+)?)\s*(%|тысяч|тыс|млн|k|к|чел|₽|\$|€|x\/нед|х\/нед|раз|дней|дня|дн)?/i);
  if (!m) return null;
  const raw = m[1].replace(',', '.');
  const num = parseFloat(raw);
  if (!Number.isFinite(num)) return null;
  return {
    full: m[0].trim(),
    value: m[1].trim(),
    unit: (m[2] || '').trim(),
    numeric: num,
  };
}

function detectStyleFromPrompt(text) {
  if (/новогод|новый\s+год|рождеств|зимн|снег|ёлочк|елочк|санта|дед\s+мороз|new\s*year|xmas|christmas/i.test(text)) {
    return 'new-year';
  }
  if (/светл|бел(?:ый|ом|ого)|эдиториал|editorial|синий|голуб|как\s*(?:в\s*)?1\.?mp4|стиль\s*1\b/i.test(text)) {
    return 'editorial-light';
  }
  if (/изумруд|зел[её]н|неон|как\s*(?:в\s*)?40\.?mp4|стиль\s*40\b|emerald/i.test(text)) {
    return 'emerald-dark';
  }
  if (/индиго|фиолет|пурпур|indigo|космос/i.test(text)) {
    return 'indigo-dark';
  }
  if (/закат|красн|оранж|sunset|т[её]пл/i.test(text)) {
    return 'sunset-dark';
  }
  if (/т[её]мн|dark/i.test(text)) {
    return 'emerald-dark';
  }
  return null;
}

function detectAspectFromPrompt(text) {
  if (/16\s*[:хx]\s*9|горизонтал|ютуб|youtube|десктоп|wide/i.test(text)) return '16:9';
  if (/1\s*[:хx]\s*1|квадрат|square/i.test(text)) return '1:1';
  if (/9\s*[:хx]\s*16|вертикал|рилс|reels|шортс|shorts|тик\s*ток|tiktok/i.test(text)) return '9:16';
  return null;
}

function detectSceneTypeFromPrompt(text) {
  if (/баттл|\bvs\b|против|сравнен/i.test(text)) return 'vs';
  if (/до\s*[/и—-]\s*после|before.*after/i.test(text)) return 'before-after';
  if (/миф|правда|заблужден|фейк/i.test(text)) return 'myth-fact';
  if (/плюс[ыа].*минус|за\s+и\s+против|pros/i.test(text)) return 'pros-cons';
  if (/цитат[аыу]|сказал|высказыван|quote/i.test(text)) return 'quote';
  if (/таймлайн|хронолог|день\s*1.*день|timeline/i.test(text)) return 'timeline';
  if (/дорожн[аяу]\s+карт|роудмап|roadmap|этап/i.test(text)) return 'roadmap';
  if (/прогресс[\s-]*бар|полос[аы]\s+прогресс|progress/i.test(text)) return 'progress';
  if (/кругов[аяу]\s+диаграмм|пончик|donut|pie/i.test(text)) return 'donut';
  if (/столбц|столбчат|гистограмм|bars/i.test(text)) return 'bars';
  if (/воронк|конверси|funnel/i.test(text)) return 'funnel';
  if (/пьедестал|топ[\s-]*3|рейтинг|1\s+место|podium/i.test(text)) return 'podium';
  if (/отзыв|зв[её]зд|оценк|rating|review/i.test(text)) return 'rating';
  if (/цен[аыу]|тариф|скидк|рубл|оффер|прайс|pricing/i.test(text)) return 'pricing';
  if (/ошибк|внимани|важн[оа]|предупрежд|опасн|alert|warning/i.test(text)) return 'alert';
  if (/опрос|голосован|poll/i.test(text)) return 'poll';
  if (/чек[\s-]*лист|галочк|checklist/i.test(text)) return 'checklist';
  if (/пуш|уведомлен|notification|push/i.test(text)) return 'notification';
  if (/kpi|дашборд|метрик[иа]\s*2|квадрат/i.test(text)) return 'kpi-grid';
  if (/календар|расписан|недел|дни|calendar/i.test(text)) return 'calendar';
  if (/код|скрипт|терминал|программ|code|js\b|python/i.test(text)) return 'code';
  if (/смартфон|телефон|экран|phone|app/i.test(text)) return 'phone';
  if (/призыв|подпис|жми|переходи|сохрани|cta/i.test(text)) return 'cta';
  if (/мел(?:ом|а)?|доск[аеуи]|нарисуй|рисует|chalk|whiteboard/i.test(text)) return 'chalkboard';
  if (/график|диаграмм[аы]\s*рост|chart|line/i.test(text)) return 'chart';
  if (/датчик|спидометр|шкал|gauge|процент/i.test(text)) return 'gauge';
  if (/сч[её]тчик|метрик|цифр|число|stat|metric/i.test(text)) return 'metric';
  if (/переключат|тумблер|toggle|свитч/i.test(text)) return 'toggle';
  if (/чеклист|список|шаг(?:и|ов)|пункт|steps/i.test(text)) return 'steps';
  if (/чат|сообщен|диалог|уведомлен|chat|tg|тг/i.test(text)) return 'chat';
  if (/схем[аыу]|ветк|дерев|diagram|структур/i.test(text)) return 'diagram';
  if (/формул|уравнен|равенств|equation/i.test(text)) return 'equation';
  if (/хук|обложк|титул|hero/i.test(text)) return 'hero';
  if (/карточк|card/i.test(text)) return 'card';
  return null;
}

function pickBgWord(topic) {
  const t = topic.toLowerCase();
  if (/деньг|продаж|доход|зараб|бизнес|чек|рубл|монет|money|sales/.test(t)) return 'MONEY';
  if (/рост|охват|подписч|блог|контент|алгоритм|growth|reels|рилс/.test(t)) return 'GROWTH';
  if (/ии|ai|нейро|агент|бот|код|техн|tech|стартап|startup/.test(t)) return 'FUTURE';
  if (/фокус|привычк|дисциплин|спорт|фитнес|успех|focus|время/.test(t)) return 'FOCUS';
  if (/видео|монтаж|дизайн|моушн|studio|motion/.test(t)) return 'MOTION';
  return 'CREATE';
}

function parseRuSceneIndex(text, totalScenes) {
  const map = {
    перв: 0,
    втор: 1,
    трет: 2,
    'четв[её]рт': 3,
    пят: 4,
    шест: 5,
    седьм: 6,
    восьм: 7,
    последн: totalScenes - 1,
  };
  const digit = text.match(/(?:сцен[уыеаой]|слайд[аеу]?|#)\s*(\d+)|(\d+)\s*[-–]?\s*(?:ю|я|ей|ой|й)?\s*(?:сцен|слайд)/i);
  if (digit) {
    const n = parseInt(digit[1] || digit[2], 10);
    if (n >= 1 && n <= totalScenes) return n - 1;
  }
  for (const [stem, idx] of Object.entries(map)) {
    if (new RegExp(stem, 'i').test(text) && idx >= 0 && idx < totalScenes) return idx;
  }
  return -1;
}

function extractCleanTopic(prompt) {
  const cleaned = prompt
    .replace(/^(?:сделай|создай|придумай|сгенерируй|собери|напиши)\s+(?:мне\s+)?(?:\d+\s*(?:сцен[уыа]?|слайд[ова]?|секунд[уыа]?|сек)?\s*)?(?:ролик|видео|шортс|рилс|презентаци[юи]|сцен[ыа]|клип)?\s*(?:про|о|об|на\s+тему|для|about)?\s*(?:то,\s*)?/i, '')
    .replace(/(?:^|\s)(?:в\s+(?:т[её]мном|светлом|синем|зел[её]ном|изумрудном)\s+стиле|вертикальн(?:ый|ое|ую)|горизонтальн(?:ый|ое|ую)|9\s*:\s*16|16\s*:\s*9|1\s*:\s*1|со\s+стикменом)(?=$|[\s,.!?])/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[:\-—,\s]+|[\s.]+$/g, '')
    .trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : '';
}

function splitBulletsOrSentences(text) {
  const byLines = text
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:\d+[.)]\s*|[-*•—]\s*)/, '').trim())
    .filter((l) => l.length > 2);
  if (byLines.length >= 3) return byLines;

  const bySentence = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^\s*(?:\d+[.)]\s*|[-*•—]\s*)/, '').trim())
    .filter((s) => s.length > 3);
  if (bySentence.length >= 3) return bySentence;

  const byComma = text
    .split(/[;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  return byComma.length >= 3 ? byComma : bySentence;
}

function shortWords(str, maxWords = 5) {
  return stripBrackets(str).split(/\s+/).filter(Boolean).slice(0, maxWords).join(' ');
}

function localEditIfCommand(prompt, currentProject) {
  const scenes = Array.isArray(currentProject?.scenes) ? currentProject.scenes.map((s) => ({ ...s, data: { ...(s.data || {}) } })) : [];
  if (!scenes.length) return null;

  const p = prompt.trim();
  const isEditIntent =
    /^(?:поменяй|измени|замени|удали|убери|добавь|вставь|сделай|перекрась|ускорь|замедль|поставь|помести|перенеси|покажи|поверни|переключи|обнови|сократи|удлини|переименуй|перепиши|включи|выключи|отключи|установи|подгони|возьми|нарисуй|порисуй|объясни|change|edit|remove|delete|add|switch|make|update|faster|slower|draw|place|put|move)/i.test(
      p
    ) ||
    /(?:сцен[уыеаой]|слайд|водян|субтитр|подпис|формат|стиль|тем[уа]|стикмен|цвет|палитр|фон\s+слов|длин[ау]|секунд|сек\b|мел|доск[аеуи]|указк|фото|картинк|изображ|новогод|виджет)/i.test(p);

  const isDurationCommand =
    /(?:всего|общ(?:ая|ую)\s+длин[ау]|длин[ау]\s+видео|ролик\s+на|видео\s+на|итого|подогнать\s+под)\s+\d+|(?:все\s+сцены|кажд(?:ую|ая)\s+сцен[уа])\s+(?:по|на)\s+\d+/i.test(p);

  // If user asks to create a whole new video from scratch, don't intercept as edit
  if (
    !isDurationCommand &&
    /^(?:создай|сгенерируй|придумай|сделай\s+(?:новое\s+)?(?:видео|ролик|рилс|шортс|\d+\s+сцен))/i.test(p) &&
    !/стиль|светл|т[её]мн|изумруд|синий|индиго|9:16|16:9|1:1|короче|длиннее|ускор|замедл/.test(p)
  ) {
    return null;
  }

  // Also treat explicit full "make video about X" as creation
  if (/(?:про|на тему|о том|about)\s+\S+/i.test(p) && /(?:видео|ролик|рилс|шортс|\d+\s*сцен)/i.test(p)) {
    return null;
  }

  if (!isEditIntent) return null;

  const patch = {};
  const changes = [];
  let touchedScenes = false;

  const detectedStyle = detectStyleFromPrompt(p);
  if (detectedStyle && /стиль|тем[уа]|фон|цвет|палитр|светл|т[её]мн|изумруд|синий|индиго|закат/i.test(p)) {
    patch.stylePreset = detectedStyle;
    const names = {
      'emerald-dark': 'Тёмный изумруд',
      'editorial-light': 'Светлый editorial',
      'indigo-dark': 'Тёмный индиго',
      'sunset-dark': 'Тёмный закат',
      'new-year': '🎄 Новогодний (Новое!)',
    };
    changes.push(`Стиль → «${names[detectedStyle]}»`);
  }

  const detectedAspect = detectAspectFromPrompt(p);
  if (detectedAspect) {
    patch.aspect = detectedAspect;
    changes.push(`Формат → ${detectedAspect}`);
  }

  if (/субтитр|подпис|караоке|captions/i.test(p)) {
    if (/убери|выключи|отключи|скрой|без|off|hide/i.test(p)) {
      patch.showCaptions = false;
      changes.push('Караоке-субтитры выключены');
    } else if (/включи|покажи|добавь|верни|on|show/i.test(p)) {
      patch.showCaptions = true;
      changes.push('Караоке-субтитры включены');
    }
  }

  const wmMatch = p.match(/@[a-zA-Z0-9_.\-]+/);
  if (wmMatch) {
    patch.watermark = wmMatch[0];
    changes.push(`Водяной знак → ${wmMatch[0]}`);
  }

  const bgWordMatch = p.match(/фон\s+слов[оа]?\s+[«"']?([A-Za-zА-Яа-яЁё0-9]+)[»"']?/i);
  if (bgWordMatch) {
    patch.bgWatermark = bgWordMatch[1].toUpperCase();
    changes.push(`Фоновое слово → ${patch.bgWatermark}`);
  }

  if (/со\s+стикменом|режим\s+ведущ|показывающ/i.test(p)) {
    patch.videoType = 'presenter';
    changes.push('Режим → «Показывающийся» (стикмен)');
  } else if (/объяснительн|блочн(?:ый|ое|ую)|без\s+стикмена/i.test(p)) {
    patch.videoType = 'explainer';
    changes.push('Режим → «Объяснительный» (блоки)');
  }

  if (/ускор|динамичн|быстр|короче|faster/i.test(p)) {
    scenes.forEach((s) => {
      s.duration = Math.max(1.2, Math.round((s.duration - 0.6) * 2) / 2);
    });
    touchedScenes = true;
    changes.push('Темп ускорен (длительность сцен уменьшена)');
  } else if (/замедл|спокойн|медлен|длинн|slower/i.test(p)) {
    scenes.forEach((s) => {
      s.duration = Math.min(20.0, Math.round((s.duration + 0.8) * 2) / 2);
    });
    touchedScenes = true;
    changes.push('Темп замедлен (длительность сцен увеличена)');
  }

  // Fit total video duration: "видео на 30 секунд" / "общая длина 15 сек" / "всего 25с"
  const totalDurMatch = p.match(/(?:всего|общ(?:ая|ую)\s+длин[ау]|длин[ау]\s+видео|ролик\s+на|видео\s+на|итого|подогнать\s+под)\s+(\d+(?:[.,]\d+)?)\s*(?:секунд[уыа]?|сек|с|s)(?![a-zа-яё])/i);
  const eachDurMatch = p.match(/(?:все\s+сцены|кажд(?:ую|ая)\s+сцен[уа])\s+(?:по|на)\s+(\d+(?:[.,]\d+)?)\s*(?:секунд[уыа]?|сек|с|s)(?![a-zа-яё])/i);
  if (eachDurMatch) {
    const dEach = clamp(eachDurMatch[1].replace(',', '.'), 0.5, 60, 3.5);
    scenes.forEach((s) => (s.duration = Math.round(dEach * 10) / 10));
    touchedScenes = true;
    changes.push(`Все сцены → по ${dEach.toFixed(1)}с`);
  } else if (totalDurMatch) {
    const targetTotal = clamp(totalDurMatch[1].replace(',', '.'), scenes.length * 0.5, 300, 20);
    const hasOutro = currentProject?.watermarkMode === 'end' || currentProject?.watermarkMode === 'both';
    const outroDur = hasOutro ? clamp(currentProject?.outroDuration, 1.2, 8, 2.8) : 0;
    const avail = Math.max(scenes.length * 0.5, targetTotal - outroDur);
    const curSum = scenes.reduce((a, s) => a + Math.max(0.5, Number(s.duration) || 3.5), 0) || scenes.length;
    let acc = 0;
    scenes.forEach((s, k) => {
      if (k < scenes.length - 1) {
        s.duration = Math.max(0.5, Math.round(((Math.max(0.5, Number(s.duration) || 3.5) / curSum) * avail) * 10) / 10);
        acc += s.duration;
      } else {
        s.duration = Math.max(0.5, Math.round((avail - acc) * 10) / 10);
      }
    });
    touchedScenes = true;
    changes.push(`Все сцены подогнаны под ${targetTotal.toFixed(1)}с`);
  }

  const idx = parseRuSceneIndex(p, scenes.length);

  // Delete scene
  if (/удали|убери|delete|remove/i.test(p) && idx >= 0 && scenes.length > 1) {
    const removed = scenes.splice(idx, 1)[0];
    touchedScenes = true;
    changes.push(`Удалена сцена ${idx + 1} («${stripBrackets(removed.title)}»)`);
  }
  // Add scene
  else if (/добав|встав|add/i.test(p) && /сцен|слайд|блок|график|датчик|сч[её]тчик|переключат|чеклист|шаг|чат|схем|формул/i.test(p)) {
    const newType = detectSceneTypeFromPrompt(p) || 'card';
    const quoted = p.match(/[«"']([^«»"']{2,80})[»"']/);
    const num = parseRuNumber(p);
    const afterTopic = p
      .replace(/.*?(?:добав[ь]?|встав[ь]?|add)\s+(?:новую\s+)?(?:сцен[уы]?|слайд|блок)?\s*(?:с|про|о|типа)?\s*/i, '')
      .trim();
    const titleText = quoted ? quoted[1] : afterTopic.slice(0, 60) || 'Новый ключевой блок';
    const newScene = normalizeScene(
      {
        type: newType,
        kicker: newType.toUpperCase(),
        pill: 'Ключевой блок',
        title: highlightKeyPhrase(titleText),
        subtitle: 'Добавлено AI-агентом',
        duration: 3.6,
        stickmanPose: STICKMAN_POSES.explain,
        data:
          newType === 'gauge' && num
            ? { percent: clamp(num.numeric, 0, 100, 72), label: shortWords(titleText, 3) }
            : newType === 'metric' && num
            ? { value: num.value, unit: num.unit || '', numericTarget: num.numeric }
            : newType === 'chart' && num
            ? { badge: 'Рост', stat: num.full, points: [14, 22, 34, 48, 66, 84, 100] }
            : defaultDataForType(newType),
      },
      scenes.length,
      currentProject?.defaultStickman || '1'
    );
    scenes.push(newScene);
    touchedScenes = true;
    changes.push(`Добавлена сцена ${scenes.length} (тип: ${newType})`);
  }
  // Modify existing scene
  else if (idx >= 0) {
    const sc = scenes[idx];
    const newType = detectSceneTypeFromPrompt(p);
    const strippedForNum = p
      .replace(/(?:сцен[уыеаой]|слайд|#)\s*\d+|\d+\s*[-–]?\s*(?:ю|я|ей|ой|й)?\s*(?:сцен|слайд)/gi, '')
      .replace(/\d+(?:[.,]\d+)?\s*(?:секунд[уыа]?|сек|с|s)(?![a-zа-яё])/gi, '');
    const num = parseRuNumber(strippedForNum);
    const quoted = p.match(/[«"']([^«»"']{2,90})[»"']/);

    if (newType && newType !== sc.type) {
      sc.type = newType;
      sc.data = defaultDataForType(newType);
      if (newType === 'chart') {
        sc.narration = `${stripBrackets(sc.title)}. На дистанции это даёт сильный рост.`;
      } else if (newType === 'chalkboard') {
        sc.stickmanAction = 'chalk';
        sc.narration = `${stripBrackets(sc.title)}. Смотри, я сейчас нарисую это прямо на доске.`;
      } else if (newType === 'metric') {
        sc.narration = `${stripBrackets(sc.title)}. Ключевая цифра блока.`;
      } else if (newType === 'toggle') {
        sc.narration = `Переключаем фокус: ${sc.data.rightLabel}.`;
      }
      changes.push(`Сцена ${idx + 1}: тип → ${newType}`);
      touchedScenes = true;
    }
    if (num) {
      if (sc.type === 'gauge') {
        sc.data.percent = clamp(num.numeric, 0, 100, sc.data.percent);
        sc.narration = `${stripBrackets(sc.title)}: всего ${sc.data.percent} процентов.`;
        changes.push(`Сцена ${idx + 1}: значение датчика → ${sc.data.percent}%`);
        touchedScenes = true;
      } else if (sc.type === 'chart') {
        sc.data.stat = num.full.startsWith('+') || num.full.startsWith('-') ? num.full : `+${num.full}`;
        sc.narration = `${stripBrackets(sc.title)} — рост на ${sc.data.stat}.`;
        changes.push(`Сцена ${idx + 1}: показатель графика → ${sc.data.stat}`);
        touchedScenes = true;
      } else if (sc.type === 'metric') {
        sc.data.value = num.value;
        sc.data.unit = num.unit || sc.data.unit || '';
        sc.data.numericTarget = num.numeric;
        sc.narration = `${sc.data.value} ${sc.data.unit} — ${stripBrackets(sc.title)}`.trim();
        changes.push(`Сцена ${idx + 1}: цифра → ${sc.data.value} ${sc.data.unit}`.trim());
        touchedScenes = true;
      }
    }
    if (quoted) {
      sc.title = highlightKeyPhrase(quoted[1]);
      sc.narration = `${quoted[1]}${sc.subtitle ? '. ' + sc.subtitle : ''}`;
      changes.push(`Сцена ${idx + 1}: заголовок → «${quoted[1]}»`);
      touchedScenes = true;
    }
    if (/возьм[ие]т?\s+мел|мелом|нарисуй|на\s+доске/i.test(p)) {
      sc.stickmanAction = 'chalk';
      changes.push(`Сцена ${idx + 1}: действие стикмена → рисует мелом`);
      touchedScenes = true;
    } else if (/указк/i.test(p)) {
      sc.stickmanAction = 'pointer';
      changes.push(`Сцена ${idx + 1}: действие стикмена → с указкой`);
      touchedScenes = true;
    } else if (/помаши|приветству/i.test(p)) {
      sc.stickmanAction = 'wave';
      changes.push(`Сцена ${idx + 1}: действие стикмена → машет`);
      touchedScenes = true;
    }
    const poseMatch = p.match(/поз[уае]?\s*(\d)/i);
    if (poseMatch) {
      sc.stickmanPose = safePose(poseMatch[1], sc.stickmanPose);
      changes.push(`Сцена ${idx + 1}: поза стикмена → ${sc.stickmanPose}`);
      touchedScenes = true;
    }
    const durMatch = p.match(/(\d+(?:[.,]\d+)?)\s*(?:секунд[уыа]?|сек|с|s)(?![a-zа-яё])/i);
    if (durMatch) {
      sc.duration = clamp(durMatch[1].replace(',', '.'), 0.5, 60, sc.duration);
      changes.push(`Сцена ${idx + 1}: длительность → ${sc.duration}с`);
      touchedScenes = true;
    }
  }

  // AI Photo Overlay placement commands:
  // e.g. "поставь фото на 3 секунду справа", "покажи картинку с 2 по 5с в левом верхнем углу", "убери фото"
  if (/фото|картинк|изображ|скрин|photo|image/i.test(p)) {
    const mediaList = Array.isArray(currentProject?.media) ? currentProject.media : [];
    const curOverlays = Array.isArray(currentProject?.overlays) ? currentProject.overlays.map((o) => ({ ...o })) : [];

    if (/удали|убери|скрой|delete|remove/i.test(p)) {
      patch.overlays = [];
      changes.push('Убрал фото с видео');
    } else if (mediaList.length > 0) {
      // Pick photo by number ("фото 2"), filename substring, or latest uploaded
      let picked = mediaList[mediaList.length - 1];
      const mIdx = p.match(/(?:фото|картинк[уи]|изображен[иея])\s*#?\s*(\d+)/i);
      if (mIdx) {
        const k = parseInt(mIdx[1], 10) - 1;
        if (k >= 0 && k < mediaList.length) picked = mediaList[k];
      } else {
        const byName = mediaList.find((m) => m.name && p.toLowerCase().includes(m.name.toLowerCase()));
        if (byName) picked = byName;
      }

      // Time range: "с 2 по 5 сек" / "с 2 до 6с" / "на 3 секунду"
      let startTime = 1.0;
      let endTime = 4.5;
      const rangeM = p.match(/с\s+(\d+(?:[.,]\d+)?)\s*(?:по|до|-|–)\s*(\d+(?:[.,]\d+)?)\s*(?:секунд[уыа]?|сек|с|s)?/i);
      const atM = p.match(/(?:на|в)\s+(\d+(?:[.,]\d+)?)\s*(?:[-–]?\s*(?:ю|й|ой|ей))?\s*(?:секунд[уыа]?|сек|с|s)(?![a-zа-яё])/i);
      if (rangeM) {
        startTime = Math.max(0, parseFloat(rangeM[1].replace(',', '.')));
        endTime = Math.max(startTime + 0.5, parseFloat(rangeM[2].replace(',', '.')));
      } else if (atM) {
        startTime = Math.max(0, parseFloat(atM[1].replace(',', '.')));
        endTime = startTime + 3.5;
      }

      // Position parsing (RU/EN)
      let x = 0.5;
      let y = 0.5;
      let posLabel = 'по центру';
      const isLeft = /слева|лев(?:ый|ом|ую|ое|ая)|left/i.test(p);
      const isRight = /справа|прав(?:ый|ом|ую|ое|ая)|right/i.test(p);
      const isTop = /сверх|верх|top/i.test(p);
      const isBottom = /сниз|низ|bottom/i.test(p);
      if (isLeft && isTop) { x = 0.24; y = 0.26; posLabel = 'сверху слева'; }
      else if (isRight && isTop) { x = 0.76; y = 0.26; posLabel = 'сверху справа'; }
      else if (isLeft && isBottom) { x = 0.24; y = 0.70; posLabel = 'снизу слева'; }
      else if (isRight && isBottom) { x = 0.76; y = 0.70; posLabel = 'снизу справа'; }
      else if (isLeft) { x = 0.24; y = 0.48; posLabel = 'слева'; }
      else if (isRight) { x = 0.76; y = 0.48; posLabel = 'справа'; }
      else if (isTop) { x = 0.5; y = 0.24; posLabel = 'сверху'; }
      else if (isBottom) { x = 0.5; y = 0.72; posLabel = 'снизу'; }

      // Size parsing
      let width = 0.38;
      if (/огромн|весь\s+экран|больш(?:ое|ая|им|ой)|крупн/i.test(p)) width = 0.58;
      else if (/мален|мелк|мини|небольш/i.test(p)) width = 0.24;

      const existingIdx = curOverlays.findIndex((o) => o.mediaId === picked.id && /перенес|сдвин|перемести|поправ/i.test(p));
      const newOv = {
        id: existingIdx >= 0 ? curOverlays[existingIdx].id : `ov-${Date.now().toString(36)}`,
        mediaId: picked.id,
        url: picked.url,
        name: picked.name,
        startTime: Math.round(startTime * 10) / 10,
        endTime: Math.round(endTime * 10) / 10,
        x,
        y,
        width,
        rotation: 0,
        rounded: true,
        border: true,
        animation: 'pop',
      };
      if (existingIdx >= 0) curOverlays[existingIdx] = newOv;
      else curOverlays.push(newOv);

      patch.overlays = curOverlays;
      changes.push(`Фото «${picked.name}» → ${newOv.startTime}–${newOv.endTime}с, ${posLabel}`);
    } else {
      return {
        ok: true,
        mode: 'local',
        provider: 'local-director',
        message: 'Сначала загрузите фото во вкладке «Проект и звук» → «🖼 Фото на видео», а потом напишите, например: «поставь фото на 3 секунду справа»!',
        actions: ['Нужно загрузить фото'],
        projectPatch: {},
        scenes: null,
      };
    }
  }

  // If user asks for chalk/drawing scene directly
  if (/мел(?:ом)?|доск[аеуи]|нарисуй|объясняй\s+у\s+доски/i.test(p) && scenes.length) {
    const sc = scenes[0];
    if (sc.type !== 'chalkboard') {
      sc.type = 'chalkboard';
      sc.data = defaultDataForType('chalkboard');
    }
    sc.stickmanAction = 'chalk';
    patch.videoType = 'presenter';
    touchedScenes = true;
    changes.push('Добавлен режим «доска с мелом» (стикмен рисует и объясняет)');
  }

  if (!changes.length) return null;

  return {
    ok: true,
    mode: 'local',
    provider: 'local-director',
    message: `Готово! Внёс изменения: ${changes.join('; ')}.`,
    actions: changes,
    projectPatch: patch,
    scenes: touchedScenes ? scenes : null,
  };
}

function generateLocalStoryboard(prompt, currentProject) {
  const cleanPrompt = String(prompt || '').trim();
  const detectedStyle = detectStyleFromPrompt(cleanPrompt);
  const detectedAspect = detectAspectFromPrompt(cleanPrompt);
  const wantsPresenter = /со\s+стикменом|показывающ|ведущ/i.test(cleanPrompt);
  const videoType = wantsPresenter ? 'presenter' : currentProject?.videoType || 'explainer';
  const defaultStickman = safePose(currentProject?.defaultStickman, '1');

  const countMatch = cleanPrompt.match(/(\d+)\s*(?:сцен|слайд|блок|scene)/i);
  const requestedCount = countMatch ? clamp(countMatch[1], 3, 10, 6) : 6;

  const topic = extractCleanTopic(cleanPrompt) || cleanPrompt || 'Запуск вашего проекта';
  const bgWatermark = pickBgWord(topic);
  const num = parseRuNumber(topic);
  const pieces = splitBulletsOrSentences(topic);

  const patch = { bgWatermark };
  if (detectedStyle) patch.stylePreset = detectedStyle;
  if (detectedAspect) patch.aspect = detectedAspect;
  if (wantsPresenter) patch.videoType = 'presenter';
  const wmMatch = cleanPrompt.match(/@[a-zA-Z0-9_.\-]+/);
  if (wmMatch) patch.watermark = wmMatch[0];

  const scenes = [];

  // Mode A: User pasted a multi-sentence script or list (3+ items)
  if (pieces.length >= 3) {
    pieces.slice(0, 10).forEach((line, i) => {
      const localNum = parseRuNumber(line);
      const isFirst = i === 0;
      const isLast = i === Math.min(pieces.length, 10) - 1;
      const parts = line.split(/\s+[—–:]\s+/);
      const rawTitle = parts.length > 1 ? parts[0] : shortWords(line, 6);
      const rawSub = parts.length > 1 ? parts.slice(1).join(' — ') : line.split(/\s+/).slice(6).join(' ');

      let type = 'card';
      let data = {};
      let pose = STICKMAN_POSES.explain;

      if (isFirst) {
        type = 'hero';
        pose = STICKMAN_POSES.greet;
      } else if (/клиент|сообщен|пиш[еу]т|вопрос/i.test(line)) {
        type = 'chat';
        data = {
          avatar: 'TG',
          sender: 'Живой клиент',
          role: 'Подписчик',
          time: 'Сейчас',
          message: line.slice(0, 96),
          tag: 'Запрос',
          status: 'Актуально',
        };
        pose = STICKMAN_POSES.pointRight;
      } else if (/вместо|не\s+[^,]+,?\s+а\s+/i.test(line)) {
        type = 'toggle';
        pose = STICKMAN_POSES.pointRight;
        const mSwitch =
          line.match(/вместо\s+([^,—–\s]+)(?:\s+\S+)?\s+(?:нужен|нужна|нужны|лучше|выбирай|делай|бери|—|-)\s+([^,.!?]+)/i) ||
          line.match(/вместо\s+([^,—–]+)[,—–]\s*(.+)/i) ||
          line.match(/не\s+([^,—–]+),\s*а\s+(.+)/i);
        const lLbl = mSwitch ? shortWords(mSwitch[1], 2) : 'Хаос';
        const rLbl = mSwitch ? shortWords(mSwitch[2], 2) : 'Система';
        data = {
          leftLabel: lLbl.charAt(0).toUpperCase() + lLbl.slice(1),
          rightLabel: rLbl.charAt(0).toUpperCase() + rLbl.slice(1),
          activeRight: true,
          badge: rLbl.charAt(0).toUpperCase() + rLbl.slice(1),
          caption: rawSub || line.slice(0, 56),
        };
      } else if (localNum && /%/.test(localNum.unit)) {
        if (localNum.numeric <= 50 && !localNum.full.startsWith('+')) {
          type = 'gauge';
          data = { percent: clamp(localNum.numeric, 0, 100, 20), label: shortWords(rawTitle, 3) };
          pose = STICKMAN_POSES.think;
        } else {
          type = 'chart';
          data = {
            badge: 'Динамика',
            stat: localNum.full.startsWith('+') ? localNum.full : `+${localNum.full}`,
            points: [12, 18, 28, 42, 60, 82, 100],
          };
          pose = STICKMAN_POSES.waveUp;
        }
      } else if (localNum) {
        type = 'metric';
        data = {
          value: localNum.value,
          unit: localNum.unit || '',
          numericTarget: localNum.numeric,
        };
        pose = STICKMAN_POSES.present;
      } else if (isLast) {
        type = 'equation';
        pose = STICKMAN_POSES.celebrate;
        data = {
          leftTag: 'Шаг',
          leftValue: shortWords(pieces[0], 2) || 'Старт',
          rightTag: 'Система',
          rightValue: shortWords(pieces[1], 2) || 'Фокус',
          resultTag: 'ИТОГ',
          resultValue: shortWords(rawTitle, 3) || 'Результат',
        };
      } else if (i === 2) {
        type = 'steps';
        const subItems = line.split(/,\s+/).filter((x) => x.length > 2);
        data = {
          items:
            subItems.length >= 2
              ? subItems.slice(0, 3).map((s, k) => ({ num: `0${k + 1}`, title: shortWords(s, 3), desc: '' }))
              : [
                  { num: '01', title: shortWords(rawTitle, 3), desc: 'Фундамент' },
                  { num: '02', title: 'Внедрение', desc: 'Регулярный ритм' },
                  { num: '03', title: 'Результат', desc: 'Измеримый рост' },
                ],
          activeIndex: 1,
        };
        pose = STICKMAN_POSES.explain;
      } else {
        pose = i % 2 === 0 ? STICKMAN_POSES.pointRight : STICKMAN_POSES.think;
      }

      scenes.push(
        normalizeScene(
          {
            type,
            kicker: isFirst ? 'СТАРТ' : isLast ? 'ИТОГ' : `ШАГ 0${i + 1}`,
            pill: isFirst ? 'Главная мысль' : isLast ? 'Действуй сейчас' : 'Разбор',
            title: highlightKeyPhrase(rawTitle),
            subtitle: rawSub || (isFirst ? 'Разбираем по шагам без воды' : ''),
            narration: line,
            duration: type === 'steps' || type === 'equation' ? 4.2 : 3.5,
            animation: i % 2 === 0 ? 'zoom-in' : 'slide-up',
            stickmanPose: pose,
            stickmanTalkPose: STICKMAN_POSES.explain,
            data,
          },
          i,
          defaultStickman
        )
      );
    });
  } else {
    // Mode B: Rich viral explainer template built around the user's topic
    const topicTitle = shortWords(topic, 6);
    const topicLead = topic.length > 68 ? topic.slice(0, 68) + '…' : topic;
    const isMoney = /деньг|продаж|доход|бизнес|клиент|зараб|рубл|чек/i.test(topic);
    const isHealth = /спорт|трениров|похуд|здоров|сон|бег|фитнес/i.test(topic);
    const isTech = /ии|ai|нейро|бот|код|приложен|сайт|стартап|агент/i.test(topic);

    const metricObj = num
      ? { value: num.value, unit: num.unit || '', numericTarget: num.numeric }
      : isMoney
      ? { value: '100', unit: 'чел', numericTarget: 100 }
      : isTech
      ? { value: '10x', unit: 'быстрее', numericTarget: 10 }
      : { value: '3x', unit: '/ нед', numericTarget: 3 };

    const allArc = [
      {
        type: 'hero',
        kicker: 'ГЛАВНЫЙ ХУК',
        pill: 'Важный разбор',
        title: highlightKeyPhrase(topicTitle),
        subtitle: `Почему это решает результат: ${topicLead}`,
        narration: `${topicTitle}. Вот как это работает на самом деле.`,
        duration: 3.6,
        stickmanPose: STICKMAN_POSES.greet,
        animation: 'zoom-in',
        data: { showBar: true },
      },
      {
        type: 'gauge',
        kicker: 'ЛОВУШКА СТАРТА',
        pill: 'Типичная ошибка',
        title: isMoney ? 'Большинство ждут идеальный момент' : 'Рывок без системы быстро сгорает',
        subtitle: 'Хаотичные действия съедают силы и время',
        narration: 'Большинство выгорают за две недели, потому что действуют на рывке без понятной системы.',
        duration: 3.6,
        stickmanPose: STICKMAN_POSES.think,
        animation: 'slide-up',
        data: { percent: 17, label: 'Устойчивость без системы' },
      },
      {
        type: 'toggle',
        kicker: 'СМЕНА ФОКУСА',
        pill: 'Главный сдвиг',
        title: `Как выстроить «${shortWords(topic, 3)}»`,
        subtitle: 'Переключаем фокус на системное действие',
        narration: 'Вместо хаоса и ожидания переключаемся на чёткий процесс и конкретный результат.',
        duration: 3.8,
        stickmanPose: STICKMAN_POSES.pointRight,
        animation: 'blur-pop',
        data: {
          leftLabel: 'Просто ждать',
          rightLabel: isMoney ? 'Продавать' : 'Система',
          activeRight: true,
          badge: isMoney ? 'Продавать' : 'Система',
          caption: 'Результат с первых шагов',
        },
      },
      {
        type: 'metric',
        kicker: 'ЦИФРА ДНЯ',
        pill: 'Реальный минимум',
        title: isMoney ? 'Достаточно для первых продаж' : 'Минимум для мощного старта',
        subtitle: `Начни с малого в теме «${shortWords(topic, 3)}»`,
        narration: `Даже ${metricObj.value} ${metricObj.unit} уже достаточно, чтобы увидеть первые сильные результаты.`,
        duration: 3.5,
        stickmanPose: STICKMAN_POSES.present,
        animation: 'zoom-in',
        data: metricObj,
      },
      {
        type: 'steps',
        kicker: 'ПЛАН НА 3 ШАГА',
        pill: 'Рабочая схема',
        title: 'Что делать прямо сегодня',
        subtitle: 'Пошаговый маршрут без лишней теории',
        narration: 'Первое — убрать лишнее. Второе — показать процесс. Третье — зафиксировать результат.',
        duration: 4.3,
        stickmanPose: STICKMAN_POSES.explain,
        animation: 'slide-up',
        data: {
          items: [
            { num: '01', title: isTech ? 'Сформулируй задачу' : 'Конкретная боль', desc: 'Решай одну понятную цель' },
            { num: '02', title: isHealth ? 'Держи ритм' : 'Рабочий процесс', desc: 'Прозрачные шаги без пафоса' },
            { num: '03', title: 'Итог и цифры', desc: 'Фиксируй измеримый прогресс' },
          ],
          activeIndex: 1,
        },
      },
      {
        type: 'chart',
        kicker: 'СИЛА ДИСТАНЦИИ',
        pill: 'Эффект накопления',
        title: 'Рост на длинном отрезке',
        subtitle: 'Решает регулярность, а не один героический день',
        narration: 'На дистанции эффект складывается и даёт кратный рост показателей.',
        duration: 3.9,
        stickmanPose: STICKMAN_POSES.waveUp,
        animation: 'slide-up',
        data: {
          badge: 'В долгую',
          stat: num && /%/.test(num.unit) ? num.full : '+320%',
          points: [12, 17, 25, 36, 54, 77, 100],
        },
      },
      {
        type: 'chat',
        kicker: 'РЕАЛЬНЫЙ СПРОС',
        pill: 'Живой отклик',
        title: 'Когда всё собрано в систему',
        subtitle: 'Обратная связь не заставит себя ждать',
        narration: 'Именно в этот момент приходят живые люди с конкретными вопросами.',
        duration: 3.8,
        stickmanPose: STICKMAN_POSES.pointRight,
        animation: 'blur-pop',
        data: {
          avatar: 'TG',
          sender: isTech ? 'Новый юзер' : 'Живой клиент',
          role: 'Подписчик из ленты',
          time: 'Сейчас',
          message: `Круто разобрали «${shortWords(topic, 3)}»! Как можно начать?`,
          tag: 'Целевой лид',
          status: 'Готов действовать',
        },
      },
      {
        type: 'diagram',
        kicker: 'СТРУКТУРА',
        pill: 'Вся система',
        title: 'Три опоры результата',
        subtitle: 'Держи фокус на главном',
        narration: 'Всё строится на трёх простых элементах: аудитория, сильный оффер и понятный вход.',
        duration: 4.0,
        stickmanPose: STICKMAN_POSES.explain,
        animation: 'zoom-in',
        data: {
          rootTag: 'ОСНОВА',
          rootTitle: shortWords(topic, 2) || 'Система',
          children: [
            { tag: 'КТО', title: 'Своя ниша' },
            { tag: 'СМЫСЛ', title: 'Главная выгода' },
            { tag: 'ВХОД', title: 'Первый шаг' },
          ],
          activeChild: 1,
        },
      },
      {
        type: 'equation',
        kicker: 'ИТОГОВАЯ ФОРМУЛА',
        pill: 'Сохраняй',
        title: 'Главная формула успеха',
        subtitle: 'Внедряй с первого дня',
        narration: 'Регулярные действия плюс живые доказательства дают стабильный результат.',
        duration: 3.8,
        stickmanPose: STICKMAN_POSES.celebrate,
        animation: 'zoom-in',
        data: {
          leftTag: 'Действия',
          leftValue: 'Система',
          rightTag: 'Пруфы',
          rightValue: 'Кейсы',
          resultTag: 'РЕЗУЛЬТАТ',
          resultValue: isMoney ? 'Деньги и рост' : 'Сильный результат',
        },
      },
    ];

    // Always include hero (0) and equation (last), pick balanced middle scenes to match requestedCount
    const picks = [allArc[0]];
    const middlePool = allArc.slice(1, allArc.length - 1);
    const needMiddle = Math.max(1, requestedCount - 2);
    for (let i = 0; i < needMiddle; i++) {
      picks.push(middlePool[i % middlePool.length]);
    }
    picks.push(allArc[allArc.length - 1]);

    picks.forEach((raw, i) => {
      scenes.push(normalizeScene(raw, i, defaultStickman));
    });
  }

  return {
    ok: true,
    mode: 'local',
    provider: 'local-director',
    message: `Собрал ролик из ${scenes.length} сцен по теме «${shortWords(topic, 5)}»! Использую встроенного режиссёра (работает без API). Можешь написать: «сделай светлый стиль», «поменяй 2 сцену на график +450%», «добавь сцену с чеклистом» или подключить Gemini / OpenAI / Ollama в «⚙ AI».`,
    actions: scenes.map((s, i) => `${i + 1}. ${s.type}: ${stripBrackets(s.title)}`),
    projectPatch: patch,
    scenes,
  };
}

/* ================================================================
   REAL LLM PROVIDERS (Gemini / OpenAI-compatible / Ollama)
   ================================================================ */

const LLM_SYSTEM_PROMPT = `Ты — профессиональный моушн-дизайнер и режиссёр коротких вирусных видео (Reels / Shorts / TikTok / YouTube) внутри приложения Motion Studio.
Твоя задача: по запросу пользователя либо создать новый сценарий (раскадровку из 4–8 сцен), либо точечно отредактировать текущий проект.

ВСЕГДА отвечай СТРОГО одним валидным JSON-объектом (без markdown-обёрток, без комментариев):
{
  "message": "Короткий дружелюбный ответ пользователю по-русски: что ты сделал или изменил",
  "projectPatch": {
    "stylePreset": "emerald-dark" | "editorial-light" | "indigo-dark" | "sunset-dark" | "new-year", // опционально
    "aspect": "9:16" | "16:9" | "1:1", // опционально
    "videoType": "explainer" | "presenter", // опционально
    "bgWatermark": "GROWTH", // опционально, одно слово UPPERCASE латиницей для фона
    "watermark": "@handle", // опционально
    "showCaptions": true // опционально
  },
  "scenes": [ ...массив ВСЕХ сцен проекта... ]
}

Доступные типы сцен (type) и структура поля data:
1. "hero" — главный хук: data: { "showBar": true }
2. "card" — карточка-тезис: data: { "rightLabel": "Логика алгоритмов" }
3. "metric" — огромная анимированная цифра: data: { "value": "100", "unit": "чел", "numericTarget": 100 }
4. "chart" — график роста: data: { "badge": "В долгую", "stat": "+320%", "points": [12, 18, 28, 42, 60, 80, 100] }
5. "gauge" — спидометр/датчик %: data: { "percent": 17, "label": "Устойчивость" }
6. "toggle" — переключатель: data: { "leftLabel": "Ждать", "rightLabel": "Продавать", "activeRight": true, "badge": "Продавать", "caption": "Результат сразу" }
7. "steps" — нумерованные шаги (2-3 шт): data: { "items": [{"num":"01","title":"...","desc":"..."}], "activeIndex": 1 }
8. "chat" — сообщение клиента: data: { "avatar": "TG", "sender": "Клиент", "role": "Подписчик", "time": "Сейчас", "message": "...", "tag": "Лид", "status": "Готов платить" }
9. "diagram" — схема с 3 ветками: data: { "rootTag": "ДЕНЬ 1", "rootTitle": "Витрина", "children": [{"tag":"КТО","title":"Ниша"},{"tag":"ОФФЕР","title":"Боль"},{"tag":"ВХОД","title":"Контакт"}], "activeChild": 1 }
10. "equation" — формула A + B = C: data: { "leftTag": "Оплата", "leftValue": "Живые ₽", "rightTag": "Пруфы", "rightValue": "Кейсы", "resultTag": "ИТОГ", "resultValue": "Доверие" }
11. "chalkboard" — школьная доска, где стикмен берёт мел, рисует схему и объясняет: data: { "sketch": "growth"|"bulb"|"rocket"|"steps"|"target"|"flow"|"heart"|"custom", "chalkColor": "#f8fafc", "accentChalk": "#7ef9b4", "note": "Короткая заметка мелом", "highlightText": "+320%" }
12. "vs" — баттл двух подходов: data: { "leftTitle": "...", "leftSub": "...", "rightTitle": "...", "rightSub": "...", "winner": "left"|"right" }
13. "before-after" — до/после: data: { "beforeLabel": "ДО", "beforeText": "...", "afterLabel": "ПОСЛЕ", "afterText": "..." }
14. "quote" — цитата: data: { "quote": "...", "author": "...", "role": "..." }
15. "timeline" — таймлайн (3–4 пункта): data: { "items": [{"tag":"ДЕНЬ 1","title":"..."}] }
16. "progress" — прогресс-бары: data: { "bars": [{"label":"...","value":85}] }
17. "donut" — круговая диаграмма: data: { "percent": 74, "centerLabel": "доля", "segments": [{"label":"...","value":74},{"label":"...","value":26}] }
18. "bars" — столбчатый график: data: { "items": [{"label":"Пн","value":40}], "unit": "%" }
19. "funnel" — воронка конверсии: data: { "stages": [{"label":"...","value":"10 000","ratio":1}] }
20. "podium" — пьедестал топ-3: data: { "first": "...", "second": "...", "third": "..." }
21. "pros-cons" — плюсы/минусы: data: { "pros": ["..."], "cons": ["..."] }
22. "myth-fact" — миф/правда: data: { "myth": "...", "fact": "..." }
23. "rating" — отзыв 5★: data: { "stars": 5, "reviewer": "...", "role": "...", "text": "..." }
24. "pricing" — цена/оффер: data: { "oldPrice": "9 900 ₽", "newPrice": "2 990 ₽", "badge": "-70%", "features": ["..."] }
25. "alert" — важно/ошибка: data: { "badge": "ОШИБКА №1", "tip": "..." }
26. "poll" — опрос: data: { "question": "...", "options": [{"label":"...","percent":72},{"label":"...","percent":28}] }
27. "checklist" — чек-лист ✓: data: { "items": ["..."] }
28. "notification" — push-уведомление: data: { "app": "Motion Studio", "time": "сейчас", "head": "...", "body": "..." }
29. "kpi-grid" — сетка 2x2 KPI: data: { "items": [{"label":"...","value":"+320%"}] }
30. "calendar" — календарь недели: data: { "month": "ПЛАН НА НЕДЕЛЮ", "activeDays": [0,2,4,6], "streak": "4 выпуска" }
31. "code" — код/терминал: data: { "file": "app.js", "lines": ["const x = 1;"] }
32. "phone" — экран смартфона: data: { "screenTag": "LIVE", "screenValue": "+1 240", "screenLabel": "...", "cta": "Открыть" }
33. "roadmap" — дорожная карта: data: { "steps": [{"num":"1","label":"..."}], "activeStep": 2 }
34. "cta" — призыв к действию: data: { "badge": "ФИНАЛ", "button": "Подписаться →", "hint": "..." }

Поля каждой сцены:
- "stickmanAction": "auto" | "talk" | "chalk" | "pointer" | "wave" | "think" | "celebrate" (используй "chalk" для доски с мелом!)
- "id": строка (уникальная)
- "type": один из 34 типов выше
- "duration": число от 2.5 до 6.0 (секунд)
- "kicker": короткий тег вверху справа (UPPERCASE, до 22 символов)
- "pill": короткий тег внутри блока (до 24 символов)
- "title": яркий заголовок (можно выделить 1-2 слова в квадратные скобки [вот так] — они подсветятся акцентом!)
- "subtitle": короткое пояснение (до 85 символов)
- "narration": естественная фраза озвучки для караоке-субтитров (1 предложение, 6–14 слов)
- "animation": "zoom-in" | "slide-up" | "fade-in" | "blur-pop"
- "stickmanPose": "1".."8" (1=спокойно, 2=указывает вправо, 3=рука вверх, 4=приветствие, 5=думает, 6=объясняет двумя руками, 7=празднует/итог, 8=презентует)
- "stickmanTalkPose": "1".."8"
- "data": объект по схеме типа выше

Чередуй РАЗНЫЕ типы сцен (минимум 4–5 разных типов в одном ролике!), пиши живо, ёмко и без воды!`;

function extractJsonObject(text) {
  const s = String(text || '').trim();
  try {
    return JSON.parse(s);
  } catch {}
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {}
  }
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first >= 0 && last > first) {
    return JSON.parse(s.slice(first, last + 1));
  }
  throw new Error('Модель вернула некорректный JSON');
}

function buildUserContext(prompt, currentProject, history = []) {
  const recent = history.slice(-6).map((m) => `${m.role === 'user' ? 'USER' : 'AGENT'}: ${m.text}`).join('\n');
  return `ТЕКУЩИЙ ПРОЕКТ:
${JSON.stringify({
  videoType: currentProject?.videoType || 'explainer',
  aspect: currentProject?.aspect || '9:16',
  stylePreset: currentProject?.stylePreset || 'emerald-dark',
  watermark: currentProject?.watermark || '@motion_studio',
  bgWatermark: currentProject?.bgWatermark || 'MOTION',
  scenes: currentProject?.scenes || [],
})}

${recent ? 'НЕДАВНИЙ ДИАЛОГ:\n' + recent + '\n\n' : ''}ЗАПРОС ПОЛЬЗОВАТЕЛЯ:
${prompt}`;
}

async function callGemini(prompt, currentProject, history, cfg) {
  const apiKey = cfg.apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error('Не указан Gemini API Key');
  const model = (cfg.model || 'gemini-2.5-flash').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: LLM_SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: buildUserContext(prompt, currentProject, history) }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || `Gemini API HTTP ${res.status}`);
  }
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { parsed: extractJsonObject(text), provider: `gemini:${model}` };
}

async function callOpenAICompatible(prompt, currentProject, history, cfg) {
  const baseUrl = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const apiKey = cfg.apiKey || process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY || '';
  const model = (cfg.model || 'gpt-4o-mini').trim();
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: LLM_SYSTEM_PROMPT },
        { role: 'user', content: buildUserContext(prompt, currentProject, history) },
      ],
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || `OpenAI-compatible HTTP ${res.status}`);
  }
  const text = json?.choices?.[0]?.message?.content || '';
  return { parsed: extractJsonObject(text), provider: `openai:${model}` };
}

async function callOllama(prompt, currentProject, history, cfg) {
  const baseUrl = (cfg.baseUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const model = (cfg.model || 'qwen2.5:7b').trim();
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      format: 'json',
      messages: [
        { role: 'system', content: LLM_SYSTEM_PROMPT },
        { role: 'user', content: buildUserContext(prompt, currentProject, history) },
      ],
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || `Ollama HTTP ${res.status}`);
  }
  const text = json?.message?.content || '';
  return { parsed: extractJsonObject(text), provider: `ollama:${model}` };
}

async function runAgent({ prompt, currentProject, history, config }) {
  const cfg = config || {};
  const provider = cfg.provider || 'local';
  const defaultStickman = safePose(currentProject?.defaultStickman, '1');

  if (provider === 'gemini' || provider === 'openai' || provider === 'ollama') {
    try {
      const result =
        provider === 'gemini'
          ? await callGemini(prompt, currentProject, history, cfg)
          : provider === 'openai'
          ? await callOpenAICompatible(prompt, currentProject, history, cfg)
          : await callOllama(prompt, currentProject, history, cfg);

      const parsed = result.parsed || {};
      const scenes =
        Array.isArray(parsed.scenes) && parsed.scenes.length
          ? parsed.scenes.slice(0, 12).map((s, i) => normalizeScene(s, i, defaultStickman))
          : null;
      const patch = {};
      if (parsed.projectPatch && typeof parsed.projectPatch === 'object') {
        const pp = parsed.projectPatch;
        if (STYLE_PRESETS.includes(pp.stylePreset)) patch.stylePreset = pp.stylePreset;
        if (ASPECTS.includes(pp.aspect)) patch.aspect = pp.aspect;
        if (pp.videoType === 'explainer' || pp.videoType === 'presenter') patch.videoType = pp.videoType;
        if (typeof pp.bgWatermark === 'string') patch.bgWatermark = pp.bgWatermark.trim().slice(0, 16);
        if (typeof pp.watermark === 'string') patch.watermark = pp.watermark.trim().slice(0, 40);
        if (typeof pp.showCaptions === 'boolean') patch.showCaptions = pp.showCaptions;
      }

      return {
        ok: true,
        mode: 'llm',
        provider: result.provider,
        message: String(parsed.message || 'Готово! Обновил проект.').trim(),
        actions: scenes ? scenes.map((s, i) => `${i + 1}. ${s.type}: ${stripBrackets(s.title)}`) : ['Обновлены настройки проекта'],
        projectPatch: patch,
        scenes,
      };
    } catch (err) {
      // Fallback transparently with clear error notice instead of silently pretending
      const fallback = localEditIfCommand(prompt, currentProject) || generateLocalStoryboard(prompt, currentProject);
      return {
        ...fallback,
        mode: 'local-fallback',
        warning: `Ошибка ${provider} (${err.message}). Использован встроенный режиссёр.`,
        message: `⚠️ Не удалось подключиться к ${provider} (${err.message}), поэтому сработал встроенный режиссёр.\n\n${fallback.message}`,
      };
    }
  }

  // Zero-API Strike AI smart paragraph reasoning: reads every paragraph and picks the best card!
  const multiParas = String(prompt || '')
    .split(/\r?\n\s*\r?\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 4);
  if (multiParas.length >= 2) {
    const mounted = mountParagraphs({
      text: prompt,
      splitMode: 'paragraphs',
      wordsPerMin: 150,
      videoType: currentProject?.videoType,
      stylePreset: currentProject?.stylePreset,
      aspect: currentProject?.aspect,
      defaultStickman,
    });
    return {
      ...mounted,
      mode: 'strike-ai-paragraphs',
      provider: 'strike-ai',
      message: `⚡ Strike AI проанализировал ${mounted.scenes.length} абзацев и подобрал подходящую карточку для каждой сцены (${mounted.totalDuration}с)! Весь текст сохранён в субтитрах 1-в-1.`,
    };
  }

  // Zero-API Strike AI Smart Director
  const edited = localEditIfCommand(prompt, currentProject);
  if (edited) {
    return { ...edited, provider: 'strike-ai', mode: 'strike-ai-edit' };
  }
  const built = generateLocalStoryboard(prompt, currentProject);
  return {
    ...built,
    provider: 'strike-ai',
    mode: 'strike-ai',
    reasoning: built.scenes.map((s, i) => `Сцена ${i + 1}: выбрана карточка «${EXTRA_TYPE_LABELS[s.type] || s.type}» — ${stripBrackets(s.title)}`),
    message: built.message.replace('встроенного режиссёра', 'Strike AI'),
  };
}

/**
 * Strike AI smart card selector for a paragraph.
 * Returns { type, reason, data, pose, action }.
 */
function strikeAnalyzeParagraph(para, i, total, rawTitle, rawSub, prevType) {
  const isFirst = i === 0;
  const isLast = i === total - 1;
  const localNum = parseRuNumber(para);
  const low = para.toLowerCase();

  const pick = (type, reason, data, pose = STICKMAN_POSES.explain, action = 'auto') => ({
    type,
    reason,
    data,
    pose,
    action,
  });

  if (isFirst && total >= 2 && !/миф|ошибк|цена|код|опрос|отзыв/i.test(low)) {
    return pick('hero', 'Открывающий абзац — нужен сильный хук-обложка для удержания внимания.', { showBar: true }, STICKMAN_POSES.greet, 'wave');
  }
  if (/миф|заблужден|фейк|думают,\s*что|на\s+самом\s+деле/i.test(low)) {
    const parts = para.split(/(?:на\s+самом\s+деле|а\s+правда|правда:|но\s+реально)/i);
    const cleanMyth = parts[0].replace(/^(?:миф:?|многие\s+думают,?\s*что)\s*/i, '').replace(/[.!?]+$/, '').trim();
    const cleanFact = (parts[1] || rawSub || 'Реальная правда').replace(/[.!?]+$/, '').trim();
    return pick('myth-fact', 'Обнаружено опровержение мифа — идеально подойдёт карточка «Миф / Правда».', {
      myth: shortWords(cleanMyth, 8) || 'Популярный миф',
      fact: shortWords(cleanFact, 7),
    }, STICKMAN_POSES.pointRight, 'pointer');
  }
  if (/до\s+(?:этого|и\s+после)|было.*стало|до\s*[:—-].*после/i.test(low)) {
    const m = para.match(/до[:—\s]+([^.;]+)[.;\s]+(?:а\s+)?(?:после|стало)[:—\s]+([^.;]+)/i);
    return pick('before-after', 'Контраст «до / после» — наглядная карточка трансформации.', {
      beforeLabel: 'ДО',
      beforeText: m ? shortWords(m[1], 5) : 'Хаос и простой',
      afterLabel: 'ПОСЛЕ',
      afterText: m ? shortWords(m[2], 5) : shortWords(rawSub || rawTitle, 5),
    }, STICKMAN_POSES.present, 'pointer');
  }
  if (/\bvs\b|против|или\s+же|сравним|кто\s+кого/i.test(low)) {
    const headOnly = para.split(/[:—–]/)[0] || para;
    const m = headOnly.match(/([^,.;]+?)\s+(?:vs|против|или)\s+([^,.;?!]+)/i);
    return pick('vs', 'Прямое сравнение двух подходов — карточка баттла «VS».', {
      leftTitle: m ? shortWords(m[1], 2) : 'Старый путь',
      leftSub: 'Старый подход',
      rightTitle: m ? shortWords(m[2].replace(/[:—–]+$/, ''), 2) : 'Система',
      rightSub: 'Чёткий результат',
      winner: 'right',
    }, STICKMAN_POSES.pointRight, 'talk');
  }
  if (/плюс[ыа]|преимуществ|минус[ыа]|недостат/i.test(low)) {
    return pick('pros-cons', 'Перечисление сильных и слабых сторон — карточка «Плюсы и Минусы».', defaultExtraData('pros-cons'), STICKMAN_POSES.explain, 'talk');
  }
  if (/ошибк|внимани|опасн|не\s+делай|ловушк|осторожн|предупрежд/i.test(low)) {
    return pick('alert', 'Предупреждение / ошибка — карточка «Важно / Ошибка» с акцентом.', {
      badge: 'ВАЖНО',
      tip: shortWords(rawSub || para, 9),
    }, STICKMAN_POSES.think, 'think');
  }
  if (/опрос|как\s+думаешь|что\s+выбер|голосуй|\?\s*$/.test(low) && i > 0 && i < total - 1) {
    return pick('poll', 'Вопрос к аудитории — интерактивный виджет «Опрос».', {
      question: shortWords(rawTitle, 7),
      options: [
        { label: 'Вариант А', percent: 72 },
        { label: 'Вариант Б', percent: 28 },
      ],
    }, STICKMAN_POSES.think, 'talk');
  }
  if (/цена|стоимост|рубл|₽|\$|€|скидк|тариф|оффер|купи|бесплатн/i.test(low)) {
    const nums = para.match(/\d[\d\s]*\s*(?:₽|руб|\$|€|%)/gi) || [];
    return pick('pricing', 'Упомянута цена / оффер — продающая карточка «Цена / Оффер».', {
      oldPrice: nums.length >= 2 ? nums[0].trim() : '9 900 ₽',
      newPrice: nums.length >= 2 ? nums[1].trim() : (nums[0] ? nums[0].trim() : '2 990 ₽'),
      badge: /скидк|-\d+%/i.test(low) ? (para.match(/-\d+%/)?.[0] || 'ОФФЕР') : 'ВЫГОДНО',
      features: ['Разбор по шагам', 'Готовый результат', 'Поддержка'],
    }, STICKMAN_POSES.present, 'pointer');
  }
  if (/отзыв|5\s*зв[её]зд|клиент\s+доволь|спасибо|рекоменд/i.test(low)) {
    return pick('rating', 'Социальное доказательство / отзыв — карточка «Отзыв 5★».', {
      stars: 5,
      reviewer: 'Клиент',
      role: 'Проверенный отзыв',
      text: para.slice(0, 100),
    }, STICKMAN_POSES.celebrate, 'celebrate');
  }
  if (/уведомлен|пришла\s+заявк|пришло\s+сообщ|директ|телеграм|push/i.test(low)) {
    return pick('notification', 'Событие / новая заявка — всплывающее Push-уведомление.', {
      app: 'Motion Studio',
      time: 'сейчас',
      head: shortWords(rawTitle, 4),
      body: shortWords(rawSub || para, 10),
    }, STICKMAN_POSES.pointRight, 'wave');
  }
  if (/(?:клиент|человек|подписчик|зритель|он|она)\s+пиш|«[^»]{8,}»|вопрос:/i.test(para)) {
    const q = para.match(/«([^»]{4,110})»/) || para.match(/"([^"]{4,110})"/);
    return pick('chat', 'Живая цитата / сообщение — карточка диалога.', {
      avatar: 'TG',
      sender: 'Живой клиент',
      role: 'Подписчик',
      time: 'Сейчас',
      message: (q ? q[1] : para).slice(0, 110),
      tag: 'Цитата',
      status: 'Актуально',
    }, STICKMAN_POSES.pointRight, 'pointer');
  }
  if (/код|скрипт|программ|терминал|api|функци|javascript|python|\bconst\b|\bdef\b/i.test(low)) {
    return pick('code', 'Технический абзац / код — окно редактора «Код / Терминал».', {
      file: /python|def\b/i.test(low) ? 'main.py' : 'app.js',
      lines: para.split(/[.;]/).map((s) => s.trim()).filter(Boolean).slice(0, 4).map((l) => `// ${l.slice(0, 34)}`),
    }, STICKMAN_POSES.explain, 'pointer');
  }
  if (/цитат[аыу]|сказал|мудрост|правило\s+успеха/i.test(low)) {
    return pick('quote', 'Афоризм / сильная мысль — редакционная карточка «Цитата».', {
      quote: para.slice(0, 120),
      author: 'Главная мысль',
      role: '',
    }, STICKMAN_POSES.think, 'talk');
  }
  if (/воронк|охват.*заяв|просмотр.*покуп|конверси/i.test(low)) {
    return pick('funnel', 'Описаны этапы конверсии — карточка «Воронка».', defaultExtraData('funnel'), STICKMAN_POSES.explain, 'pointer');
  }
  if (/пьедестал|топ[\s-]*3|три\s+главн|первое\s+место|рейтинг/i.test(low)) {
    const items = para.split(/[,;]/).map((x) => shortWords(x.trim(), 2)).filter((x) => x.length > 1);
    return pick('podium', 'Рейтинг / топ-3 — карточка «Пьедестал».', {
      first: items[0] || 'Регулярность',
      second: items[1] || 'Качество',
      third: items[2] || 'Идея',
    }, STICKMAN_POSES.celebrate, 'celebrate');
  }
  if (/день\s*\d|недел|месяц|этап|сначала.*потом.*затем|таймлайн/i.test(low)) {
    return pick('timeline', 'Последовательность во времени — карточка «Таймлайн».', defaultExtraData('timeline'), STICKMAN_POSES.explain, 'pointer');
  }
  if (/календар|кажд(?:ый|ую)\s+день|раз[а]?\s+в\s+недел|ритм|график\s+выпуск/i.test(low)) {
    return pick('calendar', 'Упомянут регулярный ритм — карточка «Календарь».', {
      month: 'РИТМ НЕДЕЛИ',
      activeDays: [0, 2, 4, 6],
      streak: localNum ? localNum.full : '3–4×/нед',
    }, STICKMAN_POSES.explain, 'pointer');
  }
  if (/смартфон|приложен|в\s+телефоне|экран|сторис|рилс/i.test(low) && prevType !== 'phone') {
    return pick('phone', 'Контент про телефон / соцсети — мокап «Смартфон».', {
      screenTag: 'LIVE',
      screenValue: localNum ? localNum.full : '+1 240',
      screenLabel: 'просмотров / реакций',
      cta: 'Смотреть',
    }, STICKMAN_POSES.pointRight, 'pointer');
  }
  if (/мел|доск|нарису|объясн|схем/i.test(low)) {
    return pick('chalkboard', 'Объяснение концепции — стикмен берёт мел и рисует на доске!', {
      sketch: /рост|плюс|%/i.test(low) ? 'growth' : /иде|мысл/i.test(low) ? 'bulb' : /шаг|план/i.test(low) ? 'steps' : 'flow',
      chalkColor: '#f8fafc',
      accentChalk: '#10f59b',
      note: shortWords(rawSub || rawTitle, 5),
      highlightText: localNum ? localNum.full : 'СХЕМА',
    }, STICKMAN_POSES.pointRight, 'chalk');
  }
  if (/^[^=]+=[^=]+$/.test(para) || /\s\+\s.+\s=\s/.test(para)) {
    const eq = para.match(/([^+=]+)\+([^=]+)=([^.!?\n]+)/);
    return pick('equation', 'Формула / равенство — карточка «A + B = Итог».', eq ? {
      leftTag: 'Шаг 1',
      leftValue: shortWords(eq[1], 3),
      rightTag: 'Шаг 2',
      rightValue: shortWords(eq[2], 3),
      resultTag: 'РЕЗУЛЬТАТ',
      resultValue: shortWords(eq[3], 4),
    } : defaultDataForType('equation'), STICKMAN_POSES.celebrate, 'celebrate');
  }
  if (/вместо\s+\S+|не\s+[^,]+,\s*а\s+/i.test(low)) {
    const mSwitch =
      para.match(/вместо\s+([^,—–\s]+)(?:\s+\S+)?\s+(?:нужен|нужна|нужны|лучше|выбирай|делай|бери|—|-)\s+([^,.!?]+)/i) ||
      para.match(/вместо\s+([^,—–]+)[,—–]\s*(.+)/i) ||
      para.match(/не\s+([^,—–]+),\s*а\s+([^,.!?]+)/i);
    const lLbl = mSwitch ? shortWords(mSwitch[1], 2) : 'Было';
    const rLbl = mSwitch ? shortWords(mSwitch[2], 2) : 'Стало';
    return pick('toggle', 'Противопоставление «вместо X — Y» — анимированный переключатель.', {
      leftLabel: lLbl.charAt(0).toUpperCase() + lLbl.slice(1),
      rightLabel: rLbl.charAt(0).toUpperCase() + rLbl.slice(1),
      activeRight: true,
      badge: rLbl.charAt(0).toUpperCase() + rLbl.slice(1),
      caption: shortWords(rawSub || para, 7),
    }, STICKMAN_POSES.pointRight, 'pointer');
  }
  if (/(?:\d+[.)]\s+.*){2,}|во-первых|во-вторых|;\s+/.test(para)) {
    const rawParts = para.includes(';') ? para.split(/\s*;\s*/) : para.match(/\d+[.)]\s+[^.;\n]+/g) || [];
    const cleanParts = rawParts.map((x) => x.replace(/^\d+[.)]\s*/, '').trim()).filter((x) => x.length > 2);
    if (cleanParts.length >= 3) {
      return pick('checklist', 'Список из нескольких пунктов — анимированный «Чек-лист ✓».', {
        items: cleanParts.slice(0, 4).map((x) => shortWords(x, 5)),
      }, STICKMAN_POSES.explain, 'pointer');
    }
    return pick('steps', 'Пошаговая инструкция — карточка «Шаги 01–03».', defaultDataForType('steps'), STICKMAN_POSES.explain, 'pointer');
  }
  if (localNum && /%/.test(localNum.unit)) {
    if (localNum.numeric <= 45 && !localNum.full.startsWith('+')) {
      return pick('gauge', `Небольшой процент (${localNum.full}) — наглядный спидометр «Датчик %».`, {
        percent: clamp(localNum.numeric, 0, 100, 17),
        label: shortWords(rawTitle, 3),
      }, STICKMAN_POSES.think, 'think');
    }
    if (localNum.numeric >= 55 && localNum.numeric <= 99 && !localNum.full.startsWith('+')) {
      return pick('donut', `Доля ${localNum.full} — круговая диаграмма «Donut».`, {
        percent: clamp(localNum.numeric, 5, 99, 74),
        centerLabel: shortWords(rawTitle, 2),
        segments: [
          { label: 'Основное', value: clamp(localNum.numeric, 5, 99, 74) },
          { label: 'Остальное', value: 100 - clamp(localNum.numeric, 5, 99, 74) },
        ],
      }, STICKMAN_POSES.present, 'pointer');
    }
    return pick('chart', `Сильный рост (${localNum.full}) — плавный график роста «Chart».`, {
      badge: isLast ? 'Итог' : 'Динамика',
      stat: localNum.full.startsWith('+') ? localNum.full : `+${localNum.full}`,
      points: [12, 18, 28, 41, 58, 79, 100],
    }, STICKMAN_POSES.waveUp, 'pointer');
  }
  if (localNum) {
    return pick('metric', `Ключевая цифра (${localNum.full}) — крупный счётчик «Metric».`, {
      value: localNum.value,
      unit: localNum.unit || '',
      numericTarget: localNum.numeric,
    }, STICKMAN_POSES.present, 'pointer');
  }
  if (isLast && /подпис|сохрани|ставь\s+лайк|напиши|переходи|начни|попробуй|действуй/i.test(low)) {
    return pick('cta', 'Финальный призыв к действию — карточка «CTA».', {
      badge: 'ФИНАЛ',
      button: /сохрани/i.test(low) ? 'Сохранить ✓' : /пиши/i.test(low) ? 'Написать →' : 'Подписаться →',
      hint: shortWords(rawSub || rawTitle, 6),
    }, STICKMAN_POSES.celebrate, 'celebrate');
  }
  if (isLast) {
    return pick('cta', 'Финальная сцена — яркий экран «Призыв CTA».', {
      badge: 'ИТОГ',
      button: 'Подписаться →',
      hint: shortWords(rawTitle, 6),
    }, STICKMAN_POSES.celebrate, 'celebrate');
  }

  // Smart rotating variety for narrative paragraphs so no two consecutive scenes look identical
  const varietyPool = ['progress', 'bars', 'kpi-grid', 'roadmap', 'diagram', 'card'];
  const chosen = varietyPool.find((v) => v !== prevType) || 'card';
  return pick(chosen, `Нарративный абзац — подобрана карточка «${EXTRA_TYPE_LABELS[chosen] || chosen}» для визуального разнообразия.`, defaultDataForType(chosen), STICKMAN_POSES.explain, chosen === 'diagram' ? 'pointer' : 'talk');
}

/**
 * Exact 1-to-1 paragraph/line montage: every paragraph becomes one scene
 * with verbatim narration preserved for karaoke subtitles and realistic reading duration.
 */
function mountParagraphs(opts = {}) {
  const rawText = String(opts.text || '');
  const splitMode = opts.splitMode === 'lines' ? 'lines' : 'paragraphs';
  const wpm = clamp(opts.wordsPerMin, 90, 260, 150);
  const defaultStickman = safePose(opts.defaultStickman, '1');
  const overrides = opts.sceneOverrides && typeof opts.sceneOverrides === 'object' ? opts.sceneOverrides : {};
  const durOverrides = opts.durationOverrides && typeof opts.durationOverrides === 'object' ? opts.durationOverrides : {};
  const targetTotalDur = Number(opts.targetTotalDuration);

  const chunks = (
    splitMode === 'lines'
      ? rawText.split(/\r?\n+/)
      : rawText.split(/\r?\n\s*\r?\n+/)
  )
    .map((c) => c.replace(/\r?\n+/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter((c) => c.length > 0);

  if (!chunks.length) {
    return { ok: false, error: 'Вставьте хотя бы один абзац текста', scenes: [], actions: [], projectPatch: {} };
  }

  const limited = chunks.slice(0, 30);
  let prevType = null;
  const poseCycle = [
    STICKMAN_POSES.greet,
    STICKMAN_POSES.think,
    STICKMAN_POSES.pointRight,
    STICKMAN_POSES.explain,
    STICKMAN_POSES.present,
    STICKMAN_POSES.waveUp,
    STICKMAN_POSES.celebrate,
  ];

  const reasoning = [];

  const scenes = limited.map((para, i) => {
    const words = para.split(/\s+/).filter(Boolean);
    const manualDur = Number(durOverrides[i]);
    const estDur = Number.isFinite(manualDur) && manualDur >= 0.5
      ? Math.round(clamp(manualDur, 0.5, 60, 3.6) * 10) / 10
      : Math.round(clamp(words.length / (wpm / 60) + 0.65, 2.2, 14.0, 3.6) * 10) / 10;

    // Split paragraph into concise headline + subtitle while keeping FULL para in narration!
    const sentences = para.split(/(?<=[.!?])\s+/).filter(Boolean);
    const firstSent = sentences[0] || para;
    const restSent = sentences.slice(1).join(' ');
    const dashSplit = firstSent.split(/\s+[—–:]\s+/);

    let rawTitle = dashSplit.length > 1 ? dashSplit[0].trim() : shortWords(firstSent, 7);
    let rawSub = '';
    if (dashSplit.length > 1) {
      rawSub = [dashSplit.slice(1).join(' — '), restSent].filter(Boolean).join(' ');
    } else if (restSent) {
      rawSub = restSent;
    } else if (firstSent.split(/\s+/).length > 7) {
      rawSub = firstSent.split(/\s+/).slice(7).join(' ');
    }
    rawSub = rawSub.slice(0, 120);

    const localNum = parseRuNumber(para);
    const isFirst = i === 0;
    const isLast = i === limited.length - 1;
    const override = overrides[i] && SCENE_TYPES.includes(overrides[i]) ? overrides[i] : null;

    let type = override;
    let data = null;
    let pose = poseCycle[i % poseCycle.length];
    let action = 'auto';

    if (!override) {
      const choice = strikeAnalyzeParagraph(para, i, limited.length, rawTitle, rawSub, prevType);
      type = choice.type;
      data = choice.data;
      pose = choice.pose;
      action = choice.action || 'auto';
      reasoning.push(`Абзац ${i + 1} (${words.length} сл. · ${estDur}с) → «${EXTRA_TYPE_LABELS[type] || type}»: ${choice.reason}`);
    } else {
      data = defaultDataForType(type);
      if (type === 'gauge' && localNum) {
        data.percent = clamp(localNum.numeric, 0, 100, data.percent);
      } else if (type === 'chart' && localNum) {
        data.stat = localNum.full.startsWith('+') ? localNum.full : `+${localNum.full}`;
      } else if (type === 'metric' && localNum) {
        data.value = localNum.value;
        data.unit = localNum.unit || '';
        data.numericTarget = localNum.numeric;
      } else if (type === 'chat') {
        data.message = para.slice(0, 110);
      } else if (type === 'quote') {
        data.quote = para.slice(0, 120);
      }
      reasoning.push(`Абзац ${i + 1} → «${EXTRA_TYPE_LABELS[type] || type}» (выбрано вручную)`);
    }

    prevType = type;

    if (type === 'cta') {
      rawTitle = para.split(/(?<=[.!?])\s+/)[0].replace(/[.!?]+$/, '').trim();
      if (rawTitle.split(/\s+/).length > 9) rawTitle = shortWords(rawTitle, 8);
      if (data) data.hint = restSent ? shortWords(restSent, 7) : 'Сохрани, чтобы не потерять!';
    } else if (type === 'myth-fact') {
      rawTitle = 'Популярный миф vs правда';
    } else if (type === 'vs' && data) {
      rawTitle = `${data.leftTitle} vs ${data.rightTitle}`;
    }

    return normalizeScene(
      {
        type,
        duration: estDur,
        kicker: isFirst ? 'СТАРТ' : isLast ? 'ФИНАЛ' : `АБЗАЦ ${String(i + 1).padStart(2, '0')}`,
        pill: isFirst ? 'Главная мысль' : isLast ? 'Итог' : (EXTRA_TYPE_LABELS[type] || `Сцена ${i + 1}`),
        title: highlightKeyPhrase(rawTitle),
        subtitle: rawSub,
        narration: para, // EXACT verbatim paragraph!
        animation: i % 3 === 0 ? 'zoom-in' : i % 3 === 1 ? 'slide-up' : 'blur-pop',
        stickmanPose: pose,
        stickmanTalkPose: pose === STICKMAN_POSES.explain ? STICKMAN_POSES.pointRight : STICKMAN_POSES.explain,
        stickmanAction: action,
        data,
      },
      i,
      defaultStickman
    );
  });

  // Optionally rescale all scenes to hit an exact target total duration
  if (Number.isFinite(targetTotalDur) && targetTotalDur >= scenes.length * 0.5) {
    const avail = targetTotalDur;
    const sum = scenes.reduce((a, s) => a + s.duration, 0) || scenes.length;
    let acc = 0;
    scenes.forEach((s, k) => {
      if (k < scenes.length - 1) {
        s.duration = Math.max(0.5, Math.round(((s.duration / sum) * avail) * 10) / 10);
        acc += s.duration;
      } else {
        s.duration = Math.max(0.5, Math.round((avail - acc) * 10) / 10);
      }
    });
  }

  const patch = {
    bgWatermark: pickBgWord(rawText),
  };
  if (opts.stylePreset && STYLE_PRESETS.includes(opts.stylePreset)) patch.stylePreset = opts.stylePreset;
  if (opts.aspect && ASPECTS.includes(opts.aspect)) patch.aspect = opts.aspect;
  if (opts.videoType === 'explainer' || opts.videoType === 'presenter') patch.videoType = opts.videoType;

  return {
    ok: true,
    scenes,
    reasoning,
    actions: scenes.map((s, i) => `${i + 1}. [${EXTRA_TYPE_LABELS[s.type] || s.type} · ${s.duration}s] ${stripBrackets(s.title)}`),
    projectPatch: patch,
    totalDuration: Math.round(scenes.reduce((a, s) => a + s.duration, 0) * 10) / 10,
  };
}

module.exports = {
  runAgent,
  mountParagraphs,
  normalizeScene,
  defaultDataForType,
  SCENE_TYPES,
  STICKMAN_ACTIONS,
  STYLE_PRESETS,
  ASPECTS,
};
