// Civic Seva public website: the menus, the product tour tabs, the live numbers, the footer year
// and the contact form. The API address placeholder below is filled in when the image is built
// (mobile/Dockerfile.web). No third-party scripts.
(function () {
  "use strict";

  const API_URL = "__API_URL__";
  const IS_API_CONFIGURED = API_URL.indexOf("__") !== 0;
  const LIVE_STATS_DAYS = 30;
  // The most wards the public leaderboard returns in one call.
  const LIVE_STATS_WARD_LIMIT = 100;
  const LIVE_STATS_TIMEOUT_MS = 8000;

  // ── Menus ──────────────────────────────────────────────────────────────────
  function setupDisclosure(button, panel, onClose) {
    const setOpen = function (open) {
      panel.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      if (!open && onClose) onClose();
    };
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      setOpen(panel.hidden);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || panel.hidden) return;
      const hadFocus = panel.contains(document.activeElement);
      setOpen(false);
      if (hadFocus) button.focus();
    });
    return setOpen;
  }

  const login = document.querySelector(".login");
  const loginButton = login && login.querySelector("button");
  const loginMenu = document.getElementById("login-menu");
  if (login && loginButton && loginMenu) {
    const setLoginOpen = setupDisclosure(loginButton, loginMenu);
    document.addEventListener("click", function (event) {
      if (!login.contains(event.target)) setLoginOpen(false);
    });
    login.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !login.contains(event.relatedTarget)) setLoginOpen(false);
    });
  }

  const navToggle = document.querySelector(".nav-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  if (navToggle && mobileMenu) {
    const setMenuOpen = setupDisclosure(navToggle, mobileMenu);
    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenuOpen(false);
      });
    });
  }

  document.querySelectorAll("[data-year]").forEach(function (element) {
    element.textContent = String(new Date().getFullYear());
  });

  // ── Product tour tabs ──────────────────────────────────────────────────────
  // Without script every panel shows, one under the other. With it, the tabs follow the ARIA
  // tabs pattern: arrow keys, Home and End move between tabs and select the one reached.
  const tabList = document.querySelector("[role=tablist]");
  if (tabList) {
    const tabs = Array.prototype.slice.call(tabList.querySelectorAll("[role=tab]"));
    const selectTab = function (selectedTab, shouldFocus) {
      tabs.forEach(function (tab) {
        const isSelected = tab === selectedTab;
        tab.setAttribute("aria-selected", String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
        const panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) panel.hidden = !isSelected;
      });
      if (shouldFocus) selectedTab.focus();
    };
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        selectTab(tab, false);
      });
      tab.addEventListener("keydown", function (event) {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        selectTab(tabs[nextIndex], true);
      });
    });
    tabList.hidden = false;
    const tour = tabList.closest(".tour");
    if (tour) tour.classList.add("is-tabbed");
    selectTab(tabs[0], false);
  }

  // ── Live numbers ───────────────────────────────────────────────────────────
  // Real counts from the public ward leaderboard, fetched when the reader nears the section.
  // The section stays hidden when the request fails or there is nothing to show yet, so the
  // page never shows a made-up or empty number.
  const liveSection = document.getElementById("live");
  if (liveSection && IS_API_CONFIGURED && typeof fetch === "function") {
    const formatCount = function (count) {
      return count.toLocaleString("en-IN");
    };
    const setStat = function (name, text) {
      const element = liveSection.querySelector('[data-stat="' + name + '"]');
      if (element) element.textContent = text;
    };
    const showLiveStats = function (wards) {
      const isCount = function (value) {
        return typeof value === "number" && Number.isFinite(value) && value >= 0;
      };
      const validWards = wards.filter(function (ward) {
        return ward && typeof ward.ward === "string" && isCount(ward.total_issues) && isCount(ward.resolved_issues);
      });
      if (validWards.length === 0) return;
      const reportedCount = validWards.reduce(function (sum, ward) {
        return sum + ward.total_issues;
      }, 0);
      const resolvedCount = validWards.reduce(function (sum, ward) {
        return sum + ward.resolved_issues;
      }, 0);
      const isCapped = wards.length >= LIVE_STATS_WARD_LIMIT;
      setStat("reported", formatCount(reportedCount));
      setStat("resolved", formatCount(resolvedCount));
      setStat("wards", formatCount(validWards.length) + (isCapped ? "+" : ""));
      setStat("top-ward", validWards[0].ward);
      if (isCapped) {
        setStat(
          "note",
          "Counts cover the top " + LIVE_STATS_WARD_LIMIT + " wards on the public leaderboard: wards with at least 3 reports in the last " + LIVE_STATS_DAYS + " days."
        );
      }
      liveSection.hidden = false;
    };
    const loadLiveStats = function () {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller
        ? window.setTimeout(function () {
            controller.abort();
          }, LIVE_STATS_TIMEOUT_MS)
        : null;
      fetch(API_URL + "/api/v1/public/leaderboard?limit=" + LIVE_STATS_WARD_LIMIT + "&days=" + LIVE_STATS_DAYS, {
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined,
      })
        .then(function (response) {
          if (!response.ok) throw new Error("Leaderboard answered " + response.status);
          return response.json();
        })
        .then(function (body) {
          if (body && body.success !== false && Array.isArray(body.data)) showLiveStats(body.data);
        })
        .catch(function () {
          // The numbers are a nice extra: on any failure the section simply stays hidden.
          liveSection.hidden = true;
        })
        .then(function () {
          if (timer) window.clearTimeout(timer);
        });
    };
    const trigger = document.getElementById("features") || liveSection.previousElementSibling;
    if ("IntersectionObserver" in window && trigger) {
      const observer = new IntersectionObserver(
        function (entries) {
          if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
          observer.disconnect();
          loadLiveStats();
        },
        { rootMargin: "600px 0px" }
      );
      observer.observe(trigger);
    } else {
      loadLiveStats();
    }
  }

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
      const input = field.querySelector("input, select, textarea");
      if (input) input.removeAttribute("aria-invalid");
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
