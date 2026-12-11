/* Chapter 18: local software investigations, not backend execution. */
(function () {
  "use strict";
  const cap = (n, lo, hi) => {
    if (!Number.isInteger(n) || n < lo || n > hi) throw new RangeError("integer range");
    return n;
  };
  function completeness(bits, required) {
    cap(required, 1, 8);
    const n = cap(bits, 0, (1 << required) - 1).toString(2).replace(/0/g, "").length;
    return [n, required - n];
  }
  function bell(theta) {
    if (!Number.isFinite(theta)) throw new RangeError("angle");
    return [Math.cos(theta / 2) ** 2, Math.sin(theta / 2) ** 2];
  }
  function storage(n) {
    cap(n, 1, 20);
    return [16 * 2 ** n, 16 * 4 ** n];
  }
  function simulator(clifford, channel) {
    cap(clifford, 0, 1); cap(channel, 0, 2);
    return [Number(!channel), Number(clifford && channel < 2), 1];
  }
  function sampledZ(shots, ones) {
    cap(shots, 1, 20000); cap(ones, 0, shots);
    const p = ones / shots;
    return [1 - 2 * p, Math.min(2, 2 * Math.sqrt(Math.log(40) / (2 * shots)))];
  }
  function linePlan(distance) {
    cap(distance, 1, 20);
    return [distance - 1, 2 * (distance - 1), 6 * (distance - 1) + 1];
  }
  function exchange(reverse) {
    cap(reverse, 0, 1);
    const lines = ["OPENQASM 2.0;", 'include "qelib1.inc";', "qreg q[2];", "h q[0];",
      reverse ? "cx q[1],q[0];" : "cx q[0],q[1];"];
    return {text: lines.join("\n"), support: reverse ? "00, 01" : "00, 11"};
  }
  if (typeof module === "object" && module.exports) {
    module.exports = {completeness, bell, storage, simulator, sampledZ, linePlan, exchange};
    return;
  }
  function start() {
    const fa = document.documentElement.lang === "fa";
    const t = (en, persian) => fa ? persian : en;
    const toggle = (name, val) => [name, 0, 1, 1, val];
    const rows = [
      ["env", [[t("Recorded version fields (bit mask)", "نسخه‌های ثبت‌شده (ماسک بیتی)"), 0, 15, 1, 7]],
        x => { const [known, missing] = completeness(x, 4); return "Recorded = " + known + "\nMissing = " + missing; },
        t("Bits 0–3: Python, Qiskit, Aer and NumPy. Presence is necessary, not proof of reproducibility.",
          "بیت‌های ۰ تا ۳: Python، Qiskit، Aer و NumPy. حضور این اطلاعات لازم است، ولی تکرارپذیری را اثبات نمی‌کند.")],
      ["bind", [["θ (°)", 0, 180, 1, 60]],
        deg => bell(deg * Math.PI / 180).map((p, i) => ["P(00)", "P(11)"][i] + " = " + p.toFixed(4)).join("\n"),
        t("Abstraction RY→CX with direct logical-to-classical mapping. Output depends on the bound value, unlike the reusable symbolic circuit.",
          "مدل \u2066RY→CX\u2069 با نگاشت مستقیم بیت‌ها. خروجی به مقدار تخصیص‌یافته وابسته است؛ مدار نمادین قابل استفاده مجدد است.")],
      ["storage", [[t("Qubits", "کیوبیت‌ها"), 1, 20, 1, 12]],
        n => storage(n).map((v, i) => ["Statevector", "Density matrix"][i] + " = " + v + " bytes").join("\n"),
        t("Dense complex128 array size only. Workspace, sparse/tensor methods and allocation overhead are not included.",
          "فقط اندازه آرایه متراکم complex128 محاسبه شده است. حافظه موقت، روش‌های تنک و تانسوری و سربار لحاظ نشده‌اند.")],
      ["method", [toggle(t("Clifford circuit (1 = yes)", "مدار کلیفورد (۱: بله)"), 1),
        [t("Noise: 0 none, 1 Pauli, 2 general", "نویز: ۰ هیچ، ۱ پائولی، ۲ عمومی"), 0, 2, 1, 0]],
        (c, n) => simulator(c, n).map((ok, i) => ["Pure exact vector", "Stabilizer", "Density matrix"][i] +
          ": " + (ok ? t("candidate", "گزینه") : t("not in this lesson's assumptions", "خارج از فرض‌های این درس"))).join("\n"),
        t("Conceptual eligibility only. A pure vector is not a mixed density operator; noisy trajectory simulation is a separate option.",
          "فقط بررسی مفهومی. بردار خالص، عملگر چگالی مخلوط نیست؛ شبیه‌سازی مسیرهای نویزی گزینه‌ای جداگانه است.")],
      ["primitive", [[t("Shots", "شات"), 100, 2000, 100, 400], [t("Observed ones (%)", "درصد یک‌های مشاهده‌شده"), 0, 100, 1, 25]],
        (n, p) => { const [z, radius] = sampledZ(n, n * p / 100); return "Sample ⟨Z⟩ = " + z.toFixed(4) +
          "\n95% Hoeffding radius ≤ " + radius.toFixed(4) + "\nExact teaching estimator = 0.5000"; },
        t("The exact reference is RY(π/3). The bound assumes independent shots of a fixed circuit and applies to the true expectation.",
          "مرجع دقیق \u2066RY(π/3)\u2069 است. کران با فرض اجرای مستقل مدار ثابت برای امید واقعی به‌دست می‌آید.")],
      ["routing", [[t("Distance in a line", "فاصله روی خط"), 1, 12, 1, 2]],
        d => { const [one, both, gates] = linePlan(d); return "Move only: SWAP = " + one +
          "\nMove and restore: SWAP = " + both + "\nMove and restore: CX count = " + gates; },
        t("Explicit SWAP plan with three CX per SWAP and one logical CX, not a minimum transpiler gate count.",
          "راهبرد صریح با سه CX برای هر SWAP و یک CX منطقی است؛ حداقل تعداد گیت ترنسپایلر نیست.")],
      ["qasm", [toggle(t("Reverse CX operands (1 = yes)", "ترتیب ورودی‌های CX معکوس شود (۱: بله)"), 0)],
        v => { const r=exchange(v); return r.text + "\nPredicted support (q₁q₀): " + r.support; },
        t("A handwritten two-gate QASM 2 example, not a browser QASM parser. Reversal changes the circuit despite syntactic validity.",
          "مثال دوگیتی QASM 2 بدون تجزیه‌گر مرورگر. معکوس‌کردن، با وجود نحو معتبر، مدار را تغییر می‌دهد.")],
      ["manifest", [[t("Recorded fields (bit mask)", "فیلدهای ثبت‌شده (ماسک بیتی)"), 0, 63, 1, 31]],
        bits => {const [known, absent] = completeness(bits, 6); return "Present = " + known + "\nMissing = " + absent;},
        t("Bits 0–5: circuit, backend or local method, bound parameters, seeds, shots and result provenance. No account or hardware is accessed.",
          "بیت‌های ۰ تا ۵: مدار، پشتیبان یا روش محلی، پارامترها، بذرها، شات و منشأ نتیجه. به حساب یا سخت‌افزار دسترسی گرفته نمی‌شود.")],
    ];
    for (const [id, fields, compute, note] of rows) {
      const host = document.getElementById("qp-" + id);
      if (!host || host.dataset.ready) continue;
      host.dataset.ready = "1";
      host.classList.add("qip-panel");
      host.innerHTML = '<div class="qip-controls">' + fields.map(([name, min, max, step, value]) =>
        '<label>' + name + '<input type="range" min="' + min + '" max="' + max + '" step="' +
        step + '" value="' + value + '"></label>').join("") + '</div>' +
        '<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight"></p>' +
        '<button type="button" class="md-button qip-reset">' + t("Reset experiment", "بازنشانی آزمایش") + "</button>";
      const sliders = [...host.querySelectorAll("input")];
      host.querySelector(".qip-insight").textContent = note;
      function refresh() {
        sliders.forEach(x => x.setAttribute("aria-valuetext", x.value));
        host.querySelector(".qip-result").textContent = compute(...sliders.map(x => Number(x.value)));
      }
      sliders.forEach(x => x.addEventListener("input", refresh));
      host.querySelector("button").addEventListener("click", () => {
        sliders.forEach((x, i) => { x.value = fields[i][4]; });
        refresh();
      });
      refresh();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
