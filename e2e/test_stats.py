"""통계: 내 자리를 보여주고, 아무 사주와 비교하고, 같은 말을 얼마나 많이 듣는지 센다."""
import re

import pytest

from helpers import CROWDED, SAMPLE, focused, shown, solve, visit

# 확대경 옆의 말은 눈으로만 보인다. 같은 말을 낭독기에 따로 준다
STATUS = "#cloth-voice"


def count(page, date, time=None):
    solve(page, date, time)
    visit(page, "stats")


def shared(page):
    return int(re.search(r"14개 중 (\d+)개 같음", page.text_content(STATUS)).group(1))


def test_headings_are_the_findings(desk):
    count(desk, *SAMPLE)
    headings = [text.replace("\u00a0", " ") for text in desk.locator("#view-stats h2").all_inner_texts()]
    assert re.fullmatch(r"아무 사주나 골라도 풀이 14개 중 평균 5\.\d개가 같다", headings[0])
    assert headings[1] == "얼마나 흔한 풀이인가"
    assert re.sub(r"\s+", " ", headings[2]) == "99.0%가 좋은 말과 안 좋은 말을 함께 듣는다"
    assert re.fullmatch(r"좋은 말 평균 \d\.\d개, 안 좋은 말 평균 \d\.\d개", headings[3])
    assert headings[4] == "‘하는 일이 막히거나 손해를 본다’는 말은 94.9%가 듣는다"
    assert desk.locator("#view-stats details[open]").count() == 0


def test_my_place_is_marked(desk):
    count(desk, *SAMPLE)
    assert desk.text_content(".tag") == "을해 갑신 정해 무신이 사주"
    # 을해년(11) 갑신월(인월부터 여섯째), 정해일(23) 신시(8)
    place = desk.eval_on_selector("#weave", "one => [one.style.getPropertyValue('--me-x'), one.style.getPropertyValue('--me-y')]")
    assert [round(float(value[:-1]), 3) for value in place] == [round((138.5 / 720) * 100, 3), round((284.5 / 720) * 100, 3)]


def test_common_readings_come_first(desk):
    count(desk, *SAMPLE)
    rows = desk.locator("#common-body li").all_inner_texts()
    shares = [float(re.search(r"([\d.]+)%", row).group(1)) for row in rows]
    assert len(rows) == 14 and shares == sorted(shares, reverse=True) and shares[0] == 67.9
    desk.click("#common-body li button >> nth=0")
    assert (shown(desk), focused(desk)) == (["reading"], "why-strength:-1")


def test_compare_with_a_random_chart_and_come_back(desk):
    count(desk, *SAMPLE)
    assert desk.text_content(STATUS) == ""
    desk.press("#compare", "Enter")
    assert desk.locator("#common-body .also").count() == shared(desk)
    assert desk.inner_text(".tag span") == f"14개 중 {shared(desk)}개 같음"
    assert focused(desk) == "compare"
    desk.press('[data-action="home"]', "Enter")
    assert desk.text_content(STATUS) == "" and desk.locator(".also").count() == 0
    assert focused(desk) == "compare"


@pytest.mark.parametrize("width", [320, 390, 860, 1080, 1360])
def test_compare_button_stays_under_the_finger(open_page, width):
    page = open_page(width, 780)
    count(page, *CROWDED)
    page.locator("#compare").scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    before = page.locator("#compare").bounding_box()
    for _ in range(2):
        page.mouse.click(before["x"] + before["width"] / 2, before["y"] + before["height"] / 2)
        assert page.is_visible('[data-action="home"]')
        assert page.locator("#compare").bounding_box() == pytest.approx(before, abs=1)


@pytest.mark.parametrize("width", [320, 1080, 1360])
def test_colour_key_fits_even_with_many_sentences(open_page, width):
    page = open_page(width, 780)
    count(page, *CROWDED)
    assert page.locator(".ramp b").count() == 36
    ramp, room = (page.locator(one).bounding_box() for one in (".ramp", "#cloth"))
    assert ramp["x"] >= room["x"] - 1 and ramp["x"] + ramp["width"] <= room["x"] + room["width"] + 1


def test_pointing_reads_the_spot_and_clicking_picks_it(desk):
    count(desk, *SAMPLE)
    desk.hover("#weave", position={"x": 450, "y": 100})
    name = desk.inner_text(".tag b")
    assert name != "을해 갑신 정해 무신"
    desk.click("#weave", position={"x": 450, "y": 100})
    assert desk.text_content(STATUS).startswith(name)
    assert desk.locator("#common-body .also").count() == shared(desk)


def test_map_can_be_walked_with_the_keyboard(desk):
    count(desk, *SAMPLE)
    desk.focus("#weave")
    desk.keyboard.press("ArrowDown")
    assert desk.inner_text(".tag b") == "을해 갑신 정해 기유"
    assert re.fullmatch(r"을해 갑신 정해 기유, 14개 중 \d+개 같음", desk.text_content(STATUS))
    desk.keyboard.press("Shift+ArrowRight")
    desk.keyboard.press("Enter")
    assert desk.text_content(STATUS).startswith("병자 병신 정해 기유")
    assert desk.is_visible('[data-action="home"]')


def test_map_leaves_browser_shortcuts_alone(desk):
    count(desk, *SAMPLE)
    took = desk.evaluate("""() => ['', 'altKey', 'metaKey', 'ctrlKey'].map((held) =>
      !document.getElementById('weave').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true, [held]: true })))""")
    assert took == [True, False, False, False]


def test_unknown_time_moves_a_day_at_a_time(desk):
    count(desk, SAMPLE[0])
    assert "43,200개" in desk.get_attribute("#weave", "aria-label")
    desk.focus("#weave")
    desk.keyboard.press("ArrowDown")
    assert desk.inner_text(".tag b") == "을해 갑신 무자"


def test_this_chart_is_marked_in_the_histograms(desk):
    count(desk, *SAMPLE)
    assert desk.locator(".histogram .mine").count() == 2
    assert desk.locator(".histogram figcaption span").all_inner_texts() == ["이 사주는 2개", "이 사주는 3개"]
