# Adding a bilingual resource

Use learning/en and learning/fa with identical relative paths. For new pages register a single key such as qml/d01.md in catalog.json. Use an existing section key other than home to append the page to navigation automatically. Existing fixed pages stay in the two MkDocs configurations.

```json
{
  "en": "Choose a noisy image",
  "fa": "انتخاب تصویر نویزی",
  "section": "ai",
  "level": "beginner",
  "status": "available",
  "validation": "tested",
  "release": null,
  "lab": 8,
  "mode": "browser",
  "related": ["qml/lab-plan.md", "image/vision.md"]
}
```

Set published to the actual ISO publication date to surface the item on the homepage. Omit lab and mode for articles. A new mode needs both translations in modes. Use related for prerequisites or evidence. Never give a planned item a published date. Maintain planned work in the roadmaps until both pages exist.

## Lesson template

Title, level, prerequisites, objective, intuition, notation, derivation, illustration, algorithm, worked example, implementation, experiment, observed results, comparison where applicable, limitations, exercise with solution, sources and next lesson.

## Laboratory template

Question, prerequisites, model, input and units, diagram, controls, steps and reset, expected output and tolerance, baseline, interpretation, limits, notebook and code, challenge, references. Specify analytical, simulator or hardware evidence independently of browser interaction or recorded replay.

## Research template

Question, gap, method, protocol, results and uncertainty, limitations, data permissions, code revision, citation and status. Separate lifecycle (planned, in development, available), validation (experimental, tested, validated) and tagged software release.

## Checks

Build both configurations in strict mode with the existing Pages workflow. Verify the locale switch, keyboard operation, narrow and wide layouts, both palettes and reproduction on a fixed input. Preserve existing published paths.
