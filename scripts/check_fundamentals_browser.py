"""Exercise the published fundamentals controls in a real Chromium browser."""

import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
INSTRUCTIONAL_FIGURE_SELECTOR = 'p:has(> img[src$=".svg"], > picture > img[src$=".svg"])'


def check_page(page, url, language, kind):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url, wait_until="domcontentloaded")
    expect(page.locator("html")).to_have_attribute("lang", language)
    if kind in ("qubit", "noise", "simulation", "resource"):
        label = page.locator(".qip-controls label").filter(has=page.locator("output")).first
        expect(label).to_be_visible()
        expect(label.locator(".qip-current-value")).to_have_count(0)
    if kind == "qubit":
        theta = page.locator("#qe-theta")
        phi = page.locator("#qe-phi")
        expect(theta).to_be_visible()
        theta.press("Home")
        expect(page.locator("#qe-state")).to_contain_text("r = (0.0000, 0.0000, 1.0000)")
        phi.press("End")
        expect(page.locator("#qe-state")).to_contain_text("r = (0.0000, 0.0000, 1.0000)")
        theta.press("End")
        expect(page.locator("#qe-state")).to_contain_text("r = (0.0000, 0.0000, -1.0000)")
        expect(page.locator("#qe-prob tbody tr")).to_have_count(3)
        page.locator("#qe-reset").click()
        expect(theta).to_have_value("60")
        expect(phi).to_have_value("45")
        expect(page.locator("#qe-theta-value")).to_have_text("60")
        expect(page.locator("#qe-phi-value")).to_have_text("45")
        assert page.locator("#qe-state").evaluate("(el) => el.scrollWidth <= el.clientWidth + 2")
    elif kind == "interference":
        phase = page.locator("#ie-phi")
        eta = page.locator("#ie-eta")
        expect(phase).to_be_visible()
        phase.press("Home")
        eta.press("End")
        expect(page.locator("#ie-state")).to_contain_text("P(0) = 1.0000")
        eta.press("Home")
        expect(page.locator("#ie-state")).to_contain_text("P(0) = 0.5000")
        phase.press("End")
        expect(page.locator("#ie-state")).to_contain_text("P(0) = 0.5000")
        page.locator("#ie-reset").click()
        expect(phase).to_have_value("60")
        expect(eta).to_have_value("100")
        expect(page.locator("#ie-state")).to_contain_text("P(0) = 0.7500")
    elif kind == "gate":
        gate = page.locator("#ge-gate")
        state = page.locator("#ge-input")
        angle = page.locator("#ge-angle")
        expect(gate).to_be_visible()
        expect(angle).to_be_disabled()
        expect(page.locator("#ge-state")).to_contain_text("P(0) = 0.5000")
        gate.select_option("Z")
        state.select_option("+")
        expect(page.locator("#ge-state")).to_contain_text("r = (-1.0000, 0.0000, 0.0000)")
        state.select_option("0")
        gate.select_option("RY")
        expect(angle).to_be_enabled()
        expect(page.locator("#ge-state")).to_contain_text("P(0) = 0.7500")
        angle.press("Home")
        expect(page.locator("#ge-state")).to_contain_text("P(0) = 1.0000")
        page.locator("#ge-reset").click()
        expect(page.locator("#ge-n0")).to_have_text("50.0%")
        expect(angle).to_be_disabled()
    elif kind == "circuit":
        state = page.locator("#cb-state")
        expect(state).to_contain_text("P(00) = 1.0000")
        expect(page.locator("#cb-undo")).to_be_disabled()
        page.locator("#cb-bell").click()
        expect(state).to_contain_text("P(00) = 0.5000")
        expect(state).to_contain_text("P(11) = 0.5000")
        page.locator("#cb-gate").select_option("Z")
        page.locator("#cb-target").select_option("0")
        page.locator("#cb-add").click()
        expect(state).to_contain_text("|11⟩: (-0.7071, 0.0000)")
        page.locator("#cb-undo").click()
        expect(state).to_contain_text("|11⟩: (0.7071, 0.0000)")
        page.locator("#cb-reset").click()
        expect(state).to_contain_text("P(00) = 1.0000")
        expect(page.locator("#cb-probabilities .qip-bar-row").first).to_contain_text("100.0%")
        for _ in range(12):
            page.locator("#cb-add").click()
        scroll = page.locator(".qip-circuit-scroll")
        assert scroll.evaluate("(el) => el.scrollWidth >= el.clientWidth")
        page.locator("#cb-reset").click()
    elif kind == "measurement":
        state = page.locator("#me-state")
        expect(state).to_contain_text("p = 0.2500, p_hat = 0.2500")
        expect(state).to_contain_text("N_coverage ≥ 93")
        page.locator("#me-n").fill("10000")
        page.locator("#me-k").fill("2500")
        expect(state).to_contain_text("CI = [0.2364, 0.2636]")
        page.locator("#me-addresses").select_option("4")
        expect(state).to_contain_text("N_coverage ≥ 18")
        page.locator("#me-k").fill("10001")
        expect(state).not_to_contain_text("p_hat =")
        page.locator("#me-k").fill("0")
        expect(state).to_contain_text("p_hat = 0.0000")
        page.locator("#me-reset").click()
        expect(state).to_contain_text("p = 0.2500, p_hat = 0.2500")
    elif kind == "information":
        state = page.locator("#in-state")
        angle = page.locator("#in-angle")
        expect(state).to_contain_text("F = 0.5000")
        expect(state).to_contain_text("P(success) = 0.8536")
        expect(state).to_contain_text("χ = 0.6009 bit")
        angle.press("Home")
        expect(state).to_contain_text("F = 1.0000")
        expect(state).to_contain_text("P(success) = 0.5000")
        angle.press("End")
        expect(state).to_contain_text("D = 1.0000")
        expect(state).to_contain_text("χ = 1.0000 bit")
        page.locator("#in-reset").click()
        expect(state).to_contain_text("χ = 0.6009 bit")
        expect(page.locator("#in-value3")).to_have_text("0.6009")
    elif kind == "teleportation":
        state = page.locator("#te-state")
        expect(state).to_contain_text("Branch probability = 0.2500")
        for m0 in ("0", "1"):
            for m1 in ("0", "1"):
                page.locator("#te-m0").select_option(m0)
                page.locator("#te-m1").select_option(m1)
                page.locator("#te-correct").click()
                expect(state).to_contain_text("F = 1.0000")
        page.locator("#te-theta").press("Home")
        expect(state).not_to_contain_text("Bob recovered:")
        page.locator("#te-correct").click()
        expect(state).to_contain_text("F = 1.0000")
        page.locator("#te-reset").click()
        expect(state).not_to_contain_text("Bob recovered:")
        expect(page.locator("#te-probabilities .qip-bar-row").first).to_contain_text("75.0%")
    elif kind == "encoding":
        state = page.locator("#ee-state")
        expect(state).to_contain_text("Norm = 5.0000")
        expect(state).to_contain_text("P = (0.3600, 0.6400)")
        expect(state).to_contain_text("<X> = 0.9600")
        page.locator("#ee-b").fill("-4")
        expect(state).to_contain_text("P = (0.3600, 0.6400)")
        expect(state).to_contain_text("<X> = -0.9600")
        page.locator("#ee-a").fill("0")
        page.locator("#ee-b").fill("0")
        expect(state).not_to_contain_text("Amplitude =")
        page.locator("#ee-x").press("End")
        expect(state).to_contain_text("Angle P(1) = 1.0000")
        page.locator("#ee-reset").click()
        expect(state).to_contain_text("Norm = 5.0000")
        expect(page.locator("#ee-value0")).to_have_text("0.3600")
    elif kind == "grover":
        state = page.locator("#gr-state")
        expect(state).to_contain_text("Grover P = 0.9453")
        expect(state).to_contain_text("First peak candidate r = 2")
        page.locator("#gr-n").select_option("2")
        page.locator("#gr-r").press("Home")
        expect(state).to_contain_text("Grover P = 0.2500")
        page.locator("#gr-r").press("ArrowRight")
        expect(state).to_contain_text("Grover P = 1.0000")
        expect(state).to_contain_text("Classical reference P = 0.4375")
        page.locator("#gr-m").fill("4")
        expect(state).not_to_contain_text("Grover P =")
        page.locator("#gr-reset").click()
        expect(state).to_contain_text("Grover P = 0.9453")
    elif kind == "variational":
        state = page.locator("#ve-state")
        expect(state).to_contain_text("E = -1.0000")
        expect(state).to_contain_text("E_ground = -1.1180")
        expect(state).to_contain_text("E − E_ground = 0.1180")
        page.locator("#ve-angle").press("Home")
        expect(state).to_contain_text("E = 1.0000")
        page.locator("#ve-angle").press("End")
        expect(state).to_contain_text("E = 1.0000")
        page.locator("#ve-reset").click()
        expect(state).to_contain_text("E = -1.0000")
    elif kind == "routing":
        state = page.locator("#rt-state")
        expect(state).to_contain_text("CX count = 13")
        page.locator("#rt-restore").uncheck()
        expect(state).to_contain_text("CX count = 7")
        page.locator("#rt-top").select_option("complete")
        expect(state).to_contain_text("CX count = 1")
        page.locator("#rt-b").select_option("0")
        expect(state).not_to_contain_text("CX count =")
        page.locator("#rt-reset").click()
        expect(state).to_contain_text("CX count = 13")
        expect(page.locator("#rt-diagram circle")).to_have_count(4)
    elif kind == "noise":
        state = page.locator("#ne-state")
        expect(state).to_contain_text("X = 0.8000, Z = 0.3600")
        expect(state).to_contain_text("F = 0.9000")
        page.locator("#ne-p").press("End")
        expect(state).to_contain_text("P(1) = 0.0000")
        expect(state).to_contain_text("Purity = 1.0000")
        page.locator("#ne-kind").select_option("phase")
        expect(state).to_contain_text("Purity = 0.5000")
        page.locator("#ne-p").press("Home")
        expect(state).to_contain_text("F = 1.0000")
        page.locator("#ne-reset").click()
        expect(state).to_contain_text("F = 0.9000")
        expect(page.locator("#ne-p-value")).to_have_text("0.36")
    elif kind == "qec":
        state = page.locator("#qe-state")
        expect(state).to_contain_text("Logical p (n=3) = 0.0280")
        expect(page.locator("#qe-logical-value")).to_have_text("2.80%")
        expect(page.locator("#qe-syndrome")).to_have_text("00")
        expect(page.locator("#qec-explorer .qec-panel")).to_have_count(2)
        assert page.locator("#qec-explorer svg").last.evaluate(
            "(el) => getComputedStyle(el).direction === 'ltr'"
        )
        page.locator("#qe-error").select_option("1")
        expect(state).to_contain_text("Three-qubit syndrome = 11")
        expect(state).to_contain_text("Correction = X1")
        page.locator("#qe-n").select_option("5")
        expect(state).to_contain_text("Logical p (n=5) = 0.0086")
        page.locator("#qe-p").press("End")
        expect(state).to_contain_text("Logical p (n=5) = 0.5000")
        expect(page.locator("#qe-reduction")).to_have_text("0.0%")
        page.locator("#qe-reset").click()
        expect(page.locator("#qe-logical-value")).to_have_text("2.80%")
        expect(page.locator("#qe-syndrome")).to_have_text("00")
    elif kind == "simulation":
        state = page.locator("#si-state")
        expect(state).to_contain_text("n = 10")
        expect(state).to_contain_text("Hoeffding shots = 738")
        page.locator("#si-n").press("ArrowRight")
        expect(state).to_contain_text("n = 11")
        expect(state).to_contain_text("Hoeffding shots = 738")
        page.locator("#si-epsilon").select_option("0.1")
        expect(state).to_contain_text("Hoeffding shots = 185")
        page.locator("#si-delta").select_option("0.01")
        expect(state).to_contain_text("Hoeffding shots = 265")
        page.locator("#si-reset").click()
        expect(state).to_contain_text("Hoeffding shots = 738")
        expect(page.locator("#si-n-value")).to_have_text("10")
    elif kind == "resource":
        state = page.locator("#re-state")
        expect(state).to_contain_text("Grover queries = 12")
        expect(state).to_contain_text("Conditional samples/address = 1293")
        expect(state).to_contain_text("Total valid conditional samples = 20688")
        page.locator("#re-k").fill("1")
        expect(state).to_contain_text("Conditional samples/address = 738")
        page.locator("#re-k").fill("257")
        expect(state).not_to_contain_text("Grover queries =")
        page.locator("#re-reset").click()
        expect(state).to_contain_text("Total valid conditional samples = 20688")
        expect(page.locator("#re-n-value")).to_have_text("8")
    elif kind == "capstone":
        state = page.locator("#ce-state")
        expect(state).to_contain_text("Coverage = 100%")
        expect(state).to_contain_text("Observed MSE = 50.0000")
        page.locator("#ce-mask").select_option("13")
        expect(state).to_contain_text("Coverage = 75%")
        expect(state).to_contain_text("Full reconstruction = unavailable")
        page.locator("#ce-mask").select_option("0")
        expect(state).to_contain_text("Observed MSE = N/A")
        page.locator("#ce-mask").select_option("15")
        page.locator("#ce-error").press("Home")
        expect(state).to_contain_text("Observed PSNR = Infinity dB")
        page.locator("#ce-reset").click()
        expect(state).to_contain_text("Observed MSE = 50.0000")
    else:
        theta = page.locator("#se-theta")
        phi = page.locator("#se-phi")
        expect(theta).to_be_visible()
        expect(page.locator("#se-state")).to_contain_text("S = 1.0000 bits")
        expect(page.locator("#se-state")).to_contain_text("⟨XX⟩ = 1.0000")
        theta.press("Home")
        expect(page.locator("#se-state")).to_contain_text("S = 0.0000 bits")
        expect(page.locator("#se-state")).to_contain_text("P(00) = 1.0000")
        theta.press("End")
        expect(page.locator("#se-state")).to_contain_text("P(11) = 1.0000")
        page.locator("#se-reset").click()
        expect(theta).to_have_value("45")
        expect(phi).to_have_value("0")
        expect(page.locator("#se-state")).to_contain_text("S = 1.0000 bits")
        phi.press("Home")
        phi.press("ArrowRight")
        expect(page.locator("#se-state")).to_contain_text("S = 1.0000 bits")
    assert not errors, errors


