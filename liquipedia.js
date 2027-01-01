'use strict';

const I18N = {
  en: {
    title: 'Tournament scene · Liquipedia — FPS Girls',
    language: 'Language',
    heading: 'Tournament scene',
    intro: 'Choose a game to explore its tournament statistics.',
    nav: 'Player statistics',
    games: 'Tournament games',
    r6Selection: 'Women’s and open events',
    tarkovSelection: 'Mixed rosters',
    csVersions: 'Counter-Strike version',
    faceit: 'FACEIT ranking',
    liquipedia: 'Tournament scene · Liquipedia',
    streamers: 'Streamers',
    results: 'Tournament players',
    search: 'Search by nickname',
    searchPlaceholder: 'Enter a nickname',
    year: 'Tournament year',
    allYears: 'All years',
    region: 'Region',
    allRegions: 'All regions',
    northAmerica: 'North America',
    latinAmerica: 'Latin America',
    europe: 'Europe',
    mena: 'Middle East and North Africa',
    asia: 'Asia',
    oceania: 'Oceania',
    otherRegion: 'Other region',
    unknownRegion: 'Unknown region',
    teamPlaceholder: 'Enter a team name',
    activity: 'Activity',
    anyDate: 'Any date',
    last90Days: 'Last 90 days',
    bestResult: 'Best result',
    closePlayer: 'Close',
    recentTournaments: 'Recent tournaments',
    noRecent: 'No tournament history in this period.',
    noSeriesRecord: 'No confirmed win–loss record in this period.',
    seriesRecord: (wins, losses, percent) => wins + ' wins · ' + losses + ' losses · ' + percent + ' win rate',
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
    r6Selection: 'Женские и общие турниры',
    tarkovSelection: 'Смешанные составы',
    csVersions: 'Версия Counter-Strike',
    faceit: 'Рейтинг FACEIT',
    liquipedia: 'Турнирная сцена · Liquipedia',
    streamers: 'Стримерши',
    results: 'Участники турниров',
    search: 'Поиск по нику',
    searchPlaceholder: 'Введи ник',
    year: 'Год турнира',
    allYears: 'Все годы',
    region: 'Регион',
    allRegions: 'Все регионы',
    northAmerica: 'Северная Америка',
    latinAmerica: 'Латинская Америка',
    europe: 'Европа',
    mena: 'Ближний Восток и Северная Африка',
    asia: 'Азия',
    oceania: 'Океания',
    otherRegion: 'Другой регион',
    unknownRegion: 'Регион неизвестен',
    teamPlaceholder: 'Введи название команды',
    activity: 'Активность',
    anyDate: 'За всё время',
    last90Days: 'За последние 90 дней',
    bestResult: 'Лучший результат',
    closePlayer: 'Закрыть',
    recentTournaments: 'Последние турниры',
    noRecent: 'За этот период нет истории турниров.',
    noSeriesRecord: 'За этот период нет подтверждённого баланса серий.',
    seriesRecord: (wins, losses, percent) => 'Победы ' + wins + ' · поражения ' + losses + ' · ' + percent + ' побед',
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
const ROSTER_LABELS = {
  en: {
    series: 'Series listings',
    country: 'Country / region',
    teamPlaceholder: 'Team name',
    lastPlayed: 'Latest series',
    sortSeries: 'Most listings',
    sortRecent: 'Latest series',
    activity: 'Series listings',
    bestResult: 'Best team finish',
    recentTournaments: 'Tournament history',
    tournamentOnly: 'Tournament roster only',
    substitute: 'Listed as a substitute',
    listed: count => 'Series listings ' + count,
    teamPrize: prize => 'Team prize ' + prize,
    openEvent: 'Open event',
    womensEvent: 'Women’s event',
    noSeriesRecord: 'No team results with a series roster in this period.',
    seriesRecord: (wins, losses, percent) => 'Team results in listed series · ' + wins + ' wins · ' +
      losses + ' losses · ' + percent + ' win rate.',
    rosterNote: 'Series rosters can include substitutes. A listing does not confirm play.',
    coverageSummary: (from, to, pages, total, listed, series) =>
      from + ' to ' + to + '. Players in this selection appear on ' + pages + ' of ' + total +
      ' tournament pages and in ' + listed + ' of ' + series + ' completed series reviewed.',
  },
  ru: {
    series: 'Заявки на серии',
    country: 'Страна / регион',
    teamPlaceholder: 'Название',
    last90Days: '90 дней',
    lastPlayed: 'Последняя серия',
    sortSeries: 'Больше заявок',
    sortRecent: 'По дате серии',
    activity: 'Заявки на серии',
    bestResult: 'Лучшее место команды',
    recentTournaments: 'История турниров',
    tournamentOnly: 'Только в заявке на турнир',
    substitute: 'Указана как запасная',
    listed: count => 'Заявок на серии ' + count,
    teamPrize: prize => 'Призовые команды ' + prize,
    openEvent: 'Общий турнир',
    womensEvent: 'Женский турнир',
    noSeriesRecord: 'За этот период нет результатов команды с указанием состава на серию.',
    seriesRecord: (wins, losses, percent) => 'Командные результаты по заявкам · побед ' + wins +
      ' · поражений ' + losses + ' · ' + percent + ' побед.',
    rosterNote: 'В заявке могут быть запасные. Запись в составе не подтверждает выход на игру.',
    coverageSummary: (from, to, pages, total, listed, series) =>
      'С ' + from + ' по ' + to + '. Участницы выборки указаны на ' + pages + ' из ' + total +
      ' проверенных турнирных страниц и в заявках на ' + listed + ' из ' + series + ' завершённых серий.',
  },
};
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
  csgo: {
    wiki: 'https://liquipedia.net/counterstrike/',
    sourcePage: 'Female_Tournaments',
    en: {
      title: 'CS:GO tournament scene · Liquipedia — FPS Girls',
      heading: 'CS:GO tournament scene',
      intro: "Players from women's Counter-Strike: Global Offensive tournaments documented by Liquipedia.",
      noRecent: 'Tournament history is not included in this archive for the selected period.',
      noSeriesRecord: 'Win–loss records are not included in this archive for the selected period.',
    },
    ru: {
      title: 'Турнирная сцена CS:GO · Liquipedia — FPS Girls',
      heading: 'Турнирная сцена CS:GO',
      intro: 'Участники женских турниров Counter-Strike: Global Offensive, задокументированных в Liquipedia.',
      noRecent: 'В архиве нет истории турниров за выбранный период.',
      noSeriesRecord: 'В архиве нет баланса побед и поражений за выбранный период.',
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
  r6: {
    wiki: 'https://liquipedia.net/rainbowsix/',
    sourcePage: 'User:R6Female/R6Female',
    rosterHistory: true,
    en: {
      ...ROSTER_LABELS.en,
      title: 'Rainbow Six Siege tournament scene · Liquipedia — FPS Girls',
      heading: 'Rainbow Six Siege',
      intro: 'Women’s tournament rosters and selected players in open events. Series listings include substitutes.',
      platform: 'Platform',
      allPlatforms: 'All',
      pc: 'PC',
      aliases: 'Other nicknames',
      archiveHeading: count => 'Tournament archive · ' + count,
      coverage: 'Player data across all platforms',
      archiveNote: 'Filter the archive by platform and tournament year. Events marked “Archive only” do not contribute to player stats.',
      organizerSource: 'R6 Female history on Liquipedia',
      mixed: 'Mixed event',
      showmatch: 'Showmatch',
      archiveOnly: 'Archive only',
      rosterMissing: 'The archive lists these events, but LiquipediaDB has no verified player rosters for this platform yet.',
      method: 'We track Circuito Feminino, XP Women’s League, CCS Women’s League, Rally Point, Copa Girls On Six, Project Eris, Project Athena and R6 Female. Open events include only individually verified players. The archive also links to mixed events and a showmatch outside the player totals. Each tournament, qualifier or stage page counts in the year it ended. Series totals and dates use completed series with a roster listing. We keep platforms separate. Aliases and ambiguous names can appear as separate rows. Placements and prize money belong to the team.',
    },
    ru: {
      ...ROSTER_LABELS.ru,
      title: 'Турнирная сцена Rainbow Six Siege · Liquipedia — FPS Girls',
      heading: 'Rainbow Six Siege',
      intro: 'Составы женских турниров и выступления отдельных участниц на общих турнирах. В заявки на серии могут входить запасные.',
      platform: 'Платформа',
      allPlatforms: 'Все',
      pc: 'ПК',
      aliases: 'Другие ники',
      archiveHeading: count => 'Архив турниров · ' + count,
      coverage: 'Охват статистики игроков по всем платформам',
      archiveNote: 'Архив можно отфильтровать по платформе и году турнира. Страницы с пометкой «Только архив» не влияют на показатели игроков.',
      organizerSource: 'История R6 Female на Liquipedia',
      mixed: 'Смешанный турнир',
      showmatch: 'Шоу-матч',
      archiveOnly: 'Только архив',
      rosterMissing: 'Для этой платформы есть страницы турниров. Подтверждённых составов в LiquipediaDB пока нет.',
      method: 'В выборку входят Circuito Feminino, XP Women’s League, CCS Women’s League, Rally Point, Copa Girls On Six, Project Eris, Project Athena и R6 Female. На общих турнирах учитываем только проверенных участниц. В архиве также есть ссылки на смешанные турниры и шоу-матч вне статистики игроков. Турниры, квалификации и этапы с отдельными страницами относим к году завершения. Даты и число серий берём из заявок на завершённые серии. Платформы учитываем раздельно. Варианты ника и спорные совпадения могут идти отдельными строками. Места и призовые относятся к команде.',
    },
  },
  tarkov: {
    wiki: 'https://liquipedia.net/tarkovarena/',
    sourcePage: 'Portal:Tournaments',
    rosterHistory: true,
    en: {
      ...ROSTER_LABELS.en,
      title: 'Tarkov Arena tournament scene · Liquipedia — FPS Girls',
      heading: 'Tarkov Arena',
      intro: 'Selected women in mixed rosters at Escape from Tarkov: Arena events. Series listings include substitutes.',
      method: 'FPS Girls verifies player IDs manually and checks them against completed team tournaments on Liquipedia each week. The list is partial. Each tournament page counts in the year the event ended. Series totals and dates use completed series with a roster listing. Placements and prize money belong to the team.',
    },
    ru: {
      ...ROSTER_LABELS.ru,
      title: 'Турнирная сцена Tarkov Arena · Liquipedia — FPS Girls',
      heading: 'Tarkov Arena',
      intro: 'Участницы смешанных составов на турнирах Escape from Tarkov: Arena. В заявки на серии могут входить запасные.',
      method: 'FPS Girls вручную проверяет список участниц и каждую неделю сверяет их идентификаторы с составами завершённых командных турниров Liquipedia. Список пока неполный. Турниры считаем по страницам за год завершения. Даты и число серий берём из заявок на завершённые серии. Места и призовые относятся к команде.',
    },
  },
  apex: {
    wiki: 'https://liquipedia.net/apexlegends/',
    sourcePage: 'Celestial_Cup',
    en: {
      title: 'Apex Legends tournament scene · Liquipedia — FPS Girls',
      heading: 'Apex Legends tournament scene',
      intro: 'Players from selected women’s Apex Legends tournaments documented by Liquipedia.',
      series: 'Lobbies',
      lastPlayed: 'Last lobby',
      sortRecent: 'Most recent lobby',
      sortSeries: 'Most lobbies',
      recordedLobbies: count => 'Confirmed lobbies: ' + count,
      noRecordedLobbies: 'No confirmed lobbies in this period.',
      recordedGames: count => 'Confirmed games: ' + count,
      bestLobbyPlace: place => 'Best lobby placement: ' + place,
      lobbyGames: count => 'Games recorded across these lobbies: ' + count + '.',
      coverageSummary: (from, to, eventsWithRosters, events, lobbiesWithPlayers, lobbies) =>
        from + ' to ' + to + '. Lineups are recorded for ' + eventsWithRosters + ' of ' + events +
        ' tournament pages. Player appearances are recorded for ' + lobbiesWithPlayers + ' of ' + lobbies + ' lobbies.',
      method: 'This selection covers Celestial Cup 2026, the Celes Women’s League Season 1 final and the Queen’s Cup Season 5 final. Tournament years use the end date. Lobbies count recorded player appearances. The player card shows game counts when individual appearances are recorded and lobby placements when available. The best result in the table is the team’s tournament finish. The last known team is based on the selected tournament years.',
    },
    ru: {
      title: 'Турнирная сцена Apex Legends · Liquipedia — FPS Girls',
      heading: 'Турнирная сцена Apex Legends',
      intro: 'Участники выбранных женских турниров Apex Legends по данным Liquipedia.',
      series: 'Лобби',
      lastPlayed: 'Последнее лобби',
      sortRecent: 'Последнее лобби',
      sortSeries: 'Больше лобби',
      recordedLobbies: count => 'Подтверждённые лобби: ' + count,
      noRecordedLobbies: 'За этот период нет подтверждённых лобби.',
      recordedGames: count => 'Подтверждённые игры: ' + count,
      bestLobbyPlace: place => 'Лучшее место в лобби: ' + place,
      lobbyGames: count => 'Зафиксировано игр внутри этих лобби: ' + count + '.',
      coverageSummary: (from, to, eventsWithRosters, events, lobbiesWithPlayers, lobbies) =>
        'С ' + from + ' по ' + to + '. Составы есть для ' + eventsWithRosters + ' из ' + events +
        ' турнирных страниц. Игроки указаны для ' + lobbiesWithPlayers + ' из ' + lobbies + ' лобби.',
      method: 'В выборку входят Celestial Cup 2026, финал первого сезона Celes Women’s League и финал пятого сезона Queen’s Cup. Год определяем по дате окончания турнира. Лобби считаем по записям об участии игрока. В карточке показываем количество игр с подтверждённым участием и лучшее место в лобби при наличии данных. Лучший результат в таблице показывает итоговое место команды на турнире. Команда указана по последней записи за выбранные годы.',
    },
  },
};
const requestedGame = new URLSearchParams(location.search).get('game');
const game = Object.hasOwn(GAMES, requestedGame) ? requestedGame : null;
const gameConfig = GAMES[game];
const isCounterStrike = game === 'cs2' || game === 'csgo';
const platformChoices = [['platform-all', ''], ['platform-pc', 'PC'], ['platform-ps4', 'PS4']];
const dom = Object.fromEntries(
  ['game-stats', 'filters', 'search', 'year', 'region', 'team-search', 'activity', 'sort',
    'results-status', 'players', 'rows', 'pagination', 'previous', 'pages', 'next', 'coverage',
    'updated', 'cs-versions', 'liquipedia-source', 'player-dialog', 'player-dialog-title', 'player-dialog-period',
    'player-dialog-record', 'player-dialog-tournaments', 'player-dialog-source',
    'r6-history', 'platform-all', 'platform-pc', 'platform-ps4', 'r6-archive', 'archive-heading', 'archive-events']
    .map(id => [id, document.getElementById(id)]),
);

let lang = 'en';
let snapshot;
let loadError = false;
let page = 1;
let platform = '';
let archiveView = '';

function gameMessages() {
  return { ...I18N[lang], ...gameConfig?.[lang] };
}

function setLanguage(language) {
  lang = Object.hasOwn(I18N, language) ? language : 'en';
  const messages = gameMessages();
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

function regionLookup() {
  if (typeof leaderboardRegion !== 'function') return null;
  const english = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
  // Liquipedia usually gives country names instead of ISO codes.
  const codes = new Map(Object.entries({
    'hong kong': 'hk', turkey: 'tr', palestine: 'ps', myanmar: 'mm',
    'bosnia and herzegovina': 'ba', wales: 'gb', scotland: 'gb', england: 'gb', macau: 'mo',
  }));
  for (const code of leaderboardCountryRegions.keys()) {
    const name = english.of(code.toUpperCase());
    if (name) codes.set(normalize(name), code);
  }
  return country => {
    const name = typeof country === 'string' ? country.trim() : '';
    const code = codes.get(normalize(name));
    const region = name === 'Europe' ? 'eu' : name === 'North America' ? 'na' : leaderboardRegion(code || name);
    const localize = gameConfig.rosterHistory && code && !['England', 'Wales', 'Scotland'].includes(name);
    return { region, displayCountry: localize ? code : country };
  };
}

function placeBounds(value) {
  const match = /^([1-9]\d*)(?:[–-]([1-9]\d*))?$/.exec(value);
  if (!match) return [];
  const start = Number(match[1]);
  const end = Number(match[2] || match[1]);
  return end >= start ? [start, end] : [];
}

function formatPlace(value) {
  const [start, end] = placeBounds(value);
  if (!start) return '';
  const place = start === end ? String(start) : start + '–' + end;
  if (lang === 'ru') return place + '-е место';
  const ordinal = value => value + (['11', '12', '13'].includes(String(value).slice(-2))
    ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[value % 10] || 'th'));
  return start === end ? ordinal(start) : ordinal(start) + '–' + ordinal(end);
}

function eventFor(events, tournamentPage) {
  return Object.hasOwn(events, tournamentPage) ? events[tournamentPage] : {};
}

function tierRank(tier) {
  const letter = /^([SABCD])-Tier$/i.exec(tier)?.[1];
  return letter ? 'SABCD'.indexOf(letter.toUpperCase()) : Infinity;
}

function compareEventRecency(a, b, events) {
  const left = eventFor(events, a.page).date || '';
  const right = eventFor(events, b.page).date || '';
  return (left < right ? 1 : left > right ? -1 : 0) || (a.page < b.page ? -1 : a.page > b.page ? 1 : 0);
}

function compareBestResults(a, b, events) {
  const [aStart, aEnd] = placeBounds(a.place);
  const [bStart, bEnd] = placeBounds(b.place);
  return aStart - bStart || aEnd - bEnd ||
    tierRank(eventFor(events, a.page).tier) - tierRank(eventFor(events, b.page).tier) ||
    compareEventRecency(a, b, events);
}

function hasSeriesRecord(stats) {
  return [stats.wins, stats.losses].every(count => Number.isInteger(count) && count >= 0);
}

function totalsByYear(years, events) {
  const total = { team: null, tournaments: 0, series: 0, lastPlayed: null };
  const seasons = Object.values(years);
  const completeSeriesRecord = seasons.every(hasSeriesRecord);
  const recent = new Map();
  let lastTeam = '';
  let lastSeen = '';
  if (completeSeriesRecord) {
    total.wins = 0;
    total.losses = 0;
  }
  for (const year of seasons) {
    if (completeSeriesRecord) {
      total.wins += year.wins;
      total.losses += year.losses;
    }
    const best = year.bestResult;
    if (best?.page && placeBounds(best.place).length &&
        (!total.bestResult || compareBestResults(best, total.bestResult, events) < 0)) {
      total.bestResult = best;
    }
    if (game === 'apex') {
      if (Number.isInteger(year.games) && year.games > 0) total.games = (total.games || 0) + year.games;
      const lobby = year.bestLobbyResult;
      if (lobby?.page && placeBounds(lobby.place).length &&
          (!total.bestLobbyResult || compareBestResults(lobby, total.bestLobbyResult, events) < 0)) {
        total.bestLobbyResult = lobby;
      }
    }
    for (const event of year.recentTournaments || []) {
      if (event?.page) recent.set(event.page, event);
    }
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
  total.recentTournaments = [...recent.values()].sort((a, b) => compareEventRecency(a, b, events));
  if (!gameConfig.rosterHistory) total.recentTournaments = total.recentTournaments.slice(0, 5);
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
  if (country === 'Europe') return I18N[lang].europe;
  if (country === 'North America') return I18N[lang].northAmerica;
  return /^[A-Z]{2}$/i.test(country)
    ? countryNames.of(country.toUpperCase()) || country
    : country;
}

function wikiUrl(pageTitle) {
  if (typeof pageTitle !== 'string' || !pageTitle.trim()) return null;
  const segments = pageTitle.trim().replaceAll(' ', '_').split('/');
  if (segments.some(segment => !segment || segment === '.' || segment === '..')) return null;
  return gameConfig.wiki + segments.map(encodeURIComponent).join('/').replace(/^User%3A/, 'User:');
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
  if (['team', 'bestResult', 'tournaments', 'series', 'lastPlayed'].includes(column)) {
    const label = document.createElement('span');
    label.className = 'mobile-label';
    label.textContent = gameConfig[lang]?.[column] ?? I18N[lang][column];
    label.setAttribute('aria-hidden', 'true');
    element.append(label);
  }
  element.append(value);
  if (column === 'tournaments' || column === 'series') element.classList.add('number');
  if (column === 'lastPlayed') element.classList.add('date');
  return element;
}

function tournamentName(tournamentPage, event) {
  return event.name || tournamentPage.replaceAll('_', ' ');
}

function platformBadge(value) {
  const badge = document.createElement('span');
  badge.className = 'platform-tag';
  badge.textContent = value === 'PS4' ? 'PS4' : gameMessages().pc;
  return badge;
}

function r6EventType(event, messages) {
  if (event.kind === 'mixed') return messages.mixed;
  if (event.kind === 'showmatch') return messages.showmatch;
  return event.open ? messages.openEvent : messages.womensEvent;
}

function archiveItem({ page, event }, messages) {
  const item = document.createElement('li');
  const title = tournamentName(page, event);
  const url = wikiUrl(page);
  item.append(platformBadge(event.platform), url ? link(url, title, title) : title);
  const dates = event.start && event.start !== event.date
    ? formatDate(event.start) + ' – ' + formatDate(event.date) : formatDate(event.date);
  const meta = document.createElement('span');
  meta.className = 'player-event-meta';
  meta.textContent = [dates, event.region, r6EventType(event, messages),
    event.hasRoster === false && messages.archiveOnly].filter(Boolean).join(' · ');
  item.append(meta);
  return item;
}

function renderArchive(messages, year) {
  const view = [lang, platform, year].join('/');
  if (archiveView === view) return;
  archiveView = view;
  const entries = snapshot.archive.filter(({ event }) => (!platform || event.platform === platform) &&
    (!year || event.date?.slice(0, 4) === year));
  dom['archive-heading'].textContent = messages.archiveHeading(entries.length);
  dom['archive-events'].replaceChildren(...entries.map(entry => archiveItem(entry, messages)));
  dom['archive-events'].scrollTop = 0;
  dom['r6-archive'].hidden = !entries.length;
}

function selectPlatform(value) {
  platform = value;
  page = 1;
  for (const [id, key] of platformChoices) dom[id].setAttribute('aria-pressed', String(key === platform));
  const available = new Set(snapshot.archive.filter(({ event }) => !platform || event.platform === platform)
    .map(({ event }) => event.date?.slice(0, 4)));
  for (const option of dom.year.options) option.hidden = Boolean(option.value && !available.has(option.value));
  if (!available.has(dom.year.value)) dom.year.value = '';
  dom['r6-archive'].open = Boolean(platform && !snapshot.players.some(p => p.platform === platform));
}

function rememberR6Archive() {
  const params = new URLSearchParams(location.search);
  if (platform) params.set('platform', platform.toLowerCase());
  else params.delete('platform');
  if (dom.year.value) params.set('year', dom.year.value);
  else params.delete('year');
  globalThis.history?.replaceState(null, '', '?' + params + (location.hash || ''));
}

function bestResultLink(result) {
  if (!result) return '—';
  const { page: tournamentPage, place } = result;
  const href = wikiUrl(tournamentPage);
  const formatted = formatPlace(place);
  if (!href || !formatted) return '—';
  const event = eventFor(snapshot.events, tournamentPage);
  const title = tournamentName(tournamentPage, event);
  const anchor = link(href, formatted, [formatted, event.tier, title].filter(Boolean).join(' · '));
  anchor.className = 'best-result-link';
  if (event.tier) {
    const tier = document.createElement('span');
    tier.className = 'best-result-tier';
    tier.textContent = event.tier;
    anchor.append(tier);
  }
  const name = document.createElement('span');
  name.className = 'best-result-name';
  name.textContent = title;
  anchor.append(name);
  return anchor;
}

function dialogTournament(result) {
  const event = eventFor(snapshot.events, result.page);
  const title = tournamentName(result.page, event);
  const href = wikiUrl(result.page);
  const item = document.createElement('li');
  if (game === 'r6') item.append(platformBadge(event.platform));
  item.append(href ? link(href, title, title) : title);
  const info = [event.date && formatDate(event.date), result.team, formatPlace(result.place), event.tier].filter(Boolean);
  if (info.length) {
    const details = document.createElement('span');
    details.className = 'player-event-meta';
    details.textContent = info.join(' · ');
    item.append(details);
  }
  if (gameConfig.rosterHistory) {
    const messages = gameMessages();
    const facts = [];
    if (game === 'r6') facts.push(r6EventType(event, messages));
    if (result.substitute) facts.push(messages.substitute);
    facts.push(result.seriesListed > 0 ? messages.listed(result.seriesListed) : messages.tournamentOnly);
    if (Number.isFinite(result.teamPrizeUsd) && result.teamPrizeUsd > 0) {
      const dollars = new Intl.NumberFormat(lang, {
        style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2,
      });
      facts.push(messages.teamPrize(dollars.format(result.teamPrizeUsd)));
    }
    const evidence = document.createElement('span');
    evidence.className = 'player-event-roster';
    evidence.textContent = facts.join(' · ');
    item.append(evidence);
  }
  return item;
}

function apexPlayerRecord(stats, messages, number) {
  const details = document.createDocumentFragment();
  if (stats.series > 0) {
    const summary = document.createElement('strong');
    summary.textContent = messages.recordedLobbies(number.format(stats.series));
    details.append(summary);
  } else {
    details.append(messages.noRecordedLobbies);
  }
  if (Number.isInteger(stats.games) && stats.games > 0) {
    details.append(' · ', messages.recordedGames(number.format(stats.games)));
  }
  const lobby = stats.bestLobbyResult;
  const place = formatPlace(lobby?.place);
  if (place) {
    const label = messages.bestLobbyPlace(place);
    const href = wikiUrl(lobby.page);
    details.append(' · ', href ? link(href, label, label) : label);
  }
  return details;
}

function playerRecord(stats, messages) {
  const number = new Intl.NumberFormat(lang);
  if (game === 'apex') return apexPlayerRecord(stats, messages, number);
  const series = hasSeriesRecord(stats) ? stats.wins + stats.losses : 0;
  if (!series) return messages.noSeriesRecord;
  const percent = new Intl.NumberFormat(lang, { style: 'percent' });
  const summary = document.createElement('strong');
  summary.textContent = messages.seriesRecord(
    number.format(stats.wins), number.format(stats.losses), percent.format(stats.wins / series),
  );
  return summary;
}

function showPlayer(player, stats) {
  const messages = gameMessages();
  dom['player-dialog-title'].textContent = player.nickname;
  dom['player-dialog-period'].textContent = dom.year.value || messages.allYears;
  if (messages.aliases && player.aliases?.length) {
    dom['player-dialog-period'].append(' · ' + messages.aliases + ' — ' + player.aliases.join(', '));
  }
  dom['player-dialog-record'].replaceChildren(playerRecord(stats, messages));
  if (messages.rosterNote) dom['player-dialog-record'].append(' ', messages.rosterNote);

  const events = (stats.recentTournaments || []).filter(tournament => tournament?.page);
  const history = dom['player-dialog-tournaments'];
  if (events.length) {
    history.replaceChildren(...events.map(dialogTournament));
  } else {
    const entry = document.createElement('li');
    entry.textContent = messages.noRecent;
    history.replaceChildren(entry);
  }

  const profile = wikiUrl(player.page);
  const source = wikiUrl(stats.sourcePage);
  const sourceBox = dom['player-dialog-source'];
  sourceBox.replaceChildren();
  if (profile) {
    const text = messages.profile(player.nickname);
    sourceBox.append(link(profile, text, text));
  } else if (source && !events.length) {
    sourceBox.append(link(source, messages.eventLink, messages.event(player.nickname)));
  }
  sourceBox.hidden = !sourceBox.hasChildNodes();
  dom['player-dialog'].showModal();
}

function createRow(player, stats, countryNames, number) {
  const messages = I18N[lang];
  const row = document.createElement('tr');
  row.setAttribute('role', 'row');
  const profile = wikiUrl(player.page);
  const source = profile ? null : wikiUrl(stats.sourcePage);
  const name = document.createElement('button');
  name.type = 'button';
  name.className = 'player-button';
  name.textContent = player.nickname;
  name.setAttribute('aria-haspopup', 'dialog');
  name.addEventListener('click', () => showPlayer(player, stats));
  const team = document.createDocumentFragment();
  if (stats.team) team.append(stats.team);
  if (source) {
    const sourceLink = link(source, stats.team ? '↗' : messages.eventLink, messages.event(player.nickname));
    sourceLink.className = 'event-link';
    sourceLink.title = messages.eventLink;
    team.append(sourceLink);
  }
  if (!team.hasChildNodes()) team.append('—');
  const playerCell = cell(row, 'player', name);
  if (game === 'r6') playerCell.append(platformBadge(player.platform));
  cell(row, 'country', countryName(player.displayCountry, countryNames));
  cell(row, 'team', team);
  cell(row, 'bestResult', bestResultLink(stats.bestResult));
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
  if (messages.lobbyGames && coverage.games > 0) {
    dom.coverage.append(' ', messages.lobbyGames(number.format(coverage.games)));
  }
  dom.updated.textContent = messages.updated(formatDate(updatedAt));
}

function render() {
  if (!gameConfig) return;
  const messages = gameMessages();
  if (!snapshot) {
    dom['results-status'].textContent = loadError ? messages.error : messages.loading;
    return;
  }

  const number = new Intl.NumberFormat(lang);
  const countryNames = new Intl.DisplayNames(lang, { type: 'region' });
  const names = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
  const archiveOnly = game === 'r6' && platform && !snapshot.players.some(player => player.platform === platform);
  const query = normalize(dom.search.value.trim());
  const year = dom.year.value;
  if (game === 'r6') {
    dom['r6-history'].hidden = false;
    dom.filters.dataset.archiveOnly = String(Boolean(archiveOnly));
    renderArchive(messages, year);
  }
  const order = dom.sort.value;
  const region = dom.region.value;
  const team = normalize(dom['team-search'].value.trim());
  const recentOnly = dom.activity.value === 'recent';
  const now = Date.now();
  const cutoff = recentOnly ? new Date(now - 90 * 86400000).toISOString().slice(0, 10) : '';
  const today = recentOnly ? new Date(now).toISOString().slice(0, 10) : '';
  const rows = snapshot.players
    .map(player => ({ player, stats: year ? player.years[year] : player.total }))
    .filter(({ player, stats }) => stats && (!platform || player.platform === platform) &&
      player.searchName.includes(query) &&
      (!region || player.region === region) &&
      (!team || normalize(stats.team || '').includes(team)) &&
      (!recentOnly || (stats.lastPlayed >= cutoff && stats.lastPlayed <= today)));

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
  dom['results-status'].textContent = archiveOnly ? messages.rosterMissing : count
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
  saveCounterStrikeFilters();
}

function saveCounterStrikeFilters() {
  if (!isCounterStrike || !snapshot) return;
  const state = { page };
  for (const id of ['search', 'year', 'region', 'team-search', 'activity', 'sort']) {
    state[id] = dom[id].value;
  }
  try { sessionStorage.setItem('fpsg-liquipedia-filters-' + game, JSON.stringify(state)); } catch {
    // The filters still work when browser storage is unavailable.
  }
}

function restoreCounterStrikeFilters() {
  if (!isCounterStrike) return;
  try {
    const state = JSON.parse(sessionStorage.getItem('fpsg-liquipedia-filters-' + game));
    if (!state || typeof state !== 'object') return;
    for (const id of ['search', 'team-search']) {
      if (typeof state[id] === 'string') dom[id].value = state[id];
    }
    for (const id of ['year', 'region', 'activity', 'sort']) {
      if (typeof state[id] === 'string' && [...dom[id].options].some(option => option.value === state[id])) {
        dom[id].value = state[id];
      }
    }
    if (dom.region.disabled) dom.region.value = '';
    if (Number.isInteger(state.page) && state.page > 0) page = state.page;
  } catch {
    // Ignore unavailable storage or stale filter settings.
  }
}

function changePage(offset) {
  page += offset;
  render();
  dom['results-status'].focus();
}

async function load() {
  try {
    const response = await fetch('liquipedia-' + game + '.json' + (game === 'r6' ? '?v=r6-archive' : ''));
    if (!response.ok) throw new Error('Snapshot unavailable');
    const data = await response.json();
    if (data.version !== 1 || data.game !== game || !data.coverage || !Array.isArray(data.players)) {
      throw new Error('Unexpected snapshot format');
    }

    const years = new Set();
    const events = data.events || {};
    const catalog = game === 'r6' ? { ...data.archiveReferences, ...events } : null;
    if (catalog) {
      for (const event of Object.values(catalog)) {
        if (event.date) years.add(event.date.slice(0, 4));
      }
    }
    const regionOf = regionLookup();
    dom.region.disabled = !regionOf;
    const players = data.players.map(player => {
      Object.keys(player.years).forEach(year => years.add(year));
      const area = regionOf?.(player.country);
      const displayCountry = area?.displayCountry || player.country;
      const total = totalsByYear(player.years, events);
      const playerPlatform = game === 'r6' ? eventFor(events, total.sourcePage).platform || 'PC' : null;
      const searchName = [player.nickname, ...(player.aliases || [])].map(normalize).join('\n');
      return { ...player, displayCountry, region: area?.region || 'unspecified', searchName,
        platform: playerPlatform, total };
    });
    for (const year of [...years].sort().reverse()) {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      dom.year.append(option);
    }
    snapshot = { ...data, events, players };
    if (catalog) {
      snapshot.archive = Object.entries(catalog).map(([page, event]) => ({ page, event }))
        .sort((a, b) => Number(Boolean(b.event.organizer)) - Number(Boolean(a.event.organizer)) ||
          Number(Boolean(a.event.kind)) - Number(Boolean(b.event.kind)) ||
          compareEventRecency(a, b, catalog));
      const params = new URLSearchParams(location.search);
      const initial = params.get('platform')?.toUpperCase();
      if (initial === 'PC' || initial === 'PS4') selectPlatform(initial);
      const year = params.get('year');
      if (year && [...dom.year.options].some(option => option.value === year && !option.hidden)) {
        dom.year.value = year;
        dom['r6-archive'].open = true;
      }
    }
    restoreCounterStrikeFilters();
    dom.filters.hidden = players.length === 0;
  } catch {
    loadError = true;
  }
  render();
}

for (const [control, event] of [
  [dom.search, 'input'], [dom['team-search'], 'input'], [dom.year, 'change'],
  [dom.region, 'change'], [dom.activity, 'change'], [dom.sort, 'change'],
]) {
  control.addEventListener(event, () => {
    page = 1;
    if (game === 'r6' && control === dom.year) rememberR6Archive();
    render();
  });
}
dom.previous.addEventListener('click', () => changePage(-1));
dom.next.addEventListener('click', () => changePage(1));
if (game === 'r6') {
  for (const [id, value] of platformChoices) {
    dom[id].addEventListener('click', () => {
      if (!snapshot || platform === value) return;
      selectPlatform(value);
      render();
      rememberR6Archive();
    });
  }
}
document.querySelectorAll('[data-lang]').forEach(button => {
  button.addEventListener('click', () => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem('fpsg-lang', lang); } catch {
      // The selected language remains active for this visit.
    }
  });
});

if (game === 'r6') {
  document.querySelectorAll('.stats-nav a').forEach(anchor => {
    if (anchor.hasAttribute('aria-current')) anchor.setAttribute('href', '');
    else anchor.search = '?game=r6';
  });
}
document.querySelectorAll('.game-nav [data-game]').forEach(anchor => {
  if (anchor.dataset.game === (isCounterStrike ? 'cs2' : game)) anchor.setAttribute('aria-current', 'page');
  else anchor.removeAttribute('aria-current');
});
document.querySelectorAll('[data-cs-version]').forEach(anchor => {
  if (anchor.dataset.csVersion === game) anchor.setAttribute('aria-current', 'page');
  else anchor.removeAttribute('aria-current');
});
dom['cs-versions'].hidden = !isCounterStrike;
setLanguage(initialLanguage());

if (gameConfig) {
  document.querySelector('.game-nav').classList.remove('game-chooser');
  dom['liquipedia-source'].href = wikiUrl(gameConfig.sourcePage);
  dom['game-stats'].hidden = false;
  load();
}
