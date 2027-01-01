'use strict';

const COPY = {
  ru: {
    pulseTitle: 'Аудитория Rainbow Six Siege',
    pulseLabels: ['Игроки Steam', 'Ubisoft Connect', 'Зрители Twitch', 'Каналы Twitch'],
    pulseWait: 'Загрузка…', pulseEmpty: 'Нет свежих данных', pulseZone: 'мск',
    pulseMore: 'Откуда данные и как добавить виджет в OBS',
    pulseSources: 'Valve считает игроков Steam. ≈ обозначает оценку Arenyze для Ubisoft Connect. Складывать их нельзя. Данные Twitch от Arenyze охватывают всю категорию R6. У каждого показателя указано время замера.',
    pulseObs: 'Скопируй ссылку на виджет в источник «Браузер» размером 760 × 168. Для личной статистики за эфир введи /r6 stream в Discord FPS Girls. Свою ссылку держи в секрете.',
    pulseLink: 'Виджет аудитории ↗', quizLink: 'Викторина R6 ↗',
    title: 'Рейтинг стримерш',
    intro: 'Подборка FPS Girls на Twitch. Считаем время эфира в выбранной игре за 30 дней.',
    faceit: 'Рейтинг FACEIT', events: 'Турниры · Liquipedia', here: 'Стримерши',
    siegeSearch: 'Ник или логин Twitch',
    communityMatches: n => 'Найдено в R6 Female · ' + n + ' →',
    siegeIntro: 'Стримерши Rainbow Six Siege и участницы R6 Female. Каналы без подтверждённых часов за 30 дней идут в конце списка.',
    siegeAll: 'Все', siegeActive: 'С эфирами', noAirtime: 'Нет данных по R6', unknownLanguage: 'Не указан',
    siegeNote: 'Ник открывает Twitch. Нажми на время, чтобы увидеть источник. Знаком ≈ отмечена оценка по записям R6 на TTVGirls.',
    recordings: n => n + ' ' + ({one: 'запись', few: 'записи', many: 'записей'}[new Intl.PluralRules('ru').select(n)]),
    siegeChange: 'Проверь ник, язык или выбранную группу каналов.',
    siegeMethod: 'При сортировке по времени учитываем эфиры R6 за 30 дней. Если известна только длительность записей с пометкой Rainbow Six Siege, показываем её с пометкой ≈. При сортировке по онлайну место получают только каналы с данными о зрителях R6. Логины R6 Female взяты из архива и могли измениться.',
    sort: 'Порядок', activity: 'Активность в игре', minutes: 'Время в эфире',
    viewers: 'Средний онлайн', language: 'Язык', all: 'Все языки', channel: 'Канал', search: 'Найти по нику',
    count: (n, total) => 'Показано ' + n + ' из ' + total,
    period: '30 дней · данные на ', h: 'ч', m: 'мин',
    note: 'Ник открывает канал на Twitch, время эфира — статистику на Streamable Charts.',
    method: 'Как устроен рейтинг',
    criteria: 'Для каждой игры считаем время эфиров в её категории Twitch. Один канал может попасть сразу в несколько рейтингов. Для Tarkov Arena учитываем только категорию Escape from Tarkov: Arena.',
    coverage: 'В таблице показаны каналы, для которых источник указал время в игре. Отсутствие в списке не означает, что стримерша прекратила эфиры. Сбор идёт с интервалами, поэтому короткие эфиры могут не попасть в статистику. Средний онлайн округлён. При равных значениях место делят. Фильтры сохраняют место в выбранной игре.',
    source: 'Методика Streamable Charts ↗',
    outdated: 'Архивный выпуск. Данные старше недели, активность могла измениться.',
    none: 'В этой игре пока нет подтверждённых эфиров',
    noneText: 'В подборке пока нет каналов с учтённым временем за этот период. Можно посмотреть, кто сейчас в эфире на Twitch.',
    arena: 'В подборке пока нет подтверждённых часов в Escape from Tarkov: Arena за этот период. У основной игры отдельная категория.',
    status: 'Активность', allChannels: 'Все каналы', regular: 'Регулярно', occasional: 'Периодически',
    regularFilter: 'Регулярно · от 10 ч', occasionalFilter: 'Периодически · до 10 ч',
    arenaHistory: 'Архив Arena', historyIntro: 'Эти стримерши выходили в эфир в Arena раньше. За последние 30 дней время в игре не подтверждено.',
    broadcast: 'Эфир', report: 'Отчёт', streams: n => n + ' ' + ({one: 'эфир', few: 'эфира', many: 'эфиров'}[new Intl.PluralRules('ru').select(n)]),
    arenaIntro: 'Время эфиров за 30 дней в категории Escape from Tarkov: Arena. Часы в основном Таркове сюда не входят.',
    arenaNote: '≈ — оценка Whenwipe за 30 дней. ≥ — подтверждённый минимум по главам трансляций. Нажми на время или дату, чтобы открыть источник.',
    arenaMethod: 'От 10 часов за месяц — «Регулярно», меньше 10 часов — «Периодически». Если у Streamable Charts нет данных по Arena, используем сводку Whenwipe или время отдельных глав TwitchVODs. Часы из разных источников не складываем. Архивные каналы показываем без места.',
    arenaChange: 'Проверь ник, язык и фильтр активности.',
    noMatch: 'Каналы не найдены', change: 'Проверь ник или выбери другой язык.', clear: 'Сбросить фильтры',
    failed: 'Не удалось загрузить статистику', retry: 'Обнови страницу позже.', openGame: 'Категория на Twitch ↗',
  },
  en: {
    pulseTitle: 'Rainbow Six Siege audience',
    pulseLabels: ['Steam players', 'Ubisoft Connect', 'Twitch viewers', 'Twitch channels'],
    pulseWait: 'Loading…', pulseEmpty: 'No recent data', pulseZone: 'MSK',
    pulseMore: 'Data sources and OBS setup',
    pulseSources: 'Valve counts Steam players. ≈ indicates the Arenyze estimate for Ubisoft Connect. The counts can overlap. Twitch figures from Arenyze cover the entire R6 category. Each figure has its own timestamp.',
    pulseObs: 'Copy a widget link into a 760 × 168 Browser Source. For personal stream stats, run /r6 stream in the FPS Girls Discord. Keep your personal link private. The widgets are in Russian.',
    pulseLink: 'Audience widget ↗', quizLink: 'R6 quiz ↗',
    title: 'Women on Twitch',
    intro: 'The FPS Girls selection, ranked by time streamed in each game over 30 days.',
    faceit: 'FACEIT ranking', events: 'Tournaments · Liquipedia', here: 'Streamers',
    siegeSearch: 'Nickname or Twitch login',
    communityMatches: n => 'R6 Female matches · ' + n + ' →',
    siegeIntro: 'Rainbow Six Siege streamers and the R6 Female community. Channels without confirmed airtime in the last 30 days appear last.',
    siegeAll: 'All', siegeActive: 'With streams', noAirtime: 'No R6 data', unknownLanguage: 'Unknown',
    siegeNote: 'Select a name to open Twitch or the airtime to see the source. ≈ marks an estimate based on R6 videos on TTVGirls.',
    recordings: n => n + (n === 1 ? ' recording' : ' recordings'),
    siegeChange: 'Check the name, language or channel group.',
    siegeMethod: 'Airtime covers the last 30 days. Where only recordings tagged Rainbow Six Siege are available, their duration appears with ≈. Only channels with R6 audience data receive a viewer rank. R6 Female logins come from the archive and may have changed.',
    sort: 'Rank by', activity: 'Activity · airtime', minutes: 'Airtime', viewers: 'Average viewers',
    language: 'Language', all: 'All languages', channel: 'Channel', search: 'Find a streamer',
    count: (n, total) => n + ' of ' + total + ' channels',
    period: '30 days · checked ', h: 'h', m: 'm',
    note: 'Select a name to open Twitch or the airtime to view the channel on Streamable Charts.',
    method: 'How we rank streamers',
    criteria: 'FPS Girls selects women streaming on Twitch. We count airtime in each game separately. A channel can appear in multiple games. Only the Escape from Tarkov: Arena category counts for Arena.',
    coverage: 'We include channels with recorded airtime for this game. A missing entry does not mean a streamer stopped broadcasting. Periodic sampling may miss short streams. Average viewers are rounded. Ties share a rank. Filters preserve the rank within each game.',
    source: 'Streamable Charts methodology ↗',
    outdated: 'Archive snapshot over a week old. Current activity may differ.',
    none: 'No confirmed streams for this game yet',
    noneText: 'No channel in our selection has recorded airtime in this category for the period. Check Twitch for live channels.',
    arena: 'No confirmed Escape from Tarkov: Arena hours in our selection for this period. The main game has its own category.',
    status: 'Activity', allChannels: 'All channels', regular: 'Regular', occasional: 'Occasional',
    regularFilter: 'Regular · 10+ h', occasionalFilter: 'Occasional · under 10 h',
    arenaHistory: 'Arena archive', historyIntro: 'These streamers played Arena previously. We could not confirm Arena airtime in the last 30 days.',
    broadcast: 'Stream', report: 'Report', streams: n => n + (n === 1 ? ' stream' : ' streams'),
    arenaIntro: 'Time streamed in Escape from Tarkov: Arena over 30 days. The main game has its own category.',
    arenaNote: '≈ marks a 30-day Whenwipe estimate. ≥ marks a minimum based on stream chapters. Select a time or date to view the source.',
    arenaMethod: 'Regular channels have at least 10 hours in 30 days. Occasional channels have less. When Streamable Charts lacks Arena data, we use a Whenwipe summary or individual TwitchVODs chapters. We never add different sources together. Archived channels have no rank.',
    arenaChange: 'Check the name, language and activity filter.',
    noMatch: 'No matching channels', change: 'Check the name or try another language.', clear: 'Clear filters',
    failed: 'Could not load rankings', retry: 'Please refresh the page later.', openGame: 'View category on Twitch ↗',
  },
};

