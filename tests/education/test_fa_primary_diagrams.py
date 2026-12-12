import re
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

import pytest

CHAPTERS = Path(__file__).resolve().parents[2] / "learning/fa/fundamentals"
PERSIAN = re.compile(r"[\u0621-\u064a\u067e\u0686\u0698\u06a9\u06af\u06cc]")
SVG = "{http://www.w3.org/2000/svg}"


class _PictureTags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


def _check_localized_svg(path, chapter):
    svg = ElementTree.parse(path).getroot()
    names = {node.attrib.get("id"): node for node in svg if node.tag == f"{SVG}title"}
    described_by = svg.attrib["aria-labelledby"].split()
    assert any(
        key in names and PERSIAN.search("".join(names[key].itertext())) for key in described_by
    )
    if chapter <= 14:
        description = svg.find(f"{SVG}desc")
        assert description is not None
        assert description.attrib["id"] in described_by
        assert PERSIAN.search("".join(description.itertext()))
    if chapter >= 4:
        assert any(PERSIAN.search("".join(node.itertext())) for node in svg.iter(f"{SVG}text"))


@pytest.mark.parametrize("chapter", range(1, 21))
def test_persian_primary_figure_has_localized_accessible_name_and_labels(chapter):
    lesson = (CHAPTERS / f"{chapter:02}.md").read_text(encoding="utf-8")
    markdown_figures = re.findall(r"!\[[^\]]+\]\((assets/[^)]+\.svg)\)", lesson)
    if chapter != 4:
        (figure,) = markdown_figures
        _check_localized_svg(CHAPTERS / figure, chapter)
        return

    assert not markdown_figures
    (picture,) = re.findall(
        r'<p class="bloch-responsive">\s*(<picture>.*?</picture>)\s*</p>', lesson, re.DOTALL
    )
    parsed = _PictureTags()
    parsed.feed(picture)
    parsed.close()
    assert [tag for tag, _ in parsed.tags] == ["picture", "source", "img"]
    _, source, fallback = [attrs for _, attrs in parsed.tags]
    assert source["media"] == "(max-width: 40rem)"
    assert source["srcset"] == "../assets/bloch-mobile.svg"
    assert fallback["src"] == "../assets/bloch.svg"
    assert PERSIAN.search(fallback["alt"])
    for src in (source["srcset"], fallback["src"]):
        _check_localized_svg(CHAPTERS / src.removeprefix("../"), chapter)


LTR_DIAGRAM_CHAPTERS = tuple(chapter for chapter in range(1, 21) if chapter != 4)


@pytest.mark.parametrize("chapter", LTR_DIAGRAM_CHAPTERS)
def test_persian_instructional_diagram_has_ltr_keyboard_scroll_frame(chapter):
    lesson = (CHAPTERS / f"{chapter:02}.md").read_text(encoding="utf-8")
    frame = re.search(
        r"!\[[^\]]+\]\(assets/[^)]+\.svg\)\s*\n"
        r"\{:\s*\.figure-ltr(?P<attributes>[^}]*)\}",
        lesson,
    )
    assert frame is not None, f"Chapter {chapter:02} must expose an LTR figure frame"
    attributes = frame.group("attributes")
    for required in (
        'tabindex="0"',
        'dir="ltr"',
        'role="region"',
        'aria-label="پیمایش افقی شکل از آغاز به پایان"',
    ):
        assert required in attributes


@pytest.mark.parametrize("locale", ("en", "fa"))
def test_ch19_accounting_mobile_is_an_accessible_reflow(locale):
    chapters = CHAPTERS.parents[1] / locale / "fundamentals"
    lesson = (chapters / "19.md").read_text(encoding="utf-8")
    (picture,) = re.findall(
        r'<p class="ch19-mobile">\s*(<picture>.*?</picture>)\s*</p>', lesson, re.DOTALL
    )
    tag_parser = _PictureTags()
    tag_parser.feed(picture)
    tag_parser.close()
    assert [tag for tag, _ in tag_parser.tags] == ["picture", "source", "img"]
    _, source, fallback = [attributes for _, attributes in tag_parser.tags]
    assert source["media"] == "(max-width: 40rem)"
    assert source["srcset"] == "../assets/resource-accounting-mobile.svg"
    assert fallback["src"] == "../assets/resource-accounting.svg"
    assert fallback["alt"].strip()
    assert lesson.count(".ch19-desktop") == 1
    if locale == "fa":
        assert PERSIAN.search(fallback["alt"])
        _check_localized_svg(chapters / "assets/resource-accounting-mobile.svg", 19)

    def graphic_labels(path):
        return [
            "".join(node.itertext())
            for node in ElementTree.parse(path).getroot().iter(f"{SVG}text")
        ]

    desktop = graphic_labels(chapters / "assets/resource-accounting.svg")
    mobile = graphic_labels(chapters / "assets/resource-accounting-mobile.svg")
    assert len(desktop) == 11
    assert len(mobile) == 14
    assert [
        " ".join(mobile[:2]),
        " ".join(mobile[2:4]),
        *mobile[4:12],
        " ".join(mobile[12:]),
    ] == desktop


