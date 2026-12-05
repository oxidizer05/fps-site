'use strict';

const I18N = {
  en: {
    title: game => game + ' tournament scene · Liquipedia — FPS Girls',
    language: 'Language',
    heading: game => game + ' tournament scene',
    intro: game => "Players from women's " + game + " tournaments documented by Liquipedia.",
    nav: 'Counter-Strike stats',
    game: 'Game version',
    faceit: 'FACEIT ranking',
    liquipedia: 'Tournament scene · Liquipedia',
    results: 'Tournament players',
    search: 'Search by nickname',
    searchPlaceholder: 'Enter a nickname',
    year: 'Tournament year',
    allYears: 'All years',
    sort: 'Sort by',
    sortRecent: 'Most recent match',
    sortTournaments: 'Most tournaments',
    sortSeries: 'Most series',
    sortNickname: 'Nickname A–Z',
    loading: 'Loading tournament data…',
    error: 'Could not load tournament data. Try refreshing the page.',
    empty: 'No players match these filters.',
    noData: 'The dataset has no player records yet.',
    player: 'Player',
    country: 'Country',
    team: 'Last known team',
    tournaments: 'Tournaments',
    series: 'Series',
    lastPlayed: 'Last match',
    pagination: 'Pages of results',
    previous: 'Previous',
    next: 'Next',
    pages: (page, total) => 'Page ' + page + ' of ' + total,
    count: (start, end, total, single) => single ? '1 player' : start + '–' + end + ' of ' + total + ' players',
    coverage: 'Data coverage',
    coverageSummary: (from, to, eventsWithRosters, events, seriesWithRosters, series) =>
      from + ' to ' + to + '. Lineups are recorded for ' + eventsWithRosters + ' of ' + events +
      ' tournament pages. Player lineups are recorded for ' + seriesWithRosters + ' of ' + series + ' series.',
    method: 'Tournament totals count Liquipedia pages marked as women’s events, including qualifiers and stages with their own pages. The tournament’s end date determines its year. Series and last-match dates use completed matches with recorded players. A player listed in a tournament roster can have zero confirmed series. Nickname variants can appear as separate records. The last known team is based on the selected tournament years.',
    source: 'Data from',
    contributors: 'Liquipedia and its contributors',
    updated: date => 'Updated ' + date,
    profile: nickname => nickname + ' on Liquipedia',
    event: nickname => 'Source tournament for ' + nickname + ' on Liquipedia',
    eventLink: 'Source tournament',
  },
  ru: {
    title: game => 'Турнирная сцена ' + game + ' · Liquipedia — FPS Girls',
    language: 'Язык',
    heading: game => 'Турнирная сцена ' + game,
    intro: game => 'Участники женских турниров ' + game + ', задокументированных в Liquipedia.',
    nav: 'Статистика Counter-Strike',
    game: 'Версия игры',
    faceit: 'Рейтинг FACEIT',
    liquipedia: 'Турнирная сцена · Liquipedia',
    results: 'Участники турниров',
    search: 'Поиск по нику',
    searchPlaceholder: 'Введи ник',
    year: 'Год турнира',
    allYears: 'Все годы',
    sort: 'Сортировка',
    sortRecent: 'Последний матч',
    sortTournaments: 'Больше турниров',
    sortSeries: 'Больше серий',
    sortNickname: 'По нику',
    loading: 'Загружаем турнирные данные…',
    error: 'Не удалось загрузить данные о турнирах. Попробуй обновить страницу.',
    empty: 'По этим фильтрам никого не найдено.',
    noData: 'В выборке пока нет данных об игроках.',
    player: 'Игрок',
    country: 'Страна',
    team: 'Последняя известная команда',
    tournaments: 'Турниры',
    series: 'Серии',
    lastPlayed: 'Последний матч',
    pagination: 'Страницы результатов',
    previous: 'Назад',
    next: 'Далее',
    pages: (page, total) => 'Страница ' + page + ' из ' + total,
    count: (start, end, total, single) => single ? 'Найден 1 игрок' : 'Показано ' + start + '–' + end + ' из ' + total,
    coverage: 'Охват данных',
    coverageSummary: (from, to, eventsWithRosters, events, seriesWithRosters, series) =>
      'С ' + from + ' по ' + to + '. Составы есть для ' + eventsWithRosters + ' из ' + events +
      ' турнирных страниц. Игроки указаны для ' + seriesWithRosters + ' из ' + series + ' серий.',
    method: 'Турниры считаем по страницам, которые Liquipedia пометила как женские. Квалификации и стадии с отдельными страницами тоже входят в подсчёт. Год определяем по дате окончания турнира. Серии и дату последнего матча считаем по завершённым матчам с указанными игроками. Игрок из списка участников может иметь ноль подтверждённых серий. Варианты написания ника могут отображаться отдельными строками. Команда указана по последней записи за выбранные годы турниров.',
    source: 'Данные',
    contributors: 'Liquipedia и её участников',
    updated: date => 'Обновлено ' + date,
    profile: nickname => nickname + ' в Liquipedia',
    event: nickname => 'Турнир-источник для ' + nickname + ' в Liquipedia',
    eventLink: 'Страница турнира',
  },
};