const categories = {
  cs2: 'counter-strike', r6: 'rainbow-six-siege', valorant: 'valorant',
  apex: 'apex-legends', tarkov: 'escape-from-tarkov-arena',
};
const byId = id => document.getElementById(id);
const search = byId('search');
const language = byId('language');
const sort = byId('sort');
const activity = byId('activity');
const query = new URLSearchParams(location.search);
const legacyArchive = query.get('view') === 'archive';
let game = Object.hasOwn(categories, query.get('game')) ? query.get('game') : 'cs2';
if (legacyArchive) game = 'r6';
if (query.get('sort') === 'viewers') sort.value = 'viewers';
let lang = (navigator.languages || [navigator.language]).some(s => /^(ru|be|kk|ky|uz|tg)\b/i.test(s)) ? 'ru' : 'en';
try {
  const saved = localStorage.getItem('fpsg-lang');
  if (Object.hasOwn(COPY, saved)) lang = saved;
} catch { /* The switch is still usable without storage. */ }
let snapshot;
let failed = false;
let siegeGroup = legacyArchive ? 'community' : 'all';
if (!legacyArchive && game === 'r6' && ['active', 'community'].includes(query.get('group'))) {
  siegeGroup = query.get('group');
}

function ranking(rows, mode) {
  const sorted = [...rows].sort((a, b) => (b[mode] ?? -1) - (a[mode] ?? -1)
    || (b.minutes ?? -1) - (a.minutes ?? -1)
    || a.name.localeCompare(b.name, 'en', { sensitivity: 'base', ignorePunctuation: true }));
  let rank = 0;
  return sorted.map((entry, index) => {
    if (entry[mode] === null) return { ...entry, rank: null };
    if (!index || entry[mode] !== sorted[index - 1][mode]) rank = index + 1;
    return { ...entry, rank };
  });
}

