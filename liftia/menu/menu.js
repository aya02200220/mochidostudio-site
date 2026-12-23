// Liftia の共有メニュー（https://mochidostudio.com/liftia/menu/#1.<中身>）を表示する。
//
// 中身の形はアプリの WorkoutLog/Models/Sharing/SharedMenuPayload.swift が正。
//   <中身> = 短い JSON → raw DEFLATE → base64url（= なし）。先頭の "1." が版。
// ⚠️ 中身は他人が作れる。必ず textContent で入れる（innerHTML を使わない）。上限も付ける。
// ⚠️ どこにも送らない（解析タグ・外部の読み込みを足さない）。種目名は同じ場所の exercise-names.json
//    （WorkoutLog/Tools/generate_shared_menu_names.py の出力）から引く。
(function () {
  'use strict';

  var MAX_FRAGMENT = 16000;
  var MAX_BYTES = 96 * 1024;
  var MAX_ITEMS = 60;
  var MAX_SETS = 40;
  var VERSION = 1;

  var lang = (navigator.languages && navigator.languages[0]) || navigator.language || 'ja';
  var ja = /^ja\b/i.test(lang);
  var T = ja ? {
    pageTitle: 'Liftia のメニュー', untitled: '共有されたメニュー',
    openApp: 'アプリで開く', appStore: 'App Store（準備中）',
    hint: 'アプリが開かないときは「アプリで開く」を押してください。',
    exercises: function (n) { return n + ' 種目'; }, sets: function (n) { return n + ' セット'; },
    weightsOn: '重量あり', weightsOff: '重量なし（アプリで開くと、あなたの記録と設定から入ります）',
    superset: 'スーパーセット', circuit: 'サーキット', rounds: function (n) { return n + ' 周'; },
    rest: function (t) { return '休憩 ' + t; }, restOff: '休憩なし',
    reps: function (n) { return n + ' 回'; }, perHand: '片手', rpe: 'RPE',
    types: { warmup: 'ウォームアップ', drop: 'ドロップ', failure: '限界', cooldown: 'クールダウン' },
    sides: { left: '左', right: '右', bilateral: '両側' },
    store: 'Liftia ストアのメニューです。アプリで開くと、ストアのこのメニューが開きます。',
    custom: '自作種目', broken: 'リンクが途中で切れているか、壊れています。送った人にもう一度共有してもらってください。',
    large: 'このメニューは大きすぎて表示できません。',
    update: 'このメニューは新しいバージョンの Liftia で作られています。ページを再読み込みするか、アプリで開いてください。',
    unsupported: 'このブラウザではメニューを表示できません。「アプリで開く」を押してください。',
    empty: 'メニューの中身がありません。共有されたリンクをもう一度開いてください。',
    equipment: { barbell: 'バーベル', dumbbell: 'ダンベル', machine: 'マシン', cable: 'ケーブル', bodyweight: '自重', band: 'バンド', kettlebell: 'ケトルベル', smithMachine: 'スミスマシン', cardio: '有酸素', other: 'その他' }
  } : {
    pageTitle: 'Liftia template', untitled: 'Shared Template',
    openApp: 'Open in App', appStore: 'App Store (coming soon)',
    hint: "If the app doesn't open, tap “Open in App”.",
    exercises: function (n) { return n + (n === 1 ? ' exercise' : ' exercises'); },
    sets: function (n) { return n + (n === 1 ? ' set' : ' sets'); },
    weightsOn: 'Weights included', weightsOff: "Weights not included (the app fills them in from your records and settings)",
    superset: 'Superset', circuit: 'Circuit', rounds: function (n) { return n + (n === 1 ? ' round' : ' rounds'); },
    rest: function (t) { return 'Rest ' + t; }, restOff: 'No rest',
    reps: function (n) { return n + (n === 1 ? ' rep' : ' reps'); }, perHand: 'each', rpe: 'RPE',
    types: { warmup: 'Warm-up', drop: 'Drop', failure: 'Failure', cooldown: 'Cool-down' },
    sides: { left: 'Left', right: 'Right', bilateral: 'Both' },
    store: 'This is a template from the Liftia Store. Open it in the app to see it in the Store.',
    custom: 'Custom exercise', broken: 'The link may be cut off or broken. Ask the sender to share it again.',
    large: 'This template is too large to show.',
    update: 'This template was made with a newer version of Liftia. Reload the page or open it in the app.',
    unsupported: "This browser can't show the template. Tap “Open in App”.",
    empty: 'This template is empty. Open the shared link again.',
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

  document.documentElement.lang = ja ? 'ja' : 'en';
  document.title = T.pageTitle + ' | Mochido Studio';
  $('title').textContent = T.pageTitle;
  $('open-app').textContent = T.openApp;
  $('app-store').textContent = T.appStore;
  $('hint').textContent = T.hint;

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
    var json = await inflate(base64url(fragment.slice(dot + 1)));
    var payload = JSON.parse(json);
    if (!payload || typeof payload !== 'object') throw new Error('broken');
    return payload;
  }

  // MARK: 表示用

  function weightText(grams, unit, meaning, assisted) {
    var total = num(grams);
    if (total === null) return null;
    var perHand = meaning === 'perHand';
    var shown = perHand ? total / 2 : total;
    var value = unit === 'lb' ? shown / 453.59237 : shown / 1000;
    var rounded = Math.round(value * 100) / 100;
    var text = (assisted && rounded > 0 ? '−' : '') + rounded + ' ' + (unit === 'lb' ? 'lb' : 'kg');
    return perHand ? (ja ? T.perHand + ' ' + text : text + ' ' + T.perHand) : text;
  }

  function clock(seconds) {
    var s = Math.max(0, Math.round(seconds));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return h > 0 ? h + ':' + pad(m) + ':' + pad(r) : m + ':' + pad(r);
  }

  function exerciseName(item, names, customs) {
    var custom = str(item.n);
    if (custom) return custom;
    var id = str(item.id, 40).toUpperCase();
    var c = customs[id];
    if (c) return ja && c.nj ? str(c.nj) : str(c.n);
    var entry = names && names.x && names.x[id];
    if (!entry) return '—';
    var byEquipment = entry.e && entry.e[item.e];
    var pair = byEquipment || entry.n;
    return pair ? str(pair[ja ? 1 : 0]) : '—';
  }

  function isAssisted(item, names) {
    var entry = names && names.x && names.x[str(item.id, 40).toUpperCase()];
    return !!(entry && entry.a && entry.a.indexOf(item.e) >= 0);
  }

  function setLine(set, item, assisted) {
    // 重量と回数は「60 kg × 8 回」、それ以外は「 · 」でつなぐ。
    var head = [];
    var w = weightText(set.w, item.wu, item.wm, assisted);
    if (w) head.push(w);
    if (num(set.r) !== null && (item.f || []).indexOf('reps') >= 0) head.push(T.reps(set.r));
    var parts = head.length ? [head.join(' × ')] : [];
    if (num(set.du) !== null && set.du > 0) parts.push(clock(set.du));
    if (num(set.d) !== null && set.d > 0) parts.push(set.d + ' ' + (item.du === 'mi' ? 'mi' : 'km'));
    if (num(set.sp) !== null && set.sp > 0) parts.push(set.sp + ' ' + (item.su === 'mph' ? 'mph' : 'km/h'));
    if (num(set.rpe) !== null && set.rpe > 0) parts.push(T.rpe + ' ' + set.rpe);
    return parts.join(' · ') || '—';
  }

  // MARK: 描画

  function render(payload, names) {
    var blocks = Array.isArray(payload.b) ? payload.b : [];
    var customs = {};
    (Array.isArray(payload.x) ? payload.x : []).forEach(function (c) {
      if (c && typeof c.id === 'string') customs[c.id.toUpperCase()] = c;
    });

    var title = str(payload.t, 60) || T.untitled;
    $('title').textContent = title;
    document.title = title + ' | Liftia';

    var itemCount = 0, setCount = 0;
    var root = $('blocks');
    blocks.forEach(function (block) {
      if (!block || !Array.isArray(block.i)) return;
      var wrap = el('section', 'block' + (block.k === 'ss' || block.k === 'c' ? ' superset' : ''));
      if (block.k === 'ss' || block.k === 'c') {
        var label = block.k === 'ss' ? T.superset : T.circuit;
        if (num(block.r) !== null && block.r > 1) label += ' · ' + T.rounds(block.r);
        wrap.appendChild(el('span', 'block-label', label));
      }
      block.i.forEach(function (item) {
        if (!item || itemCount >= MAX_ITEMS) return;
        itemCount++;
        var card = el('article', 'ex');
        card.appendChild(el('h2', null, exerciseName(item, names, customs)));

        var sub = [T.equipment[item.e] || ''];
        if (customs[str(item.id, 40).toUpperCase()]) sub.push(T.custom);
        if (item.rs && num(item.rs.s) !== null) sub.push(item.rs.off ? T.restOff : T.rest(clock(item.rs.s)));
        card.appendChild(el('p', 'ex-sub', sub.filter(Boolean).join(' · ')));

        var list = el('ol', 'sets');
        var assisted = isAssisted(item, names);
        (Array.isArray(item.s) ? item.s : []).slice(0, MAX_SETS).forEach(function (set, index) {
          if (!set) return;
          setCount++;
          var li = el('li');
          li.appendChild(el('span', 'set-no', index + 1));
          var tags = [];
          if (T.types[set.k]) tags.push(T.types[set.k]);
          if (T.sides[set.sd]) tags.push(T.sides[set.sd]);
          if (tags.length) li.appendChild(el('span', 'set-tag', tags.join(' · ')));
          li.appendChild(el('span', 'set-val', setLine(set, item, assisted)));
          list.appendChild(li);
        });
        card.appendChild(list);
        wrap.appendChild(card);
      });
      root.appendChild(wrap);
    });

    if (itemCount === 0) { fail(T.empty); return; }
    $('meta').textContent = [T.exercises(itemCount), T.sets(setCount), payload.w ? T.weightsOn : T.weightsOff].join(' · ');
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
    if (payload.st) {
      $('badge').textContent = 'Liftia Store';
      fail(T.store);
      return;
    }
    var names = null;
    try {
      var res = await fetch('/liftia/menu/exercise-names.json', { cache: 'force-cache' });
      if (res.ok) names = await res.json();
    } catch (e) { /* 名前が引けなくても中身は出す */ }
    render(payload, names);
  }

  window.addEventListener('hashchange', function () { location.reload(); });
  main();
})();