def check_fundamentals_navigation(page, base, prefix, language, width, target):
    """The legacy quick review and chapter pages must share the course sidebar."""
    sidebar = page.locator(".md-sidebar--primary")
    curriculum = "مسیر جامع و فهرست ۲۰ فصل" if language == "fa" else "Curriculum and 20-chapter map"
    chapters = sorted((ROOT / "learning" / language / "fundamentals").glob("[0-9][0-9].md"))

    def open_drawer():
        if width < 1000:
            page.locator('header label[for="__drawer"]').click()

    def check_chapters():
        for chapter in chapters:
            suffix = chapter.stem + "/"
            link = sidebar.locator(f'a[href$="/{suffix}"], a[href="{suffix}"]')
            expect(link.first).to_be_visible()

    page.goto(f"{base}{prefix}/start/fundamentals/", wait_until="domcontentloaded")
    open_drawer()
    course = sidebar.get_by_role("link", name=curriculum, exact=True)
    expect(course).to_be_visible()
    check_chapters()
    page.screenshot(path=str(target / f"{language}-fundamentals-navigation-{width}.png"))
    course.click()
    expect(page).to_have_url(f"{base}{prefix}/fundamentals/")
    open_drawer()
    check_chapters()
    sidebar.locator('a[href$="/01/"], a[href="01/"]').first.click()
    expect(page).to_have_url(f"{base}{prefix}/fundamentals/01/")
    open_drawer()
    expect(sidebar.get_by_role("link", name=curriculum, exact=True)).to_be_visible()


def check_visual_system(page, article, language, chapter, width):
    """Audit and load the shared figure and interactive-panel design on every chapter route."""
    figure_cards = article.locator(INSTRUCTIONAL_FIGURE_SELECTOR)
    if chapter in (13, 19, 20):
        prefix = f"p.ch{chapter}"
        frames = article.locator(f"{prefix}-desktop, {prefix}-mobile")
        expect(frames).to_have_count(2)
        expect(frames.get_by_role("img")).to_have_count(1)
        view = "mobile" if width <= 640 else "desktop"
        figure_cards = article.locator(f"{prefix}-{view}:visible")
    assert figure_cards.count() == 1, (
        language,
        chapter,
        width,
        "expected exactly one instructional SVG figure",
    )
    figure = figure_cards.first
    figure.scroll_into_view_if_needed()
    image = figure.locator("img").first
    page.wait_for_function(
        "img => img.complete && img.currentSrc && img.naturalWidth > 0",
        arg=image.element_handle(),
        timeout=15000,
    )
    image_box = image.evaluate(
        """img => {
            const rect = img.getBoundingClientRect();
            return {width: rect.width, height: rect.height, source: img.currentSrc};
        }"""
    )
    assert image_box["width"] > 0 and image_box["height"] > 0, (language, chapter, width, image_box)
    if chapter in (13, 19, 20):
        stem = {
            13: "algorithm-families",
            19: "resource-accounting",
            20: "specialization-bridge",
        }[chapter]
        asset = f"{stem}-mobile.svg" if width <= 640 else f"{stem}.svg"
        assert image_box["source"].endswith("/" + asset), (language, width, image_box)
        if width <= 640:
            assert figure.evaluate(
                "el => el.scrollWidth <= el.clientWidth + 2 && el.tabIndex < 0"
            ), (language, width, "Responsive mobile figure must not scroll or take focus")
    if chapter == 4:
        assert figure.get_attribute("class") == "bloch-responsive"
        expect(figure.get_by_role("img")).to_have_count(1)
        assert image.get_attribute("alt"), (language, width)
        image_asset = "bloch-mobile.svg" if width <= 640 else "bloch.svg"
        assert image_box["source"].endswith("/" + image_asset), (language, width, image_box)
        if width <= 640:
            assert figure.evaluate(
                "el => el.scrollWidth <= el.clientWidth + 2 && el.tabIndex < 0"
            ), (language, width, "unnecessary figure scrolling or keyboard stop")

    audit = article.evaluate(
        """(node, meta) => {
            const px = value => Number.parseFloat(value) || 0;
            const transparent = value => value === "transparent" || value === "rgba(0, 0, 0, 0)";
            const issues = [];
            const panels = [...node.querySelectorAll(".qip-panel")];
            if (!panels.length) issues.push("no shared interactive panel found");
            panels.forEach((panel, index) => {
                const style = getComputedStyle(panel);
                if (px(style.borderBlockStartWidth) < 2) {
                    issues.push("panel " + index + ": missing accent edge");
                }
                if (px(style.borderRadius) < 10) {
                    issues.push("panel " + index + ": corner radius too small");
                }
                if (px(style.paddingTop) < 12) {
                    issues.push("panel " + index + ": insufficient inner spacing");
                }
                if (style.boxShadow === "none") {
                    issues.push("panel " + index + ": missing surface elevation");
                }
                if (panel.getBoundingClientRect().width > node.clientWidth + 2) {
                    issues.push("panel " + index + ": exceeds article width");
                }
                const controls = panel.querySelector(".qip-controls");
                const labels = controls ? [...controls.querySelectorAll("label")] : [];
                if (labels.length) {
                    const labelStyle = getComputedStyle(labels[0]);
                    if (px(labelStyle.borderTopWidth) < 1 ||
                        px(labelStyle.borderRadius) < 6 ||
                        px(labelStyle.paddingTop) < 8 ||
                        transparent(labelStyle.backgroundColor)) {
                        issues.push(
                            "panel " + index + ": control labels lack grouped field styling"
                        );
                    }
                    if (meta.width >= 360 && meta.width <= 640 && labels.length >= 2 &&
                        getComputedStyle(controls).gridTemplateColumns.split(" ").length < 2) {
                        issues.push(
                            "panel " + index + ": mobile controls did not use "
                            + "the compact two-column layout"
                        );
                    }
                }
                const result = panel.querySelector(".qip-result");
                if (!result) {
                    issues.push("panel " + index + ": missing result surface");
                } else {
                    const resultStyle = getComputedStyle(result);
                    if (px(resultStyle.borderInlineStartWidth) < 2 ||
                        px(resultStyle.paddingTop) < 8 ||
                        transparent(resultStyle.backgroundColor)) {
                        issues.push("panel " + index + ": result hierarchy is not visible");
                    }
                }
                const reset = panel.querySelector(".qip-reset");
                if (!reset || px(getComputedStyle(reset).minHeight) < 34) {
                    issues.push("panel " + index + ": reset target is missing or too small");
                }
                for (const svg of panel.querySelectorAll("svg")) {
                    if (svg.closest(".qip-circuit-scroll")) continue;
                    if (svg.getBoundingClientRect().width > panel.clientWidth + 2) {
                        issues.push("panel " + index + ": graphic exceeds its panel");
                    }
                }
            });
            const figures = [
                ...node.querySelectorAll(
                    meta.figureSelector + ", figure.lab-figure"
                )
            ].filter(figure => !figure.matches(
                "p.ch13-desktop, p.ch13-mobile, p.ch19-desktop, p.ch19-mobile, "
                + "p.ch20-desktop, p.ch20-mobile"
            ) || figure.getClientRects().length > 0);
            figures.forEach((figure, index) => {
                const style = getComputedStyle(figure);
                if (px(style.borderTopWidth) < 1 || px(style.borderRadius) < 8 ||
                    style.boxShadow === "none" || transparent(style.backgroundColor)) {
                    issues.push("figure " + index + ": missing shared figure-card treatment");
                }
                if (figure.getBoundingClientRect().width > node.clientWidth + 2) {
                    issues.push("figure " + index + ": exceeds article width");
                }
                const image = figure.querySelector("img");
                if (image) {
                    const imageWidth = image.getBoundingClientRect().width;
                    const frameStyle = getComputedStyle(figure);
                    if (imageWidth > figure.clientWidth + 2 &&
                        !["auto", "scroll"].includes(frameStyle.overflowX)) {
                        issues.push("figure " + index + ": wide image has no horizontal scroll");
                    }
                    if (figure.scrollWidth + 2 < imageWidth) {
                        issues.push("figure " + index + ": scroll frame clips its image");
                    }
                }
            });
            return {panels: panels.length, figures: figures.length, issues};
        }""",
        {
            "language": language,
            "chapter": chapter,
            "width": width,
            "figureSelector": INSTRUCTIONAL_FIGURE_SELECTOR,
        },
    )
    assert audit["panels"] > 0, (language, chapter, width, audit)
    assert audit["figures"] == 1, (language, chapter, width, audit)
    assert not audit["issues"], (language, chapter, width, audit)


def capture_whole_svg(asset_page, image, frame, filename):
    # An img in an overflow frame is clipped even in an element screenshot.
    # Use an isolated document with an ample viewport for artwork-only evidence.
    width = round(image.evaluate("img => img.getBoundingClientRect().width"))
    background = frame.evaluate("el => getComputedStyle(el).backgroundColor")
    src = image.evaluate("img => img.currentSrc")
    asset_page.set_viewport_size({"width": width + 32, "height": 900})
    asset_page.set_content('<img alt="" />')
    asset_page.evaluate(
        """({src, width, background}) => {
            document.body.style.cssText = 'margin:0';
            document.body.style.backgroundColor = background;
            const img = document.querySelector('img');
            img.style.cssText = 'display:block;height:auto;max-width:none';
            img.style.width = width + 'px';
            img.src = src;
        }""",
        {"src": src, "width": width, "background": background},
    )
    artwork = asset_page.locator("img")
    expect(artwork).to_have_js_property("complete", True)
    assert artwork.evaluate("img => img.naturalWidth > 0"), src
    box = artwork.bounding_box()
    assert box and abs(box["width"] - width) <= 1 and box["height"] > 0, (src, box)
    asset_page.set_viewport_size({"width": width + 32, "height": round(box["height"]) + 32})
    assert artwork.evaluate(
        """img => {
            const r = img.getBoundingClientRect();
            return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
        }"""
    ), src
    artwork.screenshot(path=str(filename))


def capture_figure_frame(item, page, target, stem, style):
    # Use physical endpoints; Chromium's RTL scrollLeft range is negative.
    state = item.evaluate(
        """el => {
            const overflow = el.scrollWidth - el.clientWidth;
            const before = el.scrollLeft;
            const rtl = getComputedStyle(el).direction === 'rtl';
            return {overflow, before, rtl};
        }"""
    )
    page.mouse.move(0, 0)
    item.screenshot(path=str(target / f"{stem}-initial.png"), style=style)
    if state["overflow"] > 2:
        endpoints = (
            (("left", -state["overflow"]), ("right", 0))
            if state["rtl"]
            else (("left", 0), ("right", state["overflow"]))
        )
        for side, offset in endpoints:
            actual = item.evaluate(
                "(el, x) => { el.scrollLeft = x; return el.scrollLeft; }", offset
            )
            assert abs(actual - offset) <= 2, (stem, side, offset, actual)
            item.screenshot(path=str(target / f"{stem}-{side}.png"), style=style)
        item.evaluate("(el, x) => { el.scrollLeft = x; }", state["before"])


