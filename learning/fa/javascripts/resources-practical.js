/* Chapter 19: exact toy resource calculations, not claims of advantage. */
(function () {
  "use strict";
  function bound(x, lo, hi) {
    if (!Number.isFinite(x) || x < lo || x > hi) throw new RangeError("parameter range");
    return x;
  }
  function integral(x, lo, hi) {
    if (!Number.isInteger(bound(x, lo, hi))) throw new RangeError("integer required");
    return x;
  }
  function grover(n) {
    const N = 2 ** integral(n, 4, 24);
    const theta = Math.asin(1 / Math.sqrt(N));
    const rounds = Math.round(Math.PI / (4 * theta) - 0.5);
    return [N, rounds, Math.sin((2 * rounds + 1) * theta) ** 2];
  }
  function decomposition(repeats) {
    integral(repeats, 1, 30);
    return [repeats, 7 * repeats, 6 * repeats];
  }
  function tSchedule(parallel) {
    integral(parallel, 0, 1);
    return [4, parallel ? 2 : 4];
  }
  function cleanParity(width) {
    integral(width, 2, 16);
    return [width + 1, width, width, 2 * width];
  }
  function denseInput(width) {
    const length = 2 ** integral(width, 1, 24);
    return [length, 16 * length];
  }
  function readoutBudget(k, epsilon, delta) {
    integral(k, 1, 256);
    bound(epsilon, 0.01, 0.3); bound(delta, 0.01, 0.2);
    const m = Math.ceil(Math.log(2 * k / delta) / (2 * epsilon ** 2));
    return [m, k * m];
  }
  function anyFault(p, n) {
    bound(p, 0, 0.1); integral(n, 1, 100000);
    return [-Math.expm1(n * Math.log1p(-p)), Math.min(1, n * p)];
  }
  function paired(omitted) {
    integral(omitted, 0, 5);
    const diff = [0.5, -0.2, 1, 0.5, -0.1].filter((_, i) => i + 1 !== omitted);
    return [diff.length, diff.reduce((a, b) => a + b, 0) / diff.length];
  }
  if (typeof module === "object" && module.exports) {
    module.exports = {grover, decomposition, tSchedule, cleanParity, denseInput,
      readoutBudget, anyFault, paired};
    return;
  }
  function start() {
    const t = (en, fa) => document.documentElement.lang === "fa" ? fa : en;
    const val = (x) => Number.isInteger(x) ? String(x) : x.toFixed(6);
    const configs = [
      ["grover", [["n", 4, 24, 1, 8]], grover, ["N", "Oracle queries", "Ideal success"],
        t("One marked item, ideal queries; does not include building the oracle.", "یک عضو نشانه‌دار و پرس‌وجوی ایده‌آل؛ ساخت اوراکل در شمارش نیست.")],
      ["decomp", [[t("Exact Toffoli blocks", "بلوک‌های دقیق تافولی"), 1, 30, 1, 2]], decomposition,
        ["Logical CCX", "T & T†", "CX"],
        t("Fixed textbook 7T/6CX block with no between-block simplification. Not a lower bound.", "بلوک ثابت \u20667T/6CX\u2069 بدون ساده‌سازی میان بلوک‌ها؛ کران پایین نیست.")],
      ["schedule", [[t("Allow parallel T stage (1 = yes)", "موازی‌سازی مراحل T (۱: بله)"), 0, 1, 1, 1]], tSchedule, ["T count", "T stages"],
        t("The same four T/T† gates under the example's ASAP versus serial schedule. Not physical time.", "چهار گیت \u2066T/T†\u2069 در زمان‌بندی سریعِ مثال در برابر اجرای سری؛ زمان فیزیکی نیست.")],
      ["cleanup", [[t("Parity bits", "بیت‌های زوجیت"), 2, 16, 1, 4]], cleanParity,
        ["Width incl. ancilla", "Compute CX", "Uncompute CX", "Total CX"],
        t("One clean ancilla and one Z phase in this explicit compute/uncompute construction.", "در این ساختار صریح، یک کمکی تمیز و یک گیت فاز Z به کار می‌رود.")],
      ["loading", [["n", 1, 24, 1, 10]], denseInput, ["Dense entries", "Complex128 bytes"],
        t("Only the uncompressed classical input's size, not a state-preparation gate count.", "فقط اندازهٔ ورودی کلاسیک متراکم است، نه تعداد گیت آماده‌سازی.")],
      ["readout", [["K", 1, 256, 1, 16], ["ε", 0.01, 0.3, 0.01, 0.05], ["δ", 0.01, 0.2, 0.01, 0.05]],
        readoutBudget, ["Valid per address", "Sum of quotas, not total shots"],
        t("Fixed-look union bound on conditional counts. Uneven occupancy can require more global shots.", "کران اجتماع در نگاه ثابت بر شمارش شرطی است. پوشش ناهمگن ممکن است شات جهانی بیشتری بخواهد.")],
      ["fault", [["p", 0, 0.1, 0.001, 0.001], ["G", 1, 1001, 1, 1000]], anyFault,
        ["Probability of ≥1 fault", "Union bound"],
        t("Independent identical fault locations. This is not algorithm failure or a fault-tolerance guarantee.", "مکان‌های خطای مستقل و همسان. این احتمال شکست الگوریتم یا تضمین تحمل‌خطا نیست.")],
      ["paired", [[t("Exclude synthetic pair (0 = none)", "حذف زوج مصنوعی (۰: هیچ)"), 0, 5, 1, 1]], paired,
        ["Matched tasks", "Mean paired improvement"],
        t("Sensitivity to one pair in synthetic data. Not independent changes or a confidence interval.", "حساسیت به یک زوج در داده مصنوعی است؛ تغییرات مستقل یا بازه اطمینان نیست.")],
    ];
    for (const [name, fields, model, labels, note] of configs) {
      const panel = document.getElementById("res-" + name);
      if (!panel || panel.dataset.ready) continue;
      panel.dataset.ready = "1";
      panel.classList.add("qip-panel");
      panel.innerHTML = '<div class="qip-controls">' + fields.map(([label, min, max, step, value]) =>
        '<label>' + label + '<input type="range" min="' + min + '" max="' + max + '" step="' +
        step + '" value="' + value + '"></label>').join("") + '</div>' +
        '<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight"></p>' +
        '<button type="button" class="md-button qip-reset">' + t("Reset experiment", "بازنشانی آزمایش") + "</button>";
      panel.querySelector(".qip-insight").textContent = note;
      const inputs = [...panel.querySelectorAll("input")];
      const refresh = () => {
        inputs.forEach(input => input.setAttribute("aria-valuetext", input.value));
        panel.querySelector(".qip-result").textContent = model(...inputs.map(input => Number(input.value)))
          .map((x, i) => labels[i] + " = " + val(x)).join("\n");
      };
      inputs.forEach(input => input.addEventListener("input", refresh));
      panel.querySelector("button").addEventListener("click", () => {
        inputs.forEach((input, i) => {input.value = fields[i][4];});
        refresh();
      });
      refresh();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
