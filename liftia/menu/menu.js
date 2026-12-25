// Liftia の共有メニュー（https://mochidostudio.com/liftia/menu/#1.<中身>）を表示する。
//
// 中身の形はアプリの WorkoutLog/Models/Sharing/SharedMenuPayload.swift が正。
//   <中身> = 短い JSON → raw DEFLATE → base64url（= なし）。先頭の "1." が版。
// 見た目はアプリのメニュー詳細（写真の見出し → 数字のパネル → 種目カード＋セット表）に合わせる。
// ⚠️ 中身は他人が作れる。必ず textContent で入れる（innerHTML を使わない）。上限も付ける。
// ⚠️ どこにも送らない（解析タグ・外部の読み込みを足さない）。種目名・写真・筋肉名は同じ場所の
//    exercise-names.json / art/ / photos/（WorkoutLog/Tools/generate_shared_menu_names.py の出力）から引く。
(function () {
  'use strict';

  var MAX_FRAGMENT = 16000;
  var MAX_BYTES = 96 * 1024;
  var MAX_ITEMS = 60;
  var MAX_SETS = 40;
  var VERSION = 1;
  var BASE = '/liftia/menu/';

  // アプリの MuscleDisplayCategory.init(_ id:) と同じ寄せ方（自作種目の筋肉に使う）
  var MUSCLE_FROM_ID = {
    chest: 'chest', upperChest: 'chest', shoulders: 'shoulders', frontDeltoid: 'shoulders', sideDeltoid: 'shoulders',
    rearDeltoid: 'shoulders', lats: 'lats', rhomboids: 'upperBack', traps: 'traps', lowerBack: 'lowerBack',
    biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', abs: 'abs', obliques: 'obliques', glutes: 'glutes',
    glutesMedius: 'glutes', quadriceps: 'quads', hamstrings: 'hamstrings', adductors: 'adductors',
    abductors: 'abductors', hipFlexors: 'hipFlexors', calves: 'calves'
  };

  var lang = (navigator.languages && navigator.languages[0]) || navigator.language || 'ja';
  var ja = /^ja\b/i.test(lang);
  var T = ja ? {
    pageTitle: 'Liftia のメニュー', untitled: '共有されたメニュー', shared: '共有されたメニュー',
    sharedRecord: '共有されたワークアウト',
    sharedRoutine: '共有されたルーティン',
    routineBadge: function (n) { return 'ルーティン · メニュー ' + n + ' 個'; },
    menus: 'メニュー',
    storeMenu: 'Liftia ストアのメニューです。アプリで開くと、ストアから追加できます。',
    packageRoutine: 'Liftia ストアのパッケージのルーティンです。アプリで開くと、ストアのこのパッケージが開きます。',
    recordBadge: function (date, minutes) { return date + 'のワークアウト' + (minutes ? ' · ' + minutes + '分' : ''); },
    openApp: 'アプリで開く',
    exercises: '種目', sets: 'セット', volume: '総重量',
    setsCount: function (n) { return n + ' セット'; },
    weightsOff: '重量は入っていません。アプリで開くと、あなたの記録と設定から入ります。',
    superset: 'スーパーセット', circuit: 'サーキット', rounds: function (n) { return n + ' 周'; },
    cols: { set: 'セット', rest: 'レスト', weight: '重量', reps: '回数', duration: '時間', distance: '距離', speed: '速度', rpe: 'RPE' },
    perHand: '× 2', custom: '自作種目',
    perHandNote: function (e) { return '重量は片手あたりです。' + ({ dumbbell: 'ダンベル', kettlebell: 'ケトルベル' }[e] || 'おもり') + 'を 2 個持ちます。'; }, storeBadge: 'Liftia ストア',
    kinds: { warmup: 'W', drop: 'D', failure: 'F', cooldown: 'C' },
    kindNames: { warmup: 'ウォームアップ', drop: 'ドロップ', failure: '限界', cooldown: 'クールダウン' },
    store: 'Liftia ストアのメニューです。アプリで開くと、ストアのこのメニューが開きます。',
    broken: 'リンクが途中で切れているか、壊れています。送った人にもう一度共有してもらってください。',
    large: 'このメニューは大きすぎて表示できません。',
    update: 'このメニューは新しいバージョンの Liftia で作られています。ページを再読み込みするか、アプリで開いてください。',
    unsupported: 'このブラウザではメニューを表示できません。「アプリで開く」を押してください。',
    empty: 'メニューの中身がありません。共有されたリンクをもう一度開いてください。',
    paren: function (s) { return '（' + s + '）'; },
    equipment: { barbell: 'バーベル', dumbbell: 'ダンベル', machine: 'マシン', cable: 'ケーブル', bodyweight: '自重', band: 'バンド', kettlebell: 'ケトルベル', smithMachine: 'スミスマシン', cardio: '有酸素', other: 'その他' }
  } : {
    pageTitle: 'Liftia template', untitled: 'Shared Template', shared: 'Shared template',
    sharedRecord: 'Shared workout',
    sharedRoutine: 'Shared routine',
    routineBadge: function (n) { return 'Routine · ' + n + (n === 1 ? ' template' : ' templates'); },
    menus: 'templates',
    storeMenu: 'A template from the Liftia Store. Open it in the app to add it from the Store.',
    packageRoutine: 'A routine from a Liftia Store package. Open it in the app to see the package in the Store.',
    recordBadge: function (date, minutes) { return 'Workout on ' + date + (minutes ? ' · ' + minutes + ' min' : ''); },
    openApp: 'Open in Liftia',
    exercises: 'exercises', sets: 'sets', volume: 'volume',
    setsCount: function (n) { return n + (n === 1 ? ' set' : ' sets'); },
    weightsOff: 'Weights aren’t included. Open it in the app to fill them in from your records and settings.',
    superset: 'Superset', circuit: 'Circuit', rounds: function (n) { return n + (n === 1 ? ' round' : ' rounds'); },
    cols: { set: 'SET', rest: 'REST', weight: 'WEIGHT', reps: 'REPS', duration: 'TIME', distance: 'DIST', speed: 'SPEED', rpe: 'RPE' },
    perHand: '× 2', custom: 'Custom exercise',
    perHandNote: function (e) { return 'Weight per hand — use two ' + ({ dumbbell: 'dumbbells', kettlebell: 'kettlebells' }[e] || 'weights') + '.'; }, storeBadge: 'Liftia Store',
    kinds: { warmup: 'W', drop: 'D', failure: 'F', cooldown: 'C' },
    kindNames: { warmup: 'Warm-up', drop: 'Drop', failure: 'Failure', cooldown: 'Cool-down' },
    store: 'This is a template from the Liftia Store. Open it in the app to see it in the Store.',
    broken: 'The link may be cut off or broken. Ask the sender to share it again.',
    large: 'This template is too large to show.',
    update: 'This template was made with a newer version of Liftia. Reload the page or open it in the app.',
    unsupported: "This browser can't show the template. Tap “Open in Liftia”.",
    empty: 'This template is empty. Open the shared link again.',
    paren: function (s) { return ' (' + s + ')'; },
    equipment: { barbell: 'Barbell', dumbbell: 'Dumbbell', machine: 'Machine', cable: 'Cable', bodyweight: 'Bodyweight', band: 'Band', kettlebell: 'Kettlebell', smithMachine: 'Smith', cardio: 'Cardio', other: 'Other' }
  };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = String(text);
    return e;
  }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max || 120) : ''; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function safeName(v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v) ? v : null; }

  document.documentElement.lang = ja ? 'ja' : 'en';
  document.title = T.pageTitle;
  $('title').textContent = T.pageTitle;
  $('topbar-note').textContent = T.shared;
  $('open-app').textContent = T.openApp;

  function fail(message) {
    var n = $('notice');
    n.textContent = message;
    n.hidden = false;
  }

  // MARK: 展開

  function base64url(text) {
    if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new Error('broken');
    var s = text.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function inflate(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('unsupported');
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    var reader = stream.getReader();
    var chunks = [], total = 0;
    for (;;) {
      var r = await reader.read();
      if (r.done) break;
      total += r.value.length;
      if (total > MAX_BYTES) { reader.cancel(); throw new Error('large'); }
      chunks.push(r.value);
    }
    var out = new Uint8Array(total), offset = 0;
    chunks.forEach(function (c) { out.set(c, offset); offset += c.length; });
    return new TextDecoder().decode(out);
  }

  async function readPayload(fragment) {
    if (!fragment) throw new Error('empty');
    if (fragment.length > MAX_FRAGMENT) throw new Error('large');
    var dot = fragment.indexOf('.');
    if (dot < 1) throw new Error('broken');
    var version = parseInt(fragment.slice(0, dot), 10);
    if (!(version > 0)) throw new Error('broken');
    if (version > VERSION) throw new Error('update');
    var payload = JSON.parse(await inflate(base64url(fragment.slice(dot + 1))));
    if (!payload || typeof payload !== 'object') throw new Error('broken');
    return payload;
  }

  // MARK: 表示用

  function trimNumber(v, digits) {
    var f = Math.pow(10, digits);
    return String(Math.round(v * f) / f);
  }

  function clock(seconds) {
    var s = Math.max(0, Math.round(seconds));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return h > 0 ? h + ':' + pad(m) + ':' + pad(r) : pad(m) + ':' + pad(r);
  }

  function entryFor(item, names) {
    return (names && names.x && names.x[str(item.id, 40).toUpperCase()]) || null;
  }

  // アプリの WorkoutItem.titleWithEquipment と同じ決め方。
  function exerciseTitle(item, entry, custom) {
    var given = str(item.n).trim();
    if (given) return given;                               // 名前を付け直した種目はそのまま
    var specific = entry && entry.e && entry.e[item.e];
    if (specific) return str(specific[ja ? 1 : 0]);        // 器具ごとの呼び名
    var base = custom ? (ja && custom.nj ? str(custom.nj) : str(custom.n))
                      : (entry ? str(entry.n[ja ? 1 : 0]) : '—');
    if (item.e === 'cardio') return base;                  // 有酸素は器具を添えない
    var equipment = T.equipment[item.e] || '';
    if (!equipment || base.toLowerCase().indexOf(equipment.toLowerCase()) >= 0) return base;
    return base + T.paren(equipment);
  }

  function muscleLine(entry, custom, names) {
    var keys = [];
    if (entry && Array.isArray(entry.m)) keys = entry.m;
    else if (custom && Array.isArray(custom.pm)) {
      custom.pm.forEach(function (m) { var k = MUSCLE_FROM_ID[m]; if (k && keys.indexOf(k) < 0) keys.push(k); });
    }
    var mu = (names && names.mu) || {};
    return keys.map(function (k) { return mu[k] ? mu[k][ja ? 1 : 0] : ''; }).filter(Boolean).slice(0, 4).join(' / ');
  }

  function artName(item, entry) {
    var name = entry && entry.i && safeName(entry.i[item.e]);
    return name || 'exercise-default-female';
  }

  function columnsFor(item) {
    var fields = Array.isArray(item.f) ? item.f : [];
    return ['weight', 'reps', 'duration', 'distance', 'speed', 'rpe'].filter(function (f) { return fields.indexOf(f) >= 0; });
  }

  function weightCell(set, item, assisted) {
    var grams = num(set.w);
    if (grams === null) return { value: '—' };
    var perHand = item.wm === 'perHand';
    var shown = perHand ? grams / 2 : grams;
    var lb = item.wu === 'lb';
    var value = lb ? shown / 453.59237 : shown / 1000;
    var text = trimNumber(value, lb ? 1 : 2);
    return { value: (assisted && value > 0 ? '−' : '') + text, unit: (lb ? 'lb' : 'kg') + (perHand ? ' ' + T.perHand : '') };
  }

  function cell(column, set, item, assisted) {
    switch (column) {
      case 'weight': return weightCell(set, item, assisted);
      case 'reps': return { value: num(set.r) !== null ? String(set.r) : '—' };
      case 'duration': return { value: num(set.du) !== null ? clock(set.du) : '—' };
      case 'distance': return num(set.d) !== null ? { value: trimNumber(set.d, 2), unit: item.du === 'mi' ? 'mi' : 'km' } : { value: '—' };
      case 'speed': return num(set.sp) !== null ? { value: trimNumber(set.sp, 1), unit: item.su === 'mph' ? 'mph' : 'km/h' } : { value: '—' };
      case 'rpe': return { value: num(set.rpe) !== null ? trimNumber(set.rpe, 1) : '—' };
    }
    return { value: '—' };
  }

  // MARK: 描画

  // ワークアウトの記録（`rc`）。日付と時間だけが入っている（時刻は入っていない＝アプリの SharedMenuPayload の頭注）。
  // 日付は "2026-12-25" の形だけを受け付け、暦にない日付は出さない。
  function recordLabel(rc) {
    if (!rc || typeof rc.d !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rc.d);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var date = new Date(Date.UTC(y, mo - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
    var text = ja ? mo + '月' + d + '日'
      : date.toLocaleDateString(lang, { month: 'short', day: 'numeric', timeZone: 'UTC' });
    var minutes = num(rc.m);
    return T.recordBadge(text, minutes !== null && minutes > 0 && minutes <= 1440 ? Math.round(minutes) : null);
  }

  function renderHero(payload, names) {
    var photo = safeName(payload.im);
    if (photo && names && Array.isArray(names.ph) && names.ph.indexOf(photo) >= 0) {
      $('hero-art').style.backgroundImage = 'url("' + BASE + 'photos/' + photo + '.webp")';
    } else if (typeof payload.c === 'string' && /^#?[0-9A-Fa-f]{6}$/.test(payload.c)) {
      var hex = payload.c.charAt(0) === '#' ? payload.c : '#' + payload.c;
      $('hero').style.background = 'linear-gradient(135deg, ' + hex + ', #14142b)';
    }
  }

  function renderStats(stats, payload) {
    var root = $('stats');
    var cells = [[stats.items, T.exercises], [stats.sets, T.sets]];
    if (payload.w && stats.volume > 0) cells.push([Math.round(stats.volume).toLocaleString() + ' kg', T.volume]);
    cells.forEach(function (c) {
      var box = el('div', 'stat');
      box.appendChild(el('div', 'stat-value num', c[0]));
      box.appendChild(el('div', 'stat-label', c[1]));
      root.appendChild(box);
    });
    root.hidden = false;
    if (!payload.w) {
      $('weights-note').textContent = T.weightsOff;
      $('weights-note').hidden = false;
    }
  }

  function renderCard(item, names, customs, stats) {
    var entry = entryFor(item, names);
    var custom = customs[str(item.id, 40).toUpperCase()] || null;
    var assisted = !!(entry && entry.a && entry.a.indexOf(item.e) >= 0);
    var sets = (Array.isArray(item.s) ? item.s : []).slice(0, MAX_SETS).filter(Boolean);
    var columns = columnsFor(item);
    var restOff = !item.rs || item.rs.off;

    var card = el('details', 'card');
    card.open = true;
    var summary = el('summary');
    var thumb = el('div', 'thumb');
    var img = el('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = BASE + 'art/' + artName(item, entry) + '.webp';
    img.onerror = function () { img.onerror = null; img.src = BASE + 'art/exercise-default-female.webp'; };
    thumb.appendChild(img);
    summary.appendChild(thumb);

    var text = el('div', 'card-text');
    var muscles = muscleLine(entry, custom, names);
    if (muscles) text.appendChild(el('p', 'muscles', muscles));
    text.appendChild(el('h2', null, exerciseTitle(item, entry, custom)));
    if (custom) text.appendChild(el('p', 'card-sub', T.custom));
    var foot = el('div', 'card-foot');
    foot.appendChild(el('span', 'sets-count', T.setsCount(sets.length)));
    foot.appendChild(el('span', 'chevron'));
    text.appendChild(foot);
    summary.appendChild(text);
    card.appendChild(summary);

    // セット表：セット / レスト / 記録項目（アプリのメニュー詳細と同じ並び。「前回」は自分の記録なので出さない）
    var template = ['44px'].concat(restOff ? [] : ['64px']).concat(columns.map(function () { return '1fr'; })).join(' ');
    var table = el('div', 'table');
    var head = el('div', 'row head');
    head.style.gridTemplateColumns = template;
    head.appendChild(el('span', null, T.cols.set));
    if (!restOff) head.appendChild(el('span', null, T.cols.rest));
    columns.forEach(function (c) { head.appendChild(el('span', null, T.cols[c])); });
    table.appendChild(head);

    sets.forEach(function (set, index) {
      var row = el('div', 'row');
      row.style.gridTemplateColumns = template;
      var no = el('span');
      no.appendChild(el('span', 'set-no num', index + 1));
      if (T.kinds[set.k]) {
        var kind = el('span', 'set-kind', T.kinds[set.k]);
        kind.title = T.kindNames[set.k];
        no.appendChild(kind);
      }
      row.appendChild(no);
      if (!restOff) row.appendChild(el('span', 'rest num', num(set.t) !== null ? clock(set.t) : clock(num(item.rs.s) || 0)));
      columns.forEach(function (c) {
        var v = cell(c, set, item, assisted);
        var box = el('span');
        box.appendChild(el('span', 'val num', v.value));
        if (v.unit) box.appendChild(el('span', 'unit', v.unit));
        row.appendChild(box);
      });
      table.appendChild(row);

      stats.sets++;
      // 総重量：アプリと同じく本番セットだけ・アシストは数えない
      if (!assisted && set.k !== 'warmup' && num(set.w) !== null && num(set.r) !== null) stats.volume += set.w / 1000 * set.r;
    });
    // 片手あたり：表の数字は 1 個ぶん。2 個持つことを表の下に書く（アプリの「片手あたり」と同じ意味）
    var perHandShown = item.wm === 'perHand' && columns.indexOf('weight') >= 0 &&
      sets.some(function (set) { return num(set.w) !== null; });
    if (perHandShown) table.appendChild(el('p', 'table-note', T.perHandNote(item.e)));
    card.appendChild(table);
    return card;
  }

  function render(payload, names) {
    var blocks = Array.isArray(payload.b) ? payload.b : [];
    var customs = {};
    (Array.isArray(payload.x) ? payload.x : []).forEach(function (c) {
      if (c && typeof c.id === 'string') customs[c.id.toUpperCase()] = c;
    });

    var title = str(payload.t, 60) || T.untitled;
    $('title').textContent = title;
    document.title = title + ' | Liftia';
    renderHero(payload, names);
    var record = recordLabel(payload.rc);
    if (record) {
      $('hero-badge').textContent = record;
      $('hero-badge').hidden = false;
      $('topbar-note').textContent = T.sharedRecord;
    }

    var stats = { items: 0, sets: 0, volume: 0 };
    renderBlocks(blocks, $('blocks'), names, customs, stats);

    if (stats.items === 0) { fail(T.empty); return; }
    renderStats(stats, payload);
  }

  function renderBlocks(blocks, root, names, customs, stats) {
    blocks.forEach(function (block) {
      if (!block || !Array.isArray(block.i)) return;
      var linked = (block.k === 'ss' || block.k === 'c') && block.i.length > 1;
      var group = el('section', 'group' + (linked ? ' linked' : ''));
      if (linked) {
        var label = block.k === 'ss' ? T.superset : T.circuit;
        if (num(block.r) !== null && block.r > 1) label += ' · ' + T.rounds(block.r);
        group.appendChild(el('div', 'group-label', label));
      }
      block.i.forEach(function (item) {
        if (!item || stats.items >= (stats.max || MAX_ITEMS)) return;
        stats.items++;
        group.appendChild(renderCard(item, names, customs, stats));
      });
      root.appendChild(group);
    });
  }

  // ルーティン（`rt`）。メニューを並び順に、番号付きの見出しで並べる。ストアのメニューは配信 ID だけ
  // （中身はアプリで開いたときにストアから）。パッケージ由来（`rt.p`）は中身を持たない。
  var MAX_ROUTINE_MENUS = 20;
  function renderRoutine(payload, names) {
    var rt = payload.rt;
    var title = str(rt.n, 120) || T.untitled;
    $('title').textContent = title;
    document.title = title + ' | Liftia';
    $('topbar-note').textContent = T.sharedRoutine;
    if (typeof rt.p === 'string') {
      $('hero-badge').textContent = T.storeBadge;
      $('hero-badge').hidden = false;
      fail(T.packageRoutine);
      return;
    }
    var menus = Array.isArray(rt.m) ? rt.m.slice(0, MAX_ROUTINE_MENUS) : [];
    $('hero-badge').textContent = T.routineBadge(menus.length);
    $('hero-badge').hidden = false;

    var customs = {};
    (Array.isArray(payload.x) ? payload.x : []).forEach(function (c) {
      if (c && typeof c.id === 'string') customs[c.id.toUpperCase()] = c;
    });
    var stats = { items: 0, sets: 0, volume: 0, max: 200 };
    var root = $('blocks');
    menus.forEach(function (menu, index) {
      if (!menu || typeof menu !== 'object') return;
      var section = el('section', 'routine-menu');
      var head = el('div', 'routine-head');
      head.appendChild(el('span', 'routine-no', String(index + 1)));
      head.appendChild(el('h2', 'routine-title', menu.st ? T.storeBadge : (str(menu.t, 60) || T.untitled)));
      section.appendChild(head);
      if (menu.st) {
        section.appendChild(el('p', 'routine-store', T.storeMenu));
      } else {
        var inner = el('div', 'blocks');
        renderBlocks(Array.isArray(menu.b) ? menu.b : [], inner, names, customs, stats);
        section.appendChild(inner);
      }
      root.appendChild(section);
    });
    if (menus.length === 0) { fail(T.empty); return; }
    if (stats.items > 0) renderStats(stats, payload);
  }

  async function main() {
    var fragment = location.hash.slice(1);
    try { fragment = decodeURIComponent(fragment); } catch (e) { /* そのまま使う */ }
    // 「アプリで開く」は同じ中身のまま liftia://menu#… へ。
    $('open-app').href = 'liftia://menu#' + fragment;

    var payload;
    try {
      payload = await readPayload(fragment);
    } catch (e) {
      var kind = e && e.message;
      fail(kind === 'large' ? T.large : kind === 'update' ? T.update : kind === 'unsupported' ? T.unsupported : kind === 'empty' ? T.empty : T.broken);
      return;
    }
    if (payload.rt && typeof payload.rt === 'object') {
      var routineNames = null;
      try {
        var r = await fetch(BASE + 'exercise-names.json?v=2', { cache: 'no-cache' });
        if (r.ok) routineNames = await r.json();
      } catch (e) { /* 名前が引けなくても中身は出す */ }
      renderRoutine(payload, routineNames);
      return;
    }
    if (payload.st) {
      $('hero-badge').textContent = T.storeBadge;
      $('hero-badge').hidden = false;
      fail(T.store);
      return;
    }
    var names = null;
    try {
      var res = await fetch(BASE + 'exercise-names.json?v=2', { cache: 'no-cache' });
      if (res.ok) names = await res.json();
    } catch (e) { /* 名前が引けなくても中身は出す */ }
    render(payload, names);
  }

  window.addEventListener('hashchange', function () { location.reload(); });
  main();
})();
