/* English / Tamil switch for every page.
   English stays in the HTML. Tamil lives in js/dict-ta.js.
   The choice is saved in this browser only. */

(function () {
  const LANG_KEY = "ctnc2027.lang";
  const DICT = window.CTNC_DICT || {};
  const originalText = new WeakMap();
  const originalAttr = new WeakMap();
  const originalHTML = new WeakMap();
  let lang = "en";
  let titleEn = "";

  try {
    lang = localStorage.getItem(LANG_KEY) === "ta" ? "ta" : "en";
  } catch (error) {
    lang = "en";
  }

  function t(text) {
    const key = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (lang !== "ta") return key;
    return Object.prototype.hasOwnProperty.call(DICT, key) ? DICT[key] : key;
  }

  function skip(el) {
    let node = el;
    while (node) {
      if (node.nodeType === 1) {
        if (node.hasAttribute("data-no-i18n")) return true;
        if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return true;
      }
      node = node.parentElement;
    }
    return false;
  }

  function inBlock(el) {
    return !!(el && el.closest && el.closest("[data-i18n-block]"));
  }

  function lockOptionValues(root) {
    root.querySelectorAll("option").forEach(function (opt) {
      if (opt.dataset.valueLocked) return;
      if (!opt.hasAttribute("value")) opt.setAttribute("value", opt.textContent.replace(/\s+/g, " ").trim());
      opt.dataset.valueLocked = "1";
    });
  }

  function applyBlocks(root) {
    root.querySelectorAll("[data-i18n-block]").forEach(function (el) {
      if (!originalHTML.has(el)) originalHTML.set(el, el.innerHTML);
      const key = el.getAttribute("data-i18n-block");
      if (lang === "ta" && key && Object.prototype.hasOwnProperty.call(DICT, key)) el.innerHTML = DICT[key];
      else el.innerHTML = originalHTML.get(el);
    });
  }

  function applyText(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || skip(parent) || inBlock(parent)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      const raw = originalText.get(node);
      const key = raw.replace(/\s+/g, " ").trim();
      const parent = node.parentElement;
      const custom = parent && parent.childNodes.length === 1 ? parent.getAttribute("data-i18n") : "";
      const dictKey = custom || key;
      if (lang === "ta" && Object.prototype.hasOwnProperty.call(DICT, dictKey)) {
        const lead = raw.match(/^\s*/)[0];
        const tail = raw.match(/\s*$/)[0];
        node.nodeValue = lead + DICT[dictKey] + tail;
      } else {
        node.nodeValue = raw;
      }
    });
  }

  function applyAttrs(root) {
    root.querySelectorAll("[alt], [placeholder], [aria-label], [title]").forEach(function (el) {
      if (skip(el)) return;
      ["alt", "placeholder", "aria-label", "title"].forEach(function (name) {
        if (!el.hasAttribute(name)) return;
        if (!originalAttr.has(el)) originalAttr.set(el, {});
        const store = originalAttr.get(el);
        if (!Object.prototype.hasOwnProperty.call(store, name)) store[name] = el.getAttribute(name);
        const key = store[name];
        if (!key) return;
        el.setAttribute(name, lang === "ta" && Object.prototype.hasOwnProperty.call(DICT, key) ? DICT[key] : key);
      });
    });
  }

  function applyTitle() {
    if (!titleEn) titleEn = document.title;
    if (lang !== "ta") {
      document.title = titleEn;
      return;
    }
    if (Object.prototype.hasOwnProperty.call(DICT, titleEn)) {
      document.title = DICT[titleEn];
      return;
    }
    const parts = titleEn.split(" · ");
    if (parts.length === 2 && parts[1] === "Clean Tamil Nadu Confluence 2027" && DICT[parts[0]]) {
      document.title = DICT[parts[0]] + " · தூய்மை தமிழ்நாடு சங்கமம் 2027";
      return;
    }
    document.title = titleEn === "Clean Tamil Nadu Confluence 2027" ? "தூய்மை தமிழ்நாடு சங்கமம் 2027" : titleEn;
  }

  function updateSwitch() {
    document.querySelectorAll(".lang-switch").forEach(function (wrap) {
      wrap.setAttribute("aria-label", lang === "ta" ? "மொழி" : "Language");
      wrap.querySelectorAll("[data-set-lang]").forEach(function (button) {
        const on = button.getAttribute("data-set-lang") === lang;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", String(on));
      });
    });
  }

  function apply(root) {
    const scope = root && root.nodeType === 1 ? root : document.body;
    if (!scope) return;
    lockOptionValues(scope);
    applyBlocks(scope);
    applyText(scope);
    applyAttrs(scope);
    if (scope === document.body) applyTitle();
    document.documentElement.lang = lang === "ta" ? "ta" : "en";
    updateSwitch();
  }

  function setLang(next) {
    lang = next === "ta" ? "ta" : "en";
    try { localStorage.setItem(LANG_KEY, lang); } catch (error) { /* ignore */ }
    apply(document.body);
    window.dispatchEvent(new CustomEvent("ctnc-lang"));
  }

  function mountSwitch() {
    const header = document.querySelector(".header-inner");
    if (!header || header.querySelector(".lang-switch")) return;
    const wrap = document.createElement("div");
    wrap.className = "lang-switch";
    wrap.setAttribute("data-no-i18n", "");
    wrap.setAttribute("role", "group");
    wrap.innerHTML = '<button type="button" data-set-lang="en">EN</button><button type="button" data-set-lang="ta">தமிழ்</button>';
    header.appendChild(wrap);
    wrap.addEventListener("click", function (event) {
      const button = event.target.closest("[data-set-lang]");
      if (!button) return;
      setLang(button.getAttribute("data-set-lang"));
    });
  }

  function ensureFont() {
    if (document.getElementById("tamil-font")) return;
    const link = document.createElement("link");
    link.id = "tamil-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&display=swap";
    document.head.appendChild(link);
  }

  window.CTNC = {
    t: t,
    apply: apply,
    setLang: setLang,
    get lang() { return lang; }
  };

  ensureFont();
  mountSwitch();
  apply(document.body);
})();
