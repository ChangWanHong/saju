"""과정: 구간마다 답이 나오고, 풀이와 글자가 양쪽으로 이어진다."""
import re

import pytest

from helpers import CROWDED, SAMPLE, SAMPLE_LETTERS, contrast, focused, lit, shown, solve, top_of, visit


def explain(page, date, time=None):
    solve(page, date, time)
    visit(page, "process")


def board(page):
    return page.eval_on_selector_all("#letters .letter:enabled b", "all => all.map(one => one.textContent).join('')")


def test_every_step_has_its_answer(desk):
    explain(desk, *SAMPLE)
    assert desk.locator("#view-process h2").all_inner_texts() == ["여덟 글자", "글자와 풀이", "십성과 오행", "신살과 합·충", "강약"]
    assert "(1995 − 4) ÷ 60 = 33 … 11" in desk.inner_text("#pillars-body")
    assert (board(desk), desk.locator("#says .say").count()) == (SAMPLE_LETTERS, 14)
    assert desk.locator("#relations-body .god.on").count() == 5
    assert (desk.locator("[data-label]").count(), desk.locator(".label.on").count()) == (33, 5)
    assert desk.locator("#strength-body .verdict").all_inner_texts() == ["신약", "신약", "신약"]


def test_steps_are_shown_without_explaining_themselves(desk):
    """설명은 접어 둔다. 펼치지 않으면 표와 식과 이름뿐이다."""
    explain(desk, *CROWDED)
    for body in ("pillars", "relations", "labels", "strength"):
        told = desk.eval_on_selector_all(f"#{body}-body p", "all => all.filter(one => one.offsetHeight > 0 && !one.closest('#label-panel')).map(one => one.textContent)")
        assert all(len(one) <= 40 for one in told), (body, told)
        assert desk.locator(f"#{body}-body details").count() == 1
        assert desk.locator(f"#{body}-body details[open]").count() == 0
    desk.click("#more-pillars summary")
    assert "새해는 설날이 아니라 입춘" in desk.inner_text("#more-pillars")


def test_reading_shows_its_letters_and_letters_show_their_readings(desk):
    explain(desk, *SAMPLE)
    desk.click('[id="say-label:천을귀인"]')
    assert lit(desk) == ["b0", "s2", "b2"]
    assert desk.locator("#threads .lit path").count() == 3
    detail = desk.inner_text("#detail")
    assert "일간이 정(丁)이면 해(亥)·유(酉)를 찾는다" in detail and "100명 중" in detail
    desk.keyboard.press("Escape")
    assert (lit(desk), desk.inner_text("#detail")) == ([], "")
    desk.click("#letter-b1")
    count = desk.locator("#detail .from-letter button").count()
    assert desk.locator("#says .say.lit").count() == count > 1
    desk.click("#detail .from-letter button >> nth=0")
    assert desk.locator("#says .say.lit").count() == 1
    assert focused(desk) == desk.locator("#says .say.lit").get_attribute("id")


@pytest.mark.parametrize("width", [360, 1080, 1360])
@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_what_was_pressed_stays_readable(open_page, width, scheme):
    """누른 뒤에도 손가락이나 마우스는 그 위에 있다."""
    page = open_page(width, 780, scheme)
    solve(page, *SAMPLE)
    page.click('[id="why-label:형"]')
    assert contrast(page, '[id="why-label:형"]', '[id="evidence-label:형"] .tile.on', '[id="evidence-label:형"] .rule') >= 4.5
    visit(page, "process")
    buttons = [("#letter-s0", ("b", "span")), ("#letter-s2", ("b", "span")), ("#label-겁살", ("span",))]
    for pressed, inside in buttons + ([('[id="say-label:형"]', ("span",))] if width >= 860 else []):
        page.click(pressed)
        assert contrast(page, *(f"{pressed} {part}" for part in inside)) >= 4.5, pressed


def test_escape_closes_only_evidence_that_is_in_sight(open_page):
    page = open_page(390, 800)
    explain(page, *SAMPLE)
    page.click("#letter-b1")
    page.evaluate("document.getElementById('strength-body').scrollIntoView({ behavior: 'instant' })")
    before = page.evaluate("scrollY")
    page.keyboard.press("Escape")
    assert (lit(page), page.evaluate("scrollY")) == (["b1"], before)
    page.focus("#detail .from-letter button >> nth=0")
    page.wait_for_timeout(500)
    page.keyboard.press("Escape")
    assert (lit(page), focused(page)) == ([], "letter-b1")


def test_unpicked_reading_stays_unpicked(desk):
    explain(desk, *SAMPLE)
    desk.click('#says .say[aria-pressed="true"]')
    assert lit(desk) == []
    desk.click("#more-labels summary")
    desk.check("#labels-base-year")
    assert (lit(desk), desk.inner_text("#detail")) == ([], "")


def test_letter_leads_to_the_detailed_reading_on_a_phone(phone):
    """좁은 화면에는 풀이 목록이 없다. 글자를 누르면 거기서 나온 풀이가 바로 아래에 나오고, 그것을 누르면 풀이로 간다."""
    explain(phone, *SAMPLE)
    assert not phone.is_visible("#says")
    # 누르기 전에는 가장 흔한 풀이와 그 근거 글자를 보기로 보여준다
    assert (lit(phone), phone.inner_text("#detail h3")) == (["b0", "b1", "b2", "s3", "b3"], "주변에 맞추고 영향을 많이 받는다")
    phone.click("#letter-b1")
    assert top_of(phone, "#detail") > top_of(phone, "#letter-b1")
    phone.click('#detail [data-fact="god:정재"]')
    assert (shown(phone), focused(phone)) == (["reading"], "why-god:정재")


