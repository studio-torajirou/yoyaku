/**
 * site-image.js — 予約ページの、背景の写真
 *                 （先生が管理画面の「ホームページの編集」で替えたとき・2026-10-03。
 *                   替えていないときは季節の写真にする・2026-12-03）
 *
 * ★考え方
 *   ・このページに最初から入っている写真が「元」。通信が届かなくても、替えていなくても、元の写真が出る。
 *     2026-12-03 から、「元」は季節ごとの写真（春＝桜・夏＝若葉・秋＝紅葉・冬＝雪）。開けなければ夏の写真。
 *     ただし冬に背景の動画（yoyaku-video.js）が動いているときは、「元」は動画の最初のコマの絵（開けなければ冬の写真→夏の写真）。
 *   ・出すつもりの絵を読み終えるまでは、何も見せない（style.css の hero-img-ready。2026-12-03 夜）。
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
  var seasonPhoto = sf ? { src: sf + '.jpg', srcset: base.srcset ? sf + '.webp' : null } : base;   // いまの季節の写真
  var original = seasonPhoto;   // 「元」の写真
  // ★2026-12-03 夜 本人「デフォルトの画像は少しでも見せるとイメージが変わる」「開いた瞬間から動画を表示」
  //   冬の背景の動画（yoyaku-video.js。このファイルより先に読み込む）が「動画の最初のコマの絵」を決めていたら、冬の写真の代わりにそれを「元」にする。
  //   開けなければ冬の写真 → いままでの写真の順に戻す（真っ白にしない）
  var pv = window.yoyakuWinterPoster;
  if (sm && sm[1] === 'winter' && typeof pv === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(pv)) {
    original = { src: pv + '.jpg', srcset: base.srcset ? pv + '.webp' : null };
  }
  var current = '';   // いま出している「替えた写真」。元の写真のときは空
  var want = null;    // いちばん新しい指示（2026-11-30：待つ間に別の指示が来たら、古い写真を出さない）
  // 先生の写真を出す（出そうとしている）か。冬の背景の動画（yoyaku-video.js）が、先生の写真のときは動画を出さないために見る（2026-12-03）
  window.yoyakuCustomImage = function () { return !!want; };

  function put(o) {
    if (source) { if (o.srcset) source.setAttribute('srcset', o.srcset); else source.removeAttribute('srcset'); }
    img.setAttribute('src', o.src);
  }
  // 季節の写真が開けなかったとき：これからは、いままでの写真を「元」にして出し直す（1回だけ。いままでの写真が開けなければ、それ以上は追わない）
  // 動画の最初のコマの絵が開けなかったときは、先に季節の写真へ（2026-12-03 夜）
  function onSeasonError() {
    if (original !== seasonPhoto && original !== base) {
      original = seasonPhoto;
      if (!current) { img.onerror = (original === base) ? null : onSeasonError; put(original); }
      return;
    }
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
  // ★出すつもりの絵を読み終えてから見せる（2026-12-03 夜 本人「デフォルトの画像は少しでも見せるとイメージが変わる」）。
  //   style.css の .hero-img は、hero-img-ready が付くまで見えない。HTML に書いた夏の写真が端末に残っていて先に出来上がっても、
  //   それは「出すつもりの絵」ではないので見せない。一度出したあとの入れ替え（先生の写真など）は、今までどおり applyYoyakuImage がふわっと替える
  function intended() {
    var cs = img.currentSrc || img.src || '';
    var names = current ? [current] : [original.srcset, original.src];
    for (var i = 0; i < names.length; i++) {
      var n = names[i];
      if (n && cs.length >= n.length && cs.slice(-n.length) === n) return true;
    }
    return false;
  }
  // 先生の写真を端末に覚えているときは、それが届くまで（最長 HOLD ミリ秒）、元の絵を出さずに待つ
  // （点検の中1：待たないと、元の絵が0.5秒ほど見えてから先生の写真へ急に替わる）
  var HOLD = 1500;
  var holdUntil = 0;
  function reveal() {
    if (!(img.complete && img.naturalWidth && intended())) return;
    if (!current && want && Date.now() < holdUntil) return;   // 覚えた先生の写真を待っている間
    img.classList.add('hero-img-ready');
  }
  img.addEventListener('load', reveal);
  img.classList.add('hero-img-js');   // プログラムが動いている印（style.css の「4秒後には出す」を止める）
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
      holdUntil = Date.now() + HOLD;
      setTimeout(reveal, HOLD + 50);   // 待ちきれなかったら、元の絵を出す
      var first = new Image();
      first.onload = function () { if (want === saved && current !== saved) show(saved); };
      first.onerror = function () {
        try { if (localStorage.getItem(KEY) === saved) localStorage.removeItem(KEY); } catch (e) {}
        // 覚えていた写真がもう無い：先生の写真は無い扱いにして、元の絵をすぐ出す（点検の軽2：want が残ると、予約の仕組みにつながらない間ずっと動画も出なかった）
        if (want === saved) want = null;
        holdUntil = 0;
        reveal();
      };
      first.src = saved;
    }
  } catch (e) { /* 覚え書きが読めない端末では、元の写真のまま */ }
  reveal();   // もう読み終えているとき（夏＝HTML の写真がそのまま「元」・端末に残っていた絵）
})();
