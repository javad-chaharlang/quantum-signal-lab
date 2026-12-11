import re
from pathlib import Path
from xml.etree import ElementTree

import pytest

CHAPTERS = Path(__file__).resolve().parents[2] / "learning/fa/fundamentals"
PERSIAN = re.compile(r"[\u0621-\u064a\u067e\u0686\u0698\u06a9\u06af\u06cc]")
SVG = "{http://www.w3.org/2000/svg}"


@pytest.mark.parametrize("chapter", range(1, 21))
def test_persian_primary_figure_has_localized_accessible_name_and_labels(chapter):
    lesson = (CHAPTERS / f"{chapter:02}.md").read_text(encoding="utf-8")
    (figure,) = re.findall(r"!\[[^\]]+\]\((assets/[^)]+\.svg)\)", lesson)
    svg = ElementTree.parse(CHAPTERS / figure).getroot()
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