def test_label_shows_the_row_that_was_looked_up(desk):
    explain(desk, *SAMPLE)
    assert desk.inner_text("#label-panel h3") == "형"
    desk.click("#label-천을귀인")
    assert re.sub(r"\s+", " ", desk.inner_text("#label-panel .used")).startswith("정 해·유")
    desk.click("#label-태극귀인")
    assert "이 사주에는 없음" in desk.inner_text("#label-panel")


def test_only_one_rule_is_open_after_the_screen_turns(open_page):
    page = open_page(1180, 820)
    explain(page, *SAMPLE)
    page.click("#label-천을귀인")
    page.set_viewport_size({"width": 820, "height": 1180})
    page.click("#label-도화살")
    assert page.locator(".label-panel h3").all_inner_texts() == ["도화살"]


def test_evidence_moves_when_the_screen_turns(open_page):
    page = open_page(1180, 820)
    explain(page, *SAMPLE)
    page.click('[id="say-label:형"]')
    for width, height, place in ((820, 1180, "under-slot"), (1180, 820, "side-slot")):
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_function("place => document.getElementById('detail').parentElement.id === place", arg=place)
        assert (lit(page), page.inner_text("#detail h3")) == (["b0", "b2"], "다툼이나 수술, 소송을 조심해야 한다")
    assert page.locator("#threads .lit path").count() == 2


def turn(page, width, height):
    """화면을 돌리고, 근거가 새 자리로 옮겨 갈 때까지 기다린다."""
    page.set_viewport_size({"width": width, "height": height})
    page.wait_for_function("place => document.getElementById('detail').parentElement.id === place", arg="side-slot" if width >= 860 else "under-slot")


def test_keyboard_focus_survives_the_screen_turning(open_page):
    page = open_page(1180, 820)
    explain(page, *SAMPLE)
    page.click("#letter-b1")
    page.focus('[id="from-god:정재"]')
    for size in ((820, 1180), (1180, 820)):
        turn(page, *size)
        assert focused(page) == "from-god:정재", size
    # 풀이 목록은 좁은 화면에서 사라진다. 그 풀이의 첫 근거 글자로 초점을 옮긴다
    page.click('[id="say-god:정재"]')
    page.focus('[id="say-god:정재"]')
    turn(page, 820, 1180)
    assert focused(page) == "letter-s2"
    page.focus("#detail [data-go]")
    page.keyboard.press("Escape")
    assert (lit(page), focused(page)) == ([], "letter-s2")


@pytest.mark.parametrize("width, height", [(1280, 720), (1366, 768), (1024, 768)])
def test_whole_evidence_can_be_seen_on_a_laptop_screen(open_page, width, height):
    """근거는 풀이 목록 옆에 붙어 따라온다. 화면보다 길면 목록이 끝날 때까지 뒷부분을 볼 수 없다."""
    page = open_page(width, height)
    explain(page, *CROWDED)
    page.click("#says .say >> nth=20")
    page.wait_for_timeout(500)
    last = page.locator("#detail .share").bounding_box()
    assert last["y"] + last["height"] <= height and page.locator("#detail h3").bounding_box()["y"] >= 56


def test_criteria_change_the_rules_and_the_statistics(each_desk):
    explain(each_desk, *SAMPLE)
    each_desk.click("#more-labels summary")
    each_desk.locator("#labels-scope-narrow").scroll_into_view_if_needed()
    each_desk.wait_for_timeout(500)
    before = top_of(each_desk, "#labels-scope-narrow")
    each_desk.click('label[for="labels-scope-narrow"]')
    assert abs(top_of(each_desk, "#labels-scope-narrow") - before) <= 2
    assert each_desk.locator("[data-label]").count() < 33
    each_desk.click('label[for="labels-pairs-adjacent"]')
    visit(each_desk, "stats")
    assert "83.0%" in each_desk.inner_text("#mixture-title")


def test_label_rule_follows_the_criteria(desk):
    explain(desk, *SAMPLE)
    desk.click("#label-겁살")
    assert "연지" in desk.inner_text("#label-panel")
    desk.click("#more-labels summary")
    desk.check("#labels-base-year")
    assert desk.get_attribute("#label-겁살", "aria-pressed") == "true"


def test_open_details_survive_another_birthday(desk):
    explain(desk, *SAMPLE)
    desk.click("#more-pillars summary")
    desk.click(".birth")
    explain(desk, "19950825", "1530")
    assert desk.eval_on_selector("#more-pillars", "details => details.open")


def test_unknown_time_tries_twelve_hours(desk):
    explain(desk, SAMPLE[0])
    assert len(board(desk)) == 6
    rows = desk.locator("#strength-body .byhour li").all_inner_texts()
    assert len(rows) == 3
    assert all(sum(int(n) for n in re.findall(r"(\d+)번", row)) == 12 for row in rows)


def test_works_with_keyboard_only(desk):
    explain(desk, *SAMPLE)
    desk.focus('[id="say-label:형"]')
    desk.keyboard.press("Enter")
    assert lit(desk) == ["b0", "b2"]
    assert desk.get_attribute('[id="say-label:형"]', "aria-pressed") == "true"
