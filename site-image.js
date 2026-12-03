/**
 * site-image.js — 予約ページの、背景の写真
 *                 （先生が管理画面の「ホームページの編集」で替えたとき・2026-10-03。
 *                   替えていないときは季節の写真にする・2026-12-03）
 *
 * ★考え方
 *   ・このページに最初から入っている写真が「元」。通信が届かなくても、替えていなくても、元の写真が出る。
 *     2026-12-03 から、「元」は季節ごとの写真（春＝桜・夏＝若葉・秋＝紅葉・冬＝雪）。開けなければ夏の写真。
 *   ・先生が替えた写真の場所は、予約ページを開いたときにバックエンドから届く（script.js が渡してくる）。
 *     一度届いたら端末に覚えておき、次からは開いた瞬間にその写真を出す（途中で切り替わるのを見せない）。
 *   ・覚えていた写真がもう無くなっていたら、元の写真に戻す（真っ白にしない）。
 *
 * 写真の入れ物（<picture>）のすぐ下で読み込むこと。
 */
(function () {
  var KEY = 'torajiro_yoyaku_img_v1';
  // バックエンドが配る写真の住所の形（…/media/英数字）。これ以外は受け付けない
  var SHAPE = /^https:\/\/[a-z0-9.-]+\/media\/[A-Za-z0-9_-]{8,64}$/;

  var pic = document.querySelector('.hero-container picture');
  var img = pic && pic.querySelector('img');
  if (!img) { window.applyYoyakuImage = function () {}; window.yoyakuCustomImage = function () { return false; }; return; }
  var source = pic.querySelector('source');
  // いままでの写真（HTML に書いてある夏の写真）。どの写真も開けないときの、最後の写真
  var base = { src: img.getAttribute('src'), srcset: source ? source.getAttribute('srcset') : null };

  // ★2026-12-03 本人「オーナーが設定していない場合は、春夏秋冬を季節ごとに自動的に変更される仕様に」
  //   季節は season.js がページの先頭で決めて <html> に付けた印（season-spring など）を読む（決め方を2か所に持たない）。
  //   夏は、いままでの写真のまま。春・秋・冬の写真が開けなかったら、いままでの写真に戻す（真っ白にしない）。
  //   先生が管理画面で写真を入れたときは、季節の写真より先生の写真が先（下の applyYoyakuImage）。
  var SEASON_FILES = { spring: 'yoyaku_haru', autumn: 'yoyaku_aki', winter: 'yoyaku_fuyu' };
  var sm = /(?:^|\s)season-(spring|summer|autumn|winter)(?:\s|$)/.exec(document.documentElement.className || '');
  var sf = (sm && Object.prototype.hasOwnProperty.call(SEASON_FILES, sm[1])) ? SEASON_FILES[sm[1]] : '';
  var original = sf ? { src: sf + '.jpg', srcset: base.srcset ? sf + '.webp' : null } : base;   // 「元」の写真＝いまの季節の写真
  var current = '';   // いま出している「替えた写真」。元の写真のときは空
  var want = null;    // いちばん新しい指示（2026-11-30：待つ間に別の指示が来たら、古い写真を出さない）
  // 先生の写真を出す（出そうとしている）か。冬の背景の動画（yoyaku-video.js）が、先生の写真のときは動画を出さないために見る（2026-12-03）
  window.yoyakuCustomImage = function () { return !!want; };

  function put(o) {
    if (source) { if (o.srcset) source.setAttribute('srcset', o.srcset); else source.removeAttribute('srcset'); }
    img.setAttribute('src', o.src);
  }
  // 季節の写真が開けなかったとき：これからは、いままでの写真を「元」にして出し直す（1回だけ。いままでの写真が開けなければ、それ以上は追わない）
  function onSeasonError() {
    img.onerror = null;
    if (original === base) return;
    original = base;
    if (!current) put(base);
  }

  function restore() {
    current = '';
    img.onerror = (original === base) ? null : onSeasonError;
    put(original);
  }
  if (sf) restore();   // 開いた瞬間から、いまの季節の写真にする
  function show(url) {
    current = url;
    // 元の写真（WebP）の指定を外す。外さないと、そちらが優先されて替わらない
    if (source) source.removeAttribute('srcset');
    img.onerror = function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      restore();
    };
    img.setAttribute('src', url);
  }

  /** バックエンドの答えが届いたときに呼ぶ。url が空なら元の写真に戻す */
  window.applyYoyakuImage = function (url) {
    url = (typeof url === 'string' && SHAPE.test(url)) ? url : '';
    try { if (url) localStorage.setItem(KEY, url); else localStorage.removeItem(KEY); } catch (e) {}
    want = url;
    if (url === current) return;
    if (!url) { restore(); return; }
    // 新しい写真を先に読み込み、読めてから、ふわっと入れ替える
    var pre = new Image();
    pre.onload = function () {
      if (want !== url) return;   // 待つ間に別の指示が来た
      img.style.transition = 'opacity 0.4s ease';
      img.style.opacity = '0';
      setTimeout(function () {
        // 薄くしている間に別の指示（外す・別の写真）が来たら、この写真は出さない（2026-12-03 点検の軽5）
        if (want === url) show(url);
        img.style.opacity = '1';
      }, 400);
    };
    pre.src = url;
  };

  // ★覚えていた写真も、読めてから替える（2026-11-30 点検の中2。前は読み終わる前に替えていて、遅い回線では背景が空になる間があった）。
  //   替わるまでは、元の写真が出ている。開けなければ覚え書きを消し、元の写真のまま
  try {
    var saved = localStorage.getItem(KEY);
    if (saved && SHAPE.test(saved)) {
      want = saved;
      var first = new Image();
      first.onload = function () { if (want === saved && current !== saved) show(saved); };
      first.onerror = function () { try { if (localStorage.getItem(KEY) === saved) localStorage.removeItem(KEY); } catch (e) {} };
      first.src = saved;
    }
  } catch (e) { /* 覚え書きが読めない端末では、元の写真のまま */ }
})();