def check_all_chapter_pages(page, base, prefix, language, width, target):
    """Check all chapter routes, directions, local notebook links and rendered layouts."""
    asset_page = page.context.browser.new_page()
    for number in range(1, 21):
        slug = f"{number:02d}"
        url = f"{base}{prefix}/fundamentals/{slug}/"
        response = page.goto(url, wait_until="domcontentloaded")
        assert response is not None and response.ok, url
        expect(page.locator("html")).to_have_attribute("lang", language)
        expect(page.locator("article h1").first).to_be_visible()
        direction = page.locator("article").evaluate("(el) => getComputedStyle(el).direction")
        assert direction == ("rtl" if language == "fa" else "ltr"), (url, direction)
        article = page.locator("article").first
        check_visual_system(page, article, language, number, width)
        notebook_link = page.locator(f'article a[href$="assets/notebooks/{slug}.ipynb"]')
        expect(notebook_link.first).to_be_visible()
        panels = page.locator("article .lab-execution")
        assert panels.count() > 0, url
        expect(panels.first).to_be_visible()
        solution_label = "نمایش پاسخ‌ها" if language == "fa" else "Show solutions"
        solutions = page.locator("article details.note").filter(has_text=solution_label)
        expect(solutions).to_have_count(1)
        assert solutions.get_attribute("open") is None
        answers = solutions.locator("ol > li")
        questions = page.locator("article ol:has(+ details.note) > li")
        assert questions.count() == answers.count() > 0, url
        assert solutions.evaluate("(el) => el.previousElementSibling?.tagName === 'OL'"), url
        assert page.locator("article").evaluate("""
            article => {
                const controls = article.querySelectorAll(
                    '.qip-controls label > input[type="range"], '
                    + '.qil-controls label > input[type="range"]'
                );
                return [...controls].every(input => {
                    const value = input.parentElement.querySelector('.qip-current-value');
                    return value?.textContent === input.value;
                });
            }
        """), url
        body = page.locator("body")
        original_scheme = body.get_attribute("data-md-color-scheme") or "default"
        capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
        # Verify the reported prose/equation defect in both languages and viewports.
        if number in (1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20):
            article = page.locator("article").first
            page.wait_for_function(
                """() => {
                    const items = [...document.querySelectorAll("article .arithmatex")];
                    return items.length > 0 && items.every(el => el.querySelector("mjx-container"));
                }""",
                timeout=20000,
            )
            expect(article.locator("mjx-merror")).to_have_count(0)
            equation = article.locator(".arithmatex").first
            expect(equation.locator("mjx-container")).to_have_css("direction", "ltr")
            prose = article.locator(":scope > p").first
            expected_alignment = "start" if width <= 640 else "justify"
            expected_last_alignment = "start"  # Matches the global editorial typography rule.
            expect(prose).to_have_css("text-align", expected_alignment)
            expect(prose).to_have_css("text-align-last", expected_last_alignment)
            # Preserve visual evidence of prose, tables and instructional diagrams.
            # Do not hide or alter actual content; hide fixed navigation only in captures.
            blocks = article.locator(":scope > p").filter(has=page.locator(".arithmatex"))
            tables = article.locator(":scope table").filter(has=page.locator(".arithmatex"))
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for kind, group in (("prose", blocks), ("table", tables)):
                    for index in range(group.count()):
                        item = group.nth(index)
                        if not item.is_visible():
                            continue
                        item.scroll_into_view_if_needed()
                        page.mouse.move(0, 0)
                        name = f"{language}-ch{slug}-{kind}-{index}-{width}-{scheme}.png"
                        item.screenshot(path=str(target / name), style=capture_style)
            if number == 7:
                # The original U matrix plus four new exchange/interaction equations.
                rendered = article.locator('div.arithmatex mjx-container[display="true"]')
                expect(rendered).to_have_count(5)
                for scheme in ("default", "slate"):
                    body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                    for index in range(rendered.count()):
                        item = rendered.nth(index)
                        expect(item).to_be_visible()
                        filename = f"{language}-ch07-equation-{index}-{width}-{scheme}.png"
                        item.screenshot(path=str(target / filename), style=capture_style)
                body.evaluate(
                    "(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme
                )
            if number == 1:
                # The four formerly raw display equations must exist as rendered blocks.
                expect(article.locator("div.arithmatex mjx-container").first).to_be_visible()
                for index in range(article.locator("div.arithmatex").count()):
                    block = article.locator("div.arithmatex").nth(index)
                    if block.is_visible():
                        filename = f"{language}-equation-{index}-{width}.png"
                        block.screenshot(
                            path=str(target / filename),
                            style=".md-header, .md-tabs { visibility: hidden !important; }",
                        )
        # Capture every chapter's SVG independently of whether that chapter contains
        # MathJax prose. Chapters 05 and 06 must not be skipped by the equation gate.
        graphics = article.locator(INSTRUCTIONAL_FIGURE_SELECTOR)
        if number in (13, 19, 20):
            frame_prefix = f"p.ch{number}"
            graphics = article.locator(
                f"{frame_prefix}-mobile:visible, {frame_prefix}-desktop:visible"
            )
            expect(graphics).to_have_count(1)
        if language == "fa" and number != 4 and (number not in (13, 19, 20) or width > 640):
            diagram_frame = article.locator('p.figure-ltr:has(> img[src$=".svg"])')
            expect(diagram_frame).to_have_count(1)
            expect(diagram_frame).to_have_attribute("tabindex", "0")
            expect(diagram_frame).to_have_attribute("role", "region")
            expect(diagram_frame).to_have_attribute("dir", "ltr")
            expect(diagram_frame).to_have_attribute(
                "aria-label", "پیمایش افقی شکل از آغاز به پایان"
            )
            expect(diagram_frame).to_have_css("direction", "ltr")
            expect(diagram_frame).to_have_js_property("scrollLeft", 0)
            expect(article).to_have_css("direction", "rtl")
            overflow = diagram_frame.evaluate("el => el.scrollWidth - el.clientWidth")
            if overflow > 2:
                diagram_frame.focus()
                diagram_frame.press("ArrowRight")
                handle = diagram_frame.element_handle()
                page.wait_for_function("el => el.scrollLeft > 0", arg=handle)
                # Let native smooth scrolling settle before reversing direction.
                settled = diagram_frame.evaluate("""
                    async el => {
                        let previous = el.scrollLeft;
                        let stableFrames = 0;
                        for (let i = 0; i < 180; i++) {
                            await new Promise(requestAnimationFrame);
                            const current = el.scrollLeft;
                            const stationary = current > 0 && current === previous;
                            stableFrames = stationary ? stableFrames + 1 : 0;
                            if (stableFrames >= 6) return true;
                            previous = current;
                        }
                        return false;
                    }
                """)
                assert settled, (url, "keyboard scrolling did not settle")
                diagram_frame.press("ArrowLeft")
                page.wait_for_function("el => Math.abs(el.scrollLeft) < 1", arg=handle)
                diagram_frame.evaluate("el => el.blur()")
        for scheme in ("default", "slate"):
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
            for index in range(graphics.count()):
                item = graphics.nth(index)
                item.scroll_into_view_if_needed()
                image = item.locator("img").first
                expect(image).to_have_js_property("complete", True)
                image_box = image.evaluate(
                    """img => {
                        const rect = img.getBoundingClientRect();
                        return {width: rect.width, height: rect.height};
                    }"""
                )
                assert image_box["width"] > 0 and image_box["height"] > 0, (
                    url,
                    "figure",
                    index,
                    image_box,
                )
                expect(item).to_be_visible()
                stem = f"{language}-ch{slug}-figure-{index}-{width}-{scheme}"
                capture_figure_frame(item, page, target, stem, capture_style)
                capture_whole_svg(asset_page, image, item, target / f"{stem}-artwork.png")
        body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number in (1, 20):
            summary = solutions.locator("summary")
            summary.press("Enter")
            expect(answers.first).to_be_visible()
            summary.press("Enter")
            expect(answers.first).to_be_hidden()
            assert page.locator("article").evaluate("""
                article => [...article.querySelectorAll(".lab-execution pre")].every(pre => {
                    const fitsVertically = pre.scrollHeight <= pre.clientHeight + 1;
                    const fitsHorizontally = pre.scrollWidth <= pre.clientWidth + 1;
                    const label = document.getElementById(pre.getAttribute("aria-labelledby"));
                    return (fitsVertically && fitsHorizontally) || (pre.tabIndex === 0 && !!label);
                })
            """), url
        if number == 15:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("Transition frequencies")
            transmon = page.locator("#hw-transmon")
            expect(transmon.locator(".qip-result")).to_contain_text("Spacing = 250.000 MHz")
            transmon.locator('[data-field="alpha"]').press("End")
            expect(transmon.locator(".qip-result")).to_contain_text("Spacing = 0.000 MHz")
            transmon.locator(".qip-reset").click()
            expect(transmon.locator(".qip-result")).to_contain_text("f₁₂ = 4.750 GHz")
            transmon.locator('[data-field="alpha"]').fill("-0.15")
            expect(transmon.locator(".qip-result")).to_contain_text("Spacing = 150.000 MHz")
            expect(transmon.locator(".qip-result")).to_contain_text("f₁₂ = 4.850 GHz")
            lifetime = page.locator("#hw-lifetime")
            expect(lifetime.locator(".qip-result")).to_contain_text("C/C₀ = 0.779")
            lifetime.locator('[data-field="t2"]').press("End")
            expect(lifetime.locator(".qip-result")).to_have_text("T₂ > 2T₁")
            lifetime.locator(".qip-reset").click()
            expect(lifetime.locator(".qip-result")).to_contain_text("Tφ = 133.333 µs")
            readout = page.locator("#hw-readout")
            expect(readout.locator(".qip-result")).to_contain_text("Q(1) = 0.386")
            readout.locator('[data-field="e01"]').press("End")
            readout.locator('[data-field="e10"]').press("Home")
            expect(readout.locator(".qip-result")).to_contain_text("amplification = ∞")
            readout.locator(".qip-reset").click()
            readout.locator('[data-field="p1"]').fill("0.6")
            readout.locator('[data-field="e01"]').fill("0.2")
            readout.locator('[data-field="e10"]').fill("0.3")
            expect(readout.locator(".qip-result")).to_contain_text("Q(1) = 0.500")
            expect(readout.locator(".qip-result")).to_contain_text("amplification = 2.000")
            ion = page.locator("#hw-ion")
            expect(ion.locator(".qip-result")).to_contain_text("Concurrence = 1.000")
            ion.locator('[data-field="theta"]').press("Home")
            expect(ion.locator(".qip-result")).to_contain_text("Concurrence = 0.000")
            photon = page.locator("#hw-photon")
            expect(photon.locator(".qip-result")).to_contain_text("P(rail 1) = 0.500")
            photon.locator('[data-field="theta"]').press("End")
            expect(photon.locator(".qip-result")).to_contain_text("P(rail 1) = 1.000")
            rydberg = page.locator("#hw-rydberg")
            expect(rydberg.locator(".qip-result")).to_contain_text("Concurrence = 1.000")
            rydberg.locator('[data-field="v"]').press("Home")
            expect(rydberg.locator(".qip-result")).to_contain_text("Concurrence = 0.000")
            spin = page.locator("#hw-spin")
            expect(spin.locator(".qip-result")).to_contain_text("Phase = 1.580")
            spin.locator('[data-field="time"]').press("Home")
            expect(spin.locator(".qip-result")).to_contain_text("P(1) = 0.000")
            route = page.locator("#hw-route")
            expect(route.locator(".qip-result")).to_contain_text("CX count = 7")
            route.locator('[data-field="restore"]').press("Home")
            expect(route.locator(".qip-result")).to_contain_text("CX count = 4")
            hosts = (transmon, ion, photon, rydberg, spin, route, lifetime, readout)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-15-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-15-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 16:
            expect(panels).to_have_count(8)
            hosts = {
                key: page.locator(f"#nc-{key}")
                for key in (
                    "pauli",
                    "depolarize",
                    "damping",
                    "thermal",
                    "readout",
                    "coherent",
                    "leakage",
                    "fidelity",
                )
            }

            def result(key, value, hosts=hosts):
                expect(hosts[key].locator(".qip-result")).to_contain_text(value)

            def slider(key, index=0, hosts=hosts):
                return hosts[key].locator('input[type="range"]').nth(index)

            result("pauli", "2 Re ρ₀₁ (Z) = 0.6000")
            slider("pauli").press("End")
            result("pauli", "2 Re ρ₀₁ (Z) = -1.0000")
            slider("depolarize").press("End")
            result("depolarize", "P(X,Y,Z) = 0.7500")
            result("depolarize", "Bloch scale = 0.0000")
            result("damping", "ρ₁₁ = 0.3500")
            result("damping", "Re ρ₀₁ = 0.2510")
            slider("damping", 1).press("Home")
            result("damping", "Re ρ₀₁ = 0.0000")
            result("thermal", "Pₑ = 0.8187")
            result("thermal", "C/C₀ = 0.7788")
            slider("thermal", 2).press("End")
            result("thermal", "T₂")
            expect(hosts["thermal"].locator(".qip-bar-row")).to_have_count(0)
            hosts["thermal"].locator(".qip-reset").click()
            result("thermal", "C/C₀ = 0.7788")
            result("readout", "Q(1) = 0.3700")
            slider("readout").press("Home")
            result("readout", "Q(1) = 0.0300")
            slider("readout").press("End")
            result("readout", "Q(1) = 0.8800")
            result("coherent", "P₍coh₎ = 0.2298")
            result("coherent", "P₍stoch₎ = 0.0244")
            slider("coherent", 1).press("Home")
            result("coherent", "P₍coh₎ = 0.0000")
            result("coherent", "P₍stoch₎ = 0.0000")
            result("leakage", "P(leak) = 0.0395")
            result("leakage", "P(computational) = 0.9605")
            survival_label = hosts["leakage"].locator(".qip-bar-row > span").last
            assert survival_label.evaluate("""el => {
                const text = document.createRange();
                text.selectNodeContents(el);
                return text.getClientRects().length === 1
                    && text.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1;
            }"""), url
            noise_figure = page.locator('article img[src$="noise-channels.svg"]')
            expect(noise_figure).to_have_count(1)
            figure_response = page.request.get(noise_figure.evaluate("img => img.src"))
            assert figure_response.ok, url
            figure_source = figure_response.text()
            if language == "fa":
                for label in ("میرایی دامنه", "میرایی فاز", "دپلاریزاسیون", 'xml:lang="fa"'):
                    assert label in figure_source, (url, label)
                assert "Amplitude damping" not in figure_source, url
                assert "\u2066|+⟩\u2069" in hosts["damping"].locator(".qip-insight").inner_text()
            else:
                assert "Amplitude damping" in figure_source, url
            result("fidelity", "F (squared)* = 0.9330")
            slider("fidelity").press("End")
            result("fidelity", "F (squared)* = 0.5000")
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-16-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-16-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for key, host in hosts.items():
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    filename = f"{language}-nc-{key}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 17:
            expect(panels).to_have_count(8)
            hosts = {
                key: page.locator(f"#qecp-{key}")
                for key in (
                    "inverse",
                    "zne",
                    "pec",
                    "echo",
                    "bitflip",
                    "phaseflip",
                    "steane",
                    "logical",
                )
            }

            def result(key, value, hosts=hosts):
                expect(hosts[key].locator(".qip-result")).to_contain_text(value)

            def slider(key, index=0, hosts=hosts):
                return hosts[key].locator('input[type="range"]').nth(index)

            result("inverse", "Raw inferred P(1) = 0.2500")
            slider("inverse").fill("0.02")
            result("inverse", "Raw inferred P(1) = -0.0233")
            slider("inverse", 1).fill("0.9")
            result("inverse", "0.0000")
            undefined = "تعریف‌نشده" if language == "fa" else "undefined"
            result("inverse", f"Raw inferred P(1) = {undefined}")
            result("zne", "E(0) estimate = 0.9868")
            slider("zne").press("Home")
            result("zne", "E(0) estimate = 1.0000")
            result("pec", "Variance factor = 1.5625")
            slider("pec").fill("0.4")
            result("pec", "Variance factor = 25.0000")
            slider("pec").press("End")
            result("pec", f"Variance factor = {undefined}")
            result("echo", "Residual phase = 0.0000")
            slider("echo", 1).fill("0.55")
            result("echo", "Residual phase = -0.2000")
            result("echo", "P(1) after Ramsey analysis = 0.0100")
            slider("bitflip").fill("3")
            result("bitflip", "Syndrome q₄q₃ = 10")
            result("bitflip", "Residual X mask = 7.0000")
            result("bitflip", "Logical failure = 1.0000")
            result("phaseflip", "Syndrome XX = 11")
            slider("phaseflip").fill("3")
            result("phaseflip", "Residual Z mask = 7.0000")
            slider("steane").fill("5")
            slider("steane", 1).fill("5")
            result("steane", "Z-check syndrome = 101")
            result("steane", "X-check syndrome = 101")
            result("logical", "Logical failure = 0.0280")
            slider("logical").press("End")
            result("logical", "Logical failure = 0.5000")
            syndrome_figure = page.locator('article img[src$="syndrome-extraction.svg"]')
            expect(syndrome_figure).to_have_count(1)
            figure_response = page.request.get(syndrome_figure.evaluate("img => img.src"))
            assert figure_response.ok, url
            if language == "fa":
                assert "زوجیت را بسنجید" in figure_response.text(), url
            else:
                assert "Measure parity" in figure_response.text(), url
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-17-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-17-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for key, host in hosts.items():
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    filename = f"{language}-qecp-{key}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 18:
            expect(panels).to_have_count(8)
            hosts = {
                key: page.locator(f"#qp-{key}")
                for key in (
                    "env",
                    "bind",
                    "storage",
                    "method",
                    "primitive",
                    "routing",
                    "qasm",
                    "manifest",
                )
            }

            def result(key, value, hosts=hosts):
                expect(hosts[key].locator(".qip-result")).to_contain_text(value)

            def slider(key, index=0, hosts=hosts):
                return hosts[key].locator('input[type="range"]').nth(index)

            result("env", "Missing = 1")
            slider("env").press("End")
            result("env", "Recorded = 4")
            result("bind", "P(00) = 0.7500")
            slider("bind").press("End")
            result("bind", "P(11) = 1.0000")
            slider("storage").fill("10")
            result("storage", "Statevector = 16384 bytes")
            result("storage", "Density matrix = 16777216 bytes")
            slider("storage").fill("11")
            result("storage", "Statevector = 32768 bytes")
            result("storage", "Density matrix = 67108864 bytes")
            candidate = "گزینه" if language == "fa" else "candidate"
            excluded = (
                "خارج از فرض‌های این درس" if language == "fa" else "not in this lesson's assumptions"
            )
            result("method", f"Stabilizer: {candidate}")
            slider("method").press("Home")
            slider("method", 1).press("End")
            result("method", f"Pure exact vector: {excluded}")
            result("method", f"Stabilizer: {excluded}")
            result("method", f"Density matrix: {candidate}")
            slider("primitive").press("Home")
            result("primitive", "Sample ⟨Z⟩ = 0.5000")
            result("primitive", "95% Hoeffding radius ≤ 0.2716")
            slider("primitive").fill("1600")
            result("primitive", "95% Hoeffding radius ≤ 0.0679")
            slider("primitive", 1).fill("30")
            result("primitive", "Sample ⟨Z⟩ = 0.4000")
            result("primitive", "Exact teaching estimator = 0.5000")
            slider("routing").fill("3")
            result("routing", "Move only: SWAP = 2")
            result("routing", "Move and restore: SWAP = 4")
            result("routing", "Move and restore: CX count = 13")
            result("qasm", "Predicted support (q₁q₀): 00, 11")
            slider("qasm").press("End")
            result("qasm", "cx q[1],q[0];")
            result("qasm", "Predicted support (q₁q₀): 00, 01")
            result("manifest", "Missing = 1")
            slider("manifest").press("End")
            result("manifest", "Present = 6")
            workflow_figure = page.locator('article img[src$="programming-workflow.svg"]')
            expect(workflow_figure).to_have_count(1)
            figure_response = page.request.get(workflow_figure.evaluate("img => img.src"))
            assert figure_response.ok, url
            if language == "fa":
                for label in ("مسئله و مدار", "کامپایل و مقدارگذاری", "اعتبارسنجی و ثبت"):
                    assert label in figure_response.text(), (url, label)
                assert "\u2066RY→CX\u2069" in hosts["bind"].locator(".qip-insight").inner_text()
            else:
                assert "Problem and circuit" in figure_response.text(), url
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-18-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-18-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for key, host in hosts.items():
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    filename = f"{language}-qp-{key}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 19:
            expect(panels).to_have_count(8)
            hosts = {
                key: page.locator(f"#res-{key}")
                for key in (
                    "grover",
                    "decomp",
                    "schedule",
                    "cleanup",
                    "loading",
                    "readout",
                    "fault",
                    "paired",
                )
            }

            def result(key, value, hosts=hosts):
                expect(hosts[key].locator(".qip-result")).to_contain_text(value)

            def slider(key, index=0, hosts=hosts):
                return hosts[key].locator('input[type="range"]').nth(index)

            result("grover", "Oracle queries = 12")
            slider("grover").press("Home")
            result("grover", "Oracle queries = 3")
            result("grover", "Ideal success = 0.961319")
            slider("grover").fill("12")
            result("grover", "Oracle queries = 50")
            slider("decomp").fill("3")
            result("decomp", "Logical CCX = 3")
            result("decomp", "T & T† = 21")
            result("decomp", "\nCX = 18")
            result("schedule", "T count = 4")
            result("schedule", "T stages = 2")
            slider("schedule").press("Home")
            result("schedule", "T stages = 4")
            result("cleanup", "Width incl. ancilla = 5")
            result("cleanup", "Compute CX = 4")
            result("cleanup", "Uncompute CX = 4")
            result("cleanup", "Total CX = 8")
            slider("cleanup").press("Home")
            result("cleanup", "Total CX = 4")
            result("loading", "Dense entries = 1024")
            result("loading", "Complex128 bytes = 16384")
            slider("loading").fill("11")
            result("loading", "Complex128 bytes = 32768")
            result("readout", "Valid per address = 1293")
            result("readout", "Sum of quotas, not total shots = 20688")
            slider("readout", 1).fill("0.1")
            result("readout", "Valid per address = 324")
            result("readout", "Sum of quotas, not total shots = 5184")
            result("fault", "Probability of ≥1 fault = 0.632305")
            result("fault", "Union bound = 1")
            slider("fault").press("Home")
            result("fault", "Probability of ≥1 fault = 0")
            slider("paired").fill("3")
            result("paired", "Matched tasks = 4")
            result("paired", "Mean paired improvement = 0.175000")
            slider("paired").press("Home")
            result("paired", "Matched tasks = 5")
            result("paired", "Mean paired improvement = 0.340000")
            resource_figure = page.locator('article img[src$="resource-accounting.svg"]:visible')
            expect(resource_figure).to_have_count(1)
            figure_response = page.request.get(resource_figure.evaluate("img => img.currentSrc"))
            assert figure_response.ok, url
            if language == "fa":
                for label in ("حسابداری سرتاسری منابع", "آماده‌سازی", "خط پایهٔ همسان"):
                    assert label in figure_response.text(), (url, label)
                assert "\u20667T/6CX\u2069" in hosts["decomp"].locator(".qip-insight").inner_text()
            else:
                assert "End-to-end resource accounting" in figure_response.text(), url
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-19-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-19-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for key, host in hosts.items():
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    filename = f"{language}-res-{key}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 1:
            expect(panels).to_have_count(4)
            expect(panels.first).to_contain_text("Amplitudes:")
            h = page.locator("#intro-hadamard")
            expect(h.locator(".qip-result")).to_contain_text("1.0000")
            h.locator('[data-field="bit"]').select_option("1")
            expect(h.locator(".qip-result")).to_contain_text("-1.0000")
            h.locator('[data-field="gate"]').select_option("0")
            expect(h.locator('[data-value="1"]')).to_have_text("100.0%")
            h.locator(".qip-reset").click()
            phase = page.locator("#intro-interference")
            expect(phase.locator('[data-value="0"]')).to_have_text("75.0%")
            phase.locator('[data-field="stage"]').select_option("1")
            expect(phase.locator("[data-stage-view]")).to_contain_text("0.5000")
            expect(phase.locator("[data-stage-view]")).to_contain_text("Re")
            expect(phase.locator("[data-stage-marker]")).to_have_attribute("d", "M125 53h38")
            expect(phase.locator('[data-value="0"]')).to_have_text("75.0%")
            phase.locator('[data-field="phase"]').press("Home")
            expect(phase.locator('[data-value="0"]')).to_have_text("100.0%")
            phase.locator(".qip-reset").click()
            expect(phase.locator('[data-field="stage"]')).to_have_value("2")
            shot = page.locator("#intro-shots")
            shot.locator('[data-field="shots"]').select_option("32")
            expect(shot.locator(".qip-result")).to_contain_text("N = 32")
            shot.locator('[data-field="seed"]').fill("0")
            expect(shot.locator(".qip-result")).to_have_text("—")
            shot.locator(".qip-reset").click()
            expect(shot.locator(".qip-result")).to_contain_text("N = 1024")
            bell = page.locator("#intro-bell")
            expect(bell.locator('[data-value="3"]')).to_have_text("50.0%")
            bell.locator('[data-field="basis"]').select_option("X")
            expect(bell.locator("[data-compare] tbody tr").nth(1)).to_contain_text("25.0%")
            bell.locator(".qip-reset").click()
            expect(bell.locator('[data-field="basis"]')).to_have_value("Z")
            bell.locator('[data-field="cx"]').select_option("0")
            expect(bell.locator('[data-value="2"]')).to_have_text("50.0%")
            expect(bell.locator('[data-value="3"]')).to_have_text("0.0%")
            for host in (h, phase, shot, bell):
                assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                host.locator(".qip-reset").click()
            # Capture complete experiments, not just the final scrolled viewport.
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            # Hide only fixed site chrome during isolated element captures; the live
            # page and public audit are unchanged. Keep a normal viewport capture too.
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                reset_fg = "rgb(186, 205, 221)" if scheme == "slate" else "rgb(70, 91, 112)"
                for host in (h, phase, shot, bell):
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    expect(host.locator(".qip-reset")).to_have_css("color", reset_fg)
                    host.screenshot(path=str(target / filename), style=capture_style)
                # Capture a distinct intermediate state with a nontrivial complex phase.
                phase.locator('[data-field="stage"]').select_option("1")
                expect(phase.locator("[data-stage-view]")).to_contain_text("0.5000")
                phase.scroll_into_view_if_needed()
                page.mouse.move(0, 0)
                phase.screenshot(
                    path=str(target / f"{language}-intro-interference-stage1-{width}-{scheme}.png"),
                    style=capture_style,
                )
                phase.locator(".qip-reset").click()
                bell.locator('[data-field="basis"]').select_option("X")
                expect(bell.locator("[data-compare] tbody tr").nth(1)).to_contain_text("25.0%")
                filename = f"{language}-intro-bell-X-{width}-{scheme}.png"
                bell.screenshot(path=str(target / filename), style=capture_style)
                bell.locator(".qip-reset").click()
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
            page.screenshot(path=str(target / f"{language}-intro-practical-{width}.png"))
        if number == 2:
            expect(panels).to_have_count(7)
            expect(panels.first).to_contain_text("Modulus:")
            c = page.locator("#math-complex")
            expect(c.locator(".qip-result")).to_contain_text("45.0000°")
            c.locator('[data-field="a"]').press("Home")
            expect(c.locator(".qip-result")).to_contain_text("-4.0000")
            c.locator(".qip-reset").click()
            inner = page.locator("#math-inner")
            expect(inner.locator('[data-value="0"]')).to_have_text("0.0%")
            inner.locator('[data-field="phi"]').press("Home")
            expect(inner.locator('[data-value="0"]')).to_have_text("100.0%")
            spectral = page.locator("#math-spectral")
            spectral.locator('[data-field="gate"]').select_option("S")
            expect(spectral.locator(".qip-result")).to_contain_text("Hermitian: false")
            tensor = page.locator("#math-tensor")
            expect(tensor.locator('[data-value="1"]')).to_have_text("50.0%")
            expect(tensor.locator('[data-value="3"]')).to_have_text("50.0%")
            rotation = page.locator("#math-rotation")
            expect(rotation.locator('[data-value="1"]')).to_have_text("25.0%")
            rotation.locator('[data-field="theta"]').press("End")
            expect(rotation.locator('[data-value="1"]')).to_have_text("0.0%")
            stats = page.locator("#math-statistics")
            expect(stats.locator(".qip-result")).to_contain_text("Var(X) = 0.7500")
            stats.locator('[data-field="n"]').select_option("256")
            expect(stats.locator(".qip-result")).to_contain_text("SE(mean) = 0.0541")
            svd = page.locator("#math-svd")
            original_tile = svd.locator('.qip-math-tile:has([data-math-view="original"])')
            approximation_tile = svd.locator('.qip-math-tile:has([data-math-view="approx"])')
            residual_tile = svd.locator('.qip-math-tile:has([data-math-view="residual"])')
            if width == 390:
                original_box = original_tile.bounding_box()
                approximation_box = approximation_tile.bounding_box()
                residual_box = residual_tile.bounding_box()
                assert original_box and approximation_box and residual_box, url
                assert abs(original_box["y"] - approximation_box["y"]) <= 2, url
                assert residual_box["y"] > original_box["y"], url
                assert residual_box["width"] > original_box["width"], url
            for key in ("original", "approx", "residual"):
                matrix = svd.locator(f'[data-math-view="{key}"] .qip-math-heat')
                expect(matrix).to_have_css("direction", "ltr")
                expect(matrix.locator("span")).to_have_count(4)
            expect(svd.locator(".qip-result")).to_contain_text("Frobenius error = 1.0000")
            svd.locator('[data-field="k"]').select_option("2")
            expect(svd.locator(".qip-result")).to_contain_text("Frobenius error = 0.0000")
            svd.locator(".qip-reset").click()
            expect(svd.locator('[data-math-view="energy"]')).to_contain_text("90.0%")
            svd.locator('[data-field="a"]').press("Home")
            svd.locator('[data-field="b"]').press("Home")
            expect(svd.locator(".qip-result")).to_contain_text("Retained energy = undefined")
            svd.locator(".qip-reset").click()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in (c, inner, spectral, tensor, rotation, stats, svd):
                    host.locator(".qip-reset").click()
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
            page.screenshot(path=str(target / f"{language}-math-practical-{width}.png"))
            # Keep pointer access during upward scroll; retain a native keyboard return link.
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-02-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-02-start")).to_be_focused()
        if number == 3:
            expect(panels).to_have_count(6)
            expect(panels.first).to_contain_text("Born probabilities:")
            born = page.locator("#qm-born")
            expect(born.locator('[data-value="1"]')).to_have_text("70.0%")
            born.locator('[data-field="p"]').press("End")
            expect(born.locator(".qip-result")).to_contain_text("undefined")
            born.locator(".qip-reset").click()
            obs = page.locator("#qm-observe")
            expect(obs.locator(".qip-result")).to_contain_text("⟨Y⟩ = 1.0000")
            obs.locator('[data-field="axis"]').select_option("X")
            expect(obs.locator('[data-value="0"]')).to_have_text("50.0%")
            evolution = page.locator("#qm-evolve")
            expect(evolution.locator(".qip-result")).to_contain_text("ωt = 1.5800")
            evolution.locator('[data-field="omega"]').press("Home")
            expect(evolution.locator('[data-value="1"]')).to_have_text("0.0%")
            evolution.locator('[data-field="extra"]').select_option("90")
            expect(evolution.locator('[data-value="2"]')).to_have_text("50.0%")
            expect(evolution.locator('[data-value="1"]')).to_have_text("0.0%")
            evolution.locator(".qip-reset").click()
            expect(evolution.locator('[data-field="extra"]')).to_have_value("0")
            uncertainty = page.locator("#qm-uncertainty")
            expect(uncertainty.locator(".qip-result")).to_contain_text("ΔY ΔZ = 1.0000")
            uncertainty.locator('[data-field="p"]').press("End")
            expect(uncertainty.locator(".qip-result")).to_contain_text("|⟨X⟩| = 0.0000")
            composite = page.locator("#qm-composite")
            expect(composite.locator(".qip-result")).to_contain_text("Local purity = 0.5000")
            composite.locator('[data-field="p"]').press("End")
            expect(composite.locator(".qip-result")).to_contain_text("Local purity = 1.0000")
            damping = page.locator("#qm-damping")
            expect(damping.locator(".qip-result")).to_contain_text("Purity = 0.6250")
            damping.locator('[data-field="gamma"]').press("End")
            expect(damping.locator('[data-value="0"]')).to_have_text("100.0%")
            for host in (born, obs, evolution, uncertainty, composite, damping):
                dimensions = host.evaluate(
                    "(el) => ({id:el.id, scroll:el.scrollWidth, client:el.clientWidth})"
                )
                if dimensions["scroll"] > dimensions["client"] + 2:
                    page.screenshot(path=str(target / f"{language}-{dimensions['id']}-{width}.png"))
                    raise AssertionError((url, width, dimensions))
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-03-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-03-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in (born, obs, evolution, uncertainty, composite, damping):
                    reset = host.locator(".qip-reset")
                    reset.click()
                    page.mouse.move(0, 0)
                    expect(reset).to_have_css("transition-duration", "0s")
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(
                        path=str(target / filename),
                        style=".md-header, .md-tabs { visibility: hidden !important; }",
                    )
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
            page.screenshot(path=str(target / f"{language}-mechanics-practical-{width}.png"))
        if number == 4:
            expect(panels).to_have_count(7)
            expect(panels.first).to_contain_text("State amplitudes:")
            state = page.locator("#qb-state")
            expect(state.locator('[data-value="0"]')).to_have_text("75.0%")
            expect(state.locator('[data-value="2"]')).to_have_text("50.0%")
            state.locator('[data-field="phi"]').press("Home")
            expect(state.locator('[data-value="0"]')).to_have_text("75.0%")
            expect(state.locator('[data-value="2"]')).to_have_text("93.3%")
            state.locator(".qip-reset").click()
            state.locator('[data-field="theta"]').press("End")
            expect(state.locator('[data-value="1"]')).to_have_text("100.0%")
            state.locator(".qip-reset").click()
            phase = page.locator("#qb-phase")
            phase.locator('[data-field="global"]').press("End")
            expect(phase.locator('[data-value="0"]')).to_have_text("100.0%")
            phase.locator('[data-field="relative"]').press("Home")
            phase.locator('[data-field="relative"]').press("ArrowRight")
            expect(phase.locator('[data-value="1"]')).to_have_text("50.0%")
            bloch = page.locator("#qb-bloch")
            expect(bloch.locator(".qip-result")).to_contain_text("0.6124")
            bloch.locator('[data-field="theta"]').press("Home")
            expect(bloch.locator('[data-value="2"]')).to_have_text("100.0%")
            basis = page.locator("#qb-basis")
            expect(basis.locator('[data-value="0"]')).to_have_text("100.0%")
            basis.locator('[data-field="axis"]').select_option("Z")
            expect(basis.locator('[data-value="0"]')).to_have_text("50.0%")
            mixed = page.locator("#qb-mixed")
            mixed.locator('[data-field="r"]').press("Home")
            expect(mixed.locator(".qip-result")).to_contain_text("Purity = 0.5000")
            expect(mixed.locator('[data-value="1"]')).to_have_text("50.0%")
            expect(mixed.locator('[data-value="2"]')).to_have_text("50.0%")
            mixed.locator('[data-field="r"]').fill("0.5")
            expect(mixed.locator(".qip-result")).to_contain_text("Purity = 0.6250")
            expect(mixed.locator('[data-value="1"]')).to_have_text("75.0%")
            expect(mixed.locator('[data-value="2"]')).to_have_text("50.0%")
            qudit = page.locator("#qb-qudit")
            expect(qudit.locator(".qip-bar-row")).to_have_count(3)
            qudit.locator('[data-field="d"]').select_option("5")
            expect(qudit.locator(".qip-bar-row")).to_have_count(5)
            expect(qudit.locator('[data-value="4"]')).to_have_text("20.0%")
            intensity = page.locator("#qb-intensity")
            expect(intensity.locator(".qip-result")).to_contain_text("P(1) = 0.2500")
            intensity.locator('[data-field="max"]').select_option("255")
            intensity.locator('[data-field="value"]').press("End")
            expect(intensity.locator(".qip-result")).to_contain_text("Reconstructed I = 255.0000")
            for host in (state, phase, bloch, basis, mixed, qudit, intensity):
                dimensions = host.evaluate(
                    "(el) => ({id:el.id, scroll:el.scrollWidth, client:el.clientWidth})"
                )
                assert dimensions["scroll"] <= dimensions["client"] + 2, (url, width, dimensions)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-04-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-04-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in (state, phase, bloch, basis, mixed, qudit, intensity):
                    reset = host.locator(".qip-reset")
                    reset.click()
                    page.mouse.move(0, 0)
                    expect(reset).to_have_css("transition-duration", "0s")
                    panel_id = host.get_attribute("id")
                    host.screenshot(
                        path=str(target / f"{language}-{panel_id}-{width}-{scheme}.png"),
                        style=".md-header, .md-tabs { visibility: hidden !important; }",
                    )
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 5:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("Uniform amplitudes:")
            uniform = page.locator("#ph-uniform")
            expect(uniform.locator('[data-value="0"]')).to_have_text("12.5%")
            uniform.locator('[data-field="n"]').select_option("4")
            expect(uniform.locator(".qip-bar-row")).to_have_count(16)
            uniform.locator(".qip-reset").click()
            expect(uniform.locator(".qip-bar-row")).to_have_count(8)
            phase = page.locator("#ph-interference")
            expect(phase.locator('[data-value="0"]')).to_have_text("75.0%")
            phase.locator('[data-field="phi"]').press("Home")
            expect(phase.locator('[data-value="0"]')).to_have_text("100.0%")
            correlation = page.locator("#ph-correlation")
            correlation.locator('[data-field="lambda"]').press("Home")
            expect(correlation.locator(".qip-result")).to_contain_text("⟨XX⟩ = 0.0000")
            expect(correlation.locator('[data-value="3"]')).to_have_text("50.0%")
            coherence = page.locator("#ph-coherence")
            expect(coherence.locator(".qip-result")).to_contain_text("Purity = 0.5800")
            coherence.locator('[data-field="eta"]').press("Home")
            expect(coherence.locator('[data-value="0"]')).to_have_text("50.0%")
            clone = page.locator("#ph-clone")
            expect(clone.locator(".qip-result")).to_contain_text("Fidelity = 0.5000")
            clone.locator('[data-field="theta"]').press("End")
            expect(clone.locator(".qip-result")).to_contain_text("Fidelity = 1.0000")
            signal = page.locator("#ph-signal")
            signal.locator('[data-field="theta"]').press("End")
            expect(signal.locator('[data-value="0"]')).to_have_text("50.0%")
            expect(signal.locator('[data-value="2"]')).to_have_text("0.0%")
            transfer = page.locator("#ph-transfer")
            expect(transfer.locator('[data-value="1"]')).to_have_text("100.0%")
            transfer.locator('[data-field="theta"]').press("Home")
            expect(transfer.locator('[data-value="0"]')).to_have_text("100.0%")
            kickback = page.locator("#ph-kickback")
            kickback.locator('[data-field="mask"]').select_option("1")
            expect(kickback.locator('[data-value="1"]')).to_have_text("100.0%")
            expect(correlation.locator("[data-ph-view]")).to_contain_text("25.0%")
            expect(clone.locator("[data-ph-view]")).to_contain_text("100.0%")
            expect(kickback.locator("[data-ph-view]")).to_contain_text("−1")
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-05-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-05-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            hosts = (uniform, phase, correlation, coherence, clone, signal, transfer, kickback)
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    reset = host.locator(".qip-reset")
                    reset.click()
                    expect(reset).to_have_css("transition-duration", "0s")
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 6:
            expect(panels).to_have_count(7)
            expect(panels.first).to_contain_text("Basis index:")
            register = page.locator("#mq-register")
            expect(register.locator(".qip-result")).to_contain_text("j = 9")
            register.locator('[data-field="q"]').select_option("3")
            expect(register.locator(".qip-result")).to_contain_text("j = 17")
            expect(register.locator(".qip-result")).to_contain_text("(a | w) = 10 | 001")
            register.locator(".qip-reset").click()
            expect(register.locator(".qip-result")).to_contain_text("j = 9")
            bell = page.locator("#mq-bell")
            bell.locator('[data-field="k"]').select_option("3")
            expect(bell.locator(".qip-result")).to_contain_text("⟨XX⟩ = -1")
            expect(bell.locator('[data-value="1"]')).to_have_text("50.0%")
            tripartite = page.locator("#mq-tripartite")
            tripartite.locator('[data-field="kind"]').select_option("1")
            expect(tripartite.locator(".qip-result")).to_contain_text("Negativity = 0.2060")
            schmidt = page.locator("#mq-schmidt")
            expect(schmidt.locator(".qip-result")).to_contain_text("Entropy = 0.8113")
            schmidt.locator('[data-field="theta"]').press("Home")
            expect(schmidt.locator(".qip-result")).to_contain_text("Entropy = 0.0000")
            ancilla = page.locator("#mq-ancilla")
            expect(ancilla.locator(".qip-result")).to_contain_text("⟨X on q1⟩ = 0")
            ancilla.locator('[data-field="stage"]').select_option("2")
            expect(ancilla.locator(".qip-result")).to_contain_text("⟨X on q1⟩ = 1")
            encoding = page.locator("#mq-encoding")
            expect(encoding.locator(".qip-result")).to_contain_text("Indices = [0, 3, 5, 6]")
            encoding.locator('[data-field="mask"]').press("End")
            expect(encoding.locator(".qip-result")).to_contain_text("Indices = [1, 3, 5, 7]")
            readout = page.locator("#mq-readout")
            expect(readout.locator(".qip-result")).to_contain_text("c1c0 = 01")
            readout.locator('[data-field="swap"]').select_option("0")
            expect(readout.locator(".qip-result")).to_contain_text("c1c0 = 10")
            for host in (register, bell, tripartite, schmidt, ancilla, encoding, readout):
                dimensions = host.evaluate(
                    "(el) => ({id:el.id, scroll:el.scrollWidth, client:el.clientWidth})"
                )
                assert dimensions["scroll"] <= dimensions["client"] + 2, (url, width, dimensions)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-06-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-06-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in (register, bell, tripartite, schmidt, ancilla, encoding, readout):
                    reset = host.locator(".qip-reset")
                    reset.click()
                    page.mouse.move(0, 0)
                    expect(reset).to_have_css("transition-duration", "0s")
                    panel_id = host.get_attribute("id")
                    host.screenshot(
                        path=str(target / f"{language}-{panel_id}-{width}-{scheme}.png"),
                        style=".md-header, .md-tabs { visibility: hidden !important; }",
                    )
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 7:
            expect(panels).to_have_count(10)
            fixed = page.locator("#gt-fixed")
            expect(fixed.locator(".qip-result")).to_contain_text("0.7071")
            fixed.locator('[data-field="gate"]').select_option("Y")
            expect(fixed.locator(".qip-result")).to_contain_text("|1⟩: 0.0000 + (1.0000)i")
            fixed.locator('[data-field="input"]').select_option("-1")
            fixed.locator('[data-field="gate"]').select_option("T")
            expect(fixed.locator(".qip-result")).to_contain_text("P(X+) = 0.8536")
            expect(fixed.locator("[data-x-readout]")).to_contain_text("85.4%")
            fixed.locator('[data-field="gate"]').select_option("Z")
            expect(fixed.locator(".qip-result")).to_contain_text("P(X+) = 0.0000")
            fixed.locator(".qip-reset").click()
            rotation = page.locator("#gt-rotation")
            expect(rotation.locator(".qip-result")).to_contain_text("|1⟩: 0.5000")
            theta_slider = rotation.locator('[data-field="theta"]')
            theta_value = theta_slider.locator("..").locator(".qip-current-value")
            expect(theta_value).to_have_text("60")
            theta_slider.press("End")
            expect(theta_value).to_have_text("360")
            expect(rotation.locator("[data-x-readout]")).to_contain_text("50.0%")
            rotation.locator(".qip-reset").click()
            expect(theta_value).to_have_text("60")
            euler = page.locator("#gt-euler")
            expect(euler.locator(".qip-result")).to_contain_text("Σ P = 1.0000")
            controlled = page.locator("#gt-controlled")
            expect(controlled.locator(".qip-result")).to_contain_text("|11⟩: 1.0000")
            exchange = page.locator("#gt-exchange")
            exchange.locator('[data-field="gate"]').select_option("iSWAP")
            expect(exchange.locator(".qip-result")).to_contain_text("|10⟩: 0.0000 + (1.0000)i")
            interaction = page.locator("#gt-interaction")
            expect(interaction.locator(".qip-result")).to_contain_text("|11⟩: 0.0000 + (-0.7071)i")
            triple = page.locator("#gt-triple")
            expect(triple.locator(".qip-result")).to_contain_text("|111⟩: 1.0000")
            multiple = page.locator("#gt-multiple")
            expect(multiple.locator(".qip-result")).to_contain_text("|1111⟩: 1.0000")
            multiple.locator('[data-field="gate"]').select_option("RY")
            expect(multiple.locator(".qip-result")).to_contain_text("|1111⟩: 0.5000")
            opened = page.locator("#gt-open")
            expect(opened.locator(".qip-result")).to_contain_text("|110⟩: 1.0000")
            opened.locator('[data-field="pattern"]').select_option("0")
            expect(opened.locator(".qip-result")).to_contain_text("|010⟩: 1.0000")
            clifford = page.locator("#gt-clifford")
            expect(clifford.locator(".qip-result")).to_contain_text("0.7071 X + 0.7071 Y")
            clifford.locator('[data-field="gate"]').select_option("H")
            expect(clifford.locator(".qip-result")).to_contain_text("1.0000 Z")
            hosts = (
                fixed,
                rotation,
                euler,
                controlled,
                exchange,
                interaction,
                triple,
                multiple,
                opened,
                clifford,
            )
            expect(fixed.locator(".qip-gt-table tbody tr")).to_have_count(2)
            expect(opened.locator(".qip-gt-circuit")).to_be_visible()
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-07-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-07-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 8:
            expect(panels).to_have_count(9)
            expect(panels.first).to_contain_text("Combined operator:")
            compose = page.locator("#cd-compose")
            expect(compose.locator(".qip-result")).to_contain_text("[0.0000, 1.0000]")
            compose.locator('[data-field="inverse"]').select_option("1")
            expect(compose.locator(".qip-result")).to_contain_text("[1.0000, 0.0000]")
            compose.locator('[data-field="word"]').select_option("XH")
            compose.locator('[data-field="inverse"]').select_option("2")
            expect(compose.locator(".qip-result")).to_contain_text("X → H → X → H")
            expect(compose.locator(".qip-result")).to_contain_text("[0.0000, -1.0000]")
            compose.locator('[data-field="inverse"]').select_option("1")
            expect(compose.locator(".qip-result")).to_contain_text("[1.0000, 0.0000]")
            adder = page.locator("#cd-adder")
            expect(adder.locator(".qip-result")).to_contain_text("Index = 11")
            adder.locator('[data-field="undo"]').select_option("1")
            expect(adder.locator(".qip-result")).to_contain_text("Index = 3")
            workspace = page.locator("#cd-workspace")
            expect(workspace.locator(".qip-result")).to_contain_text("P(q2=1) = 0.0000")
            workspace.locator('[data-field="stage"]').select_option("2")
            expect(workspace.locator(".qip-result")).to_contain_text("P(q2=1) = 0.5000")
            oracle = page.locator("#cd-oracle")
            expect(oracle.locator(".qip-result")).to_contain_text("0.5000, 0.5000, -0.5000")
            mux = page.locator("#cd-mux")
            mux_result = mux.locator(".qip-result")
            mux_block = mux.locator('[data-mux-indices="block"]')
            mux_support = mux.locator('[data-mux-indices="support"]')
            angle = mux.locator('[data-field="angle"]')
            expect(mux_block).to_have_attribute("dir", "ltr")
            expect(mux_support).to_have_attribute("dir", "ltr")
            expect(mux_block).to_have_text("1, 5")
            expect(mux_support).to_have_text("1, 5")
            expect(mux_result).to_contain_text("P(target=1 | address) = 0.2500")
            angle.press("End")
            expect(mux_block).to_have_text("1, 5")
            expect(mux_support).to_have_text("5")
            expect(mux_result).to_contain_text("P(target=1 | address) = 1.0000")
            angle.press("Home")
            expect(mux_block).to_have_text("1, 5")
            expect(mux_support).to_have_text("1")
            expect(mux_result).to_contain_text("P(target=1 | address) = 0.0000")
            binding = page.locator("#cd-binding")
            expect(binding.locator(".qip-result")).to_contain_text("P(1) = 0.2500")
            binding.locator('[data-field="angle"]').press("Home")
            expect(binding.locator(".qip-result")).to_contain_text("P(1) = 0.0000")
            dynamic = page.locator("#cd-dynamic")
            expect(dynamic.locator(".qip-result")).to_contain_text("⟨XX⟩ = 0.0000")
            dynamic.locator('[data-field="coherent"]').select_option("1")
            expect(dynamic.locator(".qip-result")).to_contain_text("⟨XX⟩ = 1.0000")
            reset = page.locator("#cd-reset")
            expect(reset.locator(".qip-result")).to_contain_text("Purity = 0.5000")
            reset.locator('[data-field="reset"]').select_option("0")
            expect(reset.locator(".qip-result")).to_contain_text("Purity = 1.0000")
            resources = page.locator("#cd-resources")
            expect(resources.locator(".qip-result")).to_contain_text("10 U + 6 CX")
            resources.locator('[data-field="k"]').press("End")
            expect(resources.locator(".qip-result")).to_contain_text("73 U + 48 CX")
            hosts = (compose, adder, workspace, oracle, mux, binding, dynamic, reset, resources)
            expect(dynamic.locator(".qip-cd-density span")).to_have_count(16)
            density_basis = dynamic.locator("h4 bdi")
            expect(density_basis).to_have_attribute("dir", "ltr")
            expect(density_basis).to_have_text("00, 01, 10, 11")
            expect(dynamic.locator(".qip-cd-density span").nth(3)).to_have_text("0.5000")
            expect(reset.locator(".qip-cd-density span").nth(3)).to_have_text("0.5000")
            expect(compose.locator(".qip-cd-circuit")).to_be_visible()
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-08-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-08-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 9:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("Y probabilities:")
            basis = page.locator("#ms-basis")
            expect(basis.locator(".qip-result")).to_contain_text("⟨Y⟩ = 1.0000")
            basis.locator('[data-field="axis"]').select_option("X")
            expect(basis.locator(".qip-result")).to_contain_text("⟨X⟩ = 0.0000")
            partial = page.locator("#ms-partial")
            result = partial.locator(".qip-result")
            nonselective_label = (
                "قطر ماتریس چگالی پس از اندازه‌گیریِ غیرگزینشی"
                if language == "fa"
                else "Nonselective post-measurement density diagonal"
            )
            conditional_label = (
                "قطر ماتریس چگالی شرطی پس از اندازه‌گیری"
                if language == "fa"
                else "Conditional post-measurement density diagonal"
            )
            expect(result).to_contain_text(nonselective_label)
            partial.locator('[data-field="p"]').press("End")
            partial.locator('[data-field="branch"]').select_option("1")
            expect(result).to_contain_text(conditional_label)
            expect(result).to_contain_text("undefined")
            expect(partial.locator(".qip-bar-row")).to_have_count(0)
            partial.locator(".qip-reset").click()
            expect(result).to_contain_text(nonselective_label)
            expect(result).to_contain_text("0.5000")
            trine = page.locator("#ms-trine")
            expect(trine.locator(".qip-bar-row").first).to_contain_text("66.7%")
            shots = page.locator("#ms-shots")
            expect(shots.locator(".qip-result")).to_contain_text("p = 0.2500")
            shots.locator('[data-field="theta"]').press("Home")
            expect(shots.locator(".qip-result")).to_contain_text("p_hat = 0.0000")
            confidence = page.locator("#ms-confidence")
            expect(confidence.locator(".qip-result")).to_contain_text("Sufficient N = 738")
            confidence.locator('[data-field="n"]').select_option("10000")
            expect(confidence.locator(".qip-result")).to_contain_text("[0.2364, 0.2636]")
            coverage = page.locator("#ms-coverage")
            expect(coverage.locator(".qip-result")).to_contain_text("Sufficient N = 93")
            coverage.locator('[data-field="n"]').press("Home")
            expect(coverage.locator(".qip-result")).to_contain_text("P(all seen) = 0.0000")
            tomography = page.locator("#ms-tomography")
            expect(tomography.locator(".qip-result")).to_contain_text("-0.1928")
            expect(tomography.locator(".qip-result")).to_contain_text(
                "Projected min eigenvalue = 0.0000"
            )
            shadow = page.locator("#ms-shadow")
            expect(shadow.locator(".qip-result")).to_contain_text("True ⟨Z⟩ = 1")
            shadow.locator('[data-field="n"]').select_option("32")
            expect(shadow.locator(".qip-result")).to_contain_text("SE = 0.2500")
            hosts = (basis, partial, trine, shots, confidence, coverage, tomography, shadow)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-09-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-09-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 10:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("Pure density:")
            purity = page.locator("#qi-purity")
            expect(purity.locator(".qip-result")).to_contain_text("Purity = 1.0000")
            purity.locator('[data-field="r"]').fill("0.6")
            expect(purity.locator(".qip-result")).to_contain_text("Purity = 0.6800")
            expect(purity.locator(".qip-result")).to_contain_text("Spectrum = 0.8000, 0.2000")
            purity.locator('[data-field="r"]').press("Home")
            expect(purity.locator(".qip-result")).to_contain_text("Purity = 0.5000")
            mutual = page.locator("#qi-mutual")
            expect(mutual.locator(".qip-result")).to_contain_text("I(A:B) = 2.0000")
            mutual.locator('[data-field="mode"]').select_option("0")
            expect(mutual.locator(".qip-result")).to_contain_text("I(A:B) = 1.0000")
            entropy = page.locator("#qi-entropy")
            expect(entropy.locator(".qip-result")).to_contain_text("von Neumann S = 0.0000")
            expect(entropy.locator(".qip-result")).to_contain_text("Z outcome H = 1.0000")
            distance = page.locator("#qi-distance")
            expect(distance.locator(".qip-result")).to_contain_text("Squared F = 0.5000")
            distance.locator('[data-field="theta"]').press("End")
            expect(distance.locator(".qip-result")).to_contain_text("Trace D = 1.0000")
            helstrom = page.locator("#qi-helstrom")
            expect(helstrom.locator(".qip-result")).to_contain_text("P(success) = 0.8536")
            helstrom.locator('[data-field="theta"]').press("Home")
            expect(helstrom.locator(".qip-result")).to_contain_text("P(success) = 0.5000")
            channel = page.locator("#qi-channel")
            expect(channel.locator(".qip-result")).to_contain_text("Choi eigenvalues = 1.7000")
            channel.locator('[data-field="gamma"]').press("End")
            expect(channel.locator(".qip-result")).to_contain_text("Purity = 1.0000")
            holevo = page.locator("#qi-holevo")
            expect(holevo.locator(".qip-result")).to_contain_text("χ = 0.6009")
            holevo.locator('[data-field="theta"]').press("End")
            expect(holevo.locator(".qip-result")).to_contain_text("χ = 1.0000")
            chsh = page.locator("#qi-chsh")
            expect(chsh.locator(".qip-result")).to_contain_text("CHSH = 2.8284")
            chsh.locator('[data-field="v"]').fill("0.4")
            expect(chsh.locator(".qip-result")).to_contain_text("CHSH = 1.9799")
            chsh.locator('[data-field="v"]').press("Home")
            expect(chsh.locator(".qip-result")).to_contain_text("CHSH = 1.4142")
            hosts = (purity, mutual, entropy, distance, helstrom, channel, holevo, chsh)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-10-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-10-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 11:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("Recovered density:")
            average = page.locator("#qp-average")
            expect(average.locator(".qip-result")).to_contain_text("F = 0.5000")
            average.locator('[data-field="received"]').select_option("1")
            expect(average.locator(".qip-result")).to_contain_text("F = 1.0000")
            average.locator(".qip-reset").click()
            expect(average.locator('[data-field="received"]')).to_have_value("0")
            expect(average.locator(".qip-result")).to_contain_text("F = 0.5000")
            branch = page.locator("#qp-branch")
            expect(branch.locator(".qip-result")).to_contain_text("Branch probability = 0.2500")
            branch.locator('[data-field="correct"]').select_option("1")
            expect(branch.locator(".qip-result")).to_contain_text("F = 1.0000")
            dense = page.locator("#qp-dense")
            expect(dense.locator(".qip-result")).to_contain_text("Decoded index = 3")
            dense.locator('[data-field="a"]').select_option("0")
            expect(dense.locator(".qip-result")).to_contain_text("Decoded index = 2")
            swapping = page.locator("#qp-swapping")
            expect(swapping.locator(".qip-result")).to_contain_text("Correction: XZ")
            swapping.locator('[data-field="correct"]').select_option("1")
            expect(swapping.locator(".qip-bar-row").first).to_contain_text("50.0%")
            swap = page.locator("#qp-swap")
            expect(swap.locator(".qip-result")).to_contain_text("Ancilla P(0) = 0.7500")
            swap.locator('[data-field="theta"]').press("End")
            expect(swap.locator(".qip-result")).to_contain_text("Ancilla P(0) = 0.5000")
            hadamard = page.locator("#qp-hadamard")
            expect(hadamard.locator(".qip-result")).to_contain_text("2P(0) − 1 = 1.0000")
            hadamard.locator('[data-field="imag"]').select_option("0")
            expect(hadamard.locator(".qip-result")).to_contain_text("2P(0) − 1 = 0.0000")
            bb84 = page.locator("#qp-bb84")
            expect(bb84.locator(".qip-result")).to_contain_text("QBER = 0.2500")
            bb84.locator('[data-field="f"]').press("Home")
            expect(bb84.locator(".qip-result")).to_contain_text("QBER = 0.0000")
            e91 = page.locator("#qp-e91")
            expect(e91.locator(".qip-result")).to_contain_text("CHSH = 2.8284")
            e91.locator('[data-field="v"]').fill("0.4")
            expect(e91.locator(".qip-result")).to_contain_text("CHSH = 1.9799")
            e91.locator('[data-field="v"]').press("Home")
            expect(e91.locator(".qip-result")).to_contain_text("CHSH = 1.4142")
            hosts = (average, branch, dense, swapping, swap, hadamard, bb84, e91)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-11-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-11-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 12:
            expect(panels).to_have_count(9)
            expect(panels.first).to_contain_text("Basis probabilities:")
            word = page.locator("#enc-word")
            expect(word.locator(".qip-result")).to_contain_text("|101⟩")
            word.locator('[data-field="n"]').select_option("1")
            expect(word.locator(".qip-result")).to_contain_text("|1⟩")
            word.locator(".qip-reset").click()
            expect(word.locator(".qip-result")).to_contain_text("|101⟩")
            amplitude = page.locator("#enc-amplitude")
            expect(amplitude.locator(".qip-result")).to_contain_text("Norm = 5.3852")
            angle = page.locator("#enc-angle")
            expect(angle.locator(".qip-result")).to_contain_text("Decoded x = 0.5000")
            angle.locator('[data-field="x"]').press("End")
            expect(angle.locator(".qip-result")).to_contain_text("Decoded x = 1.0000")
            phase = page.locator("#enc-phase")
            expect(phase.locator(".qip-bar-row").first).to_contain_text("25.0%")
            phase.locator('[data-field="read"]').select_option("H⊗H")
            expect(phase.locator(".qip-bar-row").first).to_contain_text("0.0%")
            phase.locator(".qip-reset").click()
            expect(phase.locator(".qip-bar-row").first).to_contain_text("25.0%")
            probability = page.locator("#enc-probability")
            expect(probability.locator(".qip-result")).to_contain_text("0.1000, 0.2000")
            for name in ("v0", "v1"):
                probability.locator(f'[data-field="{name}"]').press("Home")
            expect(probability.locator(".qip-result")).to_contain_text("skip (unreachable)")
            frqi = page.locator("#enc-frqi")
            expect(frqi.locator(".qip-result")).to_contain_text("Decoded intensity = 85.0000")
            frqi.locator('[data-field="shots"]').select_option("1")
            frqi.locator('[data-field="address"]').select_option("3")
            expect(frqi.locator(".qip-result")).to_contain_text("Sampled intensity = missing")
            neqr = page.locator("#enc-neqr")
            expect(neqr.locator(".qip-result")).to_contain_text("[0, 5, 11, 14]")
            kernel = page.locator("#enc-kernel")
            expect(kernel.locator(".qip-result")).to_contain_text("CX count = 2")
            hamiltonian = page.locator("#enc-hamiltonian")
            expect(hamiltonian.locator(".qip-result")).to_contain_text("RZ angle = 0.5600")
            hosts = (word, amplitude, angle, phase, probability, frqi, neqr, kernel, hamiltonian)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-12-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-12-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 13:
            expect(panels).to_have_count(9)
            expect(panels.first).to_contain_text("f(0)=0, f(1)=0")
            deutsch = page.locator("#alg-deutsch")
            expect(deutsch.locator(".qip-result")).to_contain_text("Output = 1")
            deutsch.locator('[data-field="f1"]').select_option("0")
            expect(deutsch.locator(".qip-result")).to_contain_text("Output = 0")
            deutsch.locator('[data-field="f0"]').select_option("1")
            expect(deutsch.locator(".qip-result")).to_contain_text("Output = 1")
            deutsch.locator('[data-field="f1"]').select_option("1")
            expect(deutsch.locator(".qip-result")).to_contain_text("Output = 0")
            deutsch.locator(".qip-reset").click()
            expect(deutsch.locator(".qip-result")).to_contain_text("Output = 1")
            dj = page.locator("#alg-dj")
            expect(dj.locator(".qip-result")).to_contain_text("Output = 101")
            dj.locator('[data-field="mask"]').select_option("0")
            expect(dj.locator(".qip-result")).to_contain_text("P(000) = 1.0000")
            bv = page.locator("#alg-bv")
            expect(bv.locator(".qip-result")).to_contain_text("Recovered = 1101")
            simon = page.locator("#alg-simon")
            simon.locator('[data-field="rows"]').select_option("2")
            expect(simon.locator(".qip-result")).to_contain_text("Candidates = 101")
            grover = page.locator("#alg-grover")
            expect(grover.locator(".qip-result")).to_contain_text("P(good) = 0.9453")
            grover.locator('[data-field="r"]').press("Home")
            expect(grover.locator(".qip-result")).to_contain_text("P(good) = 0.1250")
            grover.locator('[data-field="r"]').fill("1")
            expect(grover.locator(".qip-result")).to_contain_text(
                re.compile(r"P\(good\) = 0\.781[23]")
            )
            reference_label = grover.locator(".qip-bar-row > span").filter(has_text="Reference")
            expect(reference_label).to_have_css("white-space", "nowrap")
            assert reference_label.evaluate("(el) => el.scrollWidth <= el.clientWidth"), url
            qft = page.locator("#alg-qft")
            expect(qft.locator(".qip-bar-row")).to_have_count(8)
            qft.locator('[data-field="inverse"]').select_option("1")
            expect(qft.locator(".qip-result")).to_contain_text("010: 0.0000 + (-0.3536)i")
            qpe = page.locator("#alg-qpe")
            expect(qpe.locator(".qip-result")).to_contain_text("Peak y = 3")
            expect(qpe.locator(".qip-result")).to_contain_text("Peak probability = 1.0000")
            shor = page.locator("#alg-shor")
            expect(shor.locator(".qip-result")).to_contain_text("Classical order = 4")
            shor.locator('[data-field="a"]').select_option("14")
            expect(shor.locator(".qip-result")).to_contain_text("Case = minus-one")
            qae = page.locator("#alg-qae")
            expect(qae.locator(".qip-result")).to_contain_text("Mapped estimate = 0.1464")
            qae.locator('[data-field="a"]').press("Home")
            expect(qae.locator(".qip-result")).to_contain_text("Mapped estimate = 0.0000")
            hosts = (deutsch, dj, bv, simon, grover, qft, qpe, shor, qae)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-13-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-13-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 14:
            expect(panels).to_have_count(9)
            expect(panels.first).to_contain_text("Optimized energy:")
            vqe = page.locator("#adv-vqe")
            expect(vqe.locator(".qip-result")).to_contain_text("E = -1.0000")
            expect(vqe.locator(".qip-result")).to_contain_text("E − E_ground = 0.1180")
            vqe.locator('[data-field="theta"]').press("Home")
            expect(vqe.locator(".qip-result")).to_contain_text("E = 1.0000")
            vqe.locator('[data-field="theta"]').fill("90")
            expect(vqe.locator(".qip-result")).to_contain_text("E = 0.5000")
            vqe.locator('[data-field="theta"]').fill("270")
            expect(vqe.locator(".qip-result")).to_contain_text("E = -0.5000")
            qaoa = page.locator("#adv-qaoa")
            expect(qaoa.locator(".qip-result")).to_contain_text("Expected cut = 1.0000")
            qaoa.locator('[data-field="gamma"]').press("Home")
            expect(qaoa.locator(".qip-result")).to_contain_text("Expected cut = 0.5000")
            vqc = page.locator("#adv-vqc")
            expect(vqc.locator(".qip-result")).to_contain_text("Gradient = -0.8912")
            adiabatic = page.locator("#adv-adiabatic")
            expect(adiabatic.locator(".qip-result")).to_contain_text("Gap = 1.4142")
            adiabatic.locator('[data-field="s"]').press("Home")
            expect(adiabatic.locator(".qip-result")).to_contain_text("Gap = 2.0000")
            trotter = page.locator("#adv-trotter")
            expect(trotter.locator(".qip-result")).to_contain_text("RX/RZ gates = 8")
            trotter.locator('[data-field="time"]').press("Home")
            expect(trotter.locator(".qip-result")).to_contain_text("Operator norm error = 0.0000")
            walk = page.locator("#adv-walk")
            walk.locator('[data-field="steps"]').press("Home")
            expect(walk.locator(".qip-result")).to_contain_text("Quantum = 1.0000, 0.0000")
            hhl = page.locator("#adv-hhl")
            expect(hhl.locator(".qip-result")).to_contain_text("Success probability = 0.6250")
            hhl.locator('[data-field="k"]').press("Home")
            expect(hhl.locator(".qip-result")).to_contain_text("Success probability = 1.0000")
            block = page.locator("#adv-block")
            expect(block.locator(".qip-result")).to_contain_text("||A|| = 0.7000")
            qsp = page.locator("#adv-qsp")
            expect(qsp.locator(".qip-result")).to_contain_text("T_3(x) = -1.0000")
            qsp.locator('[data-field="x"]').press("End")
            expect(qsp.locator(".qip-result")).to_contain_text("T_3(x) = 1.0000")
            hosts = (vqe, qaoa, vqc, adiabatic, trotter, walk, hhl, block, qsp)
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-14-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-14-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    panel_id = host.get_attribute("id")
                    filename = f"{language}-{panel_id}-{width}-{scheme}.png"
                    host.screenshot(path=str(target / filename), style=capture_style)
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if number == 16:
            expect(panels).to_have_count(8)
            for name, expected in (
                ("pauli", "0.2000"),
                ("depolarize", "0.7000"),
                ("damping", "0.2510"),
                ("thermal", "0.8187"),
                ("readout", "0.3700"),
                ("coherent", "0.2298"),
                ("leakage", "0.0395"),
                ("fidelity", "0.9330"),
            ):
                host = page.locator("#nc-" + name)
                output = host.locator(".qip-result")
                expect(output).to_contain_text(expected)
                initial = output.inner_text()
                host.locator("input").first.press("Home")
                assert output.inner_text() != initial, (url, name)
                host.locator(".qip-reset").click()
                expect(output).to_have_text(initial)
                assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), (url, name)
                host.screenshot(path=str(target / f"{language}-nc-{name}-{width}.png"))
        if number == 17:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("Mitigated:")
            for name in (
                "inverse",
                "zne",
                "pec",
                "echo",
                "bitflip",
                "phaseflip",
                "steane",
                "logical",
            ):
                host = page.locator("#qecp-" + name)
                output = host.locator(".qip-result")
                expect(output).to_be_visible()
                initial = output.inner_text()
                host.locator("input").first.press("Home")
                assert output.inner_text() != initial, (url, name)
                host.locator(".qip-reset").click()
                expect(output).to_have_text(initial)
                assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), (url, name)
                host.screenshot(path=str(target / f"{language}-qecp-{name}-{width}.png"))
        if number == 18:
            expect(panels).to_have_count(8)
            for name in (
                "env",
                "bind",
                "storage",
                "method",
                "primitive",
                "routing",
                "qasm",
                "manifest",
            ):
                host = page.locator("#qp-" + name)
                output = host.locator(".qip-result")
                expect(output).to_be_visible()
                initial = output.inner_text()
                host.locator("input").first.press("End" if name == "qasm" else "Home")
                assert output.inner_text() != initial, (url, name)
                host.locator(".qip-reset").click()
                expect(output).to_have_text(initial)
                assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), (url, name)
                host.screenshot(path=str(target / f"{language}-qp-{name}-{width}.png"))
        if number == 19:
            expect(panels).to_have_count(8)
            for name in (
                "grover",
                "decomp",
                "schedule",
                "cleanup",
                "loading",
                "readout",
                "fault",
                "paired",
            ):
                host = page.locator("#res-" + name)
                output = host.locator(".qip-result")
                expect(output).to_be_visible()
                initial = output.inner_text()
                host.locator("input").first.press("Home")
                assert output.inner_text() != initial, (url, name)
                host.locator(".qip-reset").click()
                expect(output).to_have_text(initial)
                assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), (url, name)
                host.screenshot(path=str(target / f"{language}-res-{name}-{width}.png"))
        if number == 20:
            expect(panels).to_have_count(8)
            expect(panels.first).to_contain_text("QRDA signed reconstruction:")
            audio = page.locator("#cap-audio")
            expect(audio.locator(".qip-result")).to_contain_text("QRDA offset = 001")
            audio.locator('[data-field="x"]').press("End")
            expect(audio.locator(".qip-result")).to_contain_text("QRDA offset = 111")
            image = page.locator("#cap-image")
            expect(image.locator(".qip-result")).to_contain_text("FRQI exact P(1|a) = 0.2500")
            expect(image.locator('[data-picture="methods"] .qip-pixel')).to_have_count(3)
            image.locator('[data-field="n"]').select_option("1")
            expect(image.locator(".qip-result")).to_contain_text("FRQI estimate = 0.0000")
            expect(image.locator(".qip-pixel--missing")).to_have_count(0)
            image.locator('[data-field="seed"]').select_option("4096")
            expect(image.locator(".qip-result")).to_contain_text("Address hits = 0")
            expect(image.locator(".qip-pixel--missing")).to_have_count(2)
            toggle = page.locator("#cap-toggle")
            expect(toggle.locator(".qip-result")).to_contain_text("Blocked = true")
            toggle.locator('[data-field="k"]').press("End")
            expect(toggle.locator(".qip-result")).to_contain_text("Blocked = false")
            toggle.locator('[data-field="k"]').fill("1")
            expect(toggle.locator(".qip-result")).to_contain_text("Output = 000")
            expect(toggle.locator(".qip-result")).to_contain_text("Second toggle restores = true")
            hiding = page.locator("#cap-hiding")
            expect(hiding.locator(".qip-result")).to_contain_text("MSE = 0.5000")
            hiding.locator('[data-field="a"]').select_option("0")
            expect(hiding.locator(".qip-result")).to_contain_text("MSE = 0.2500")
            kernel = page.locator("#cap-kernel")
            expect(kernel.locator(".qip-result")).to_contain_text("Analytic difference = 0")
            kernel.locator('[data-field="x"]').fill("1.4")
            expect(kernel.locator(".qip-result")).to_contain_text("Exact fidelity kernel = 1.0000")
            selection = page.locator("#cap-selection")
            expect(selection.locator(".qip-result")).to_contain_text("Best = 6, 9, 3")
            selection.locator('[data-field="k"]').press("Home")
            expect(selection.locator(".qip-result")).to_contain_text("Best = 9, 12, 1")
            selection.locator('[data-field="k"]').fill("2")
            expect(selection.locator(".qip-result")).to_contain_text("Best = 6, 10, 2")
            expect(selection.locator(".qip-result")).to_contain_text("Selection cost = 2")
            security = page.locator("#cap-security")
            expect(security.locator(".qip-result")).to_contain_text("Conditional BER = 0.5000")
            security.locator('[data-field="b"]').select_option("1")
            expect(security.locator(".qip-result")).to_contain_text("Decision = inconclusive")
            quality = page.locator("#cap-quality")
            expect(quality.locator(".qip-result")).to_contain_text("Observed MSE = 50.0000")
            quality.locator('[data-field="mask"]').select_option("9")
            expect(quality.locator(".qip-result")).to_contain_text("Coverage = 0.5000")
            expect(quality.locator(".qip-result")).to_contain_text("Observed PSNR = Infinity dB")
            expect(quality.locator(".qip-result")).to_contain_text(
                "Full reconstruction = unavailable"
            )
            quality.locator('[data-field="mask"]').select_option("0")
            expect(quality.locator(".qip-result")).to_contain_text("Observed MSE = missing")
            expect(quality.locator(".qip-result")).to_contain_text("Observed PSNR = missing")
            expect(quality.locator('[data-picture="reference"] .qip-pixel--missing')).to_have_count(
                0
            )
            expect(
                quality.locator('[data-picture="reconstruction"] .qip-pixel--missing')
            ).to_have_count(4)
            comparison = quality.locator(".qip-pixel-comparison")
            assert comparison.evaluate("""
                (preview) => {
                    const [reference, reconstruction] = preview.querySelectorAll("figure");
                    const left = reference.getBoundingClientRect();
                    const right = reconstruction.getBoundingClientRect();
                    const aligned = Math.abs(left.top - right.top) < 2;
                    return aligned && left.width > 100 && right.width > 100;
                }
            """), url
            expect(audio.locator(".qip-current-value")).to_have_text("3")
            audio.locator(".qip-reset").click()
            expect(audio.locator(".qip-current-value")).to_have_text("-3")
            hosts = (audio, image, toggle, hiding, kernel, selection, security, quality)
            bridge = page.locator('article img[src$="specialization-bridge.svg"]:visible')
            expect(bridge).to_have_count(1)
            figure_response = page.request.get(bridge.evaluate("img => img.currentSrc"))
            assert figure_response.ok, url
            if language == "fa":
                for label in ("مبانی کوانتومی", "کوانتوم برای هوش مصنوعی", "خط پایهٔ همسان"):
                    assert label in figure_response.text(), (url, label)
            else:
                assert "Quantum foundations" in figure_response.text(), url
            expect(page.locator(".md-top")).to_have_css("display", "none")
            chapter_return = page.locator("#chapter-20-return")
            chapter_return.focus()
            chapter_return.press("Enter")
            expect(page.locator("#chapter-20-start")).to_be_focused()
            body = page.locator("body")
            original_scheme = body.get_attribute("data-md-color-scheme") or "default"
            capture_style = ".md-header, .md-tabs { visibility: hidden !important; }"
            for scheme in ("default", "slate"):
                body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", scheme)
                for host in hosts:
                    host.locator(".qip-reset").click()
                    host.scroll_into_view_if_needed()
                    page.mouse.move(0, 0)
                    assert host.evaluate("(el) => el.scrollWidth <= el.clientWidth + 2"), url
                    name = host.get_attribute("id")
                    host.screenshot(
                        path=str(target / f"{language}-{name}-{width}-{scheme}.png"),
                        style=capture_style,
                    )
            body.evaluate("(el, s) => el.setAttribute('data-md-color-scheme', s)", original_scheme)
        if width == 1280:
            href = notebook_link.first.evaluate("(el) => el.href")
            response = page.request.get(href)
            assert response.ok, href
            notebook = response.json()
            code = [cell for cell in notebook["cells"] if cell["cell_type"] == "code"]
            assert code and all(cell["execution_count"] is not None for cell in code), href
            expect(panels).to_have_count(len(code))
            assert not any(
                output.get("output_type") == "error"
                for cell in code
                for output in cell.get("outputs", [])
            ), href
        overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
        if overflow:
            offenders = page.evaluate(
                """() => {
                  const nodes = [...document.querySelectorAll('article *')];
                  const visibleBounds = el => {
                    let {left, right} = el.getBoundingClientRect();
                    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                      if (getComputedStyle(p).overflowX !== 'visible') {
                        const bounds = p.getBoundingClientRect();
                        left = Math.max(left, bounds.left);
                        right = Math.min(right, bounds.right);
                      }
                    }
                    return {left, right};
                  };
                  return nodes.map(el => {
                    const {left, right} = visibleBounds(el);
                    return {tag: el.tagName, cls: String(el.className).slice(0, 100),
                      left: Math.round(left), right: Math.round(right),
                      text: (el.textContent || '').slice(0, 100)};
                  }).filter(el => el.right >= el.left &&
                    (el.right > innerWidth + 2 || el.left < -2)).slice(0, 30);
                }"""
            )
            page.screenshot(path=str(target / f"{language}-overflow-{slug}-{width}.png"))
            raise AssertionError((url, width, offenders))
        if number in (1, 10, 20):
            page.screenshot(path=str(target / f"{language}-chapter-{slug}-{width}.png"))
    print(f"All 20 chapter pages passed: {language} {width}px")
    asset_page.close()


