/**
 * aisatsu.js — 季節のごあいさつ（年6回）を、予約ページを開いた人に1回だけ出す（2026-12-04）
 *
 * 本人「1/1～1/3まで、モーダルで『あけましておめでとうございます』『本年もよろしくお願いします』のモーダルを
 *       正月らしく作って一人1回だけ表示するように」→ 見本を見て「これで良いですね」
 *       「同じ要領でクリスマスも『メリークリスマス』とか雰囲気のいい感じで」
 *
 * ★出す日（日本時間。毎年出る。年ごとに「見た」を覚えるので、次の年にまた1回出る）
 *   ・お正月：1月1日 0時 〜 1月3日 24時。年賀状の形（和紙・縦書きの筆の字・初日の出・朱の印「寅」）
 *   ・クリスマス：12月24日 0時 〜 12月25日 24時。深い緑のカード・金の線で描くツリー・雪・朱の印「寅」
 *   ・ひなまつり：3月3日の3日前から当日まで。桃色の和紙・菱餅と桃の花
 *   ・国際ヨガの日：6月21日の3日前から当日まで。夜明けの色・さかさまの日の出（先生の「逆転」のレッスンにちなむ）
 *   ・暑中お見舞い：7月20日〜23日（大暑のころ）。縦書きのはがきの形・風鈴
 *   ・十五夜：その年の十五夜の3日前から当日まで。夜の藍色・月・すすき・月見団子（日付は下の JUGOYA の表）
 *   本人「3日前くらいで十分です／見れないから価値があるんです／それくらいの作りにしておいてください」（2026-12-04）
 *   日付は見る人の端末の時計で決める（時計が大きくずれている端末だけ、ずれた日に出る）。
 *
 * ★考え方
 *   ・一人1回：出した時点で端末に「この年のこのごあいさつは見た」と覚える（閉じ方に関係なく、開き直しても2回目は出ない）。
 *     覚えられない端末（プライベートブラウズの一部など）は、その画面を開いている間に1回だけ。
 *   ・予約の途中をじゃましない（goma さんの忠告「全面の割り込みはしない」に、できるだけ近づける）：
 *     ページを読み終えて少し待ってから出す。ほかの画面（予約・お知らせ・日付の一覧）が開いているときは、閉じるまで待つ
 *     （最長30秒。それでも開いていたら、この回は出さずに「見た」も覚えない＝次に開いたときに出る）。
 *   ・閉じ方は4つ：「閉じる」ボタン・右上の×・まわりの暗い所を押す・Esc キー。閉じたら、元の場所へ選択を戻す。
 *   ・動きは開いたときの1回だけ（ずっと動く物は置かない）。「動きを減らす」設定の端末では動かさない。
 *   ・飾りの字は Google の書体を、使う字だけ読み込む（数KB〜10KB）。読み込めなければ、いつもの字で出す。最長1.5秒だけ待つ。
 *   ・字はすべて textContent で入れる（外から来た文字は使わない）。絵はコードで描いた線だけ（作った絵・写真は使わない）。
 *
 * ★見た目は style.css の「季節のごあいさつ」の所。
 */