const PAGE_SIZE = 24;
const GAMES = { cs2: 'CS2', csgo: 'CS:GO' };
const snapshots = new Map();
const pendingLoads = new Map();
const gameStates = Object.fromEntries(Object.keys(GAMES).map(game =>
  [game, { search: '', year: '', sort: 'lastPlayed', page: 1 }]));
const LIQUIPEDIA = 'https://liquipedia.net/counterstrike/';
const dom = Object.fromEntries(
  ['filters', 'search', 'year', 'sort', 'results-status', 'players', 'rows',
    'pagination', 'previous', 'pages', 'next', 'coverage', 'updated']
    .map(id => [id, document.getElementById(id)]),
);

let lang = 'en';
let game = new URLSearchParams(location.search).get('game');
if (!Object.hasOwn(GAMES, game)) game = 'cs2';
let loadVersion = 0;
let snapshot;
let loadError = false;
let page = 1;

function setLanguage(language) {
  lang = Object.hasOwn(I18N, language) ? language : 'en';
  updateLabels();
  render();
}

function updateLabels() {
  const messages = I18N[lang];
  document.documentElement.lang = lang;
  document.title = messages.title(GAMES[game]);
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const message = messages[element.dataset.i18n];
    element.textContent = typeof message === 'function' ? message(GAMES[game]) : message;
  });
  document.querySelectorAll('[data-placeholder]').forEach(element => {
    element.placeholder = messages[element.dataset.placeholder];
  });
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
  document.querySelectorAll('[data-game]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.game === game));
  });
}

function initialLanguage() {
  try {
    const saved = localStorage.getItem('fpsg-lang');
    if (Object.hasOwn(I18N, saved)) return saved;
  } catch {
    // The language control still works when storage is unavailable.
  }
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  return languages.some(value => /^(ru|be|kk|ky|uz|tg)\b/i.test(value)) ? 'ru' : 'en';
}

