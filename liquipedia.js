'use strict';

const I18N = {
  en: {
    title: 'Tournament scene · Liquipedia — FPS Girls',
    language: 'Language',
    heading: 'Tournament scene',
    intro: 'Choose a game to explore its tournament statistics.',
    nav: 'Player statistics',
    games: 'Tournament games',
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
    title: 'Турнирная сцена · Liquipedia — FPS Girls',
    language: 'Язык',
    heading: 'Турнирная сцена',
    intro: 'Выбери игру, чтобы посмотреть её турнирную статистику.',
    nav: 'Статистика игроков',
    games: 'Игры в турнирной статистике',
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
const GAMES = {
  cs2: {
    wiki: 'https://liquipedia.net/counterstrike/',
    sourcePage: 'Female_Tournaments',
    en: {
      title: 'CS2 tournament scene · Liquipedia — FPS Girls',
      heading: 'CS2 tournament scene',
      intro: "Players from women's Counter-Strike 2 tournaments documented by Liquipedia.",
    },
    ru: {
      title: 'Турнирная сцена CS2 · Liquipedia — FPS Girls',
      heading: 'Турнирная сцена CS2',
      intro: 'Участники женских турниров Counter-Strike 2, задокументированных в Liquipedia.',
    },
  },
  valorant: {
    wiki: 'https://liquipedia.net/valorant/',
    sourcePage: 'Game_Changers_Tournaments',
    en: {
      title: 'VALORANT tournament scene · Liquipedia — FPS Girls',
      heading: 'VALORANT tournament scene',
      intro: 'Players from Game Changers tournaments documented by Liquipedia.',
      method: 'The dataset covers selected Game Changers tournaments documented by Liquipedia. Qualifiers and stages count when included as separate tournament pages. The tournament’s end date determines its year. Series and last-match dates use completed matches with recorded players. A player listed in a tournament roster can have zero confirmed series. Nickname variants can appear as separate records. The last known team is based on the selected tournament years.',
    },
    ru: {
      title: 'Турнирная сцена VALORANT · Liquipedia — FPS Girls',
      heading: 'Турнирная сцена VALORANT',
      intro: 'Участники турниров Game Changers по данным Liquipedia.',
      method: 'В выборку входят отдельные турниры Game Changers из Liquipedia. Квалификации и стадии учитываются, когда их страницы входят в выборку. Год определяем по дате окончания турнира. Серии и дату последнего матча считаем по завершённым матчам с указанными игроками. У игрока из состава может быть ноль подтверждённых серий. Варианты написания ника могут отображаться отдельными строками. Команда указана по последней записи за выбранные годы.',
    },
  },
};
const requestedGame = new URLSearchParams(location.search).get('game');
const game = Object.hasOwn(GAMES, requestedGame) ? requestedGame : null;
const gameConfig = GAMES[game];
const dom = Object.fromEntries(
  ['game-stats', 'filters', 'search', 'year', 'sort', 'results-status', 'players', 'rows',
    'pagination', 'previous', 'pages', 'next', 'coverage', 'updated', 'liquipedia-source']
    .map(id => [id, document.getElementById(id)]),
);

let lang = 'en';
let snapshot;
let loadError = false;
let page = 1;

function setLanguage(language) {
  lang = Object.hasOwn(I18N, language) ? language : 'en';
  const messages = { ...I18N[lang], ...gameConfig?.[lang] };
  document.documentElement.lang = lang;
  document.title = messages.title;
  document.querySelector('meta[name="description"]').content = messages.intro;
  document.querySelectorAll('[data-i18n]').forEach(element => {
    element.textContent = messages[element.dataset.i18n];
  });
  document.querySelectorAll('[data-placeholder]').forEach(element => {
    element.placeholder = messages[element.dataset.placeholder];
  });
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
  render();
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
  return gameConfig.wiki + segments.map(encodeURIComponent).join('/');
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
  if (!gameConfig) return;
  const messages = I18N[lang];
  if (!snapshot) {
    dom['results-status'].textContent = loadError ? messages.error : messages.loading;
    return;
  }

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

async function load() {
  try {
    const response = await fetch('liquipedia-' + game + '.json');
    if (!response.ok) throw new Error('Snapshot unavailable');
    const data = await response.json();
    if (data.version !== 1 || data.game !== game || !data.coverage || !Array.isArray(data.players)) {
      throw new Error('Unexpected snapshot format');
    }

    const years = new Set();
    const players = data.players.map(player => {
      Object.keys(player.years).forEach(year => years.add(year));
      return { ...player, searchName: normalize(player.nickname), total: totalsByYear(player.years) };
    });
    for (const year of [...years].sort().reverse()) {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      dom.year.append(option);
    }
    snapshot = { ...data, players };
    dom.filters.hidden = players.length === 0;
  } catch {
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

document.querySelectorAll('.game-nav [data-game]').forEach(anchor => {
  if (anchor.dataset.game === game) anchor.setAttribute('aria-current', 'page');
  else anchor.removeAttribute('aria-current');
});
setLanguage(initialLanguage());

if (gameConfig) {
  document.querySelector('.game-nav').classList.remove('game-chooser');
  dom['liquipedia-source'].href = wikiUrl(gameConfig.sourcePage);
  dom['game-stats'].hidden = false;
  load();
}
