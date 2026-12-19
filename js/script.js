/* Clean Tamil Nadu Confluence 2027
   Shared behaviour for navigation, registration, admin and check-in.
   Records stay in this browser's localStorage. This is a demonstration,
   not a secure account system and not a shared multi-user database. */

(function () {
  const STORAGE_KEY = "ctnc2027.registrations.v1";
  const EMAILJS_SERVICE_ID = "service_ruvpq8g";
  const EMAILJS_TEMPLATE_ID = "template_7pzovrl";
  const EMAILJS_PUBLIC_KEY = "e4IKVU3Dm9vhrNwS1";
  const COMPETITIONS = {
    "short-film": "Short Film Competition",
    reels: "Reels Competition",
    cleanathon: "Cleanathon 2027",
    plastathon: "Plastathon 2027",
    cultural: "Cultural Competitions",
    "model-un": "Clean Tamil Nadu Model UN",
    "idea-presentation": "Idea Presentation",
    "startup-pitch": "Startup Innovation Pitch"
  };
  const CATEGORIES = [
    "Delegate",
    "Government official",
    "Local body representative",
    "Student or youth",
    "Researcher",
    "Exhibitor",
    "Community volunteer",
    "Media",
    "Visitor"
  ];

  document.documentElement.classList.add("js");

  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function loadRegistrations() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveRegistrations(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function formatWhen(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  }

  function createId(existing) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const used = new Set(existing.map(function (record) { return record.id; }));
    let id = "";
    do {
      let body = "";
      const bytes = new Uint8Array(6);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
      else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
      for (let i = 0; i < bytes.length; i += 1) body += alphabet[bytes[i] % alphabet.length];
      id = "CTNC-2027-" + body;
    } while (used.has(id));
    return id;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function csvCell(value) {
    const text = String(value ?? "");
    if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  onReady(function () {
    initMasthead();
    initNav();
    initReveal();
    initCountdown();
    const year = document.querySelector("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());
    initRegistration();
    initAdmin();
    initCheckin();
  });

  function initMasthead() {
    const mast = document.getElementById("masthead");
    if (!mast) return;
    const onScroll = function () {
      mast.classList.toggle("scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initNav() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.getElementById("site-nav");
    const path = location.pathname.split("/").pop() || "index.html";
    const programme = ["contests.html", "showcase.html", "expo.html", "roundtable.html"];

    document.querySelectorAll(".site-nav a, .site-footer a").forEach(function (link) {
      const href = link.getAttribute("href");
      if (href === path) link.setAttribute("aria-current", "page");
    });

    if (programme.indexOf(path) !== -1) {
      const dropBtn = document.querySelector(".nav-drop-btn");
      if (dropBtn) dropBtn.classList.add("is-current");
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        const open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          nav.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    document.querySelectorAll(".nav-drop-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        const parent = button.parentElement;
        const open = parent.classList.toggle("open");
        button.setAttribute("aria-expanded", String(open));
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav && toggle) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  function initReveal() {
    const nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (node) { node.classList.add("in"); });
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    nodes.forEach(function (node) { observer.observe(node); });
  }

  function initCountdown() {
    const timer = document.querySelector("[data-countdown]");
    if (!timer) return;

    const target = Date.parse(timer.getAttribute("data-target"));
    if (Number.isNaN(target)) throw new Error("Countdown target must be a valid date.");

    const parts = {
      days: timer.querySelector("[data-countdown-days]"),
      hours: timer.querySelector("[data-countdown-hours]"),
      minutes: timer.querySelector("[data-countdown-minutes]"),
      seconds: timer.querySelector("[data-countdown-seconds]")
    };
    if (Object.keys(parts).some(function (key) { return !parts[key]; })) {
      throw new Error("Countdown is missing a time unit.");
    }

    let intervalId;
    function update() {
      let totalSeconds = Math.max(0, Math.floor((target - Date.now()) / 1000));
      parts.days.textContent = String(Math.floor(totalSeconds / 86400));
      totalSeconds %= 86400;
      parts.hours.textContent = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
      totalSeconds %= 3600;
      parts.minutes.textContent = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
      parts.seconds.textContent = String(totalSeconds % 60).padStart(2, "0");
      if (target <= Date.now() && intervalId) window.clearInterval(intervalId);
    }

    update();
    if (target > Date.now()) intervalId = window.setInterval(update, 1000);
  }

  function createQrAttachment(referenceId) {
    const QrCode = window.QRCode;
    if (typeof QrCode !== "function") throw new Error("The QR code generator is unavailable.");

    const holder = document.createElement("div");
    holder.style.position = "fixed";
    holder.style.left = "-10000px";
    holder.style.top = "0";
    document.body.appendChild(holder);

    try {
      new QrCode(holder, {
        text: referenceId,
        width: 256,
        height: 256,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QrCode.CorrectLevel.M
      });
      const canvas = holder.querySelector("canvas");
      if (canvas) return canvas.toDataURL("image/png");
      const image = holder.querySelector("img");
      if (image && image.src.indexOf("data:image/") === 0) return image.src;
      throw new Error("The QR code image could not be created.");
    } finally {
      holder.remove();
    }
  }

  function initRegistration() {
    const form = document.getElementById("register-form");
    if (!form) return;
    const banner = document.getElementById("form-banner");
    const success = document.getElementById("register-success");
    const emailStatus = document.getElementById("registration-email-status");
    const retryEmail = document.getElementById("retry-registration-email");
    const registrationId = document.getElementById("registration-id");
    const formTitle = document.getElementById("registration-form-title");
    let currentRegistration = null;
    let emailSending = false;
    let emailClientInitialized = false;
    const translated = function (message) {
      return window.CTNC && typeof window.CTNC.t === "function" ? window.CTNC.t(message) : message;
    };

    async function sendWelcomeEmail(record) {
      if (emailSending) return;
      emailSending = true;
      if (emailStatus) emailStatus.textContent = translated("Sending your welcome email...");
      if (retryEmail) {
        retryEmail.hidden = true;
        retryEmail.disabled = true;
      }

      try {
        if (!window.emailjs || typeof window.emailjs.send !== "function") {
          throw new Error("EmailJS could not be loaded.");
        }
        if (!emailClientInitialized) {
          if (typeof window.emailjs.init !== "function") throw new Error("EmailJS could not be initialized.");
          window.emailjs.init({
            publicKey: EMAILJS_PUBLIC_KEY,
            limitRate: { id: "ctnc-registration", throttle: 1000 }
          });
          emailClientInitialized = true;
        }

        const qrAttachment = createQrAttachment(record.id);
        const competitionName = record.competitionName || "Event registration";
        const competitionDetails = Object.keys(record.competitionDetails || {}).map(function (key) {
          const value = record.competitionDetails[key];
          if (value === "" || value === null || typeof value === "undefined") return "";
          return key + ": " + (typeof value === "boolean" ? (value ? "Yes" : "No") : value);
        }).filter(Boolean);
        if (!competitionDetails.length && record.interests && record.interests.length) {
          competitionDetails.push("Areas of interest: " + record.interests.join(", "));
        }
        const response = await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
          to_email: record.email,
          to_name: record.fullName,
          participant_name: record.fullName,
          reference_id: record.id,
          registration_id: record.id,
          competition_name: competitionName,
          competition_details: competitionDetails.join("\n") || "No additional details provided.",
          thank_you_message: "Thank you, " + record.fullName + ", for registering for " + competitionName + ". We look forward to welcoming you to Clean Tamil Nadu Confluence 2027.",
          qr_code_url: qrAttachment,
          qr_attachment: qrAttachment
        });
        if (!response || response.status < 200 || response.status >= 300) {
          throw new Error("EmailJS did not accept the welcome email.");
        }
        if (emailStatus) emailStatus.textContent = translated("Check your email for the welcome message and QR code. Check your spam or junk folder if it is missing.");
      } catch (error) {
        console.error("Could not send the registration welcome email.", error);
        if (emailStatus) {
          emailStatus.textContent = translated("Your registration was saved, but the welcome email could not be sent. Please retry.");
        }
        if (retryEmail) retryEmail.hidden = false;
      } finally {
        emailSending = false;
        if (retryEmail) retryEmail.disabled = false;
      }
    }

    const params = new URLSearchParams(location.search);
    const wanted = params.get("interest");
    if (wanted) {
      form.querySelectorAll('input[name="interests"]').forEach(function (box) {
        if (box.value === wanted) box.checked = true;
      });
    }
    const competitionSlug = params.get("competition") || "";
    const competitionName = COMPETITIONS[competitionSlug] || "";
    const invalidCompetition = !!competitionSlug && !competitionName;
    form.querySelectorAll("[data-competition]").forEach(function (fieldset) {
      const active = fieldset.getAttribute("data-competition") === competitionSlug && !!competitionName;
      fieldset.hidden = !active;
      fieldset.disabled = !active;
    });
    if (competitionName && formTitle) {
      formTitle.textContent = translated(competitionName + " registration");
      const description = document.getElementById("selected-competition-description");
      if (description) {
        description.textContent = translated("Complete the competition details below. Your entry is saved in this browser; the welcome email includes your registration ID and QR code.");
      }
    } else if (competitionSlug && banner) {
      showBanner(banner, translated("This competition link is not valid. Choose one of the competitions and try again."));
    }

    function collectCompetitionDetails() {
      const activeFieldset = form.querySelector("[data-competition]:not([disabled])");
      const details = {};
      if (!activeFieldset) return details;
      activeFieldset.querySelectorAll("input[name], select[name], textarea[name]").forEach(function (control) {
        const holder = control.closest("[data-field]");
        const label = holder && (holder.querySelector(".label") || holder.querySelector(".check span"));
        const key = label
          ? label.textContent.replace(/\s+/g, " ").replace(/\s*\*\s*$/, "").trim()
          : control.name;
        const value = control.type === "checkbox" ? control.checked : control.value.trim();
        details[key] = value;
      });
      return details;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (form.dataset.saving === "true") return;
      if (invalidCompetition) {
        showBanner(banner, translated("This competition link is not valid. Choose one of the competitions and try again."));
        return;
      }
      clearErrors(form);
      if (banner) {
        banner.hidden = true;
        banner.textContent = "";
      }

      const data = {
        fullName: valueOf(form, "fullName").replace(/\s+/g, " ").trim(),
        email: valueOf(form, "email").trim().toLowerCase(),
        phone: valueOf(form, "phone").trim(),
        organisation: valueOf(form, "organisation").trim(),
        designation: valueOf(form, "designation").trim(),
        category: valueOf(form, "category"),
        interests: Array.from(form.querySelectorAll('input[name="interests"]:checked')).map(function (box) {
          return box.value;
        }),
        competitionDetails: collectCompetitionDetails()
      };

      const errors = validate(data);
      const activeFieldset = form.querySelector("[data-competition]:not([disabled])");
      if (activeFieldset) {
        activeFieldset.querySelectorAll("input[name], select[name], textarea[name]").forEach(function (control) {
          const missing = control.type === "checkbox"
            ? !control.checked
            : control.required && !control.value.trim();
          if (control.disabled || (!missing && control.validity.valid)) return;
          errors[control.name] = missing || control.validity.valueMissing
            ? "Complete this required field."
            : control.validity.typeMismatch
              ? "Enter a valid value."
              : "Check this value and try again.";
        });
      }
      if (Object.keys(errors).length) {
        showErrors(form, errors);
        const first = form.querySelector(".is-invalid input, .is-invalid select, .is-invalid textarea");
        if (first) first.focus();
        return;
      }

      let records = [];
      try {
        records = loadRegistrations();
      } catch (error) {
        showBanner(banner, "This browser could not read saved registrations.");
        return;
      }

      const duplicate = records.find(function (record) {
        return record.email === data.email && (record.competitionSlug || "") === (competitionName ? competitionSlug : "");
      });
      if (competitionSlug === "model-un") {
        const institution = data.organisation.replace(/\s+/g, " ").toLocaleLowerCase();
        const existingTeam = records.find(function (record) {
          return record.competitionSlug === "model-un" &&
            String(record.organisation || "").replace(/\s+/g, " ").toLocaleLowerCase() === institution;
        });
        if (existingTeam) {
          showBanner(banner, translated("A Model UN team from this institution is already registered in this browser. A second team entry was not created.") + " (" + existingTeam.id + ").");
          return;
        }
      }
      if (duplicate) {
        const duplicateMessage = competitionName
          ? translated("This email already has a registration for this competition in this browser. A second record was not created.")
          : translated("This email already has an event registration in this browser. A second record was not created.");
        showBanner(banner, duplicateMessage + " (" + duplicate.id + ").");
        return;
      }

      const record = {
        id: createId(records),
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        organisation: data.organisation,
        designation: data.designation,
        category: data.category,
        interests: data.interests,
        competitionSlug: competitionName ? competitionSlug : "",
        competitionName: competitionName,
        competitionDetails: data.competitionDetails,
        createdAt: new Date().toISOString(),
        checkedIn: false,
        checkedInAt: null
      };

      currentRegistration = record;
      form.dataset.saving = "true";
      const submit = form.querySelector('[type="submit"]');
      if (submit) submit.disabled = true;

      try {
        records.push(record);
        saveRegistrations(records);
      } catch (error) {
        form.dataset.saving = "false";
        if (submit) submit.disabled = false;
        showBanner(banner, "This browser could not save the registration. Allow site data for this page and try again.");
        return;
      }

      form.hidden = true;
      if (success) {
        success.hidden = false;
      }
      if (registrationId) registrationId.textContent = record.id;
      sendWelcomeEmail(record);
    });

    if (retryEmail) {
      retryEmail.addEventListener("click", function () {
        if (currentRegistration) sendWelcomeEmail(currentRegistration);
      });
    }

  }

  function valueOf(form, name) {
    const field = form.elements[name];
    return field ? String(field.value || "") : "";
  }

  function validate(data) {
    const errors = {};
    if (!/^[\p{L}][\p{L}\s.'-]{1,79}$/u.test(data.fullName)) {
      errors.fullName = "Enter a full name using letters, spaces, apostrophes or hyphens.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = "Enter a valid email address.";
    const digits = data.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) errors.phone = "Enter a phone number with 10 to 13 digits.";
    if (data.organisation.length < 2 || data.organisation.length > 80) errors.organisation = "Enter an organisation, school or collective.";
    if (data.designation.length < 2 || data.designation.length > 80) errors.designation = "Enter a designation or role.";
    if (CATEGORIES.indexOf(data.category) === -1) errors.category = "Choose a participant category.";
    if (!data.interests.length) errors.interests = "Choose at least one interest.";
    return errors;
  }

  function clearErrors(form) {
    form.querySelectorAll(".is-invalid").forEach(function (field) { field.classList.remove("is-invalid"); });
    form.querySelectorAll(".field-error").forEach(function (node) { node.textContent = ""; });
  }

  function showErrors(form, errors) {
    Object.keys(errors).forEach(function (key) {
      const activeFieldset = form.querySelector("[data-competition]:not([disabled])");
      const holder = activeFieldset && activeFieldset.querySelector('[data-field="' + key + '"]')
        || form.querySelector('[data-field="' + key + '"]');
      const message = activeFieldset && activeFieldset.querySelector('[data-error-for="' + key + '"]')
        || form.querySelector('[data-error-for="' + key + '"]');
      if (holder) holder.classList.add("is-invalid");
      if (message) {
        const error = errors[key];
        message.textContent = window.CTNC && typeof window.CTNC.t === "function" ? window.CTNC.t(error) : error;
      }
    });
  }

  function showBanner(banner, message) {
    if (!banner) return;
    banner.hidden = false;
    banner.textContent = message;
  }

  function initAdmin() {
    const tableBody = document.getElementById("reg-rows");
    if (!tableBody) return;
    const search = document.getElementById("admin-search");
    const category = document.getElementById("admin-category");
    const status = document.getElementById("admin-status");
    const dialog = document.getElementById("detail-dialog");
    const empty = document.getElementById("admin-empty");
    const translated = function (message) {
      return window.CTNC && typeof window.CTNC.t === "function" ? window.CTNC.t(message) : message;
    };

    function currentFilter() {
      return {
        q: (search?.value || "").trim().toLowerCase(),
        category: category?.value || "all",
        status: status?.value || "all"
      };
    }

    function filtered() {
      const filter = currentFilter();
      return loadRegistrations().filter(function (record) {
        const detailText = Object.keys(record.competitionDetails || {}).map(function (key) {
          return key + " " + record.competitionDetails[key];
        }).join(" ");
        const hay = [record.id, record.fullName, record.email, record.organisation, record.designation, record.category, record.competitionName, detailText]
          .join(" ")
          .toLowerCase();
        if (filter.q && hay.indexOf(filter.q) === -1) return false;
        if (filter.category !== "all" && record.category !== filter.category) return false;
        if (filter.status === "in" && !record.checkedIn) return false;
        if (filter.status === "out" && record.checkedIn) return false;
        return true;
      });
    }

    function render() {
      const all = loadRegistrations();
      const rows = filtered();
      const checked = all.filter(function (record) { return record.checkedIn; }).length;
      setText("stat-total", all.length);
      setText("stat-shown", rows.length);
      setText("stat-in", checked);
      setText("stat-out", all.length - checked);
      tableBody.innerHTML = rows.map(function (record) {
        return (
          "<tr>" +
          "<td>" + escapeHtml(record.id) + "</td>" +
          "<td>" + escapeHtml(record.fullName) + "</td>" +
          "<td>" + escapeHtml(record.email) + "</td>" +
          "<td>" + escapeHtml(record.category) + "</td>" +
          "<td>" + escapeHtml(translated(record.competitionName || "Event registration")) + "</td>" +
          "<td>" + (record.checkedIn ? "Checked in" : "Not checked in") + "</td>" +
          "<td><div class='row-actions'>" +
          "<button type='button' class='btn btn-ghost btn-sm' data-view='" + escapeHtml(record.id) + "'>View</button>" +
          "<button type='button' class='btn btn-danger btn-sm' data-delete='" + escapeHtml(record.id) + "'>Delete</button>" +
          "</div></td></tr>"
        );
      }).join("");
      if (empty) empty.hidden = rows.length !== 0;
    }

    tableBody.addEventListener("click", function (event) {
      const view = event.target.closest("[data-view]");
      const remove = event.target.closest("[data-delete]");
      if (view) openDetail(view.getAttribute("data-view"), dialog);
      if (remove) {
        const id = remove.getAttribute("data-delete");
        if (!window.confirm("Delete registration " + id + " from this browser?")) return;
        const next = loadRegistrations().filter(function (record) { return record.id !== id; });
        saveRegistrations(next);
        render();
      }
    });

    [search, category, status].forEach(function (control) {
      if (!control) return;
      control.addEventListener("input", render);
      control.addEventListener("change", render);
    });

    const exporter = document.getElementById("export-csv");
    if (exporter) {
      exporter.addEventListener("click", function () {
        const rows = filtered();
        const header = ["Registration ID", "Full name", "Email", "Phone", "Organisation", "Designation", "Category", "Competition", "Competition details", "Interests", "Registered at", "Checked in", "Checked in at"];
        const lines = [header.join(",")].concat(rows.map(function (record) {
          return [
            record.id,
            record.fullName,
            record.email,
            record.phone,
            record.organisation,
            record.designation,
            record.category,
            record.competitionName || "Event registration",
            Object.keys(record.competitionDetails || {}).map(function (key) {
              return key + ": " + record.competitionDetails[key];
            }).join("; "),
            (record.interests || []).join("; "),
            formatWhen(record.createdAt),
            record.checkedIn ? "Yes" : "No",
            formatWhen(record.checkedInAt)
          ].map(csvCell).join(",");
        }));
        const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "clean-tamil-nadu-confluence-registrations.csv";
        link.click();
        URL.revokeObjectURL(url);
      });
    }

    const close = document.getElementById("close-dialog");
    if (close && dialog) close.addEventListener("click", function () { dialog.close(); });
    window.addEventListener("storage", render);
    window.addEventListener("ctnc-lang", render);
    render();
  }

  function openDetail(id, dialog) {
    const record = loadRegistrations().find(function (item) { return item.id === id; });
    const mount = document.getElementById("detail-body");
    if (!record || !dialog || !mount) return;
    const rows = [
      ["Registration ID", record.id],
      ["Full name", record.fullName],
      ["Email", record.email],
      ["Phone", record.phone],
      ["Organisation", record.organisation],
      ["Designation", record.designation],
      ["Category", record.category],
      ["Interests", (record.interests || []).join(", ")],
      ["Competition", record.competitionName || "Event registration"],
      ["Registered", formatWhen(record.createdAt)],
      ["Check-in", record.checkedIn ? "Checked in " + formatWhen(record.checkedInAt) : "Not checked in"]
    ];
    Object.keys(record.competitionDetails || {}).forEach(function (label) {
      rows.push([label, record.competitionDetails[label]]);
    });
    const translated = function (message) {
      return window.CTNC && typeof window.CTNC.t === "function" ? window.CTNC.t(message) : message;
    };
    mount.innerHTML = rows.map(function (row) {
      const value = row[0] === "Competition" ? translated(row[1]) : row[1];
      return "<div><dt>" + escapeHtml(translated(row[0])) + "</dt><dd>" + escapeHtml(value) + "</dd></div>";
    }).join("");
    if (typeof dialog.showModal === "function") dialog.showModal();
  }

  function initCheckin() {
    const form = document.getElementById("checkin-form");
    if (!form) return;
    const results = document.getElementById("checkin-results");
    const live = document.getElementById("checkin-live");

    function renderStats() {
      const all = loadRegistrations();
      const checked = all.filter(function (record) { return record.checkedIn; }).length;
      setText("check-total", all.length);
      setText("check-in", checked);
      setText("check-out", all.length - checked);
    }

    function paint(records, note) {
      if (!results) return;
      if (!records.length) {
        results.innerHTML = "<p class='empty'>" + escapeHtml(note || "No matching registration in this browser.") + "</p>";
        return;
      }
      results.innerHTML = records.map(function (record) {
        const status = record.checkedIn
          ? "<span class='pill pill-ok'>Checked in " + escapeHtml(formatWhen(record.checkedInAt)) + "</span>"
          : "<span class='pill pill-wait'>Not checked in</span>";
        const action = record.checkedIn
          ? "<button type='button' class='btn btn-ghost btn-sm' disabled>Already checked in</button>"
          : "<button type='button' class='btn btn-forest btn-sm' data-checkin='" + escapeHtml(record.id) + "'>Mark check-in</button>";
        return (
          "<article class='card person'>" +
          "<div><p class='kicker'>" + escapeHtml(record.id) + "</p>" +
          "<h3>" + escapeHtml(record.fullName) + "</h3>" +
          "<p class='muted'>" + escapeHtml(record.email) + " · " + escapeHtml(record.phone) + "<br>" +
          escapeHtml(record.designation) + ", " + escapeHtml(record.organisation) + "<br>" +
          escapeHtml(record.category) + " · " + escapeHtml((record.interests || []).join(", ")) + "</p>" +
          status + "</div><div>" + action + "</div></article>"
        );
      }).join("");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const query = valueOf(form, "query").trim().toLowerCase();
      if (query.length < 2) {
        paint([], "Enter at least two characters of a registration ID, name or email.");
        return;
      }
      const matches = loadRegistrations().filter(function (record) {
        return [record.id, record.fullName, record.email].join(" ").toLowerCase().indexOf(query) !== -1;
      });
      paint(matches);
    });

    results.addEventListener("click", function (event) {
      const button = event.target.closest("[data-checkin]");
      if (!button) return;
      const id = button.getAttribute("data-checkin");
      const records = loadRegistrations();
      const record = records.find(function (item) { return item.id === id; });
      if (!record) return;
      if (record.checkedIn) {
        if (live) live.textContent = record.id + " was already checked in.";
        paint([record]);
        return;
      }
      record.checkedIn = true;
      record.checkedInAt = new Date().toISOString();
      saveRegistrations(records);
      if (live) live.textContent = record.fullName + " is checked in. This status is saved only in this browser.";
      renderStats();
      paint([record]);
    });

    window.addEventListener("storage", renderStats);
    renderStats();
  }

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = String(value);
  }
})();
