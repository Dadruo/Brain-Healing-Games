/**
 * Brain Healing Games – leaderboard API (Google Apps Script web app).
 *
 * Vlož do Apps Scriptu, který je VÁZANÝ na tvůj Google Sheet
 * (Rozšíření → Apps Script). Nasazení viz docs/NASAZENI.md.
 *
 * Bezpečnost:
 *  - Sheet zůstává soukromý. Číst/zapisovat do něj může jen tento skript,
 *    který běží pod tvým účtem. Web nemá žádné klíče.
 *  - Každá hra potřebuje jednorázový token vydaný serverem. Server si pamatuje,
 *    kdy token vydal, a odmítne čas, který je rychlejší, než skutečně uběhl.
 *  - Mezičasy (splits) musí být lidsky možné.
 *  - Přezdívky jsou přísně filtrované (žádné vzorce do tabulky, žádné HTML).
 *  - Globální limit počtu požadavků za minutu.
 *  - Ukládá se jen: datum, přezdívka, skóre, čas, počet chyb. Žádné osobní údaje.
 */

var CFG = {
  GAMES: {
    sprint: { '25': { n: 25 }, '40': { n: 40 }, '60': { n: 60 } },
  },
  COUNTDOWN_MS: 3000,          // musí odpovídat COUNTDOWN_MS na webu
  ERROR_PENALTY_MS: 1000,      // musí odpovídat ERROR_PENALTY_MS na webu
  SLACK_MS: 4000,              // tolerance na zpoždění sítě
  MIN_GAP_MS: 90,              // nejkratší lidsky možný čas mezi dvěma klepnutími
  MIN_FIRST_MS: 150,           // první klepnutí nejdřív po 150 ms
  MAX_TIME_MS: 30 * 60 * 1000,
  MAX_ERRORS: 999,
  TOKEN_TTL_S: 30 * 60,
  RATE: { start: 300, submit: 150, top: 600 }, // požadavků za minutu (celkem)
  TOP_N: 20,
  TOP_CACHE_S: 20,
  MAX_BODY: 8000,
};

var NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.\-]{1,19}$/u;

function doGet() {
  return json_({ ok: true, service: 'brain-healing-games' });
}