@pytest.mark.parametrize("locale", ("en", "fa"))
def test_ch13_algorithm_mobile_is_an_accessible_reflow(locale):
    chapters = CHAPTERS.parents[1] / locale / "fundamentals"
    lesson = (chapters / "13.md").read_text(encoding="utf-8")
    (picture,) = re.findall(
        r'<p class="ch13-mobile">\s*(<picture>.*?</picture>)\s*</p>', lesson, re.DOTALL
    )
    tag_parser = _PictureTags()
    tag_parser.feed(picture)
    tag_parser.close()
    assert [tag for tag, _ in tag_parser.tags] == ["picture", "source", "img"]
    _, source, fallback = [attributes for _, attributes in tag_parser.tags]
    assert source["media"] == "(max-width: 40rem)"
    assert source["srcset"] == "../assets/algorithm-families-mobile.svg"
    assert fallback["src"] == "../assets/algorithm-families.svg"
    assert fallback["alt"].strip()
    assert lesson.count(".ch13-desktop") == 1
    if locale == "fa":
        assert PERSIAN.search(fallback["alt"])
        _check_localized_svg(chapters / "assets/algorithm-families-mobile.svg", 13)

    def labels(asset):
        svg = ElementTree.parse(chapters / asset).getroot()
        return [
            "".join(node.itertext()).translate(dict.fromkeys(range(0x2066, 0x206A)))
            for node in svg.iter(f"{SVG}text")
        ]

    desktop = labels("assets/algorithm-families.svg")
    mobile = labels("assets/algorithm-families-mobile.svg")
    assert len(desktop) == 11
    footer_heading_size = 1 if locale == "fa" else 2
    footer = 9 + footer_heading_size
    assert len(mobile) == footer + 4
    normalized = [
        mobile[0],
        " ".join(mobile[1:3]),
        *mobile[3:9],
        " ".join(mobile[9:footer]),
        " ".join(mobile[footer : footer + 2]),
        " ".join(mobile[footer + 2 :]),
    ]
    assert normalized == desktop


@pytest.mark.parametrize("locale", ("en", "fa"))
def test_ch20_specialization_mobile_is_an_accessible_reflow(locale):
    chapters = CHAPTERS.parents[1] / locale / "fundamentals"
    lesson = (chapters / "20.md").read_text(encoding="utf-8")
    (picture,) = re.findall(
        r'<p class="ch20-mobile">\s*(<picture>.*?</picture>)\s*</p>', lesson, re.DOTALL
    )
    tag_parser = _PictureTags()
    tag_parser.feed(picture)
    tag_parser.close()
    assert [tag for tag, _ in tag_parser.tags] == ["picture", "source", "img"]
    _, source, fallback = [attributes for _, attributes in tag_parser.tags]
    assert source["media"] == "(max-width: 40rem)"
    assert source["srcset"] == "../assets/specialization-bridge-mobile.svg"
    assert fallback["src"] == "../assets/specialization-bridge.svg"
    assert fallback["alt"].strip()
    assert lesson.count(".ch20-desktop") == 1
    if locale == "fa":
        assert PERSIAN.search(fallback["alt"])
        _check_localized_svg(chapters / "assets/specialization-bridge-mobile.svg", 20)

    def labels(asset):
        svg = ElementTree.parse(chapters / asset).getroot()
        return ["".join(node.itertext()) for node in svg.iter(f"{SVG}text")]

    desktop = labels("assets/specialization-bridge.svg")
    mobile = labels("assets/specialization-bridge-mobile.svg")
    assert len(desktop) == 15
    assert len(mobile) == 16
    # Desktop reads row-by-row. Mobile reads each of the three paired paths as a unit.
    row_order = [0, 1, 2, 3, 6, 7, 10, 11, 4, 5, 8, 9, 12, 13]
    assert [mobile[index] for index in row_order] + [" ".join(mobile[14:])] == desktop