function link(url, text) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = text;
  return a;
}

function matchesName(row, value) {
  const normalize = text => text.toLowerCase().replace(/[\s._@-]+/g, '');
  const needle = normalize(value);
  return normalize(row.name).includes(needle) || normalize(row.login).includes(needle);
}

function arenaStatus(row) {
  if (!row.minutes) return 'history';
  return row.minutes >= 600 ? 'regular' : 'occasional';
}

function sourceLink(row, label, vod) {
  if (row.source === 'ttvgirls') return link('https://ttvgirls.com/' + row.login, label);
  if (row.source === 'twitchvods') {
    return link('https://twitchvods.app/' + row.login + '/' + vod, label);
  }
  if (row.source === 'whenwipe' || row.source === 'report') {
    return link('https://whenwipe.com/true-believer/' + row.login, label);
  }
  return link('https://www.streamablecharts.com/channels/twitch/' + row.login, label);
}

function displayDate(day, year = false) {
  return new Date(day).toLocaleDateString(lang, {
    day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC',
  });
}

function channelName(row, container) {
  container.append(link('https://www.twitch.tv/' + row.login, row.name));
  if (row.language) {
    const tag = document.createElement('small');
    tag.textContent = row.language.toUpperCase();
    container.append(tag);
  }
  if (row.community) {
    const handle = document.createElement('span');
    handle.className = 'community-login';
    handle.textContent = '@' + row.login;
    const badge = document.createElement('span');
    badge.className = 'community-badge';
    badge.textContent = 'R6 Female';
    handle.append(badge);
    container.append(handle);
  }
}

