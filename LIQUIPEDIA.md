# Составы Rainbow Six Siege и Tarkov Arena

Турнирные данные для FPS Girls поступают из официального LiquipediaDB API v3. Сборщик использует завершённые турниры, считает этапы и квалификации с отдельными страницами и относит их к году окончания. Источники каждой записи открываются из карточки игрока. Данные предоставлены [Liquipedia и её участниками](https://liquipedia.net/) по лицензии [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Как читать статистику

- Заявка на турнир подтверждает место в составе. Для счётчика заявок на серии нужен идентификатор игрока в составе завершённой серии. Технические победы и повторы исключаются. Состав может включать запасных. По этим полям нельзя установить выход на конкретную карту.
- Пометка запасной требует явной роли в заявке. Номер слота и отсутствие записей о сериях сами по себе не определяют роль.
- Места, победы, поражения и призовые относятся к команде. Сумма в долларах берётся из `prizemoney` при совпадении команды и однозначном месте. Суммы с противоречиями пропускаются. Поле `individualprizemoney` может содержать расчётную долю, поэтому его не используем.
- Фильтр команды ищет по последнему составу за выбранное время. В карточке видны все найденные турниры за этот период. Количество записей может отличаться от числа людей из-за смены ников и неоднозначных совпадений.

## Rainbow Six Siege

В [архиве R6 Female](https://liquipedia.net/rainbowsix/User:R6Female/R6Female) использованы оба списка. Общая история ПК содержит 25 ссылок за 2018–2022 годы. В истории самого организатора 11 турниров, пять из них также указаны в первом списке. Каждую страницу показываем один раз. При сверке 22 декабря 2026 года в LiquipediaDB отсутствовали записи об игроках и сериях для этих 11 страниц организатора.

В `R6F_ARCHIVE` указаны пять женских турниров на ПК и один на PS4. Даты и платформы взяты из истории организатора. Написания `Tournamets` и `Tournaments` в адресах сохранены по оригиналу. Сборщик проверяет результаты только на перечисленных страницах из пространства User. Для остальных турниров по-прежнему требуется основное пространство страниц. Три смешанных турнира 2019 года, смешанное событие 2020 года и шоу-матч хранятся в `R6F_REFERENCES` только как ссылки. Их составы не запрашиваются. Метка «Только архив» означает, что страница не даёт очков, мест или серий в карточки игроков.

На основании общей истории добавлены [Copa Girls On Six S1](https://liquipedia.net/rainbowsix/Copa_Girls_On_Six/Season_1), [S2](https://liquipedia.net/rainbowsix/Copa_Girls_On_Six/Season_2), [Project Eris](https://liquipedia.net/rainbowsix/Project_Eris/Season_1) и [Project Athena](https://liquipedia.net/rainbowsix/Project_Athena/Season_1). В Project Athena отдельно считаются четыре квалификации и второй дивизион. Сводная страница квалификаций повторяет составы и пропускается вместе с отменёнными стыковыми матчами. Проверка формата соревнований опирается на [регламент OPL](https://www.opleague.pro/event/-172-ProjectAthenaSeason1-League/info) и [анонс Project Eris](https://siege.gg/news/2302-project-eris-womens-league-details-revealed).

В `R6_CIRCUITS` заданы допустимые пути страниц [Circuito Feminino](https://liquipedia.net/rainbowsix/Circuito_Feminino), [XP Women’s League](https://liquipedia.net/rainbowsix/XP_Women%27s_League), [CCS Women’s League](https://liquipedia.net/rainbowsix/Cyberathlete_Championship_Series/Women%27s_League/2019/North_America) и [Rally Point](https://raidiant.gg/r6-rallypoint/). Учитываем игровые слоты составов этих соревнований. Принадлежность к выборке определяется форматом турнира. Произвольные вложенные страницы и шоу-матчи исключаются. При совпадении идентификатора у разных команд одного турнира записи разделяем по составам. В разных сериях турниров учитываем расхождения флагов.

Для общих турниров `R6_OPEN` связывает конкретную страницу соревнования с проверенными игровыми идентификаторами. Начальный список включает [Goddess](https://siege.gg/news/490-cloud9-enters-siege-acquires-beastcoast-roster), [Loona](https://siege.gg/news/986-loona-apac-have-the-potential-to-go-to-the-grand-finals) и [Marmalade](https://konect.gg/marmalade).

## Tarkov Arena

На [турнирах Tarkov Arena](https://liquipedia.net/tarkovarena/Portal%3ATournaments) ищем участниц смешанных составов из `TARKOV_PLAYERS`. Проверяем все завершённые страницы игры с декабря 2023 года. Список участниц неполный и открыт для дополнений.

Игровые профили и публикации для сверки первоначального списка на 22 декабря 2026 года

- [BlitzerGirl](https://streamscharts.com/channels/blitzergirl), [BlueberryGabi](https://streamscharts.com/channels/blueberrygabi), [Endra](https://streamscharts.com/channels/endra), [MzDunk](https://streamscharts.com/channels/mzdunk), [SchmoopNugget](https://streamscharts.com/channels/schmoopnugget).
- [Jvuggy](https://streamscharts.com/channels/jvuggy), [Prepy](https://streamscharts.com/channels/prepy), [TayZ](https://streamscharts.com/channels/tayz), [NotoriousPDX](https://streamscharts.com/top-live-channels?game=escape-from-tarkov&lang=en&platform=twitch) и [состав на TwitchCon](https://liquipedia.net/tarkovarena/Twitch/TwitchCon/San_Diego_LAN).
- [Gingy](https://www.loaded.gg/creators/gingy/), [KatGunn](https://dignitas.gg/articles/news/Events/7926/team-dignitas-streamer-kat-gunn-is-the-highest-earning-female-gamer), [BailiBytes](https://betterbanned.com/streamer/bailibytes).

## Пополнение и обновление

1. Сверить публичный игровой профиль и заявку на странице турнира. Проверить, что идентификатор принадлежит нужной участнице. Не определять пол по нику, фото или флагу.
2. Добавить точный ключ из `opponentplayers.pN` или `match2players.name` в соответствующий список в [сборщике](scripts/build-liquipedia-cs2.py). Отображаемый ник и частичные совпадения не используются для допуска. Сохранить ссылку на источник проверки.
3. Запустить `python -B scripts/test_liquipedia.py` и `node scripts/test-liquipedia-ui.mjs`. Для сбора с ключом в переменной окружения `LIQUIPEDIA_DB_API_KEY` использовать `python scripts/build-liquipedia-cs2.py liquipedia-r6.json --game r6` или `python scripts/build-liquipedia-cs2.py liquipedia-tarkov.json --game tarkov`. Сверить историю с первоисточником.

Еженедельный сбор заново запрашивает все годы обеих дисциплин, включая исправления старых результатов. В [GitHub Actions](.github/workflows/update-liquipedia-cs2.yml) предусмотрен ручной выбор игры. При пустой выдаче, ошибке API или падении охвата более чем на 10% последняя успешная версия сохраняется.
