# -*- coding: utf-8 -*-
"""把 方劑專案 的 md 檔抽成 atlas.json（方證經緯 · TCM Formula Atlas）"""
import io, re, json, os, collections

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FILES = ['01_太陽經.md', '03_陽明經.md', '04_少陽經.md', '05_太陰經.md',
         '06_少陰經.md', '07_厥陰經.md', '08_病機層J001–J040.md',
         '09_臟腑經絡層.md', '10_氣血津液層.md', '11_金匱辨病層.md',
         '12_鑑別層.md', '13_中藥層.md', '14_毒藥禁忌表.md',
         '16_婦人三篇.md', '17_痰飲餘方.md',
         '18_病機層J130–J145.md',
         '19_腸癰篇.md', '20_驚悸吐衄篇.md', '21_病機層J146–J157.md']

HEAD = re.compile(r'^#{2,4} ([FZJBMKYD])(\d{3})[ \u3000]*([^\n]*)$')
KEY  = re.compile(r'^[-*]\s*(?:\*\*)?([^：:*]{1,16}?)(?:\*\*)?\s*[：:]\s*(.*)$')
FREF = re.compile(r'F\d{3}')

LAYER = {'01':'六經','03':'六經','04':'六經','05':'六經','06':'六經','07':'六經',
         '09':'臟腑經絡','10':'氣血津液','11':'金匱','16':'金匱','17':'金匱','19':'金匱','20':'金匱'}

def parse_file(path):
    cards, cur = [], None
    for line in io.open(path, encoding='utf-8').read().split('\n'):
        hm = HEAD.match(line.strip())
        if hm:
            if cur: cards.append(cur)
            cur = {'kind': hm.group(1), 'id': hm.group(1) + hm.group(2),
                   'name': hm.group(3).strip(), 'fields': collections.OrderedDict(),
                   'last': None, 'lines': []}
            continue
        if cur is None:
            continue
        if line.startswith('## ') or line.startswith('# '):
            cards.append(cur); cur = None; continue
        cur.setdefault('file', os.path.basename(path)[:2])
        cur['lines'].append(line)
        s = line.strip()
        km = KEY.match(s)
        if km and len(km.group(1)) <= 16 and not s.startswith('|'):
            k = km.group(1).strip()
            cur['fields'][k] = (cur['fields'].get(k, '') + '\n' + km.group(2).strip()).strip()
            cur['last'] = k
        elif cur['last'] and s and not s.startswith('---'):
            cur['fields'][cur['last']] += '\n' + s
    if cur: cards.append(cur)
    for c in cards:
        c['raw'] = '\n'.join(c.pop('lines')).strip('\n')
        c.pop('last', None)
        c['fields'] = {k: v.strip() for k, v in c['fields'].items()}
    return cards

allc = []
for f in FILES:
    p = os.path.join(BASE, f)
    if os.path.exists(p):
        allc += parse_file(p)

byk = collections.defaultdict(list)
for c in allc:
    byk[c['kind']].append(c)

# ---------- 藥卡 ----------
herbs = []
name2y = {}
for c in byk['Y']:
    f = c['fields']
    herbs.append({'id': c['id'], 'name': c['name'],
                  'nature': f.get('性味', ''), 'meridian': f.get('歸經', ''),
                  'effect': f.get('功效', ''), 'cls': f.get('藥類', ''),
                  'role': f.get('本書角色', ''), 'diff': f.get('鑑別', ''),
                  'dose': f.get('用量跨度', ''), 'raw': c['raw']})
    name2y[c['name']] = c['id']