def check_homepage(page, base, prefix, language, width, target):
    """Ensure the homepage only exposes category-level entry points."""
    page.goto(f"{base}{prefix}/", wait_until="domcontentloaded")
    expect(page.locator("html")).to_have_attribute("lang", language)
    cards = page.locator(".lab-home-categories .lab-home-category")
    expect(cards).to_have_count(6)
    directory = page.locator(".academic-directory a")
    expect(directory).to_have_count(9)
    sections = (
        "fundamentals",
        "audio",
        "image",
        "processing",
        "workshops",
        "research",
        "interactive",
        "qml/architectures",
        "image/vision",
    )
    for i, path in enumerate(sections):
        expect(directory.nth(i)).to_be_visible()
        assert directory.nth(i).evaluate("(a) => new URL(a.href).pathname") == f"{prefix}/{path}/"
    expect(page.locator(".academic-plan a")).to_be_visible()
    expect(page.locator(".lab-home-hero .lab-home-art img")).to_be_visible()
    hero = page.locator(".lab-home-hero .lab-home-art img")
    assert hero.get_attribute("src").endswith("quantum-hybrid.webp")
    columns = page.locator(".lab-home-categories").evaluate(
        "(node) => getComputedStyle(node).gridTemplateColumns.split(' ').length"
    )
    assert columns == (1 if width == 390 else 3), columns
    slugs = ("fundamentals", "signals", "qml", "security", "labs", "research")
    for index, slug in enumerate(slugs):
        card = cards.nth(index)
        link = card.locator("a.lab-link")
        icon = card.locator(".lab-category-art img")
        expect(icon).to_be_visible()
        expect(icon).to_have_js_property("complete", True)
        assert icon.evaluate("(image) => image.naturalWidth > 0")
        asset = "academic.webp" if index < 3 else "areas.webp"
        assert icon.get_attribute("src").endswith(asset)
        expect(link).to_be_visible()
        assert link.evaluate("(a) => new URL(a.href).pathname") == f"{prefix}/{slug}/"
    assert page.locator(".lab-home-categories .lab-card").count() == 0
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
    original_scheme = page.locator("body").get_attribute("data-md-color-scheme")
    for scheme in ("default", "slate"):
        page.locator("body").evaluate(
            "(body, scheme) => body.setAttribute('data-md-color-scheme', scheme)", scheme
        )
        light = scheme == "default"
        paper = "rgb(255, 255, 255)" if light else "rgb(11, 30, 52)"
        expect(page.locator(".md-main")).to_have_css("background-color", paper)
        banner = "rgb(214, 251, 252)" if light else paper
        expect(page.locator(".lab-home-hero")).to_have_css("background-color", banner)
        if light:
            expect(page.locator(".md-header")).to_have_css("background-color", "rgb(4, 19, 51)")
        card = "rgb(255, 255, 255)" if light else "rgb(19, 44, 70)"
        ink = "rgb(7, 19, 49)" if light else "rgb(238, 247, 255)"
        action = "rgb(0, 110, 114)" if light else "rgb(115, 244, 238)"
        expect(cards.first).to_have_css("background-color", card)
        expect(cards.first.locator("h3")).to_have_css("color", ink)
        expect(cards.first.locator("a.lab-link")).to_have_css("color", action)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
        filename = f"{language}-homepage-{width}-{scheme}.png"
        page.screenshot(path=str(target / filename), full_page=True)
    if original_scheme:
        page.locator("body").evaluate(
            "(body, scheme) => body.setAttribute('data-md-color-scheme', scheme)", original_scheme
        )
    routes = [(cards.nth(i).locator("a.lab-link"), slug) for i, slug in enumerate(slugs)]
    routes.extend((directory.nth(i), sections[i]) for i in (1, 2, 4, 5))
    routes.append((page.locator(".academic-plan a"), "qml/lab-plan"))
    routes.extend((directory.nth(i), sections[i]) for i in (0, 3, 6, 7, 8))
    for link, slug in routes:
        link.click()
        expect(page).to_have_url(f"{base}{prefix}/{slug}/")
        expect(page.locator("article h1").first).to_be_visible()
        expect(page.locator(".section-model")).to_be_visible()
        page.goto(f"{base}{prefix}/", wait_until="domcontentloaded")


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / "site"))
    target = ROOT / "artifacts" / "fundamentals-browser"
    target.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        base = f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch()
                for language, prefix in (("en", ""), ("fa", "/fa")):
                    for width in (390, 1280):
                        page = browser.new_page(viewport={"width": width, "height": 900})
                        check_homepage(page, base, prefix, language, width, target)
                        check_fundamentals_navigation(page, base, prefix, language, width, target)
                        check_all_chapter_pages(page, base, prefix, language, width, target)
                        page.close()
                        print(f"Navigation passed: {language} {width}px")
                        for kind, slug in (
                            ("qubit", "qubit-explorer"),
                            ("interference", "interference-explorer"),
                            ("schmidt", "schmidt-explorer"),
                            ("gate", "gate-explorer"),
                            ("circuit", "circuit-builder"),
                            ("measurement", "measurement-explorer"),
                            ("information", "information-explorer"),
                            ("teleportation", "teleportation-explorer"),
                            ("encoding", "encoding-explorer"),
                            ("grover", "grover-explorer"),
                            ("variational", "variational-explorer"),
                            ("routing", "routing-explorer"),
                            ("noise", "noise-explorer"),
                            ("qec", "qec-explorer"),
                            ("simulation", "simulation-explorer"),
                            ("resource", "resource-explorer"),
                            ("capstone", "capstone-explorer"),
                        ):
                            page = browser.new_page(viewport={"width": width, "height": 900})
                            url = f"{base}{prefix}/fundamentals/{slug}/"
                            check_page(page, url, language, kind)
                            # Keep the tested-state image, and capture a fresh valid initial
                            # article in both schemes for human visual review.
                            page.screenshot(path=str(target / f"{language}-{kind}-{width}.png"))
                            page.goto(url, wait_until="load")
                            # A same-URL navigation can restore the prior tested scroll
                            # position. Reset explicitly so "initial" captures include
                            # the page title rather than clipping it behind the fixed header.
                            page.evaluate(
                                "() => { history.scrollRestoration = 'manual'; "
                                "window.scrollTo(0, 0); }"
                            )
                            assert page.evaluate("window.scrollY === 0"), (url, width)
                            article = page.locator("article").first
                            heading = article.locator("h1").first
                            expect(heading).to_be_visible()
                            heading_box = heading.bounding_box()
                            assert heading_box and heading_box["y"] >= 48, (
                                "initial article heading is clipped by the fixed header",
                                url,
                                width,
                                heading_box,
                            )
                            expect(article.locator("[data-ready='1']").first).to_be_visible()
                            for scheme in ("default", "slate"):
                                page.locator("body").evaluate(
                                    "(body, scheme) => "
                                    "body.setAttribute('data-md-color-scheme', scheme)",
                                    scheme,
                                )
                                assert page.evaluate(
                                    "document.documentElement.scrollWidth <= innerWidth + 2"
                                ), (url, width, scheme)
                                # Reset buttons must remain legible on dark panel surfaces.
                                page.mouse.move(0, 0)
                                resets = article.locator(".qip-panel .md-button.qip-reset")
                                reset_fg = (
                                    "rgb(186, 205, 221)"
                                    if scheme == "slate"
                                    else "rgb(70, 91, 112)"
                                )
                                reset_bg = (
                                    "rgb(19, 37, 60)" if scheme == "slate" else "rgb(255, 255, 255)"
                                )
                                for index in range(resets.count()):
                                    reset = resets.nth(index)
                                    expect(reset).to_have_css("color", reset_fg)
                                    expect(reset).to_have_css("background-color", reset_bg)
                                    expect(reset).to_have_css("border-top-color", reset_fg)
                                accent = (
                                    "rgb(115, 244, 238)"
                                    if scheme == "slate"
                                    else "rgb(8, 118, 129)"
                                )
                                for selector in ("#qe-vector", "#ne-vector"):
                                    if article.locator(selector).count():
                                        expect(article.locator(selector)).to_have_css(
                                            "stroke", accent
                                        )
                                filename = f"{language}-{kind}-{width}-initial-{scheme}.png"
                                article.screenshot(path=str(target / filename))
                            page.close()
                            print(f"Browser passed: {language} {kind} {width}px")
                browser.close()
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    main()
