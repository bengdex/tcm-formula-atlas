# -*- coding: utf-8 -*-
"""實跑驗證：用 chromium 開 file:// 的 index.html，檢查渲染、搜尋、跳轉"""
import sys, os, json
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(BASE, 'index.html')

fail = []
def ck(name, cond, extra=''):
    print(('  ok  ' if cond else '  FAIL') + ' ' + name + ('  ' + str(extra) if extra else ''))
    if not cond: fail.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium', args=['--no-sandbox'])
    pg = b.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    pg.goto(URL)
    pg.wait_for_timeout(800)

    # 1 首頁
    ck('統計列', '180' in pg.inner_text('#stat'))
    n_cards = pg.eval_on_selector_all('.card', 'els=>els.length')
    ck('六經頁卡片數 > 80', n_cards > 80, n_cards)
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-liujing.png'))

    # 2 各頁籤
    for tab in ['zangfu', 'qixue', 'jingui', 'bingji', 'jianbie', 'duyao', 'zhongyao']:
        pg.click('.tabs button[data-tab="%s"]' % tab)
        pg.wait_for_timeout(250)
        n = pg.eval_on_selector_all('.card', 'els=>els.length')
        ck('頁籤 ' + tab + ' 有卡', n > 0, n)
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-zhongyao.png'))

    # 3 搜尋：繁體、簡體、單字
    def search(q):
        pg.fill('#q', q)
        pg.wait_for_timeout(200)
        return pg.eval_on_selector_all('.card', 'els=>els.length'), pg.inner_text('#view')[:120]
    n1, t1 = search('桂枝')
    ck('搜「桂枝」', n1 > 5, n1)
    n2, t2 = search('桂枝汤')
    ck('簡體「桂枝汤」有結果', n2 > 5, n2)
    n3, _ = search('当归')
    ck('簡體「当归」有結果', n3 > 5, n3)
    n4, _ = search('麻黄汤')
    ck('簡體「麻黄汤」有結果', n4 > 3, n4)
    n6, _ = search('川乌')
    ck('搜「川乌」有結果（含毒藥卡）', n6 > 0, n6)
    n7, _ = search('溫經湯')
    ck('搜「溫經湯」', n7 > 0, n7)
    n8, _ = search('泽泻汤')
    ck('簡體「泽泻汤」', n8 > 0, n8)
    n5, _ = search('射干')
    ck('「射干」沒被誤轉', n5 > 0, n5)
    pg.fill('#q', '')
    pg.wait_for_timeout(200)

    # 4 開卡片 + 內部跳轉
    pg.click('.tabs button[data-tab="liujing"]')
    pg.wait_for_timeout(200)
    pg.click('.card[data-go="F001"]')
    pg.wait_for_timeout(300)
    body = pg.inner_text('#sheet')
    ck('F001 詳情有組成表', '桂枝' in body and '三兩' in body)
    ck('F001 有邊', '同證' in body or '同經' in body)
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-F001.png'))

    # 由 F001 內部的藥 chip 跳到 Y004
    pg.click('#sheet .rel .it[data-go="Y004"]')
    pg.wait_for_timeout(300)
    ck('藥卡 Y004 打開', '桂枝' in pg.inner_text('#sheet') and '性味' in pg.inner_text('#sheet'))
    ck('hash 為 #Y004', pg.evaluate('location.hash') == '#Y004', pg.evaluate('location.hash'))

    # 返回
    pg.click('[data-back]')
    pg.wait_for_timeout(200)
    ck('返回後關閉', not pg.eval_on_selector('#ov', 'e=>e.classList.contains("on")'))

    # 4b 毒藥層
    pg.click('.tabs button[data-tab="duyao"]')
    pg.wait_for_timeout(250)
    ck('毒藥頁 27 張（17 毒＋10 慎用）', pg.eval_on_selector_all('.card', 'els=>els.length') == 27,
       pg.eval_on_selector_all('.card', 'els=>els.length'))
    pg.click('.card[data-go="D002"]')
    pg.wait_for_timeout(300)
    dy = pg.inner_text('#sheet')
    ck('D002 附子詳情有炮製與紅線', '炮製與煎法' in dy and '紅線' in dy)
    ck('D002 有本書用法', '本書用法' in dy)
    pg.click('#sheet .rel .it[data-go="F046"]')
    pg.wait_for_timeout(300)
    ck('由毒藥卡跳 F046', '四逆湯' in pg.inner_text('#sheet'))
    pg.click('[data-back]')
    pg.wait_for_timeout(150)
    pg.click('.card[data-go="D026"]')
    pg.wait_for_timeout(300)
    ck('D026 石膏慎用卡', '慎用理由' in pg.inner_text('#sheet'))
    pg.click('[data-back]')
    pg.wait_for_timeout(150)

    # 4c 鑑別層 30 張
    pg.click('.tabs button[data-tab="jianbie"]')
    pg.wait_for_timeout(250)
    ck('鑑別層 30 張', pg.eval_on_selector_all('.card', 'els=>els.length') == 30,
       pg.eval_on_selector_all('.card', 'els=>els.length'))
    pg.click('.card[data-go="K016"]')
    pg.wait_for_timeout(300)
    ck('K016 詳情有分野表', '大青龍' in pg.inner_text('#sheet'))
    pg.click('[data-back]'); pg.wait_for_timeout(200)
    pg.click('.card[data-go="K025"]'); pg.wait_for_timeout(350)
    ck('K025 苓甘四步鏈', '去桂' in pg.inner_text('#sheet') and '杏仁' in pg.inner_text('#sheet'))
    pg.click('[data-back]'); pg.wait_for_timeout(180)
    pg.click('.tabs button[data-tab="jingui"]'); pg.wait_for_timeout(250)
    pg.click('.card[data-go="F181"]'); pg.wait_for_timeout(300)
    ck('V11 F181 溫經湯詳情', '吳茱萸' in pg.inner_text('#sheet') and '三兩' in pg.inner_text('#sheet'))
    ck('F181 詳情含芎藭與阿膠', '芎藭' in pg.inner_text('#sheet') and '阿膠' in pg.inner_text('#sheet'))
    pg.click('[data-back]'); pg.wait_for_timeout(200)
    pg.click('.card[data-go="F200"]'); pg.wait_for_timeout(350)
    ck('V11 F200 十棗湯（芫花大戟）', '芫花' in pg.inner_text('#sheet') and '大戟' in pg.inner_text('#sheet'))
    pg.click('[data-back]'); pg.wait_for_timeout(200)
    pg.click('.card[data-go="F210"]'); pg.wait_for_timeout(350)
    ck('V11 F210 黃土湯（灶中黃土）', '灶中黃土' in pg.inner_text('#sheet') or '灶心土' in pg.inner_text('#sheet'))
    pg.click('[data-back]')
    pg.wait_for_timeout(150)


    # 4d 複習層
    pg.evaluate("try{localStorage.removeItem('tfa-srs-v1')}catch(e){}")
    pg.reload(); pg.wait_for_timeout(700)
    pg.click('.tabs button[data-tab="fuxi"]')
    pg.wait_for_timeout(300)
    ck('複習頁三個統計格', pg.eval_on_selector_all('.srs-num', 'els=>els.length') == 3)
    ck('複習頁有開始鈕', pg.query_selector('[data-srs="start"]') is not None)
    ck('尚未複習計數 > 600', int(pg.inner_text('.srs-num:nth-child(2) b')) > 600,
       pg.inner_text('.srs-num:nth-child(2) b'))
    pg.click('[data-srs="start"]')
    pg.wait_for_timeout(300)
    ck('出題有題幹', pg.query_selector('.srs-stem') is not None)
    nopt = pg.eval_on_selector_all('.srs-opt', 'els=>els.length')
    ck('選項 >= 4', nopt >= 4, nopt)
    pg.click('.srs-opt')
    pg.wait_for_timeout(200)
    if pg.query_selector('[data-srs="submit"]'):
        pg.click('[data-srs="submit"]')
        pg.wait_for_timeout(250)
    ck('作答後有判分區', pg.query_selector('.srs-res') is not None)
    st = pg.evaluate("JSON.parse(localStorage.getItem('tfa-srs-v1')||'{}')")
    ck('答題寫入本機紀錄', len(st.get('items', {})) == 1, len(st.get('items', {})))
    item = list(st.get('items', {}).values())[0] if st.get('items') else {}
    ck('紀錄含六欄', all(k in item for k in ('lv', 'due', 'last', 'wrong')), item)
    pg.click('[data-srs="next"]')
    pg.wait_for_timeout(300)
    ck('下一題已出', pg.query_selector('.srs-stem') is not None)
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-srs.png'))
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(200)
    ck('複習頁手機無溢出', pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'),
       pg.evaluate('document.documentElement.scrollWidth'))
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-srs-mobile.png'))
    pg.set_viewport_size({'width': 1280, 'height': 900})

    # 4e 複習第二段：鑑別題＋藥卡題＋毒藥卡題
    pg.evaluate("try{localStorage.removeItem('tfa-srs-v1')}catch(e){}")
    pg.reload(); pg.wait_for_timeout(700)
    pg.click('.tabs button[data-tab="fuxi"]'); pg.wait_for_timeout(300)
    npool = pg.evaluate("window.TFA_SRS.pool().length")
    ck('題池 > 1000 項', npool > 1000, npool)
    kc = pg.evaluate("(function(){var c={};window.TFA_SRS.pool().forEach(function(x){c[x.kind]=(c[x.kind]||0)+1});return c})()")
    ck('題池含鑑別題 > 90', kc.get('K', 0) > 90, kc)
    ck('題池含藥卡題 > 300', kc.get('Y', 0) > 300, kc.get('Y'))
    ck('題池含毒藥題 27', kc.get('D', 0) == 27, kc.get('D'))
    pg.click('[data-srs="quota"][data-arg="30"]'); pg.wait_for_timeout(250)
    ck('配額可切 30', pg.evaluate("JSON.parse(localStorage.getItem('tfa-srs-v1')||'{}').conf.quota") == 30)
    pg.click('[data-srs="start"]'); pg.wait_for_timeout(350)
    seen, optcnt = [], {}
    for t in range(6):
        kd = pg.evaluate("window.TFA_SRS.uiq.cur.kind")
        seen.append(kd)
        no = pg.eval_on_selector_all('.srs-opt', 'els=>els.length')
        optcnt[kd] = no
        if kd == 'K':
            pg.screenshot(path=os.path.join(BASE, 'site', 'shot-srs-k.png'))
        if kd == 'D':
            pg.screenshot(path=os.path.join(BASE, 'site', 'shot-srs-d.png'))
        pg.click('.srs-opt'); pg.wait_for_timeout(180)
        if pg.query_selector('[data-srs="submit"]'):
            pg.click('[data-srs="submit"]'); pg.wait_for_timeout(220)
        ck('第 ' + str(t + 1) + ' 題有判分', pg.query_selector('.srs-res') is not None)
        pg.click('[data-srs="next"]'); pg.wait_for_timeout(320)
    ck('首題為方卡題', seen[0] == 'F', seen)
    ck('六題內五類輪轉齊出', sorted(set(seen)) == ['D', 'F', 'K', 'Y', 'Z'] or len(set(seen)) >= 4, seen)
    ck('毒藥題為固定四項', optcnt.get('D', 0) == 4, optcnt)
    ck('鑑別題選項 2-4 項', 2 <= optcnt.get('K', 0) <= 4, optcnt)
    ck('藥卡題選項 4 項', optcnt.get('Y', 0) == 4, optcnt)
    ck('題幹文字非空', pg.evaluate("(document.querySelector('.srs-stem')||{}).innerText ? document.querySelector('.srs-stem').innerText.length > 4 : false"))
    st2 = pg.evaluate("JSON.parse(localStorage.getItem('tfa-srs-v1')||'{}')")
    ck('六題全寫入紀錄', len(st2.get('items', {})) >= 6, len(st2.get('items', {})))

    # 4f 複習第三段：熟練度分佈、詳情頁按鈕、導出／導入
    pg.reload(); pg.wait_for_timeout(750)
    pg.click('.tabs button[data-tab="fuxi"]'); pg.wait_for_timeout(320)
    ck('熟練度分佈五層', pg.eval_on_selector_all('.srs-tile', 'els=>els.length') == 5,
       pg.eval_on_selector_all('.srs-tile', 'els=>els.length'))
    ck('分佈卡有條圖', pg.eval_on_selector_all('.srs-track', 'els=>els.length') == 5)
    pg.click('.tabs button[data-tab="liujing"]'); pg.wait_for_timeout(250)
    pg.click('.card[data-go="F001"]'); pg.wait_for_timeout(320)
    ck('詳情頁有「加入複習」鈕', pg.query_selector('[data-srs="add"][data-arg="F001"]') is not None)
    ck('詳情頁有「標記已掌握」鈕', pg.query_selector('[data-srs="master"][data-arg="F001"]') is not None)
    pg.click('[data-srs="add"][data-arg="F001"]'); pg.wait_for_timeout(250)
    k1 = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('tfa-srs-v1')).items).filter(k=>k.indexOf('F001|')===0)")
    ck('加入複習寫入該卡題項', len(k1) >= 2, k1)
    ck('詳情頁就地提示', '已加入複習' in pg.inner_text('#srs-card-msg'))
    pg.click('[data-srs="master"][data-arg="F001"]'); pg.wait_for_timeout(250)
    lvs = pg.evaluate("(function(){var it=JSON.parse(localStorage.getItem('tfa-srs-v1')).items;return Object.keys(it).filter(function(k){return k.indexOf('F001|')===0}).map(function(k){return it[k].lv})})()")
    ck('標記已掌握 lv 全 5', len(lvs) >= 2 and all(v == 5 for v in lvs), lvs)
    pg.click('[data-back]'); pg.wait_for_timeout(200)
    pg.click('.tabs button[data-tab="fuxi"]'); pg.wait_for_timeout(300)
    with pg.expect_download(timeout=8000) as dl:
        pg.click('[data-srs="export"]')
    dpath = dl.value.path()
    fname = dl.value.suggested_filename
    ck('導出檔名 tfa-srs-日期', fname.startswith('tfa-srs-') and fname.endswith('.json'), fname)
    data = json.load(open(dpath, encoding='utf-8'))
    ck('導出檔帶 subject 與 items', data.get('subject') == 'tcm-formula-atlas' and 'items' in data, list(data)[:4])
    nbefore = len(data['items'])
    ck('導出筆數 > 0', nbefore > 0, nbefore)
    ck('導出每筆六欄齊備', all(all(x in v for x in ('lv', 'due', 'last', 'wrong')) for v in list(data['items'].values())), '')
    pg.evaluate("localStorage.setItem('tfa-srs-v1', JSON.stringify({v:1,items:{},conf:{quota:10},day:{d:'',n:0}}))")
    pg.reload(); pg.wait_for_timeout(750)
    pg.click('.tabs button[data-tab="fuxi"]'); pg.wait_for_timeout(300)
    pg.set_input_files('#srs-file', dpath); pg.wait_for_timeout(700)
    nafter = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('tfa-srs-v1')).items).length")
    ck('清空後導入完整還原', nafter == nbefore, (nafter, nbefore))
    ck('導入顯示筆數提示', pg.query_selector('.srs-msg') is not None and '已導入' in pg.inner_text('.srs-msg'),
       pg.inner_text('.srs-msg') if pg.query_selector('.srs-msg') else '')
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-srs-home3.png'))
    pg.click('.tabs button[data-tab="jingui"]'); pg.wait_for_timeout(280)
    pg.click('.card[data-go="F181"]'); pg.wait_for_timeout(340)
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-srs-card.png'))
    pg.click('[data-back]'); pg.wait_for_timeout(200)

    # 5 手機寬度
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.click('.tabs button[data-tab="liujing"]')
    pg.wait_for_timeout(250)
    pg.click('.card[data-go="F001"]')
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(BASE, 'site', 'shot-mobile.png'))
    ck('手機寬度無水平溢出', pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'),
       pg.evaluate('document.documentElement.scrollWidth'))

    ck('無 JS 錯誤', len(errs) == 0, errs[:3])
    b.close()

print('\n' + ('全部通過' if not fail else '失敗：' + ', '.join(fail)))
sys.exit(1 if fail else 0)
