"""페이지: 생일이 밖으로 나가지 않고, 어느 크기에서도 넘치지 않으며, 잘못되면 까닭을 말한다."""
import re

import pytest

from conftest import FONTS, READY, WEB, QuietHandler
from helpers import CROWDED, SAMPLE, VIEWS, contrast, letters, note, solve, visit


def test_birthday_never_leaves_the_page(desk, site):
    solve(desk, *SAMPLE)
    for name in VIEWS:
        visit(desk, name)
    visit(desk, "reading")
    desk.click("#view-reading .why >> nth=0")
    assert all(url.startswith((site, "https://fonts.googleapis.com/", "https://fonts.gstatic.com/", "data:")) for url in desk.requested)
    assert not any("1995" in url for url in desk.requested)
    assert "1995" not in desk.url
    assert desk.evaluate("localStorage.length + sessionStorage.length + document.cookie.length") == 0


def test_browser_refuses_to_send_even_when_asked(desk, site):
    sent = desk.evaluate("""async (site) => {
      const image = new Promise((done) => { const one = new Image(); one.onload = () => done('sent'); one.onerror = () => done('blocked'); one.src = `${site}?d=19950824`; });
      return [await fetch(`${site}?d=19950824`).then(() => 'sent', () => 'blocked'), await image];
    }""", site)
    assert sent == ["blocked", "blocked"]
    assert not any("1995" in path for path in QuietHandler.received)
    assert desk.problems and all("Content Security Policy" in problem for problem in desk.problems)
    desk.problems.clear()


@pytest.mark.parametrize("width", [320, 360, 700, 860, 1080])
def test_nothing_spills_sideways(open_page, width):
    page = open_page(width, 780)
    assert page.evaluate("document.documentElement.scrollWidth") <= width
    # 마지막은 지도의 오른쪽 끝에 놓이는 사주(계해년 을축월)다
    for birth in (SAMPLE, CROWDED, ("19840120", "1200")):
        if page.is_visible(".bar"):
            page.click(".birth")
        solve(page, *birth)
        for name in VIEWS:
            visit(page, name)
            page.eval_on_selector_all("details", "all => all.forEach(one => { one.open = true; })")
            assert page.evaluate("document.documentElement.scrollWidth") <= width, name


SMALL = """() => {
  const visible = (one) => one.offsetParent && !one.closest('.hidden, [aria-hidden="true"]');
  const small = [...document.querySelectorAll('main *, .bar *')].filter((one) => visible(one) && [...one.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()) && parseFloat(getComputedStyle(one).fontSize) < 13);
  const tight = [...document.querySelectorAll('button, .bar nav a, .birth, summary, .segments span')].filter((one) => visible(one) && one.getBoundingClientRect().height < 40);
  return [...small, ...tight].map((one) => `${one.className || one.tagName}: ${one.textContent.slice(0, 20)}`);
}"""


@pytest.mark.parametrize("width", [360, 1360])
def test_words_and_buttons_are_big_enough(open_page, width):
    page = open_page(width, 780)
    assert page.evaluate(SMALL) == []
    solve(page, *CROWDED)
    page.check("#gender-female")
    page.click("#view-reading .entry .why >> nth=0")
    for name in VIEWS:
        visit(page, name)
        page.eval_on_selector_all("details", "all => all.forEach(one => { one.open = true; })")
        assert page.evaluate(SMALL) == [], name


@pytest.mark.parametrize("scheme, forced, is_dark", [("dark", None, True), ("light", "dark", True), ("dark", "light", False)])
def test_theme_follows_the_device_unless_told_otherwise(open_page, scheme, forced, is_dark):
    page = open_page(scheme=scheme)
    solve(page, *SAMPLE)
    visit(page, "stats")
    if forced:
        page.evaluate("theme => { document.documentElement.dataset.theme = theme; }", forced)
        page.wait_for_timeout(300)
    channels = [int(n) for n in re.findall(r"\d+", page.evaluate("getComputedStyle(document.body).backgroundColor"))]
    assert (max(channels) < 60) == is_dark
    band, drawn = page.evaluate("""() => {
      const canvas = document.querySelector('.sky canvas');
      return [getComputedStyle(document.querySelector('.band')).backgroundColor, [...canvas.getContext('2d').getImageData(360, 360, 1, 1).data].slice(0, 3)];
    }""")
    assert [int(n) for n in re.findall(r"\d+", band)] == drawn


def test_same_theme_again_leaves_the_page_alone(desk):
    solve(desk, *SAMPLE)
    visit(desk, "process")
    kept = desk.evaluate("""async () => {
      const [loom, summary] = ['#loom', '#more-pillars summary'].map((one) => document.querySelector(one));
      const settle = () => new Promise((done) => { setTimeout(done, 100); });
      document.documentElement.dataset.theme = 'light';
      await settle();
      const isSame = loom.isConnected;
      summary.focus();
      document.documentElement.dataset.theme = 'dark';
      await settle();
      return [isSame, loom.isConnected, document.activeElement.textContent === summary.textContent];
    }""")
    assert kept == [True, False, True]


