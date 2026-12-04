/**
 * yoyaku-video.js — 冬のあいだ、予約ページの背景を動画にする（2026-12-03。夜から先生の逆立ちの動画）
 *
 * 本人「30秒にしてそれを背景に」「重くなるのが嫌なので軽量化してから」「数日で直すかもしれないので、すぐに元に戻せるように」
 *     「動画が終わったら動画の最初で止まってほしい・1回だけ再生すれば十分」
 *
 * ★2026-12-03 夜、動画を「先生が外で逆立ち・側転をしている動画（長袖・22.5秒）」に替えた。
 *   本人「長袖の動画をそのまま背景に使ったほうが良いかもしれない」→ 見本を見て「これを背景に実装してください」。
 *   加工はせず、最後に振り向いて顔が大きく写る所の手前で切り、上に入っていた字は縦長に切り出して外した。
 *   （作り方の記録は、このファイルの外の作業記録にある。配られるファイルなので、撮った場所・日付・手元の場所は書かない）
 *
 * ★元に戻すとき（どれも、index.html の「yoyaku-video.js?v=…」の日付を上げて公開する）
 *   ・前の「冬の絵の回り込み動画（30秒）」に戻す：下の FILES を { tate: 'yoyaku_fuyu_tate.mp4', yoko: 'yoyaku_fuyu_yoko.mp4' } に、
 *     **POSTERS を null に**（しないと、先生の動画の最初のコマから回り込み動画へ、別の絵に切り替わって見える）。ファイルは残してある
 *   ・動画をやめて冬の写真だけにする：下の VIDEO_ON を false に。動画と最初のコマの絵のファイルは残しておいてよい（読み込まれない）
 *   ・何もしなくても、日本時間の 2027-01-01 0時に、ふつうの冬の写真へ自動で戻る（下の VIDEO_UNTIL。2026-12-04 本人の希望）
 *   （?v= を上げないと、前に開いた端末は、github.io の控え（約10分）の間、古い版を使う）
 *
 * ★考え方
 *   ・絵（site-image.js が出す、動画の最初のコマの絵。POSTERS が null なら冬の写真）は、そのまま下に敷いておく。
 *     動画は、読み込めて動き出してから、ふわっと上に重ねる。
 *     動画が読めない・自動で動かせない（iPhone の低電力モードなど）ときは、何もせず絵のまま。真っ白にしない。
 *   ・出すのは冬（season.js の印 season-winter）で、先生が写真を替えていないときだけ。先生の写真が届いたら、動画はやめる。
 *   ・軽くするため：スマホ（縦長の画面）には縦長の動画（約1.0MB）、パソコン（横長）には横長（約1.1MB。真ん中に縦の動画・左右はぼかし）。音は入れていない。
 *     読み始めるのは、ページを読み終えて、予約の仕組みから最初の答え（先生の写真があるか）が届いてから（届かなければ5秒後）。
 *     「データを節約」の設定の端末・とても遅い回線では読み込まない（ただし iPhone はこの設定をページに教えない）。
 *   ・「動きを減らす」設定の端末では動かさない。動く物には止める手段を置く（goma さんの点検の学び9）→ 「背景の動きを止める」ボタン。
 *     止めたことは端末に覚えておき、次からは読み込みもしない。ボタンは画面の右上の隅に置く（あとから出ても、ほかのボタンを動かさない）。
 *   ・流すのは1回だけ。最後まで流れたら、写真へふわっと戻してから、動画の最初のコマを出して止める（急に絵が飛ばないように）。
 *     止まったあとは動く物が無いので、「止める」ボタンも外す。
 *
 * ★開いた瞬間に出す絵（2026-12-03 夜）
 *   本人「デフォルトの画像が最初に少し現れてから動画が始まりました」「少しでも見せるとイメージが変わる」「開いた瞬間から動画を表示」
 *   → 冬の写真の代わりに「動画の最初のコマの絵」（POSTERS）を、開いた瞬間から出す。動画はそのコマから動き出すので、絵が入れ替わって見えない。
 *     動画を動かさない端末（動きを減らす・データ節約・自動再生できない）でも、この絵を出す（冬の写真と行き来させない）。
 *     絵は site-image.js が出す（先生の写真があれば、そちらが先なのは今までどおり）。そのため、このファイルは site-image.js より先に読み込む。
 *   ・前の回り込み動画に戻すときは、POSTERS も null にする（冬の写真から始まる、前の形に戻る）
 *
 * 写真の入れ物（.hero-container）の中、site-image.js の前で読み込むこと。
 */
