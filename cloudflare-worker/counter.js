// Счётчики браузерных ID и нажатий на fpsgirls.com (Cloudflare Worker + KV).
//
// Браузер присылает случайный ID из localStorage и ограничивает отправку
// визитов одним в день UTC. Worker не проверяет дату и не различает людей.
//
// Метрики:
//   total    — примерное число разных браузерных ID
//   frequent — ID с тремя и более зарегистрированными визитами
//
// v:<vid> хранит число визитов до трёх. total и freq — агрегаты.
// Клики не сопоставляются с ID, вступлением или верификацией.
//
// Клики (добавлено 18.10.2026): сайт шлёт /click?b=<страница>_<куда> при
// нажатии на кнопки Discord и FACEIT-хаба. Ключи c:<имя>, только из белого
// списка CLICK_NAMES, чтобы никто не насоздавал мусорных ключей. Посмотреть
// итог: https://fpsgirls.com/api/counter/clicks
//
// Настройка: см. cloudflare-worker/README.md. KV-биндинг должен называться COUNTER.

const FREQUENT_AT = 3; // порог зарегистрированных визитов

const CLICK_NAMES = [
  "home_discord", "home_hub",
  "join_discord", "join_hub",
  "board_discord", "board_hub",
];

function json(data) {
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request, env) {
    const KV = env.COUNTER;
    const url = new URL(request.url);

    const readCounts = async () => ({
      total: parseInt(await KV.get("total")) || 0,
      frequent: parseInt(await KV.get("freq")) || 0,
    });

    // Клик по кнопке: sendBeacon шлёт POST, поэтому метод не проверяем.
    if (url.pathname.endsWith("/click")) {
      const name = url.searchParams.get("b") || "";
      if (CLICK_NAMES.includes(name)) {
        const n = (parseInt(await KV.get("c:" + name)) || 0) + 1;
        await KV.put("c:" + name, String(n));
      }
      return json({ ok: true });
    }

    // Сводка по кликам: сколько раз нажали каждую кнопку.
    if (url.pathname.endsWith("/clicks")) {
      const out = {};
      for (const name of CLICK_NAMES) out[name] = parseInt(await KV.get("c:" + name)) || 0;
      return json(out);
    }

    // Регистрируем визит только на /hit; всё остальное — просто отдаём числа.
    if (request.method === "GET" && url.pathname.endsWith("/hit")) {
      const vid = (url.searchParams.get("vid") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
      if (!vid) return json(await readCounts());

      const vk = "v:" + vid;
      const days = parseInt(await KV.get(vk)) || 0;

      // Порог достигнут. Возвращаем текущие числа без новой записи по ID.
      if (days >= FREQUENT_AT) return json(await readCounts());

      const next = days + 1;
      await KV.put(vk, String(next));

      let counts = await readCounts();
      if (next === 1) {
        counts.total += 1;
        await KV.put("total", String(counts.total));
      }
      if (next === FREQUENT_AT) {
        counts.frequent += 1;
        await KV.put("freq", String(counts.frequent));
      }
      return json(counts);
    }

    return json(await readCounts());
  },
};
