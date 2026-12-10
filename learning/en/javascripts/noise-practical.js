/* Chapter 16 analytic noise models: synthetic parameters, never hardware calibration. */
(function () {
  "use strict";
  const probability = (p) => {
    if (!Number.isFinite(p) || p < 0 || p > 1) throw new RangeError("probability");
    return p;
  };
  function pauli(p) { p = probability(p); return [p, 1 - 2 * p]; }
  function depolarize(p) { p = probability(p); return [1 - p, 3 * p / 4]; }
  function damping(gamma, eta) {
    return [(1 - probability(gamma)) / 2, probability(eta) * Math.sqrt(1 - gamma) / 2];
  }
  function thermal(t, t1, t2) {
    if (![t, t1, t2].every(Number.isFinite) || t < 0 || t1 <= 0 || t2 <= 0 || t2 > 2 * t1) return null;
    return [Math.exp(-t / t1), Math.exp(-t / t2)];
  }
  function readout(p, e01, e10) {
    return [probability(p), probability(e01) * (1 - p) + (1 - probability(e10)) * p];
  }
  function coherent(angle, n) {
    if (!Number.isFinite(angle) || !Number.isInteger(n) || n < 0) throw new RangeError("rotation");
    const p = Math.sin(angle / 2) ** 2;
    return [Math.sin(n * angle / 2) ** 2, (1 - (1 - 2 * p) ** n) / 2];
  }
  function leakage(angle) {
    if (!Number.isFinite(angle)) throw new RangeError("angle");
    const p = Math.sin(angle) ** 2;
    return [p, 1 - p];
  }
  function fidelity(gamma) {
    return [(1 - probability(gamma)) / 2, (1 + Math.sqrt(1 - gamma)) / 2];
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {pauli, depolarize, damping, thermal, readout, coherent, leakage, fidelity};
    return;
  }
  function start() {
    const fa = document.documentElement.lang === "fa";
    const t = (e, f) => fa ? f : e;
    const rate = (name, initial) => [name, 0, 1, 0.01, initial];
    const config = [
      ["pauli", [rate("p", 0.2)], ["P(1 | X)", "2 Re ρ₀₁ (Z)"], pauli,
        t("Separate inputs: |0⟩ for X noise and |+⟩ for Z noise. The bar shows magnitude; use the signed value for coherence.", "ورودی‌ها متفاوت‌اند: \u2066|0⟩\u2069 برای نویز X و \u2066|+⟩\u2069 برای نویز Z. میله اندازه را نشان می‌دهد؛ برای همدوسی علامت عدد را بخوانید.")],
      ["depolarize", [rate("λ", 0.3)], ["Bloch scale", "P(X,Y,Z)"], depolarize,
        t("This λ is the mixing coefficient, not the total nonidentity Pauli probability.", "λ ضریب اختلاط است، نه احتمال کلی پائولی غیربدیهی.")],
      ["damping", [rate("γ", 0.3), rate("η", 0.6)], ["ρ₁₁", "Re ρ₀₁"], damping,
        t("For |+⟩, amplitude damping changes population; phase damping changes coherence.", "برای \u2066|+⟩\u2069، افت دامنه جمعیت و افت فاز همدوسی را تغییر می‌دهد.")],
      ["thermal", [[t("Time (µs)", "زمان (µs)"), 0, 200, 5, 20], ["T₁ (µs)", 25, 150, 5, 100], ["T₂ (µs)", 10, 300, 5, 80]],
        ["Pₑ", "C/C₀"], thermal,
        t("Zero equilibrium excitation. Survival and relative coherence use different initial states.", "برانگیختگی تعادلی صفر است؛ بقا و همدوسی نسبی برای دو حالت اولیهٔ متفاوت‌اند.")],
      ["readout", [rate("P(1)", 0.4), rate("ε₀₁", 0.03), rate("ε₁₀", 0.12)], ["P(1)", "Q(1)"], readout,
        t("Aer rows index the true outcome, columns the observed outcome.", "در Aer سطرها حالت واقعی و ستون‌ها نتیجهٔ مشاهده‌شده‌اند.")],
      ["coherent", [["ε (rad)", 0, 1, 0.01, 0.1], [t("Repetitions", "تکرارها"), 0, 64, 1, 10]],
        ["P₍coh₎", "P₍stoch₎"], coherent,
        t("The two models have the same one-step error, not the same multistep behavior.", "احتمال خطای یک‌گام برابر است، نه رفتار چندگامی.")],
      ["leakage", [["θ (rad)", 0, 1.6, 0.01, 0.2]], ["P(leak)", "P(computational)"], leakage,
        t("Do not renormalize away leaked population.", "جمعیت نشت‌کرده را با بهنجارسازی پنهان نکنید.")],
      ["fidelity", [rate("γ", 0.25)], ["ρ₁₁", "F (squared)*"], fidelity,
        t("*Squared-overlap convention: the Qiskit state_fidelity value against ideal |+⟩. Not reconstruction MSE.", "*قرارداد مربع همپوشانی: مقدار Qiskit در مقایسه با \u2066|+⟩\u2069 ایده‌آل؛ نه MSE بازسازی.")],
    ];
    config.forEach(([id, fields, labels, model, note]) => {
      const host = document.getElementById("nc-" + id);
      if (!host || host.dataset.ready) return;
      host.dataset.ready = "1";
      host.classList.add("qip-panel");
      host.innerHTML = '<div class="qip-controls">' + fields.map(([name, min, max, step, val]) =>
        '<label>' + name + '<input type="range" min="' + min + '" max="' + max + '" step="' + step +
        '" value="' + val + '"></label>').join("") + '</div><div class="qip-bars" dir="ltr"></div>' +
        '<pre class="qip-result qip-math-result" dir="ltr" aria-live="polite"></pre><p class="qip-insight"></p>' +
        '<button type="button" class="md-button qip-reset">' + t("Reset experiment", "بازنشانی آزمایش") + "</button>";
      const inputs = [...host.querySelectorAll("input")];
      host.querySelector(".qip-insight").textContent = note;
      function refresh() {
        const result = model(...inputs.map((input) => Number(input.value)));
        inputs.forEach((input) => input.setAttribute("aria-valuetext", input.value));
        host.querySelector(".qip-bars").innerHTML = (result || []).map((v, i) => {
          const width = 100 * Math.abs(v);
          return '<div class="qip-bar-row"><span>' + labels[i] + '</span><div class="qip-track">' +
            '<div style="width:' + width + '%"></div></div><strong>' + v.toFixed(3) + '</strong></div>';
        }).join("");
        host.querySelector(".qip-result").textContent = result ?
          result.map((v, i) => labels[i] + " = " + v.toFixed(4)).join("\n") :
          t("T₂ must not exceed 2T₁ in this model.", "در این مدل T₂ نباید از 2T₁ بیشتر شود.");
      }
      inputs.forEach((input) => input.addEventListener("input", refresh));
      host.querySelector("button").addEventListener("click", () => {
        inputs.forEach((input, i) => { input.value = fields[i][4]; });
        refresh();
      });
      refresh();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