CLOTH_TONES = """() => {
  const { data } = document.querySelector('.weave canvas.front').getContext('2d').getImageData(0, 0, 720, 720);
  return new Set(Array.from({ length: data.length / 4 }, (_, i) => data.slice(i * 4, i * 4 + 3).join())).size;
}"""


@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_high_contrast_mode_keeps_what_the_colours_say(open_page, scheme):
    page = open_page(scheme=scheme, forced_colors="active")
    page.fill("#birth-date", SAMPLE[0])
    page.focus("#birth-date")
    assert page.eval_on_selector("#birth-date", "one => [getComputedStyle(one).outlineStyle, getComputedStyle(one).outlineWidth]") == ["solid", "3px"]
    assert contrast(page, ".tile.on", ".go") >= 4.5
    assert page.eval_on_selector(".go", "one => getComputedStyle(one).borderTopWidth") == "1px"
    solve(page, *SAMPLE)
    assert page.eval_on_selector(".bar [aria-current]", "one => getComputedStyle(one).textDecorationLine") == "underline"
    page.click('[id="why-label:형"]')
    assert contrast(page, ".head .tile.on", ".evidence .tile.on", ".evidence .rule") >= 4.5
    visit(page, "process")
    assert contrast(page, ".say.lit span", ".letter.lit b", '.label[aria-pressed="true"] span', ".cycle .stop", ".score .met") >= 4.5
    visit(page, "stats")
    assert page.evaluate(CLOTH_TONES) > 5
    assert contrast(page, "#mixture-title") >= 4.5
    assert page.eval_on_selector("#compare", "one => getComputedStyle(one).borderTopWidth") == "1px"


def test_browser_that_cannot_pick_colours_by_theme_gets_the_light_ones(browser, site):
    """light-dark()를 모르는 브라우저(iOS 17.4 이하)를 흉내 낸다. 색이 없으면 천이 통째로 검다."""
    tokens = (WEB / "styles/tokens.css").read_text().replace("light-dark(", "not-known-yet(")
    page = browser.new_page(viewport={"width": 1360, "height": 900}, color_scheme="dark")
    page.route(FONTS, lambda route: route.fulfill(content_type="text/css", body=""))
    page.route("**/styles/tokens.css", lambda route: route.fulfill(content_type="text/css", body=tokens))
    page.goto(site)
    page.wait_for_selector(READY)
    assert page.evaluate("getComputedStyle(document.querySelector('.go')).backgroundColor") == "rgb(35, 64, 192)"
    assert page.evaluate("getComputedStyle(document.documentElement).colorScheme") == "light"
    solve(page, *SAMPLE)
    visit(page, "stats")
    assert page.evaluate(CLOTH_TONES) > 5
    page.close()


TOLD = "id => document.getElementById(id).textContent !== ''"


def test_opening_the_file_directly_explains_what_to_do(browser):
    page = browser.new_page()
    page.goto((WEB / "index.html").as_uri())
    page.wait_for_function(TOLD, arg="form-note", timeout=5000)
    assert "npm start" in note(page)
    page.close()


@pytest.mark.parametrize("missing", ["**/src/main.js", "**/src/engine/census.js"])
def test_missing_code_is_told(browser, site, missing):
    page = browser.new_page()
    page.route(missing, lambda route: route.abort())
    page.goto(site)
    page.wait_for_function(TOLD, arg="form-note", timeout=5000)
    assert "새로고침" in note(page)
    page.close()


def test_browser_too_old_to_read_the_code_is_told_so(browser, site):
    page = browser.new_page()
    page.route("**/src/ui/parts.js", lambda route: route.fulfill(content_type="text/javascript", body="export const 새 문법;"))
    page.goto(site)
    page.wait_for_function(TOLD, arg="form-note", timeout=5000)
    assert "최신 버전" in note(page)
    page.close()


def test_failed_drawing_is_told_instead_of_an_empty_page(browser, site):
    page = browser.new_page()
    page.add_init_script("delete Object.fromEntries;")
    page.goto(site)
    page.wait_for_selector(READY)
    solve(page, *SAMPLE)
    assert "새로고침" in page.inner_text("#trouble")
    page.close()


def test_page_works_while_the_font_never_arrives(browser, site):
    page, unanswered = browser.new_page(), []
    page.route(FONTS, lambda route: unanswered.append(route))
    page.goto(site, wait_until="commit")
    page.wait_for_selector(READY, timeout=5000)
    solve(page, *SAMPLE)
    assert unanswered and len(letters(page, "#view-reading .head")) == 8
    page.close()