function renderArenaHistory(rows) {
  byId('arena-history').hidden = !rows.length;
  byId('arena-list').replaceChildren(...rows.map(row => {
    const item = document.createElement('li');
    const who = document.createElement('div');
    who.className = 'who';
    channelName(row, who);
    const type = row.source === 'report' ? COPY[lang].report : COPY[lang].broadcast;
    item.append(who, sourceLink(row, type + ' · ' + displayDate(row.date, true) + ' ↗', row.vod));
    return item;
  }));
}

function channelRow(row, max, mode) {
  const copy = COPY[lang];
  const tr = document.createElement('tr');
  function cell(cls) {
    const td = tr.insertCell();
    td.className = cls;
    return td;
  }
  cell('place').textContent = row.rank ?? '—';
  channelName(row, cell('who'));
  if (row.minutes === null) {
    tr.className = 'no-airtime';
    cell('duration').textContent = copy.noAirtime;
    cell('audience').textContent = '—';
    return tr;
  }
  const mins = row.minutes % 60;
  const hours = Math.floor(row.minutes / 60);
  const value = document.createElement('span');
  value.className = 'value';
  value.textContent = (hours ? hours + ' ' + copy.h + ' ' : '') + mins + ' ' + copy.m;
  const videos = Object.entries(row.videos || {});
  if (row.source === 'whenwipe') {
    value.textContent = '≈ ' + (row.minutes / 60).toLocaleString(lang, { maximumFractionDigits: 1 }) + ' ' + copy.h;
  } else if (videos.length) {
    value.textContent = '≥ ' + value.textContent;
  } else if (row.source === 'ttvgirls') {
    value.textContent = '≈ ' + value.textContent;
  }
  const source = sourceLink(row, '', videos[0]?.[0]);
  source.title = row.name + ' · ' + source.hostname;
  const bar = document.createElement('span');
  bar.className = 'track';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('i');
  fill.style.width = row.minutes / max * 100 + '%';
  bar.append(fill);
  source.append(value, bar);
  const duration = cell('duration' + (mode === 'minutes' ? ' primary' : ''));
  duration.append(source);
  if (row.source === 'ttvgirls') {
    const detail = document.createElement('div');
    detail.className = 'stream-evidence';
    detail.textContent = copy.recordings(row.recordings) + ' · TTVGirls';
    duration.append(detail);
  }
  if (row.game === 'tarkov') {
    const detail = document.createElement('div');
    detail.className = 'stream-evidence';
    if (row.streams) detail.textContent = copy.streams(row.streams) + ' · Whenwipe';
    videos.forEach(([id, day], index) => {
      if (index) detail.append(' · ');
      detail.append(sourceLink(row, displayDate(day) + ' ↗', id));
    });
    if (detail.hasChildNodes()) duration.append(detail);
    const status = arenaStatus(row);
    const badge = document.createElement('span');
    badge.className = 'status ' + status;
    badge.textContent = copy[status];
    cell('audience arena-status').append(badge);
    return tr;
  }
  const audience = cell('audience' + (mode === 'viewers' ? ' primary' : ''));
  audience.dataset.label = copy.viewers;
  const count = document.createElement('span');
  count.className = 'value';
  count.textContent = row.viewers === null ? '—' : row.viewers.toLocaleString(lang, { maximumFractionDigits: 1 });
  audience.append(count);
  return tr;
}

