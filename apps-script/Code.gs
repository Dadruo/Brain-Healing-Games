/**
 * Brain Healing Games – server (Google Apps Script web app) · v2
 *
 * Vlož do Apps Scriptu VÁZANÉHO na tvou Google tabulku (Rozšíření → Apps Script).
 * Nasazení: docs/NASAZENI.md
 *
 * Co dělá:
 *  - účty: registrace / přihlášení, hesla jen jako solený hash, ochrana proti hádání hesel
 *  - přihlášení vrací podepsaný token (HMAC), žádná hesla se neposílají znovu
 *  - výsledky všech her, kontrola věrohodnosti (čas běhu, maximální body na level)
 *  - žebříčky: každá hra + celkový (součet nejlepších výsledků)
 *
 * Bezpečnost:
 *  - Tabulka zůstává soukromá; zapisuje do ní jen tento skript pod tvým účtem.
 *  - Prohlížeč heslo nejdřív sám „protáhne“ (PBKDF2, 150 000 iterací) a posílá jen výsledek.
 *    Server ho pak ještě osolí náhodnou solí a zahashuje s tajným klíčem (pepper),
 *    který je jen ve Vlastnostech skriptu, ne v tabulce.
 *  - Po 5 špatných pokusech je účet na 15 minut zamčený.
 *  - Jména jsou přísně filtrovaná (žádné vzorce do tabulky, žádné HTML).
 *  - Globální limity požadavků za minutu.
 */

var CFG = {
  GAMES: ['ring', 'flash', 'nback', 'corsi', 'stroop', 'precision', 'kim'],
  // Nejkratší možná doba na jeden level (s) a strop bodů na level – hrubá kontrola proti podvodům.
  MIN_SEC_PER_LEVEL: { ring: 4, flash: 8, nback: 30, corsi: 3, stroop: 6, precision: 6, kim: 8 },
  MAX_POINTS_PER_LEVEL: 3000,
  MAX_LEVEL: 500,
  TOKEN_TTL_S: 30 * 24 * 3600, // přihlášení platí 30 dní
  RUN_TTL_S: 6 * 3600,
  LOGIN_FAILS: 5,
  LOCK_S: 15 * 60,
  RATE: { register: 30, login: 120, run: 600, submit: 600, boards: 1200 }, // za minutu, celkem
  TOP_N: 20,
  BOARDS_CACHE_S: 20,
  MAX_BODY: 4000,
};

var NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N}_.\-]{2,19}$/u;
var PREHASH_RE = /^[A-Za-z0-9+\/]{43}=$/; // 32 B v base64 (výstup PBKDF2 z prohlížeče)

function doGet() {
  return json_({ ok: true, service: 'brain-healing-games', version: 2 });
}