ALIAS = {
    '白芍藥': '白芍', '白芍': '白芍', '芍藥': '白芍',
    '炙甘草': '甘草', '生甘草': '甘草', '生甘草梢': '甘草', '甘草梢': '甘草',
    '白茯苓': '茯苓', '赤茯苓': '茯苓',
    '麥冬': '麥門冬',
    '生地': '生地黃', '細生地': '生地黃', '乾地黃': '生地黃', '生地黃汁': '生地黃',
    '熟地': '熟地黃', '熟乾地黃': '熟地黃',
    '炮附子': '附子', '附子（炮）': '附子', '附子（生）': '附子',
    '烏頭': '川烏', '芎藭': '川芎', '芎窮': '川芎',
    '牡丹': '牡丹皮', '牡丹皮（去心）': '牡丹皮', '柏葉': '側柏葉', '側柏': '側柏葉',
    '灶中黃土': '灶心土', '灶心黃土': '灶心土',
    '芫花（熬）': '芫花', '艾': '艾葉',
    '膽南星': '天南星',
    '薯蕷': '山藥', '乾山藥': '山藥', '生山藥': '山藥',
    '生扁豆': '白扁豆',
    '生薑皮': '生薑', '鮮薑': '生薑',
    '生黃耆': '黃耆',
    '紅棗': '大棗',
    '當歸身': '當歸',
    '山梔': '梔子', '山梔子': '梔子', '山梔子仁': '梔子',
    '菖蒲': '石菖蒲',
    '萎蕤': '玉竹',
    '貝母': '川貝母',
    '飛滑石': '滑石',
    '食蜜': '白蜜', '蜂蜜': '白蜜',
    '飴糖': '膠飴',
    '老蔥': '蔥白',
    '蝱蟲': '虻蟲',
    '茜根': '茜草',
    '醋': '苦酒',
    '醋（苦酒）': '苦酒',
    '麻仁': '麻子仁', '火麻仁': '麻子仁',
    '沙參': '北沙參',
    '龜版': '龜板', '龜甲': '龜板',
    '瓜蔞根': '栝蔞根', '桔蔞根': '栝蔞根',
    '瓜蔞實': '栝蔞實', '栝蔞': '栝蔞實', '栝蔞實（搗）': '栝蔞實',
    '代赭': '代赭石',
    '桑皮': '桑白皮',
    '良薑': '高良薑',
    '銀花': '金銀花',
    '元參': '玄參',
    '苡仁': '薏苡仁', '薏米': '薏苡仁',
    '桃仁泥': '桃仁', '杏仁泥': '杏仁',
    '白蜜（食蜜）': '白蜜',
    '陳橘皮': '陳皮', '陳皮（橘皮）': '陳皮',
    '煨薑': '生薑',
    '棕櫚皮': '棕櫚炭', '棕櫚': '棕櫚炭',
    '烏扇': '射干',
    '白粉（米粉）': None, '白粉': None,
    '生梓白皮': None,
}

def herb_lookup(n):
    n = n.strip()
    if not n: return None
    if n in name2y: return name2y[n]
    if n in ALIAS and ALIAS[n] and ALIAS[n] in name2y: return name2y[ALIAS[n]]
    base = re.sub(r'[（(].*$', '', n).strip()
    if base in name2y: return name2y[base]
    if base in ALIAS and ALIAS[base] and ALIAS[base] in name2y: return name2y[ALIAS[base]]
    for cand in (n, base):
        for h in herbs:
            if h['name'] in cand or cand in h['name']:
                return h['id']
    return None

# ---------- 方卡 ----------
def parse_comp(tbl):
    rows = []
    for line in tbl.split('\n'):
        s = line.strip()
        if not s.startswith('|'): continue
        cells = [x.strip() for x in s.strip('|').split('|')]
        if len(cells) < 4: continue
        if cells[0] in ('藥名', ''): continue
        if set(cells[0]) <= set('-: '): continue
        rows.append({'herb': cells[0], 'dose': cells[1], 'role': cells[2], 'cls': cells[3]})
    return rows

EDGE_TAGS = ('同證', '同經', '跨經', '同格', '跨軸', '六經', '表裏', '同病', '三樹', '同族', '同層', '其他')
def parse_edges(v):
    segs = re.split(r'[｜|]', v.replace('\n', '｜'))
    buckets = collections.OrderedDict()
    for s in segs:
        s = s.strip()
        if not s: continue
        m = re.match(r'(同證|同經|跨經|同格|跨軸|六經|表裏|同病|三樹|同族|同層)\s*[→＞>]\s*(.*)', s)
        if m:
            buckets.setdefault(m.group(1), []).append(m.group(2).strip())
        else:
            buckets.setdefault('其他', []).append(s)
    return buckets

