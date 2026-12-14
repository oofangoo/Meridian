"""Run after npm run probes with npm start serving the local viewer."""
from pathlib import Path
from base64 import b64decode
from playwright.sync_api import sync_playwright
import os

root = Path(__file__).resolve().parents[1] / "docs" / "assets"

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
    page = browser.new_page()
    page.on("pageerror", lambda err: print("Browser error", err))
    page.goto("http://127.0.0.1:3000/bake.html")
    page.wait_for_selector("body[data-ready]", state="attached", timeout=120000)
    probes = [b64decode(page.evaluate("id => window.bake(id)", i)) for i in range(3)]
    browser.close()

if any(len(data) != 6 * 128 * 128 * 3 or len(set(data)) < 16 for data in probes):
    raise ValueError("A reflection capture failed. No probes written.")
for i, data in enumerate(probes):
    (root / f"glass-{i}.rgb").write_bytes(data)
