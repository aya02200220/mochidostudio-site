// Liftia のお問い合わせ（https://mochidostudio.com/liftia/support/）。
//
// アプリから開くとき、# の後ろに付く形（アプリの WorkoutLog/Models/Friends/FriendReport.swift が正）：
//   #report.<管理番号（16進64文字）>.<相手の名前（UTF-8 の base64url・無くてもよい）>   …「報告する」
//   #appeal.<管理番号>（番号は無くてもよい）                                           …利用停止の画面の「問い合わせる」
//   #app.<アプリと iOS の版（base64url）>                                              …設定の「お問い合わせ」
// ⚠️ 名前も番号も他人が作れる。必ず textContent で入れる（innerHTML を使わない）。長さも抑える。
//    番号はメールの中の目印でしかない。止めるかどうかは人が内容を見て決める。
// ⚠️ 値（topic / reason の value）は下の TOPIC / REASON と揃える。メールは日本語で届く。
(function () {
  'use strict';

  // トップページのフォームと同じキー（公開してよいもの）。
  var ACCESS_KEY = '9693dacd-8fd6-46f7-bf6a-e9b163b0a30d';
  var TOPIC = { question: '使い方', bug: '不具合', request: 'ご要望', report: 'ユーザーの報告', other: 'そのほか', appeal: '利用停止について' };
  var REASON = { 'name-photo': '名前・写真が不適切', impersonation: 'なりすまし', harassment: 'いやがらせ', other: 'そのほか' };

  var lang = (navigator.languages && navigator.languages[0]) || navigator.language || 'ja';
  var ja = /^ja\b/i.test(lang);
  var T = ja ? {
    title: 'お問い合わせ', lead: 'なんでもお気軽にどうぞ。',
    reportTitle: 'ユーザーを報告', reportLead: '相手に通知は届きません。何があったか教えてください。',
    appealTitle: '利用停止について', appealLead: '停止に心あたりがないときや、解除してほしいときはお知らせください。',
    hint: '相手の名前と、いつ・何があったかを書いてください。',
    appInfo: function (v) { return '一緒に送る情報：' + v; },
    numberInfo: { report: '相手を見分けるための番号', appeal: 'あなたのアカウントを見分けるための番号' },
    unknownName: '名前なし',
    missing: '内容と、返信先のメールアドレスを入れてください。', sending: '送信しています…',
    failed: '送信できませんでした。時間をおいてもう一度試すか、下のメールアドレスに直接お送りください。'
  } : {
    title: 'Contact', lead: 'Questions, bugs, ideas — anything is welcome.',
    reportTitle: 'Report someone', reportLead: 'They won’t be notified. Tell us what happened.',
    appealTitle: 'About your suspension', appealLead: 'Let us know if you think this was a mistake or want it lifted.',
    hint: 'Include their name, and what happened and when.',
    appInfo: function (v) { return 'Also sent: ' + v; },
    numberInfo: { report: 'a number that identifies them', appeal: 'a number that identifies your account' },
    unknownName: 'No name',
    missing: 'Enter your message and an email address we can reply to.', sending: 'Sending…',
    failed: 'Couldn’t send. Try again later, or email us at the address below.'
  };

  function $(id) { return document.getElementById(id); }

  if (!ja) {
    document.documentElement.lang = 'en';
    var text = {
      'topics-legend': 'Topic', 'reasons-legend': 'Reason', 'person-label': 'Reporting', 'message-label': 'Message',
      'email-label': 'Your email', 'name-label': 'Your name (optional)', submit: 'Send',
      'done-title': 'Sent', 'done-text': 'Thank you. We’ll look into it.',
      privacy: 'What you enter is emailed to Mochido Studio through a form service (Web3Forms). It’s only used to reply and follow up.',
      'mail-label': 'You can also email '
    };
    Object.keys(text).forEach(function (id) { $(id).textContent = text[id]; });
    var options = {
      topic: { question: 'How to use', bug: 'Bug', request: 'Suggestion', report: 'Report someone', other: 'Other' },
      reason: { 'name-photo': 'Inappropriate name or photo', impersonation: 'Impersonation', harassment: 'Harassment', other: 'Other' }
    };
    Object.keys(options).forEach(function (name) {
      document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
        input.nextElementSibling.textContent = options[name][input.value];
      });
    });
  }

  function decoded(s, max) {
    if (!s || s.length > 600 || !/^[A-Za-z0-9_-]+$/.test(s)) return '';
    var b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    try {
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var value = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim();
      return Array.from(value).slice(0, max).join('');
    } catch (e) { return ''; }
  }

  var parts = location.hash.slice(1).split('.');
  var kind = parts[0];
  var number = /^[0-9a-f]{64}$/.test(parts[1] || '') ? parts[1] : '';
  var isReport = kind === 'report' && !!number;   // 相手が決まっている報告
  var isAppeal = kind === 'appeal';
  var person = isReport ? decoded(parts[2], 40) : '';
  var appInfo = kind === 'app' ? decoded(parts[1], 80) : '';

  $('title').textContent = isReport ? T.reportTitle : isAppeal ? T.appealTitle : T.title;
  $('lead').textContent = isReport ? T.reportLead : isAppeal ? T.appealLead : T.lead;
  document.title = 'Liftia ' + $('title').textContent;
  $('topics').hidden = isReport || isAppeal;
  $('person').hidden = !isReport;
  $('person-name').textContent = person || T.unknownName;
  $('hint').textContent = T.hint;
  var also = appInfo || (number && (isReport || isAppeal) ? T.numberInfo[kind] : '');
  if (also) { $('app-info').textContent = T.appInfo(also); $('app-info').hidden = false; }

  var form = $('form');
  function topic() { return isReport ? 'report' : isAppeal ? 'appeal' : new FormData(form).get('topic'); }
  function update() {
    $('reasons').hidden = topic() !== 'report';
    $('hint').hidden = topic() !== 'report' || isReport;
  }
  form.addEventListener('change', update);
  update();
  window.addEventListener('hashchange', function () { location.reload(); });

  function say(message, isError) {
    $('status').textContent = message;
    $('status').dataset.kind = isError ? 'error' : '';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var data = new FormData(form);
    var message = (data.get('message') || '').trim();
    var email = (data.get('email') || '').trim();
    var name = (data.get('name') || '').trim();
    var validEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
    if (!message || !validEmail) {
      say(T.missing, true);
      (message ? $('email') : $('message')).focus();
      return;
    }
    if (data.get('botcheck')) return;

    var body = {
      access_key: ACCESS_KEY,
      subject: '【Liftia・' + TOPIC[topic()] + '】' + (person || name || email),
      from_name: 'Liftia お問い合わせ',
      name: name || '（なし）', email: email, 'ご用件': TOPIC[topic()], message: message, botcheck: ''
    };
    if (topic() === 'report') body['理由'] = REASON[data.get('reason')];
    if (isReport) body['報告された人'] = person || '（名前なし）';
    if (number && (isReport || isAppeal)) body['管理番号'] = number;
    if (appInfo) body['アプリ'] = appInfo;
    body['言語'] = lang;

    $('submit').disabled = true;
    say(T.sending, false);
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (result) {
      if (!result.success) throw new Error(result.message);
      form.hidden = true;
      $('lead').hidden = true;
      $('done').hidden = false;
      $('done-title').focus();
    }).catch(function () {
      say(T.failed, true);
    }).then(function () { $('submit').disabled = false; });
  });
})();