function renderSiegeGroups(rows, copy) {
  const groups = {
    all: [copy.siegeAll, rows.length],
    active: [copy.siegeActive, rows.filter(row => row.minutes > 0).length],
    community: ['R6 Female', rows.filter(row => row.community).length],
  };
  document.querySelectorAll('[data-r6]').forEach(button => {
    const [label, total] = groups[button.dataset.r6];
    const count = document.createElement('span');
    count.textContent = String(total);
    button.replaceChildren(label, count);
    button.setAttribute('aria-pressed', String(button.dataset.r6 === siegeGroup));
  });
}

function resetFilters() {
  search.value = language.value = activity.value = '';
  siegeGroup = 'all';
}

function render() {
  const copy = COPY[lang];
  const arena = game === 'tarkov';
  const siege = game === 'r6';
  byId('rank-note').textContent = arena ? copy.arenaNote : siege ? copy.siegeNote : copy.note;
  byId('arena-method').hidden = !arena;
  const coverage = document.querySelector('[data-i18n="coverage"]');
  coverage.hidden = arena;
  coverage.textContent = siege ? copy.siegeMethod : copy.coverage;
  byId('standard-method').hidden = arena;
  document.querySelector('.intro p').textContent = arena ? copy.arenaIntro : siege ? copy.siegeIntro : copy.intro;
  document.querySelectorAll('[data-game]').forEach(a => a.removeAttribute('aria-current'));
  const mode = arena ? 'minutes' : sort.value;
  byId('sort-label').hidden = arena;
  byId('activity-label').hidden = !arena;
  byId('viewers-heading').textContent = arena ? copy.status : copy.viewers;
  const rows = ranking(snapshot?.rows.filter(row => row.game === game) || [], mode);
  byId('r6-groups').hidden = !siege || !rows.length;
  if (siege) renderSiegeGroups(rows, copy);
  const previous = arena ? snapshot?.arenaHistory || [] : [];
  const term = search.value.trim().toLowerCase().replace(/^@/, '');
  const communityCount = !siege && term && snapshot
    ? snapshot.rows.filter(row => row.community && matchesName(row, term)).length : 0;
  byId('community-match').hidden = !communityCount;
  byId('community-match').textContent = copy.communityMatches(communityCount);
  const matches = row => (!language.value || (row.language ?? 'und') === language.value)
    && (!arena || !activity.value || arenaStatus(row) === activity.value)
    && (!siege || siegeGroup === 'all' || (siegeGroup === 'active' ? row.minutes > 0 : row.community))
    && (siege ? matchesName(row, term) : row.login.includes(term) || row.name.toLowerCase().includes(term));
  const filtered = rows.filter(matches);
  const past = previous.filter(matches);
  renderArenaHistory(past);
  const total = rows.length + previous.length;
  const shown = filtered.length + past.length;
  const empty = !total;
  byId('controls').hidden = empty;
  byId('ranking').hidden = !filtered.length;
  byId('empty').hidden = shown > 0 || (!snapshot && !failed);
  byId('problem').textContent = failed ? copy.failed : empty ? copy.none : copy.noMatch;
  byId('explanation').textContent = failed ? copy.retry : empty ? (arena ? copy.arena : copy.noneText)
    : arena ? copy.arenaChange : siege ? copy.siegeChange : copy.change;
  byId('reset').hidden = empty;
  byId('category').hidden = !empty;
  byId('category').href = 'https://www.twitch.tv/directory/category/' + categories[game];
  const current = document.querySelector('[data-game="' + game + '"]');
  current.setAttribute('aria-current', 'page');
  document.title = current.textContent + ' · ' + copy.title + ' — FPS Girls';
  byId('results').textContent = current.textContent + (empty ? '' : '  ·  ' + copy.count(shown, total));
  for (const key of ['minutes', 'viewers']) {
    const header = byId(key + '-heading');
    if (key === mode) header.setAttribute('aria-sort', 'descending');
    else header.removeAttribute('aria-sort');
  }
  if (snapshot) {
    const date = new Date(snapshot.checked);
    byId('period').textContent = copy.period + date.toLocaleDateString(lang, { dateStyle: 'long', timeZone: 'UTC' });
    byId('outdated').hidden = Date.now() - date.getTime() < 7 * 86400000;
  }
  const max = Math.max(1, ...rows.map(row => row.minutes));
  byId('channels').replaceChildren(...filtered.map(row => channelRow(row, max, mode)));
}