function normalize(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

function totalsByYear(years) {
  const total = { team: null, tournaments: 0, series: 0, lastPlayed: null };
  let lastTeam = '';
  let lastSeen = '';
  for (const year of Object.values(years)) {
    total.tournaments += year.tournaments;
    total.series += year.series;
    if (year.lastPlayed && (!total.lastPlayed || year.lastPlayed > total.lastPlayed)) {
      total.lastPlayed = year.lastPlayed;
    }
    if (year.team && year.lastSeen > lastTeam) {
      total.team = year.team;
      lastTeam = year.lastSeen;
    }
    if (year.sourcePage && year.lastSeen > lastSeen) {
      total.sourcePage = year.sourcePage;
      lastSeen = year.lastSeen;
    }
  }
  return total;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function countryName(country, countryNames) {
  if (!country) return '—';
  return /^[A-Z]{2}$/i.test(country)
    ? countryNames.of(country.toUpperCase()) || country
    : country;
}

function wikiUrl(pageTitle) {
  if (typeof pageTitle !== 'string' || !pageTitle.trim()) return null;
  const segments = pageTitle.trim().replaceAll(' ', '_').split('/');
  if (segments.some(segment => !segment || segment === '.' || segment === '..')) return null;
  return LIQUIPEDIA + segments.map(encodeURIComponent).join('/');
}

function link(url, text, label) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.textContent = text;
  anchor.setAttribute('aria-label', label);
  return anchor;
}

function cell(row, column, value) {
  const element = row.insertCell();
  element.className = column;
  element.setAttribute('role', 'cell');
  if (['team', 'tournaments', 'series', 'lastPlayed'].includes(column)) {
    const label = document.createElement('span');
    label.className = 'mobile-label';
    label.textContent = I18N[lang][column];
    label.setAttribute('aria-hidden', 'true');
    element.append(label);
  }
  element.append(value);
  if (column === 'tournaments' || column === 'series') element.classList.add('number');
  if (column === 'lastPlayed') element.classList.add('date');
}

function createRow(player, stats, countryNames, number) {
  const messages = I18N[lang];
  const row = document.createElement('tr');
  row.setAttribute('role', 'row');
  const profile = wikiUrl(player.page);
  const source = profile ? null : wikiUrl(stats.sourcePage);
  const name = profile ? link(profile, player.nickname, messages.profile(player.nickname)) : player.nickname;
  const team = document.createDocumentFragment();
  if (stats.team) team.append(stats.team);
  if (source) {
    const sourceLink = link(source, stats.team ? '↗' : messages.eventLink, messages.event(player.nickname));
    sourceLink.className = 'event-link';
    sourceLink.title = messages.eventLink;
    team.append(sourceLink);
  }
  if (!team.hasChildNodes()) team.append('—');
  cell(row, 'player', name);
  cell(row, 'country', countryName(player.country, countryNames));
  cell(row, 'team', team);
  cell(row, 'tournaments', number.format(stats.tournaments));
  cell(row, 'series', number.format(stats.series));
  cell(row, 'lastPlayed', formatDate(stats.lastPlayed));
  return row;
}

function renderCoverage(number, messages) {
  const { coverage, updatedAt } = snapshot;
  dom.coverage.textContent = messages.coverageSummary(
    formatDate(coverage.from), formatDate(coverage.to),
    number.format(coverage.tournamentsWithRosters), number.format(coverage.tournaments),
    number.format(coverage.seriesWithRosters), number.format(coverage.series),
  );
  dom.updated.textContent = messages.updated(formatDate(updatedAt));
}

function render() {
  const messages = I18N[lang];
  if (!snapshot) {
    dom.filters.hidden = true;
    dom.players.hidden = true;
    dom.pagination.hidden = true;
    dom.rows.replaceChildren();
    dom.coverage.textContent = '';
    dom.updated.textContent = '';
    dom['results-status'].textContent = loadError ? messages.error : messages.loading;
    return;
  }

  dom.filters.hidden = snapshot.players.length === 0;
  const number = new Intl.NumberFormat(lang);
  const countryNames = new Intl.DisplayNames(lang, { type: 'region' });
  const names = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
  const query = normalize(dom.search.value.trim());
  const year = dom.year.value;
  const order = dom.sort.value;
  const rows = snapshot.players
    .map(player => ({ player, stats: year ? player.years[year] : player.total }))
    .filter(({ player, stats }) => stats && player.searchName.includes(query));

  rows.sort((a, b) => {
    if (order === 'lastPlayed') {
      const dates = (b.stats.lastPlayed || '').localeCompare(a.stats.lastPlayed || '');
      if (dates) return dates;
    } else if (order !== 'nickname') {
      const difference = b.stats[order] - a.stats[order];
      if (difference) return difference;
    }
    return names.compare(a.player.nickname, b.player.nickname);
  });

  const count = rows.length;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  page = Math.min(page, totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, count);
  dom['results-status'].textContent = count
    ? messages.count(number.format(start + 1), number.format(end), number.format(count), count === 1)
    : (snapshot.players.length ? messages.empty : messages.noData);
  dom.players.hidden = !count;
  dom.rows.replaceChildren(...rows.slice(start, end)
    .map(({ player, stats }) => createRow(player, stats, countryNames, number)));
  dom.pagination.hidden = totalPages === 1;
  dom.previous.disabled = page === 1;
  dom.next.disabled = page === totalPages;
  dom.pages.textContent = messages.pages(number.format(page), number.format(totalPages));
  renderCoverage(number, messages);
}

function changePage(offset) {
  page += offset;
  render();
  dom['results-status'].focus();
}

function saveGameState() {
  if (!snapshot) return;
  gameStates[game] = { search: dom.search.value, year: dom.year.value,
    sort: dom.sort.value, page };
}

function showSnapshot(data) {
  snapshot = data;
  const state = gameStates[game];
  const allYears = document.createElement('option');
  allYears.value = '';
  allYears.dataset.i18n = 'allYears';
  allYears.textContent = I18N[lang].allYears;
  dom.year.replaceChildren(allYears);
  for (const year of data.years) {
    const option = document.createElement('option');
    option.value = year;
    option.textContent = year;
    dom.year.append(option);
  }
  dom.year.value = data.years.includes(state.year) ? state.year : '';
  dom.search.value = state.search;
  dom.sort.value = state.sort;
  page = state.page;
}

function loadSnapshot(selectedGame) {
  if (snapshots.has(selectedGame)) return Promise.resolve(snapshots.get(selectedGame));
  if (pendingLoads.has(selectedGame)) return pendingLoads.get(selectedGame);
  const request = (async () => {
    const response = await fetch('liquipedia-' + selectedGame + '.json');
    if (!response.ok) throw new Error('Snapshot unavailable');
    const data = await response.json();
    if (data.version !== 1 || data.game !== selectedGame || !data.coverage || !Array.isArray(data.players)) {
      throw new Error('Unexpected snapshot format');
    }
    const years = new Set();
    const players = data.players.map(player => {
      Object.keys(player.years).forEach(year => years.add(year));
      return { ...player, searchName: normalize(player.nickname), total: totalsByYear(player.years) };
    });
    const result = { ...data, players, years: [...years].sort().reverse() };
    snapshots.set(selectedGame, result);
    return result;
  })().finally(() => pendingLoads.delete(selectedGame));
  pendingLoads.set(selectedGame, request);
  return request;
}

async function selectGame(selectedGame, updateUrl = true) {
  if (!Object.hasOwn(GAMES, selectedGame)) return;
  saveGameState();
  game = selectedGame;
  const version = ++loadVersion;
  snapshot = undefined;
  loadError = false;
  updateLabels();
  if (updateUrl) {
    const url = new URL(location.href);
    url.searchParams.set('game', game);
    history.replaceState(null, '', url);
  }
  if (snapshots.has(game)) {
    showSnapshot(snapshots.get(game));
    render();
    return;
  }
  render();
  try {
    const data = await loadSnapshot(selectedGame);
    if (version !== loadVersion) return;
    showSnapshot(data);
  } catch {
    if (version !== loadVersion) return;
    loadError = true;
  }
  render();
}

for (const [control, event] of [[dom.search, 'input'], [dom.year, 'change'], [dom.sort, 'change']]) {
  control.addEventListener(event, () => {
    page = 1;
    render();
  });
}
dom.previous.addEventListener('click', () => changePage(-1));
dom.next.addEventListener('click', () => changePage(1));
document.querySelectorAll('[data-lang]').forEach(button => {
  button.addEventListener('click', () => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem('fpsg-lang', lang); } catch {
      // The selected language remains active for this visit.
    }
  });
});

document.querySelectorAll('[data-game]').forEach(button => {
  button.addEventListener('click', () => selectGame(button.dataset.game));
});

setLanguage(initialLanguage());
selectGame(game, false);
