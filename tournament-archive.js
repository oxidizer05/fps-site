// The archive and the video catalogue are independent. The event ID is its permanent share link.
const tournamentArchive = (() => {
  const games = { r6: 'Rainbow Six Siege', cs2: 'Counter-Strike 2', valorant: 'VALORANT', apex: 'Apex Legends', tarkov: 'Tarkov Arena' };
  const words = {
    en: {
      allGames: 'All games', allYears: 'All years', allKinds: 'All events', tournament: 'Tournament',
      show: 'Showmatch', partner: 'Partner event', recap: 'Video report', back: 'Back to archive',
      winner: 'Winner', final: 'Final', standings: 'Standings', prize: 'Prize pool', teams: 'Teams',
      game: 'Game', platform: 'Platform', region: 'Region', support: 'Supported by', video: 'Watch video',
      part: 'Part', matches: 'Matches', vs: 'Opponent', bracket: 'Bracket', source: 'Community post',
      links: 'Sources & recordings', format: 'Format', date: 'Dates', matchDay: 'Final date',
      noWinner: 'Winner unconfirmed', missing: 'No events match these filters.', reset: 'Reset filters',
      loading: 'Loading results…', failed: 'The archive is unavailable. Try reloading the page.',
      unavailable: 'We couldn’t find this event.', gamePage: 'Serious Game page',
      records: 'Archive entries', info: 'Only confirmed results and prizes are shown.',
      rosters: 'Team rosters', maps: 'Final maps', schedule: 'Match results · Moscow time (UTC+3)',
      single: 'Single elimination', double: 'Double elimination', roundRobin: 'Round robin',
      groupsSingle: 'Groups → Single elimination', groupsDouble: 'Groups → Double elimination',
      country: 'Host country', entry: 'Region on Challonge',
      copy: 'Copy link', copied: 'Link copied',
    },
    ru: {
      allGames: 'Все игры', allYears: 'Все годы', allKinds: 'Все события', tournament: 'Турнир',
      show: 'Шоу-матч', partner: 'Партнёрский турнир', recap: 'Видеоотчёт', back: 'К архиву',
      winner: 'Победитель', final: 'Финал', standings: 'Итоги', prize: 'Призовой фонд', teams: 'Команд',
      game: 'Игра', platform: 'Платформа', region: 'Регион', support: 'При поддержке', video: 'Смотреть видео',
      part: 'Часть', matches: 'Матчи', vs: 'Соперник', bracket: 'Сетка', source: 'Пост сообщества',
      links: 'Источники и записи', format: 'Формат', date: 'Даты', matchDay: 'Дата финала',
      noWinner: 'Победитель не подтверждён', missing: 'По этим фильтрам событий пока нет.', reset: 'Сбросить фильтры',
      loading: 'Загружаем результаты…', failed: 'Архив не загрузился. Попробуйте обновить страницу.',
      unavailable: 'Событие не найдено.', gamePage: 'Страница Serious Game',
      records: 'Записей в архиве', info: 'Указаны только подтверждённые результаты и призовые.',
      rosters: 'Составы', maps: 'Карты финала', schedule: 'Результаты матчей · время московское (UTC+3)',
      single: 'До первого поражения', double: 'До двух поражений', roundRobin: 'Круговая система',
      groupsSingle: 'Группы → плей-офф до первого поражения', groupsDouble: 'Группы → плей-офф до двух поражений',
      country: 'Страна проведения', entry: 'Регион на Challonge',
      copy: 'Скопировать ссылку', copied: 'Ссылка скопирована',
    },
  };
  const filters = document.getElementById('archive-filters');
  const [game, year, kind] = filters.querySelectorAll('select');
  const results = document.getElementById('results');
  const wiki = 'https://liquipedia.net/rainbowsix/User:R6Female/R6Female_Tournaments/';
  let events, failed, pending, language, w, date, back = '#archive', lastEvent;
  const element = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  function link(url, label, cls) {
    const a = element('a', label, cls);
    a.href = url;
    if (url.startsWith('https://')) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    return a;
  }
  const title = e => language === 'ru' && e.nameRu || e.name;
  const rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const dates = e => e.end ? date.formatRange(new Date(e.start), new Date(e.end)) : date.format(new Date(e.start));
  const category = e => e.kind || 'tournament';
  const distinct = key => [...new Set(events.map(key))];
  function choices(select, label, keys, value, labels) {
    select.setAttribute('aria-label', label);
    select.replaceChildren(new Option(label, ''));
    for (const key of keys) select.add(new Option(labels?.[key] || key, key));
    if (keys.includes(value)) select.value = value;
  }
  function archiveHash() {
    const query = new URLSearchParams();
    for (const select of [game, year, kind]) {
      if (select.value) query.set(select.id.slice(7), select.value);
    }
    return '#archive' + (query.size ? '?' + query : '');
  }
  filters.addEventListener('change', () => {
    history.replaceState(null, '', archiveHash());
    render(language);
  });
  function row(e) {
    // Keep the filters in navigation links, even across reloads and new tabs.
    const a = link('#event/' + e.id + back.slice('#archive'.length), null, 'archive-row ' + e.game);
    const when = element('div', null, 'event-date');
    when.append(element('span', dates(e)), element('small', e.finalOnly ? w.matchDay : [e.platform, e.region].filter(Boolean).join(' · ')));
    const name = element('div', null, 'event-title');
    name.append(element('small', (e.game === 'r6' ? 'R6S' : e.game.toUpperCase()) + '  /  ' + w[category(e)]), element('strong', title(e)));
    const podium = element('div', null, 'event-winner');
    if (e.winner) {
      podium.append(element('small', w.winner), element('strong', e.winner));
    } else if (e.finalists) {
      podium.append(element('small', w.final), element('span', e.finalists.join(' vs ')));
    } else {
      podium.append(element('span', e.matches ? w.matches + ' · ' + e.matches.length : w.video));
    }
    const arrow = element('span', '↗', 'event-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    a.append(when, name, podium, element('div', e.prizeRub ? rub(e.prizeRub) : '', 'event-prize'), arrow);
    return a;
  }
  function restoreFilters() {
    const q = new URLSearchParams(location.hash.split('?')[1]);
    choices(game, w.allGames, distinct(e => e.game), q.get('game'), games);
    choices(year, w.allYears, distinct(e => e.start.slice(0, 4)), q.get('year'));
    choices(kind, w.allKinds, distinct(category), q.get('kind'), w);
    back = archiveHash();
    document.getElementById('archive-link').href = back;
  }
  function list() {
    const selected = events.filter(e => (!game.value || e.game === game.value) &&
      (!year.value || e.start.startsWith(year.value)) && (!kind.value || category(e) === kind.value));
    const count = element('div', null, 'archive-meta');
    count.append(element('strong', w.records + ' · ' + selected.length), element('span', w.info));
    results.append(count);
    if (!selected.length) results.append(element('p', w.missing, 'empty'), link('#archive', w.reset, 'back'));
    let heading, group;
    for (const e of selected) {
      if (e.start.slice(0, 4) !== heading) {
        heading = e.start.slice(0, 4);
        group = element('section', null, 'archive-year');
        group.append(element('h2', heading));
        results.append(group);
      }
      group.append(row(e));
    }
  }
  function sources(e) {
    const nav = element('div', null, 'event-sources');
    if (e.video) nav.append(link('https://www.youtube.com/watch?v=' + e.video, '▶ ' + w.video + (e.part2 ? ' · 1' : '')));
    if (e.part2) nav.append(link('https://www.youtube.com/watch?v=' + e.part2, '▶ ' + w.part + ' 2'));
    if (e.wiki) nav.append(link(wiki + e.wiki, 'Liquipedia'));
    if (e.bracket && /^https:\/\/(challonge\.com|pvp\.vkplay\.ru)\//.test(e.bracket)) {
      nav.append(link(e.bracket, e.bracket.includes('vkplay.ru') ? 'VK Play' : w.bracket));
    }
    if (e.faceit) nav.append(link('https://www.faceit.com/en/cs2/room/' + e.faceit, 'FACEIT · ' + w.final));
    for (const post of e.posts || []) nav.append(link('https://t.me/fpsgirlschannel/' + post, w.source + ' #' + post));
    if (e.id === 'r6-serious-game-1') nav.append(link('serious-game.html', w.gamePage));
    return nav;
  }
  function report(e) {
    const actions = element('div', null, 'event-actions');
    actions.append(link(back, '← ' + w.back, 'back'));
    results.append(actions);
    if (!e) return results.append(element('p', w.unavailable, 'empty'));
    document.title = title(e) + ' · ' + dates(e) + ' — FPS Girls';
    const copy = element('button', w.copy);
    copy.type = 'button';
    copy.onclick = async () => {
      const url = new URL('#event/' + e.id, location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        copy.textContent = w.copied;
      } catch {
        const field = element('input');
        field.readOnly = true;
        field.value = url;
        field.setAttribute('aria-label', w.copy);
        copy.replaceWith(field);
        field.select();
      }
    };
    actions.append(copy);
    const article = element('article', null, 'event-report');
    article.append(element('div', games[e.game] + '  /  ' + w[category(e)], 'report-game'), element('h2', title(e)));
    const facts = element('dl');
    const add = (label, value) => {
      if (!value) return;
      const pair = element('div');
      pair.append(element('dt', label), element('dd', value));
      facts.append(pair);
    };
    add(e.finalOnly ? w.matchDay : w.date, dates(e));
    add(w.platform, e.platform);
    add(e.entryRegion ? w.country : w.region, e.region);
    add(w.entry, e.entryRegion);
    add(w.format, w[e.format] || e.format);
    if (e.finalBo) add(w.final, 'Bo' + e.finalBo);
    add(w.teams, e.teams);
    add(w.prize, e.prizeRub && rub(e.prizeRub));
    add('MVP', e.mvp);
    add(w.support, e.support);
    article.append(facts);
    if (e.winner) {
      article.append(element('h3', e.second ? w.standings : w.winner));
      const places = element('ol');
      let rank = 1;
      [e.winner, e.second, ...(e.places || [])].filter(Boolean).forEach((team, i) => {
        const line = element('li');
        const tied = Array.isArray(team);
        const place = tied ? rank + '–' + (rank + team.length - 1) : rank;
        line.append(element('b', (e.second ? place + '. ' : '') + (tied ? team.join(' / ') : team)));
        rank += tied ? team.length : 1;
        if (e.awardsRub?.[i]) line.append(element('span', rub(e.awardsRub[i])));
        places.append(line);
      });
      article.append(places);
    }
    if (e.score) article.append(element('p', [w.final, e.map, e.winner + '  ' + e.score + '  ' + e.second].filter(Boolean).join(' · ')));
    if (e.versus) article.append(element('p', w.vs + ' · ' + e.versus));
    if (e.finalists) article.append(element('h3', w.final), element('p', e.finalists.join(' vs ') + ' · ' + w.noWinner));
    if (e.matches) {
      article.append(element('h3', w.matches));
      for (const [a, score, b, map] of e.matches) {
        article.append(element('p', [map, a + '  ' + score + '  ' + b].filter(Boolean).join(' · ')));
      }
    }
    if (e.finalMaps) {
      article.append(element('h3', w.maps));
      for (const [map, score] of e.finalMaps) article.append(element('p', map + ' · ' + score));
    }
    if (e.schedule) {
      article.append(element('h3', w.schedule));
      for (const [day, start, a, score, b] of e.schedule) {
        const fixture = element('p', null, 'fixture');
        fixture.append(element('span', date.format(new Date(day)) + ' · ' + start), element('b', a + '  ' + score + '  ' + b));
        article.append(fixture);
      }
    }
    if (e.rosters) {
      article.append(element('h3', w.rosters));
      for (const [team, players] of Object.entries(e.rosters)) {
        const squad = element('p');
        squad.append(element('b', team), ' · ' + players.join(', '));
        article.append(squad);
      }
    }
    article.append(element('h3', w.links), sources(e));
    results.append(article);
  }
  function render(lang) {
    language = lang;
    w = words[lang];
    const isReport = location.hash.startsWith('#event/');
    filters.hidden = !events || isReport;
    results.replaceChildren();
    if (!events) {
      results.append(element('p', failed ? w.failed : w.loading, 'empty'));
      if (!failed && !pending) {
        pending = fetch('tournament-archive.json', {cache: 'no-cache'}).then(r => {
          if (!r.ok) throw new Error('archive');
          return r.json();
        }).then(data => {
          events = data.sort((a,b) => b.start.localeCompare(a.start));
        }).catch(() => { failed = true; }).then(() => {
          if (!document.getElementById('archive-panel').hidden) render(language);
        });
      }
      return;
    }
    date = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
    });
    restoreFilters();
    if (isReport) {
      const eventId = location.hash.slice(7).split('?')[0];
      report(events.find(e => e.id === eventId));
      if (lastEvent !== location.hash) {
        lastEvent = location.hash;
        if (results.getBoundingClientRect().top < 0) results.scrollIntoView();
        results.querySelector('.back').focus({preventScroll: true});
      }
    } else {
      list();
      if (lastEvent) {
        const current = [...results.querySelectorAll('.archive-row')].find(a => a.hash.split('?')[0] === lastEvent.split('?')[0]);
        current?.focus({preventScroll: true});
        current?.scrollIntoView({block: 'nearest'});
        lastEvent = null;
      }
    }
  }
  return {render};
})();
