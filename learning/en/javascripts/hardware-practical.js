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
  function ion(deg) {
    const t = bound(deg, 0, 360) * Math.PI / 180;
    return {p00: Math.cos(t / 2) ** 2, p11: Math.sin(t / 2) ** 2, concurrence: Math.abs(Math.sin(t))};
  }
  function photon(deg) {
    const t = bound(deg, 0, 90) * Math.PI / 180;
    return {p0: Math.cos(t) ** 2, p1: Math.sin(t) ** 2};
  }
  function rydberg(v, duration) {
    bound(v, 0, 4); bound(duration, 0, 4);
    const phase = v * duration;
    return {phase, real: Math.cos(phase), imag: -Math.sin(phase), concurrence: Math.abs(Math.sin(phase / 2))};
  }
  function spin(omega, duration) {
    bound(omega, 0, 4); bound(duration, 0, 4);
    const phase = omega * duration;
    return {phase, p0: Math.cos(phase / 2) ** 2, p1: Math.sin(phase / 2) ** 2};
  }
  function route(distance, restore) {
    if (!Number.isInteger(bound(distance, 1, 8)) || ![0, 1].includes(restore)) throw new RangeError("route");
    const swaps = (distance - 1) * (1 + restore);
    return {swaps, cx: 3 * swaps + 1, width: distance + 1};
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {transmon, lifetime, readout, ion, photon, rydberg, spin, route};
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
    experiment("hw-ion", [
      ["theta", "XX angle (°)", 0, 360, 1, 90],
    ], theta => {
      const r = ion(theta);
      return {bars: [["P(00)", r.p00], ["P(11)", r.p11]],
        result: "P(00) = " + fmt(r.p00) + "\nP(11) = " + fmt(r.p11) + "\nConcurrence = " + fmt(r.concurrence),
        note: t("Ideal RXX on |00⟩; not a laser or motional dynamics simulation.",
          "RXX ایده‌آل روی حالت صفر دوکیوبیتی؛ نه شبیه‌سازی لیزر یا دینامیک حرکت.")};
    });
    experiment("hw-photon", [
      ["theta", "Beam-splitter angle (°)", 0, 90, 1, 45],
    ], theta => {
      const r = photon(theta);
      return {bars: [["Rail 0", r.p0], ["Rail 1", r.p1]],
        result: "P(rail 0) = " + fmt(r.p0) + "\nP(rail 1) = " + fmt(r.p1),
        note: t("One photon, lossless two-mode model; no deterministic two-qubit entangler.",
          "یک فوتون و مدل دومدی بدون اتلاف؛ نه گیت درهم‌تنیده‌ساز قطعی دوکیوبیتی.")};
    });
    experiment("hw-rydberg", [
      ["v", "V (rad / time unit)", 0, 4, .1, 2],
      ["time", "t (time unit)", 0, 4, .01, 1.57],
    ], (v, time) => {
      const r = rydberg(v, time);
      return {bars: [["C(|++⟩)", r.concurrence]],
        result: "Vt = " + fmt(r.phase) + " rad\nU(11) = " + fmt(r.real) + " + (" + fmt(r.imag) + ")i\nConcurrence = " + fmt(r.concurrence),
        note: t("Conditional phase model; concurrence assumes |++⟩ input. No blockade pulse dynamics.",
          "مدل فاز شرطی؛ معیار درهم‌تنیدگی Concurrence برای ورودی plus-plus است. بدون دینامیک پالس بلاکید.")};
    });
    experiment("hw-spin", [
      ["omega", "ω (rad / time unit)", 0, 4, .1, 2],
      ["time", "t (time unit)", 0, 4, .01, .79],
    ], (omega, time) => {
      const r = spin(omega, time);
      return {bars: [["P(0)", r.p0], ["P(1)", r.p1]],
        result: "Phase = " + fmt(r.phase) + " rad\nP(0) = " + fmt(r.p0) + "\nP(1) = " + fmt(r.p1),
        note: t("Ideal H–RZ–H Ramsey circuit, without dephasing or measurement noise.",
          "مدار رمزی ایده‌آل H–RZ–H، بدون افت فاز یا نویز خوانش.")};
    });
    experiment("hw-route", [
      ["distance", t("Line distance (edges)", "فاصله روی خط (یال)"), 1, 8, 1, 2],
      ["restore", t("Restore layout (0/1)", "بازگردانی چیدمان (۰/۱)"), 0, 1, 1, 1],
    ], (distance, restore) => {
      const r = route(distance, restore);
      return {bars: [], result: "Line width = " + r.width + "\nSWAPs = " + r.swaps + "\nCX count = " + r.cx,
        note: t("Move one endpoint toward the other; optional reverse swaps. Three CX per SWAP on a bidirectional line. Not an optimal compiler bound.",
          "یک انتها را نزدیک دیگری کنید؛ وارونگی اختیاری SWAPها. سه CX برای هر SWAP روی خط دوطرفه؛ نه کران کامپایلر بهینه.")};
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
