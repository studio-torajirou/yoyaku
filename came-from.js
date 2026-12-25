/* =====================================================================
   came-from.js — このお客様が「どこから来たか」を見分ける部品（2026-12-25。もとは KB PARK の同じ名前のファイル）

   予約ページ（user）とトップページ（main-site）に、まったく同じ中身のファイルを置く（片方だけ直さない。worker/scripts/came-from-test.mjs が見比べる）。
   ・分かるのは「Instagram」「LINE」「Google」などの言葉だけ。開いた住所・クリックの番号・ほかのサイトの名前は、残さないし送らない
   ・覚えるのは、このブラウザの中だけ（言葉と日時）。7日たったら使わない。予約を入れたときに、言葉を1つだけ添える
   ・ここで何が起きても、画面と予約は止めない（全部 try の中）
   ・言葉の一覧の親は worker/src/lib/cameFrom.js
   ・トップページと予約ページは同じ住所の中なので、トップで見分けた言葉は、そのまま予約ページで使える
     （トップの <script> には data-page="top" を付ける。手がかりが無いときは「トップページから」と覚える）

   目印を手で付けたいとき（付けなくても動く。QR コードやチラシは、付けないと分からない）：
     https://studio-torajirou.github.io/yoyaku/?from=qr   ← qr / instagram / line / google / ad など
   ===================================================================== */
