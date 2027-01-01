"""Build bilingual listings from one catalog and keep language switches on the same page."""

import json
import posixpath
import re
from pathlib import Path

ROOT = Path(__file__).parent


def on_config(config):
    lang = Path(config.docs_dir).name
    data = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
    for source, item in data["pages"].items():
        if not all((ROOT / loc / source).is_file() and item[loc] for loc in ("en", "fa")):
            raise ValueError(f"Missing bilingual page or label for {source}")
        if "section" in item:
            group = config.nav[data["sections"].index(item["section"])]
            entries = next(iter(group.values()))
            entries.append({item[lang]: source})
    config.extra["qsl"] = data
    return config


def on_page_markdown(markdown, page, config, files):
    lang = Path(config.docs_dir).name
    fa = lang == "fa"
    data = config.extra["qsl"]
    pages = data["pages"]
    source = page.file.src_uri
    if source not in pages:
        return markdown

    def link(path):
        dest = posixpath.relpath(path, posixpath.dirname(source) or ".")
        return f"[{pages[path][lang]}]({dest})"

    if "<!-- qsl:labs -->" in markdown:
        rows = []
        for number, name in enumerate(data["labs"], 1):
            rows.append(f"### LAB-{number:02} · {name[lang]}\n")
            entries = [p for p, item in pages.items() if item.get("lab") == number]
            for path in entries:
                mode = data["modes"][pages[path]["mode"]][lang]
                rows.append(f"- {link(path)} · {mode}")
            if not entries:
                rows.append("برنامه‌ریزی‌شده" if fa else "Planned")
            rows.append("")
        markdown = markdown.replace("<!-- qsl:labs -->", "\n".join(rows))
    recent = sorted(pages, key=lambda p: pages[p].get("published", ""), reverse=True)
    visible = [p for p in recent if pages[p].get("published") or pages[p].get("featured")]
    listing = "\n".join(f"- {link(p)}" for p in visible[:4] if p != source)
    markdown = markdown.replace("<!-- qsl:updates -->", listing)
    related = pages[source].get("related", [])
    if related:
        heading = "مطالب مرتبط" if fa else "Related resources"
        markdown += f"\n\n## {heading}\n\n" + " · ".join(map(link, related)) + "\n"
    item = pages[source]
    if "lab" in item:
        label = data["modes"][item["mode"]][lang]
        title = "نوع فعالیت" if fa else "Activity"
        markdown += f"\n\n**{title}** · {label}\n"
    return markdown


def on_post_page(output, page, config):
    # The language menu and alternate metadata should point to equivalent routes.
    for entry in config.extra["alternate"]:
        base = entry["link"]
        output = output.replace(f'href="{base}"', f'href="{base}{page.url}"')
    if not page.file.src_uri.startswith(("fundamentals/", "interactive/")):
        pattern = r'<script src="[^"]*javascripts/[\w-]+(?:-explorer|-practical)\.js"></script>'
        output = re.sub(pattern, "", output)
    return output
