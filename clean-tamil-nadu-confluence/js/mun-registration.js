(function () {
  "use strict";

  const STORAGE_KEY = "ctnc2027.munApplications.v1";
  const ADMIN_USERNAME = "admin";
  const ADMIN_PASSWORD = "CTNC-Admin-Demo-2027";
  const DELEGATE_FIELDS = ["delegate1", "delegate2", "delegate3", "delegate4", "delegate5"];

  function t(text) {
    return window.CTNC && typeof window.CTNC.t === "function" ? window.CTNC.t(text) : text;
  }

  function cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function countWords(value) {
    const text = cleanText(value);
    return text ? text.split(" ").length : 0;
  }

  function isApplication(record) {
    return !!record &&
      typeof record.id === "string" &&
      typeof record.createdAt === "string" &&
      typeof record.institution === "string" &&
      typeof record.level === "string" &&
      typeof record.district === "string" &&
      typeof record.coordinator === "string" &&
      typeof record.email === "string" &&
      typeof record.mobile === "string" &&
      Array.isArray(record.delegates) &&
      record.delegates.every(function (delegate) { return typeof delegate === "string"; }) &&
      typeof record.experience === "string" &&
      typeof record.screening === "string" &&
      record.declaration === true;
  }

  function loadApplications() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const records = JSON.parse(raw);
    if (!Array.isArray(records) || !records.every(isApplication)) {
      throw new Error("Stored Model UN application data is invalid.");
    }
    return records;
  }

  function saveApplications(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function makeReference(records) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const used = new Set(records.map(function (record) { return record.id; }));
    let reference;
    do {
      const bytes = new Uint8Array(6);
      try {
        if (!window.crypto || !window.crypto.getRandomValues) throw new Error("Secure random values unavailable.");
        window.crypto.getRandomValues(bytes);
      } catch (error) {
        for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
      }
      const suffix = Array.from(bytes, function (byte) { return alphabet[byte % alphabet.length]; }).join("");
      reference = "MUN-2027-" + suffix;
    } while (used.has(reference));
    return reference;
  }

  function showBanner(banner, message) {
    if (!banner) return;
    banner.textContent = t(message);
    banner.setAttribute("data-i18n", message);
    banner.hidden = false;
  }

  function clearFormErrors(form) {
    form.querySelectorAll("[data-field]").forEach(function (field) {
      field.classList.remove("is-invalid");
      field.removeAttribute("aria-invalid");
    });
    form.querySelectorAll("[data-error-for]").forEach(function (node) {
      node.textContent = "";
      node.removeAttribute("data-i18n");
    });
    form.querySelectorAll("[aria-invalid]").forEach(function (node) {
      node.removeAttribute("aria-invalid");
    });
  }

  function showFieldErrors(form, errors) {
    Object.keys(errors).forEach(function (name) {
      const field = form.querySelector('[data-field="' + name + '"]');
      const message = form.querySelector('[data-error-for="' + name + '"]');
      if (field) {
        field.classList.add("is-invalid");
        field.setAttribute("aria-invalid", "true");
        field.querySelectorAll("input, select, textarea").forEach(function (input) {
          input.setAttribute("aria-invalid", "true");
        });
      }
      if (message) message.textContent = t(errors[name]);
      if (message) message.setAttribute("data-i18n", errors[name]);
    });
    showBanner(document.getElementById("mun-form-banner"), "Please review the highlighted fields.");
    const firstInvalid = form.querySelector(".is-invalid input, .is-invalid textarea");
    if (firstInvalid) firstInvalid.focus();
  }

  function readForm(form) {
    const selectedLevel = form.querySelector('input[name="level"]:checked');
    return {
      institution: cleanText(form.elements.institution.value),
      level: selectedLevel ? selectedLevel.value : "",
      district: cleanText(form.elements.district.value),
      coordinator: cleanText(form.elements.coordinator.value),
      email: cleanText(form.elements.email.value).toLowerCase(),
      mobile: cleanText(form.elements.mobile.value),
      delegates: DELEGATE_FIELDS.map(function (name) {
        return cleanText(form.elements[name].value);
      }).filter(Boolean),
      experience: String(form.elements.experience.value || "").trim(),
      screening: String(form.elements.screening.value || "").trim(),
      declaration: form.elements.declaration.checked
    };
  }

  function validate(data) {
    const errors = {};
    if (data.institution.length < 2 || data.institution.length > 120) {
      errors.institution = "Enter the institution name.";
    }
    if (data.level !== "school" && data.level !== "college") {
      errors.level = "Choose school or college.";
    }
    if (data.district.length < 2 || data.district.length > 80) {
      errors.district = "Enter the district.";
    }
    if (data.coordinator.length < 2 || data.coordinator.length > 80) {
      errors.coordinator = "Enter the faculty coordinator’s name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 120) {
      errors.email = "Enter a valid coordinator email address.";
    }
    const mobileDigits = data.mobile.replace(/\D/g, "");
    if (mobileDigits.length < 10 || mobileDigits.length > 13) {
      errors.mobile = "Enter a mobile number with 10 to 13 digits.";
    }
    if (data.delegates.length < 1) {
      errors.delegates = "Enter at least one student delegate.";
    } else if (data.delegates.some(function (delegate) { return delegate.length > 100; })) {
      errors.delegates = "Keep each delegate entry within 100 characters.";
    }
    if (data.experience.length > 1000) {
      errors.experience = "Previous MUN experience must be 1,000 characters or fewer.";
    }
    const words = countWords(data.screening);
    if (words < 1 || words > 150) {
      errors.screening = "Write a screening response of 1 to 150 words.";
    }
    if (!data.declaration) {
      errors.declaration = "Confirm that your institution is sending only this team.";
    }
    return errors;
  }

  function initRegistration() {
    const form = document.getElementById("mun-registration-form");
    if (!form) return;

    const banner = document.getElementById("mun-form-banner");
    const success = document.getElementById("mun-registration-success");
    const submit = form.querySelector('[type="submit"]');
    const wordCount = document.getElementById("mun-word-count");
    const screening = form.elements.screening;

    function updateWordCount() {
      if (!wordCount || !screening) return;
      const count = countWords(screening.value);
      wordCount.textContent = count + " / 150 " + t(count === 1 ? "word" : "words");
    }

    if (screening) screening.addEventListener("input", updateWordCount);
    window.addEventListener("ctnc-lang", updateWordCount);
    updateWordCount();

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (form.dataset.saving === "true") return;
      clearFormErrors(form);
      if (banner) {
        banner.hidden = true;
        banner.textContent = "";
      }

      const data = readForm(form);
      const errors = validate(data);
      if (Object.keys(errors).length) {
        showFieldErrors(form, errors);
        return;
      }

      let records;
      try {
        records = loadApplications();
      } catch (error) {
        showBanner(banner, "Saved applications could not be read. No new application was saved.");
        return;
      }

      const normalizedInstitution = data.institution.toLocaleLowerCase();
      const duplicate = records.some(function (record) {
        return record.institution.toLocaleLowerCase() === normalizedInstitution;
      });
      if (duplicate) {
        showBanner(banner, "A team from this institution is already saved in this browser. Check the local admin dashboard.");
        return;
      }

      const record = {
        id: makeReference(records),
        createdAt: new Date().toISOString(),
        institution: data.institution,
        level: data.level,
        district: data.district,
        coordinator: data.coordinator,
        email: data.email,
        mobile: data.mobile,
        delegates: data.delegates,
        experience: data.experience,
        screening: data.screening,
        declaration: data.declaration
      };

      form.dataset.saving = "true";
      if (submit) submit.disabled = true;
      try {
        records.push(record);
        saveApplications(records);
      } catch (error) {
        form.dataset.saving = "false";
        if (submit) submit.disabled = false;
        showBanner(banner, "This browser could not save the application. Allow site data and try again.");
        return;
      }

      form.hidden = true;
      if (success) {
        document.getElementById("mun-success-institution").textContent = record.institution;
        document.getElementById("mun-success-id").textContent = record.id;
        success.hidden = false;
        success.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    if (submit) submit.disabled = false;
  }

  function appendDetail(list, label, value) {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = t(label);
    description.textContent = value || "—";
    list.appendChild(term);
    list.appendChild(description);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  }

  function initAdmin() {
    const rows = document.getElementById("mun-admin-rows");
    if (!rows) return;
    const empty = document.getElementById("mun-admin-empty");
    const errorBanner = document.getElementById("mun-admin-error");

    function showAdminError(message) {
      errorBanner.textContent = t(message);
      errorBanner.setAttribute("data-i18n", message);
      errorBanner.hidden = false;
    }

    function render() {
      rows.replaceChildren();
      errorBanner.hidden = true;
      errorBanner.removeAttribute("data-i18n");
      let records;
      try {
        records = loadApplications();
      } catch (error) {
        empty.hidden = true;
        showAdminError("Saved Model UN applications could not be read from this browser.");
        return;
      }

      empty.hidden = records.length > 0;
      records.slice().sort(function (a, b) {
        return b.createdAt.localeCompare(a.createdAt);
      }).forEach(function (record) {
        const row = document.createElement("tr");
        const basicValues = [
          record.id,
          record.institution,
          record.level === "school" ? t("School (Classes 9–12)") : t("College"),
          record.district,
          record.coordinator + "\n" + record.email,
          formatDate(record.createdAt)
        ];
        basicValues.slice(0, 5).forEach(function (value, index) {
          const cell = document.createElement("td");
          if (index === 4) cell.className = "mun-admin-coordinator";
          cell.textContent = value;
          row.appendChild(cell);
        });

        const detailCell = document.createElement("td");
        const details = document.createElement("details");
        details.className = "mun-admin-details";
        const summary = document.createElement("summary");
        summary.textContent = t("View application details");
        const detailList = document.createElement("dl");
        appendDetail(detailList, "Coordinator mobile", record.mobile);
        appendDetail(detailList, "Student delegates", record.delegates.join("\n"));
        appendDetail(detailList, "Previous MUN experience", record.experience);
        appendDetail(detailList, "Screening response", record.screening);
        appendDetail(detailList, "Saved", formatDate(record.createdAt));
        details.appendChild(summary);
        details.appendChild(detailList);
        detailCell.appendChild(details);
        row.appendChild(detailCell);

        const savedCell = document.createElement("td");
        savedCell.textContent = basicValues[5];
        row.appendChild(savedCell);

        const actionCell = document.createElement("td");
        const remove = document.createElement("button");
        remove.className = "btn btn-danger btn-sm";
        remove.type = "button";
        remove.dataset.munDelete = record.id;
        remove.textContent = t("Delete");
        actionCell.appendChild(remove);
        row.appendChild(actionCell);
        rows.appendChild(row);
      });
    }

    rows.addEventListener("click", function (event) {
      const button = event.target.closest("[data-mun-delete]");
      if (!button) return;
      const reference = button.dataset.munDelete;
      if (!window.confirm(t("Delete this local Model UN application?"))) return;
      try {
        const records = loadApplications().filter(function (record) { return record.id !== reference; });
        saveApplications(records);
        render();
      } catch (error) {
        showAdminError("This browser could not update the saved Model UN applications.");
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEY || event.key === null) render();
    });
    window.addEventListener("ctnc-lang", render);
    render();
  }

  function initAdminGate() {
    const login = document.getElementById("admin-login");
    const form = document.getElementById("admin-login-form");
    if (!login || !form) return;

    const errorBanner = document.getElementById("admin-login-error");
    const submit = form.querySelector('[type="submit"]');
    const registrations = document.getElementById("admin-registrations");
    const munApplications = document.getElementById("mun-admin-section");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const username = cleanText(form.elements.username.value);
      const password = String(form.elements.password.value || "");
      if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
        const message = "Incorrect username or password.";
        errorBanner.textContent = t(message);
        errorBanner.setAttribute("data-i18n", message);
        errorBanner.hidden = false;
        form.elements.password.value = "";
        form.elements.password.focus();
        return;
      }

      errorBanner.hidden = true;
      errorBanner.textContent = "";
      errorBanner.removeAttribute("data-i18n");
      form.reset();
      login.hidden = true;
      registrations.hidden = false;
      munApplications.hidden = false;
    });

    const logout = document.getElementById("admin-logout");
    if (logout) logout.addEventListener("click", function () { window.location.reload(); });
    if (submit) submit.disabled = false;
  }

  function onReady() {
    initRegistration();
    initAdmin();
    initAdminGate();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onReady);
  else onReady();
})();
