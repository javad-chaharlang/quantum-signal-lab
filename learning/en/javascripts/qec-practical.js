/* Chapter 17: ideal/synthetic QEM and QEC investigations. */
(function () {
  "use strict";
  const prob = p => {
    if (!Number.isFinite(p) || p < 0 || p > 1) throw new RangeError("probability out of range");
    return p;
  };
  const integer = (n, max) => {
    if (!Number.isInteger(n) || n < 0 || n > max) throw new RangeError("integer out of range");
    return n;
  };
  function inverse(q, a, b) {
    [q, a, b].forEach(prob);
    const determinant = 1 - a - b;
    return [q, Math.abs(determinant) < 1e-12 ? null : (q - a) / determinant, determinant];
  }
  function zne(theta) {
    if (!Number.isFinite(theta) || theta < 0) throw new RangeError("nonnegative noise");
    const e1 = Math.exp(-theta), e3 = Math.exp(-3 * theta);
    return [e1, e3, (3 * e1 - e3) / 2];
  }
  function pec(p) {
    prob(p);
    if (p > 0.5) throw new RangeError("bounded lesson: p at most 0.5");
    if (p === 0.5) return [null, null, null];
    const denom = 1 - 2 * p;
    return [(1 - p) / denom, -p / denom, 1 / denom ** 2];
  }
  function echo(phi1, phi2) {
    if (![phi1, phi2].every(Number.isFinite)) throw new RangeError("finite phase");
    const residual = phi1 - phi2;
    return [residual, Math.sin(residual / 2) ** 2];
  }
  function repetition(mask) {
    integer(mask, 7);
    const x0 = mask & 1, x1 = (mask >> 1) & 1, x2 = (mask >> 2) & 1;
    const syndrome = (x0 ^ x1) + 2 * (x1 ^ x2);
    const decoder = [0, 1, 4, 2][syndrome];
    return [syndrome.toString(2).padStart(2, "0"), mask ^ decoder, Number((mask ^ decoder) === 7)];
  }
  function steane(x, z) {
    integer(x, 7); integer(z, 7);
    return [x.toString(2).padStart(3, "0"), z.toString(2).padStart(3, "0")];
  }
  function logical(p) {
    prob(p);
    return [p, 3 * p ** 2 * (1 - p) + p ** 3];
  }
  if (typeof module === "object" && module.exports) {
    module.exports = {inverse, zne, pec, echo, repetition, steane, logical};
    return;
  }
  function start() {
    const fa = document.documentElement.lang === "fa";
    const t = (e, f) => fa ? f : e;
    const rate = (name, v) => [name, 0, 1, 0.01, v];
    const mask = [t("Pauli mask (integer)", "ماسک پائولی (عدد صحیح)"), 0, 7, 1, 1];
    const settings = [
      ["inverse", [["Q(1)", 0, 1, 0.005, 0.255], rate("ε₀₁", 0.04), rate("ε₁₀", 0.1)],
        ["Observed Q(1)", "Raw inferred P(1)", "det R"], inverse, [0],
        t("A raw estimate outside [0,1] is nonphysical; this experiment never silently clips it.", "تخمین خارج از [۰،۱] غیرفیزیکی است؛ در این آزمایش پنهانی برش نمی‌خورد.")],
      ["zne", [["α", 0, 1, 0.01, 0.1]], ["E(1)", "E(3)", "E(0) estimate"], zne, [0,1,2],
        t("Synthetic exponential E(s). First-order cancellation does not remove all bias.", "E(s) نمایی مصنوعی است. حذف مرتبه اول همه سوگیری را حذف نمی‌کند.")],
      ["pec", [["p", 0, 0.5, 0.01, 0.1]], ["c(I)", "c(X)", "Variance factor"], pec, [],
        t("At p=0.5 the inverse does not exist; close to it the sampling cost grows.", "در p=۰٫۵ وارون وجود ندارد؛ نزدیک آن هزینهٔ نمونه‌گیری افزایش می‌یابد.")],
      ["echo", [["φ₁ (rad)", 0, 3, 0.05, 0.35], ["φ₂ (rad)", 0, 3, 0.05, 0.35]],
        ["Residual phase", "P(1) after Ramsey analysis"], echo, [1],
        t("Two ideal instantaneous X pulses reverse the second interval. Unequal intervals leave residual phase.", "دو پالس آنی ایده‌آل X علامت بازه دوم را برمی‌گردانند. بازه‌های نابرابر فاز باقی‌مانده ایجاد می‌کنند.")],
      ["bitflip", [mask], ["Syndrome q₄q₃", "Residual X mask", "Logical failure"], repetition, [2],
        t("The decoder corrects one X. Double flips share the same syndrome and become a logical X.", "رمزگشا یک X را اصلاح می‌کند. بعضی خطاهای دوتایی سندرم یکسان دارند و به X منطقی تبدیل می‌شوند.")],
      ["phaseflip", [[mask[0], 0, 7, 1, 2]], ["Syndrome XX", "Residual Z mask", "Logical failure"], repetition, [2],
        t("Hadamards conjugate phase-flip errors to bit flips for this model, not arbitrary Pauli protection.", "در این مدل هادامارد Z را به X تبدیل می‌کند؛ این مدل حفاظت در برابر هر پائولی نیست.")],
      ["steane", [[t("X-error column (0 = none)", "ستون خطای X (صفر: بدون خطا)"), 0, 7, 1, 3],
        [t("Z-error column (0 = none)", "ستون خطای Z (صفر: بدون خطا)"), 0, 7, 1, 0]],
        ["Z-check syndrome", "X-check syndrome"], steane, [],
        t("Labels 1–7 encode the Hamming column in binary; a Y on one location lights both check families.", "برچسب‌های ۱ تا ۷ ستون همینگ را دودویی نمایش می‌دهند؛ Y در یک مکان هر دو خانواده بررسی را فعال می‌کند.")],
      ["logical", [["p", 0, 0.5, 0.01, 0.1]], ["Physical p", "Logical failure"], logical, [0,1],
        t("Independent bit flips and perfect majority decoder only; this is not a hardware threshold.", "فقط وارونگی بیت مستقل و رمزگشای اکثریت بی‌خطا؛ این آستانهٔ سخت‌افزاری نیست.")],
    ];
    for (const [id, fields, labels, compute, bars, note] of settings) {
      const h = document.getElementById("qecp-" + id);
      if (!h || h.dataset.ready) continue;
      h.dataset.ready = "1";
      h.classList.add("qip-panel");
      h.innerHTML = '<div class="qip-controls">' + fields.map(([name, min, max, step, val]) =>
        '<label>' + name + '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val +
        '"></label>').join("") + '</div><div class="qip-bars" dir="ltr"></div>' +
        '<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight"></p>' +
        '<button type="button" class="md-button qip-reset">' + t("Reset experiment", "بازنشانی آزمایش") + "</button>";
      h.querySelector(".qip-insight").textContent = note;
      const sliders = [...h.querySelectorAll("input")];
      function refresh() {
        const result = compute(...sliders.map(x => Number(x.value)));
        sliders.forEach(x => x.setAttribute("aria-valuetext", x.value));
        h.querySelector(".qip-result").textContent = result.map((v, i) =>
          labels[i] + " = " + (v === null ? t("undefined", "تعریف‌نشده") : typeof v === "number" ? v.toFixed(4) : v)).join("\n");
        h.querySelector(".qip-bars").innerHTML = bars.map(i => '<div class="qip-bar-row"><span>' + labels[i] +
          '</span><div class="qip-track"><div style="width:' + (100 * result[i]) +
          '%"></div></div><strong>' + result[i].toFixed(3) + '</strong></div>').join("");
      }
      sliders.forEach(x => x.addEventListener("input", refresh));
      h.querySelector("button").addEventListener("click", () => {
        sliders.forEach((x, i) => { x.value = fields[i][4]; });
        refresh();
      });
      refresh();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
