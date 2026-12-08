/* Chapter 15 analytic models: illustrative, no device calibration or backend calls. */
(function () {
  "use strict";
  function bound(x, lo, hi) {
    if (!Number.isFinite(x) || x < lo || x > hi) throw new RangeError("parameter out of range");
    return x;
  }
  function transmon(f01, alpha) {
    bound(f01, 3, 8);
    bound(alpha, -0.5, 0);
    return {f01, f12: f01 + alpha, separationMHz: -1000 * alpha};
  }
  function lifetime(t1, t2, duration) {
    bound(t1, 25, 300);
    bound(t2, 10, 600);
    bound(duration, 0, 300);
    if (t2 > 2 * t1) return null;
    const rate = (2 * t1 - t2) / (2 * t1 * t2);
    return {excited: Math.exp(-duration / t1), coherence: Math.exp(-duration / t2),
      tphi: rate === 0 ? Infinity : 1 / rate};
  }
  function readout(p1, e01, e10) {
    [p1, e01, e10].forEach((value) => bound(value, 0, 1));
    const determinant = 1 - e01 - e10;
    return {q1: e01 * (1 - p1) + (1 - e10) * p1,
      determinant, amplification: Math.abs(determinant) < 1e-12 ? Infinity : 1 / Math.abs(determinant)};
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {transmon, lifetime, readout};
    return;
  }
  function start() {
    const fa = document.documentElement.lang === "fa";
    const t = (en, persian) => fa ? persian : en;
    const fmt = (n) => Number.isFinite(n) ? n.toFixed(3) : "∞";
    function experiment(id, fields, compute) {
      const host = document.getElementById(id);
      if (!host || host.dataset.ready) return;
      host.dataset.ready = "1";
      host.classList.add("qip-panel");
      host.innerHTML = '<div class="qip-controls">' + fields.map(([name, label, min, max, step, value]) =>
        '<label>' + label + '<input data-field="' + name + '" type="range" min="' + min +
        '" max="' + max + '" step="' + step + '" value="' + value + '"></label>').join("") +
        '</div><div class="qip-bars" dir="ltr"></div>' +
        '<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre>' +
        '<p class="qip-insight" aria-live="polite"></p><button class="md-button qip-reset" type="button">' +
        t("Reset experiment", "بازنشانی آزمایش") + "</button>";
      const inputs = [...host.querySelectorAll("input")];
      function refresh() {
        const {bars, result, note} = compute(...inputs.map((input) => Number(input.value)));
        inputs.forEach((input) => input.setAttribute("aria-valuetext", input.value));
        host.querySelector(".qip-bars").innerHTML = bars.map(([label, p]) =>
          '<div class="qip-bar-row"><span>' + label + '</span><div class="qip-track"><div style="width:' +
          (100 * p) + '%"></div></div><strong>' + (100 * p).toFixed(1) + '%</strong></div>').join("");
        host.querySelector(".qip-result").textContent = result;
        host.querySelector(".qip-insight").textContent = note;
      }
      inputs.forEach((input) => input.addEventListener("input", refresh));
      host.querySelector("button").addEventListener("click", () => {
        inputs.forEach((input, i) => { input.value = fields[i][5]; });
        refresh();
      });
      refresh();
    }
    experiment("hw-transmon", [
      ["f01", t("Transition f₀₁ (GHz)", "گذار f₀₁ (گیگاهرتز)"), 3, 8, 0.05, 5],
      ["alpha", t("Anharmonicity α (GHz)", "ناهم‌هارمونیکی α (گیگاهرتز)"), -0.5, 0, 0.01, -0.25],
    ], (f01, alpha) => {
      const r = transmon(f01, alpha);
      return {bars: [], result: "f₀₁ = " + fmt(r.f01) + " GHz\nf₁₂ = " + fmt(r.f12) +
        " GHz\nSpacing = " + fmt(r.separationMHz) + " MHz",
      note: t("At α=0 the transitions coincide. This ladder is illustrative, not calibration data.",
        "در α=۰ دو گذار برهم منطبق‌اند. این نردبان آموزشی است و دادهٔ کالیبراسیون نیست.")};
    });
    experiment("hw-lifetime", [
      ["t1", "T₁ (µs)", 25, 300, 5, 100],
      ["t2", "T₂ (µs)", 10, 600, 5, 80],
      ["time", t("Elapsed time (µs)", "زمان سپری‌شده (میکروثانیه)"), 0, 300, 5, 20],
    ], (t1, t2, time) => {
      const r = lifetime(t1, t2, time);
      const note = t("Excited-state survival and relative coherence assume separate initial states; they are not complementary probabilities.",
        "احتمال بقای حالت برانگیخته و همدوسی نسبی از دو حالت اولیهٔ متفاوت‌اند و مکمل یکدیگر نیستند.");
      return r ? {bars: [["Pₑ", r.excited], ["C/C₀", r.coherence]],
        result: "Pₑ = " + fmt(r.excited) + "\nC/C₀ = " + fmt(r.coherence) +
          "\nTφ = " + fmt(r.tphi) + " µs", note} :
        {bars: [], result: "T₂ > 2T₁", note: t("Outside this Markovian model: it would imply a negative pure-dephasing rate.",
          "خارج از مدل مارکوفی حاضر: نرخ افت فاز خالص منفی می‌شود.")};
    });
    experiment("hw-readout", [
      ["p1", t("True probability P(1)", "احتمال واقعی P(1)"), 0, 1, 0.01, 0.4],
      ["e01", t("False 1 given 0", "خواندن اشتباه ۱ به‌جای ۰"), 0, 1, 0.01, 0.03],
      ["e10", t("False 0 given 1", "خواندن اشتباه ۰ به‌جای ۱"), 0, 1, 0.01, 0.08],
    ], (p1, e01, e10) => {
      const r = readout(p1, e01, e10);
      return {bars: [["P(1)", p1], ["Q(1)", r.q1]],
        result: "Q(1) = " + fmt(r.q1) + "\ndet R = " + fmt(r.determinant) +
          "\nPerturbation amplification = " + fmt(r.amplification),
        note: t("The amplification applies to measurement perturbations with fixed calibration. A singular matrix loses the input; real calibration also has uncertainty.",
          "این ضریب برای اغتشاش داده با کالیبراسیون ثابت است. ماتریس تکین ورودی را از دست می‌دهد؛ کالیبراسیون واقعی نیز عدم‌قطعیت دارد.")};
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
