"""Keep one top-level title per bilingual fundamentals chapter."""

import re
from pathlib import Path

import pytest

LEARNING = Path(__file__).resolve().parents[2] / "learning"


@pytest.mark.parametrize("language", ("en", "fa"))
@pytest.mark.parametrize("chapter", range(1, 21))
def test_fundamentals_chapter_has_exactly_one_top_level_heading(language, chapter):
    lesson = (LEARNING / language / "fundamentals" / f"{chapter:02}.md").read_text(
        encoding="utf-8"
    )
    # Markdown examples contain Python comments beginning with '#'; they are not headings.
    prose = re.sub(r"(?ms)^\x60\x60\x60.*?^\x60\x60\x60[ \t]*\n?", "", lesson)
    headings = re.findall(r"(?m)^#\s+.+$", prose)
    assert len(headings) == 1, (language, chapter, headings)