function doPost(e) {
  try {
    var body = e && e.postData && e.postData.contents;
    if (!body || body.length > CFG.MAX_BODY) return json_({ ok: false, error: 'bad_request' });
    var req = JSON.parse(body);
    if (!req || typeof req !== 'object') return json_({ ok: false, error: 'bad_request' });
    var handler = {
      register: register_,
      login: login_,
      run: startRun_,
      submit: submit_,
      boards: boards_,
    }[req.action];
    if (!handler) return json_({ ok: false, error: 'bad_action' });
    if (!rateOk_(req.action)) return json_({ ok: false, error: 'busy' });
    return json_(handler(req));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

// ── účty ─────────────────────────────────────────────────────

function register_(req) {
  var name = cleanName_(req.name);
  if (!name) return { ok: false, error: 'bad_name' };
  if (typeof req.key !== 'string' || !PREHASH_RE.test(req.key)) return { ok: false, error: 'bad_request' };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
  try {
    if (findUser_(name)) return { ok: false, error: 'taken' };
    var salt = b64_(randomBytes_(16));
    sheet_('users', ['jmeno', 'jmeno_mala', 'sul', 'hash', 'vytvoreno']).appendRow([
      name,
      name.toLowerCase(),
      salt,
      hashKey_(req.key, salt),
      new Date(),
    ]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, name: name, token: makeToken_(name) };
}

function login_(req) {
  var name = cleanName_(req.name);
  if (!name || typeof req.key !== 'string' || !PREHASH_RE.test(req.key)) return { ok: false, error: 'wrong' };
  var cache = CacheService.getScriptCache();
  var failKey = 'fail:' + name.toLowerCase();
  var fails = Number(cache.get(failKey) || 0);
  if (fails >= CFG.LOGIN_FAILS) return { ok: false, error: 'locked' };

  var user = findUser_(name);
  if (!user || !safeEqual_(hashKey_(req.key, user.salt), user.hash)) {
    cache.put(failKey, String(fails + 1), CFG.LOCK_S);
    return { ok: false, error: 'wrong' };
  }
  cache.remove(failKey);
  return { ok: true, name: user.name, token: makeToken_(user.name) };
}

// ── hry ──────────────────────────────────────────────────────

/** Začátek hry: server si zapamatuje čas. */
function startRun_(req) {
  var name = checkToken_(req.token);
  if (!name) return { ok: false, error: 'auth' };
  if (CFG.GAMES.indexOf(req.game) < 0) return { ok: false, error: 'bad_game' };
  var runId = Utilities.getUuid();
  CacheService.getScriptCache().put(
    'run:' + runId,
    JSON.stringify({ n: name, g: req.game, t: Date.now(), row: 0 }),
    CFG.RUN_TTL_S
  );
  return { ok: true, runId: runId };
}

/** Uložení výsledku. Stejný běh lze odeslat víckrát (po každém kole) – drží se nejlepší. */
function submit_(req) {
  var name = checkToken_(req.token);
  if (!name) return { ok: false, error: 'auth' };
  if (typeof req.runId !== 'string' || !/^[0-9a-f-]{36}$/i.test(req.runId)) return { ok: false, error: 'bad_run' };
  var score = req.score, level = req.level;
  if (!isInt_(score) || score < 0 || !isInt_(level) || level < 1 || level > CFG.MAX_LEVEL) {
    return { ok: false, error: 'bad_score' };
  }

  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
  try {
    var raw = cache.get('run:' + req.runId);
    if (!raw) return { ok: false, error: 'expired' };
    var run = JSON.parse(raw);
    if (run.n !== name) return { ok: false, error: 'auth' };

    var seconds = (Date.now() - run.t) / 1000;
    // Hotové levely (u posledního levelu se mohl run ukončit i neúspěchem).
    var cleared = Math.max(0, level - 1);
    if (seconds + 2 < cleared * CFG.MIN_SEC_PER_LEVEL[run.g]) return { ok: false, error: 'too_fast' };
    if (score > level * CFG.MAX_POINTS_PER_LEVEL * (1 + 0.15 * level)) return { ok: false, error: 'too_high' };

    var sh = sheet_('scores', ['datum', 'jmeno', 'hra', 'body', 'level', 'beh']);
    if (run.row) {
      var cur = Number(sh.getRange(run.row, 4).getValue());
      if (score > cur) sh.getRange(run.row, 1, 1, 6).setValues([[new Date(), name, run.g, score, level, req.runId]]);
    } else {
      sh.appendRow([new Date(), name, run.g, score, level, req.runId]);
      run.row = sh.getLastRow();
      cache.put('run:' + req.runId, JSON.stringify(run), CFG.RUN_TTL_S);
    }
    cache.remove('boards');
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

/** Žebříčky všech her + celkový. Veřejné (jen jména a body). */
function boards_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('boards');
  if (hit) return JSON.parse(hit);

  var sh = sheet_('scores', ['datum', 'jmeno', 'hra', 'body', 'level', 'beh']);
  var last = sh.getLastRow();
  var rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, 5).getValues();
  var best = {}; // game -> lowerName -> {user, score, level}
  CFG.GAMES.forEach(function (g) { best[g] = {}; });
  rows.forEach(function (r) {
    var user = String(r[1]), game = String(r[2]), score = Number(r[3]), level = Number(r[4]);
    if (!best[game] || !user || !isFinite(score)) return;
    var k = user.toLowerCase();
    if (!best[game][k] || score > best[game][k].score) best[game][k] = { user: user, score: score, level: level };
  });

  var games = {}, overall = {};
  CFG.GAMES.forEach(function (g) {
    var list = Object.keys(best[g]).map(function (k) { return best[g][k]; });
    list.sort(function (a, b) { return b.score - a.score; });
    games[g] = list.slice(0, 100);
    list.forEach(function (b) {
      var k = b.user.toLowerCase();
      var o = overall[k] || (overall[k] = { user: b.user, total: 0, perGame: {} });
      o.total += b.score;
      o.perGame[g] = b.score;
    });
  });
  var overallList = Object.keys(overall).map(function (k) { return overall[k]; });
  overallList.sort(function (a, b) { return b.total - a.total; });

  var out = { ok: true, games: games, overall: overallList.slice(0, 100) };
  var text = JSON.stringify(out);
  if (text.length < 90000) cache.put('boards', text, CFG.BOARDS_CACHE_S);
  return out;
}

// ── pomocné ──────────────────────────────────────────────────

function secret_(key) {
  var props = PropertiesService.getScriptProperties();
  var v = props.getProperty(key);
  if (!v) {
    v = b64_(randomBytes_(32));
    props.setProperty(key, v);
  }
  return v;
}

function randomBytes_(n) {
  // Utilities.getUuid() používá kryptograficky bezpečný generátor; složíme z něj n bajtů.
  var hex = '';
  while (hex.length < n * 2) hex += Utilities.getUuid().replace(/-/g, '');
  var out = [];
  for (var i = 0; i < n; i++) out.push(parseInt(hex.substr(i * 2, 2), 16) - 128);
  return out;
}

function b64_(bytes) {
  return Utilities.base64Encode(bytes);
}

function hashKey_(key, salt) {
  return b64_(Utilities.computeHmacSha256Signature(salt + ':' + key, secret_('PEPPER')));
}

function makeToken_(name) {
  var exp = Math.floor(Date.now() / 1000) + CFG.TOKEN_TTL_S;
  var payload = Utilities.base64EncodeWebSafe(name + '|' + exp, Utilities.Charset.UTF_8);
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, secret_('TOKEN_KEY')));
  return payload + '.' + sig;
}

function checkToken_(token) {
  if (typeof token !== 'string' || token.length > 300) return null;
  var parts = token.split('.');
  if (parts.length !== 2) return null;
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret_('TOKEN_KEY')));
  if (!safeEqual_(sig, parts[1])) return null;
  var data = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8').split('|');
  if (data.length !== 2 || Number(data[1]) < Date.now() / 1000) return null;
  return data[0];
}

function safeEqual_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function findUser_(name) {
  var sh = sheet_('users', ['jmeno', 'jmeno_mala', 'sul', 'hash', 'vytvoreno']);
  var last = sh.getLastRow();
  if (last < 2) return null;
  var hit = sh.getRange(2, 2, last - 1, 1).createTextFinder(name.toLowerCase()).matchEntireCell(true).findNext();
  if (!hit) return null;
  var r = sh.getRange(hit.getRow(), 1, 1, 4).getValues()[0];
  return { name: String(r[0]), salt: String(r[2]), hash: String(r[3]) };
}

function cleanName_(v) {
  if (typeof v !== 'string') return null;
  var n = v.normalize('NFC').trim();
  return NAME_RE.test(n) ? n : null;
}

function isInt_(v) {
  return typeof v === 'number' && isFinite(v) && Math.floor(v) === v;
}

function sheet_(name, header) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
    sh.setFrozenRows(1);
    sh.getRange('B:B').setNumberFormat('@');
    if (name === 'users') sh.getRange('A:D').setNumberFormat('@');
  }
  return sh;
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
