/*! Media Boxes 4.0.0, lite build | (c) castleplugins */
var MediaBoxes = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.js
  var index_exports = {};
  __export(index_exports, {
    DEFAULTS: () => DEFAULTS,
    MediaBoxesElement: () => MediaBoxesElement,
    createLightbox: () => createLightbox,
    renderItem: () => renderItem,
    version: () => version
  });

  // src/lightbox/config.js
  var TOOLBAR_KEYS = [
    "counter",
    "zoom",
    "slideshow",
    "fullscreen",
    "thumbs",
    "close"
  ];
  var DEFAULT_TOOLBAR = {
    left: ["counter"],
    right: [
      "zoom",
      "slideshow",
      "fullscreen",
      "thumbs",
      "close"
    ]
  };
  var KEY_ACTIONS = ["next", "prev", "first", "last", "zoomIn", "zoomOut", "zoomReset", "slideshow", "fullscreen", "close", "none"];
  var DEFAULT_KEYS = {
    ArrowRight: "next",
    ArrowLeft: "prev",
    Home: "first",
    End: "last",
    "+": "zoomIn",
    "=": "zoomIn",
    "-": "zoomOut",
    _: "zoomOut",
    0: "zoomReset",
    " ": "slideshow",
    f: "fullscreen"
  };
  var WHEELS = ["zoom", "slide", "close"];
  var LIGHTBOX_DEFAULTS = {
    loop: true,
    counter: true,
    captions: true,
    thumbnails: true,
    zoom: true,
    slideshow: { enabled: true, autoStart: false, interval: 4e3, pauseOnHover: false },
    fullscreen: true,
    transition: "slide",
    openAnimation: "zoom",
    swipeToClose: true,
    motion: "spring",
    toolbar: null,
    backdropClick: "close",
    idle: 2500,
    wheel: "zoom",
    keyboard: true,
    preload: 1,
    itemGallery: "inline"
  };
  var isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  var off = (v) => v === false || v === "false" || v === "none" || v === null;
  function normalizeToolbar(value) {
    if (!isObj(value)) return null;
    const seen = /* @__PURE__ */ new Set();
    const side = (list, fallback) => {
      if (!Array.isArray(list)) return fallback.slice();
      const out = [];
      for (const e of list) {
        if (typeof e === "string") {
          if (TOOLBAR_KEYS.includes(e) && !seen.has(e)) {
            seen.add(e);
            out.push(e);
          }
        } else if (isObj(e) && typeof e.id === "string" && e.id.trim() && !seen.has(`c:${e.id}`)) {
          seen.add(`c:${e.id}`);
          const b = { id: e.id.trim() };
          if (typeof e.icon === "string" && e.icon) b.icon = e.icon;
          if (typeof e.label === "string" && e.label) b.label = e.label;
          if (typeof e.onClick === "function") b.onClick = e.onClick;
          out.push(b);
        }
      }
      return out;
    };
    return { left: side(value.left, DEFAULT_TOOLBAR.left), right: side(value.right, DEFAULT_TOOLBAR.right) };
  }
  function normalizeKeyboard(value) {
    if (value === false || value === "false") return false;
    if (!isObj(value)) return true;
    const out = {};
    for (const [key, action] of Object.entries(value)) {
      const k = key.length === 1 ? key.toLowerCase() : key;
      if (off(action)) out[k] = "none";
      else if (KEY_ACTIONS.includes(action)) out[k] = action;
    }
    return out;
  }
  function resolveKeymap(keyboard) {
    const kb = normalizeKeyboard(keyboard);
    if (kb === false) return null;
    return kb === true ? { ...DEFAULT_KEYS } : { ...DEFAULT_KEYS, ...kb };
  }
  function keyAction(map, key, rtl = false) {
    if (!map) return null;
    const k = key.length === 1 ? key.toLowerCase() : key;
    let action = map[k] || null;
    if (rtl && (k === "ArrowLeft" || k === "ArrowRight")) action = action === "next" ? "prev" : action === "prev" ? "next" : action;
    return !action || action === "none" ? null : action;
  }
  function normalizeLightbox(user) {
    const u = isObj(user) ? user : {};
    const D = LIGHTBOX_DEFAULTS;
    const o = { ...D, ...u };
    const s = u.slideshow;
    o.slideshow = { ...D.slideshow, ...isObj(s) ? s : { enabled: s !== false } };
    o.slideshow.pauseOnHover = o.slideshow.pauseOnHover === true;
    o.motion = o.motion === "ease" ? "ease" : "spring";
    o.toolbar = normalizeToolbar(o.toolbar);
    o.backdropClick = off(o.backdropClick) ? false : "close";
    const idle = Number(o.idle);
    o.idle = off(o.idle) ? false : Number.isFinite(idle) && idle > 0 ? idle : D.idle;
    o.wheel = WHEELS.includes(o.wheel) ? o.wheel : D.wheel;
    o.keyboard = normalizeKeyboard(o.keyboard);
    const pre = Number(o.preload);
    o.itemGallery = o.itemGallery === "isolated" ? "isolated" : "inline";
    o.preload = Number.isFinite(pre) ? Math.min(5, Math.max(0, Math.round(pre))) : D.preload;
    return o;
  }

  // src/core/slides.js
  var VIDEO_TYPES = ["video", "youtube", "vimeo"];
  function normalizeVideoPlay(value) {
    return value === "inline" ? "inline" : "lightbox";
  }
  var hasMain = (item) => !!item.media?.src && item.media.type !== "link" && item.media.type !== "none";
  function isLightboxItem(item) {
    return hasMain(item) || !item.media?.src && (item.gallery?.length || 0) > 0;
  }
  function slideId(itemId, n) {
    return n === 0 ? itemId : `${itemId}~${n + 1}`;
  }
  function itemSlides(item) {
    const out = [];
    if (hasMain(item)) {
      const m = item.media;
      out.push({
        type: m.type,
        src: m.src,
        width: m.width,
        height: m.height,
        thumb: m.thumb,
        alt: m.alt || item.title,
        title: item.title,
        caption: m.caption || item.text,
        poster: m.poster,
        srcset: m.srcset,
        sizes: m.sizes
      });
    }
    for (const g of item.gallery || []) {
      out.push({
        type: g.type,
        src: g.src,
        width: g.width,
        height: g.height,
        thumb: g.thumb || (g.type === "image" ? g.src : void 0),
        alt: g.alt || g.title || item.title,
        title: g.title || item.title,
        caption: g.caption,
        poster: g.poster,
        srcset: g.srcset,
        sizes: g.sizes
      });
    }
    return out.map((slide, n) => ({ ...slide, id: slideId(item.id, n) }));
  }
  function buildSlideList(items, { mode = "inline", item = null, n = 0 } = {}) {
    const isolated = mode === "isolated" && item && (item.gallery?.length || 0) > 0;
    const source = isolated ? [item] : items;
    const entries = [];
    for (const it of source) {
      const slides = itemSlides(it);
      slides.forEach((slide, i) => entries.push({ item: it, n: i, count: slides.length, slide }));
    }
    let index = item ? entries.findIndex((e) => e.item === item && e.n === n) : -1;
    if (index < 0 && item) index = entries.findIndex((e) => e.item === item);
    return { entries, index };
  }
  function resolvePlayMode(defaultMode, itemMode, type, hasGallery) {
    if (hasGallery) return "lightbox";
    if (type === "iframe") return itemMode === "inline" ? "inline" : "lightbox";
    if (!VIDEO_TYPES.includes(type)) return "lightbox";
    const mode = itemMode === "inline" || itemMode === "lightbox" ? itemMode : defaultMode;
    return mode === "inline" ? "inline" : "lightbox";
  }

  // src/core/options.js
  var DEFAULTS = {
    layout: "masonry",
    // one of LAYOUTS
    columns: 4,
    // integer >= 1, or 'auto' (then minColumnWidth decides)
    minColumnWidth: 260,
    // px, used when columns === 'auto'
    gap: 16,
    // px. number, or [rowGap, columnGap]
    aspectRatio: 4 / 3,
    // number (w/h) or 'W/H' string. Cell ratio of the grid layout
    breakpoints: null,
    // null = derive from columns (see deriveBreakpoints). An array (even []) is used as given
    skin: "card",
    // 'card' | 'plain' | 'caption' | 'overlay' | 'hover' | 'image'
    hover: { overlay: "fade", image: "zoom" },
    enter: "fade-up",
    // 'none'|'fade'|'fade-up'|'scale'|'flip'
    stagger: 40,
    duration: 450,
    load: { mode: "button", initial: 12, step: 8, pending: 0 },
    // mode: one of LOAD_MODES; pending: section 17
    filters: [],
    deepLink: {
      filter: true,
      lightbox: true
    },
    lightbox: {
      // see section 15; defaults live in lightbox/config.js
      enabled: true,
      ...LIGHTBOX_DEFAULTS,
      scope: "filtered"
      // 'filtered' | 'all'
    },
    theme: "light",
    // 'light' | 'dark' | 'auto' (follows the OS, opt-in)
    priceDecimals: "auto",
    // renderItem: 'auto' (whole amounts without decimals) | integer 0..6
    videoBadge: true,
    // play icon + duration chip on video items
    videoPlay: "lightbox",
    // 'lightbox' | 'inline': where video items play (section 16)
    galleryBadge: true,
    // count chip on items with a gallery (section 16)
    currency: "USD",
    // renderItem: ISO 4217 code used to format a numeric `price`
    locale: void 0,
    // renderItem: BCP 47 tag for Intl.NumberFormat (undefined = browser default)
    showTerms: "first",
    // renderItem: 'first' | 'all' | false | '<group name>'
    i18n: {
      all: "All",
      loadMore: "Load more",
      loading: "Loading\u2026",
      noResults: "Nothing matches your filters.",
      showing: "Showing {count} of {total}",
      close: "Close",
      next: "Next",
      previous: "Previous",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      play: "Start slideshow",
      pause: "Pause slideshow",
      fullscreen: "Fullscreen",
      exitFullscreen: "Exit fullscreen",
      thumbnails: "Thumbnails",
      counter: "{current} / {total}",
      open: "Open {title}",
      error: "This could not be loaded.",
      lightbox: "Lightbox",
      gallery: "{n} photos",
      playVideo: "Play {title}",
      stopVideo: "Stop video"
    }
  };
  var LAYOUTS = [
    "grid",
    "masonry"
  ];
  var SKINS = ["card", "plain", "caption", "overlay", "hover", "image"];
  var ENTERS = ["none", "fade", "fade-up", "scale", "flip"];
  var THEMES = ["auto", "light", "dark"];
  var LOAD_MODES = [
    "all",
    "button"
  ];
  var FILTER_UIS = ["pills", "tabs", "select"];
  function isPlainObject(value) {
    if (value === null || typeof value !== "object") return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }
  function clone(value) {
    if (Array.isArray(value)) return value.map(clone);
    if (isPlainObject(value)) {
      const out = {};
      for (const [key, v] of Object.entries(value)) if (v !== void 0) out[key] = clone(v);
      return out;
    }
    return value;
  }
  function mergeOptions(base2, ...overrides) {
    let result = isPlainObject(base2) ? clone(base2) : {};
    for (const override of overrides) {
      if (!isPlainObject(override)) continue;
      for (const [key, value] of Object.entries(override)) {
        if (value === void 0) continue;
        if (isPlainObject(value) && isPlainObject(result[key])) result[key] = mergeOptions(result[key], value);
        else result[key] = clone(value);
      }
    }
    return result;
  }
  function parseRatio(value) {
    const fallback = 4 / 3;
    if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : fallback;
    if (typeof value !== "string") return fallback;
    const parts = value.split(/[/:]/).map((p) => parseFloat(p));
    if (parts.length === 1 && parts[0] > 0 && Number.isFinite(parts[0])) return parts[0];
    if (parts.length === 2 && parts[0] > 0 && parts[1] > 0 && parts.every(Number.isFinite)) return parts[0] / parts[1];
    return fallback;
  }
  function toNumber(value) {
    if (typeof value === "string" && value.trim() === "") return null;
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : null;
  }
  function normalizeGap(value, fallback = [16, 16]) {
    let parts;
    if (Array.isArray(value)) parts = value;
    else if (typeof value === "string") parts = value.split(/[\s,]+/).filter(Boolean);
    else parts = [value];
    const nums = parts.map(toNumber).filter((n) => n !== null).map((n) => Math.max(0, n));
    if (!nums.length) return fallback.slice();
    return [nums[0], nums.length > 1 ? nums[1] : nums[0]];
  }
  function normalizeColumns(value, fallback = 4) {
    if (value === "auto") return "auto";
    const n = toNumber(value);
    return n === null ? fallback : Math.max(1, Math.round(n));
  }
  function oneOf(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
  }
  function num(value, fallback, min = 0) {
    const n = toNumber(value);
    return n === null ? fallback : Math.max(min, n);
  }
  function normalizeFilter(filter, i18n) {
    const base2 = {
      label: "",
      ui: "pills",
      all: i18n.all,
      counts: false
    };
    if (typeof filter === "string") filter = { group: filter.trim() };
    if (!isPlainObject(filter) || typeof filter.group !== "string" || !filter.group.trim()) return null;
    const out = { ...base2, ...filter, group: filter.group.trim() };
    out.ui = oneOf(out.ui, FILTER_UIS, "pills");
    out.counts = !!out.counts;
    out.label = String(out.label ?? "");
    out.all = String(out.all ?? i18n.all);
    return out;
  }
  function normalizeFilters(value, i18n) {
    let list = value;
    if (typeof list === "string") list = list.split(",");
    if (!Array.isArray(list)) return [];
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const entry of list) {
      const filter = normalizeFilter(entry, i18n);
      if (!filter || seen.has(filter.group)) continue;
      seen.add(filter.group);
      out.push(filter);
    }
    return out;
  }
  function normalizeBreakpoint(bp) {
    if (!isPlainObject(bp)) return null;
    const maxWidth = toNumber(bp.maxWidth);
    if (maxWidth === null) return null;
    const out = { ...bp, maxWidth };
    if (bp.columns !== void 0) out.columns = normalizeColumns(bp.columns, void 0);
    if (bp.gap !== void 0) out.gap = normalizeGap(bp.gap);
    if (bp.aspectRatio !== void 0) out.aspectRatio = parseRatio(bp.aspectRatio);
    if (out.columns === void 0) delete out.columns;
    return out;
  }
  function sortedBreakpoints(list) {
    return (Array.isArray(list) ? list : []).map(normalizeBreakpoint).filter(Boolean).sort((a, b) => a.maxWidth - b.maxWidth);
  }
  function normalizePriceDecimals(value) {
    if (value === "auto" || value === void 0 || value === null || value === "") return "auto";
    const n = toNumber(value);
    return n === null ? "auto" : Math.min(6, Math.max(0, Math.round(n)));
  }
  function normalizeToggleGroup(value, defaults) {
    if (typeof value === "boolean") return { ...defaults, enabled: value };
    return isPlainObject(value) ? value : { ...defaults };
  }
  function normalizeOptions(options) {
    const o = mergeOptions(DEFAULTS, isPlainObject(options) ? options : {});
    const i18n = o.i18n;
    o.layout = oneOf(o.layout, LAYOUTS, DEFAULTS.layout);
    o.skin = oneOf(o.skin, SKINS, DEFAULTS.skin);
    o.enter = oneOf(o.enter, ENTERS, DEFAULTS.enter);
    o.theme = oneOf(o.theme, THEMES, DEFAULTS.theme);
    o.columns = normalizeColumns(o.columns, DEFAULTS.columns);
    o.minColumnWidth = num(o.minColumnWidth, DEFAULTS.minColumnWidth, 1);
    o.gap = normalizeGap(o.gap);
    o.aspectRatio = parseRatio(o.aspectRatio);
    o.stagger = num(o.stagger, DEFAULTS.stagger);
    o.duration = num(o.duration, DEFAULTS.duration);
    o.breakpoints = Array.isArray(o.breakpoints) ? sortedBreakpoints(o.breakpoints) : null;
    o.currency = typeof o.currency === "string" && /^[A-Za-z]{3}$/.test(o.currency.trim()) ? o.currency.trim().toUpperCase() : DEFAULTS.currency;
    if (typeof o.locale === "string" && o.locale.trim()) o.locale = o.locale.trim();
    else delete o.locale;
    o.priceDecimals = normalizePriceDecimals(o.priceDecimals);
    o.videoBadge = o.videoBadge !== false && o.videoBadge !== "false" && o.videoBadge !== 0;
    o.videoPlay = normalizeVideoPlay(o.videoPlay);
    o.galleryBadge = o.galleryBadge !== false && o.galleryBadge !== "false" && o.galleryBadge !== 0;
    o.showTerms = o.showTerms === false ? false : typeof o.showTerms === "string" && o.showTerms.trim() ? o.showTerms.trim() : DEFAULTS.showTerms;
    const load = isPlainObject(o.load) ? o.load : {};
    o.load = {
      ...load,
      mode: oneOf(load.mode, LOAD_MODES, DEFAULTS.load.mode),
      initial: Math.max(1, Math.round(num(load.initial, DEFAULTS.load.initial))),
      step: Math.max(1, Math.round(num(load.step, DEFAULTS.load.step))),
      pending: Math.max(0, Math.round(num(load.pending, 0)))
      // section 17: items the host adds later
    };
    o.hover = { ...DEFAULTS.hover, ...isPlainObject(o.hover) ? o.hover : {} };
    o.filters = normalizeFilters(o.filters, i18n);
    o.deepLink = { ...DEFAULTS.deepLink, ...typeof o.deepLink === "boolean" ? {
      filter: o.deepLink,
      lightbox: o.deepLink
    } : isPlainObject(o.deepLink) ? o.deepLink : {} };
    o.lightbox = normalizeLightbox(mergeOptions(DEFAULTS.lightbox, normalizeToggleGroup(o.lightbox, DEFAULTS.lightbox)));
    return o;
  }
  function deriveBreakpoints(columns, gap) {
    const cap = (n) => [Math.min(n, gap[0]), Math.min(n, gap[1])];
    return [
      { maxWidth: 480, columns: columns >= 4 ? 2 : 1, gap: cap(10) },
      { maxWidth: 720, columns: columns >= 6 ? 3 : Math.min(columns, 2), gap: cap(12) },
      { maxWidth: 1024, columns: columns >= 6 ? 4 : Math.min(columns, 3) }
    ];
  }
  function resolveBreakpoint(options, containerWidth) {
    const width = Number.isFinite(containerWidth) ? containerWidth : 0;
    let list;
    if (Array.isArray(options.breakpoints)) list = sortedBreakpoints(options.breakpoints);
    else {
      const base2 = normalizeColumns(options.columns, DEFAULTS.columns);
      list = base2 === "auto" ? [] : deriveBreakpoints(base2, normalizeGap(options.gap));
    }
    const bp = list.find((b) => b.maxWidth >= width) || {};
    const pick = (key) => bp[key] !== void 0 ? bp[key] : options[key];
    const gap = normalizeGap(pick("gap"));
    const aspectRatio = parseRatio(pick("aspectRatio"));
    let columns = normalizeColumns(pick("columns"), DEFAULTS.columns);
    if (columns === "auto") {
      const min = num(pick("minColumnWidth"), DEFAULTS.minColumnWidth, 1);
      columns = Math.max(1, Math.floor((width + gap[1]) / (min + gap[1])));
    }
    return {
      columns,
      gap,
      aspectRatio
    };
  }
  function attr(el, name) {
    const value = el.getAttribute(name);
    return value === void 0 ? null : value;
  }
  function parseBool(value) {
    return !(value === "false" || value === "0" || value === "off" || value === "no");
  }
  function optionsFromAttributes(el) {
    const out = {};
    const text = (name) => {
      const v = attr(el, name);
      return v === null || v.trim() === "" ? void 0 : v.trim();
    };
    const number = (name) => {
      const v = text(name);
      if (v === void 0) return void 0;
      const n = toNumber(v);
      return n === null ? void 0 : n;
    };
    for (const key of ["layout", "skin", "enter", "theme"]) {
      const v = text(key);
      if (v !== void 0) out[key] = v;
    }
    const columns = text("columns");
    if (columns === "auto") out.columns = "auto";
    else if (columns !== void 0 && toNumber(columns) !== null) out.columns = toNumber(columns);
    const minColumnWidth = number("min-column-width");
    if (minColumnWidth !== void 0) out.minColumnWidth = minColumnWidth;
    const gap = text("gap");
    if (gap !== void 0) {
      const parts = gap.split(/[\s,]+/).map(toNumber);
      if (parts.length && parts.every((n) => n !== null)) out.gap = parts.length === 1 ? parts[0] : [parts[0], parts[1]];
    }
    const ratio = text("aspect-ratio");
    if (ratio !== void 0) out.aspectRatio = ratio.includes("/") || ratio.includes(":") ? parseRatio(ratio) : toNumber(ratio) ?? void 0;
    if (out.aspectRatio === void 0) delete out.aspectRatio;
    const mode = text("load");
    const initial = number("initial");
    const step = number("step");
    const pending = number("pending");
    if (mode !== void 0 || initial !== void 0 || step !== void 0 || pending !== void 0) {
      out.load = {};
      if (mode !== void 0) out.load.mode = mode;
      if (initial !== void 0) out.load.initial = initial;
      if (step !== void 0) out.load.step = step;
      if (pending !== void 0) out.load.pending = pending;
    }
    const overlay = text("hover-overlay");
    const image = text("hover-image");
    if (overlay !== void 0 || image !== void 0) {
      out.hover = {};
      if (overlay !== void 0) out.hover.overlay = overlay;
      if (image !== void 0) out.hover.image = image;
    }
    const filter = text("filter");
    if (filter !== void 0) {
      const groups = filter.split(",").map((g) => g.trim()).filter(Boolean);
      if (groups.length) out.filters = groups.map((group) => ({ group }));
    }
    const lightbox = text("lightbox");
    if (lightbox !== void 0) out.lightbox = { enabled: parseBool(lightbox.toLowerCase()) };
    return out;
  }
  function resolveOptions(el) {
    let json = {};
    const script = el.querySelector(":scope > script[data-mb-options]");
    if (script) {
      try {
        const parsed = JSON.parse(script.textContent || "{}");
        if (isPlainObject(parsed)) json = parsed;
        else console.warn("[media-boxes] data-mb-options must be a JSON object", el);
      } catch (error) {
        console.warn("[media-boxes] invalid JSON in data-mb-options", error);
      }
    }
    return normalizeOptions(mergeOptions(DEFAULTS, json, optionsFromAttributes(el), el._mbOptions));
  }

  // src/utils/dom.js
  function h(tag, props = {}, children = []) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === "class") el.className = value;
      else if (key === "text") el.textContent = value;
      else if (key === "html") el.innerHTML = value;
      else if (key === "dataset") Object.assign(el.dataset, value);
      else if (key === "style") Object.assign(el.style, value);
      else if (key === "attrs") for (const [a, v] of Object.entries(value)) {
        if (v != null && v !== false) el.setAttribute(a, v === true ? "" : String(v));
      }
      else if (key === "on") for (const [type, handler] of Object.entries(value)) el.addEventListener(type, handler);
      else el[key] = value;
    }
    for (const child of children) {
      if (child == null || child === false) continue;
      el.append(child);
    }
    return el;
  }
  function prefersReducedMotion() {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function rafThrottle(fn) {
    let frame = 0;
    return (...args) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        fn(...args);
      });
    };
  }
  function emit(el, type, detail = {}, cancelable = false) {
    return el.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, cancelable, detail }));
  }
  function format(template, values = {}) {
    return String(template).replace(/\{(\w+)\}/g, (_, key) => key in values ? values[key] : "");
  }
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  // src/utils/icons.js
  var PATHS = {
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    "arrow-left": '<path d="M15 5l-7 7 7 7"/>',
    "arrow-right": '<path d="M9 5l7 7-7 7"/>',
    expand: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke-linejoin="round"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    "zoom-in": '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.4-4.4M11 8.5v5M8.5 11h5"/>',
    "zoom-out": '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.4-4.4M8.5 11h5"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    "fullscreen-exit": '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
    images: '<rect x="3.5" y="8" width="12.5" height="12.5" rx="2"/><path d="M8 4.5h9.5a3 3 0 0 1 3 3V17"/>'
  };
  function icon(name, size2 = 20) {
    const body = PATHS[name] || "";
    return `<svg class="mb-svg" width="${size2}" height="${size2}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  }
  var ICON_NAMES = Object.keys(PATHS);

  // src/utils/srcset.js
  function parseSrcset(text) {
    const out = [];
    for (const part of String(text || "").split(/,(?=\s)|,\s*$/)) {
      const bits = part.trim().split(/\s+/);
      const url = bits[0];
      if (!url) continue;
      const c = { url };
      const d = bits[1];
      if (d) {
        const n = parseFloat(d);
        if (!(n > 0)) continue;
        if (/w$/i.test(d)) c.w = n;
        else if (/x$/i.test(d)) c.x = n;
        else continue;
      }
      out.push(c);
    }
    return out;
  }
  function smallestCandidate(text) {
    let best = null;
    let bestSize = Infinity;
    for (const c of parseSrcset(text)) {
      const size2 = c.w ?? (c.x ?? 1) * 1e6;
      if (size2 < bestSize) {
        best = c;
        bestSize = size2;
      }
    }
    return best ? best.url : "";
  }

  // src/core/items.js
  var IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|svg)$/i;
  var VIDEO_EXT = /\.(mp4|webm|ogv|mov)$/i;
  var YOUTUBE = /^(?:https?:)?\/\/(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch|embed\/|shorts\/|v\/)|youtu\.be\/)/i;
  var VIMEO = /^(?:https?:)?\/\/(?:www\.)?(?:player\.)?vimeo\.com\//i;
  function slugify(value) {
    return String(value ?? "").normalize("NFD").replace(new RegExp("\\p{M}+", "gu"), "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  }
  function detectMediaType(url) {
    const src = String(url ?? "").trim();
    if (!src) return "link";
    if (src.startsWith("#") && src.length > 1) return "html";
    if (YOUTUBE.test(src)) return "youtube";
    if (VIMEO.test(src)) return "vimeo";
    const path = src.split(/[?#]/)[0];
    if (IMAGE_EXT.test(path)) return "image";
    if (VIDEO_EXT.test(path)) return "video";
    return "link";
  }
  function numberAttr(el, name) {
    const n = parseFloat(el?.getAttribute(name));
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  function spanValue(el, name) {
    const n = parseInt(el.getAttribute(name), 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }
  function groupName(filter) {
    return typeof filter === "string" ? filter : filter?.group;
  }
  var GALLERY_TYPES = ["image", "video", "youtube", "vimeo", "iframe", "html"];
  function parseGalleryLink(a) {
    const src = (a.getAttribute("href") || "").trim();
    const type = a.getAttribute("data-mb-type") || detectMediaType(src);
    if (!src || !GALLERY_TYPES.includes(type)) return null;
    const entry = { type, src };
    const img = a.querySelector("img");
    const w = numberAttr(a, "data-mb-width");
    const hgt = numberAttr(a, "data-mb-height");
    if (w) entry.width = w;
    if (hgt) entry.height = hgt;
    for (const [key, attr2] of [["srcset", "data-mb-srcset"], ["sizes", "data-mb-sizes"], ["poster", "data-mb-poster"]]) {
      const v = a.getAttribute(attr2);
      if (v) entry[key] = v;
    }
    const thumb = a.getAttribute("data-mb-thumb") || img && (img.currentSrc || img.getAttribute("src") || smallestCandidate(img.getAttribute("srcset"))) || (type === "image" ? smallestCandidate(entry.srcset) || "" : "");
    if (thumb) entry.thumb = thumb;
    if (img) entry.alt = img.getAttribute("alt") ?? "";
    const title = (a.getAttribute("title") || "").trim();
    const caption = (a.getAttribute("data-mb-caption") ?? a.textContent ?? "").trim();
    if (title) entry.title = title;
    if (caption) entry.caption = caption;
    return entry;
  }
  function parseItem(el, index, options = {}) {
    const groups = (options.filters || []).map(groupName).filter(Boolean);
    if (!groups.length) groups.push("category");
    const titleEl = el.querySelector(".mb-title");
    const title = (el.getAttribute("data-title") ?? titleEl?.textContent ?? "").trim();
    const text = (el.querySelector(".mb-text")?.textContent ?? "").trim();
    const dateAttr = el.getAttribute("data-date");
    const parsedDate = dateAttr ? Date.parse(dateAttr) : NaN;
    const terms = {};
    const labels = {};
    const reserved = /* @__PURE__ */ new Set(["id", "title", "cols", "rows", "date"]);
    for (const group of groups) {
      const attrName = `data-${group.toLowerCase()}`;
      reserved.add(attrName.slice(5));
      const slugs = [];
      for (const raw of (el.getAttribute(attrName) || "").split(",")) {
        const label = raw.trim();
        const slug = slugify(label);
        if (!slug) continue;
        if (!(slug in labels)) labels[slug] = label;
        if (!slugs.includes(slug)) slugs.push(slug);
      }
      terms[group] = slugs;
    }
    const data = {};
    for (const { name, value } of Array.from(el.attributes)) {
      if (!name.startsWith("data-")) continue;
      const key = name.slice(5);
      if (reserved.has(key) || key.startsWith("mb-")) continue;
      data[key] = value.trim() !== "" && /^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : value;
    }
    const mediaEl = el.querySelector(".mb-media");
    const img = mediaEl?.querySelector("img") ?? null;
    let ratio = null;
    const w = numberAttr(img, "width");
    const hgt = numberAttr(img, "height");
    if (w && hgt) ratio = w / hgt;
    else {
      const dw = numberAttr(mediaEl, "data-mb-width");
      const dh = numberAttr(mediaEl, "data-mb-height");
      if (dw && dh) ratio = dw / dh;
    }
    let media = { type: "none", src: "" };
    if (mediaEl) {
      const isLink = mediaEl.tagName === "A";
      const src = (isLink ? mediaEl.getAttribute("href") : null) || mediaEl.getAttribute("data-mb-src") || "";
      if (src) {
        media = { type: mediaEl.getAttribute("data-mb-type") || detectMediaType(src), src };
        const mw = numberAttr(mediaEl, "data-mb-width");
        const mh = numberAttr(mediaEl, "data-mb-height");
        if (mw) media.width = mw;
        if (mh) media.height = mh;
        const caption = mediaEl.getAttribute("data-mb-caption");
        const poster = mediaEl.getAttribute("data-mb-poster");
        const srcset = mediaEl.getAttribute("data-mb-srcset");
        const sizes = mediaEl.getAttribute("data-mb-sizes");
        if (srcset) media.srcset = srcset;
        if (sizes) media.sizes = sizes;
        if (caption) media.caption = caption;
        if (poster) media.poster = poster;
      }
      if (img) {
        const thumb = img.currentSrc || img.src || smallestCandidate(img.getAttribute("srcset"));
        if (thumb) media.thumb = thumb;
        media.alt = img.getAttribute("alt") ?? "";
      }
      if (title) media.title = title;
    }
    const gallery = Array.from(el.querySelectorAll(".mb-gallery a[href]")).map(parseGalleryLink).filter(Boolean);
    const play = el.getAttribute("data-mb-play");
    return {
      id: el.getAttribute("data-id") || `mb-${index}`,
      el,
      index,
      title,
      text,
      date: Number.isNaN(parsedDate) ? null : parsedDate,
      terms,
      labels,
      data,
      ratio,
      span: { cols: spanValue(el, "data-cols"), rows: spanValue(el, "data-rows") },
      media,
      gallery,
      play: play === "inline" || play === "lightbox" ? play : null,
      searchText: `${title} ${text}`.toLowerCase()
    };
  }
  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const dateOnly = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
    return new Intl.DateTimeFormat(void 0, dateOnly ? { dateStyle: "medium", timeZone: "UTC" } : { dateStyle: "medium" }).format(date);
  }
  function formatPrice(value, { currency = "USD", locale, decimals = "auto" } = {}) {
    if (typeof value === "string" && !/^\s*-?\d+(\.\d+)?\s*$/.test(value)) return value.trim();
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value ?? "").trim();
    const fixed = typeof decimals === "number" && Number.isFinite(decimals) ? Math.min(6, Math.max(0, Math.round(decimals))) : null;
    try {
      const base2 = new Intl.NumberFormat(locale, { style: "currency", currency });
      let digits = null;
      if (fixed !== null) digits = fixed;
      else {
        const normal = base2.resolvedOptions().maximumFractionDigits;
        const scale = 10 ** normal;
        if (Number.isInteger(Math.round(n * scale) / scale)) digits = 0;
      }
      if (digits === null) return base2.format(n);
      return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
    } catch {
      try {
        return new Intl.NumberFormat(locale).format(n);
      } catch {
        return String(n);
      }
    }
  }
  function isSafeHref(href) {
    const value = String(href ?? "").trim().replace(/[\u0000-\u0020]+/g, "");
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value);
    return !scheme || ["http", "https", "mailto", "tel"].includes(scheme[1].toLowerCase());
  }
  function metaNode(entry) {
    const spec = typeof entry === "string" || typeof entry === "number" ? { text: entry } : entry;
    if (!spec || typeof spec !== "object" || spec.text == null || String(spec.text).trim() === "") return null;
    const cls = typeof spec.class === "string" && spec.class.trim() ? spec.class.trim() : "mb-meta-item";
    const text = String(spec.text);
    if (spec.href && isSafeHref(spec.href)) return h("a", { class: cls, attrs: { href: spec.href }, text });
    if (spec.datetime) return h("time", { class: cls, attrs: { datetime: spec.datetime }, text });
    return h("span", { class: cls, text });
  }
  function galleryNode(entry) {
    const src = String(entry?.src ?? "").trim();
    if (!src || !src.startsWith("#") && !isSafeHref(src)) return null;
    const attrs = { href: src, "data-mb-type": entry.type, "data-mb-width": entry.width, "data-mb-height": entry.height, "data-mb-srcset": entry.srcset, "data-mb-sizes": entry.sizes, "data-mb-poster": entry.poster, "data-mb-thumb": entry.thumb, title: entry.title };
    return h("li", {}, [h("a", { attrs, text: entry.caption != null ? String(entry.caption) : "" })]);
  }
  function renderItem(data, options = {}) {
    const { id, title, text, date, terms = {}, data: extra = {}, thumb, media, link, span, meta, price, author, overlay, badge, duration, play } = data;
    const attrs = {};
    if (id != null && id !== "") attrs["data-id"] = id;
    if (date) attrs["data-date"] = date;
    const groupNames = Object.keys(terms).filter((g) => /^[a-z][\w-]*$/i.test(g));
    for (const group of groupNames) {
      const labels = (terms[group] || []).map((t) => String(t).trim()).filter(Boolean);
      if (labels.length) attrs[`data-${group.toLowerCase()}`] = labels.join(", ");
    }
    for (const [key, value] of Object.entries(extra)) {
      if (value != null && /^[a-z][\w-]*$/i.test(key)) attrs[`data-${key}`] = String(value);
    }
    if (duration != null && String(duration).trim() !== "") attrs["data-duration"] = String(duration).trim();
    if (play === "inline" || play === "lightbox") attrs["data-mb-play"] = play;
    if (span?.cols) attrs["data-cols"] = span.cols;
    if (span?.rows) attrs["data-rows"] = span.rows;
    const children = [];
    if (thumb || media) {
      const mediaAttrs = {};
      if (media) {
        if (media.src) mediaAttrs.href = media.src;
        if (media.type) mediaAttrs["data-mb-type"] = media.type;
        if (media.width) mediaAttrs["data-mb-width"] = media.width;
        if (media.height) mediaAttrs["data-mb-height"] = media.height;
        if (media.caption) mediaAttrs["data-mb-caption"] = media.caption;
        if (media.poster) mediaAttrs["data-mb-poster"] = media.poster;
        if (media.srcset) mediaAttrs["data-mb-srcset"] = media.srcset;
        if (media.sizes) mediaAttrs["data-mb-sizes"] = media.sizes;
      }
      const inner = [];
      if (thumb?.src) {
        inner.push(h("img", {
          attrs: {
            src: thumb.src,
            width: thumb.width,
            height: thumb.height,
            alt: thumb.alt ?? title ?? "",
            srcset: thumb.srcset,
            sizes: thumb.sizes,
            loading: "lazy",
            decoding: "async"
          }
        }));
      }
      if (badge != null && String(badge).trim() !== "") inner.push(h("span", { class: "mb-badge", text: String(badge) }));
      if (overlay && typeof overlay === "object") {
        const label = overlay.label != null && String(overlay.label).trim() !== "" ? String(overlay.label) : "";
        const iconName = ICON_NAMES.includes(overlay.icon) ? overlay.icon : "";
        if (label || iconName) {
          inner.push(h("span", { class: "mb-overlay", attrs: { "aria-hidden": "true" } }, [
            iconName && h("span", { class: "mb-overlay-icon", html: icon(iconName) }),
            label && h("span", { class: "mb-overlay-label", text: label })
          ]));
        }
      }
      children.push(h(media?.src ? "a" : "div", { class: "mb-media", attrs: media?.src ? mediaAttrs : {} }, inner));
    }
    const gallery = Array.isArray(media?.gallery) ? media.gallery.map(galleryNode).filter(Boolean) : [];
    if (gallery.length) children.push(h("ul", { class: "mb-gallery", attrs: { hidden: true } }, gallery));
    const showTerms = options.showTerms === void 0 ? "first" : options.showTerms;
    const withTerms = groupNames.filter((g) => (terms[g] || []).length);
    let shown = [];
    if (showTerms === "all") shown = withTerms;
    else if (showTerms === "first") shown = withTerms.slice(0, 1);
    else if (typeof showTerms === "string") shown = withTerms.filter((g) => g === showTerms);
    const metaItems = [];
    if (date) metaItems.push(h("time", { class: "mb-date", attrs: { datetime: date }, text: formatDate(date) }));
    if (author != null && String(author).trim() !== "") metaItems.push(h("span", { class: "mb-author", text: String(author) }));
    if (price != null && String(price).trim() !== "") metaItems.push(h("span", { class: "mb-price", text: formatPrice(price, { currency: options.currency, locale: options.locale, decimals: options.priceDecimals }) }));
    for (const entry of Array.isArray(meta) ? meta : []) {
      const node = metaNode(entry);
      if (node) metaItems.push(node);
    }
    if (title || text || shown.length || metaItems.length) {
      const content = [];
      if (shown.length) {
        const spans = [];
        shown.forEach((group, gi) => {
          terms[group].forEach((t, ti) => {
            spans.push(h("span", { class: gi > 0 && ti === 0 ? "is-group-start" : void 0, text: String(t).trim() }));
          });
        });
        content.push(h("p", { class: "mb-cats" }, spans));
      }
      if (title) {
        const safeLink = link?.href && isSafeHref(link.href);
        const titleChildren = safeLink ? [h("a", { attrs: { href: link.href, target: link.target, rel: link.target === "_blank" ? "noopener" : void 0 }, text: title })] : [];
        content.push(h("h3", { class: "mb-title", text: safeLink ? void 0 : title }, titleChildren));
      }
      if (text) content.push(h("p", { class: "mb-text", text }));
      if (metaItems.length) content.push(h("p", { class: "mb-meta" }, metaItems));
      children.push(h("div", { class: "mb-content" }, content));
    }
    return h("article", { class: "mb-item", attrs }, children);
  }

  // src/layout/grid.js
  function gridLayout(input) {
    const n = normalizeInput(input);
    if (n.width <= 0) return emptyResult(n.items.length);
    const { xs, spanWidth } = columnGeometry(n.width, n.columns, n.colGap);
    const mediaHeight = columnWidth(n.width, n.columns, n.colGap) / n.aspectRatio;
    const rects = new Array(n.items.length);
    let y = 0;
    let bottom = 0;
    for (let start = 0; start < n.items.length; start += n.columns) {
      const end = Math.min(start + n.columns, n.items.length);
      let tallest = 0;
      for (let i = start; i < end; i += 1) tallest = Math.max(tallest, n.items[i].contentHeight);
      const rowHeight = mediaHeight + tallest;
      for (let i = start; i < end; i += 1) {
        const col = i - start;
        rects[i] = {
          x: xs[col],
          y: round2(y),
          width: spanWidth(col, 1),
          height: round2(rowHeight),
          mediaHeight: round2(mediaHeight)
        };
      }
      bottom = y + rowHeight;
      y = bottom + n.rowGap;
    }
    return { rects, height: round2(bottom) };
  }

  // src/layout/masonry.js
  var EPS = 1e-6;
  function masonryLayout(input) {
    const n = normalizeInput(input);
    if (n.width <= 0) return emptyResult(n.items.length);
    const { xs, spanWidth } = columnGeometry(n.width, n.columns, n.colGap);
    const next = new Array(n.columns).fill(0);
    const rects = new Array(n.items.length);
    let bottom = 0;
    n.items.forEach((item, i) => {
      const span = item.cols;
      let bestStart = 0;
      let bestY = Infinity;
      for (let s = 0; s + span <= n.columns; s += 1) {
        let y = 0;
        for (let c = s; c < s + span; c += 1) y = Math.max(y, next[c]);
        if (y < bestY - EPS) {
          bestY = y;
          bestStart = s;
        }
      }
      const w = spanWidth(bestStart, span);
      const mediaHeight = w / item.ratio;
      const height = mediaHeight + item.contentHeight;
      for (let c = bestStart; c < bestStart + span; c += 1) next[c] = bestY + height + n.rowGap;
      bottom = Math.max(bottom, bestY + height);
      rects[i] = {
        x: xs[bestStart],
        y: round2(bestY),
        width: w,
        height: round2(height),
        mediaHeight: round2(mediaHeight)
      };
    });
    return { rects, height: round2(bottom) };
  }

  // src/layout/index.js
  function round2(value) {
    return Math.round(value * 100) / 100;
  }
  function columnWidth(width, columns, columnGap) {
    const cols = Math.max(1, Math.floor(Number(columns)) || 1);
    return (width - (cols - 1) * columnGap) / cols;
  }
  function normalizeInput(input) {
    const src = input || {};
    const num2 = (v, fallback) => typeof v === "number" && Number.isFinite(v) ? v : fallback;
    const gapIn = Array.isArray(src.gap) ? src.gap : [src.gap, src.gap];
    const rowGap = Math.max(0, num2(gapIn[0], 0));
    const colGap = Math.max(0, num2(gapIn[1], rowGap));
    const columns = Math.max(1, Math.floor(num2(src.columns, 1)));
    const aspectRatio = num2(src.aspectRatio, 4 / 3) > 0 ? num2(src.aspectRatio, 4 / 3) : 4 / 3;
    const list = Array.isArray(src.items) ? src.items : [];
    const items = list.map((item) => {
      const it = item || {};
      const ratio = num2(it.ratio, 1) > 0 ? num2(it.ratio, 1) : 1;
      const span = it.span || {};
      const cols = Math.max(1, Math.floor(num2(span.cols, 1)));
      return {
        ratio,
        contentHeight: Math.max(0, num2(it.contentHeight, 0)),
        cols: Math.min(cols, columns)
      };
    });
    return {
      width: num2(src.width, 0),
      columns,
      rowGap,
      colGap,
      aspectRatio,
      items
    };
  }
  function emptyResult(count) {
    const rects = [];
    for (let i = 0; i < count; i += 1) {
      rects.push({ x: 0, y: 0, width: 0, height: 0, mediaHeight: 0 });
    }
    return { rects, height: 0 };
  }
  function columnGeometry(width, columns, colGap) {
    const colW = columnWidth(width, columns, colGap);
    const xs = [];
    for (let i = 0; i < columns; i += 1) xs.push(round2(i * (colW + colGap)));
    const spanWidth = (start, count) => {
      if (start + count >= columns) return round2(width - xs[start]);
      return round2(xs[start + count] - colGap - xs[start]);
    };
    return { xs, spanWidth };
  }
  var LAYOUTS2 = {
    grid: gridLayout,
    masonry: masonryLayout
  };
  function computeLayout(name, input) {
    const fn = Object.prototype.hasOwnProperty.call(LAYOUTS2, name) ? LAYOUTS2[name] : masonryLayout;
    return fn(input);
  }

  // src/features/query.js
  function groupOf(filter) {
    return typeof filter === "string" ? filter : filter?.group;
  }
  function createQuery(options = {}) {
    const filters = {};
    for (const f of options.filters || []) {
      const group = groupOf(f);
      if (group) filters[group] = [];
    }
    return {
      filters
    };
  }
  function matchesFilters(item, query, options) {
    const active2 = Object.entries(query.filters || {}).filter(([, sel]) => sel && sel.length);
    if (!active2.length) return true;
    const test = ([group, sel]) => (item.terms?.[group] || []).some((slug) => sel.includes(slug));
    return active2.every(test);
  }
  function matches(item, query, options) {
    return matchesFilters(item, query, options);
  }
  function applyQuery(items, query, options) {
    const result = items.filter((item) => matches(item, query, options));
    return result;
  }
  function collectTerms(items, group) {
    const map = /* @__PURE__ */ new Map();
    for (const item of items) {
      for (const slug of item.terms?.[group] || []) {
        const entry = map.get(slug);
        if (entry) entry.count++;
        else map.set(slug, { slug, label: item.labels?.[slug] ?? slug, count: 1 });
      }
    }
    return [...map.values()];
  }
  function countTerms(items, group, query, options) {
    const count = (selection) => {
      const q = { ...query, filters: { ...query.filters, [group]: selection } };
      let n = 0;
      for (const item of items) if (matches(item, q, options)) n++;
      return n;
    };
    const counts = /* @__PURE__ */ new Map();
    for (const { slug } of collectTerms(items, group)) {
      counts.set(slug, count([slug]));
    }
    counts.set("*", count([]));
    return counts;
  }
  function toggleTerm(query, group, slug) {
    const current = query.filters?.[group] || [];
    let next;
    if (slug === "*") next = [];
    else if (current.includes(slug)) next = current.filter((s) => s !== slug);
    else next = [slug];
    return {
      ...query,
      filters: { ...query.filters, [group]: next }
    };
  }

  // src/features/deeplink.js
  var RESERVED = /* @__PURE__ */ new Set([
    "item",
    "slide"
  ]);
  function emptyState() {
    return {
      filters: {},
      item: null
    };
  }
  function decode(value) {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  function isEmpty(state) {
    if (!state) return true;
    const hasFilters = Object.values(state.filters || {}).some((list) => Array.isArray(list) && list.length);
    return !hasFilters && !state.item;
  }
  function parseHash(hash) {
    const result = {};
    if (typeof hash !== "string") return result;
    const body = hash.replace(/^#/, "");
    if (!body) return result;
    for (const segment of body.split("|")) {
      const q = segment.indexOf("?");
      if (q < 1) continue;
      const id = decode(segment.slice(0, q));
      const state = emptyState();
      for (const pair of segment.slice(q + 1).split("&")) {
        if (!pair) continue;
        const eq = pair.indexOf("=");
        if (eq < 1) continue;
        const key = decode(pair.slice(0, eq));
        const raw = pair.slice(eq + 1);
        if (key === "item") state.item = decode(raw) || null;
        else if (key === "slide") {
          const n = parseInt(decode(raw), 10);
          if (n >= 2) state.slide = n;
        } else {
          const slugs = raw.split(",").map(decode).filter(Boolean);
          if (slugs.length) state.filters[key] = slugs;
        }
      }
      if (!state.item) delete state.slide;
      if (!isEmpty(state)) result[id] = state;
    }
    return result;
  }
  function serializeHash(states) {
    const segments = [];
    for (const [id, state] of Object.entries(states || {})) {
      if (!id || isEmpty(state)) continue;
      const parts = [];
      for (const [group, slugs] of Object.entries(state.filters || {})) {
        if (!group || RESERVED.has(group) || !Array.isArray(slugs) || !slugs.length) continue;
        parts.push(`${encodeURIComponent(group)}=${slugs.map(encodeURIComponent).join(",")}`);
      }
      if (state.item) parts.push(`item=${encodeURIComponent(state.item)}`);
      if (state.item && state.slide >= 2) parts.push(`slide=${Math.floor(state.slide)}`);
      if (parts.length) segments.push(`${encodeURIComponent(id)}?${parts.join("&")}`);
    }
    return segments.length ? `#${segments.join("|")}` : "";
  }
  function readState(gridId) {
    if (typeof location === "undefined") return emptyState();
    return parseHash(location.hash)[gridId] || emptyState();
  }
  function writeState(gridId, state, { replace = true } = {}) {
    try {
      if (typeof location === "undefined" || typeof history === "undefined") return;
      const states = parseHash(location.hash);
      if (isEmpty(state) && !(gridId in states)) return;
      if (isEmpty(state)) delete states[gridId];
      else states[gridId] = state;
      const hash = serializeHash(states);
      if (hash === (location.hash || "")) return;
      const url = hash || location.pathname + location.search;
      history[replace ? "replaceState" : "pushState"](history.state, "", url);
    } catch {
    }
  }

  // src/features/toolbar.js
  function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }
  function createToolbar(options, handlers) {
    const multi = options.filters.length > 1;
    const node = h("div", { class: multi ? "mb-toolbar is-multi" : "mb-toolbar" });
    const groups = /* @__PURE__ */ new Map();
    let query = null;
    const isActive = (group, slug) => {
      const selected = query?.filters?.[group] || [];
      return slug === "*" ? selected.length === 0 : selected.includes(slug);
    };
    function buildGroup(filter, entries) {
      const label = filter.label || capitalize(filter.group);
      const wrap = h("div", { class: "mb-filters", attrs: { role: "group", "aria-label": label }, dataset: { group: filter.group, ui: filter.ui } });
      if (multi && filter.label) wrap.append(h("span", { class: "mb-filters-label", text: filter.label, attrs: { "aria-hidden": "true" } }));
      const g = { filter, el: wrap, sig: entries.map((e) => e.slug).join(""), buttons: /* @__PURE__ */ new Map(), select: null, options: /* @__PURE__ */ new Map() };
      if (filter.ui === "select") {
        const select = h("select", { attrs: { "aria-label": label }, on: { change: () => handlers.filter(filter.group, select.value) } });
        for (const e of entries) {
          const option = h("option", { value: e.slug, text: e.label });
          g.options.set(e.slug, option);
          select.append(option);
        }
        g.select = select;
        wrap.append(h("label", { class: "mb-select" }, [h("span", { class: "mb-sr-only", text: label }), select]));
      } else {
        for (const e of entries) {
          const kids = [e.label];
          if (filter.counts) kids.push(" ", h("span", { class: "mb-count", text: "0" }));
          const button = h("button", {
            type: "button",
            class: "mb-filter",
            attrs: { "aria-pressed": "false" },
            dataset: { value: e.slug },
            on: {
              click: () => {
                if (!isActive(filter.group, e.slug)) handlers.filter(filter.group, e.slug);
              }
            }
          }, kids);
          g.buttons.set(e.slug, button);
          wrap.append(button);
        }
      }
      return g;
    }
    function syncGroup(g, counts) {
      for (const [slug, button] of g.buttons) {
        const on = isActive(g.filter.group, slug);
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", String(on));
        const c = button.querySelector(".mb-count");
        if (c && counts) c.textContent = String(counts.get(slug) ?? 0);
      }
      if (g.select) {
        const selected = query?.filters?.[g.filter.group] || [];
        g.select.value = selected.length ? selected[0] : "*";
        if (counts) {
          for (const [slug, option] of g.options) {
            const base2 = option.dataset.label ?? (option.dataset.label = option.textContent);
            option.textContent = g.filter.counts ? `${base2} (${counts.get(slug) ?? 0})` : base2;
          }
        }
      }
    }
    function update(state) {
      query = state.query;
      let anchor = null;
      for (const filter of options.filters) {
        const terms = state.terms[filter.group] || [];
        const entries = [{ slug: "*", label: filter.all }, ...terms];
        const sig = entries.map((e) => e.slug).join("");
        let g = groups.get(filter.group);
        if (!g || g.sig !== sig) {
          const next = buildGroup(filter, entries);
          if (g) g.el.replaceWith(next.el);
          else node.insertBefore(next.el, anchor ? anchor.nextSibling : node.firstChild);
          groups.set(filter.group, next);
          g = next;
        }
        syncGroup(g, state.counts[filter.group] || null);
        anchor = g.el;
      }
    }
    return { node, update, destroy() {
      node.remove();
      groups.clear();
    } };
  }
  function bindExternalControls(gridId, handlers, signal) {
    if (!gridId) return { sync() {
    } };
    const selector = `[data-mb-for="${CSS.escape(gridId)}"]`;
    let lastQuery = null;
    document.addEventListener("click", (e) => {
      const target = e.target instanceof Element ? e.target.closest(selector) : null;
      if (!target) return;
      if (target.hasAttribute("data-mb-filter")) {
        e.preventDefault();
        const raw = target.getAttribute("data-mb-filter");
        const i = raw.indexOf(":");
        handlers.toggle(i < 0 ? raw : raw.slice(0, i), i < 0 ? "*" : raw.slice(i + 1));
      } else if (target.hasAttribute("data-mb-load-more")) {
        e.preventDefault();
        handlers.loadMore();
      }
    }, { signal });
    function sync(query) {
      lastQuery = query;
      for (const el of document.querySelectorAll(selector)) {
        let on = null;
        if (el.hasAttribute("data-mb-filter")) {
          const raw = el.getAttribute("data-mb-filter");
          const i = raw.indexOf(":");
          const group = i < 0 ? raw : raw.slice(0, i);
          const slug = i < 0 ? "*" : raw.slice(i + 1);
          const selected = query.filters?.[group] || [];
          on = slug === "*" ? selected.length === 0 : selected.includes(slug);
        }
        if (on !== null) {
          el.classList.toggle("is-active", on);
          el.setAttribute("aria-pressed", String(on));
        }
      }
      return lastQuery;
    }
    return { sync };
  }

  // src/features/loader.js
  function createLoader(footer, hooks) {
    let load = { mode: "button", initial: 12, step: 8 };
    let i18n = {};
    let shown = 12;
    let builtMode = "";
    let button = null;
    let remaining = 0;
    let waiting = false;
    let exact = true;
    function paintButton() {
      if (!button) return;
      button.replaceChildren(i18n.loadMore, ...exact ? [" ", h("span", { class: "mb-count", text: String(remaining) })] : []);
      button.classList.toggle("is-loading", waiting);
      button.disabled = waiting;
      if (waiting) button.setAttribute("aria-busy", "true");
      else button.removeAttribute("aria-busy");
    }
    function build() {
      footer.replaceChildren();
      button = null;
      if (load.mode === "button") {
        button = h("button", { type: "button", class: "mb-load-more", on: { click: () => hooks.more() } });
        footer.append(button);
      }
      builtMode = load.mode;
    }
    return {
      /** @param {{mode:string, initial:number, step:number}} opts @param {object} texts i18n */
      configure(opts, texts) {
        const changed = opts.mode !== load.mode || opts.initial !== load.initial || opts.step !== load.step;
        load = { ...opts };
        i18n = texts;
        if (changed) shown = load.initial;
        if (builtMode !== load.mode) build();
      },
      get mode() {
        return load.mode;
      },
      get shown() {
        return shown;
      },
      /** Back to the first items (after a query change). */
      reset() {
        shown = load.initial;
      },
      more() {
        shown += load.step;
      },
      /** Waiting for the host's items (section 17): the button shows it is busy. */
      setWaiting(v) {
        waiting = !!v;
        paintButton();
      },
      /** @template T @param {T[]} list @returns {T[]} the part of the filtered list that is currently shown */
      slice(list) {
        if (load.mode === "all") return list;
        return list.slice(0, shown);
      },
      /**
       * Update the footer for `total` filtered items.
       * @param {number} total
       * @param {{pending?:number, exact?:boolean}} [more] items the host still has (section 17); `exact` false hides the count
       */
      render(total, { pending = 0, exact: isExact = true } = {}) {
        if (builtMode !== load.mode) build();
        remaining = Math.max(0, total - shown) + Math.max(0, pending);
        exact = isExact;
        if (load.mode === "button") {
          button.hidden = remaining <= 0;
          footer.hidden = remaining <= 0;
          paintButton();
        } else {
          footer.hidden = true;
        }
      },
      /** @returns {number} items still to load */
      get remaining() {
        return remaining;
      },
      destroy() {
        footer.replaceChildren();
        builtMode = "";
      }
    };
  }

  // src/features/hover.js
  var MAX_TILT = 8;
  var START_POSE = {
    top: "0 -100%",
    right: "100% 0",
    bottom: "0 100%",
    left: "-100% 0"
  };
  function nearestSide(rect, x, y) {
    const d = {
      top: y - rect.top,
      bottom: rect.top + rect.height - y,
      left: x - rect.left,
      right: rect.left + rect.width - x
    };
    return Object.keys(d).reduce((best, side) => d[side] < d[best] ? side : best, "top");
  }
  function attachHover(host, getOptions, signal) {
    const fine = (e) => e.pointerType !== "touch";
    const itemOf = (node) => node instanceof Element ? node.closest(".mb-item") : null;
    let frame = 0;
    let pending = null;
    let tilted = null;
    function overlayMode() {
      return getOptions().hover?.overlay === "direction";
    }
    function tiltMode() {
      return getOptions().hover?.image === "tilt" && !prefersReducedMotion();
    }
    function enterDirection(item, e) {
      const media = item.querySelector(".mb-media");
      if (!media) return;
      const side = nearestSide(media.getBoundingClientRect(), e.clientX, e.clientY);
      const overlay = media.querySelector(".mb-overlay");
      if (overlay) {
        overlay.style.transition = "none";
        overlay.style.translate = START_POSE[side];
        overlay.style.opacity = "0";
      }
      media.dataset.mbDir = side;
      if (overlay) {
        void overlay.offsetWidth;
        overlay.style.transition = "";
        overlay.style.translate = "";
        overlay.style.opacity = "";
      }
    }
    function leaveDirection(item, e) {
      const media = item.querySelector(".mb-media");
      if (media) media.dataset.mbDir = nearestSide(media.getBoundingClientRect(), e.clientX, e.clientY);
    }
    function applyTilt() {
      frame = 0;
      if (!pending) return;
      const { item, x, y } = pending;
      pending = null;
      const media = item.querySelector(".mb-media");
      if (!media) return;
      const r = media.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = Math.min(1, Math.max(0, (x - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (y - r.top) / r.height));
      const s = item.style;
      s.setProperty("--mb-rx", `${((0.5 - py) * 2 * MAX_TILT).toFixed(2)}deg`);
      s.setProperty("--mb-ry", `${((px - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
      s.setProperty("--mb-gx", `${(px * 100).toFixed(1)}%`);
      s.setProperty("--mb-gy", `${(py * 100).toFixed(1)}%`);
      tilted = item;
    }
    function resetTilt(item) {
      if (!item) return;
      for (const name of ["--mb-rx", "--mb-ry", "--mb-gx", "--mb-gy"]) item.style.removeProperty(name);
      if (tilted === item) tilted = null;
      if (pending?.item === item) pending = null;
    }
    host.addEventListener("pointerover", (e) => {
      if (!fine(e)) return;
      const item = itemOf(e.target);
      if (!item || item.contains(e.relatedTarget)) return;
      if (overlayMode()) enterDirection(item, e);
    }, { signal });
    host.addEventListener("pointerout", (e) => {
      if (!fine(e)) return;
      const item = itemOf(e.target);
      if (!item || item.contains(e.relatedTarget)) return;
      if (overlayMode()) leaveDirection(item, e);
      resetTilt(item);
    }, { signal });
    host.addEventListener("pointermove", (e) => {
      if (!fine(e) || !tiltMode()) return;
      const item = itemOf(e.target);
      if (!item) return;
      pending = { item, x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(applyTilt);
    }, { signal, passive: true });
    signal.addEventListener("abort", () => {
      if (frame) cancelAnimationFrame(frame);
      resetTilt(tilted);
    });
    return { clear() {
      resetTilt(tilted);
    } };
  }

  // src/lightbox/gestures.js
  var MOVE_SLOP = 8;
  var TAP_MAX_MS = 500;
  var DOUBLE_TAP_MS = 350;
  var DOUBLE_TAP_DIST = 32;
  var VELOCITY_WINDOW = 100;
  function createGestures(el, handlers) {
    const ac = new AbortController();
    const opts = { signal: ac.signal };
    const pointers = /* @__PURE__ */ new Map();
    let drag = null;
    let pinch = null;
    let lastTap = null;
    const midpoint = () => {
      const [a, b] = [...pointers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
    };
    function startDrag(e, axis) {
      drag = {
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        x: e.clientX,
        y: e.clientY,
        axis,
        started: false,
        samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
        t0: e.timeStamp,
        target: e.target,
        moved: false
      };
    }
    function onDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (handlers.ignore && handlers.ignore(e)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
      }
      if (pointers.size === 1) {
        startDrag(e, null);
        handlers.onPointerDown?.();
      } else if (pointers.size === 2) {
        if (drag && drag.started) handlers.onDragCancel?.();
        drag = null;
        const m = midpoint();
        pinch = { dist: m.dist, x: m.x, y: m.y };
        handlers.onPinchStart?.({ x: m.x, y: m.y });
      }
    }
    function onMove(e) {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pinch && pointers.size >= 2) {
        const m = midpoint();
        const ratio = m.dist / pinch.dist;
        const ddx2 = m.x - pinch.x;
        const ddy2 = m.y - pinch.y;
        pinch.dist = m.dist;
        pinch.x = m.x;
        pinch.y = m.y;
        handlers.onPinch?.({ ratio, x: m.x, y: m.y, ddx: ddx2, ddy: ddy2 });
        return;
      }
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (!drag.axis) {
        if (Math.hypot(dx, dy) < MOVE_SLOP) return;
        drag.axis = handlers.isZoomed?.() ? "free" : Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      drag.moved = true;
      if (!drag.started) {
        drag.started = true;
        handlers.onDragStart?.({ axis: drag.axis });
      }
      const ddx = e.clientX - drag.x;
      const ddy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      while (drag.samples.length > 2 && e.timeStamp - drag.samples[0].t > VELOCITY_WINDOW) drag.samples.shift();
      handlers.onDrag?.({ axis: drag.axis, dx, dy, ddx, ddy });
    }
    function velocity(d, now) {
      const s = d.samples;
      const a = s[0];
      const b = s[s.length - 1];
      const dt = b.t - a.t;
      if (dt <= 0 || now - b.t > VELOCITY_WINDOW) return { vx: 0, vy: 0 };
      return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
    }
    function onUp(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
      }
      const cancelled = e.type === "pointercancel";
      if (pinch) {
        if (pointers.size < 2) {
          pinch = null;
          handlers.onPinchEnd?.();
          if (pointers.size === 1) {
            const [id, pt] = [...pointers.entries()][0];
            startDrag({ pointerId: id, clientX: pt.x, clientY: pt.y, timeStamp: e.timeStamp, target: null }, "free");
            drag.moved = true;
            drag.started = true;
            drag.tapDisabled = true;
            handlers.onDragStart?.({ axis: "free" });
          }
        }
        if (!pointers.size) handlers.onPointerUp?.();
        return;
      }
      if (!drag || drag.id !== e.pointerId) {
        if (!pointers.size) handlers.onPointerUp?.();
        return;
      }
      const d = drag;
      drag = null;
      handlers.onPointerUp?.();
      if (d.started) {
        if (cancelled) {
          handlers.onDragCancel?.();
          return;
        }
        const { vx, vy } = velocity(d, e.timeStamp);
        handlers.onDragEnd?.({ axis: d.axis, dx: e.clientX - d.sx, dy: e.clientY - d.sy, vx, vy });
        return;
      }
      if (cancelled || d.tapDisabled) return;
      if (e.timeStamp - d.t0 > TAP_MAX_MS) return;
      const detail = { x: e.clientX, y: e.clientY, target: d.target, pointerType: e.pointerType };
      if (lastTap && e.timeStamp - lastTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_TAP_DIST) {
        lastTap = null;
        handlers.onDoubleTap?.(detail);
      } else {
        lastTap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
        handlers.onTap?.(detail);
      }
    }
    el.addEventListener("pointerdown", onDown, opts);
    el.addEventListener("pointermove", onMove, opts);
    el.addEventListener("pointerup", onUp, opts);
    el.addEventListener("pointercancel", onUp, opts);
    el.addEventListener("dragstart", (e) => e.preventDefault(), opts);
    return { destroy() {
      ac.abort();
      pointers.clear();
      drag = null;
      pinch = null;
    } };
  }

  // src/lightbox/media.js
  var IMAGE_LOAD_SPINNER_DELAY = 300;
  function parseYouTube(url) {
    const text = String(url || "").trim();
    if (/^[\w-]{11}$/.test(text)) return { id: text, start: 0 };
    try {
      const u = new URL(text, location.href);
      const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
      let id = null;
      if (host === "youtu.be") id = u.pathname.split("/")[1];
      else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        if (u.pathname === "/watch") id = u.searchParams.get("v");
        else id = (u.pathname.match(/^\/(?:embed|shorts|v|live)\/([^/?#]+)/) || [])[1];
      }
      if (!id || !/^[\w-]{6,}$/.test(id)) return null;
      return { id, start: parseTime(u.searchParams.get("t") || u.searchParams.get("start")) };
    } catch {
      return null;
    }
  }
  function parseTime(value) {
    if (!value) return 0;
    if (/^\d+$/.test(value)) return Number(value);
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
    return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : 0;
  }
  function parseVimeo(url) {
    const text = String(url || "").trim();
    if (/^\d{5,}$/.test(text)) return { id: text, hash: "" };
    try {
      const u = new URL(text, location.href);
      if (!/(^|\.)vimeo\.com$/.test(u.hostname)) return null;
      const parts = u.pathname.split("/").filter(Boolean);
      const at = parts.findIndex((p) => /^\d+$/.test(p));
      if (at < 0) return null;
      const next = parts[at + 1];
      const hash = u.searchParams.get("h") || (next && /^[0-9a-f]{6,}$/i.test(next) ? next : "");
      return { id: parts[at], hash };
    } catch {
      return null;
    }
  }
  function embedUrl(slide) {
    if (slide.type === "youtube") {
      const yt = parseYouTube(slide.src);
      if (!yt) return null;
      const q = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1", modestbranding: "1" });
      if (yt.start) q.set("start", String(yt.start));
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt.id)}?${q}`;
    }
    if (slide.type === "vimeo") {
      const vm = parseVimeo(slide.src);
      if (!vm) return null;
      const q = new URLSearchParams({ autoplay: "1", dnt: "1" });
      if (vm.hash) q.set("h", vm.hash);
      return `https://player.vimeo.com/video/${encodeURIComponent(vm.id)}?${q}`;
    }
    return slide.src || null;
  }
  function fitRatio(box, ratio, cap) {
    let w = Math.min(box.w, box.h * ratio);
    if (cap && w > cap) w = cap;
    return { w, h: w / ratio };
  }
  function size(el, rect) {
    el.style.width = rect ? `${rect.w}px` : "";
    el.style.height = rect ? `${rect.h}px` : "";
  }
  function errorMessage(text) {
    return h("p", { class: "mb-lb-error", text, attrs: { role: "alert" } });
  }
  function base(slide, kind) {
    const el = h("div", { class: "mb-lb-media", dataset: { type: kind } });
    const fig = h("div", { class: "mb-lb-fig" });
    el.append(fig);
    return {
      slide,
      kind,
      el,
      fig,
      zoomable: false,
      box: { w: 0, h: 0 },
      setBox(w, hgt) {
        this.box = { w, h: hgt };
        this.fit();
      },
      fit() {
      },
      fitSize() {
        return null;
      },
      natural() {
        return null;
      },
      activate() {
      },
      deactivate() {
      },
      preload() {
      },
      destroy() {
        this.deactivate();
        this.el.remove();
      }
    };
  }
  function imageView(slide, ctx) {
    const v = base(slide, "image");
    v.zoomable = true;
    v.fig.classList.add("is-zoomable");
    const img = h("img", { class: "mb-lb-img", alt: slide.alt || slide.title || "", draggable: false, decoding: "async" });
    v.fig.append(img);
    let natW = slide.width || 0;
    let natH = slide.height || 0;
    const sizeKnown = !!(natW && natH);
    let ratio = sizeKnown ? natW / natH : 0;
    let failed = false;
    let started = false;
    let destroyed = false;
    let spinner = 0;
    let current = null;
    const useSources = (el) => {
      if (!slide.srcset) return;
      el.sizes = slide.sizes || "100vw";
      el.srcset = slide.srcset;
    };
    if (slide.thumb) {
      img.addEventListener("load", () => {
        if (!ratio && img.naturalWidth) {
          ratio = img.naturalWidth / img.naturalHeight;
          v.fit();
          ctx.onFit?.();
        }
      }, { once: true });
      img.src = slide.thumb;
      if (img.complete && img.naturalWidth && !ratio) ratio = img.naturalWidth / img.naturalHeight;
    }
    v.fit = () => {
      if (failed || !v.box.w) return;
      if (!ratio) {
        v.fig.style.visibility = "hidden";
        return;
      }
      v.fig.style.visibility = "";
      current = fitRatio(v.box, ratio, sizeKnown || natW ? natW : 0);
      size(v.fig, current);
    };
    v.fitSize = () => failed ? null : current;
    v.natural = () => natW && natH ? { w: natW, h: natH } : null;
    function fail() {
      failed = true;
      ctx.onError?.();
      v.zoomable = false;
      v.fig.classList.remove("is-zoomable");
      current = null;
      v.fig.classList.add("is-error");
      size(v.fig, null);
      v.fig.style.visibility = "";
      v.fig.replaceChildren(errorMessage(ctx.i18n.error));
      ctx.onFit?.();
    }
    v.preload = () => {
      if (started || destroyed) return;
      started = true;
      spinner = setTimeout(() => v.el.classList.add("is-loading"), IMAGE_LOAD_SPINNER_DELAY);
      const big = new Image();
      big.decoding = "async";
      useSources(big);
      big.src = slide.src;
      const ready = typeof big.decode === "function" ? big.decode() : new Promise((res, rej) => {
        big.onload = res;
        big.onerror = rej;
      });
      ready.catch(() => {
        if (!(big.complete && big.naturalWidth)) throw new Error("load");
      }).then(() => {
        if (destroyed) return;
        clearTimeout(spinner);
        v.el.classList.remove("is-loading");
        if (!natW || !natH) {
          natW = big.naturalWidth;
          natH = big.naturalHeight;
          ratio = natW / natH;
        }
        useSources(img);
        img.src = slide.src;
        img.classList.add("is-loaded");
        v.fit();
        ctx.onFit?.();
        ctx.onLoad?.();
      }, () => {
        if (destroyed) return;
        clearTimeout(spinner);
        v.el.classList.remove("is-loading");
        fail();
      });
    };
    v.activate = () => v.preload();
    v.destroy = () => {
      destroyed = true;
      clearTimeout(spinner);
      v.el.remove();
    };
    return v;
  }
  function videoView(slide, ctx) {
    const v = base(slide, "video");
    v.fig.classList.add("is-video");
    let ratio = slide.width && slide.height ? slide.width / slide.height : 16 / 9;
    const video = h("video", {
      class: "mb-lb-video",
      controls: true,
      playsInline: true,
      preload: "none",
      poster: slide.poster || slide.thumb || ""
    });
    video.setAttribute("playsinline", "");
    video.src = slide.src;
    video.addEventListener("loadedmetadata", () => {
      if (!(slide.width && slide.height) && video.videoWidth) {
        ratio = video.videoWidth / video.videoHeight;
        v.fit();
      }
      ctx.onLoad?.();
    });
    video.addEventListener("error", () => {
      if (!video.error) return;
      ctx.onError?.();
      v.fig.replaceChildren(errorMessage(ctx.i18n.error));
      v.fig.classList.add("is-error");
      size(v.fig, null);
    });
    v.fig.append(video);
    let current = null;
    v.fit = () => {
      if (!v.box.w || v.fig.classList.contains("is-error")) return;
      current = fitRatio(v.box, ratio, slide.width || 0);
      size(v.fig, current);
    };
    v.fitSize = () => current;
    v.preload = () => {
      if (video.preload === "none") video.preload = "metadata";
    };
    v.activate = () => v.preload();
    v.deactivate = () => {
      try {
        video.pause();
      } catch {
      }
    };
    v.destroy = () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      v.el.remove();
    };
    return v;
  }
  function embedView(slide, ctx) {
    const v = base(slide, slide.type);
    v.fig.classList.add("is-embed");
    const url = embedUrl(slide);
    const ratio = slide.width && slide.height ? slide.width / slide.height : 16 / 9;
    const poster = slide.poster || slide.thumb;
    if (poster) v.fig.append(h("img", { class: "mb-lb-poster", src: poster, alt: "", draggable: false }));
    let frame = null;
    let current = null;
    if (!url) {
      v.fig.classList.add("is-error");
      v.fig.replaceChildren(errorMessage(ctx.i18n.error));
      queueMicrotask(() => ctx.onError?.());
    }
    v.fit = () => {
      if (!v.box.w || !url) return;
      current = fitRatio(v.box, ratio, slide.type === "iframe" && slide.width ? slide.width : 0);
      size(v.fig, current);
    };
    v.fitSize = () => current;
    v.activate = () => {
      if (frame || !url) return;
      frame = h("iframe", {
        class: "mb-lb-frame",
        src: url,
        title: slide.title || slide.alt || slide.type,
        allowFullscreen: true,
        referrerPolicy: "strict-origin-when-cross-origin",
        attrs: { allow: "autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write" }
      });
      frame.addEventListener("load", () => ctx.onLoad?.(), { once: true });
      v.fig.append(frame);
    };
    v.deactivate = () => {
      if (frame) {
        frame.remove();
        frame = null;
      }
    };
    return v;
  }
  function htmlView(slide, ctx) {
    const v = base(slide, "html");
    v.fig.classList.add("is-html");
    const id = String(slide.src || "").replace(/^#/, "");
    const target = id ? document.getElementById(id) : null;
    if (!target) {
      v.fig.classList.add("is-error");
      v.fig.append(errorMessage(ctx.i18n.error));
      queueMicrotask(() => ctx.onError?.());
      return v;
    }
    const source = target instanceof HTMLTemplateElement ? target.content : target;
    const panel = h("div", { class: "mb-lb-html-panel", tabIndex: 0, attrs: { role: "region", "aria-label": slide.title || slide.alt || null } });
    for (const node of source.childNodes) panel.append(node.cloneNode(true));
    v.fig.append(panel);
    queueMicrotask(() => ctx.onLoad?.());
    return v;
  }
  function createSlideView(slide, ctx) {
    switch (slide.type) {
      case "video":
        return videoView(slide, ctx);
      case "youtube":
      case "vimeo":
      case "iframe":
        return embedView(slide, ctx);
      case "html":
        return htmlView(slide, ctx);
      default:
        return imageView(slide, ctx);
    }
  }

  // src/lightbox/spring.js
  var MAX_DT = 0.1;
  var SUB_STEP = 1 / 240;
  var MAX_RUN = 2;
  var SPRINGS = {
    swipe: { stiffness: 170, damping: 27, mass: 1 },
    pose: { stiffness: 230, damping: 26, mass: 1 },
    throw: { stiffness: 900, damping: 60, mass: 1 },
    edge: { stiffness: 260, damping: 32, mass: 1 }
  };
  var FRICTION = 0.32;
  var finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
  function stepSpring(state, config, dt) {
    const { stiffness: k, damping: c, mass: m = 1 } = config;
    const to = finite(config.to);
    let x = finite(state.x);
    let v = finite(state.v);
    let left = Math.min(MAX_DT, Math.max(0, finite(dt)));
    while (left > 0) {
      const h2 = Math.min(SUB_STEP, left);
      v += (-k * (x - to) - c * v) / m * h2;
      x += v * h2;
      left -= h2;
    }
    return { x, v };
  }
  function isSettled(state, to, restDelta = 0.4, restSpeed = 8) {
    return Math.abs(state.x - to) <= restDelta && Math.abs(state.v) <= restSpeed;
  }
  function stepInertia(state, config, dt) {
    const { min, max } = config;
    const x = finite(state.x);
    if (x < min || x > max) {
      const to = x < min ? min : max;
      const next = stepSpring({ x, v: state.v }, { ...SPRINGS.edge, to }, dt);
      return isSettled(next, to) ? { x: to, v: 0 } : next;
    }
    const d = Math.min(MAX_DT, Math.max(0, finite(dt)));
    const decay = Math.exp(-d / (config.friction || FRICTION));
    const v = finite(state.v) * decay;
    return { x: x + (finite(state.v) - v) * (config.friction || FRICTION), v };
  }
  var rafSchedule = { request: (fn) => requestAnimationFrame(fn), cancel: (id) => cancelAnimationFrame(id) };
  function loop(sched, frame) {
    let id = null;
    let last = null;
    const tick = (t) => {
      const dt = last == null ? 1 / 60 : Math.max(0, (t - last) / 1e3);
      last = t;
      id = frame(dt) ? null : sched.request(tick);
    };
    id = sched.request(tick);
    return () => {
      if (id != null) sched.cancel(id);
      id = null;
    };
  }
  function runSpring(o) {
    const config = { ...SPRINGS.pose, ...o.config };
    let to = o.to.slice();
    const states = o.from.map((x, i) => ({ x, v: finite(o.velocity?.[i]) }));
    const values = () => states.map((s) => s.x);
    const handle = { stop: () => {
      cancel();
      return values();
    }, values, velocities: () => states.map((s) => s.v), retarget: (next) => {
      to = next.slice();
    } };
    const finish = () => {
      o.onUpdate(to.slice());
      o.onDone?.();
      return true;
    };
    let cancel = () => {
    };
    if (o.reduced) {
      states.forEach((s, i) => {
        s.x = to[i];
        s.v = 0;
      });
      finish();
      return handle;
    }
    let elapsed = 0;
    cancel = loop(o.schedule || rafSchedule, (dt) => {
      elapsed += Math.min(dt, MAX_DT);
      let rest = true;
      states.forEach((s, i) => {
        Object.assign(s, stepSpring(s, { ...config, to: to[i] }, dt));
        if (!isSettled(s, to[i], Array.isArray(o.restDelta) ? o.restDelta[i] : o.restDelta)) rest = false;
      });
      if (rest || elapsed >= MAX_RUN) return finish();
      o.onUpdate(values());
      return false;
    });
    return handle;
  }
  function runInertia(o) {
    const axes = o.axes.map((a) => ({ ...a }));
    const cancel = loop(o.schedule || rafSchedule, (dt) => {
      let rest = true;
      for (const a of axes) {
        Object.assign(a, stepInertia(a, { ...o.config, min: a.min, max: a.max }, dt));
        if (a.x < a.min || a.x > a.max || Math.abs(a.v) > 20) rest = false;
      }
      o.onUpdate(axes.map((a) => a.x));
      if (rest) o.onDone?.();
      return rest;
    });
    return { stop: () => {
      cancel();
      return axes.map((a) => a.x);
    } };
  }

  // src/lightbox/lightbox.js
  var I18N = {
    close: "Close",
    next: "Next",
    previous: "Previous",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    play: "Start slideshow",
    pause: "Pause slideshow",
    fullscreen: "Fullscreen",
    exitFullscreen: "Exit fullscreen",
    thumbnails: "Thumbnails",
    counter: "{current} / {total}",
    open: "Open {title}",
    // Not in the spec's i18n list; fallbacks used when the host does not provide them.
    error: "This could not be loaded.",
    lightbox: "Lightbox"
  };
  var SWIPE_FRACTION = 0.2;
  var SWIPE_VELOCITY = 0.35;
  var CLOSE_DISTANCE = 110;
  var CLOSE_VELOCITY = 0.5;
  var WHEEL_LOCK_MS = 300;
  var MIN_PAN_SPEED = 80;
  var MAX_PAN_SPEED = 6e3;
  var MAX_ZOOM = 4;
  var NO_DRAG_TARGETS = "video,iframe,.mb-lb-html-panel,button,a,input,select,textarea";
  function normalize(user = {}) {
    const o = normalizeLightbox(user);
    o.i18n = { ...I18N, ...user.i18n || {} };
    return o;
  }
  function frameCss(f, p) {
    const e = 1 - p;
    return {
      transform: `translate(${f.dx * e}px, ${f.dy * e}px) scale(${f.u + (1 - f.u) * p})`,
      clipPath: `inset(${Math.max(0, f.iy * e)}px ${Math.max(0, f.ix * e)}px)`
    };
  }
  function tokenMs(el, name, fallback) {
    const v = getComputedStyle(el).getPropertyValue(name).trim();
    const n = parseFloat(v);
    if (Number.isNaN(n)) return fallback;
    return /ms$/.test(v) ? n : /s$/.test(v) ? n * 1e3 : n;
  }
  function createLightbox(options = {}) {
    const o = normalize(options);
    const t = o.i18n;
    const handlers = Object.fromEntries(["open", "change", "close", "ready", "slideloaded", "slideerror", "zoom", "beforeclose"].map((k) => [k, /* @__PURE__ */ new Set()]));
    const keymap = resolveKeymap(o.keyboard);
    const customs = /* @__PURE__ */ new Map();
    let slides = [];
    let index = 0;
    let getOrigin = null;
    let opened = false;
    let closing = false;
    let rtl = false;
    let thumbsOn = o.thumbnails;
    let returnTo = null;
    let scrollLock = null;
    let entries = /* @__PURE__ */ new Map();
    let stageW = 0;
    let stageH = 0;
    let padX = 0;
    let padY = 0;
    let stageCx = 0;
    let stageCy = 0;
    let zoom = { s: 1, x: 0, y: 0 };
    let swipeRun = null;
    let panRun = null;
    let introRun = null;
    let closeRun = null;
    let closeKind = "";
    let closeFades = [];
    let openAnim = null;
    let openTok = 0;
    let intro = null;
    let offsetX = 0;
    let grab = 0;
    let dragY = 0;
    let dragP = 0;
    let noTap = false;
    let wheelUntil = 0;
    let repromoting = false;
    let playing = false;
    let progressAnim = null;
    const holds = /* @__PURE__ */ new Set();
    let idleTimer = 0;
    let cleanupTimer = 0;
    let smoothTimer = 0;
    let restoreTimer = 0;
    let dialog = null;
    let ui = null;
    let ro = null;
    let gestures = null;
    let docAbort = null;
    function button(action, iconName, label, extraClass = "") {
      return h("button", {
        type: "button",
        class: `mb-lb-btn ${extraClass}`.trim(),
        dataset: { action },
        html: icon(iconName),
        attrs: { "aria-label": label, title: label }
      });
    }
    function build() {
      const btn = {
        zoom: button("zoom", "zoom-in", t.zoomIn),
        play: button("play", "play", t.play),
        fullscreen: button("fullscreen", "fullscreen", t.fullscreen),
        thumbs: button("thumbs", "grid", t.thumbnails),
        close: button("close", "close", t.close)
      };
      btn.thumbs.setAttribute("aria-pressed", "false");
      const prev = button("prev", "arrow-left", t.previous, "mb-lb-arrow is-prev");
      const next = button("next", "arrow-right", t.next, "mb-lb-arrow is-next");
      const counter = h("div", { class: "mb-lb-counter", attrs: { "aria-live": "polite" } });
      const known = {
        counter,
        zoom: btn.zoom,
        slideshow: btn.play,
        fullscreen: btn.fullscreen,
        thumbs: btn.thumbs,
        close: btn.close
      };
      const tb = o.toolbar || DEFAULT_TOOLBAR;
      const side = (list) => list.map((e) => typeof e === "string" ? known[e] : customButton(e));
      const start = h("div", { class: "mb-lb-bar-start" }, side(tb.left));
      const actions = h("div", { class: "mb-lb-actions" }, side(tb.right));
      const topbar = h("div", { class: "mb-lb-topbar" }, [start, actions]);
      const track = h("div", { class: "mb-lb-track" });
      const stage = h("div", { class: "mb-lb-stage" }, [track, prev, next]);
      const title = h("p", { class: "mb-lb-title" });
      const text = h("p", { class: "mb-lb-text" });
      const caption = h("div", { class: "mb-lb-caption", hidden: true }, [title, text]);
      const strip = h("div", { class: "mb-lb-thumbs", hidden: true, attrs: { role: "group", "aria-label": t.thumbnails } });
      const bar = h("div", { class: "mb-lb-progress-bar" });
      const progress = h("div", { class: "mb-lb-progress", hidden: true, attrs: { "aria-hidden": "true" } }, [bar]);
      const backdrop = h("div", { class: "mb-lb-backdrop" });
      dialog = h(
        "dialog",
        { class: "mb-lightbox", attrs: { "aria-label": t.lightbox } },
        [backdrop, topbar, stage, caption, strip, progress]
      );
      ui = { btn, prev, next, counter, topbar, stage, track, caption, title, text, strip, bar, progress, backdrop };
      dialog.addEventListener("cancel", (e) => {
        e.preventDefault();
        close();
      });
      dialog.addEventListener("click", onClick);
      dialog.addEventListener("close", () => {
        if (repromoting) {
          repromoting = false;
          return;
        }
        if (opened && !closing) finalize(slides[index], index, null);
      });
      dialog.addEventListener("pointermove", wake);
      stage.addEventListener("wheel", onWheel, { passive: false });
      stage.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" && o.slideshow.pauseOnHover) setHold("hover", true);
      });
      stage.addEventListener("pointerleave", () => setHold("hover", false));
      ro = new ResizeObserver(onResize);
      ro.observe(stage);
      gestures = createGestures(stage, {
        ignore: (e) => !!e.target.closest(NO_DRAG_TARGETS),
        isZoomed: () => zoom.s > 1.001,
        onPointerDown,
        onPointerUp,
        onDragStart,
        onDrag,
        onDragEnd,
        onDragCancel: () => restore(),
        onPinch,
        onPinchStart: () => {
          smoothOff();
        },
        onTap,
        onDoubleTap
      });
      document.body.append(dialog);
    }
    function customButton(def) {
      customs.set(def.id, def);
      const label = def.label || def.id;
      const b = h("button", { type: "button", class: "mb-lb-btn", dataset: { action: "custom", id: def.id }, attrs: { "aria-label": label, title: label } });
      const ic = def.icon || "";
      if (ICON_NAMES.includes(ic)) b.innerHTML = icon(ic);
      else if (/^\s*<svg[\s>]/i.test(ic)) b.innerHTML = ic;
      else b.textContent = ic || label.charAt(0);
      return b;
    }
    const n = () => slides.length;
    const canLoop = () => o.loop && n() > 2;
    const sign = () => rtl ? -1 : 1;
    function relTo(i, from) {
      const d = i - from;
      if (!canLoop()) return d;
      const m = (d % n() + n()) % n();
      return m > n() / 2 ? m - n() : m;
    }
    function neighbours(from) {
      const set = /* @__PURE__ */ new Set([from]);
      for (let d = 1; d <= o.preload; d++) {
        for (const i of [from + d, from - d]) {
          if (canLoop()) set.add((i % n() + n()) % n());
          else if (i >= 0 && i < n()) set.add(i);
        }
      }
      return set;
    }
    function emit2(type, extra) {
      const detail = { index, slide: slides[index], ...extra };
      for (const fn of [...handlers[type]]) fn(detail);
    }
    function slideEvent(type, entry) {
      if (opened && entries.get(entry.i) === entry) emit2(type, { index: entry.i, slide: entry.slide });
    }
    function setHold(name, on) {
      if (on) holds.add(name);
      else holds.delete(name);
      applyHolds();
    }
    function measure() {
      stageW = ui.stage.clientWidth;
      stageH = ui.stage.clientHeight;
      const r = ui.stage.getBoundingClientRect();
      stageCx = r.left + stageW / 2;
      stageCy = r.top + stageH / 2;
      const first = ui.track.firstElementChild;
      if (first) {
        const cs = getComputedStyle(first);
        padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
        padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      }
    }
    function onResize() {
      if (!opened || closing) return;
      const prevW = stageW;
      measure();
      if (stageW !== prevW) setAnimating(false);
      for (const e of entries.values()) e.view.setBox(stageW - padX, stageH - padY);
      applyZoom(zoom.s, 0, 0);
      positionAll(swipeRun ? offsetX : 0);
      syncUI();
    }
    function setAnimating(on) {
      for (const e of entries.values()) e.slideEl.classList.toggle("is-animating", on);
    }
    function positionAll(dragX = 0) {
      const fade = o.transition === "fade";
      offsetX = fade ? 0 : dragX;
      for (const e of entries.values()) placeEntry(e, relTo(e.i, index), offsetX, fade);
    }
    function nudge(x) {
      offsetX = x;
      for (const e of entries.values()) e.slideEl.style.transform = `translate3d(${sign() * e.rel * stageW + x}px,0,0)`;
    }
    function placeEntry(e, rel, dragX, fade = o.transition === "fade") {
      e.rel = rel;
      const s = e.slideEl.style;
      if (fade) {
        s.transform = "";
        s.opacity = rel === 0 ? "1" : "0";
      } else {
        s.transform = `translate3d(${sign() * rel * stageW + dragX}px,0,0)`;
      }
      const current = rel === 0 && e.i === index;
      e.slideEl.classList.toggle("is-current", current);
      e.slideEl.toggleAttribute("inert", !current);
      e.slideEl.setAttribute("aria-hidden", current ? "false" : "true");
    }
    function makeEntry(i, initialRel) {
      const slide = slides[i];
      const entry = { i, slide, view: null, slideEl: h("div", { class: "mb-lb-slide" }) };
      entry.view = createSlideView(slide, {
        i18n: t,
        onFit: () => onViewFit(entry),
        onLoad: () => slideEvent("slideloaded", entry),
        onError: () => slideEvent("slideerror", entry)
      });
      entry.slideEl.append(entry.view.el);
      ui.track.append(entry.slideEl);
      entries.set(i, entry);
      if (!padX) measure();
      entry.view.setBox(stageW - padX, stageH - padY);
      placeEntry(entry, initialRel, 0);
      return entry;
    }
    function onViewFit(entry) {
      if (!opened) return;
      entry.view.setBox(stageW - padX, stageH - padY);
      if (entry.i === index) {
        applyZoom(zoom.s, 0, 0);
        syncUI();
      }
    }
    function ensureViews(from) {
      for (const i of neighbours(index)) {
        if (!entries.has(i)) makeEntry(i, relTo(i, from));
      }
    }
    function dropStale() {
      const keep = neighbours(index);
      for (const [i, e] of entries) {
        if (!keep.has(i)) {
          e.view.destroy();
          e.slideEl.remove();
          entries.delete(i);
        }
      }
    }
    function show(target, { animate = true, release } = {}) {
      if (!opened || closing) return;
      target = canLoop() ? (target % n() + n()) % n() : clamp(target, 0, n() - 1);
      stopSwipe();
      stopPan();
      if (target === index) {
        setAnimating(true);
        positionAll(0);
        return;
      }
      const old = index;
      const step = relTo(target, old);
      const adjacent = animate && Math.abs(step) === 1 && !prefersReducedMotion();
      entries.get(old)?.view.deactivate();
      resetZoom();
      index = target;
      clearTimeout(cleanupTimer);
      if (adjacent && release !== void 0 && springy() && o.transition === "slide") {
        const from = offsetX + sign() * step * stageW;
        ensureViews(old);
        setAnimating(false);
        positionAll(from);
        runSwipe(from, release);
      } else if (adjacent) {
        ensureViews(old);
        void ui.track.offsetWidth;
        setAnimating(true);
        positionAll(0);
        cleanupTimer = setTimeout(dropStale, tokenMs(dialog, "--mb-duration", 450) + 80);
      } else {
        setAnimating(false);
        for (const e of entries.values()) {
          e.view.destroy();
          e.slideEl.remove();
        }
        entries = /* @__PURE__ */ new Map();
        ensureViews(index);
        positionAll(0);
      }
      afterChange();
      if (playing) startProgress();
    }
    function afterChange() {
      const cur = entries.get(index);
      cur.view.activate();
      cur.view.preload();
      for (const [i, e] of entries) if (i !== index) e.view.preload();
      syncCaption();
      syncThumbs();
      syncUI();
      applyHolds();
      emit2("change");
    }
    function currentView() {
      return entries.get(index)?.view;
    }
    function syncCaption() {
      const slide = slides[index];
      const title = o.captions ? slide.title || "" : "";
      const text = o.captions ? slide.caption || "" : "";
      ui.title.textContent = title;
      ui.text.textContent = text;
      ui.title.hidden = !title;
      ui.text.hidden = !text;
      ui.caption.hidden = !title && !text;
      dialog.setAttribute("aria-label", slide.title || slide.alt || t.lightbox);
    }
    function syncUI() {
      if (!dialog) return;
      const many = n() > 1;
      const slide = slides[index];
      const view = currentView();
      const media = slide && (slide.type === "image" || slide.type === "video");
      const set = (el, show2) => {
        el.hidden = !show2;
      };
      ui.counter.textContent = format(t.counter, { current: index + 1, total: n() });
      ui.counter.hidden = !o.counter || !many;
      set(ui.btn.zoom, !!o.zoom && !!view?.zoomable);
      set(ui.btn.play, o.slideshow.enabled && many);
      set(ui.btn.fullscreen, !!o.fullscreen && canFullscreen());
      set(ui.btn.thumbs, !!o.thumbnails && many);
      ui.strip.hidden = !(thumbsOn && o.thumbnails && many);
      ui.progress.hidden = !playing;
      ui.prev.hidden = ui.next.hidden = !many;
      const atStart = !canLoop() && index === 0;
      const atEnd = !canLoop() && index === n() - 1;
      ui.prev.setAttribute("aria-disabled", String(atStart));
      ui.next.setAttribute("aria-disabled", String(atEnd));
      const zoomed = zoom.s > 1.001;
      dialog.classList.toggle("is-zoomed", zoomed);
      dialog.classList.toggle("is-single", !many);
      dialog.classList.toggle("is-playing", playing);
      dialog.classList.toggle("has-thumbs", !ui.strip.hidden);
      const fs = isFullscreen();
      dialog.classList.toggle("is-fullscreen", fs);
      setBtn(ui.btn.zoom, zoomed ? "zoom-out" : "zoom-in", zoomed ? t.zoomOut : t.zoomIn);
      setBtn(ui.btn.play, playing ? "pause" : "play", playing ? t.pause : t.play);
      setBtn(ui.btn.fullscreen, fs ? "fullscreen-exit" : "fullscreen", fs ? t.exitFullscreen : t.fullscreen);
      ui.btn.thumbs.setAttribute("aria-pressed", String(!ui.strip.hidden));
    }
    function setBtn(el, name, label) {
      if (el.dataset.icon === name) return;
      el.dataset.icon = name;
      el.innerHTML = icon(name);
      el.setAttribute("aria-label", label);
      el.title = label;
    }
    function buildThumbs() {
      ui.strip.replaceChildren(...slides.map((s, i) => {
        const src = s.thumb || s.poster || (s.type === "image" ? s.src : "");
        const label = format(t.open, { title: s.title || s.alt || String(i + 1) });
        const glyph = () => h("span", { class: "mb-lb-thumb-icon", html: icon(/^(video|youtube|vimeo)$/.test(s.type) ? "play" : "expand") });
        const btn = h("button", { type: "button", class: "mb-lb-thumb", dataset: { index: i }, attrs: { "aria-label": label } });
        if (src) {
          btn.append(h("img", { src, alt: "", loading: "lazy", decoding: "async", draggable: false, on: { error: (e) => {
            e.target.replaceWith(glyph());
          } } }));
        } else btn.append(glyph());
        return btn;
      }));
    }
    function syncThumbs() {
      if (!ui.strip.childElementCount) return;
      let active2 = null;
      for (const el of ui.strip.children) {
        const on = Number(el.dataset.index) === index;
        el.classList.toggle("is-active", on);
        if (on) {
          el.setAttribute("aria-current", "true");
          active2 = el;
        } else el.removeAttribute("aria-current");
      }
      if (active2 && !ui.strip.hidden) {
        active2.scrollIntoView({ inline: "center", block: "nearest", behavior: opened && !prefersReducedMotion() ? "smooth" : "auto" });
      }
    }
    function wake() {
      if (!opened || closing) return;
      dialog.style.setProperty("--mb-lb-chrome", "1");
      clearTimeout(idleTimer);
      if (o.idle !== false && (playing || isFullscreen())) {
        idleTimer = setTimeout(() => {
          if (dialog.matches(":has(.mb-lb-topbar:hover, .mb-lb-arrow:hover, .mb-lb-thumbs:hover)")) {
            wake();
            return;
          }
          dialog.style.setProperty("--mb-lb-chrome", "0");
        }, o.idle);
      }
    }
    function toggleChrome() {
      const hidden = dialog.style.getPropertyValue("--mb-lb-chrome") === "0";
      if (hidden) {
        wake();
        return;
      }
      clearTimeout(idleTimer);
      dialog.style.setProperty("--mb-lb-chrome", "0");
    }
    function zoomInfo() {
      const view = currentView();
      if (!view || !view.zoomable) return null;
      const fit = view.fitSize();
      if (!fit) return null;
      const nat = view.natural();
      const max = nat ? clamp(2 * nat.w / fit.w, 1, MAX_ZOOM) : MAX_ZOOM;
      const target = Math.min(max, Math.max(2, nat ? nat.w / fit.w : 2));
      return { fit, max, target };
    }
    function paint(fig) {
      if (!fig) return;
      const parts = [];
      if (intro && intro.fig === fig) {
        const f = frameCss(intro.frame, intro.p);
        parts.push(f.transform);
        fig.style.clipPath = f.clipPath;
      }
      if (fig === currentView()?.fig && !(zoom.s === 1 && zoom.x === 0 && zoom.y === 0)) parts.push(`translate3d(${zoom.x}px,${zoom.y}px,0) scale(${zoom.s})`);
      fig.style.transform = parts.join(" ");
    }
    function endIntro() {
      introRun?.stop();
      introRun = null;
      if (!intro) return;
      const { fig } = intro;
      intro = null;
      fig.style.clipPath = "";
      paint(fig);
    }
    function applyZoom(s, cx, cy, smooth = false) {
      stopPan();
      const info = zoomInfo();
      const fig = currentView()?.fig;
      if (!info || !fig) {
        zoom = { s: 1, x: 0, y: 0 };
        return;
      }
      s = clamp(s, 1, info.max);
      const k = s / zoom.s;
      let x = cx - (cx - zoom.x) * k;
      let y = cy - (cy - zoom.y) * k;
      if (s <= 1.001) {
        s = 1;
        x = 0;
        y = 0;
      } else {
        const mx = Math.max(0, (info.fit.w * s - stageW) / 2);
        const my = Math.max(0, (info.fit.h * s - stageH) / 2);
        x = clamp(x, -mx, mx);
        y = clamp(y, -my, my);
      }
      const was = zoom.s > 1.001;
      const prev = zoom.s;
      zoom = { s, x, y };
      if (smooth && !intro) {
        fig.classList.add("is-smooth");
        clearTimeout(smoothTimer);
        smoothTimer = setTimeout(smoothOff, tokenMs(dialog, "--mb-duration-hover", 280) + 60);
      }
      paint(fig);
      if (was !== zoom.s > 1.001) {
        setHold("zoom", zoom.s > 1.001);
        syncUI();
      }
      if (s !== prev) emit2("zoom", { scale: s });
    }
    function smoothOff() {
      clearTimeout(smoothTimer);
      currentView()?.fig.classList.remove("is-smooth");
    }
    function resetZoom() {
      stopPan();
      const fig = currentView()?.fig;
      const was = zoom.s !== 1;
      zoom = { s: 1, x: 0, y: 0 };
      if (fig) {
        fig.classList.remove("is-smooth");
        paint(fig);
      }
      holds.delete("zoom");
      if (was) emit2("zoom", { scale: 1 });
    }
    function toggleZoom(cx = 0, cy = 0) {
      const info = zoomInfo();
      if (!info) return;
      applyZoom(zoom.s > 1.001 ? 1 : info.target, cx, cy, true);
    }
    function stepZoom(factor) {
      const info = zoomInfo();
      if (!info) return;
      applyZoom(zoom.s * factor, 0, 0, true);
    }
    function onWheel(e) {
      if (!opened || closing) return;
      if (e.ctrlKey || o.wheel === "zoom") {
        if (!zoomInfo()) return;
        e.preventDefault();
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        smoothOff();
        applyZoom(zoom.s * Math.exp(-dy * (e.ctrlKey ? 0.01 : 2e-3)), e.clientX - stageCx, e.clientY - stageCy);
        wake();
        return;
      }
      if (e.target instanceof Element && e.target.closest(".mb-lb-html-panel")) return;
      e.preventDefault();
      const now = performance.now();
      const locked = now < wheelUntil;
      wheelUntil = now + WHEEL_LOCK_MS;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const d = sideways ? e.deltaX : e.deltaY;
      if (locked || !d) return;
      if (o.wheel === "close") close();
      else show(index + (d > 0 ? 1 : -1) * (sideways ? sign() : 1));
    }
    let dragMode = null;
    const springy = () => o.motion === "spring" && !prefersReducedMotion();
    function stopSwipe() {
      swipeRun?.stop();
      swipeRun = null;
    }
    function stopPan() {
      panRun?.stop();
      panRun = null;
    }
    function runSwipe(from, velocity) {
      stopSwipe();
      swipeRun = runSpring({
        from: [from],
        to: [0],
        velocity: [velocity],
        config: SPRINGS.swipe,
        restDelta: 0.5,
        onUpdate: ([x]) => nudge(x),
        onDone: () => {
          swipeRun = null;
          positionAll(0);
          dropStale();
        }
      });
    }
    function onPointerDown() {
      smoothOff();
      setHold("pointer", true);
      wake();
      if (closing) {
        if (closeKind === "zoom") {
          closing = false;
          noTap = true;
          closeRun.retarget([1]);
          closeFades.forEach((a) => a.reverse());
        }
        return;
      }
      try {
        if (openAnim && openAnim.playState === "running") openAnim.finish();
      } catch {
      }
      stopPan();
      if (swipeRun) {
        stopSwipe();
        grab = offsetX;
      }
    }
    function onPointerUp() {
      setHold("pointer", false);
      setTimeout(() => {
        noTap = false;
      });
      if (!dragMode && grab) {
        const g = grab;
        grab = 0;
        runSwipe(g, 0);
      }
    }
    function onDragStart({ axis }) {
      dragMode = axis;
      setAnimating(false);
      clearTimeout(restoreTimer);
      ui.stage.classList.remove("is-restoring");
      if (axis === "y") {
        dialog.classList.add("is-dragging");
        if (grab) {
          const g = grab;
          grab = 0;
          runSwipe(g, 0);
        }
      }
    }
    function rubber(dx) {
      if (canLoop()) return dx;
      const toNext = dx * sign() < 0;
      const blocked = toNext ? index === n() - 1 : index === 0;
      return blocked ? dx * 0.3 : dx;
    }
    function onDrag({ axis, dx, dy, ddx, ddy }) {
      if (axis === "free") {
        zoom.x += ddx;
        zoom.y += ddy;
        applyZoom(zoom.s, 0, 0);
        return;
      }
      if (axis === "x") {
        if (n() > 1 && o.transition === "slide") positionAll(rubber(dx) + grab);
        return;
      }
      if (!o.swipeToClose || dy <= 0) {
        setDragFade(0, 0);
        return;
      }
      setDragFade(dy, Math.min(1, dy / (stageH * 0.5)));
    }
    function setDragFade(dy, p) {
      dragY = dy * 0.6;
      dragP = p;
      ui.stage.style.transform = p ? `translate3d(0,${dragY}px,0) scale(${1 - p * 0.18})` : "";
      dialog.style.setProperty("--mb-lb-fade", String(1 - p * 0.85));
    }
    function restore(velocity = 0) {
      ui.stage.classList.add("is-restoring");
      ui.stage.style.transform = "";
      dialog.style.setProperty("--mb-lb-fade", "1");
      dialog.classList.remove("is-dragging");
      grab = 0;
      if (springy() && o.transition === "slide" && offsetX) runSwipe(offsetX, velocity);
      else {
        setAnimating(true);
        positionAll(0);
      }
      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => ui.stage.classList.remove("is-restoring"), 400);
      dragMode = null;
    }
    function startPan(vx, vy) {
      const info = zoomInfo();
      if (!springy() || !info || Math.hypot(vx, vy) < MIN_PAN_SPEED) return;
      const over = Math.hypot(vx, vy) / MAX_PAN_SPEED;
      if (over > 1) {
        vx /= over;
        vy /= over;
      }
      const mx = Math.max(0, (info.fit.w * zoom.s - stageW) / 2);
      const my = Math.max(0, (info.fit.h * zoom.s - stageH) / 2);
      const fig = currentView().fig;
      stopPan();
      panRun = runInertia({
        axes: [{ x: zoom.x, v: vx, min: -mx, max: mx }, { x: zoom.y, v: vy, min: -my, max: my }],
        onUpdate: ([x, y]) => {
          zoom.x = x;
          zoom.y = y;
          paint(fig);
        },
        onDone: () => {
          panRun = null;
        }
      });
    }
    function onDragEnd({ axis, dx, dy, vx, vy }) {
      dragMode = null;
      if (axis === "free") {
        startPan(vx * 1e3, vy * 1e3);
        return;
      }
      if (axis === "x") {
        const total = dx + grab;
        const toNext = total * sign() < 0;
        const fast = Math.abs(vx) > SWIPE_VELOCITY && vx * total > 0;
        if (n() > 1 && (Math.abs(total) > stageW * SWIPE_FRACTION || fast)) {
          const target = index + (toNext ? 1 : -1);
          if (canLoop() || target >= 0 && target < n()) {
            dialog.classList.remove("is-dragging");
            grab = 0;
            show(target, { release: vx * 1e3 });
            return;
          }
        }
        restore(vx * 1e3);
        return;
      }
      if (o.swipeToClose && (dy > CLOSE_DISTANCE || vy > CLOSE_VELOCITY && dy > 30)) {
        if (requestClose()) close({ force: true, fade: true, throwVy: vy * 600 });
        else restore();
        return;
      }
      restore();
    }
    function onPinch({ ratio, x, y, ddx, ddy }) {
      if (!zoomInfo()) return;
      zoom.x += ddx;
      zoom.y += ddy;
      applyZoom(zoom.s * ratio, x - stageCx, y - stageCy);
    }
    function onTap({ x, y, target, pointerType }) {
      if (noTap || !(target instanceof Element)) return;
      const inFig = (el) => !!el?.closest(".mb-lb-fig");
      if (!inFig(target) && !inFig(document.elementFromPoint(x, y)) && o.backdropClick) {
        close();
        return;
      }
      if (pointerType === "touch" && o.idle !== false) toggleChrome();
    }
    function onDoubleTap({ x, y }) {
      toggleZoom(x - stageCx, y - stageCy);
    }
    function startProgress() {
      progressAnim?.cancel();
      progressAnim = null;
      if (!playing) return;
      progressAnim = ui.bar.animate({ transform: ["scaleX(0)", "scaleX(1)"] }, { duration: o.slideshow.interval, easing: "linear", fill: "forwards" });
      progressAnim.onfinish = () => {
        if (!playing) return;
        if (!canLoop() && index === n() - 1) {
          stopShow();
          return;
        }
        show(index + 1);
      };
      applyHolds();
    }
    function applyHolds() {
      if (!progressAnim || !playing) return;
      const type = slides[index]?.type;
      const held = holds.size > 0 || type === "video" || type === "youtube" || type === "vimeo";
      if (held) progressAnim.pause();
      else if (progressAnim.playState === "paused") progressAnim.play();
    }
    function play() {
      if (playing || n() < 2 || !o.slideshow.enabled) return;
      playing = true;
      startProgress();
      syncUI();
      wake();
    }
    function stopShow() {
      if (!playing) return;
      playing = false;
      progressAnim?.cancel();
      progressAnim = null;
      syncUI();
      wake();
    }
    function onClick(e) {
      const el = e.target instanceof Element ? e.target.closest("button") : null;
      if (!el || !dialog.contains(el)) return;
      wake();
      if (el.classList.contains("mb-lb-thumb")) {
        show(Number(el.dataset.index));
        return;
      }
      switch (el.dataset.action) {
        case "close":
          close();
          break;
        case "prev":
          if (el.getAttribute("aria-disabled") !== "true") show(index - 1);
          break;
        case "next":
          if (el.getAttribute("aria-disabled") !== "true") show(index + 1);
          break;
        case "zoom":
          toggleZoom();
          break;
        case "play":
          playing ? stopShow() : play();
          break;
        case "thumbs":
          thumbsOn = ui.strip.hidden;
          syncUI();
          syncThumbs();
          break;
        case "fullscreen":
          toggleFullscreen();
          break;
        case "custom":
          customs.get(el.dataset.id)?.onClick?.({
            index,
            slide: slides[index],
            item: slides[index]?.item,
            close: () => close(),
            next: () => show(index + 1),
            prev: () => show(index - 1)
          });
          break;
        default:
          break;
      }
    }
    let ownFullscreen = false;
    function fullscreenRoot() {
      return document.documentElement;
    }
    function canFullscreen() {
      const root = fullscreenRoot();
      return document.fullscreenEnabled !== false && !!(root.requestFullscreen || root.webkitRequestFullscreen);
    }
    function isFullscreen() {
      return ownFullscreen && !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    function exitFullscreen() {
      if (!isFullscreen()) return;
      ownFullscreen = false;
      try {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {
        });
      } catch {
      }
    }
    function raiseAboveFullscreen() {
      if (!opened || closing || !dialog.open || !isFullscreen()) return;
      const r = ui.btn.fullscreen.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!r.width || !hit || dialog.contains(hit)) return;
      const focused = dialog.contains(document.activeElement) ? document.activeElement : null;
      repromoting = true;
      dialog.close();
      dialog.showModal();
      focused?.focus({ preventScroll: true });
    }
    function toggleFullscreen() {
      if (isFullscreen()) {
        exitFullscreen();
        return;
      }
      const root = fullscreenRoot();
      try {
        const result = (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root);
        ownFullscreen = true;
        result?.catch?.(() => {
          ownFullscreen = false;
          syncUI();
        });
      } catch {
        ownFullscreen = false;
      }
    }
    function onKey(e) {
      if (!opened || closing || e.ctrlKey || e.metaKey || e.altKey) return;
      const action = keyAction(keymap, e.key, rtl);
      if (!action) return;
      const tag = e.target instanceof Element ? e.target.tagName : "";
      const inMedia = tag === "VIDEO" || tag === "IFRAME" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      wake();
      switch (action) {
        case "next":
          if (inMedia) return;
          show(index + 1);
          break;
        case "prev":
          if (inMedia) return;
          show(index - 1);
          break;
        case "first":
          if (inMedia) return;
          show(0);
          break;
        case "last":
          if (inMedia) return;
          show(n() - 1);
          break;
        case "zoomIn":
          stepZoom(1.5);
          break;
        case "zoomOut":
          stepZoom(1 / 1.5);
          break;
        case "zoomReset":
          applyZoom(1, 0, 0, true);
          break;
        case "slideshow":
          if (inMedia || /^(BUTTON|A)$/.test(tag) || e.target instanceof Element && e.target.closest(".mb-lb-html-panel")) return;
          playing ? stopShow() : play();
          break;
        case "fullscreen":
          if (o.fullscreen && canFullscreen()) toggleFullscreen();
          else return;
          break;
        case "close":
          close();
          break;
        default:
          return;
      }
      e.preventDefault();
    }
    function onVisibility() {
      setHold("hidden", document.hidden);
    }
    function lockScroll() {
      const de = document.documentElement;
      const gap = window.innerWidth - de.clientWidth;
      scrollLock = { overflow: de.style.overflow, paddingRight: de.style.paddingRight };
      de.style.overflow = "hidden";
      if (gap > 0) de.style.paddingRight = `${(parseFloat(getComputedStyle(de).paddingRight) || 0) + gap}px`;
    }
    function unlockScroll() {
      if (!scrollLock) return;
      const de = document.documentElement;
      de.style.overflow = scrollLock.overflow;
      de.style.paddingRight = scrollLock.paddingRight;
      scrollLock = null;
    }
    function timing(fast) {
      const dur = fast ? tokenMs(dialog, "--mb-duration-fast", 160) : tokenMs(dialog, "--mb-duration", 450);
      const easing = getComputedStyle(dialog).getPropertyValue("--mb-ease").trim() || "ease";
      return { duration: dur, easing };
    }
    function chromeEls() {
      return [ui.topbar, ui.caption, ui.strip, ui.prev, ui.next].filter((el) => !el.hidden);
    }
    function originFrame(view, origin) {
      if (!origin || !origin.isConnected || !view || view.kind !== "image" || zoom.s > 1.001) return null;
      const r = origin.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw) return null;
      const T = view.fig.getBoundingClientRect();
      if (!T.width || !T.height) return null;
      const u = Math.max(r.width / T.width, r.height / T.height);
      return {
        u,
        dx: r.left + r.width / 2 - (T.left + T.width / 2),
        dy: r.top + r.height / 2 - (T.top + T.height / 2),
        ix: Math.max(0, (T.width - r.width / u) / 2),
        iy: Math.max(0, (T.height - r.height / u) / 2)
      };
    }
    function runIntro(view, frame, from, to, velocity, done) {
      intro = { fig: view.fig, frame, p: from };
      paint(view.fig);
      introRun = runSpring({
        from: [from],
        to: [to],
        velocity: [velocity],
        config: SPRINGS.pose,
        restDelta: 2e-3,
        onUpdate: ([p]) => {
          if (intro) {
            intro.p = p;
            paint(intro.fig);
          }
        },
        onDone: () => {
          introRun = null;
          done();
        }
      });
      return introRun;
    }
    function animateOpen() {
      const reduced = prefersReducedMotion();
      const origin = getOrigin ? getOrigin(index) : null;
      const view = currentView();
      const { duration, easing } = timing(reduced);
      const frame = !reduced && o.openAnimation === "zoom" ? originFrame(view, origin) : null;
      const tok = ++openTok;
      const ready = () => {
        if (opened && !closing && tok === openTok) emit2("ready");
      };
      ui.backdrop.animate({ opacity: [0, 1] }, { duration, easing });
      for (const el of chromeEls()) el.animate({ opacity: [0, 1] }, { duration, easing });
      if (frame && springy()) {
        runIntro(view, frame, 0, 1, 0, () => {
          endIntro();
          ready();
        });
        return;
      }
      if (frame) openAnim = view.fig.animate([frameCss(frame, 0), { transform: "none", clipPath: "inset(0px)" }], { duration, easing });
      else openAnim = ui.stage.animate({ opacity: [0, 1] }, { duration: reduced ? duration : timing(true).duration * 1.5, easing });
      openAnim.finished.then(ready, () => {
      });
    }
    function open(list, start = 0, opts = {}) {
      if (!list || !list.length) return;
      if (opened && !closing) {
        update(list);
        show(start, { animate: false });
        return;
      }
      if (!dialog) build();
      slides = list.slice();
      index = clamp(Math.trunc(start) || 0, 0, slides.length - 1);
      getOrigin = opts.getOrigin || null;
      returnTo = document.activeElement;
      rtl = getComputedStyle(document.documentElement).direction === "rtl";
      dialog.dir = rtl ? "rtl" : "ltr";
      thumbsOn = o.thumbnails;
      zoom = { s: 1, x: 0, y: 0 };
      intro = null;
      offsetX = 0;
      grab = 0;
      noTap = false;
      wheelUntil = 0;
      closeFades = [];
      holds.clear();
      lockScroll();
      docAbort = new AbortController();
      if (keymap) document.addEventListener("keydown", onKey, { signal: docAbort.signal });
      document.addEventListener("visibilitychange", onVisibility, { signal: docAbort.signal });
      const onFullscreenChange = () => {
        if (!(document.fullscreenElement || document.webkitFullscreenElement)) ownFullscreen = false;
        else requestAnimationFrame(raiseAboveFullscreen);
        syncUI();
        wake();
      };
      document.addEventListener("fullscreenchange", onFullscreenChange, { signal: docAbort.signal });
      document.addEventListener("webkitfullscreenchange", onFullscreenChange, { signal: docAbort.signal });
      dialog.style.setProperty("--mb-lb-chrome", "1");
      dialog.style.setProperty("--mb-lb-fade", "1");
      dialog.classList.toggle("is-fade", o.transition === "fade");
      buildThumbs();
      dialog.showModal();
      opened = true;
      closing = false;
      padX = 0;
      measure();
      entries = /* @__PURE__ */ new Map();
      ensureViews(index);
      measure();
      for (const e of entries.values()) e.view.setBox(stageW - padX, stageH - padY);
      positionAll(0);
      entries.get(index).view.activate();
      for (const e of entries.values()) e.view.preload();
      syncCaption();
      syncUI();
      syncThumbs();
      animateOpen();
      dialog.focus({ preventScroll: true });
      emit2("open");
      if (o.slideshow.enabled && o.slideshow.autoStart && n() > 1) play();
    }
    function finalize(slide, idx, origin) {
      clearTimeout(idleTimer);
      clearTimeout(cleanupTimer);
      clearTimeout(smoothTimer);
      clearTimeout(restoreTimer);
      stopSwipe();
      stopPan();
      endIntro();
      closeRun?.stop();
      closeRun = null;
      closeFades = [];
      openAnim = null;
      openTok++;
      progressAnim?.cancel();
      progressAnim = null;
      playing = false;
      holds.clear();
      docAbort?.abort();
      docAbort = null;
      exitFullscreen();
      for (const e of entries.values()) {
        e.view.destroy();
        e.slideEl.remove();
      }
      entries = /* @__PURE__ */ new Map();
      dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      ui.stage.style.transform = "";
      ui.stage.classList.remove("is-restoring");
      dialog.classList.remove("is-dragging", "is-zoomed", "is-playing");
      if (dialog.open) dialog.close();
      unlockScroll();
      opened = false;
      closing = false;
      const target = origin && origin.isConnected && origin.closest("a[href],button,[tabindex]") || returnTo;
      if (target && target.isConnected && typeof target.focus === "function") target.focus({ preventScroll: true });
      returnTo = null;
      for (const fn of [...handlers.close]) fn({ index: idx, slide });
    }
    function requestClose() {
      let prevented = false;
      const detail = { index, slide: slides[index], preventDefault: () => {
        prevented = true;
      }, get defaultPrevented() {
        return prevented;
      } };
      for (const fn of [...handlers.beforeclose]) fn(detail);
      return !prevented;
    }
    async function close(opts = {}) {
      if (!opened || closing) return;
      if (!opts.force && !requestClose()) return;
      closing = true;
      stopShow();
      stopSwipe();
      stopPan();
      clearTimeout(idleTimer);
      const idx = index;
      const slide = slides[idx];
      const origin = getOrigin ? getOrigin(idx) : null;
      const view = currentView();
      const reduced = prefersReducedMotion();
      const done = () => finalize(slide, idx, origin);
      const spring = springy();
      if (spring && opts.throwVy !== void 0) {
        closeKind = "throw";
        const from = dragY;
        const span = stageH;
        const base2 = 1 - dragP * 0.85;
        const run = closeRun = runSpring({
          from: [from],
          to: [from + span],
          velocity: [opts.throwVy],
          config: SPRINGS.throw,
          restDelta: 1,
          onUpdate: ([y]) => {
            const k = clamp((y - from) / span, 0, 1);
            ui.stage.style.transform = `translate3d(0,${y}px,0) scale(${1 - dragP * 0.18})`;
            dialog.style.setProperty("--mb-lb-fade", String(base2 * (1 - k)));
            if (k > 0.96) {
              run.stop();
              done();
            }
          },
          onDone: done
        });
        return;
      }
      const wantFrame = !opts.fade && !reduced && o.openAnimation === "zoom";
      const frame = wantFrame ? intro?.frame || originFrame(view, origin) : null;
      const { duration, easing } = timing(reduced || !frame);
      const out = { duration, easing, fill: "forwards" };
      if (frame && spring) {
        closeKind = "zoom";
        const live = introRun;
        const p0 = intro ? intro.p : 1;
        const v0 = live ? live.velocities()[0] : 0;
        live?.stop();
        introRun = null;
        closeFades = [...chromeEls().map((el) => el.animate({ opacity: [1, 0] }, out)), ui.backdrop.animate({ opacity: [1, 0] }, out)];
        closeRun = runIntro(view, intro?.frame || frame, p0, 0, v0, () => {
          if (closing) {
            done();
            return;
          }
          closeFades.forEach((a) => a.cancel());
          closeFades = [];
          closeRun = null;
          endIntro();
        });
        return;
      }
      let main;
      if (frame) {
        for (const el of chromeEls()) el.animate({ opacity: [1, 0] }, out);
        ui.backdrop.animate({ opacity: [1, 0] }, out);
        main = view.fig.animate([{ transform: "none", clipPath: "inset(0px)" }, frameCss(frame, 0)], out);
      } else {
        main = dialog.animate({ opacity: [Number(dialog.style.getPropertyValue("--mb-lb-fade")) || 1, 0] }, out);
      }
      try {
        await main.finished;
      } catch {
      }
      done();
    }
    function update(list) {
      if (!opened) {
        slides = (list || []).slice();
        return;
      }
      if (!list || !list.length) {
        close({ fade: true, force: true });
        return;
      }
      const currentId = slides[index]?.id;
      const old = new Map([...entries.values()].map((e) => [e.slide.id, e]));
      slides = list.slice();
      let next = slides.findIndex((s) => s.id === currentId);
      const kept = next >= 0;
      if (!kept) next = clamp(index, 0, slides.length - 1);
      index = next;
      entries = /* @__PURE__ */ new Map();
      for (const i of neighbours(index)) {
        const prev = old.get(slides[i].id);
        if (prev && prev.slide.src === slides[i].src) {
          prev.i = i;
          prev.slide = slides[i];
          entries.set(i, prev);
          old.delete(slides[i].id);
        }
      }
      for (const e of old.values()) {
        e.view.destroy();
        e.slideEl.remove();
      }
      ensureViews(index);
      setAnimating(false);
      positionAll(0);
      buildThumbs();
      if (!kept) {
        resetZoom();
        afterChange();
        return;
      }
      syncCaption();
      syncThumbs();
      syncUI();
      for (const e of entries.values()) e.view.preload();
    }
    function destroy() {
      if (opened) finalize(slides[index], index, null);
      gestures?.destroy();
      ro?.disconnect();
      dialog?.remove();
      dialog = ui = ro = gestures = null;
      for (const set of Object.values(handlers)) set.clear();
    }
    return {
      open,
      close,
      destroy,
      update,
      next: () => show(index + 1),
      prev: () => show(index - 1),
      goTo: (i) => show(Number(i)),
      get isOpen() {
        return opened;
      },
      get index() {
        return index;
      },
      getSlide: () => opened ? slides[index] : null,
      getZoom: () => opened ? zoom.s : 1,
      /**
       * @param {'open'|'change'|'close'|'ready'|'slideloaded'|'slideerror'|'zoom'|'beforeclose'} type
       * @param {(detail: {index: number, slide: MBSlide, scale?: number, preventDefault?: () => void}) => void} fn
       * @returns {() => void} unsubscribe
       */
      on(type, fn) {
        const set = handlers[type];
        if (!set) throw new Error(`Unknown lightbox event: ${type}`);
        set.add(fn);
        return () => set.delete(fn);
      }
    };
  }

  // src/features/inline-player.js
  var active = null;
  function stopActivePlayer() {
    active?.stop(false);
  }
  function createInlinePlayer(host, getI18n) {
    let current = null;
    function stop(restoreFocus = false) {
      if (!current) return;
      const { item, media, player, ro } = current;
      current = null;
      if (active?.owner === host) active = null;
      ro.disconnect();
      const video = player.querySelector("video");
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      player.remove();
      media.inert = false;
      if (restoreFocus) media.focus({ preventScroll: true });
      emit(host, "mb:video-stop", { item });
    }
    function play(item) {
      const media = item.el.querySelector("a.mb-media");
      const slide = { type: item.media.type, src: item.media.src };
      const src = slide.type === "video" ? item.media.src : embedUrl(slide);
      if (!media || !src) return false;
      if (current?.media === media) return true;
      active?.stop(false);
      stop(false);
      const t = getI18n();
      const poster = item.media.poster || item.media.thumb || "";
      const label = item.title || item.media.alt || "";
      let el;
      if (slide.type === "video") {
        el = h("video", { class: "mb-player-media", controls: true, autoplay: true, playsInline: true, poster, attrs: { playsinline: "", "aria-label": label || null } });
        el.src = src;
        const p = el.play?.();
        if (p && p.catch) p.catch(() => {
        });
      } else {
        el = h("iframe", {
          class: "mb-player-media",
          src,
          title: label || slide.type,
          allowFullscreen: true,
          referrerPolicy: "strict-origin-when-cross-origin",
          attrs: { allow: "autoplay; fullscreen; picture-in-picture; encrypted-media" }
        });
      }
      const close = h("button", { type: "button", class: "mb-player-close", html: icon("close", 18), attrs: { "aria-label": format(t.stopVideo, { title: label }) } });
      const player = h("div", { class: "mb-player", attrs: { role: "group", "aria-label": label || null } }, [el, close]);
      const sync = () => {
        player.style.setProperty("--mb-player-h", `${media.offsetHeight}px`);
        player.style.borderRadius = getComputedStyle(media).borderRadius;
      };
      sync();
      const ro = new ResizeObserver(sync);
      ro.observe(media);
      close.addEventListener("click", () => stop(true));
      player.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          stop(true);
        }
      });
      media.after(player);
      media.inert = true;
      current = { item, media, player, ro };
      active = { owner: host, stop };
      close.focus({ preventScroll: true });
      emit(host, "mb:video-play", { item });
      return true;
    }
    return {
      play,
      stop,
      stopIf(item) {
        if (current?.item === item) stop(false);
      },
      get current() {
        return current?.item ?? null;
      }
    };
  }

  // src/media-boxes.js
  var ATTRIBUTES = [
    "layout",
    "columns",
    "min-column-width",
    "gap",
    "aspect-ratio",
    "skin",
    "enter",
    "theme",
    "load",
    "initial",
    "step",
    "pending",
    "hover-overlay",
    "hover-image",
    "filter",
    "lightbox"
  ];
  var MAX_STAGGER_STEPS = 12;
  var OVERLAID_SKINS = ["overlay", "hover"];
  var VIDEO_TYPES2 = ["video", "youtube", "vimeo"];
  var sharedLightbox = null;
  var sharedKey = "";
  var lightboxOwner = null;
  var fnIds = /* @__PURE__ */ new WeakMap();
  var fnKey = (_, v) => typeof v === "function" ? (fnIds.has(v) || fnIds.set(v, fnIds.size + 1), fnIds.get(v)) : v;
  function getLightbox(options) {
    const config = { ...options.lightbox, i18n: options.i18n };
    const key = JSON.stringify(config, fnKey);
    if (sharedLightbox && key !== sharedKey) {
      lightboxOwner?._lbDetach(true);
      if (sharedLightbox.isOpen) sharedLightbox.close({ force: true });
      sharedLightbox.destroy();
      sharedLightbox = null;
    }
    if (!sharedLightbox) {
      sharedLightbox = createLightbox(config);
      sharedKey = key;
    }
    return sharedLightbox;
  }
  var lightboxable = isLightboxItem;
  function lisKeep(seq) {
    const tails = [];
    const prev = new Array(seq.length).fill(-1);
    seq.forEach((value, i) => {
      let lo = 0;
      let hi = tails.length;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (seq[tails[mid]] < value) lo = mid + 1;
        else hi = mid;
      }
      if (lo > 0) prev[i] = tails[lo - 1];
      tails[lo] = i;
    });
    const keep = /* @__PURE__ */ new Set();
    let k = tails.length ? tails[tails.length - 1] : -1;
    while (k >= 0) {
      keep.add(k);
      k = prev[k];
    }
    return keep;
  }
  var MediaBoxesElement = class extends HTMLElement {
    static get observedAttributes() {
      return ATTRIBUTES;
    }
    constructor() {
      super();
      this._ready = false;
      this._destroyed = false;
      this._waiting = false;
      this._items = [];
      this._filtered = [];
      this._visible = [];
      this._visSet = /* @__PURE__ */ new Set();
      this._byEl = /* @__PURE__ */ new Map();
      this._meta = /* @__PURE__ */ new WeakMap();
      this._removed = /* @__PURE__ */ new Set();
      this._seq = 0;
      this._lastW = -1;
      this._dirty = false;
      this._lbEntries = [];
      this._lbIsolated = null;
      this._lbKey = "";
      this._lbCurrent = null;
      this._lbN = 0;
      this._player = null;
      this._lbOff = [];
      this._abort = null;
      this._ro = null;
      this._toolbar = null;
      this._external = null;
      this._lastEntering = [];
      this._reconfigureQueued = false;
      this._relayout = rafThrottle(() => this._layout());
      this._resizeLayout = rafThrottle(() => this._onResizeFrame());
      this._animTimer = 0;
      this._resizeTimer = 0;
      this._entryTimer = 0;
    }
    // ------------------------------------------------------------ lifecycle
    connectedCallback() {
      if (this._destroyed) return;
      if (this._ready) {
        this._attach();
        this._relayout();
        return;
      }
      if (document.readyState === "loading") {
        if (this._waiting) return;
        this._waiting = true;
        document.addEventListener("DOMContentLoaded", () => {
          this._waiting = false;
          if (this.isConnected) this._init();
        }, { once: true });
        return;
      }
      this._init();
    }
    disconnectedCallback() {
      if (!this._ready) return;
      this.closeLightbox(true);
      this._detach();
    }
    attributeChangedCallback(name, oldValue, newValue) {
      if (!this._ready || oldValue === newValue) return;
      if (name === "theme" && this._mbOptions) delete this._mbOptions.theme;
      if (this._reconfigureQueued) return;
      this._reconfigureQueued = true;
      queueMicrotask(() => {
        this._reconfigureQueued = false;
        if (this._ready) this._reconfigure();
      });
    }
    _init() {
      if (this._ready || this._destroyed) return;
      const o = resolveOptions(this);
      this._opts = o;
      for (const stale of this.querySelectorAll(":scope > .mb-toolbar, :scope > .mb-footer, :scope > .mb-empty, :scope > .mb-status")) stale.remove();
      let grid = this.querySelector(":scope > .mb-grid");
      const els = [];
      if (grid) els.push(...grid.querySelectorAll(":scope > .mb-item"));
      els.push(...this.querySelectorAll(":scope > .mb-item"));
      if (Array.isArray(o.items)) for (const data of o.items) els.push(renderItem(data, o));
      this._orig = els.slice();
      for (const n of Array.from(this.childNodes)) if (n.nodeType === 3 && !n.textContent.trim()) n.remove();
      if (!grid) grid = h("div", { class: "mb-grid" });
      for (const el of els) {
        el.classList.add("is-hidden");
        grid.append(el);
      }
      this._grid = grid;
      this._toolbarHost = null;
      this._empty = h("div", { class: "mb-empty", hidden: true, text: o.i18n.noResults });
      this._footer = h("div", { class: "mb-footer", hidden: true });
      this._status = h("div", { class: "mb-status mb-sr-only", attrs: { "aria-live": "polite" } });
      this._applyHooks();
      this._loader = createLoader(this._footer, {
        more: () => this.loadMore()
      });
      this._loader.configure(o.load, o.i18n);
      this._pending = o.load.pending;
      this._waiting = false;
      this._player = createInlinePlayer(this, () => this._opts.i18n);
      this._items = els.map((el) => this._parse(el));
      this._query = createQuery(o);
      const hashState = this._readHash();
      if (hashState) this._queryFromState(this._query, hashState);
      this._buildToolbar();
      if (this._toolbar) this.append(this._toolbar.node);
      this.append(grid, this._empty, this._footer);
      for (const it of this._items) this._decorate(it);
      this._scanImages();
      this._render({ animate: false });
      this.append(this._status);
      this._ready = true;
      this._attach();
      this.setAttribute("data-ready", "");
      requestAnimationFrame(() => {
        if (this._ready) this._grid.classList.add("is-animated");
      });
      if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => {
        if (this._ready && this.isConnected) this._relayout();
      });
      emit(this, "mb:ready", {});
      if (hashState?.item && o.deepLink.lightbox) requestAnimationFrame(() => {
        if (this._ready) this._openById(hashState.item, (hashState.slide || 1) - 1);
      });
    }
    _attach() {
      this._detach();
      this._abort = new AbortController();
      const { signal } = this._abort;
      this._ro = new ResizeObserver(() => this._resizeLayout());
      this._ro.observe(this);
      window.addEventListener("hashchange", () => this._onHash(), { signal });
      this._grid.addEventListener("click", (e) => this._onClick(e), { signal });
      this._grid.addEventListener("keydown", (e) => this._onKey(e), { signal });
      this._grid.addEventListener("load", (e) => this._onImage(e), { capture: true, signal });
      this._grid.addEventListener("error", (e) => this._onImage(e), { capture: true, signal });
      this._grid.addEventListener("animationend", (e) => {
        const el = e.target;
        if (el instanceof Element && el.classList.contains("is-entering") && String(e.animationName).startsWith("mb-enter")) this._clearEntering(el);
      }, { signal });
      attachHover(this, () => this._opts, signal);
      this._external = bindExternalControls(this.id, {
        toggle: (group, slug) => this._toggle(group, slug),
        filter: (group, slug) => this.filter(group, slug),
        loadMore: () => this.loadMore()
      }, signal);
      this._external.sync(this._query);
    }
    _detach() {
      this._abort?.abort();
      this._abort = null;
      this._ro?.disconnect();
      this._ro = null;
      clearTimeout(this._resizeTimer);
      clearTimeout(this._entryTimer);
      this._player?.stop();
      if (lightboxOwner === this) this._lbDetach(false);
    }
    // ------------------------------------------------------------ public API
    /** Resolved options. Assigning merges the object over the current options and re-renders. */
    get options() {
      return this._opts ?? resolveOptions(this);
    }
    set options(value) {
      this._mbOptions = mergeOptions(this._mbOptions || {}, value || {});
      if (this._ready) this._reconfigure();
    }
    get items() {
      return this._items.slice();
    }
    get visibleItems() {
      return this._visible.slice();
    }
    get query() {
      return this._cloneQuery();
    }
    filter(group, value) {
      const list = value == null || value === "*" ? [] : (Array.isArray(value) ? value : [value]).map((v) => v === "*" ? "*" : slugify(v)).filter((v) => v && v !== "*");
      const q = this._cloneQuery();
      q.filters[group] = list;
      this._setQuery(q);
    }
    loadMore() {
      if (!this._ready) return;
      if (this._loader.mode === "all") return;
      if (this._pending > 0 && this._filtered.length - this._loader.shown < this._opts.load.step) {
        this._askForItems();
        return;
      }
      if (this._loader.shown >= this._filtered.length) return;
      const hadFocus = this._footer.contains(document.activeElement);
      this._loader.more();
      this._render({ animate: true });
      this._emitLoad();
      if (hadFocus && this._loader.remaining <= 0) this._lastEntering[0]?.el.querySelector("a[href], button")?.focus();
    }
    addItems(input, { position = "end" } = {}) {
      if (!this._ready) return [];
      const list = (Array.isArray(input) ? input : [input]).filter(Boolean);
      const added = list.map((entry) => {
        const el = entry instanceof Element ? entry : renderItem(entry, this._opts);
        if (!el.classList.contains("mb-item")) el.classList.add("mb-item");
        el.classList.add("is-hidden");
        return this._parse(el);
      });
      this._pending = Math.max(0, this._pending - added.length);
      const answered = this._waiting;
      this._waiting = false;
      this._loader.setWaiting(false);
      if (!added.length) {
        if (answered) this._sync();
        return [];
      }
      if (position === "start") {
        this._items.unshift(...added);
        this._grid.prepend(...added.map((it) => it.el));
      } else {
        this._items.push(...added);
        this._grid.append(...added.map((it) => it.el));
      }
      this._reindex();
      for (const it of added) this._decorate(it);
      this._scanImages(added);
      if (answered) this._loader.more();
      this._render({ animate: true });
      if (answered) this._emitLoad();
      return added;
    }
    _askForItems() {
      if (this._waiting) return;
      this._waiting = true;
      this._loader.setWaiting(true);
      emit(this, "mb:need-items", { count: this._opts.load.step, loaded: this._items.length });
    }
    removeItems(idsOrElements) {
      if (!this._ready) return 0;
      const wanted = Array.isArray(idsOrElements) ? idsOrElements : [idsOrElements];
      const gone = this._items.filter((it) => wanted.some((w) => w instanceof Element ? w === it.el : w && w.el ? w === it : String(w) === it.id));
      if (!gone.length) return 0;
      this._items = this._items.filter((it) => !gone.includes(it));
      for (const it of gone) {
        this._byEl.delete(it.el);
        if (this._visSet.has(it)) this._removed.add(it);
        else it.el.remove();
      }
      this._reindex();
      this._render({ animate: true });
      return gone.length;
    }
    /** Re-read options and the DOM (new `.mb-item` children, removed items), then relayout. */
    refresh() {
      if (!this._ready) return;
      const fresh = [
        ...this._grid.querySelectorAll(":scope > .mb-item"),
        ...this.querySelectorAll(":scope > .mb-item")
      ].filter((el) => !this._byEl.has(el));
      for (const el of fresh) {
        el.classList.add("is-hidden");
        this._grid.append(el);
      }
      const missing = this._items.filter((it) => it.el.parentNode !== this._grid);
      this._items = this._items.filter((it) => !missing.includes(it));
      for (const it of missing) {
        this._byEl.delete(it.el);
        this._visSet.delete(it);
      }
      this._items.push(...fresh.map((el) => this._parse(el)));
      this._reconfigure({ reparse: true });
    }
    layout() {
      if (this._ready) this._layout();
    }
    openLightbox(idOrIndex) {
      if (!this._ready) return;
      if (typeof idOrIndex === "number") {
        const list = this._scopeList();
        if (list[idOrIndex]) this._openItem(list[idOrIndex]);
      } else this._openById(String(idOrIndex));
    }
    closeLightbox(force = false) {
      if (lightboxOwner === this && sharedLightbox?.isOpen) sharedLightbox.close({ force });
    }
    /** The slide this grid's lightbox shows, or `null` when it is closed (or driven by another grid). */
    getSlide() {
      return lightboxOwner === this && sharedLightbox?.isOpen ? sharedLightbox.getSlide() : null;
    }
    /** The zoom scale of the open lightbox slide (`1` = fit); `1` when it is closed. */
    getZoom() {
      return lightboxOwner === this && sharedLightbox?.isOpen ? sharedLightbox.getZoom() : 1;
    }
    /** Restore the original children and remove every listener and hook. */
    destroy() {
      if (!this._ready) return;
      this.closeLightbox(true);
      this._detach();
      this._ready = false;
      this._destroyed = true;
      clearTimeout(this._animTimer);
      for (const it of this._items) {
        const el = it.el;
        el.classList.remove("is-hidden", "is-entering", "is-leaving");
        for (const prop of ["--mb-x", "--mb-y", "--mb-i"]) el.style.removeProperty(prop);
        el.style.width = el.style.height = el.style.transition = el.style.visibility = "";
        el.removeAttribute("inert");
        const media = el.querySelector(".mb-media");
        media?.classList.remove("is-loaded");
        media?.style.removeProperty("--mb-media-h");
        for (const auto of media?.querySelectorAll(":scope > [data-mb-auto]") ?? []) auto.remove();
        delete media?.dataset.mbDir;
        if (media?.hasAttribute("data-mb-label")) {
          media.removeAttribute("aria-label");
          media.removeAttribute("data-mb-label");
        }
        const st = this._meta.get(it);
        if (st?.leaveTimer) clearTimeout(st.leaveTimer);
      }
      this._loader.destroy();
      this._toolbar?.destroy();
      this._empty.remove();
      this._footer.remove();
      this._status.remove();
      const anchor = this._grid;
      for (const it of this._items) anchor.before(it.el);
      anchor.remove();
      for (const name of ["data-ready", "data-skin", "data-layout", "data-theme", "data-enter", "data-hover-overlay", "data-hover-image"]) this.removeAttribute(name);
      this.style.removeProperty("--mb-duration");
      this.style.removeProperty("--mb-stagger");
    }
    // ------------------------------------------------------------ options / hooks
    _applyHooks() {
      const o = this._opts;
      this.setAttribute("data-skin", o.skin);
      this.setAttribute("data-layout", o.layout);
      this.setAttribute("data-theme", o.theme);
      this.setAttribute("data-enter", o.enter);
      this.setAttribute("data-hover-overlay", o.hover.overlay);
      this.setAttribute("data-hover-image", o.hover.image);
      const reduced = prefersReducedMotion();
      this.style.setProperty("--mb-duration", reduced ? "1ms" : `${o.duration}ms`);
      this.style.setProperty("--mb-stagger", reduced ? "0ms" : `${o.stagger}ms`);
    }
    _reconfigure({ reparse = false } = {}) {
      const prev = this._opts;
      const next = resolveOptions(this);
      const sig = (o) => JSON.stringify([
        o.filters,
        o.i18n
      ]);
      const structural = sig(prev) !== sig(next);
      this._opts = next;
      this._applyHooks();
      this._empty.textContent = next.i18n.noResults;
      this._loader.configure(next.load, next.i18n);
      if (next.load.pending !== prev.load.pending) this._pending = next.load.pending;
      if (structural || reparse) this._items.forEach((it, i) => this._parse(it.el, it, i));
      if (structural) {
        this._query = createQuery(next);
        this._buildToolbar();
        if (this._toolbar) this.insertBefore(this._toolbar.node, this._grid);
      }
      for (const it of this._items) this._decorate(it);
      this._render({ animate: true });
    }
    // ------------------------------------------------------------ items
    _parse(el, existing, index) {
      const idx = existing ? index : this._seq++;
      const parsed = parseItem(el, idx, this._opts);
      if (existing) {
        if (!el.hasAttribute("data-id")) parsed.id = existing.id;
        parsed.ratio = parsed.ratio ?? existing.ratio;
        return Object.assign(existing, parsed);
      }
      this._byEl.set(el, parsed);
      return parsed;
    }
    _reindex() {
      this._items.forEach((it, i) => {
        it.index = i;
      });
    }
    _meta_(it) {
      let m = this._meta.get(it);
      if (!m) {
        m = { leaveTimer: 0, w: "", x: "", y: "", h: "", mh: "", content: void 0, media: void 0 };
        this._meta.set(it, m);
      }
      return m;
    }
    _decorate(item) {
      const media = item.el.querySelector(".mb-media");
      if (!media) return;
      const badge = this._opts.videoBadge && VIDEO_TYPES2.includes(item.media.type);
      this._decorateBadge(media, item, badge);
      const auto = media.querySelector(":scope > .mb-overlay[data-mb-auto]");
      const want = this._opts.lightbox.enabled && lightboxable(item) && media.tagName === "A";
      this._decorateGallery(media, item, want);
      if (!want) {
        auto?.remove();
        return;
      }
      const iconSpan = () => badge ? null : h("span", { class: "mb-overlay-icon", html: icon(VIDEO_TYPES2.includes(item.media.type) ? "play" : "expand") });
      const existing = media.querySelector(":scope > .mb-overlay");
      if (existing) {
        if (!existing.hasAttribute("data-mb-auto") && !existing.children.length && !existing.textContent.trim()) {
          const span = iconSpan();
          if (span) existing.append(span);
        }
      } else {
        media.append(h("span", { class: "mb-overlay", attrs: { "data-mb-auto": "", "aria-hidden": "true" } }, [iconSpan()]));
      }
      if (auto) {
        const span = auto.querySelector(".mb-overlay-icon");
        if (badge && span) span.remove();
        else if (!badge && !span) auto.append(h("span", { class: "mb-overlay-icon", html: icon(VIDEO_TYPES2.includes(item.media.type) ? "play" : "expand") }));
      }
      this._decorateLabel(media, item);
    }
    /** 'inline' when the item's video plays in the grid, otherwise 'lightbox'. */
    _playMode(item) {
      return this._opts.lightbox.enabled ? resolvePlayMode(this._opts.videoPlay, item.play, item.media.type, item.gallery.length > 0) : "lightbox";
    }
    _slideCount(item) {
      return item.gallery.length + (item.media.src && item.media.type !== "link" ? 1 : 0);
    }
    /** Count chip on items with a gallery (SPEC section 16.1). */
    _decorateGallery(media, item, want) {
      const chip = media.querySelector(":scope > .mb-gallery-count[data-mb-auto]");
      if (!want || !this._opts.galleryBadge || !item.gallery.length) {
        chip?.remove();
        return;
      }
      const n = String(this._slideCount(item));
      if (chip) {
        chip.lastChild.textContent = n;
        return;
      }
      media.append(h("span", { class: "mb-gallery-count", attrs: { "data-mb-auto": "", "aria-hidden": "true" }, html: icon("images", 14) }, [h("span", { text: n })]));
    }
    /** aria-label of the media link, unless the page set its own. */
    _decorateLabel(media, item) {
      if (!item.title || media.hasAttribute("aria-label") && !media.hasAttribute("data-mb-label")) return;
      const t = this._opts.i18n;
      let label = format(this._playMode(item) === "inline" ? t.playVideo : t.open, { title: item.title });
      if (item.gallery.length && this._opts.galleryBadge) label += `, ${format(t.gallery, { n: this._slideCount(item) })}`;
      media.setAttribute("aria-label", label);
      media.setAttribute("data-mb-label", "");
    }
    /** Persistent play icon + duration chip on video media (SPEC section 14). */
    _decorateBadge(media, item, on) {
      const play = media.querySelector(":scope > .mb-play[data-mb-auto]");
      const chip = media.querySelector(":scope > .mb-duration[data-mb-auto]");
      const duration = on ? String(item.data.duration ?? "").trim() : "";
      if (!on) {
        play?.remove();
        chip?.remove();
        return;
      }
      if (!play) media.append(h("span", { class: "mb-play", html: icon("play", 24), attrs: { "data-mb-auto": "", "aria-hidden": "true" } }));
      if (duration) {
        if (chip) chip.textContent = duration;
        else media.append(h("span", { class: "mb-duration", text: duration, attrs: { "data-mb-auto": "" } }));
      } else chip?.remove();
    }
    _scanImages(items = this._items) {
      for (const it of items) {
        const img = it.el.querySelector(".mb-media img");
        if (img && img.complete) this._imageDone(img, it);
      }
    }
    _imageDone(img, item) {
      img.closest(".mb-media")?.classList.add("is-loaded");
      if (item && item.ratio == null && img.naturalWidth && img.naturalHeight) {
        item.ratio = img.naturalWidth / img.naturalHeight;
        return true;
      }
      return false;
    }
    _onImage(e) {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      const item = this._byEl.get(img.closest(".mb-item"));
      if (this._imageDone(img, item) && this._visSet.has(item)) this._relayout();
    }
    // ------------------------------------------------------------ query
    _cloneQuery() {
      const q = this._query;
      return {
        filters: Object.fromEntries(Object.entries(q.filters).map(([k, v]) => [k, v.slice()]))
      };
    }
    /** Select or clear a term, as a click on its filter button does. */
    _toggle(group, slug) {
      this._setQuery(toggleTerm(
        this._query,
        group,
        slug
      ));
    }
    _queryFromState(query, state) {
      const dl = this._opts.deepLink;
      if (dl.filter) {
        for (const f of this._opts.filters) query.filters[f.group] = (state.filters[f.group] || []).slice();
      }
      return query;
    }
    _setQuery(next) {
      if (!this._ready) return;
      this._query = next;
      this._loader.reset();
      this._render({ animate: true });
      this._writeHash();
      emit(this, "mb:filter", { query: this._cloneQuery(), count: this._filtered.length });
    }
    // ------------------------------------------------------------ deep link
    _readHash() {
      if (!this.id) return null;
      const state = readState(this.id);
      const dl = this._opts.deepLink;
      return dl.filter && Object.keys(state.filters).length || dl.lightbox && state.item ? state : null;
    }
    _hashState() {
      const dl = this._opts.deepLink;
      const q = this._query;
      const state = { filters: {}, item: null };
      if (dl.filter) {
        for (const [group, sel] of Object.entries(q.filters)) if (sel.length) state.filters[group] = sel.slice();
      }
      if (dl.lightbox && lightboxOwner === this && sharedLightbox?.isOpen && this._lbCurrent) {
        state.item = this._lbCurrent.id;
        if (this._lbN > 0) state.slide = this._lbN + 1;
      }
      return state;
    }
    _writeHash() {
      if (this.id) writeState(this.id, this._hashState(), { replace: true });
    }
    _onHash() {
      if (!this.id || !this._ready) return;
      const state = readState(this.id);
      const mine = this._hashState();
      const same = (a, b) => serializeHash({ [this.id]: a }) === serializeHash({ [this.id]: b });
      if (same(state, mine)) return;
      const dl = this._opts.deepLink;
      const q = this._queryFromState(this._cloneQuery(), state);
      const sig = (query) => JSON.stringify([
        query.filters
      ]);
      if (sig(q) !== sig(this._query)) {
        this._query = q;
        this._loader.reset();
        this._render({ animate: true });
        emit(this, "mb:filter", { query: this._cloneQuery(), count: this._filtered.length });
      }
      if (dl.lightbox) {
        if (state.item) {
          if (this._lbCurrent?.id !== state.item || this._lbN + 1 !== (state.slide || 1) || !(lightboxOwner === this && sharedLightbox?.isOpen)) this._openById(state.item, (state.slide || 1) - 1);
        } else this.closeLightbox(true);
      }
    }
    // ------------------------------------------------------------ rendering
    /**
     * Recompute the visible set and bring the DOM in line: leave/enter states, DOM order, positions, footer, toolbar.
     * @param {{animate?:boolean}} [opts]
     */
    _render({ animate = true } = {}) {
      const o = this._opts;
      const filtered = applyQuery(this._items, this._query, o);
      const visible = this._loader.slice(filtered);
      this._filtered = filtered;
      const prev = this._visSet;
      const visSet = new Set(visible);
      const entering = visible.filter((it) => !prev.has(it));
      const leaving = [...prev].filter((it) => !visSet.has(it));
      this._visible = visible;
      this._visSet = visSet;
      this._lastEntering = entering;
      const reduced = prefersReducedMotion();
      const motion = animate && this._ready;
      for (const it of leaving) this._hide(it, motion && !reduced);
      const fresh = [];
      let step = 0;
      for (const it of entering) {
        const el = it.el;
        const m = this._meta_(it);
        if (m.leaveTimer) {
          clearTimeout(m.leaveTimer);
          m.leaveTimer = 0;
          el.classList.remove("is-leaving");
          continue;
        }
        this._removed.delete(it);
        el.classList.remove("is-hidden");
        el.style.transition = "none";
        fresh.push(it);
        if (motion && o.enter !== "none") {
          el.style.setProperty("--mb-i", String(Math.min(step, MAX_STAGGER_STEPS)));
          el.classList.add("is-entering");
          step += 1;
        }
      }
      if (step) {
        clearTimeout(this._entryTimer);
        this._entryTimer = setTimeout(() => {
          for (const it of this._items) this._clearEntering(it.el);
        }, o.duration + o.stagger * (MAX_STAGGER_STEPS + 1) + 250);
      }
      const moved = this._reorder(visible);
      this._layout({ fresh, moved });
      this._sync(motion);
      return { entering, leaving };
    }
    _clearEntering(el) {
      if (!el.classList.contains("is-entering")) return;
      el.classList.remove("is-entering");
      el.style.removeProperty("--mb-i");
    }
    _hide(it, animate) {
      const el = it.el;
      const m = this._meta_(it);
      clearTimeout(m.leaveTimer);
      m.leaveTimer = 0;
      this._clearEntering(el);
      const finish = () => {
        m.leaveTimer = 0;
        if (this._visSet.has(it)) return;
        el.classList.remove("is-leaving");
        el.classList.add("is-hidden");
        if (this._removed.delete(it)) el.remove();
      };
      if (!animate || el.classList.contains("is-hidden")) {
        finish();
        return;
      }
      el.classList.add("is-leaving");
      m.leaveTimer = setTimeout(finish, this._opts.duration);
    }
    /** Put the visible items into display order inside the grid with as few DOM moves as possible. */
    _reorder(visible) {
      const children = Array.from(this._grid.children);
      const slots = [];
      children.forEach((c, i) => {
        if (this._visSet.has(this._byEl.get(c))) slots.push(i);
      });
      const target = children.slice();
      slots.forEach((pos, k) => {
        target[pos] = visible[k].el;
      });
      const index = new Map(children.map((c, i) => [c, i]));
      const seq = target.map((c) => index.get(c));
      const keep = lisKeep(seq);
      const moved = /* @__PURE__ */ new Set();
      if (keep.size === target.length) return moved;
      let ref = null;
      for (let i = target.length - 1; i >= 0; i -= 1) {
        if (!keep.has(i)) {
          this._grid.insertBefore(target[i], ref);
          moved.add(target[i]);
        }
        ref = target[i];
      }
      return moved;
    }
    // ------------------------------------------------------------ layout
    _onResizeFrame() {
      if (!this._ready) return;
      const width = this.getBoundingClientRect().width;
      if (Math.abs(width - this._lastW) < 0.5 && !this._dirty) return;
      this._grid.classList.remove("is-animated");
      this._layout();
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => {
        if (this._ready) this._grid.classList.add("is-animated");
      }, 160);
    }
    /**
     * One layout pass: resolve breakpoint -> set widths -> batch-read content heights -> computeLayout -> batch-write.
     * @param {{fresh?:object[], moved?:Set<Element>}} [ctx]
     */
    _layout({ fresh = [], moved = /* @__PURE__ */ new Set() } = {}) {
      if (!this._ready && !this._grid) return;
      const o = this._opts;
      const grid = this._grid;
      const elWidth = this.getBoundingClientRect().width;
      const width = grid.getBoundingClientRect().width;
      if (width <= 0) {
        this._dirty = true;
        for (const it of fresh) it.el.style.transition = "";
        return;
      }
      this._dirty = false;
      this._lastW = elWidth;
      const rtl = getComputedStyle(this).direction === "rtl";
      const bp = resolveBreakpoint(o, elWidth);
      const visible = this._visible;
      let overlaid = OVERLAID_SKINS.includes(o.skin);
      let colW = columnWidth(width, bp.columns, bp.gap[1]);
      const measure = !overlaid;
      if (measure) {
        for (const it of visible) {
          const m = this._meta_(it);
          const cols = o.layout === "masonry" ? Math.min(it.span.cols, bp.columns) : 1;
          const w = `${(colW * cols + bp.gap[1] * (cols - 1)).toFixed(2)}px`;
          if (m.w !== w) {
            it.el.style.width = w;
            m.w = w;
          }
          if (m.h) {
            it.el.style.height = "";
            m.h = "";
          }
        }
      }
      let contents = null;
      if (measure) {
        contents = visible.map((it) => {
          const m = this._meta_(it);
          if (m.content === void 0) m.content = it.el.querySelector(":scope > .mb-content");
          const border = it.el.offsetHeight - it.el.clientHeight;
          return (m.content ? m.content.offsetHeight : 0) + border;
        });
      } else if (moved.size || fresh.length) {
        void grid.offsetHeight;
      }
      const result = computeLayout(o.layout, {
        width,
        columns: bp.columns,
        gap: bp.gap,
        aspectRatio: bp.aspectRatio,
        items: visible.map((it, i) => ({ ratio: it.ratio, contentHeight: contents ? contents[i] : 0, span: it.span }))
      });
      const setHeight = overlaid || o.layout !== "masonry";
      visible.forEach((it, i) => {
        const r = result.rects[i];
        const m = this._meta_(it);
        const el = it.el;
        const w = `${r.width}px`;
        let x = `${rtl ? -r.x : r.x}px`;
        const y = `${r.y}px`;
        if (m.w !== w) {
          el.style.width = w;
          m.w = w;
        }
        if (m.x !== x) {
          el.style.setProperty("--mb-x", x);
          m.x = x;
        }
        if (m.y !== y) {
          el.style.setProperty("--mb-y", y);
          m.y = y;
        }
        const hh = setHeight ? `${r.height}px` : "";
        if (m.h !== hh) {
          el.style.height = hh;
          m.h = hh;
        }
        if (m.media === void 0) m.media = el.querySelector(":scope > .mb-media");
        const mh = `${r.mediaHeight}px`;
        if (m.media && m.mh !== mh) {
          m.media.style.setProperty("--mb-media-h", mh);
          m.mh = mh;
        }
      });
      grid.style.height = `${result.height}px`;
      if (fresh.length) {
        void grid.offsetHeight;
        for (const it of fresh) it.el.style.transition = "";
      }
      emit(this, "mb:layout", { height: result.height, columns: bp.columns });
    }
    // ------------------------------------------------------------ UI sync
    _toolbarState() {
      const terms = {};
      const counts = {};
      for (const f of this._opts.filters) {
        terms[f.group] = collectTerms(this._items, f.group);
        counts[f.group] = f.counts ? countTerms(this._items, f.group, this._query, this._opts) : null;
      }
      return { query: this._query, terms, counts };
    }
    _buildToolbar() {
      const o = this._opts;
      this._toolbar?.destroy();
      this._toolbar = null;
      let any = o.filters.length > 0;
      if (!any) return;
      this._toolbar = createToolbar(o, {
        filter: (group, slug) => this._toggle(group, slug)
      });
    }
    _sync() {
      const total = this._filtered.length;
      const q = this._query;
      let narrowed = Object.values(q.filters || {}).some((v) => v && v.length);
      this._loader.render(total, { pending: this._pending, exact: !narrowed });
      this._empty.hidden = total > 0;
      const text = total ? format(this._opts.i18n.showing, { count: this._visible.length, total }) : this._opts.i18n.noResults;
      if (this._status.textContent !== text) this._status.textContent = text;
      this._toolbar?.update(this._toolbarState());
      this._external?.sync(this._query);
      const playing = this._player.current;
      if (playing && !this._visSet.has(playing)) this._player.stop();
      this._syncLightbox();
    }
    _emitLoad() {
      emit(this, "mb:load", { added: this._lastEntering.length, visible: this._visible.length, total: this._filtered.length });
    }
    // ------------------------------------------------------------ lightbox
    _scopeList() {
      return (this._opts.lightbox.scope === "all" ? this._items : this._filtered).filter(lightboxable);
    }
    _onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a.mb-media") : null;
      if (!a || !this._grid.contains(a) || !this._opts.lightbox.enabled) return;
      const item = this._byEl.get(a.closest(".mb-item"));
      if (!item || !lightboxable(item)) return;
      e.preventDefault();
      if (this._playMode(item) === "inline" && this._player.play(item)) return;
      this._openItem(item);
    }
    /** Space on a media link starts an inline video (Enter already clicks the link). */
    _onKey(e) {
      if (e.key !== " " || e.defaultPrevented || e.target?.matches?.("a.mb-media") !== true) return;
      const item = this._byEl.get(e.target.closest(".mb-item"));
      if (!item || !this._opts.lightbox.enabled || this._playMode(item) !== "inline") return;
      e.preventDefault();
      this._player.play(item);
    }
    _openById(id, n = 0) {
      const item = this._items.find((it) => it.id === id);
      if (item && lightboxable(item) && this._opts.lightbox.enabled) this._openItem(item, n);
    }
    _openItem(item, n = 0) {
      let items = this._scopeList();
      if (!items.includes(item)) items = this._items.filter(lightboxable);
      const { entries, index } = buildSlideList(items, { mode: this._opts.lightbox.itemGallery, item, n });
      if (index < 0) return;
      stopActivePlayer();
      const lb = getLightbox(this._opts);
      if (lightboxOwner && lightboxOwner !== this) lightboxOwner._lbDetach(true);
      this._lbDetach(false);
      lightboxOwner = this;
      this._lbEntries = entries;
      this._lbIsolated = this._opts.lightbox.itemGallery === "isolated" && item.gallery.length ? item : null;
      this._lbKey = entries.map((en) => en.slide.id).join("|");
      this._lbCurrent = item;
      this._lbN = entries[index].n;
      const detail = (i) => ({ item: this._lbEntries[i]?.item, index: i, slide: (this._lbEntries[i]?.n ?? 0) + 1 });
      const at = (i) => {
        const en = this._lbEntries[i];
        if (en) {
          this._lbCurrent = en.item;
          this._lbN = en.n;
        }
      };
      this._lbOff = [
        lb.on("open", ({ index: i }) => {
          at(i);
          this._writeHash();
          emit(this, "mb:open", detail(i));
        }),
        lb.on("change", ({ index: i }) => {
          at(i);
          this._writeHash();
          emit(this, "mb:change", detail(i));
        }),
        lb.on("close", () => {
          this._lbDetach(true);
        }),
        lb.on("ready", ({ index: i }) => emit(this, "mb:lightbox-ready", detail(i))),
        lb.on("slideloaded", ({ index: i }) => emit(this, "mb:lightbox-slide-loaded", detail(i))),
        lb.on("slideerror", ({ index: i }) => emit(this, "mb:lightbox-slide-error", detail(i))),
        lb.on("zoom", ({ index: i, scale }) => emit(this, "mb:lightbox-zoom", { ...detail(i), scale })),
        lb.on("beforeclose", (d) => {
          if (!emit(this, "mb:lightbox-before-close", detail(d.index), true)) d.preventDefault();
        })
      ];
      lb.open(entries.map((en) => this._toSlide(en)), index, { getOrigin: (i) => this._origin(i) });
    }
    /** Slide for the lightbox. */
    _toSlide(entry) {
      const slide = { ...entry.slide, item: entry.item };
      return slide;
    }
    _origin(i) {
      const item = this._lbEntries[i]?.item;
      if (!item || !this._visSet.has(item) || item.el.classList.contains("is-leaving")) return null;
      return item.el.querySelector(".mb-media img");
    }
    /** Stop listening to the shared lightbox; optionally announce the close. */
    _lbDetach(announce) {
      for (const off2 of this._lbOff) off2();
      this._lbOff = [];
      if (lightboxOwner === this) lightboxOwner = null;
      const had = this._lbCurrent;
      this._lbCurrent = null;
      this._lbN = 0;
      this._lbIsolated = null;
      this._lbKey = "";
      if (had && announce) {
        this._writeHash();
        emit(this, "mb:close", {});
      }
    }
    _syncLightbox() {
      if (lightboxOwner !== this || !sharedLightbox?.isOpen) return;
      if (this._lbIsolated) return;
      const { entries } = buildSlideList(this._scopeList(), { mode: "inline" });
      const key = entries.map((en) => en.slide.id).join("|");
      if (key === this._lbKey) return;
      this._lbKey = key;
      this._lbEntries = entries;
      sharedLightbox.update(entries.map((en) => this._toSlide(en)));
    }
  };

  // src/index.js
  var injected = true ? "4.0.0" : null;
  var version = injected || "dev";
  if (typeof customElements !== "undefined" && !customElements.get("media-boxes")) {
    customElements.define("media-boxes", MediaBoxesElement);
  }
  return __toCommonJS(index_exports);
})();
