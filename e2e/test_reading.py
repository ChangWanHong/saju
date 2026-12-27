"""풀이: 자세한 말이 바로 보이고, 근거는 누르면 그 자리에서 펼쳐진다."""
import re

import pytest

from helpers import CROWDED, SAMPLE, SAMPLE_LETTERS, letters, solve, top_of

NOBLE = '[id="why-label:천을귀인"]'
NOBLE_SLOT = '[id="evidence-label:천을귀인"]'
TOLD = """entries => entries.map((entry) => {
  const [title, detail] = [entry.querySelector('h3'), entry.querySelector('p')];
  return { isSeen: title.offsetHeight > 0 && detail.offsetHeight > 0, length: detail.textContent.length, below: detail.getBoundingClientRect().top >= title.getBoundingClientRect().bottom };
})"""


@pytest.mark.parametrize("width", [360, 1360])
def test_every_reading_is_told_in_detail_without_pressing_anything(open_page, width):
    page = open_page(width, 800)
    solve(page, *CROWDED)
    told = page.eval_on_selector_all(".entry", TOLD)
    assert len(told) == 34  # 서른다섯 가운데 첫 풀이는 맨 위 큰 글이 맡는다
    assert all(one["isSeen"] and one["below"] and one["length"] >= 70 for one in told)
    assert page.locator(".topic h2").all_inner_texts() == ["성격", "일·돈·공부", "사람", "조심할 일", "10년 운"]


def test_headline_is_the_person(desk):
    solve(desk, *SAMPLE)
    assert letters(desk, "#view-reading .head") == SAMPLE_LETTERS
    assert desk.inner_text("#reading-title") == "촛불처럼 따뜻하고 섬세하지만, 속으로 애를 태운다"
    assert desk.locator(".head > div > p").inner_text().startswith("겉은 조용해도 속은 뜨겁다")
    assert "촛불" not in desk.inner_text(".topic >> nth=0")


@pytest.mark.parametrize("width", [360, 1360])
def test_closed_reading_has_no_numbers_or_marks(open_page, width):
    """닫힌 풀이에는 제목, 글, 근거의 이름뿐이다."""
    page = open_page(width, 800)
    solve(page, *SAMPLE)
    entry = page.locator(".entry", has=page.locator(NOBLE))
    assert entry.inner_text().strip().split("\n")[-1] == "천을귀인"
    assert not re.search(r"\d", page.inner_text("#view-reading .topic >> nth=2"))


@pytest.mark.parametrize("width", [390, 1360])
def test_evidence_opens_in_place(open_page, width):
    page = open_page(width, 800)
    solve(page, *SAMPLE)
    page.locator(NOBLE).scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    before = top_of(page, NOBLE)
    page.click(NOBLE)
    assert abs(top_of(page, NOBLE) - before) <= 2 and top_of(page, f"{NOBLE_SLOT} .evidence") > before
    evidence = page.inner_text(NOBLE_SLOT)
    assert "일간이 정(丁)이면 해(亥)·유(酉)를 찾는다" in evidence
    assert "100명 중 46명" in evidence
    assert "집안·초년, 배우자·중년" in evidence
    # 여덟 글자를 다 보여주되 근거 글자만 켠다
    assert (page.locator(f"{NOBLE_SLOT} .tile").count(), letters(page, NOBLE_SLOT)) == (8, "해정해")
    page.click(NOBLE)
    assert (page.get_attribute(NOBLE, "aria-expanded"), page.inner_text(NOBLE_SLOT)) == ("false", "")


def test_evidence_without_a_place_leaves_the_line_out(desk):
    solve(desk, *SAMPLE)
    desk.click('[id="why-stem:3"]')
    evidence = desk.inner_text('[id="evidence-stem:3"]')
    assert "일주의 천간이 ‘나’다" in evidence and "100명 중 10명" in evidence and "드러나는 곳" not in evidence


@pytest.mark.parametrize("width", [320, 700, 860, 1080])
def test_open_evidence_never_spills_sideways(open_page, width):
    page = open_page(width, 780)
    solve(page, *CROWDED)
    page.check("#gender-male")
    for topic in range(5):
        page.locator(".topic").nth(topic).locator(".why").first.click()
    assert page.locator(".evidence").count() == 5
    assert page.evaluate("document.documentElement.scrollWidth") <= width


def test_ten_year_luck_waits_for_man_or_woman(desk):
    solve(desk, *SAMPLE)
    luck = desk.locator(".topic", has=desk.locator("#gender-male"))
    assert luck.inner_text().split() == ["10년", "운", "남자", "여자"]
    desk.check("#gender-male")
    first = lambda: desk.locator(".decades li").first.inner_text()
    assert desk.locator(".decades li").count() == 8
    assert "5세" in first() and "계미" in first() and "책임과 압박" in first() and "때로 본다" in first()
    desk.click("#why-luck")
    assert "을해년은 음의 해라 남자는 월주 갑신에서 거꾸로" in desk.inner_text("#evidence-luck")
    # 사파리는 마우스로 누른 단추에 초점을 두지 않는다. 화살표로 바꾸면 어디서나 초점이 따라간다
    desk.focus("#gender-male")
    desk.keyboard.press("ArrowRight")
    assert "을유" in first()
    assert "여자는 월주 갑신에서 앞으로" in desk.inner_text("#evidence-luck")
    assert desk.evaluate("document.activeElement.id") == "gender-female"


def test_another_birthday_asks_again_for_man_or_woman(desk):
    solve(desk, *SAMPLE)
    desk.check("#gender-male")
    desk.click(".birth")
    solve(desk, *CROWDED)
    assert desk.locator(".decades").count() == 0 and not desk.is_checked("#gender-male")


def test_unknown_time_reads_six_letters(desk):
    solve(desk, SAMPLE[0])
    assert letters(desk, "#view-reading .head") == SAMPLE_LETTERS[:6]
    assert desk.get_attribute("#view-reading .head .board", "aria-label") == "여섯 글자 을해 갑신 정해"
    assert desk.inner_text(".birth").strip() == "1995.08.24 시각 모름"
    assert desk.locator('[id^="why-strength"]').count() == 0
    desk.check("#gender-male")
    desk.click("#why-luck")
    assert "시각을 몰라 낮 12시로" in desk.inner_text("#evidence-luck")
