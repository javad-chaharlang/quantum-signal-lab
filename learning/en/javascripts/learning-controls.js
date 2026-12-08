/* Shared range readouts and keyboard access for scrollable execution results. */
(function () {
  "use strict";

  function start() {
    const sliders = new Map();
    const rangeSelector = '.qip-controls label > input[type="range"], .qil-controls label > input[type="range"]';
    for (const input of document.querySelectorAll(rangeSelector)) {
      const label = input.parentElement;
      if (label.querySelector("output")) continue;
      const header = document.createElement("span");
      header.className = "qip-range-header";
      const caption = document.createElement("span");
      for (const node of [...label.childNodes]) {
        if (node !== input) caption.append(node);
      }
      const value = document.createElement("span");
      value.className = "qip-current-value";
      value.dir = "ltr";
      value.setAttribute("aria-hidden", "true");
      header.append(caption, value);
      label.prepend(header);

      const update = () => { value.textContent = input.value; };
      sliders.set(input, update);
      input.addEventListener("input", update);
      input.addEventListener("change", update);
      update();
    }

    document.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      const panel = button?.closest(".qip-panel, .qec-panel, [id$='-explorer']");
      if (!panel) return;
      for (const input of panel.querySelectorAll('input[type="range"]')) {
        sliders.get(input)?.();
      }
    });

    const results = document.querySelectorAll(".lab-execution pre");
    const focusScrollable = (pre) => {
      const overflows = pre.scrollHeight > pre.clientHeight + 1
        || pre.scrollWidth > pre.clientWidth + 1;
      if (overflows) pre.tabIndex = 0;
      else pre.removeAttribute("tabindex");
    };
    if (results.length) {
      const observer = new ResizeObserver((entries) => {
        for (const {target} of entries) focusScrollable(target);
      });
      for (const pre of results) {
        observer.observe(pre);
        focusScrollable(pre);
      }
      document.fonts.ready.then(() => results.forEach(focusScrollable));
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