(function () {
  'use strict';
  var KEEP_MS = 7 * 86400000;
  var STRONG_KEY = 'torajiro_came_from';   // はっきり分かった所と、その日時
  var SEEN_KEY = 'torajiro_came_seen';     // 前にも開いたことがあるか
  var NOW_KEY = 'torajiro_came_now';       // このタブで決めた答え（読み込み直しても変えない）
  var LOCK_KEY = 'torajiro_came_lock';     // 目印で決めた印。目印は読んだあと住所から消えるので、読み込み直しで別の見分けに変わらないようにする
  var ON_TOP = false;
  try { ON_TOP = document.currentScript.getAttribute('data-page') === 'top'; } catch (_) {}
  // 目印（from・utm_source）に書いてよい言葉 → 残す言葉
  var MARKS = {
    ad: 'ad', ads: 'ad', instagram: 'instagram', insta: 'instagram', ig: 'instagram', facebook: 'facebook', fb: 'facebook', meta: 'meta',
    line: 'line', friend: 'friend', google: 'google', yahoo: 'yahoo', x: 'x', twitter: 'x', tiktok: 'tiktok', youtube: 'youtube',
    search: 'search', ai: 'ai', othersite: 'othersite', qr: 'qr', flyer: 'qr', site: 'site'
  };
  var PAID = /^(ad|ads|paid|cpc|ppc|paid[-_]?social|display)$/;
  // リンク元のサイト → 残す言葉（終わりが同じ住所だけ。「instagram.com.example.com」は当たらない）
  var HOSTS = [
    ['instagram.com', 'instagram'], ['facebook.com', 'facebook'], ['fb.com', 'facebook'], ['line.me', 'line'],
    ['yahoo.co.jp', 'yahoo'], ['yahoo.com', 'yahoo'], ['bing.com', 'search'], ['duckduckgo.com', 'search'],
    ['chatgpt.com', 'ai'], ['openai.com', 'ai'], ['claude.ai', 'ai'], ['perplexity.ai', 'ai'], ['gemini.google.com', 'ai'],
    ['t.co', 'x'], ['x.com', 'x'], ['twitter.com', 'x'], ['tiktok.com', 'tiktok'], ['youtube.com', 'youtube'], ['youtu.be', 'youtube']
  ];
  // Android のアプリから開いたときの、アプリの名前 → 残す言葉（一覧に無いアプリは、手がかりなし）
  var APPS = {
    'com.google.android.googlequicksearchbox': 'google', 'com.google.android.apps.maps': 'google', 'com.instagram.android': 'instagram',
    'com.facebook.katana': 'facebook', 'com.facebook.lite': 'facebook', 'jp.naver.line.android': 'line', 'jp.co.yahoo.android.yjtop': 'yahoo', 'com.twitter.android': 'x'
  };
  // メール・予定表・ログインの画面。どこで知ったかは分からないので、手がかりにしない（Gmail を「Google 検索」に数えない）
  var NOT_A_SOURCE = /(^|\.)(mail|webmail|outlook|calendar|accounts|login)\./;
  var WEAK = { site: 1, direct_first: 1, direct_again: 1 };

  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function get(store, k) { try { return window[store].getItem(k); } catch (_) { return null; } }
  function set(store, k, v) { try { window[store].setItem(k, v); } catch (_) {} }
  /** 覚え書きを読む。7日を過ぎた物・先の日付の物・こわれた物・知らない言葉は使わない（null） */
  function kept(store, k) {
    try {
      var o = JSON.parse(get(store, k) || 'null'), age = Date.now() - Number(o.t);
      return typeof o.c === 'string' && /^[a-z_]{1,20}$/.test(o.c) && age >= 0 && age < KEEP_MS ? o.c : null;
    } catch (_) { return null; }
  }
  function keep(store, k, c) { set(store, k, JSON.stringify({ c: c, t: Date.now() })); }
  function reloaded() { try { return window.performance.getEntriesByType('navigation')[0].type === 'reload'; } catch (_) { return false; } }
  function hostIs(host, name) { return host === name || host.slice(-(name.length + 1)) === '.' + name; }

  function fromMark(q) {
    var f = q.get('from');
    if (f !== null) {
      f = f.trim().toLowerCase();
      return own(MARKS, f) ? MARKS[f] : 'unreadable';   // 打ちまちがいは、黙って「不明」に混ぜない
    }
    if (PAID.test(String(q.get('utm_medium') || '').trim().toLowerCase())) return 'ad';
    var s = String(q.get('utm_source') || '').trim().toLowerCase();
    return own(MARKS, s) ? MARKS[s] : null;
  }
  function dirOf(p) { return p.replace(/[^\/]*$/, ''); }
  function fromRef(ref) {
    var u, app = /^android-app:\/\/([^\/?#]+)/i.exec(ref);
    if (app) { app = app[1].toLowerCase(); return own(APPS, app) ? APPS[app] : null; }
    try { u = new URL(ref); } catch (_) { return null; }
    var host = u.hostname.toLowerCase();
    if (!host || NOT_A_SOURCE.test(host)) return null;
    // 同じ住所の中（トップページ → 予約ページ）。予約ページどうしの読み込み直しは、手がかりにしない
    if (host === window.location.hostname) return dirOf(u.pathname) === dirOf(window.location.pathname) ? null : 'site';
    for (var i = 0; i < HOSTS.length; i++) if (hostIs(host, HOSTS[i][0])) return HOSTS[i][1];
    if (/^((www|maps)\.)?google\.(com(\.[a-z]{2})?|co\.[a-z]{2}|[a-z]{2})$/.test(host)) return 'google';
    if (/\.google\.com$/.test(host)) return null;   // 検索・地図のほかの Google（チャット・書類など）は、手がかりにしない
    return 'othersite';
  }

  /** 今この画面を開いたときの手がかりだけで見分ける。手がかりが無ければ null */
  function look(q, mark) {
    if (mark) return mark;
    var standalone = false;
    try { standalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches; } catch (_) {}
    if (standalone) return 'app';
    var ua = window.navigator.userAgent || '';
    if (/Instagram/.test(ua)) return 'instagram';
    if (/FBAN|FBAV/.test(ua)) return 'facebook';
    if (/\bLine\/\d/i.test(ua)) return 'line';
    if (q.has('cancel_id')) return null;   // スタジオからのメールの「取り消し」のリンク。Gmail が google.com を通すので、リンク元は見ない
    var ref = document.referrer ? fromRef(document.referrer) : null;
    if ((!ref || ref === 'othersite') && q.has('fbclid')) return 'meta';   // 番号は読まない。「付いているか」だけを見る
    return ref;
  }

  function decide() {
    var q = new URLSearchParams(window.location.search);
    var mark = fromMark(q), now = kept('sessionStorage', NOW_KEY);
    if (now && !mark && get('sessionStorage', LOCK_KEY)) return now;
    set('sessionStorage', LOCK_KEY, mark ? '1' : '');
    // 7日より前から開いたままのタブの読み込み直しは、前のリンク元が残っているだけなので、手がかりにしない
    var stale = !mark && !now && get('sessionStorage', NOW_KEY) && reloaded();
    var hit = stale ? null : look(q, mark);
    if (now && hit === now) return now;             // 読み込み直しで、覚えた日付を新しくしない
    var strong = !!hit && !own(WEAK, hit);
    if (!strong && now) return now;                 // 同じタブで読み込み直した・トップページと行き来した
    var ans = hit;
    if (strong) {
      if (hit !== 'app' && hit !== 'unreadable') keep('localStorage', STRONG_KEY, hit);
    } else {
      // 手がかりが無い・トップページからとしか分からない → 7日以内に分かった所があれば、それを使う
      ans = kept('localStorage', STRONG_KEY) || (ON_TOP ? 'site' : hit)
        || (get('localStorage', SEEN_KEY) || get('localStorage', 'torajiro_user_info') ? 'direct_again' : 'direct_first');
    }
    keep('sessionStorage', NOW_KEY, ans);
    set('localStorage', SEEN_KEY, '1');
    return ans;
  }

  var answer = null;
  try { answer = decide(); } catch (_) { answer = null; }

  /** 予約と一緒に送る言葉。分からなければ undefined（送らない） */
  window.tjCameFrom = function () { return answer || undefined; };

  // 目印を住所から消す（お気に入り・共有に残って、ずっと同じ所から来たことになるのを防ぐ）
  window.addEventListener('load', function () {
    try {
      var u = new URL(window.location.href), hit = false;
      ['from', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'fbclid'].forEach(function (k) {
        if (u.searchParams.has(k)) { u.searchParams.delete(k); hit = true; }
      });
      if (hit) window.history.replaceState(window.history.state, document.title, u.pathname + u.search + u.hash);
    } catch (_) {}
  });
})();