function doPost(e) {
  try {
    var body = e && e.postData && e.postData.contents;
    if (!body || body.length > CFG.MAX_BODY) return json_({ ok: false, error: 'bad_request' });
    var req = JSON.parse(body);
    if (!req || typeof req !== 'object') return json_({ ok: false, error: 'bad_request' });

    switch (req.action) {
      case 'start':
        return json_(start_(req));
      case 'submit':
        return json_(submit_(req));
      case 'top':
        return json_(top_(req));
      default:
        return json_({ ok: false, error: 'bad_action' });
    }
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

// ── actions ──────────────────────────────────────────────────

function start_(req) {
  if (!modeCfg_(req.game, req.mode)) return { ok: false, error: 'bad_game' };
  if (!rateOk_('start')) return { ok: false, error: 'busy' };
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put(
    'tok:' + token,
    JSON.stringify({ g: req.game, m: req.mode, t: Date.now() }),
    CFG.TOKEN_TTL_S
  );
  return { ok: true, token: token };
}

function submit_(req) {
  if (!rateOk_('submit')) return { ok: false, error: 'busy' };
  if (typeof req.token !== 'string' || !/^[0-9a-f-]{36}$/i.test(req.token)) return { ok: false, error: 'bad_token' };

  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
  try {
    var raw = cache.get('tok:' + req.token);
    if (!raw) return { ok: false, error: 'expired' };
    cache.remove('tok:' + req.token); // jednorázový
    var tok = JSON.parse(raw);
    var mc = modeCfg_(tok.g, tok.m);
    if (!mc) return { ok: false, error: 'bad_game' };

    var name = cleanName_(req.name);
    if (!name) return { ok: false, error: 'bad_name' };

    var timeMs = req.timeMs, errors = req.errors, splits = req.splits;
    if (!isInt_(timeMs) || timeMs <= 0 || timeMs > CFG.MAX_TIME_MS) return { ok: false, error: 'bad_time' };
    if (!isInt_(errors) || errors < 0 || errors > CFG.MAX_ERRORS) return { ok: false, error: 'bad_errors' };
    if (!Array.isArray(splits) || splits.length !== mc.n) return { ok: false, error: 'bad_splits' };

    var prev = 0;
    for (var i = 0; i < splits.length; i++) {
      var s = splits[i];
      if (!isInt_(s)) return { ok: false, error: 'bad_splits' };
      var minGap = i === 0 ? CFG.MIN_FIRST_MS : CFG.MIN_GAP_MS;
      if (s - prev < minGap) return { ok: false, error: 'too_fast' };
      prev = s;
    }
    if (splits[splits.length - 1] !== timeMs) return { ok: false, error: 'bad_splits' };

    // Hráč nemůže tvrdit, že hrál kratší dobu, než skutečně uběhla na serveru.
    var serverPlayMs = Date.now() - tok.t - CFG.COUNTDOWN_MS;
    if (timeMs < serverPlayMs - CFG.SLACK_MS) return { ok: false, error: 'time_mismatch' };
    // …a ani delší, než bylo vůbec možné.
    if (timeMs > Date.now() - tok.t + 10000) return { ok: false, error: 'time_mismatch' };

    var score = timeMs + errors * CFG.ERROR_PENALTY_MS;
    var sheet = sheet_(tok.g, tok.m);
    sheet.appendRow([new Date(), name, score, timeMs, errors]);
    cache.remove('top:' + tok.g + ':' + tok.m);

    var bests = bests_(sheet);
    var key = name.toLowerCase();
    var mine = bests.filter(function (b) { return b.name.toLowerCase() === key; })[0];
    var rank = bests.indexOf(mine) + 1;
    return { ok: true, rank: rank, total: bests.length, personalBest: mine.score };
  } finally {
    lock.releaseLock();
  }
}

function top_(req) {
  if (!modeCfg_(req.game, req.mode)) return { ok: false, error: 'bad_game' };
  if (!rateOk_('top')) return { ok: false, error: 'busy' };
  var cache = CacheService.getScriptCache();
  var key = 'top:' + req.game + ':' + req.mode;
  var hit = cache.get(key);
  if (hit) return { ok: true, entries: JSON.parse(hit) };

  var entries = bests_(sheet_(req.game, req.mode))
    .slice(0, CFG.TOP_N)
    .map(function (b) {
      return { name: b.name, score: b.score, errors: b.errors, date: b.date };
    });
  cache.put(key, JSON.stringify(entries), CFG.TOP_CACHE_S);
  return { ok: true, entries: entries };
}

// ── helpers ──────────────────────────────────────────────────

function modeCfg_(game, mode) {
  var g = Object.prototype.hasOwnProperty.call(CFG.GAMES, game) ? CFG.GAMES[game] : null;
  return g && Object.prototype.hasOwnProperty.call(g, mode) ? g[mode] : null;
}

function isInt_(v) {
  return typeof v === 'number' && isFinite(v) && Math.floor(v) === v;
}

function cleanName_(v) {
  if (typeof v !== 'string') return null;
  var n = v.normalize('NFC').trim().replace(/\s+/g, ' ');
  return NAME_RE.test(n) ? n : null;
}

/** Jeden list na hru a režim, např. "sprint_40". */
function sheet_(game, mode) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var name = game + '_' + mode;
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(['datum', 'prezdivka', 'skore_ms', 'cas_ms', 'chyby']);
    sh.setFrozenRows(1);
    sh.getRange('B:B').setNumberFormat('@'); // přezdívky vždy jako text
  }
  return sh;
}

/** Nejlepší výsledek každé přezdívky, seřazeno od nejlepšího. */
function bests_(sheet) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var rows = sheet.getRange(2, 1, last - 1, 5).getValues();
  var best = {};
  rows.forEach(function (r) {
    var name = String(r[1]);
    var score = Number(r[2]);
    if (!name || !isFinite(score)) return;
    var k = name.toLowerCase();
    if (!best[k] || score < best[k].score) {
      best[k] = { name: name, score: score, errors: Number(r[4]) || 0, date: new Date(r[0]).toISOString() };
    }
  });
  return Object.keys(best)
    .map(function (k) { return best[k]; })
    .sort(function (a, b) { return a.score - b.score; });
}

function rateOk_(kind) {
  var cache = CacheService.getScriptCache();
  var key = 'rl:' + kind + ':' + Math.floor(Date.now() / 60000);
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 120);
  return n <= CFG.RATE[kind];
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
