"""Keep the complete bilingual curriculum and its navigation intact."""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHAPTERS = [f"{number:02d}" for number in range(1, 21)]
CODE = re.compile(r"^```python[ \t]*\n(.*?)^```[ \t]*$", re.MULTILINE | re.DOTALL)


def test_curriculum_complete():
    for language in ("en", "fa"):
        folder = ROOT / "learning" / language / "fundamentals"
        assert sorted(path.stem for path in folder.glob("[0-9][0-9].md")) == CHAPTERS
        index = (folder / "index.md").read_text(encoding="utf-8")
        config = ROOT / ("mkdocs.yml" if language == "en" else "mkdocs.fa.yml")
        nav = config.read_text(encoding="utf-8")
        assert re.findall(r": fundamentals/([0-9]{2})\.md$", nav, re.MULTILINE) == CHAPTERS
        for position, slug in enumerate(CHAPTERS):
            source = (folder / f"{slug}.md").read_text(encoding="utf-8")
            assert f"]({slug}.md)" in index
            assert f"](assets/notebooks/{slug}.ipynb)" in source
            if position:
                assert f"]({CHAPTERS[position - 1]}.md)" in source
            if position + 1 < len(CHAPTERS):
                assert f"]({CHAPTERS[position + 1]}.md)" in source


def test_curriculum_example_parity():
    total = 0
    for slug in CHAPTERS:
        blocks = [
            CODE.findall(
                (ROOT / "learning" / language / "fundamentals" / f"{slug}.md").read_text(
                    encoding="utf-8"
                )
            )
            for language in ("en", "fa")
        ]
        assert blocks[0] and blocks[0] == blocks[1], slug
        total += len(blocks[0])
    assert total >= 157
