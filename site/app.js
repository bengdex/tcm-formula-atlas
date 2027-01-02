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


  /* ---------- 複習（SRS） ---------- */
  var INTERVAL = [1, 3, 5, 7, 14, 28];
  var SRSKEY = 'tfa-srs-v1';
  var SRS = (function () {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(SRSKEY) || 'null'); } catch (e) { d = null; }
    if (!d || d.v !== 1 || !d.items) d = { v: 1, items: {}, conf: { quota: 10 }, day: { d: '', n: 0 } };
    if (!d.conf) d.conf = { quota: 10 };
    if (!d.day) d.day = { d: '', n: 0 };
    return d;
  })();
  function ssave() { try { localStorage.setItem(SRSKEY, JSON.stringify(SRS)); } catch (e) { } }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(dt) { return dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return ymd(d); }
  var QUOTA_CHOICES = [5, 10, 20, 30];
  var UIQ = { mode: 'idle', queue: [], i: 0, cur: null, picked: [], answered: false, ok: false };

  var POOL = null, CLSS = null;
  function kTable(raw) {
    var head = null, rows = [], lines = String(raw || '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (l.charAt(0) !== '|') continue;
      if (/^\|[\s:|-]+\|$/.test(l)) continue;
      var c = l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (x) { return x.trim(); });
      if (!head) head = c; else rows.push(c);
    }
    return { head: head, rows: rows };
  }
  function kDesc(k, fid) {
    var t = kTable(k.raw), head = t.head, i;
    if (head && head.length) {
      if (/維度/.test(head[0] || '')) {
        var j = (k.fids || []).indexOf(fid) + 1;
        if (j > 0) {
          var vals = [];
          t.rows.forEach(function (r) {
            var v = flat(r[j] || '');
            if (v.length > 2 && vals.indexOf(v) < 0) vals.push(v);
          });
          if (vals.length) return vals.slice(0, 2).join('；');
        }
      } else {
        var row = null;
        t.rows.forEach(function (r) { if (r && r[0] && r[0].indexOf(fid) >= 0) row = r; });
        if (row) {
          var ci = -1;
          for (i = 0; i < head.length; i++) { if (head[i].indexOf('主症') >= 0) { ci = i; break; } }
          if (ci < 0) for (i = 0; i < head.length; i++) { if (/症/.test(head[i])) { ci = i; break; } }
          if (ci < 0) for (i = 0; i < head.length; i++) { if (/依據|關鍵|性質|部位/.test(head[i])) { ci = i; break; } }
          if (ci < 0) ci = 1;
          var v2 = flat(row[ci] || '');
          if (v2.length >= 6) return v2;
        }
      }
    }
    var e = IDX[fid];
    return e ? flat(e.o.indication || '').slice(0, 60) : '';
  }
  function dLevel(o) {
    var l = flat(o.level || '');
    if (l.indexOf('慎用') >= 0) return '慎用（非毒）';
    if (l.indexOf('大毒') >= 0) return '大毒';
    if (l.indexOf('小毒') >= 0) return '小毒';
    if (l.indexOf('有毒') >= 0) return '有毒';
    return '其他';
  }
  function clsName(c) {
    return String(c || '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
  }
  function clss() {
    if (!CLSS) {
      CLSS = [];
      (D.herbs || []).forEach(function (y) {
        var n = clsName(y.cls);
        if (n && n.indexOf('其他') < 0 && CLSS.indexOf(n) < 0) CLSS.push(n);
      });
    }
    return CLSS;
  }
  function pool() {
    if (POOL) return POOL;
    POOL = [];
    (D.formulas || []).forEach(function (f) {
      if ((f.herbs || []).length >= 2) POOL.push({ key: f.id + '|composition', kind: 'F', field: 'composition', o: f });
    });
    (D.formulas || []).forEach(function (f) {
      if (f.indication) POOL.push({ key: f.id + '|indication', kind: 'F', field: 'indication', o: f });
    });
    (D.patterns || []).forEach(function (z) {
      if ((z.fids || []).length) POOL.push({ key: z.id + '|rep', kind: 'Z', field: 'rep', o: z });
    });
    (D.diffs || []).forEach(function (k) {
      var fids = (k.fids || []).slice();
      if (fids.length < 2) return;
      fids.forEach(function (fid) {
        var d = kDesc(k, fid);
        if (d && d.length >= 6) POOL.push({ key: k.id + '|m:' + fid, kind: 'K', field: 'm', o: k, fid: fid, desc: d.slice(0, 56) });
      });
    });
    (D.herbs || []).forEach(function (y) {
      if (y.cls && clsName(y.cls).indexOf('其他') < 0) POOL.push({ key: y.id + '|cls', kind: 'Y', field: 'cls', o: y });
      if (y.effect) POOL.push({ key: y.id + '|effect', kind: 'Y', field: 'effect', o: y });
    });
    (D.poisons || []).forEach(function (d) {
      if (dLevel(d) !== '其他') POOL.push({ key: d.id + '|dlevel', kind: 'D', field: 'dlevel', o: d });
    });
    return POOL;
  }
  function eff3(o) { return flat(o.effect || '').split('、').slice(0, 3).join('、'); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function fname(o) { return (o && (o.short || o.name)) || ''; }
  function flat(s) { return String(s == null ? '' : s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); }
  function herbNames(f) { return (f.herbs || []).map(function (x) { return x.herb; }); }
  function keyHerbs(f) {
    var hs = (f.herbs || []).slice(), jun = [], rest = [];
    hs.forEach(function (x) { if (/君/.test(x.role || '')) jun.push(x); else rest.push(x); });
    var want = Math.min(3, Math.max(2, hs.length));
    return jun.concat(rest).slice(0, want);
  }
  function distractorHerbs(f, n) {
    var own = herbNames(f), cand = [];
    function eat(list) {
      list.forEach(function (x) {
        herbNames(x).forEach(function (h) { if (own.indexOf(h) < 0 && cand.indexOf(h) < 0) cand.push(h); });
      });
    }
    eat((D.formulas || []).filter(function (x) { return x.layer === f.layer && x.id !== f.id; }));
    if (cand.length < n) eat((D.formulas || []).filter(function (x) { return x.id !== f.id; }));
    return shuffle(cand).slice(0, n);
  }
  function distractorInd(f, n) {
    var out = [], used = [flat(f.indication).slice(0, 46)];
    function eat(list) {
      shuffle(list.slice()).forEach(function (x) {
        if (out.length >= n) return;
        var s = flat(x.indication).slice(0, 46);
        if (s && used.indexOf(s) < 0) { out.push(s); used.push(s); }
      });
    }
    eat((D.formulas || []).filter(function (x) { return x.layer === f.layer && x.id !== f.id && x.indication; }));
    if (out.length < n) eat((D.formulas || []).filter(function (x) { return x.id !== f.id && x.indication; }));
    return out;
  }
  function distractorFNames(z, n) {
    var ownF = (z.fids || [])[0], ownName = ownF && IDX[ownF] ? fname(IDX[ownF].o) : '';
    var out = [], used = [ownName];
    function eat(list) {
      shuffle(list.slice()).forEach(function (x) {
        if (out.length >= n) return;
        var e = IDX[(x.fids || [])[0]];
        if (!e) return;
        var nm = fname(e.o);
        if (nm && used.indexOf(nm) < 0) { out.push(nm); used.push(nm); }
      });
    }
    eat((D.patterns || []).filter(function (x) { return x.layer === z.layer && x.id !== z.id && (x.fids || []).length; }));
    if (out.length < n) eat((D.patterns || []).filter(function (x) { return x.id !== z.id && (x.fids || []).length; }));
    return out;
  }
  function makeQuestion(p) {
    var o = p.o, q = { key: p.key, kind: p.kind, field: p.field, card: o.id, multi: false, stem: '', hint: '', options: [], correct: [], answerText: '' };
    if (p.field === 'composition') {
      var keys = keyHerbs(o), kn = keys.map(function (x) { return x.herb; });
      var dis = distractorHerbs(o, Math.max(3, 6 - kn.length));
      var all = shuffle(kn.concat(dis));
      q.multi = true;
      q.stem = '下列藥味，哪些屬於「' + fname(o) + '」？';
      q.hint = '多選，選完按「確認」。本方共 ' + (o.herbs || []).length + ' 味，只問其中 ' + kn.length + ' 味。';
      q.options = all;
      q.correct = kn.map(function (n2) { return all.indexOf(n2); });
      q.answerText = '本方含：' + kn.join('、');
    } else if (p.field === 'indication') {
      var right = flat(o.indication).slice(0, 46);
      var ds = distractorInd(o, 3);
      var all2 = shuffle([right].concat(ds));
      q.stem = '「' + fname(o) + '」的主治是下列哪一項？';
      q.hint = '單選。';
      q.options = all2;
      q.correct = [all2.indexOf(right)];
      q.answerText = '主治：' + right;
    } else if (p.field === 'm') {
      var mem = (p.o.fids || []).slice();
      var rightN = IDX[p.fid] ? fname(IDX[p.fid].o) : p.fid;
      var others = mem.map(function (id) { return IDX[id] ? fname(IDX[id].o) : id; }).filter(function (x) { return x !== rightN; });
      var opts = shuffle([rightN].concat(shuffle(others).slice(0, Math.min(3, others.length))));
      q.stem = '主症「' + p.desc + '」屬下列哪一方？';
      q.hint = '單選。選項皆為 ' + p.o.id + ' 這組的同族成員。';
      q.options = opts;
      q.correct = [opts.indexOf(rightN)];
      q.answerText = '本方：' + rightN + '（' + p.fid + '）';
    } else if (p.field === 'cls') {
      var rc = clsName(flat(o.cls));
      var othersCls = clss().filter(function (c) { return c !== rc; });
      var opts2 = shuffle([rc].concat(shuffle(othersCls).slice(0, 3)));
      q.stem = '「' + o.name + '」的藥類（教材分類口徑）是？';
      q.hint = '單選。';
      q.options = opts2;
      q.correct = [opts2.indexOf(rc)];
      q.answerText = '藥類：' + rc;
    } else if (p.field === 'effect') {
      var re = eff3(o);
      var same = (D.herbs || []).filter(function (x) { return x.id !== o.id && x.cls === o.cls && x.effect; });
      var cand = same.length >= 3 ? same : (D.herbs || []).filter(function (x) { return x.id !== o.id && x.effect; });
      var dse = [], usede = [re];
      shuffle(cand.slice()).forEach(function (x) {
        if (dse.length >= 3) return;
        var t2 = eff3(x);
        if (t2 && usede.indexOf(t2) < 0) { dse.push(t2); usede.push(t2); }
      });
      var opts3 = shuffle([re].concat(dse));
      q.stem = '「' + o.name + '」的功效是？';
      q.hint = '單選。干擾項取自同一藥類的其他藥。';
      q.options = opts3;
      q.correct = [opts3.indexOf(re)];
      q.answerText = '功效：' + re;
    } else if (p.field === 'dlevel') {
      var lv = dLevel(o), all4 = ['大毒', '有毒', '小毒', '慎用（非毒）'];
      var opts4 = shuffle(all4.slice());
      q.stem = '「' + o.name + '」在本書歸為哪一等級？';
      q.hint = '單選。以原卡等級為準（生品與炮製品可能不同）。';
      q.options = opts4;
      q.correct = [opts4.indexOf(lv)];
      q.answerText = '等級：' + lv;
    } else {
      var z = o, f0 = IDX[(z.fids || [])[0]], rn = f0 ? fname(f0.o) : '';
      var ds2 = distractorFNames(z, 3);
      var all3 = shuffle([rn].concat(ds2));
      q.stem = '主症「' + flat(z.main) + '」（脈 ' + flat(z.pulse) + '）應取下列哪一方？';
      q.hint = '單選。';
      q.options = all3;
      q.correct = [all3.indexOf(rn)];
      q.answerText = '代表方：' + rn;
    }
    return q;
  }
  function buildQueue(n) {
    var t = today(), due = [], fresh = [];
    pool().forEach(function (p) {
      var it = SRS.items[p.key];
      if (!it) fresh.push(p); else if (it.due <= t) due.push(p);
    });
    due.sort(function (a, b) {
      var A = SRS.items[a.key], B = SRS.items[b.key];
      return (A.lv - B.lv) || (B.wrong - A.wrong) || (A.due < B.due ? -1 : 1);
    });
    var q = due.slice(0, n);
    var groups = {}, pos = {};
    fresh.forEach(function (p) { (groups[p.kind] = groups[p.kind] || []).push(p); });
    var order = ['F', 'Z', 'K', 'Y', 'D'];
    while (q.length < n) {
      var added = false;
      for (var oi = 0; oi < order.length && q.length < n; oi++) {
        var g = groups[order[oi]];
        if (!g) continue;
        var j = pos[order[oi]] || 0;
        if (j < g.length) { q.push(g[j]); pos[order[oi]] = j + 1; added = true; }
      }
      if (!added) break;
    }
    return q;
  }
  function record(key, field, ok) {
    var it = SRS.items[key] || (SRS.items[key] = { lv: 0, due: today(), last: '', wrong: 0, wrongField: {} });
    it.last = today();
    if (ok) { it.lv = Math.min(5, it.lv + 1); it.due = addDays(INTERVAL[it.lv]); }
    else {
      it.lv = Math.max(0, it.lv - 1); it.due = addDays(1); it.wrong++;
      it.wrongField[field] = (it.wrongField[field] || 0) + 1;
    }
    if (SRS.day.d !== today()) { SRS.day.d = today(); SRS.day.n = 0; }
    SRS.day.n++;
    ssave();
  }
  function srsDue() { var t = today(), n = 0; pool().forEach(function (p) { var it = SRS.items[p.key]; if (it && it.due <= t) n++; }); return n; }
  function srsNew() { var n = 0; pool().forEach(function (p) { if (!SRS.items[p.key]) n++; }); return n; }
  function srsLv(pred) { var n = 0; Object.keys(SRS.items).forEach(function (k) { if (pred(SRS.items[k])) n++; }); return n; }
  function cardKeys(cid) {
    return pool().filter(function (p) { return p.o.id === cid; }).map(function (p) { return p.key; });
  }
  function srsLayer() {
    var t = pool(), out = [];
    [['F', '方'], ['Z', '證'], ['K', '鑑別'], ['Y', '藥'], ['D', '毒']].forEach(function (L) {
      var tot = 0, done = 0, mast = 0, due = 0, t0 = today();
      t.forEach(function (p) {
        if (p.kind !== L[0]) return;
        tot++;
        var it = SRS.items[p.key];
        if (it) { done++; if (it.lv >= 4) mast++; if (it.due <= t0) due++; }
      });
      out.push({ k: L[0], name: L[1], tot: tot, done: done, mast: mast, due: due });
    });
    return out;
  }
  function srsExport() {
    var t = new Date(), name = 'tfa-srs-' + t.getFullYear() + p2(t.getMonth() + 1) + p2(t.getDate()) + '.json';
    var data = { subject: 'tcm-formula-atlas', version: 1, exported_at: new Date().toISOString(), conf: SRS.conf, day: SRS.day, items: SRS.items };
    try {
      var blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 400);
      UIQ.msg = '已導出 ' + name + '，含 ' + Object.keys(SRS.items).length + ' 筆紀錄。存到雲端或另一台裝置的同一頁籤即可導入。';
    } catch (e) { UIQ.msg = '導出失敗：' + e.message; }
    render();
  }
  function srsImport(text) {
    var d;
    try { d = JSON.parse(text); } catch (e) { UIQ.msg = '導入失敗：檔案不是合法 JSON。'; render(); return; }
    if (!d || !d.items || typeof d.items !== 'object') { UIQ.msg = '導入失敗：檔案缺少 items 欄位。'; render(); return; }
    var n = 0, m = 0;
    Object.keys(d.items).forEach(function (k) {
      var src = d.items[k];
      if (!src || typeof src !== 'object') return;
      if (!/^[FZJBMKYD]\d{3}\|/.test(k)) return;
      n++;
      var cur = SRS.items[k];
      if (!cur || String(src.last || '') > String(cur.last || '')) {
        SRS.items[k] = { lv: src.lv | 0, due: src.due || today(), last: src.last || '', wrong: src.wrong | 0, wrongField: src.wrongField || {} };
        m++;
      }
    });
    ssave();
    UIQ.msg = '已導入 ' + n + ' 筆，其中 ' + m + ' 筆較新、已覆蓋本機紀錄。';
    render();
  }

  function srsSummary() {
    var quota = SRS.conf.quota || 10;
    var dn = SRS.day.d === today() ? SRS.day.n : 0;
    var l0 = srsLv(function (i) { return i.lv <= 1; });
    var l1 = srsLv(function (i) { return i.lv === 2 || i.lv === 3; });
    var l2 = srsLv(function (i) { return i.lv >= 4; });
    var h = '<p class="lead">複習層。題目即時由本站資料生成，不預存題庫；答對升一級、答錯降一級，間隔為 1、3、5、7、14、28 天。熟練度只存本機瀏覽器，靠下面的導出檔跨裝置搬移。</p>';
    if (UIQ.msg) h += '<div class="srs-msg">' + esc(UIQ.msg) + '</div>';
    h += '<div class="srs-box"><div class="srs-num"><b>' + srsDue() + '</b><span>到期待複習</span></div>' +
      '<div class="srs-num"><b>' + srsNew() + '</b><span>尚未複習</span></div>' +
      '<div class="srs-num"><b>' + dn + ' / ' + quota + '</b><span>今日已答</span></div></div>';
    h += '<div class="srs-act"><button class="srs-btn" data-srs="start">開始複習</button>' +
      '<span class="srs-quota">每日配額：' + QUOTA_CHOICES.map(function (n) {
        return '<button class="srs-q' + (n === quota ? ' on' : '') + '" data-srs="quota" data-arg="' + n + '">' + n + '</button>';
      }).join('') + '</span></div>';
    h += '<div class="srs-lv"><span>未掌握 ' + l0 + '</span><span>待確認 ' + l1 + '</span><span>已掌握 ' + l2 + '</span></div>';
    var lay = srsLayer();
    h += sec('熟練度分佈', '按層');
    h += '<div class="srs-tiles">' + lay.map(function (L) {
      var rm = L.tot ? L.mast * 100 / L.tot : 0;
      var rd = L.tot ? (L.done - L.mast) * 100 / L.tot : 0;
      var wm = rm > 0 ? Math.max(1.6, rm) : 0;
      var wd = rd > 0 ? Math.max(1.6, rd) : 0;
      return '<div class="srs-tile"><div class="srs-tile-h"><b>' + L.name + '</b><span>已練 ' + L.done + ' / ' + L.tot + '</span></div>' +
        '<div class="srs-track"><i class="m" style="width:' + wm.toFixed(2) + '%"></i><i class="d" style="width:' + wd.toFixed(2) + '%"></i></div>' +
        '<div class="srs-tile-f">已掌握 ' + L.mast + '（' + rm.toFixed(1) + '%）· 到期 ' + L.due + '</div></div>';
    }).join('') + '</div>';
    var wrongs = Object.keys(SRS.items).map(function (k) { return { k: k, it: SRS.items[k] }; })
      .filter(function (x) { return x.it.wrong > 0; })
      .sort(function (a, b) { return b.it.wrong - a.it.wrong; }).slice(0, 10);
    if (wrongs.length) {
      h += sec('錯題熱點', '前 ' + wrongs.length + ' 張');
      h += '<div class="grp">' + wrongs.map(function (x) {
        var cid = x.k.split('|')[0], e = IDX[cid], nm = e ? e.o.name : cid;
        return '<div class="it" data-go="' + cid + '"><span class="mono">' + cid + '</span><span>' + esc(nm) + '</span>' +
          '<span class="why">錯 ' + x.it.wrong + ' 次 · 熟練 ' + x.it.lv + '</span></div>';
      }).join('') + '</div>';
    }
    h += sec('紀錄搬移', '導出為備份，導入以較新者為準');
    h += '<div class="srs-io"><button class="srs-q" data-srs="export">導出 JSON</button>' +
      '<button class="srs-q" data-srs="import">導入 JSON</button>' +
      '<input type="file" id="srs-file" accept="application/json,.json" style="display:none">' +
      '<span class="srs-quota">檔名 tfa-srs-YYYYMMDD.json；合併鍵為「卡片＋題型」，較新的一次複習記錄覆蓋舊的。</span></div>';
    h += '<p class="srs-reset"><button class="srs-link" data-srs="reset">清空全部複習紀錄</button></p>';
    return h;
  }
  function srsQuiz() {
    var q = UIQ.cur, n = UIQ.queue.length, i = UIQ.i + 1;
    var h = '<div class="srs-head"><span>第 ' + i + ' / ' + n + ' 題</span><span class="tag">' + KIND[q.kind] + ' · ' + q.card + '</span></div>';
    h += '<div class="srs-stem">' + esc(q.stem) + '</div><div class="srs-hint">' + esc(q.hint) + '</div>';
    h += '<div class="srs-opts">' + q.options.map(function (t, idx) {
      var cls = 'srs-opt';
      if (UIQ.answered) {
        if (q.correct.indexOf(idx) >= 0) cls += ' ok';
        else if (UIQ.picked.indexOf(idx) >= 0) cls += ' no';
      } else if (UIQ.picked.indexOf(idx) >= 0) cls += ' sel';
      return '<button class="' + cls + '" data-opt="' + idx + '">' + esc(t) + '</button>';
    }).join('') + '</div>';
    if (!UIQ.answered && q.multi) h += '<div class="srs-act"><button class="srs-btn" data-srs="submit">確認</button></div>';
    if (UIQ.answered) {
      h += '<div class="srs-res ' + (UIQ.ok ? 'ok' : 'no') + '">' + (UIQ.ok ? '答對' : '答錯') + '　' + esc(q.answerText) + '</div>';
      h += '<div class="srs-act"><button class="srs-btn" data-srs="next">' + (i >= n ? '完成' : '下一題') + '</button>' +
        '<span class="srs-quota"><span class="chip" data-go="' + q.card + '">' + q.card + ' 看原卡</span></span></div>';
    }
    return h;
  }
  function srsDone() {
    return '<div class="srs-done"><h2>這一輪做完了</h2><p>共 ' + UIQ.queue.length + ' 題，熟練度與到期日已更新。明日的到期卡會自動排進來。</p>' +
      '<div class="srs-act"><button class="srs-btn" data-srs="again">再來一輪</button>' +
      '<button class="srs-q" data-srs="home">回到複習首頁</button></div></div>';
  }
  function answer(idx) {
    if (UIQ.answered || !UIQ.cur) return;
    var q = UIQ.cur;
    if (q.multi) {
      var k = UIQ.picked.indexOf(idx);
      if (k >= 0) UIQ.picked.splice(k, 1); else UIQ.picked.push(idx);
      render(); return;
    }
    UIQ.picked = [idx]; UIQ.answered = true;
    UIQ.ok = q.correct.indexOf(idx) >= 0;
    record(q.key, q.field, UIQ.ok);
    render();
  }
  function submitMulti() {
    if (UIQ.answered || !UIQ.cur || !UIQ.cur.multi) return;
    var q = UIQ.cur;
    var a = UIQ.picked.slice().sort(function (x, y) { return x - y; });
    var b = q.correct.slice().sort(function (x, y) { return x - y; });
    UIQ.answered = true;
    UIQ.ok = a.length > 0 && a.join(',') === b.join(',');
    record(q.key, q.field, UIQ.ok);
    render();
  }
  function nextQ() {
    UIQ.i++;
    if (UIQ.i >= UIQ.queue.length) { UIQ.mode = 'done'; UIQ.cur = null; }
    else { UIQ.cur = makeQuestion(UIQ.queue[UIQ.i]); UIQ.picked = []; UIQ.answered = false; UIQ.ok = false; }
    render();
  }
  function srsAction(a, arg) {
    if (a === 'start' || a === 'again') {
      var qs = buildQueue(SRS.conf.quota || 10);
      if (!qs.length) { UIQ.mode = 'idle'; UIQ.queue = []; UIQ.cur = null; render(); return; }
      UIQ.mode = 'quiz'; UIQ.queue = qs; UIQ.i = 0;
      UIQ.cur = makeQuestion(qs[0]); UIQ.picked = []; UIQ.answered = false; UIQ.ok = false;
      render(); return;
    }
    if (a === 'quota') { SRS.conf.quota = parseInt(arg, 10) || 10; ssave(); render(); return; }
    if (a === 'submit') { submitMulti(); return; }
    if (a === 'export') { srsExport(); return; }
    if (a === 'import') { var f = document.getElementById('srs-file'); if (f) f.click(); return; }
    if (a === 'add' || a === 'master') {
      var ks = cardKeys(arg), tt = today();
      if (!ks.length) return;
      ks.forEach(function (kk) {
        var it = SRS.items[kk];
        if (!it) it = SRS.items[kk] = { lv: 0, due: tt, last: '', wrong: 0, wrongField: {} };
        if (a === 'add') { if (it.due > tt) it.due = tt; }
        else { it.lv = 5; it.due = addDays(INTERVAL[5]); it.last = tt; }
      });
      ssave();
      var me = document.getElementById('srs-card-msg');
      if (me) me.textContent = (a === 'add' ? '已加入複習：' : '已標記已掌握：') + ks.length + ' 個題項' +
        (a === 'add' ? '，今天就會排進來' : '，' + INTERVAL[5] + ' 天後再問');
      return;
    }
    if (a === 'next') { nextQ(); return; }
    if (a === 'home') { UIQ.mode = 'idle'; UIQ.cur = null; render(); return; }
    if (a === 'reset') {
      if (window.confirm('清空全部複習紀錄？此動作無法復原。')) {
        SRS.items = {}; SRS.day = { d: '', n: 0 }; ssave(); UIQ.mode = 'idle'; UIQ.cur = null; render();
      }
      return;
    }
  }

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
    },
    fuxi: function () {
      if (UIQ.mode === 'quiz' && UIQ.cur) return srsQuiz();
      if (UIQ.mode === 'done') return srsDone();
      return srsSummary();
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

  function cardAct(id, k) {
    if (['F', 'Z', 'K', 'Y', 'D'].indexOf(k) < 0) return '';
    var keys = cardKeys(id);
    if (!keys.length) return '';
    var st = 0;
    keys.forEach(function (x) { if (SRS.items[x]) st++; });
    return '<div class="srs-card-act"><button class="srs-btn sm" data-srs="add" data-arg="' + id + '">加入複習</button>' +
      '<button class="srs-q" data-srs="master" data-arg="' + id + '">標記已掌握</button>' +
      '<span class="srs-card-msg" id="srs-card-msg">' + keys.length + ' 個題項，已練 ' + st + ' 項</span></div>';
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
      md(k === 'D' ? String(o.raw).replace(/\n*-\s*本書出現：[^\n]*/g, '').replace(/\n*-{3,}\s*$/g, '') : o.raw) + relBlock(o.id, k, o) + cardAct(o.id, k) + '</div>';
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
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.id === 'srs-file' && t.files && t.files[0]) {
      var fr = new FileReader();
      fr.onload = function () { srsImport(String(fr.result)); };
      fr.readAsText(t.files[0]);
      t.value = '';
    }
  });
  document.addEventListener('click', function (ev) {
    var ob = ev.target.closest('[data-opt]');
    if (ob) { answer(parseInt(ob.getAttribute('data-opt'), 10)); return; }
    var sb = ev.target.closest('[data-srs]');
    if (sb) { srsAction(sb.getAttribute('data-srs'), sb.getAttribute('data-arg')); return; }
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

  window.TFA_SRS = { pool: pool, srs: SRS, uiq: UIQ };

  /* ---------- 起 ---------- */
  var c = D.meta.counts;
  document.getElementById('stat').innerHTML =
    '方 <b>' + c.formulas + '</b> · 證 <b>' + c.patterns + '</b> · 病機 <b>' + c.nodes + '</b> · 病卡 <b>' + c.diseases + '</b> · 經絡 <b>' + c.meridians + '</b> · 鑑別 <b>' + c.diffs + '</b> · 藥 <b>' + c.herbs + '</b> · 毒 <b>' + (c.poisons || 0) + '</b>';
  setTab('liujing');
  var h0 = location.hash.replace('#', '');
  if (h0 && IDX[h0]) openCard(h0, false);
})();
