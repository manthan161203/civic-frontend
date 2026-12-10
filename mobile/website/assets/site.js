// Civic Seva public website: the mobile menu, the Login menu, the footer year and the contact
// form. The API address placeholder below is filled in when the image is built
// (mobile/Dockerfile.web). No third-party scripts.
(function () {
  "use strict";

  const API_URL = "__API_URL__";

  // ── Menus ──────────────────────────────────────────────────────────────────
  const nav = document.getElementById("site-nav");
  const navToggle = document.querySelector(".nav-toggle");
  if (nav && navToggle) {
    navToggle.addEventListener("click", function () {
      const open = nav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a.nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const login = document.querySelector(".login");
  const loginButton = login && login.querySelector("button");
  if (login && loginButton) {
    const setLoginOpen = function (open) {
      login.classList.toggle("open", open);
      loginButton.setAttribute("aria-expanded", String(open));
    };
    loginButton.addEventListener("click", function (event) {
      event.stopPropagation();
      setLoginOpen(!login.classList.contains("open"));
    });
    document.addEventListener("click", function (event) {
      if (!login.contains(event.target)) setLoginOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setLoginOpen(false);
    });
  }

  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = function () {
      header.classList.toggle("scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  document.querySelectorAll("[data-year]").forEach(function (element) {
    element.textContent = String(new Date().getFullYear());
  });

  // ── Contact form ───────────────────────────────────────────────────────────
  const form = document.getElementById("contact-form");
  if (!form) return;

  const notice = document.getElementById("form-notice");
  const submit = form.querySelector("button[type=submit]");
  const submitLabel = submit.textContent;

  function showNotice(kind, text) {
    notice.className = "notice show " + kind;
    notice.textContent = text;
    notice.focus();
  }

  function clearErrors() {
    form.querySelectorAll(".field").forEach(function (field) {
      field.classList.remove("invalid");
      const error = field.querySelector(".error");
      if (error) error.textContent = "";
    });
    notice.className = "notice";
    notice.textContent = "";
  }

  function showFieldError(name, message) {
    const input = form.elements.namedItem(name);
    const field = input && input.closest(".field");
    if (!field) return false;
    field.classList.add("invalid");
    const error = field.querySelector(".error");
    if (error) error.textContent = message.replace(/^Value error,\s*/, "");
    input.setAttribute("aria-invalid", "true");
    return true;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") || ""),
      email: String(data.get("email") || ""),
      phone: String(data.get("phone") || "") || null,
      topic: String(data.get("topic") || "general"),
      message: String(data.get("message") || ""),
      website: String(data.get("website") || ""),
    };

    submit.disabled = true;
    submit.textContent = "Sending…";

    fetch(API_URL + "/api/v1/public/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (body) {
            return { status: response.status, body: body };
          });
      })
      .then(function (result) {
        if (result.status >= 200 && result.status < 300) {
          form.reset();
          showNotice("success", result.body.message || "Thank you. Your message has reached our team.");
          return;
        }
        if (result.status === 422 && Array.isArray(result.body.errors)) {
          const placed = result.body.errors.filter(function (error) {
            return error.field && showFieldError(error.field, error.message || "Check this field");
          });
          showNotice("error", placed.length ? "Please check the highlighted fields." : "Please check the form and try again.");
          return;
        }
        if (result.status === 429) {
          showNotice("error", "You have sent several messages already. Please wait an hour, or email us directly.");
          return;
        }
        showNotice("error", result.body.message || "Your message could not be sent just now. Please try again in a few minutes.");
      })
      .catch(function () {
        showNotice("error", "We could not reach the server. Check your connection and try again.");
      })
      .then(function () {
        submit.disabled = false;
        submit.textContent = submitLabel;
      });
  });
})();
