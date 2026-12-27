"""테스트가 함께 쓰는 동작."""

SAMPLE = ("19950824", "1530")
SAMPLE_LETTERS = "을해갑신정해무신"
# 말이 35개인 사주. 보통은 23개쯤이고 SAMPLE은 14개로 짧은 편이라, 넘치는지는 이 사주로 본다
CROWDED = ("19750904", "0100")
VIEWS = ("reading", "process", "stats")

CONTRAST = """(selectors) => selectors.map((selector) => {
  const [base, pseudo] = selector.split('::');
  const element = document.querySelector(base);
  const style = getComputedStyle(element, pseudo && `::${pseudo}`);
  const channels = (color) => color.match(/[\\d.]+/g).map(Number);
  const isClear = (color) => channels(color)[3] === 0;
  let behind = element;
  while (isClear(getComputedStyle(behind).backgroundColor)) behind = behind.parentElement;
  const ground = getComputedStyle(behind).backgroundColor;
  // 흐리게 칠한 글자는 바탕과 섞인 색으로 본다
  const seen = channels(style.color).slice(0, 3).map((c, i) => c * style.opacity + channels(ground)[i] * (1 - style.opacity));
  const luminance = (rgb) => rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [dark, light] = [seen, channels(ground).slice(0, 3)].map(luminance).sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
})"""


def contrast(page, *selectors):
    """글자와 그 바탕의 밝기 차이. 4.5는 되어야 읽힌다. 색이 바뀌는 중이면 끝나기를 기다린다."""
    page.wait_for_timeout(400)
    return min(page.evaluate(CONTRAST, list(selectors)))


def fill(page, date, time=None):
    page.fill("#birth-date", date)
    if time is not None:
        page.fill("#birth-time", time)


def solve(page, date, time=None):
    """생일을 넣고 풀이를 본다. 시각을 주지 않으면 '시각 모름'으로 푼다."""
    fill(page, date, time)
    if time is None:
        page.check("#time-unknown")
    page.click(".go")
    page.wait_for_selector("#view-reading:not([hidden])")


def visit(page, name):
    """위쪽 탭으로 화면을 넘긴다."""
    page.click(f'.bar nav a[href="#{name}"]')
    page.wait_for_selector(f"#view-{name}:not([hidden])")


def shown(page):
    """지금 보이는 화면들."""
    return page.eval_on_selector_all("main > section", "all => all.filter(one => one.offsetHeight > 0).map(one => one.id.replace('view-', ''))")


def letters(page, board="#board"):
    """판에 채워진 글자. 보기로 흐리게 놓인 글자는 빼고, 연월일시 순서로 읽는다."""
    return page.eval_on_selector_all(f"{board} .tile.on", "all => all.map(one => one.textContent).join('')")


def note(page):
    return page.inner_text("#form-note")


def lit(page):
    return page.eval_on_selector_all("#letters .letter.lit", "all => all.map(one => one.dataset.char)")


def focused(page):
    return page.evaluate("document.activeElement.id")


def top_of(page, selector):
    return page.locator(selector).bounding_box()["y"]
