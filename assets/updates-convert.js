// Update article points converter: pick your card, type or slide your points, see the partner
// points at that card's ratio. scripts/updates/build.mjs renders the same maths and wording for
// the starting value.
(() => {
  const num = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

  document.querySelectorAll(".up-conv[data-conv]").forEach((box) => {
    const min = Number(box.dataset.min);
    const max = Number(box.dataset.max);
    const toLabel = box.dataset.toLabel;
    const text = box.querySelector("#conv-points");
    const range = box.querySelector("input[type=range]");
    const fill = box.querySelector(".up-calc-fill");
    const total = box.querySelector(".up-conv-total");
    const why = box.querySelector(".up-calc-why");
    const radios = [...box.querySelectorAll("input[name=conv-rate]")];

    const points = () => Number(text.value.replace(/\D/g, "")) || 0;
    const show = (value) => {
      const rate = radios.find((r) => r.checked) || radios[0];
      const from = Number(rate.dataset.from);
      const to = Number(rate.dataset.to);
      total.textContent = num.format(Math.floor(value * to / from));
      why.textContent = value < min
        ? `The minimum transfer is ${num.format(min)} points.`
        : value > max
          ? `The most you can move is ${num.format(max)} points.`
          : `Every ${from} points become ${to}.`;
      box.toggleAttribute("data-out", value < min || value > max);
      const clamped = Math.min(Math.max(value, min), max);
      fill.style.inlineSize = `${((clamped - min) / (max - min)) * 100}%`;
      range.setAttribute("aria-valuetext", num.format(value));
    };

    text.addEventListener("input", () => {
      const value = points();
      range.value = String(Math.min(Math.max(value, min), max));
      show(value);
    });
    text.addEventListener("blur", () => { text.value = num.format(points()); });
    range.addEventListener("input", () => {
      const value = Number(range.value);
      text.value = num.format(value);
      show(value);
    });
    radios.forEach((r) => r.addEventListener("change", () => show(points())));
  });
})();