(function () {
  var KEY_PREFIX = 'torajiro_aisatsu_';
  var WAIT_AFTER_LOAD = 1200;   // ページを読み終えてから出すまで（ミリ秒）
  var RETRY = 1500;             // ほかの画面が開いているとき、もう一度見るまで
  var RETRY_MAX = 20;           // 最長 30秒待つ
  var FONT_WAIT = 1500;         // 飾りの字を待つ長さ
  var SVGNS = 'http://www.w3.org/2000/svg';

  // 日本時間の今日
  var jst = new Date(Date.now() + 9 * 3600000);
  var M = jst.getUTCMonth() + 1, D = jst.getUTCDate(), Y = jst.getUTCFullYear();
  var TODAY = Date.UTC(Y, M - 1, D);
  // その日まであと何日か（当日は0。過ぎていたら負）
  function daysTo(m, d) { return Math.round((Date.UTC(Y, m - 1, d) - TODAY) / 86400000); }
  // 3日前から当日までか（本人「3日前くらいで十分です／見れないから価値がある」）
  function near(m, d) { var n = daysTo(m, d); return n >= 0 && n <= 3; }
  // 曜日つきの日付（「9月15日（水）」）
  function mdw(m, d) { return m + '月' + d + '日（' + '日月火水木金土'.charAt(new Date(Date.UTC(Y, m - 1, d)).getUTCDay()) + '）'; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }
  // 漢数字の年（令和）。令和元年＝2019年
  function reiwa(y) {
    var n = y - 2018;
    var k = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    var s;
    if (n === 1) s = '元';
    else if (n < 10) s = k[n];
    else if (n < 20) s = '十' + (n % 10 ? k[n % 10] : '');
    else s = k[Math.floor(n / 10)] + '十' + (n % 10 ? k[n % 10] : '');
    return '令和' + s + '年';
  }
  function seal(cls) {
    var s = el('span', 'aisatsu-seal ' + cls, '寅');
    s.setAttribute('aria-hidden', 'true');
    return s;
  }

  // ---- お正月（年賀状） ----
  var SHINNEN = {
    id: 'shinnen',
    on: M === 1 && D <= 3,
    font: { family: 'Yuji Syuku', css: 'Yuji+Syuku' },
    texts: function () { return ['あけまして', 'おめでとうございます', '本年もよろしく', 'お願いします', reiwa(Y) + '　元旦', '寅']; },
    build: function (card) {
      var t = this.texts();
      var sky = el('div', 'shinnen-sky');
      sky.setAttribute('aria-hidden', 'true');
      sky.appendChild(el('div', 'shinnen-sun'));
      var body = el('div', 'shinnen-body');
      var h = el('h2', 'shinnen-title');
      h.id = 'aisatsu-title';
      h.appendChild(el('span', 'shinnen-col', t[0]));
      h.appendChild(el('span', 'shinnen-col', t[1]));
      var p = el('p', 'shinnen-line');
      p.appendChild(el('span', 'shinnen-col', t[2]));
      p.appendChild(el('span', 'shinnen-col', t[3]));
      body.appendChild(h);
      body.appendChild(p);
      body.appendChild(el('p', 'shinnen-date', t[4]));
      var foot = el('div', 'aisatsu-foot');
      foot.appendChild(seal('shinnen-seal'));
      foot.appendChild(el('span', 'aisatsu-name', 'studio 寅次郎'));
      card.appendChild(sky);
      card.appendChild(body);
      card.appendChild(foot);
    }
  };

  // ---- クリスマス ----
  var XMAS = {
    id: 'xmas',
    on: M === 12 && (D === 24 || D === 25),
    font: { family: 'Great Vibes', css: 'Great+Vibes&family=Yuji+Syuku' },   // 英字の飾りと、印の「寅」の筆の字
    texts: function () { return ['Merry Christmas', '寅']; },
    build: function (card) {
      // 金の線で描くツリー（開いたとき、線が上から引かれていく）と、星
      var art = svg('svg', { 'class': 'xmas-art', viewBox: '0 0 120 132', width: '120', height: '132', 'aria-hidden': 'true', focusable: 'false' });
      // ツリー：左右にジグザグしながら広がる1本の線（ガーランドのように）
      art.appendChild(svg('path', {
        'class': 'xmas-tree',
        d: 'M60 22 L46 44 L74 44 L38 70 L82 70 L28 98 L92 98 L20 122 L100 122',
        pathLength: '100'
      }));
      art.appendChild(svg('path', { 'class': 'xmas-trunk', d: 'M60 122 L60 130', pathLength: '100' }));
      // 星（5つの角）
      art.appendChild(svg('path', {
        'class': 'xmas-star',
        d: 'M60 4 L63.5 13.2 L73.3 13.6 L65.6 19.7 L68.2 29.2 L60 23.8 L51.8 29.2 L54.4 19.7 L46.7 13.6 L56.5 13.2 Z'
      }));
      // 飾りの玉（朱と金）
      var balls = [[52, 56, 'r'], [70, 60, 'g'], [44, 84, 'g'], [76, 88, 'r'], [60, 108, 'r'], [34, 112, 'g'], [88, 112, 'g']];
      for (var i = 0; i < balls.length; i++) {
        art.appendChild(svg('circle', { 'class': 'xmas-ball xmas-ball-' + balls[i][2], cx: balls[i][0], cy: balls[i][1], r: '3.2' }));
      }
      var h = el('h2', 'xmas-title', 'Merry Christmas');
      h.id = 'aisatsu-title';
      h.setAttribute('lang', 'en');
      var ja = el('p', 'xmas-ja', 'メリークリスマス');
      var msg = el('p', 'xmas-msg');
      msg.appendChild(el('span', 'xmas-nb', 'すてきなクリスマスを'));
      msg.appendChild(el('span', 'xmas-nb', 'お過ごしください'));
      var foot = el('div', 'aisatsu-foot xmas-foot');
      foot.appendChild(seal('xmas-seal'));
      foot.appendChild(el('span', 'aisatsu-name', 'studio 寅次郎'));
      // 雪：止まったまま、ばらばらに散らす（2026-12-04 見本で、背景の模様で作ると碁盤の目に並んで作り物に見えた）。
      //   字の並ぶ真ん中の帯には降らせない（点が句読点に見える）。毎回同じ散り方（決まった数の並びから作る）
      var snow = el('div', 'xmas-snow');
      snow.setAttribute('aria-hidden', 'true');
      var seed = 7;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      for (var n = 0, made = 0; n < 400 && made < 46; n++) {
        var sx = rnd() * 100, sy = rnd() * 100;
        if (sx > 12 && sx < 88 && sy > 40 && sy < 90) continue;   // 字の帯（Merry Christmas〜名前）
        var f = el('span', 'xmas-flake');
        var sz = 1.6 + rnd() * 2.6;
        f.style.left = sx.toFixed(1) + '%';
        f.style.top = sy.toFixed(1) + '%';
        f.style.width = f.style.height = sz.toFixed(1) + 'px';
        f.style.opacity = (0.35 + rnd() * 0.5).toFixed(2);
        snow.appendChild(f);
        made++;
      }
      card.appendChild(snow);
      card.appendChild(art);
      card.appendChild(h);
      card.appendChild(ja);
      card.appendChild(msg);
      card.appendChild(foot);
    }
  };


  // 横書きのカードの共通の組み立て（絵・小さい前置き・筆の大きな題・ひとこと・印と名前）
  function yoko(card, art, when, title, msgs) {
    card.appendChild(art);
    if (when) card.appendChild(el('p', 'ai-when', when));
    var h = el('h2', 'ai-title', title);
    h.id = 'aisatsu-title';
    card.appendChild(h);
    var p = el('p', 'ai-msg');
    for (var i = 0; i < msgs.length; i++) p.appendChild(el('span', 'ai-nb', msgs[i]));
    card.appendChild(p);
    var foot = el('div', 'aisatsu-foot ai-foot');
    foot.appendChild(seal(''));
    foot.appendChild(el('span', 'aisatsu-name', 'studio 寅次郎'));
    card.appendChild(foot);
  }
  function artBox(cls, w, h) {
    return svg('svg', { 'class': 'ai-art ' + cls, viewBox: '0 0 ' + w + ' ' + h, width: String(w), height: String(h), 'aria-hidden': 'true', focusable: 'false' });
  }
  // 5枚の花びらの桃の花
  function peach(g, cx, cy, r, cls) {
    var f = svg('g', { 'class': 'hina-flower ' + (cls || ''), transform: 'translate(' + cx + ' ' + cy + ')' });
    for (var i = 0; i < 5; i++) {
      var a = (i * 72 - 90) * Math.PI / 180;
      f.appendChild(svg('ellipse', { cx: (Math.cos(a) * r * 0.62).toFixed(2), cy: (Math.sin(a) * r * 0.62).toFixed(2), rx: (r * 0.5).toFixed(2), ry: (r * 0.62).toFixed(2), transform: 'rotate(' + (i * 72) + ' ' + (Math.cos(a) * r * 0.62).toFixed(2) + ' ' + (Math.sin(a) * r * 0.62).toFixed(2) + ')' }));
    }
    f.appendChild(svg('circle', { 'class': 'hina-flower-c', cx: '0', cy: '0', r: (r * 0.22).toFixed(2) }));
    g.appendChild(f);
  }

  // ---- ひなまつり（3月3日の3日前から当日） ----
  var HINA = {
    id: 'hina',
    on: near(3, 3),
    font: { family: 'Yuji Syuku', css: 'Yuji+Syuku' },
    texts: function () { return ['ひなまつり', '寅']; },
    build: function (card) {
      var art = artBox('hina-art', 160, 96);
      // 菱餅（桃・白・緑の3段の菱形）
      var mochi = svg('g', { 'class': 'hina-mochi' });
      mochi.appendChild(svg('path', { 'class': 'hina-m-g', d: 'M80 58 L112 70 L80 82 L48 70 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-g', d: 'M48 70 L48 76 L80 88 L80 82 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-g2', d: 'M112 70 L112 76 L80 88 L80 82 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-w', d: 'M80 44 L112 56 L80 68 L48 56 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-w', d: 'M48 56 L48 62 L80 74 L80 68 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-w2', d: 'M112 56 L112 62 L80 74 L80 68 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-p', d: 'M80 30 L112 42 L80 54 L48 42 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-p', d: 'M48 42 L48 48 L80 60 L80 54 Z' }));
      mochi.appendChild(svg('path', { 'class': 'hina-m-p2', d: 'M112 42 L112 48 L80 60 L80 54 Z' }));
      art.appendChild(mochi);
      peach(art, 22, 30, 13, 'f1');
      peach(art, 140, 22, 11, 'f2');
      peach(art, 138, 74, 9, 'f3');
      peach(art, 30, 78, 8, 'f4');
      var n = daysTo(3, 3);
      yoko(card, art, n === 0 ? '今日は' : '3月3日は', 'ひなまつり', ['桃の花のように、', 'やさしく健やかな春を', 'お過ごしください']);
    }
  };

  // ---- 国際ヨガの日（6月21日の3日前から当日） ----
  var YOGA = {
    id: 'yoga',
    on: near(6, 21),
    font: { family: 'Yuji Syuku', css: 'Yuji+Syuku' },
    texts: function () { return ['国際ヨガの日', '寅']; },
    build: function (card) {
      // さかさまの日の出：上の地平線から、日が下へ「のぼる」（先生の「逆転」のレッスンにちなむ）
      var art = artBox('yoga-art', 160, 66);
      var rays = svg('g', { 'class': 'yoga-rays' });
      for (var i = 0; i < 7; i++) {
        var a2 = (i * 23.3 + 20) * Math.PI / 180;   // 下向きの扇（20〜160度）
        var x1 = 80 + Math.cos(a2) * 34, y1 = 14 + Math.sin(a2) * 34, x2 = 80 + Math.cos(a2) * 46, y2 = 14 + Math.sin(a2) * 46;
        rays.appendChild(svg('line', { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) }));
      }
      art.appendChild(rays);
      var clip = svg('clipPath', { id: 'yoga-clip' });
      clip.appendChild(svg('rect', { x: '0', y: '14', width: '160', height: '52' }));
      art.appendChild(clip);
      var g = svg('g', { 'clip-path': 'url(#yoga-clip)' });
      g.appendChild(svg('circle', { 'class': 'yoga-sun', cx: '80', cy: '14', r: '26' }));
      art.appendChild(g);
      art.appendChild(svg('line', { 'class': 'yoga-horizon', x1: '14', y1: '14', x2: '146', y2: '14' }));
      var n = daysTo(6, 21);
      yoko(card, art, n === 0 ? '今日は' : '6月21日は', '国際ヨガの日', ['1年でいちばん、昼が長いころ。', '深い呼吸で、', '心と体をととのえましょう']);
    }
  };

  // ---- 暑中お見舞い（7月20日〜23日・大暑のころ）：縦書きのはがきの形と風鈴 ----
  var SHOCHU = {
    id: 'shochu',
    on: M === 7 && D >= 20 && D <= 23,
    font: { family: 'Yuji Syuku', css: 'Yuji+Syuku' },
    texts: function () { return ['暑中お見舞い申し上げます', reiwa(Y) + '盛夏', '寅']; },
    build: function (card) {
      // 風鈴（ガラスのお椀・舌・短冊）。開いたとき、短冊が1回だけ揺れる
      var art = artBox('shochu-art', 70, 150);
      art.appendChild(svg('line', { 'class': 'shochu-string', x1: '35', y1: '0', x2: '35', y2: '14' }));
      var bell = svg('g', { 'class': 'shochu-bell' });
      bell.appendChild(svg('path', { 'class': 'shochu-glass', d: 'M15 44 C15 22 24 14 35 14 C46 14 55 22 55 44 Z' }));
      bell.appendChild(svg('path', { 'class': 'shochu-wave', d: 'M19 36 C24 32 28 40 33 36 C38 32 42 40 47 36 C49 34.5 51 35 52 36' }));
      bell.appendChild(svg('line', { 'class': 'shochu-string', x1: '35', y1: '30', x2: '35', y2: '62' }));
      bell.appendChild(svg('circle', { 'class': 'shochu-clapper', cx: '35', cy: '48', r: '2.6' }));
      var tan = svg('g', { 'class': 'shochu-tanzaku' });
      tan.appendChild(svg('rect', { x: '28', y: '62', width: '14', height: '62', rx: '1.5' }));
      bell.appendChild(tan);
      art.appendChild(bell);
      var body = el('div', 'tate-body shochu-body');
      var h = el('h2', 'tate-title');
      h.id = 'aisatsu-title';
      h.appendChild(el('span', 'tate-col', '暑中お見舞い'));
      h.appendChild(el('span', 'tate-col', '申し上げます'));
      var p = el('p', 'tate-line');
      p.appendChild(el('span', 'tate-col', '暑い日が続きます'));
      p.appendChild(el('span', 'tate-col', 'こまめに水分をとって'));
      p.appendChild(el('span', 'tate-col', 'どうぞご自愛ください'));
      body.appendChild(h);
      body.appendChild(p);
      body.appendChild(el('p', 'tate-date', reiwa(Y) + '　盛夏'));
      var foot = el('div', 'aisatsu-foot');
      foot.appendChild(seal(''));
      foot.appendChild(el('span', 'aisatsu-name', 'studio 寅次郎'));
      card.appendChild(art);
      card.appendChild(body);
      card.appendChild(foot);
    }
  };

  // ---- 十五夜（その年の十五夜の3日前から当日）：夜の藍・月・すすき・月見団子 ----
  // 日付（旧暦8月15日・日本時間）。2026-12-04 に Meeus の式で計算し、2023〜2030年が公表の日付（国立天文台の暦をもとにした一覧）と一致した。
  // 🚨 2033年は旧暦の決め方が分かれる年（旧暦2033年問題）なので、表は2032年まで。2033年からは、国立天文台の暦要項で確かめて足す（無い年は出さない）
  var JUGOYA = { 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19] };
  var jd = Object.prototype.hasOwnProperty.call(JUGOYA, Y) ? JUGOYA[Y] : null;
  var TSUKI = {
    id: 'jugoya',
    on: !!jd && near(jd[0], jd[1]),
    font: { family: 'Yuji Syuku', css: 'Yuji+Syuku' },
    texts: function () { return ['十五夜', '寅']; },
    build: function (card) {
      var art = artBox('tsuki-art', 170, 110);
      art.appendChild(svg('circle', { 'class': 'tsuki-glow', cx: '112', cy: '42', r: '38' }));
      art.appendChild(svg('circle', { 'class': 'tsuki-moon', cx: '112', cy: '42', r: '28' }));
      // すすき（左下から伸びる線と、穂）
      var s = svg('g', { 'class': 'tsuki-susuki' });
      s.appendChild(svg('path', { d: 'M22 108 C26 80 30 58 44 34' }));
      s.appendChild(svg('path', { d: 'M30 108 C36 86 46 66 62 50' }));
      s.appendChild(svg('path', { d: 'M16 108 C14 88 12 70 6 54' }));
      s.appendChild(svg('path', { 'class': 'tsuki-ho', d: 'M44 34 C40 40 36 44 33 52 M44 34 C46 42 45 46 42 54' }));
      s.appendChild(svg('path', { 'class': 'tsuki-ho', d: 'M62 50 C56 54 52 58 50 64 M62 50 C62 58 60 62 56 68' }));
      s.appendChild(svg('path', { 'class': 'tsuki-ho', d: 'M6 54 C5 62 6 66 9 72 M6 54 C10 60 12 64 12 70' }));
      art.appendChild(s);
      // 月見団子（三方の上に、下3・上1）
      var dg = svg('g', { 'class': 'tsuki-dango' });
      dg.appendChild(svg('path', { 'class': 'tsuki-sanbo', d: 'M118 98 L152 98 L148 108 L122 108 Z' }));
      dg.appendChild(svg('circle', { cx: '126', cy: '91', r: '6.5' }));
      dg.appendChild(svg('circle', { cx: '135', cy: '91', r: '6.5' }));
      dg.appendChild(svg('circle', { cx: '144', cy: '91', r: '6.5' }));
      dg.appendChild(svg('circle', { cx: '130.5', cy: '81', r: '6.5' }));
      dg.appendChild(svg('circle', { cx: '139.5', cy: '81', r: '6.5' }));
      dg.appendChild(svg('circle', { cx: '135', cy: '71', r: '6.5' }));
      art.appendChild(dg);
      var n = daysTo(jd[0], jd[1]);
      yoko(card, art, n === 0 ? '今夜は' : mdw(jd[0], jd[1]) + 'の夜は', '十五夜', ['きれいなお月さまが', '見られますように']);
    }
  };

  // いま出すごあいさつ（期間は重ならない。重なったら先に書いた物）
  var LIST = [SHINNEN, HINA, YOGA, SHOCHU, TSUKI, XMAS];
  var EV = null;
  for (var li = 0; li < LIST.length; li++) if (LIST[li].on) { EV = LIST[li]; break; }
  if (!EV) return;
  var KEY = KEY_PREFIX + EV.id + '_' + Y;

  // この年に見たか（覚えられない端末は、この画面の間だけ覚える）
  var memo = false;
  function seen() {
    if (memo) return true;
    try { if (localStorage.getItem(KEY) === '1') return true; } catch (e) {}
    try { if (sessionStorage.getItem(KEY) === '1') return true; } catch (e) {}
    return false;
  }
  function markSeen() {
    memo = true;
    try { localStorage.setItem(KEY, '1'); return; } catch (e) {}
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }
  if (seen()) return;

  function reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  // 飾りの字を、使う字だけ読み込む
  function loadFont() {
    var chars = EV.texts().join('');
    var uniq = '';
    for (var i = 0; i < chars.length; i++) {
      var c = chars.charAt(i);
      if (uniq.indexOf(c) < 0 && c !== '　' && c !== ' ') uniq += c;
    }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + EV.font.css + '&display=swap&text=' + encodeURIComponent(uniq);
    document.head.appendChild(link);
    return new Promise(function (resolve) {
      var done = false;
      function fin() { if (!done) { done = true; resolve(); } }
      setTimeout(fin, FONT_WAIT);
      link.onerror = fin;
      link.onload = function () {
        try {
          if (document.fonts && document.fonts.load) document.fonts.load('32px "' + EV.font.family + '"', uniq).then(fin, fin);
          else fin();
        } catch (e) { fin(); }
      };
    });
  }

  function busy() {
    // 予約・お知らせ・取り消し・スタジオの案内の画面、日付の一覧が開いているか
    return !!document.querySelector('.modal-overlay.open, .modal.open, .drawer.open');
  }

  function show() {
    markSeen();
    var back = document.activeElement;

    var wrap = el('div', 'aisatsu aisatsu-' + EV.id + (reduced() ? ' aisatsu-still' : ''));
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'aisatsu-title');

    var card = el('div', 'aisatsu-card');
    var x = el('button', 'aisatsu-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', '閉じる');
    card.appendChild(x);
    EV.build(card);
    var ok = el('button', 'aisatsu-ok', '閉じる');
    ok.type = 'button';
    card.appendChild(ok);
    wrap.appendChild(card);
    document.body.appendChild(wrap);

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey, true);
      wrap.classList.remove('open');
      setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, reduced() ? 0 : 300);
      window.removeEventListener('resize', fit);
      // 🚨 2026-12-04 点検：preventScroll が無いと、「カレンダーへ」を押して下がった後に閉じたとき、ページの一番上へ戻された
      try { if (back && back.focus && back !== document.body && document.contains(back)) back.focus({ preventScroll: true }); } catch (e) {}
    }
    // 縦書きが、字を大きくする設定・とても狭い画面で横にはみ出したら、カードの幅に収まるまで縮める
    //   （🚨 2026-12-04 点検：字を1.5倍にすると「令和九年　元旦」がカードの左の外で切れた）
    function fit() {
      var b = card.querySelector('.shinnen-body, .tate-body');
      if (!b) return;
      b.style.zoom = '';
      b.classList.remove('is-low');
      var cw = b.clientWidth, sw = b.scrollWidth;
      if (cw > 0 && sw > cw + 1) b.style.zoom = (Math.floor(cw / sw * 1000) / 1000).toString();
      // 字が左へ広がって、左上の絵（初日の出・風鈴）にかかったら、ひとことの列を絵の下まで下げる
      var art = card.querySelector('.shinnen-sky, .shochu-bell');   // 風鈴は絵の箱でなく、描いた所だけ
      if (!art) return;
      var ar = art.getBoundingClientRect();
      var cols = b.querySelectorAll('.shinnen-line span, .tate-line span');
      for (var i = 0; i < cols.length; i++) {
        var r = cols[i].getBoundingClientRect();
        if (r.left < ar.right && r.right > ar.left && r.top < ar.bottom && r.bottom > ar.top) { b.classList.add('is-low'); return; }
      }
    }
    // 後ろのページを動かさない（暗い所の上で回す・なぞるとき。カードの中は、はみ出しているときだけ動かせる）
    function holdBack(e) {
      if (!card.contains(e.target) || card.scrollHeight <= card.clientHeight) e.preventDefault();
    }
    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {   // 選択の枠を、このごあいさつの中で回す（ボタンは2つだけ）
        if (e.shiftKey && document.activeElement === x) { e.preventDefault(); ok.focus(); }
        else if (!e.shiftKey && document.activeElement === ok) { e.preventDefault(); x.focus(); }
        else if (!card.contains(document.activeElement)) { e.preventDefault(); ok.focus(); }
      }
    }
    x.addEventListener('click', close);
    ok.addEventListener('click', close);
    // まわりの暗い所を押したら閉じる。カードの中で押して外で離したとき（字をなぞった）は閉じない（2026-12-04 点検）
    var downOut = null;
    wrap.addEventListener('pointerdown', function (e) { downOut = (e.target === wrap); });
    wrap.addEventListener('click', function (e) { if (e.target === wrap && downOut !== false) close(); });
    wrap.addEventListener('wheel', holdBack, { passive: false });
    wrap.addEventListener('touchmove', holdBack, { passive: false });
    fit();
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', onKey, true);

    // 次の描画で開く（ふわっと出す）
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        wrap.classList.add('open');
        try { ok.focus({ preventScroll: true }); } catch (e) { ok.focus(); }
      });
    });
  }

  var tries = 0;
  function attempt() {
    if (seen()) return;
    if (busy()) {
      if (++tries <= RETRY_MAX) setTimeout(attempt, RETRY);
      return;   // 30秒たっても開いたまま：この回は出さない（「見た」も覚えない＝次に開いたときに出る）
    }
    show();
  }
  function start() {
    // 字の読み込みは先に始めておき、出す前に（最長1.5秒）待つ
    var fontReady = loadFont();
    setTimeout(function () { fontReady.then(attempt, attempt); }, WAIT_AFTER_LOAD);
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