(function () {
  var VIDEO_ON = true;   // ★元に戻すときは false（上の説明のとおり、index.html の ?v= も上げる）
  var FILES = { tate: 'yoyaku_mori_tate.mp4', yoko: 'yoyaku_mori_yoko.mp4' };   // 2026-12-03 夜から先生の動画。前の回り込み動画は yoyaku_fuyu_tate.mp4・yoyaku_fuyu_yoko.mp4
  var POSTERS = { tate: 'yoyaku_mori_tate_first', yoko: 'yoyaku_mori_yoko_first' };   // 動画の最初のコマの絵（.jpg と .webp）。前の回り込み動画に戻すときは null
  var STOP_KEY = 'torajiro_bg_video_stop_v1';
  var FADE = 1200;   // ミリ秒。重ねる・外すときに、ふわっと変える長さ（style.css の .hero-video と同じ）
  var WAIT_ANSWER = 5000;   // 予約の仕組みの最初の答えを待つ長さ（届かないとき）
  // ★2026-12-04 本人「1月になったら、本来設定した基本の静止画の春夏秋冬の冬バージョンに戻してもらえる設定は出来ますか」
  //   日本時間の 2027-01-01 0時から、動画も最初のコマの絵も出さない（ふつうの冬の写真 yoyaku_fuyu に戻る。3月からは春の写真）。
  //   「毎年1月まで」ではなく、この日の1回だけ（次の12月に、勝手に動画が戻らないように）。延ばすときは、この日付を変えて ?v= を上げる。
  //   日付は端末の時計で見る（時計が大きくずれている端末だけは、ずれた日付で切り替わる）
  var VIDEO_UNTIL = Date.UTC(2026, 11, 31, 15, 0, 0);   // = 2027-01-01 00:00（日本時間）。月は0から数えるので 11 が12月

  if (!VIDEO_ON) return;
  if (Date.now() >= VIDEO_UNTIL) return;   // 期限が過ぎた：最初のコマの絵も渡さない（site-image.js が冬の写真を出す）
  var box = document.querySelector('.hero-container');
  if (!box || !box.querySelector('picture')) return;
  if (!/(?:^|\s)season-winter(?:\s|$)/.test(document.documentElement.className || '')) return;

  function mq(q) { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (e) { return false; } }
  var wide = mq('(min-aspect-ratio: 1/1)');   // 横長の画面（パソコン）か。動画も最初のコマの絵も、ここで1回だけ決める（絵と動画を食い違わせない）
  // 最初のコマの絵を site-image.js に渡す（site-image.js は、このすぐあとに読み込まれ、冬の写真の代わりにこれを出す）
  if (POSTERS) window.yoyakuWinterPoster = wide ? POSTERS.yoko : POSTERS.tate;

  if (mq('(prefers-reduced-motion: reduce)')) return;
  try {
    var cn = navigator.connection;
    if (cn && (cn.saveData || /(^|-)2g$/.test(cn.effectiveType || ''))) return;
  } catch (e) { /* 分からない端末は、ふつうに出す */ }
  if (typeof document.createElement('video').play !== 'function') return;

  function custom() { return typeof window.yoyakuCustomImage === 'function' && window.yoyakuCustomImage(); }
  var stopped = false;
  try { stopped = localStorage.getItem(STOP_KEY) === '1'; } catch (e) { /* 覚えられない端末は、毎回動かす */ }

  var video = null;     // いま重ねている動画（外し終わるまでは残る）
  var btn = null;
  var failed = false;   // 読めない・自動で動かせない → この回は写真のまま
  var done = false;     // 1回流し終わった（最初のコマで止めている）
  var began = false;    // 始める合図が済んだ

  // 動画を外す。soft なら、ふわっと消してから外す（消している間に別の指示が来ても、外すのは同じ動画だけ）
  function dropVideo(soft) {
    if (!video) return;
    var v = video;
    video = null;
    var gone = function () {
      try { v.pause(); } catch (e) {}
      v.removeAttribute('src');
      try { v.load(); } catch (e) {}   // 読み込みを止める
      if (v.parentNode) v.parentNode.removeChild(v);
    };
    if (soft) { v.style.opacity = '0'; setTimeout(gone, FADE); } else gone();
  }
  function removeButton() {
    if (!btn) return;
    // ボタンに選択の枠があるときは、外す前に、すぐ下の案内へ移す（ページの先頭へ戻らないように）
    if (document.activeElement === btn) { var g = document.getElementById('btn-go-cal'); if (g) try { g.focus(); } catch (e) {} }
    if (btn.parentNode) btn.parentNode.removeChild(btn);
    btn = null;
  }
  function fail() {
    failed = true;
    dropVideo(false);
    removeButton();
  }

  function start() {
    if (video || failed || done || stopped || custom()) return;
    var v = document.createElement('video');
    v.className = 'hero-video';
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.setAttribute('tabindex', '-1');
    v.preload = 'auto';
    // 動き出したら重ねる（止めた・外したあとに遅れて動き出しても、出さない）
    v.addEventListener('playing', function () { if (video === v && !stopped && !done) v.style.opacity = '1'; });
    v.addEventListener('timeupdate', function () {
      // 終わりの少し前から写真へ戻す
      if (video === v && !done && !v.paused && v.duration && v.currentTime > v.duration - FADE / 1000) v.style.opacity = '0';
    });
    v.addEventListener('ended', function () {
      if (video !== v || stopped) return;
      done = true;
      // 最初のコマへ戻し、止めたまま、ふわっと出す。止める物が無くなるので、ボタンも外す
      v.addEventListener('seeked', function () { if (video === v && !stopped) v.style.opacity = '1'; }, { once: true });
      try { v.pause(); v.currentTime = 0; } catch (e) { fail(); return; }
      removeButton();
    });
    v.addEventListener('error', function () { if (video === v) fail(); });
    v.src = wide ? FILES.yoko : FILES.tate;
    // 写真のすぐ上（白い膜・季節の色の膜より下）に置く
    var pic = box.querySelector('picture');
    box.insertBefore(v, pic.nextSibling);
    video = v;
    var p = v.play();
    if (p && p.catch) p.catch(function () { if (video === v) fail(); });
  }

  function label() {
    if (btn) btn.textContent = stopped ? '背景を動かす' : '背景の動きを止める';
  }
  function toggle() {
    stopped = !stopped;
    try { if (stopped) localStorage.setItem(STOP_KEY, '1'); else localStorage.removeItem(STOP_KEY); } catch (e) {}
    if (stopped) dropVideo(true);
    else start();   // 外している途中の動画は、もう別物。新しく始める
    label();
  }
  function addButton() {
    if (btn || custom() || failed || done) return;
    var area = document.querySelector('.hero-text-area');
    if (!area) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hero-video-toggle';
    btn.addEventListener('click', toggle);
    area.appendChild(btn);
    label();
  }

  function go() {
    if (began) return;
    began = true;
    if (custom()) return;
    addButton();
    start();
  }

  // 先生の写真が届いたら、動画とボタンをやめる（script.js が呼ぶ。呼ぶ時に読み直すので、ここで包んでおけば効く）。
  // 最初の答えが届いたことも、ここで分かる（届いてから動画を読み始める）
  // ★このファイルは site-image.js より先に読み込むので、包むのは画面の組み立てが終わってから（site-image.js が読み終わったあと）。
  //   script.js が呼ぶのは予約の仕組みの答えが届いてから（もっとあと）なので、間に合う
  var answered = false;
  var loaded = false;
  function hook() {
    var orig = window.applyYoyakuImage;
    if (typeof orig === 'function') {
      window.applyYoyakuImage = function () {
        var r = orig.apply(this, arguments);
        answered = true;
        if (custom()) { dropVideo(true); removeButton(); }
        else if (loaded) go();
        return r;
      };
    } else {
      answered = true;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();

  function afterLoad() {
    setTimeout(function () {
      loaded = true;
      if (answered) go();
      else setTimeout(go, WAIT_ANSWER);   // 答えが届かない（つながらない）ときも、写真の代わりに動画は出す
    }, 800);
  }
  if (document.readyState === 'complete') afterLoad(); else window.addEventListener('load', afterLoad);
})();
