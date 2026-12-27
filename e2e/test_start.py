"""첫 화면: 태어난 때만 묻는다. 적는 대로 여덟 글자가 채워지고, 틀리면 까닭을 말한다."""
import pytest

from conftest import FONTS, READY
from helpers import SAMPLE, SAMPLE_LETTERS, contrast, fill, focused, letters, note, shown, solve, visit

WORDS = """() => {
  const walker = document.createTreeWalker(document.getElementById('view-start'), NodeFilter.SHOW_TEXT);
  const words = [];
  while (walker.nextNode()) {
    const { parentElement: parent, textContent } = walker.currentNode;
    if (textContent.trim() && parent.offsetParent && !parent.closest('.board, .hidden')) words.push(textContent.trim());
  }
  return words;
}"""


@pytest.mark.parametrize("width, height", [(320, 640), (390, 760), (1360, 800)])
def test_start_screen_has_the_form_and_nothing_else(open_page, width, height):
    """부제도 안내문도 없다. 스크롤하지 않아도 단추까지 보인다."""
    page = open_page(width, height)
    assert page.evaluate(WORDS) == ["사주풀이", "생년월일", "태어난 시각", "양력", "음력", "시각 모름", "풀이 보기"]
    assert shown(page) == ["start"] and not page.is_visible(".bar")
    assert page.evaluate("document.documentElement.scrollHeight") <= height


def test_letters_fill_in_while_typing(desk):
    assert (letters(desk), desk.get_attribute("#board", "aria-label")) == ("", "여덟 글자")
    desk.fill("#birth-date", SAMPLE[0])
    assert letters(desk) == SAMPLE_LETTERS[:6]
    desk.fill("#birth-time", SAMPLE[1])
    assert (letters(desk), desk.get_attribute("#board", "aria-label")) == (SAMPLE_LETTERS, "여덟 글자 을해 갑신 정해 무신")
    desk.fill("#birth-date", "1995")
    assert letters(desk) == ""


def test_faint_letters_belong_to_the_faint_date(desk):
    """빈 판의 흐린 글자는 입력칸의 흐린 보기를 푼 것이다."""
    faint = lambda: desk.eval_on_selector_all("#board .tile", "all => all.map(one => one.textContent).join('')")
    assert [desk.get_attribute(one, "placeholder") for one in ("#birth-date", "#birth-time")] == list(SAMPLE)
    assert faint() == SAMPLE_LETTERS
    desk.check("#time-unknown")
    assert faint() == SAMPLE_LETTERS[:6]


@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_faint_date_can_still_be_read(open_page, scheme):
    """적는 법을 알려 주는 것은 이 흐린 보기뿐이다."""
    page = open_page(scheme=scheme)
    assert contrast(page, "#birth-date::placeholder", "#birth-time::placeholder") >= 4.5


def test_letters_on_the_start_screen_are_not_buttons(desk):
    desk.click("#board .tile >> nth=0")
    solve(desk, *SAMPLE)
    visit(desk, "process")
    assert desk.inner_text("#detail h3") == "주변에 맞추고 영향을 많이 받는다"


@pytest.mark.parametrize("sandbox", ["allow-scripts allow-same-origin", "allow-scripts allow-same-origin allow-forms"])
@pytest.mark.parametrize("by_key", [False, True])
def test_button_and_enter_work_inside_a_frame(browser, site, sandbox, by_key):
    """claude.ai는 페이지를 틀 안에 띄운다. 양식을 보내지 못하게 막은 틀에서는 submit 이벤트가 오지 않는다."""
    page = browser.new_page()
    page.route(FONTS, lambda route: route.fulfill(content_type="text/css", body=""))
    page.route(f"{site}outside", lambda route: route.fulfill(content_type="text/html", body=f'<iframe sandbox="{sandbox}" src="/" width="1200" height="800"></iframe>'))
    page.goto(f"{site}outside")
    frame = page.frame_locator("iframe")
    frame.locator(READY).wait_for()
    frame.locator("#birth-date").fill(SAMPLE[0])
    frame.locator("#birth-time").fill(SAMPLE[1])
    if by_key:
        frame.locator("#birth-time").press("Enter")
    else:
        frame.locator(".go").click()
    frame.locator("#reading-title").wait_for(timeout=3000)
    page.close()


def test_coming_back_to_the_window_keeps_the_half_typed_date(desk):
    """다른 창에 다녀오면 칸에 초점이 다시 온다. 덜 적은 숫자를 골라 두면 이어 적을 때 지워진다."""
    desk.click("#birth-date")
    desk.keyboard.type("1995")
    desk.evaluate("document.getElementById('birth-date').dispatchEvent(new FocusEvent('focus'))")
    desk.wait_for_timeout(50)
    desk.keyboard.type("0824")
    assert desk.input_value("#birth-date") == "19950824"


def test_typing_into_the_boxes(each_desk):
    each_desk.click("#birth-date")
    each_desk.keyboard.type("19950824")
    each_desk.click("#birth-time")
    each_desk.keyboard.type("1530")
    each_desk.keyboard.press("Tab")
    assert (each_desk.input_value("#birth-date"), each_desk.input_value("#birth-time")) == ("1995.08.24", "15:30")
    assert letters(each_desk) == SAMPLE_LETTERS


