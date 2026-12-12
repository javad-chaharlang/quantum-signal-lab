"""Audit the deployed learning edition; never substitute preview/CI for publication."""

from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from urllib.parse import urljoin

from playwright.async_api import async_playwright

DEFAULT_BASE = "https://javad-chaharlang.github.io/quantum-signal-lab"
LANGUAGES = {"en": ("", "ltr"), "fa": ("/fa", "rtl")}
VIEWPORTS = (390, 1280)
MOBILE_PROSE_MAX_WIDTH = 640  # Matches the 40rem media query at the default font size.
PROSE_AUDIT_JS = """
    (article, {alignment, lastAlignment, direction}) => {
        const paragraphs = [...article.querySelectorAll(
            ":scope > p:not(:has(> img:only-child), .bloch-responsive, "
            + ".ch13-mobile, .ch19-mobile, .ch20-mobile), "
            + ":scope > blockquote p"
        )];
        const mismatched = paragraphs.flatMap(p => {
            const style = getComputedStyle(p);
            if (style.textAlign === alignment &&
                style.textAlignLast === lastAlignment &&
                style.direction === direction) return [];
            return [{
                align: style.textAlign,
                last: style.textAlignLast,
                direction: style.direction,
                excerpt: p.textContent.trim().slice(0, 60),
            }];
        });
        return {count: paragraphs.length, mismatched: mismatched.slice(0, 3)};
    }
"""
EXPECTED_EXAMPLES = (4, 7, 6, 7, 8, 7, 10, 9, 8, 8, 8, 9, 9, 9, 8, 8, 8, 8, 8, 8)


def canonical_output(text):
    """Ignore whitespace-only lines stripped by Markdown; preserve meaningful indentation."""
    return "\n".join(line if line.strip() else "" for line in text.splitlines()).strip()


