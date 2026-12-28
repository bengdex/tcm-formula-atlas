/* 方證經緯 · TCM Formula Atlas — 前端（單檔、無依賴） */
(function () {
  'use strict';
  var D = window.ATLAS, S2T = window.S2T || {};
  var IDX = {}, BY = { F: D.formulas, Z: D.patterns, J: D.nodes, B: D.diseases, M: D.meridians, K: D.diffs, Y: D.herbs, D: D.poisons };
  Object.keys(BY).forEach(function (k) { BY[k].forEach(function (o) { IDX[o.id] = { k: k, o: o }; }); });

  var KIND = { F: '方', Z: '證', J: '病機', B: '病', M: '經', K: '鑑別', Y: '藥', D: '毒' };
  var LJ = ['太陽', '陽明', '少陽', '太陰', '少陰', '厥陰'];
  var GRID = ['氣', '血', '津液', '其他'];
  var CHIPRE = /(F|Z|J|B|M|K|Y|D)\d{3}/g;

  /* ---------- 簡繁正規化（只在輸入層） ---------- */
  function norm(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) { var c = s[i]; out += (S2T[c] || c); }
    return out;
  }

  /* ---------- HTML 轉義 ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ---------- 行內：粗體 + 編號連結 ---------- */
  function inline(s) {
    var h = esc(s);
    h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    h = h.replace(CHIPRE, function (m) {
      var k = m[0], cls = 'chip';
      if (k === 'Y') cls += ' y'; else if (k === 'J') cls += ' j'; else if (k === 'B') cls += ' b'; else if (k === 'K') cls += ' k'; else if (k === 'D') cls += ' d';
      return '<span class="' + cls + '" data-go="' + m + '">' + m + '</span>';
    });
    return h;
  }

  /* ---------- Markdown-lite 渲染 ---------- */
  function md(raw) {
    var lines = String(raw).split('\n'), out = [], i = 0;
    function isRow(l) { return /^\s*\|/.test(l); }
    function isSep(l) { return /^\s*\|[\s:|-]+\|\s*$/.test(l); }
    function cells(l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (x) { return x.trim(); }); }
    while (i < lines.length) {
      var l = lines[i], s = l.trim();
      if (!s) { i++; continue; }
      if (s === '---' || s === '***') { out.push('<hr>'); i++; continue; }
      if (/^#{3,4} /.test(s)) { out.push('<p class="h4">' + inline(s.replace(/^#{3,4} /, '')) + '</p>'); i++; continue; }
      if (isRow(s)) {
        var rows = [], head = null;
        while (i < lines.length && isRow(lines[i])) {
          if (isSep(lines[i])) { i++; continue; }
          var c = cells(lines[i]);
          if (!head) head = c; else rows.push(c);
          i++;
        }
        out.push('<table><tr>' + head.map(function (x) { return '<th>' + inline(x) + '</th>'; }).join('') + '</tr>' +
          rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + inline(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>');
        continue;
      }
      var km = s.match(/^[-*]\s*(?:\*\*)?([^：:*]{1,16})(?:\*\*)?\s*[：:]\s*(.*)$/);
      if (km && !/^\d/.test(km[1])) {
        var body = [km[2]];
        i++;
        while (i < lines.length) {
          var n = lines[i].trim();
          if (!n || isRow(n) || /^[-*]\s*(?:\*\*)?[^：:*]{1,16}(?:\*\*)?\s*[：:]/.test(n) || /^#{1,4} /.test(n)) break;
          body.push(n); i++;
        }
        out.push('<div class="row"><div class="k">' + inline(km[1]) + '</div><div class="v">' + body.map(inline).join('<br>') + '</div></div>');
        continue;
      }
      if (/^[-*] /.test(s)) {
        var items = [];
        while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) { items.push(inline(lines[i].trim().replace(/^[-*]\s+/, ''))); i++; }
        out.push('<ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>');
        continue;
      }
      out.push('<p>' + inline(s) + '</p>'); i++;
    }
    return '<div class="md">' + out.join('') + '</div>';
  }

  /* ---------- 卡片小卡 ---------- */
  function mini(k, o, why) {
    var id = o.id, nm = (k === 'F' ? (o.short || o.name) : o.name);
    var sub = '';
    if (k === 'F') sub = (o.indication || '').slice(0, 60);
    else if (k === 'Z') sub = (o.main || '').slice(0, 60);
    else if (k === 'J') sub = (o.inner || '').slice(0, 60);
    else if (k === 'Y') sub = ([o.cls, (o.effect || '').slice(0, 40)].filter(Boolean)).join(' · ');
    else if (k === 'B') sub = (o.main || '').slice(0, 60);
    else if (k === 'M') sub = (o.sym || '').slice(0, 60);
    else if (k === 'K') sub = (o.common || '').slice(0, 60);
    else if (k === 'D') sub = [(o.level || '').replace(/\*\*/g, ''), (o.line || '').replace(/\*\*/g, '').replace(/"/g, '').slice(0, 44)].filter(Boolean).join(' · ');
    var kb = (k === 'D' && /慎用/.test(o.level || '')) ? '慎' : KIND[k];
    return '<div class="card" data-go="' + id + '"><div class="id">' + id + ' · ' + kb + '</div>' +
      '<div class="nm">' + esc(nm) + '</div><div class="sub">' + esc(sub) + '</div></div>';
  }

  function cardList(k, arr) { return '<div class="grid">' + arr.map(function (o) { return mini(k, o); }).join('') + '</div>'; }

  /* ---------- 分頁資料 ---------- */
  function byGroup(kind, layer) {
    var m = {};
    BY[kind].forEach(function (o) {
      if (layer && o.layer !== layer) return;
      var g = o.group || '其他';
      (m[g] = m[g] || []).push(o);
    });
    return m;
  }
  function gridOf(g) { if (/^氣/.test(g)) return '氣'; if (/^血/.test(g)) return '血'; if (/^津/.test(g)) return '津液'; return '其他'; }
  function byGrid(kind) {
    var m = {};
    BY[kind].forEach(function (o) {
      var g = o.layer === '氣血津液' ? gridOf(o.group || '') : null;
      if (!g) return;
      (m[g] = m[g] || []).push(o);
    });
    return m;
  }
  function sec(t, extra) { return '<h2 class="sec">' + esc(t) + (extra ? '<span class="pill">' + esc(extra) + '</span>' : '') + '</h2>'; }

  /* ---------- 各頁籤 ---------- */
  var VIEWS = {
    liujing: function () {
      var p = byGroup('Z', '六經'), f = byGroup('F', '六經'), h = '';
      h += '<p class="lead">第一棵樹。以六經為軸，每經以「入口方」起，證卡與方卡並列；點卡片可看原文七欄與邊。</p>';
      LJ.forEach(function (lj) {
        var zs = p[lj] || [], fs = f[lj] || [];
        if (!zs.length && !fs.length) return;
        h += sec(lj + '經', '證 ' + zs.length + ' · 方 ' + fs.length);
        if (zs.length) h += cardList('Z', zs);
        if (fs.length) h += cardList('F', fs);
      });
      return h;
    },
    zangfu: function () {
      var f = byGroup('F', '臟腑經絡'), p = byGroup('Z', '臟腑經絡'), h = '';
      h += '<p class="lead">第二棵樹。時方只掛此軸，六經已收之方在此只做指向。下方先列十二經絡卡，再按臟腑分組列方。</p>';
      h += sec('十二經絡卡', BY.M.length + ' 張');
      h += cardList('M', BY.M);
      Object.keys(f).sort().forEach(function (g) {
        h += sec(g, '方 ' + f[g].length);
        h += cardList('F', f[g]);
      });
      var pg = Object.keys(p);
      if (pg.length) {
        h += sec('臟腑證卡', pg.length + ' 組');
        pg.sort().forEach(function (g) { h += '<p class="lead">' + esc(g) + '</p>' + cardList('Z', p[g]); });
      }
      return h;
    },
    qixue: function () {
      var f = byGrid('F'), p = byGrid('Z'), h = '';
      h += '<p class="lead">第三棵樹。專門處理前兩棵樹撞頭之處：氣機、血分、津液三格；跨兩格者雙標，不強歸。</p>';
      GRID.forEach(function (g) {
        var fs = f[g] || [], ps = p[g] || [];
        if (!fs.length && !ps.length) return;
        h += sec(g, '證 ' + ps.length + ' · 方 ' + fs.length);
        if (ps.length) h += cardList('Z', ps);
        if (fs.length) h += cardList('F', fs);
      });
      return h;
    },
    jingui: function () {
      var f = byGroup('F', '金匱'), h = '';
      h += '<p class="lead">第四棵樹（第二棵大樹）。以病為綱：病 → 證 → 方。方節點不重複立卡，金匱邊只從此樹長出。</p>';
      h += sec('病卡', BY.B.length + ' 張');
      h += cardList('B', BY.B);
      Object.keys(f).forEach(function (g) {
        h += sec(g, '方 ' + f[g].length);
        h += cardList('F', f[g]);
      });
      return h;
    },
    bingji: function () {
      var h = '<p class="lead">病機節點。每一節點是一個「辨證的樞」：內涵、要點、掛方、鄰近鑑別。方卡與證卡都掛在這些節點上。</p>';
      var groups = {}, order = [];
      BY.J.forEach(function (o) {
        var n = Math.floor((parseInt(o.id.slice(1), 10) - 1) / 20);
        if (!groups[n]) { groups[n] = []; order.push(n); }
        groups[n].push(o);
      });
      order.forEach(function (n) {
        var arr = groups[n];
        h += sec('J' + String(n * 20 + 1).padStart(3, '0') + '–J' + String(Math.min(n * 20 + 20, 129)).padStart(3, '0'), arr.length + ' 節');
        h += cardList('J', arr);
      });
      return h;
    },
    jianbie: function () {
      var h = '<p class="lead">鑑別層。前幾棵樹回答「這個方屬於哪裡」，這一層回答「這兩個方到底差在哪」——是決策問題，不是分類問題。</p>';
      return h + cardList('K', BY.K);
    },
    duyao: function () {
      var h = '<p class="lead">毒藥與慎用藥。藥卡回答「這味藥在本書做什麼」，這一層只回答三件事：會出什麼事、什麼情況不能用、本書哪幾個方在用。前 17 味是毒（有硬性炮製或劑量紅線），後 10 味是慎用（錯在劑量配伍層）。點開可看原文炮製。</p>';
      h += '<div class="note">總則：炮製即減毒；配伍制約是第二道保險；中病即止；劑量照原文但換算須再核藥典；孕婦與體虛是硬線；十八反在本書有一處原文例外（F078 附子粳米湯附子與半夏同方），並列記錄不改原文。</div>';
      function lvKey(o) { var l = o.level || ''; if (l.indexOf('慎用') >= 0) return '慎用（非毒）'; if (l.indexOf('大毒') >= 0) return '大毒'; if (l.indexOf('小毒') >= 0) return '小毒'; if (l.indexOf('有毒') >= 0) return '有毒'; return '其他'; }
      var lv = {}, order = ['大毒', '有毒', '小毒', '慎用（非毒）', '其他'];
      BY.D.forEach(function (o) { var l = lvKey(o); (lv[l] = lv[l] || []).push(o); });
      order.forEach(function (l) {
        if (!lv[l]) return;
        h += sec(l, lv[l].length + ' 味');
        h += cardList('D', lv[l]);
      });
      return h;
    },
    zhongyao: function () {
      var m = {}, h = '<p class="lead">中藥層。以藥為單位，七欄＋用量跨度；藥類用 35 條口徑，日常可食者歸「藥食同源」。</p>';
      BY.Y.forEach(function (o) { (m[o.cls] = m[o.cls] || []).push(o); });
      Object.keys(m).sort(function (a, b) { return m[b].length - m[a].length; }).forEach(function (c) {
        h += sec(c, m[c].length + ' 味');
        h += cardList('Y', m[c]);
      });
      return h;
    }
  };

  /* ---------- 詳情 ---------- */
  var TYPE_LABEL = { F: '方卡', Z: '證卡', J: '病機節點', B: '病卡', M: '經絡卡', K: '鑑別卡', Y: '藥卡', D: '毒藥卡' };

  function relBlock(id, k, o) {
    var h = '', items;
    function grp(title, arr) {
      if (!arr || !arr.length) return;
      h += '<h3>' + title + '</h3><div class="grp">' + arr.map(function (x) {
        var ex = IDX[x.id];
        return '<div class="it" data-go="' + x.id + '"><span class="mono">' + x.id + '</span><span>' + esc(ex ? ex.o.name : '') + '</span>' +
          (x.why ? '<span class="why">' + esc(x.why) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if (k === 'F') {
      items = [];
      (o.herbs || []).forEach(function (x) { if (x.yid) items.push({ id: x.yid, why: x.role }); });
      grp('組成藥卡', items);
      var zs = [], es = [];
      Object.keys(o.axis || {}).forEach(function (kk) {
        var v = o.axis[kk]; (String(v).match(/Z\d{3}/g) || []).forEach(function (z) { if (IDX[z]) zs.push({ id: z }); });
      });
      if (zs.length) grp('所屬證卡', zs);
      Object.keys(o.edges || {}).forEach(function (tag) {
        (o.edges[tag] || []).forEach(function (t) {
          var ids = t.match(/F\d{3}/g) || [];
          ids.forEach(function (f) { if (IDX[f]) es.push({ id: f, why: tag + '：' + t.replace(/\*\*/g, '').slice(0, 30) }); });
        });
      });
      grp('邊（同證／同經／跨經）', es);
    } else if (k === 'Z') {
      grp('代表方', (o.fids || []).map(function (x) { return { id: x }; }));
      grp('病機節點', (o.jids || []).map(function (x) { return { id: x }; }));
    } else if (k === 'J') {
      grp('掛方', (o.fids || []).map(function (x) { return { id: x }; }));
      grp('掛此節點的證', (o.pids || []).map(function (x) { return { id: x }; }));
    } else if (k === 'Y') {
      grp('出現於（' + (o.formulas || []).length + ' 方）', (o.formulas || []).map(function (x) { return { id: x }; }));
    } else if (k === 'D') {
      grp('本書用法（' + (o.fids || []).length + ' 方）', (o.fids || []).map(function (x) { return { id: x }; }));
    } else if (k === 'B' || k === 'K' || k === 'M') {
      grp('相關方', (o.fids || []).map(function (x) { return { id: x }; }));
    }
    return h ? '<div class="rel">' + h + '</div>' : '';
  }

  function openCard(id, push) {
    var e = IDX[id];
    if (!e) return;
    var k = e.k, o = e.o;
    var title = (k === 'F' ? o.name : o.name);
    var sub = '';
    if (k === 'F') {
      var ax = Object.keys(o.axis || {}).map(function (x) { return o.axis[x]; }).join(' ｜ ');
      sub = [ax, o.source].filter(Boolean).join(' ｜ ');
    } else if (k === 'Z') sub = o.belong || '';
    else if (k === 'Y') sub = [o.cls, o.nature, o.meridian].filter(Boolean).join(' · ');
    else if (k === 'B') sub = o.section || '';
    else if (k === 'M') sub = '十二經絡';
    else if (k === 'K') sub = '';
    else if (k === 'D') sub = (o.level || '').replace(/\*\*/g, '');
    else if (k === 'J') sub = '';
    var probe = sub.replace(/\s/g, '').slice(0, 8);
    if (probe && (o.raw || '').replace(/\s/g, '').indexOf(probe) >= 0) sub = '';
    var html = '<div class="bar"><button class="back" data-back="1">← 返回</button><span class="tag">' + TYPE_LABEL[k] + ' · ' + o.id + '</span></div>' +
      '<div class="body"><h1>' + esc(title) + '</h1>' + (sub ? '<div class="belong">' + inline(sub) + '</div>' : '') +
      md(k === 'D' ? String(o.raw).replace(/\n*-\s*本書出現：[^\n]*/g, '').replace(/\n*-{3,}\s*$/g, '') : o.raw) + relBlock(o.id, k, o) + '</div>';
    document.getElementById('sheet').innerHTML = html;
    document.getElementById('ov').classList.add('on');
    document.getElementById('ov').scrollTop = 0;
    if (push) { try { history.replaceState(null, '', '#' + id); } catch (e2) { } }
  }
  function closeCard() {
    document.getElementById('ov').classList.remove('on');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  }

  /* ---------- 搜尋 ---------- */
  var SEARCH = null;
  function stripMd(s) { return String(s).replace(/[*#|>-]/g, ' ').replace(/\s+/g, ' '); }
  function buildSearch() {
    SEARCH = [];
    Object.keys(BY).forEach(function (k) {
      BY[k].forEach(function (o) {
        var txt = stripMd([o.name, o.raw].join(' '));
        SEARCH.push({ id: o.id, k: k, o: o, t: txt, n: norm(txt), nm: norm(o.name) });
      });
    });
  }
  function doSearch(q) {
    var raw = q.trim();
    if (!raw) return '';
    if (!SEARCH) buildSearch();
    var a = norm(raw), b = raw, hits = [];
    var reA = null;
    try { reA = new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); } catch (e) { reA = null; }
    SEARCH.forEach(function (s) {
      var score = 0;
      if (s.nm.indexOf(a) >= 0) score += 40;
      if (s.t.indexOf(b) >= 0) score += 10;
      if (s.n.indexOf(a) >= 0) score += 5;
      if (!score && reA && reA.test(s.n)) score += 2;
      if (score) hits.push({ s: s, sc: score });
    });
    hits.sort(function (x, y) { return y.sc - x.sc || x.s.id.localeCompare(y.s.id); });
    var h = '<p class="lead">「' + esc(raw) + '」共 ' + hits.length + ' 筆' + (a !== raw ? '（已按繁體比對）' : '') + '</p>';
    if (!hits.length) {
      return h + '<div class="empty">沒有結果。可試藥名、方名、證名、病名或單字；簡體輸入會自動轉繁比對。</div>';
    }
    var byk = {};
    hits.forEach(function (x) { (byk[x.s.k] = byk[x.s.k] || []).push(x.s.o); });
    ['F', 'Z', 'Y', 'J', 'B', 'K', 'D', 'M'].forEach(function (k) {
      if (!byk[k]) return;
      h += sec(KIND[k] + '（' + byk[k].length + '）');
      h += cardList(k, byk[k].slice(0, 60));
    });
    return h;
  }

  /* ---------- 路由 ---------- */
  var curTab = 'liujing';
  function render() {
    var q = document.getElementById('q').value;
    document.getElementById('view').innerHTML = q.trim() ? doSearch(q) : VIEWS[curTab]();
  }
  function setTab(t) {
    curTab = t;
    document.getElementById('q').value = '';
    document.getElementById('clr').classList.remove('on');
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (b) {
      b.classList.toggle('on', b.dataset.tab === t);
    });
    render();
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-go]');
    if (t) { openCard(t.getAttribute('data-go'), true); return; }
    if (ev.target.closest('[data-back]')) { closeCard(); return; }
    var tb = ev.target.closest('.tabs button');
    if (tb) { setTab(tb.dataset.tab); return; }
  });
  document.getElementById('q').addEventListener('input', function () {
    document.getElementById('clr').classList.toggle('on', !!this.value);
    render();
  });
  document.getElementById('clr').addEventListener('click', function () {
    document.getElementById('q').value = ''; this.classList.remove('on'); render();
    document.getElementById('q').focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeCard();
  });
  window.addEventListener('hashchange', function () {
    var id = location.hash.replace('#', '');
    if (id && IDX[id]) openCard(id, false);
  });

  /* ---------- 起 ---------- */
  var c = D.meta.counts;
  document.getElementById('stat').innerHTML =
    '方 <b>' + c.formulas + '</b> · 證 <b>' + c.patterns + '</b> · 病機 <b>' + c.nodes + '</b> · 病卡 <b>' + c.diseases + '</b> · 經絡 <b>' + c.meridians + '</b> · 鑑別 <b>' + c.diffs + '</b> · 藥 <b>' + c.herbs + '</b> · 毒 <b>' + (c.poisons || 0) + '</b>';
  setTab('liujing');
  var h0 = location.hash.replace('#', '');
  if (h0 && IDX[h0]) openCard(h0, false);
})();