// The game-wide counters have their own clock and never affect the 30-day rankings.
const updateAudience = (() => {
  const panel = byId('r6-audience');
  const counts = byId('r6-counts');
  // An older copy of streamers.html can still be cached during a Pages rollout.
  if (!panel || !counts) return () => {};
  let latest = null, attempted = false, busy = false, due = 0;
  function draw() {
    const copy = COPY[lang];
    const locale = lang === 'ru' ? 'ru-RU' : 'en-GB';
    const clock = new Intl.DateTimeFormat(locale, {timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit'});
    const now = Date.now();
    const stats = [
      [latest?.steam, 'count', 15], [latest?.ubisoft, 'estimate', 90],
      [latest?.twitch, 'viewers', 45], [latest?.twitch, 'channels', 45]
    ];
    counts.replaceChildren(...stats.map(([source, field, ttl], i) => {
      const value = source?.[field], time = source?.time;
      const ok = Number.isSafeInteger(value) && value >= 0 && Number.isSafeInteger(time)
        && time >= now - ttl * 60000 && time <= now + 60000;
      const block = document.createElement('div');
      const label = document.createElement('dt');
      const number = document.createElement('dd');
      const stamp = document.createElement('dd');
      label.textContent = copy.pulseLabels[i];
      number.textContent = ok ? (field === 'estimate' ? '≈ ' : '') + value.toLocaleString(locale) : '—';
      stamp.textContent = ok ? clock.format(time) + ' ' + copy.pulseZone : attempted ? copy.pulseEmpty : copy.pulseWait;
      block.append(label, number, stamp);
      return block;
    }));
  }
  async function update() {
    panel.hidden = game !== 'r6';
    if (panel.hidden) return;
    draw();
    if (busy || document.hidden || Date.now() < due) return;
    busy = true;
    try {
      const response = await fetch('https://fps-girls-discord-bot-production.up.railway.app/api/r6/audience', {
        credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(12000)
      });
      if (response.ok) latest = await response.json();
    } catch { /* Keep the original timestamps, then hide stale values. */ }
    finally {
      attempted = true;
      busy = false;
      due = Date.now() + 55000;
      if (!panel.hidden) draw();
    }
  }
  document.addEventListener('visibilitychange', update);
  setInterval(() => { if (!document.hidden && game === 'r6') update(); }, 60000);
  return update;
})();

function updateControls() {
  updateAudience();
  document.documentElement.lang = lang;
  document.querySelectorAll('.stats-nav a').forEach(anchor => {
    if (anchor.hasAttribute('aria-current')) anchor.setAttribute('href', '');
    else anchor.search = game === 'r6' ? '?game=r6' : '';
  });
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = COPY[lang][el.dataset.i18n]; });
  document.querySelectorAll('[data-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.lang === lang)));
  search.placeholder = game === 'r6' ? COPY[lang].siegeSearch : COPY[lang].search;
  const selected = language.value;
  const channels = snapshot?.rows.filter(row => row.game === game) || [];
  if (game === 'tarkov') channels.push(...(snapshot?.arenaHistory || []));
  const langs = [...new Set(channels.map(row => row.language ?? 'und'))].sort();
  language.replaceChildren(new Option(COPY[lang].all, ''), ...langs.map(code =>
    new Option(code === 'und' ? COPY[lang].unknownLanguage : code.toUpperCase(), code)));
  if (langs.includes(selected)) language.value = selected;
  render();
}

function rememberSelection() {
  const url = new URL(location.href);
  url.searchParams.delete('view');
  url.searchParams.set('game', game);
  if (game === 'r6' && siegeGroup !== 'all') url.searchParams.set('group', siegeGroup);
  else url.searchParams.delete('group');
  if (game !== 'tarkov' && sort.value === 'viewers') url.searchParams.set('sort', 'viewers');
  else url.searchParams.delete('sort');
  try { history.replaceState(null, '', url); } catch { /* Local preview. */ }
}

document.querySelectorAll('[data-game]').forEach(a => a.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  event.preventDefault();
  game = a.dataset.game;
  resetFilters();
  rememberSelection();
  updateControls();
}));
byId('community-match').addEventListener('click', () => {
  game = 'r6';
  siegeGroup = 'community';
  language.value = activity.value = '';
  rememberSelection();
  updateControls();
  search.focus();
});
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  lang = button.dataset.lang;
  try { localStorage.setItem('fpsg-lang', lang); } catch { /* Optional preference. */ }
  updateControls();
}));
sort.addEventListener('change', () => { rememberSelection(); render(); });
language.addEventListener('change', render);
activity.addEventListener('change', render);
document.querySelectorAll('[data-r6]').forEach(button => button.addEventListener('click', () => {
  siegeGroup = button.dataset.r6;
  rememberSelection();
  render();
}));
search.addEventListener('input', render);
byId('reset').addEventListener('click', () => { resetFilters(); rememberSelection(); render(); search.focus(); });