async def chapter_check(page, base, language, chapter, width, candidate_css):
    prefix, direction = LANGUAGES[language]
    slug = f"{chapter:02d}"
    url = f"{base}{prefix}/fundamentals/{slug}/"
    result = {"language": language, "chapter": chapter, "width": width, "url": url, "errors": []}
    browser_errors = []

    def handler(error):
        browser_errors.append(str(error))

    page.on("pageerror", handler)
    try:
        response = await page.goto(url, wait_until="load", timeout=25000)
        if (
            response is None
            or response.status != 200
            or response.url.rstrip("/") != url.rstrip("/")
        ):
            raise ValueError(f"chapter did not return HTTP 200 at its public route: {response}")
        article = page.locator("article").first
        heading = article.locator("h1").first
        if (
            await page.locator("html").get_attribute("lang") != language
            or not await heading.is_visible()
        ):
            raise ValueError("language or article heading does not match")
        if candidate_css:
            await page.add_style_tag(content=candidate_css)
        result["title"] = await heading.inner_text()
        if await article.evaluate("(element) => getComputedStyle(element).direction") != direction:
            result["errors"].append("article reading direction does not match")
        # Check actual typesetting, not merely the presence of the Markdown source.
        await page.wait_for_function(
            """() => {
                const equations = [...document.querySelectorAll("article .arithmatex")];
                return equations.length > 0 && equations.every(
                    el => el.querySelector("mjx-container")
                );
            }""",
            timeout=20000,
        )
        math = await article.evaluate("""
            el => {
                const errors = [...el.querySelectorAll("mjx-merror, [data-mjx-error]")];
                const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                const raw = [];
                while (walker.nextNode()) {
                    const node = walker.currentNode;
                    if (node.parentElement.closest(
                        "pre, code, .arithmatex, mjx-container, svg, script, style"
                    )) continue;
                    if (/[$]|\\\\(?:frac|rangle|langle|begin\\{)/.test(node.textContent)) {
                        raw.push(node.textContent.trim().slice(0, 100));
                    }
                }
                return {
                    count: el.querySelectorAll(".arithmatex").length,
                    errors: errors.length,
                    raw: raw.slice(0, 5),
                    rtl: [...el.querySelectorAll("mjx-container")].every(
                        eq => getComputedStyle(eq).direction === "ltr"
                    ),
                };
            }
        """)
        result["rendered_equations"] = math["count"]
        if math["errors"] or math["raw"] or not math["rtl"]:
            result["errors"].append(f"mathematical typesetting error: {math}")
        alignment = "start" if width <= MOBILE_PROSE_MAX_WIDTH else "justify"
        last_alignment = "start"  # Global editorial typography keeps the final line start-aligned.
        prose = await article.evaluate(
            PROSE_AUDIT_JS,
            {"alignment": alignment, "lastAlignment": last_alignment, "direction": direction},
        )
        result["prose_paragraphs"] = prose["count"]
        result["prose_expected_alignment"] = alignment
        result["prose_expected_last_alignment"] = last_alignment
        if not prose["count"]:
            result["errors"].append("chapter has no prose paragraphs")
        if prose["mismatched"]:
            result["errors"].append(
                f"prose expected {alignment}/{direction} with last-line {last_alignment}: "
                f"{prose['mismatched']}"
            )
        if await article.evaluate("""
            el => {
                const images = [...el.querySelectorAll(
                    'p > img[src^="../assets/"][src$=".svg"], '
                    + 'p:is(.bloch-responsive, .ch13-mobile, .ch19-mobile, '
                    + '.ch20-mobile) > picture > img'
                )].filter(img => !img.closest(
                    'p.ch13-mobile, p.ch13-desktop, p.ch19-mobile, p.ch19-desktop, '
                    + 'p.ch20-mobile, p.ch20-desktop'
                ) || img.getClientRects().length > 0);
                const responsive = el.querySelector('p.ch13-mobile, p.ch19-mobile, p.ch20-mobile');
                if (responsive && images.length !== 1) {
                    return true;
                }
                return images.some(img => {
                    const rect = img.getBoundingClientRect();
                    const frameElement = img.closest("p");
                    const frame = frameElement.getBoundingClientRect();
                    const overflow = getComputedStyle(frameElement).overflowX;
                    const contained = ["auto", "scroll"].includes(overflow);
                    return !img.complete || !img.currentSrc || rect.width <= 0 ||
                        rect.height <= 0 ||
                        (rect.width > frame.width + 2 && !contained) ||
                        (contained && frameElement.scrollWidth + 2 < rect.width);
                });
            }
        """):
            result["errors"].append(
                "instructional graphic failed to load, has no rendered size, "
                "or exceeds its frame without a valid scroll container"
            )
        if await page.evaluate("document.documentElement.scrollWidth > innerWidth + 2"):
            result["errors"].append("page-level horizontal overflow")
        links = article.locator(f'a[href$="assets/notebooks/{slug}.ipynb"]')
        href = await links.first.get_attribute("href", timeout=2000)
        notebook_url = urljoin(url, href)
        expected = f"{base}{prefix}/fundamentals/assets/notebooks/{slug}.ipynb"
        if notebook_url != expected:
            raise ValueError("executed notebook link points to an unexpected route")
        notebook = await page.request.get(notebook_url, timeout=10000)
        if not notebook.ok or notebook.url != expected:
            raise ValueError(f"executed notebook unavailable: HTTP {notebook.status}")
        cells = [cell for cell in (await notebook.json())["cells"] if cell["cell_type"] == "code"]
        result["executed_examples"] = len(cells)
        if len(cells) != EXPECTED_EXAMPLES[chapter - 1]:
            result["errors"].append("chapter example count differs from the reviewed curriculum")
        if not cells or any(
            cell["execution_count"] is None
            or any(output["output_type"] == "error" for output in cell["outputs"])
            for cell in cells
        ):
            result["errors"].append("notebook contains no examples, unexecuted cells or errors")
        result["source"] = [cell["source"] for cell in cells]
        text_outputs = []
        for cell in cells:
            chunks = []
            for output in cell.get("outputs", []):
                if output["output_type"] == "stream":
                    text = output.get("text", "")
                    text = "".join(text) if isinstance(text, list) else text
                    if text.strip():
                        chunks.append(f"[{output['name']}]\n{text}")
                elif output["output_type"] in ("execute_result", "display_data"):
                    text = output.get("data", {}).get("text/plain", "")
                    text = "".join(text) if isinstance(text, list) else text
                    if text.strip():
                        chunks.append(text)
            text_outputs.append("\n".join(chunks))
        result["nonempty_text_outputs"] = sum(bool(text.strip()) for text in text_outputs)
        if result["nonempty_text_outputs"] != len(cells):
            result["errors"].append("one or more code examples lack a nonempty actual text output")
        panels = article.locator(".lab-execution")
        panel_ids = await panels.evaluate_all("(els) => els.map(el => el.dataset.example)")
        result["result_panels"] = len(panel_ids)
        if panel_ids != [str(i) for i in range(1, len(cells) + 1)]:
            result["errors"].append("missing or misordered inline result panels")
        rendered_outputs = await panels.evaluate_all(
            "(els) => els.map(el => el.querySelector('pre code')?.textContent || '')"
        )
        if [canonical_output(text) for text in rendered_outputs] != [
            canonical_output(text) for text in text_outputs
        ]:
            result["errors"].append("inline results do not match actual notebook text output")
        interactive = article.locator(".qip-result")
        result["interactives"] = await interactive.count()
        if result["interactives"] != EXPECTED_EXAMPLES[chapter - 1]:
            result["errors"].append("missing or duplicate in-chapter interactive investigations")
        if await interactive.evaluate_all("(els) => els.some(el => !el.textContent.trim())"):
            result["errors"].append("an interactive result is empty")
        await notebook.dispose()
    except Exception as exc:
        result["errors"].append(str(exc))
    finally:
        page.remove_listener("pageerror", handler)
    result["errors"].extend(f"browser error: {error}" for error in browser_errors)
    return result