formulas = []
for c in byk['F']:
    f = c['fields']
    comp = next((v for k, v in f.items() if '組成' in k), '')
    ing = parse_comp(comp)
    edge_raw = next((v for k, v in f.items() if k.startswith('邊')), '')
    axes = {k: v for k, v in f.items() if k in ('經／證', '軸／臟腑', '軸／格', '軸／層', '所屬', '歸屬')}
    formulas.append({
        'id': c['id'], 'name': c['name'], 'short': re.sub(r'（[^）]*）','',c['name']).strip(),
        'layer': LAYER.get(c.get('file',''), ''), 'group': '', 'axis': axes, 'source': f.get('出處', ''),
        'herbs': ing, 'effect': f.get('功效') or f.get('功用', ''),
        'indication': f.get('主治', ''),
        'diff': f.get('差異') or f.get('差異點', ''),
        'edgeRaw': edge_raw, 'edges': parse_edges(edge_raw) if edge_raw else {},
        'raw': c['raw'],
    })

LJ = re.compile(r'(太陽|陽明|少陽|太陰|少陰|厥陰)')
for fo in formulas:
    vals = ' ｜ '.join(fo['axis'].values())
    if fo['layer'] == '六經':
        m = LJ.search(vals)
        fo['group'] = m.group(1) if m else '其他'
    elif fo['layer'] in ('臟腑經絡', '金匱'):
        m = re.search(r'（([^）]+)）', vals) or re.search(r'（([^）]+)', vals)
        fo['group'] = m.group(1) if m else '其他'
    elif fo['layer'] == '氣血津液':
        v = fo['axis'].get('軸／格', '')
        m = re.search(r'（([^）]+)）', v)
        fo['group'] = m.group(1) if m else (v[:6] or '其他')

# ---------- 證卡 ----------
patterns = []
for c in byk['Z']:
    f = c['fields']
    belong = f.get('所屬', '')
    if belong.startswith('氣血津液'): _layer, _grp = '氣血津液', belong.split('·')[-1].strip().split('（')[0].strip()
    elif belong.startswith('臟腑經絡'): _layer, _grp = '臟腑經絡', belong.split('·')[-1].strip()
    elif belong.startswith('金匱'): _layer, _grp = '金匱', belong.split('·')[-1].strip()
    elif LJ.search(belong): _layer, _grp = '六經', LJ.search(belong).group(1)
    else: _layer, _grp = '其他', belong[:12]
    patterns.append({
        'id': c['id'], 'name': c['name'], 'belong': f.get('所屬', ''),
        'outline': f.get('提綱', ''), 'main': f.get('主症', ''), 'pulse': f.get('脈象', ''),
        'mech': f.get('病機', ''), 'treat': f.get('治法', ''), 'bagang': f.get('八綱', ''),
        'treatType': f.get('治法類', ''), 'jNode': f.get('病機節點', ''),
        'rep': f.get('代表方', ''), 'raw': c['raw'],
        'layer': _layer, 'group': _grp, 'file': c.get('file',''),
    })

# ---------- 病機卡 ----------
nodes = []
for c in byk['J']:
    f = c['fields']
    nodes.append({'id': c['id'], 'name': c['name'], 'inner': f.get('內涵', ''),
                  'key': f.get('辨證要點', ''), 'attach': f.get('掛方', ''),
                  'near': f.get('鄰近鑑別', ''), 'cross': f.get('跨經提示', ''), 'raw': c['raw']})

# ---------- 病卡 ----------
diseases = []
for c in byk['B']:
    f = c['fields']
    diseases.append({'id': c['id'], 'name': c['name'], 'section': f.get('篇次', ''),
                     'def': f.get('病名與定義', ''), 'main': f.get('主症', ''),
                     'path': f.get('病機主線', ''), 'order': f.get('篇內方序', ''),
                     'orderLogic': f.get('次序邏輯', ''), 'sameTreat': f.get('異病同治', ''),
                     'pointer': f.get('三樹指向', ''), 'raw': c['raw']})

