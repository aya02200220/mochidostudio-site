/* 言語の切り替え: 右上の「EN / 日本語」で選んだ言語を覚えておく（日本語ページの頭の小さなスクリプトが見て、英語版へ移すかを決める） */
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('[data-lang]');
  if (!a) return;
  try { localStorage.setItem('lang', a.getAttribute('data-lang')); } catch (err) {}
});
