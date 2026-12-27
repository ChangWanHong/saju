"""화면 넘기기: 풀이, 과정, 통계를 한 번에 하나씩 보여준다."""
import pytest

from conftest import ENGINE
from helpers import SAMPLE, SAMPLE_LETTERS, VIEWS, fill, focused, letters, shown, solve, top_of, visit


def test_one_view_at_a_time(desk):
    solve(desk, *SAMPLE)
    for name in ("process", "stats", "reading"):
        visit(desk, name)
        assert (shown(desk), desk.evaluate("location.hash"), desk.evaluate("scrollY")) == ([name], f"#{name}", 0)
        current = desk.eval_on_selector_all('.bar nav a[aria-current="page"]', "all => all.map(one => one.hash)")
        assert current == [f"#{name}"]
        assert focused(desk) == f"{name}-title"


def test_back_button_returns_to_where_the_reader_was(desk):
    solve(desk, *SAMPLE)
    desk.evaluate("scrollTo({ top: 700, behavior: 'instant' })")
    visit(desk, "process")
    desk.go_back()
    desk.wait_for_selector("#view-reading:not([hidden])")
    assert abs(desk.evaluate("scrollY") - 700) <= 2
    desk.go_back()
    desk.wait_for_selector("#view-start:not([hidden])")
    assert (desk.input_value("#birth-date"), desk.input_value("#birth-time")) == ("1995.08.24", "15:30")


def test_birthday_can_be_changed(desk):
    solve(desk, *SAMPLE)
    assert desk.inner_text(".birth").strip() == "1995.08.24 15:30"
    desk.evaluate("scrollTo({ top: 700, behavior: 'instant' })")
    desk.click(".birth")
    desk.wait_for_selector("#view-start:not([hidden])")
    assert letters(desk) == SAMPLE_LETTERS
    solve(desk, "19950825", "1530")
    assert letters(desk, "#view-reading .head") not in ("", SAMPLE_LETTERS)
    assert desk.evaluate("scrollY") == 0


def test_new_birthday_starts_over(desk):
    """앞 사주에서 펼치고, 고르고, 닫은 것이 새 사주로 넘어오지 않는다."""
    solve(desk, *SAMPLE)
    desk.eval_on_selector_all(".why", "all => all.forEach(one => one.click())")
    visit(desk, "process")
    desk.click("#label-도화살")
    desk.click('#says .say[aria-pressed="true"]')
    assert (desk.inner_text("#label-panel h3"), desk.inner_text("#detail")) == ("도화살", "")
    desk.click(".birth")
    solve(desk, "19950825", "1530")
    assert desk.locator('.why[aria-expanded="true"]').count() == 0
    visit(desk, "process")
    assert desk.inner_text("#label-panel h3") != "도화살" and desk.inner_text("#detail h3") != ""


def test_new_reading_opens_at_the_top_even_by_the_forward_button(desk):
    solve(desk, *SAMPLE)
    desk.evaluate("scrollTo({ top: 700, behavior: 'instant' })")
    desk.go_back()
    desk.wait_for_selector("#view-start:not([hidden])")
    fill(desk, "19950825", "1530")
    desk.go_forward()
    desk.wait_for_selector("#view-reading:not([hidden])")
    assert desk.evaluate("scrollY") == 0


@pytest.mark.parametrize("name", VIEWS)
def test_link_to_a_result_starts_with_the_form(open_page, name):
    page = open_page(at=f"#{name}")
    assert (shown(page), page.evaluate("location.hash")) == (["start"], "#start")
    solve(page, *SAMPLE)
    assert shown(page) == ["reading"]
    page.go_back()
    page.wait_for_selector("#view-start:not([hidden])", timeout=3000)


def test_result_never_outlives_the_form(desk):
    solve(desk, *SAMPLE)
    desk.click(".birth")
    fill(desk, "1995")
    desk.go_back()
    desk.wait_for_timeout(200)
    assert shown(desk) == ["start"]


TITLE_IN_SIGHT = """id => {
  const { top, bottom } = document.getElementById(id).closest('.entry').querySelector('h3').getBoundingClientRect();
  return top >= document.querySelector('.bar').getBoundingClientRect().bottom && bottom < innerHeight;
}"""


@pytest.mark.parametrize("link, key", [("#relation-정재", "god:정재"), ("#strength-body [data-go] >> nth=0", "strength:-1"), ("#detail [data-go]", "strength:-1")])
def test_process_leads_to_the_detailed_reading_and_back(desk, link, key):
    solve(desk, *SAMPLE)
    visit(desk, "process")
    desk.locator(link).scroll_into_view_if_needed()
    before = desk.evaluate("scrollY")
    desk.click(link)
    assert (shown(desk), focused(desk)) == (["reading"], f"why-{key}")
    desk.wait_for_function(TITLE_IN_SIGHT, arg=f"why-{key}")
    desk.go_back()
    desk.wait_for_selector("#view-process:not([hidden])")
    assert abs(desk.evaluate("scrollY") - before) <= 2


def test_keyboard_goes_on_from_where_it_was(desk):
    """다녀온 뒤 탭 키를 누르면 화면 맨 위가 아니라 누르던 단추의 다음으로 간다."""
    solve(desk, *SAMPLE)
    visit(desk, "process")
    desk.focus("#formula-score")
    desk.keyboard.press("Enter")
    assert focused(desk) == "why-strength:-1"
    desk.go_back()
    desk.wait_for_selector("#view-process:not([hidden])")
    before = desk.evaluate("scrollY")
    assert focused(desk) == "formula-score"
    desk.keyboard.press("Shift+Tab")
    assert abs(desk.evaluate("scrollY") - before) < 700


def test_row_with_the_birthday_unfolds_for_the_keyboard(open_page):
    """좁은 화면에서는 내려가면 이름과 생일이 접힌다. 키보드가 거기 닿으면 읽던 자리를 두고 펼친다."""
    page = open_page(390, 800)
    solve(page, *SAMPLE)
    page.evaluate("scrollTo({ top: 1500, behavior: 'instant' })")
    assert top_of(page, ".bar .birth") < 0
    # 사파리는 옵션 키를 함께 눌러야 링크에도 간다
    page.keyboard.press("Alt+Shift+Tab" if ENGINE == "webkit" else "Shift+Tab")
    page.wait_for_timeout(300)
    assert focused(page) == "birth"
    assert top_of(page, ".bar .birth") >= 0 and abs(page.evaluate("scrollY") - 1500) < 100


@pytest.mark.parametrize("width", [320, 390, 1360])
def test_tabs_stay_in_reach(open_page, width):
    """길게 내려가도 탭은 화면 위에 남고, 글자는 한 줄이다."""
    page = open_page(width, 720)
    solve(page, *SAMPLE)
    page.evaluate("scrollTo({ top: 1500, behavior: 'instant' })")
    page.wait_for_timeout(100)
    boxes = page.eval_on_selector_all(".bar nav a", "links => links.map((link) => { const { left, right, top, bottom } = link.getBoundingClientRect(); return { left, right, top, bottom }; })")
    assert len(boxes) == 3 and all(box["top"] >= 0 and box["bottom"] <= 80 and box["bottom"] - box["top"] >= 44 for box in boxes)
    assert boxes[0]["left"] >= 0 and boxes[-1]["right"] <= width
    assert all(before["right"] <= after["left"] + 1 for before, after in zip(boxes, boxes[1:]))