def test_button_asks_for_what_is_missing(desk):
    desk.click(".go")
    assert focused(desk) == "birth-date" and "생년월일" in note(desk)
    desk.keyboard.type("1995")
    assert note(desk) == ""
    fill(desk, SAMPLE[0])
    desk.click(".go")
    assert focused(desk) == "birth-time" and "시각 모름" in note(desk)
    assert (shown(desk), desk.input_value("#birth-time")) == (["start"], "")
    desk.check("#time-unknown")
    assert note(desk) == "" and desk.is_disabled("#birth-time")
    desk.click(".go")
    assert shown(desk) == ["reading"]


def test_dots_and_colons_are_fine_and_enter_leads_to_the_reading(desk):
    fill(desk, "1995-8-24", "15시 30분")
    desk.press("#birth-time", "Enter")
    assert (desk.input_value("#birth-date"), desk.input_value("#birth-time")) == ("1995.08.24", "15:30")
    assert letters(desk, "#view-reading .head") == SAMPLE_LETTERS
    assert focused(desk) == "reading-title"


def test_lunar_and_leap_month(desk):
    desk.check("#calendar-lunar")
    fill(desk, "20230210", "1200")
    plain = letters(desk)
    assert desk.is_visible("#leap-field")
    desk.check("#leap")
    assert len(letters(desk)) == 8 and letters(desk) != plain
    desk.click(".go")
    assert "음력 2023.02.10 윤달" in desk.inner_text(".birth")
    visit(desk, "process")
    assert "음력 2023.02.10 윤달 = 양력 2023.03.31" in desk.inner_text("#pillars-body")
    desk.click(".birth")
    fill(desk, "20240210")
    assert not desk.is_visible("#leap-field")


@pytest.mark.parametrize("date, time, field, words", [
    ("19950231", "1530", "#birth-date", "2월"),
    ("18991231", "1530", "#birth-date", "1912"),
    ("19950824", "2530", "#birth-time", "0~23"),
])
def test_wrong_value_is_told_at_once(desk, date, time, field, words):
    fill(desk, date, time)
    assert words in note(desk)
    assert desk.get_attribute(field, "aria-invalid") == "true"
    # 까닭은 틀린 칸에만 딸려 있다
    assert desk.eval_on_selector_all("[aria-describedby]", "all => all.map(one => `#${one.id}`)") == [field]
    desk.click(".go")
    assert (focused(desk), shown(desk)) == (field[1:], ["start"])
    fill(desk, *SAMPLE)
    assert note(desk) == "" and desk.get_attribute(field, "aria-invalid") == "false"


def test_half_typed_value_is_not_an_error(desk):
    fill(desk, "950824")
    assert note(desk) == "" and desk.get_attribute("#birth-date", "aria-invalid") == "false"
    desk.click(".go")
    assert "숫자 여덟 자리" in note(desk) and desk.get_attribute("#birth-date", "aria-invalid") == "true"
    fill(desk, "19950824", "930")
    assert note(desk) == ""
    desk.click(".go")
    assert "숫자 네 자리" in note(desk) and "0930" in note(desk)


def test_pasting_tidies_right_away(desk):
    desk.evaluate("""() => {
      const input = document.getElementById('birth-date');
      input.value = '1995년 8월 24일';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
    }""")
    assert desk.input_value("#birth-date") == "1995.08.24"


def test_what_was_typed_before_the_code_arrived_is_kept(browser, site):
    page, held = browser.new_page(), []
    page.route(FONTS, lambda route: route.fulfill(content_type="text/css", body=""))
    page.route("**/src/engine/birth.js", lambda route: held.append(route))
    page.goto(site, wait_until="commit")
    page.check("#calendar-lunar")
    page.fill("#birth-date", "19950824")
    page.click("#birth-time")
    page.keyboard.type("15")
    held[0].continue_()
    page.wait_for_selector(READY)
    page.keyboard.type("30")
    assert (page.input_value("#birth-date"), page.input_value("#birth-time")) == ("19950824", "1530")
    assert page.is_checked("#calendar-lunar") and len(letters(page)) == 8 and letters(page) != SAMPLE_LETTERS
    page.close()


def test_coming_back_to_the_page_never_shows_a_wrong_board(browser, site):
    """다른 데 갔다가 돌아오면 브라우저가 칸을 되살리기도 한다. 판은 칸에 적힌 것과 맞아야 한다."""
    page = browser.new_page()
    page.route(FONTS, lambda route: route.fulfill(content_type="text/css", body=""))
    page.goto(site)
    page.wait_for_selector(READY)
    solve(page, *SAMPLE)
    page.goto(f"{site}styles/tokens.css")
    page.go_back()
    page.wait_for_selector(READY)
    page.wait_for_timeout(200)
    typed = page.input_value("#birth-date")
    assert letters(page) == (SAMPLE_LETTERS if typed else "")
    assert shown(page) == (["reading"] if typed else ["start"])
    page.close()
