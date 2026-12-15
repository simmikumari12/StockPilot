"""Run against a disposable shared StockPilot demo. This test changes stock."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.getenv("STOCKPILOT_URL", "http://localhost:3000").rstrip("/") + "/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    manager = browser.new_page()
    phone = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    for page in (phone, manager):
        page.on("pageerror", lambda e: errors.append(str(e)))
    manager.goto(url + "restocking")
    expect(manager.locator("article").first).to_be_visible()
    phone.goto(url + "report/HVN-1001")
    phone.get_by_text("Use example report").click()
    phone.get_by_text("Review items").click()
    assert phone.locator('input[type=number]').evaluate_all('(es)=>es.map(e=>e.value)') == ['2','0','4']
    def snapshot():
        return manager.request.get(url+"api/demo").json()["data"]["state"]
    before = snapshot()
    phone.get_by_text("Submit inventory report").click()
    expect(phone.get_by_text("Report submitted", exact=True)).to_be_visible()
    card = manager.locator("article").first
    expect(card).to_contain_text("Bath Towels × 4", timeout=10000)
    state = snapshot()
    assert state["requests"][0]["id"] != before["requests"][0]["id"]
    items = state["reports"][0]["items"]
    assert [v["kind"] for v in items] == ["remaining","out","requested"]
    def counts(data):
        return [next(i["quantity"] for i in data["inventory"] if i["propertyId"]=="HVN-1001" and i["productId"]==v["productId"]) for v in items]
    towels = counts(before)[2]
    assert counts(state) == [2,0,towels]
    for action in ["Approve","Mark ordered","Mark in transit","Mark delivered"]:
        card.get_by_text(action, exact=True).click()
    expect(card).to_contain_text("Delivered")
    manager.wait_for_timeout(2500)
    assert counts(snapshot())[2] == towels+4
    for path in ["","properties","properties/HVN-1001","inventory","reports","forecasting","analytics","assistant","anomalies","suppliers","team","activity","settings","help"]:
        manager.goto(url + path)
        manager.wait_for_timeout(600)
        assert manager.locator("main").inner_text().strip(),path
        print(path or "Dashboard", "OK")
    assert not errors,errors
    browser.close()