async def run(base, chromium, proxy=None, candidate_css=None):
    async with async_playwright() as playwright:
        options = {"executable_path": chromium} if chromium else {}
        if proxy:
            options["proxy"] = {"server": proxy}
        browser = await playwright.chromium.launch(**options)

        async def group(language, width):
            page = await browser.new_page(viewport={"width": width, "height": 900})
            try:
                return [
                    await chapter_check(page, base, language, n, width, candidate_css)
                    for n in range(1, 21)
                ]
            finally:
                await page.close()

        groups = await asyncio.gather(
            *(group(language, width) for language in LANGUAGES for width in VIEWPORTS)
        )
        await browser.close()
    results = [result for rows in groups for result in rows]
    by_route = {(r["language"], r["chapter"], r["width"]): r for r in results}
    for width in VIEWPORTS:
        for chapter in range(1, 21):
            en = by_route["en", chapter, width]
            fa = by_route["fa", chapter, width]
            if "source" in en and "source" in fa and en["source"] != fa["source"]:
                for result in (en, fa):
                    result["errors"].append("English/Persian executable notebook examples differ")
    for result in results:
        result.pop("source", None)
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=DEFAULT_BASE)
    parser.add_argument(
        "--chromium", help="Path to system Chromium if Playwright's browser is unavailable"
    )
    parser.add_argument("--proxy", help="Optional HTTP proxy URL trusted by your browser")
    parser.add_argument(
        "--candidate-css", type=Path, help="Test a local CSS patch on the public HTML"
    )
    parser.add_argument("--report", type=Path, help="Write an audit evidence JSON file")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    candidate = args.candidate_css.read_text(encoding="utf-8") if args.candidate_css else None
    results = asyncio.run(run(base, args.chromium, args.proxy, candidate))
    passed = sum(not r["errors"] for r in results)
    print(f"{passed}/{len(results)} chapter/viewport checks passed.")
    for row in results:
        for error in row["errors"]:
            print(f"{row['language']} {row['chapter']:02d} {row['width']} px: {error}")
    if args.report is not None:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(
            json.dumps(
                {
                    "base_url": base,
                    "candidate_css": candidate is not None,
                    "checks_passed": passed,
                    "results": results,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
    return int(passed != len(results))


if __name__ == "__main__":
    raise SystemExit(main())
