"""브라우저 테스트 준비: 빈 포트에 web 폴더를 띄우고 페이지를 연다."""
import functools
import http.server
import os
import threading
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parent.parent
# 코드가 입력칸을 잇고 나면 aria-busy를 뗀다
READY = "main:not([aria-busy])"
FONTS = "https://fonts.googleapis.com/**"
WEBKIT_CACHE = Path.home() / "Library/Caches/ms-playwright"
# ENGINE=webkit 이면 모든 테스트를 사파리 엔진으로 돌린다
ENGINE = os.environ.get("ENGINE", "chromium")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    received = []

    def do_GET(self):
        self.received.append(self.path)
        super().do_GET()

    def log_message(self, *args):
        pass


@pytest.fixture(scope="session")
def site():
    handler = functools.partial(QuietHandler, directory=str(WEB))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/"
    server.shutdown()


@pytest.fixture(scope="session")
def engines():
    """이름으로 브라우저를 띄운다. webkit은 사파리의 엔진이고, 받아 둔 것이 없으면 건너뛴다."""
    running = {}
    with sync_playwright() as playwright:
        def launch(name):
            if name not in running:
                runners = sorted(WEBKIT_CACHE.glob("webkit-*/pw_run.sh"))
                if name == "webkit" and not runners:
                    pytest.skip("webkit 없음")
                options = {"executable_path": str(runners[-1])} if name == "webkit" else {}
                running[name] = getattr(playwright, name).launch(**options)
            return running[name]

        yield launch
        for browser in running.values():
            browser.close()


@pytest.fixture
def browser(engines):
    return engines(ENGINE)


@pytest.fixture
def open_page(engines, site):
    """크기와 테마를 정해 연다. 테스트가 끝날 때 페이지 오류가 있었으면 실패한다."""
    opened, problems = [], []

    def open_with(width=1360, height=900, scheme="light", engine=ENGINE, at="", **options):
        page = engines(engine).new_page(viewport={"width": width, "height": height}, color_scheme=scheme, **options)
        page.on("pageerror", lambda error: problems.append(str(error)))
        page.on("console", lambda message: problems.append(message.text) if message.type == "error" else None)
        page.problems, page.requested = problems, []
        page.on("request", lambda request: page.requested.append(request.url))
        page.route(FONTS, lambda route: route.fulfill(content_type="text/css", body=""))
        page.goto(site + at)
        page.wait_for_selector(READY)
        opened.append(page)
        return page

    yield open_with
    for page in opened:
        page.close()
    assert problems == []


@pytest.fixture
def desk(open_page):
    return open_page()


@pytest.fixture
def phone(open_page):
    return open_page(360, 780)


@pytest.fixture(params=["chromium", "webkit"])
def each_desk(open_page, request):
    """크롬과 사파리가 다르게 굴 수 있는 동작을 볼 때."""
    return open_page(engine=request.param)
