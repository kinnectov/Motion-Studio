'use strict';

/**
 * 23 New Animated Video Card Types for Motion Studio v0.2.0
 * (Paired with studio/public/cards-extra.js)
 */

const EXTRA_SCENE_TYPES = [
  'vs',
  'before-after',
  'quote',
  'timeline',
  'progress',
  'donut',
  'bars',
  'funnel',
  'podium',
  'pros-cons',
  'myth-fact',
  'rating',
  'pricing',
  'alert',
  'poll',
  'checklist',
  'notification',
  'kpi-grid',
  'calendar',
  'code',
  'phone',
  'roadmap',
  'cta',
];

const EXTRA_TYPE_LABELS = {
  vs: 'Баттл VS',
  'before-after': 'До / После',
  quote: 'Цитата',
  timeline: 'Таймлайн',
  progress: 'Прогресс-бары',
  donut: 'Круговая',
  bars: 'Столбцы',
  funnel: 'Воронка',
  podium: 'Пьедестал Топ-3',
  'pros-cons': 'Плюсы / Минусы',
  'myth-fact': 'Миф / Правда',
  rating: 'Отзыв 5★',
  pricing: 'Цена / Оффер',
  alert: 'Важно / Ошибка',
  poll: 'Опрос',
  checklist: 'Чек-лист ✓',
  notification: 'Push-уведомл.',
  'kpi-grid': 'Сетка KPI',
  calendar: 'Календарь',
  code: 'Код / Терминал',
  phone: 'Смартфон',
  roadmap: 'Дорожная карта',
  cta: 'Призыв CTA',
};

function defaultExtraData(type) {
  switch (type) {
    case 'vs':
      return { leftTitle: 'Обычный путь', leftSub: 'Много хаоса', rightTitle: 'Система', rightSub: 'Чёткий результат', winner: 'right' };
    case 'before-after':
      return { beforeLabel: 'ДО', beforeText: 'Выгорание и 0 заявок', afterLabel: 'ПОСЛЕ', afterText: 'Стабильный поток и рост' };
    case 'quote':
      return { quote: 'Дисциплина всегда побеждает мотивацию на длинной дистанции.', author: 'Правило роста', role: 'Заметка дня' };
    case 'timeline':
      return {
        items: [
          { tag: 'ДЕНЬ 1', title: 'Старт и идея' },
          { tag: 'ДЕНЬ 7', title: 'Первые тесты' },
          { tag: 'ДЕНЬ 30', title: 'Система и рост' },
        ],
      };
    case 'progress':
      return {
        bars: [
          { label: 'Стабильность', value: 92 },
          { label: 'Охваты', value: 78 },
          { label: 'Конверсия', value: 64 },
        ],
      };
    case 'donut':
      return {
        percent: 74,
        centerLabel: 'результат',
        segments: [
          { label: 'Практика', value: 74 },
          { label: 'Теория', value: 26 },
        ],
      };
    case 'bars':
      return {
        items: [
          { label: 'Пн', value: 28 },
          { label: 'Вт', value: 44 },
          { label: 'Ср', value: 62 },
          { label: 'Чт', value: 85 },
          { label: 'Пт', value: 100 },
        ],
        unit: '%',
      };
    case 'funnel':
      return {
        stages: [
          { label: 'Просмотры', value: '10 000', ratio: 1.0 },
          { label: 'Вовлечение', value: '2 400', ratio: 0.78 },
          { label: 'Переходы', value: '520', ratio: 0.56 },
          { label: 'Заявки', value: '84', ratio: 0.36 },
        ],
      };
    case 'podium':
      return {
        first: 'Регулярность',
        second: 'Подача',
        third: 'Тренды',
      };
    case 'pros-cons':
      return {
        pros: ['Быстрый запуск', 'Понятная система', 'Рост на дистанции'],
        cons: ['Нужен ритм', 'Без магии за 1 день'],
      };
    case 'myth-fact':
      return {
        myth: 'Нужно 100k подписчиков',
        fact: 'Достаточно 100 живых людей',
      };
    case 'rating':
      return {
        stars: 5,
        reviewer: 'Алексей К.',
        role: 'Клиент',
        text: 'За две недели выстроили понятный план и получили первые заявки!',
      };
    case 'pricing':
      return {
        oldPrice: '9 900 ₽',
        newPrice: '2 990 ₽',
        badge: '-70%',
        features: ['Полный разбор', 'Готовые шаблоны', 'Поддержка'],
      };
    case 'alert':
      return {
        badge: 'ОШИБКА №1',
        tip: 'Не пропускай больше двух дней подряд',
      };
    case 'poll':
      return {
        question: 'Что важнее для роста?',
        options: [
          { label: 'Регулярность', percent: 76 },
          { label: 'Идеальный монтаж', percent: 24 },
        ],
      };
    case 'checklist':
      return {
        items: ['Выбрать одну тему', 'Снять короткий ролик', 'Опубликовать без правок', 'Замерить отклик'],
      };
    case 'notification':
      return {
        app: 'Motion Studio',
        time: 'только что',
        head: 'Новая заявка!',
        body: 'Хочу такой же ролик для своего проекта 🚀',
      };
    case 'kpi-grid':
      return {
        items: [
          { label: 'Охваты', value: '+320%' },
          { label: 'Заявки', value: '48' },
          { label: 'Удержание', value: '81%' },
          { label: 'Ритм', value: '3×/нед' },
        ],
      };
    case 'calendar':
      return {
        month: 'ПЛАН НА НЕДЕЛЮ',
        activeDays: [0, 2, 4, 6],
        streak: '4 выпуска',
      };
    case 'code':
      return {
        file: 'growth.js',
        lines: [
          'const step = "1 ролик в 2 дня";',
          'const consistency = true;',
          'if (consistency) grow("+320%");',
          'export default result;',
        ],
      };
    case 'phone':
      return {
        screenTag: 'LIVE',
        screenValue: '+1 240',
        screenLabel: 'новых подписчиков',
        cta: 'Открыть разбор',
      };
    case 'roadmap':
      return {
        steps: [
          { num: '1', label: 'Идея' },
          { num: '2', label: 'Сценарий' },
          { num: '3', label: 'Монтаж' },
          { num: '4', label: 'Релиз' },
        ],
        activeStep: 2,
      };
    case 'cta':
      return {
        badge: 'ФИНАЛ',
        button: 'Подписаться →',
        hint: 'Сохрани, чтобы не потерять',
      };
    default:
      return {};
  }
}

module.exports = { EXTRA_SCENE_TYPES, EXTRA_TYPE_LABELS, defaultExtraData };