# ---------- 毒藥卡 ----------
poisons = []
for c in byk['D']:
    f = c['fields']
    poisons.append({'id': c['id'], 'name': c['name'], 'level': f.get('毒性等級') or ('慎用（非毒）' if f.get('慎用理由') else ''),
                    'symptom': f.get('中毒表現') or f.get('誤用後果', ''), 'prep': f.get('炮製與煎法') or f.get('原文劑量與用法', ''),
                    'taboo': f.get('配伍禁忌') or f.get('禁忌人群與脈證', ''), 'line': f.get('本書用法紅線', ''),
                    'appear': f.get('本書出現', ''), 'raw': c['raw'],
                    'fids': sorted(set(FREF.findall(f.get('本書出現', '')) ))})

# ---------- 經絡卡 ----------
meridians = []
for c in byk['M']:
    f = c['fields']
    meridians.append({'id': c['id'], 'name': c['name'], 'course': f.get('循行', ''),
                      'sym': f.get('病候', ''), 'points': f.get('代表穴', ''),
                      'groups': f.get('對應方群', ''), 'raw': c['raw']})

# ---------- 鑑別卡 ----------
diffs = []
for c in byk['K']:
    f = c['fields']
    diffs.append({'id': c['id'], 'name': c['name'], 'members': f.get('成員', ''),
                  'common': f.get('共同點', ''), 'oneLook': f.get('一眼定方', ''),
                  'risk': f.get('誤判後果', ''), 'raw': c['raw']})

# ---------- 交叉索引 ----------
hidx = {h['id']: h for h in herbs}
for h in herbs: h['formulas'] = []
for fo in formulas:
    for ing in fo['herbs']:
        yid = herb_lookup(ing['herb'])
        ing['yid'] = yid
        if yid and yid in hidx:
            hidx[yid]['formulas'].append(fo['id'])

for p in patterns:
    ids = set(FREF.findall(p['rep']))
    if not ids:
        head = re.split(r'[｜|。]', p['rep'])[0]
        head = re.sub(r'^\s*[（(][^）)]*[）)]\s*', '', head).strip()
        best, ln = None, 0
        for fo in formulas:
            nm = fo['short']
            if nm and nm in head and len(nm) > ln:
                best, ln = fo['id'], len(nm)
        if best: ids.add(best)
    p['fids'] = sorted(ids)
    p['jids'] = sorted(set(re.findall(r'J\d{3}', p['jNode'])))
for n in nodes:
    n['fids'] = sorted(set(FREF.findall(n['attach'])))
    n['pids'] = sorted({p['id'] for p in patterns if n['id'] in p['jids']})
for d in diseases:
    d['fids'] = sorted(set(FREF.findall(d['order'] + '\n' + d['pointer'] + '\n' + d['sameTreat'])))
for k in diffs:
    k['fids'] = sorted(set(FREF.findall(k['members'])))
for m in meridians:
    m['fids'] = sorted(set(FREF.findall(m['groups'])))

data = {
    'meta': {
        'zh': '方證經緯', 'en': 'TCM Formula Atlas', 'repo': 'tcm-formula-atlas',
        'version': 'V1–V9',
        'counts': {'formulas': len(formulas), 'patterns': len(patterns), 'nodes': len(nodes),
                   'diseases': len(diseases), 'meridians': len(meridians), 'diffs': len(diffs),
                   'herbs': len(herbs), 'poisons': len(poisons)},
    },
    'formulas': formulas, 'patterns': patterns, 'nodes': nodes, 'diseases': diseases,
    'meridians': meridians, 'diffs': diffs, 'herbs': herbs, 'poisons': poisons,
}

out = os.path.join(BASE, 'atlas', 'atlas.json')
io.open(out, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))

print(json.dumps(data['meta']['counts'], ensure_ascii=False))
miss = collections.Counter()
for fo in formulas:
    for ing in fo['herbs']:
        if not ing['yid']: miss[ing['herb']] += 1
print('未對到藥卡的藥名 %d 種：' % len(miss), dict(miss.most_common(50)))
print('藥卡未被任何方引用：', [h['name'] for h in herbs if not h['formulas']])
print('每方藥味數分佈：', collections.Counter(len(fo['herbs']) for fo in formulas).most_common(8))
print('0 藥味方卡：', [fo['id'] + fo['name'] for fo in formulas if not fo['herbs']])
print('證卡無 F：', [p['id'] for p in patterns if not p['fids']])
print('size MB', round(os.path.getsize(out) / 1e6, 2))