const signal = document.querySelector('.signal');
for (let i = 0; i < 44; i++) {
  const bar = document.createElement('i');
  bar.style.height = 8 + Math.abs(Math.sin(i * 0.22) * Math.cos(i * 0.51)) * 86 + '%';
  signal.append(bar);
}

function validChannel(row) {
  return typeof row.login === 'string' && /^[a-z0-9_]{1,25}$/.test(row.login) &&
    typeof row.name === 'string' && (typeof row.language === 'string'
      || (row.game === 'r6' && row.community === true && row.language === null));
}

function validStats(row) {
  if (row.community && (row.game !== 'r6' || row.community !== true)) return false;
  if (row.minutes === null) return row.community === true && row.viewers === null && !row.source;
  if (!Number.isInteger(row.minutes) || row.minutes <= 0 || row.minutes > 43200) return false;
  if (row.source === 'ttvgirls') return row.community === true && row.viewers === null
    && Number.isInteger(row.recordings) && row.recordings > 0;
  if (!row.source) return Number.isFinite(row.viewers) && row.viewers >= 0;
  if (row.game !== 'tarkov' || row.viewers !== null) return false;
  if (row.source === 'whenwipe') return Number.isInteger(row.streams) && row.streams > 0;
  return row.source === 'twitchvods' && row.videos && Object.keys(row.videos).length > 0 &&
    Object.entries(row.videos).every(([vod, day]) => /^\d+$/.test(vod) && Number.isFinite(Date.parse(day)));
}

function showSnapshot(data) {
  if (!Number.isFinite(Date.parse(data.checked)) || data.days !== 30 || !Array.isArray(data.rows) ||
      !data.rows.every(row => Object.hasOwn(categories, row.game) && validChannel(row)
        && validStats(row))) throw new Error('Invalid snapshot');
  const keys = data.rows.map(row => row.game + '/' + row.login);
  if (new Set(keys).size !== keys.length) throw new Error('Duplicate game channel');
  const history = data.arenaHistory ?? [];
  if (!Array.isArray(history) || !history.every(row => validChannel(row) && !('minutes' in row)
      && Number.isFinite(Date.parse(row.date)) && (['whenwipe', 'report'].includes(row.source)
      || (row.source === 'twitchvods' && /^\d+$/.test(row.vod))))) throw new Error('Invalid Arena history');
  const arenaLogins = data.rows.filter(row => row.game === 'tarkov').concat(history).map(row => row.login);
  if (new Set(arenaLogins).size !== arenaLogins.length) throw new Error('Duplicate Arena channel');
  snapshot = data;
  updateControls();
}

if (legacyArchive) rememberSelection();
updateControls();
fetch('streamers.json', { cache: 'no-cache' }).then(response => {
  if (!response.ok) throw new Error('Data unavailable');
  return response.json();
}).then(showSnapshot).catch(() => { failed = true; render(); });
