"""Run against the static site using Playwright and a local Chromium executable."""
import json
import os
import time
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("GAME_URL")
if not URL:
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=root))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    URL = f"http://127.0.0.1:{server.server_port}"
KEY = "moneyClicker.v1"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"), args=["--no-sandbox"])
    for mobile in [False, True]:
        ctx = browser.new_context(viewport={"width": 390 if mobile else 1280, "height": 850}, has_touch=mobile)
        p = ctx.new_page()
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(URL)
        coin = p.get_by_role("button", name="Click coin to earn money")
        expect(coin).to_be_visible()
        for i in range(15):
            if mobile: coin.tap()
            elif i % 2: coin.press("Space")
            else: coin.click()
        p.get_by_role("button", name="Buy 1 · $15", exact=True).click()
        for name in ["Achievements", "Statistics", "Skins", "Prestige", "Settings"]:
            p.get_by_role("link", name=name, exact=True).click()
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        p.get_by_label("Reduce motion").check()
        p.get_by_role("button", name="Save now").click()
        with p.expect_download() as downloading:
            p.get_by_role("button", name="Export", exact=True).click()
        assert downloading.value.suggested_filename.endswith(".json")
        before = p.evaluate("(k)=>JSON.parse(localStorage[k])", KEY)
        assert before["owned"]["auto"] == 1 and before["life"]["clicks"] == "15"
        p.reload()
        expect(p.get_by_label("Reduce motion")).to_be_checked()
        second = ctx.new_page()
        second.goto(URL)
        expect(second.get_by_text("Waiting for active tab")).to_be_visible()
        p.close()
        expect(second.get_by_text("Local save active")).to_be_visible()
        second.get_by_role("link", name="Settings").click()
        second.on("dialog", lambda d: d.accept())
        second.locator("#file").set_input_files({"name":"save.json","mimeType":"application/json","buffer":json.dumps(before).encode()})
        expect(second.get_by_text("Save imported")).to_be_visible()
        second.evaluate("(k)=>localStorage.setItem(k,'corrupt')",KEY)
        second.reload()
        expect(second.get_by_text("Recovered progress from the last valid backup.")).to_be_visible()
        assert not errors, errors
        print("passed", "mobile touch" if mobile else "desktop mouse/keyboard", flush=True)
        ctx.close()
    # Exercise the presented confirmation flow and a real keyboard-only rare event.
    ctx = browser.new_context()
    p = ctx.new_page()
    p.goto(URL)
    p.locator("#coin").wait_for()
    raw = p.evaluate("""async () => {
      const { fresh, credit, buy, advance, milestones } = await import('/src/engine.mjs');
      const { tiers, UNIT } = await import('/src/catalog.mjs');
      const { encode } = await import('/src/save.mjs');
      const t=Date.now(),s=fresh(t);credit(s,'manual',1000000n*UNIT);buy(s,tiers[0],1);
      s.delay=0;advance(s,0,t,()=>.9999);milestones(s,t);return encode(s);
    }""")
    # Use a fresh browser origin with the saved pending reward before first load.
    ctx.close()
    ctx = browser.new_context()
    ctx.add_init_script("if (!localStorage.getItem('seeded')) {localStorage.setItem('seeded','1');localStorage.setItem('moneyClicker.v1',"+json.dumps(raw)+");}")
    p = ctx.new_page()
    p.goto(URL)
    p.get_by_role("button", name="Collect opportunity").press("Enter")
    expect(p.locator("#events")).to_contain_text("×200 MPC")
    p.get_by_role("link", name="Prestige", exact=True).click()
    p.once("dialog", lambda d: d.dismiss())
    p.get_by_role("button", name="Review prestige").click()
    expect(p.get_by_role("button", name="Review prestige")).to_be_enabled()
    p.once("dialog", lambda d: d.accept())
    p.get_by_role("button", name="Review prestige").click()
    expect(p.get_by_role("button", name="Review prestige")).to_be_disabled()
    p.locator('[data-action="perk-head"]').click()
    saved = p.evaluate("(k)=>JSON.parse(localStorage[k])",KEY)
    assert saved["resets"] == "1" and saved["cp"] == "0" and "midas" in saved["skins"]
    # Deterministic visibility boundary with a retained page; actual tab close and
    # lock contention are exercised separately in the desktop/mobile loops above.
    p.evaluate("""() => {Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));}""")
    departed = p.evaluate("(k)=>JSON.parse(localStorage[k])",KEY)
    assert departed["absence"]
    p.wait_for_timeout(1100)
    assert p.evaluate("(k)=>JSON.parse(localStorage[k]).revision",KEY)==departed["revision"]
    p.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));")
    expect(p.get_by_text("Local save active")).to_be_visible()
    returned = p.evaluate("(k)=>JSON.parse(localStorage[k])",KEY)
    assert int(returned["life"]["offlineMs"])>int(departed["life"]["offlineMs"])
    # Save error must preserve the previous snapshot and permit its export.
    p.get_by_role("link",name="Settings").click()
    old = p.evaluate("(k)=>localStorage[k]",KEY)
    p.evaluate("""() => {Storage.prototype.setItem=()=>{throw new DOMException('Storage full','QuotaExceededError')}}""")
    p.get_by_role("button",name="Save now").click()
    expect(p.get_by_role("heading",name="Save recovery")).to_be_visible()
    assert p.evaluate("(k)=>localStorage[k]",KEY)==old
    with p.expect_download():
        p.get_by_role("button",name="Export saved data").click()
    ctx.close()
    print("passed rare event, prestige, hidden income and quota recovery",flush=True)
    # Observe a real continuously visible game. Compare retained heap after GC.
    if seconds := int(os.getenv("SOAK_SECONDS", "0")):
        p = browser.new_page()
        p.goto(URL)
        p.locator("#coin").wait_for()
        cdp = p.context.new_cdp_session(p)
        for _ in range(15): p.locator("#coin").click()
        p.get_by_role("button",name="Buy 1 · $15",exact=True).click()
        for i in range(3):
            cdp.send("HeapProfiler.collectGarbage")
            print("soak",i*seconds//2,"s",cdp.send("Runtime.getHeapUsage")["usedSize"],"bytes",
                  p.evaluate("document.querySelectorAll('*').length"),"nodes",flush=True)
            if i<2: time.sleep(seconds/2)
        assert p.locator("#warning").inner_text()==""
    browser.close()
