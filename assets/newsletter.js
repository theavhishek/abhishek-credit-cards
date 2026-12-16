// Newsletter signup: posts form[data-newsletter] to /api/subscribe without a page load.
// Without JS the form still posts and the function redirects back with ?newsletter=<code>.
// The envelope (.nlx[data-envelope]) is ported from Rare UI's waitlist-envelope (https://rareui.com),
// (c) 2026 Swami Malode, MIT + Commons Clause + Attribution. It only reads and sets data-state;
// the motion lives in newsletter.css.
(() => {
  const MESSAGES = {
    subscribed: "You’re subscribed. Thanks!",
    invalid: "Enter a valid email address.",
    busy: "Too many tries. Please wait a few minutes.",
    closed: "Signups open soon. Please check back.",
    error: "Something went wrong. Please try again.",
  };
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // the flap starts at 0.78s and takes 0.6s; the letter rises once it is clear
  const FLAP_DONE_MS = 1380;
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // wrap each word so the letter title and caption can blur in word by word
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((word, i) => {
      if (i) el.append(" ");
      const span = document.createElement("span");
      span.className = "nlx-word";
      span.style.setProperty("--nlx-i", i);
      span.textContent = word;
      el.append(span);
    });
  }

  function envelope(box, form, input) {
    const root = box.querySelector(".nlx[data-envelope]");
    if (!root) return null;
    const shake = root.querySelector(".nlx-shake");
    const emailLine = root.querySelector("[data-envelope-email]");
    root.querySelectorAll("[data-envelope-reveal]").forEach(splitWords);

    let status = "idle";
    let focused = false;
    const render = () => {
      let state = status;
      if (status === "idle") state = EMAIL.test(input.value.trim()) ? "valid" : focused ? "focus" : "idle";
      root.dataset.state = state;
    };
    form.addEventListener("focusin", () => { focused = true; render(); });
    form.addEventListener("focusout", (event) => {
      if (!form.contains(event.relatedTarget)) { focused = false; render(); }
    });
    input.addEventListener("input", () => {
      if (status === "error") status = "idle";
      render();
    });

    return {
      pending() { status = "pending"; input.readOnly = true; render(); },
      settle() { input.readOnly = false; if (status === "pending") status = "idle"; render(); },
      error() {
        status = "error";
        input.readOnly = false;
        render();
        if (reduceMotion() || !shake) return;
        shake.classList.remove("is-shaking");
        void shake.offsetWidth; // restart the shake on every failed try
        shake.classList.add("is-shaking");
      },
      success(email) {
        status = "success";
        input.readOnly = true;
        if (emailLine) emailLine.textContent = email || "";
        root.querySelector(".nlx-field")?.setAttribute("inert", "");
        render();
        setTimeout(() => root.setAttribute("data-open", ""), reduceMotion() ? 0 : FLAP_DONE_MS);
      },
    };
  }

  function setup(form) {
    const box = form.closest(".nl") || form.parentElement;
    const input = form.querySelector('input[name="email"]');
    const button = form.querySelector('button[type="submit"]');
    const status = box.querySelector(".nl-status");
    const done = box.querySelector(".nl-done");
    const env = envelope(box, form, input);

    const show = (code, message) => {
      if (code === "subscribed" && env) {
        env.success(input.value.trim());
        status.textContent = "You’re subscribed. Every email has an unsubscribe link.";
        status.dataset.tone = "ok";
        status.classList.add("sr-only");
        return;
      }
      if (code === "subscribed" && done) {
        form.hidden = true;
        done.hidden = false;
        return;
      }
      status.classList.remove("sr-only");
      status.textContent = message || MESSAGES[code] || MESSAGES.error;
      status.dataset.tone = code === "subscribed" ? "ok" : "error";
      input.setAttribute("aria-invalid", code === "invalid" ? "true" : "false");
      if (code !== "subscribed") env?.error();
      if (code === "invalid") input.focus();
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (button.getAttribute("aria-busy") === "true") return;
      const email = input.value.trim();
      if (!email || !input.checkValidity() || (env && !EMAIL.test(email))) return show("invalid");

      status.textContent = "";
      button.setAttribute("aria-busy", "true");
      env?.pending();
      try {
        const res = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email, company: form.elements.company?.value || "" }),
        });
        const data = await res.json().catch(() => ({}));
        env?.settle();
        show(data.code || (res.ok ? "subscribed" : "error"), data.message);
      } catch {
        env?.settle();
        show("error", "Couldn’t reach the server. Check your connection and try again.");
      } finally {
        button.removeAttribute("aria-busy");
      }
    });

    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") {
        input.setAttribute("aria-invalid", "false");
        status.textContent = "";
      }
    });

    // Result of a no-JS post: show it once, then tidy the URL.
    const params = new URLSearchParams(location.search);
    const code = params.get("newsletter");
    if (code && MESSAGES[code]) {
      show(code);
      params.delete("newsletter");
      const query = params.toString();
      history.replaceState(history.state, "", location.pathname + (query ? `?${query}` : "") + location.hash);
    }
  }

  const start = () => document.querySelectorAll("form[data-newsletter]").forEach(setup);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
