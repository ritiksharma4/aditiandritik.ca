(function () {
  "use strict";
  var W = window.WEDDING, E = W.event;
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (x, a, b) { a = a || 0; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); };
  var ease = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (_) {} }
  };

  /* ================= content from config ================= */
  var params = new URLSearchParams(location.search);
  var TZ = W.timeZone, OFF = W.utcOffset;
  W.events.forEach(function (e) {
    e.startD = new Date(e.date + "T" + e.start + ":00" + OFF);
    e.endD = new Date(e.date + "T" + e.end + ":00" + OFF);
  });
  function fmt(d, o) { o.timeZone = TZ; return new Intl.DateTimeFormat("en-GB", o).format(d); }
  function mapsUrl(e) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(e.mapsQuery || (e.venue + ", " + e.address)); }
  function appleUrl(e) { return "https://maps.apple.com/?q=" + encodeURIComponent(e.mapsQuery || e.venue) + "&address=" + encodeURIComponent(e.address); }
  function ext(a, href) { a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
  function h(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  var PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  var CORNER = '<svg class="corner %" viewBox="0 0 34 34" aria-hidden="true"><g fill="none" stroke="#c08a2c" stroke-width="1"><path d="M2 32 V8 C2 4 4 2 8 2 H32"/><path d="M8 26 C8 14 14 8 26 8"/><circle cx="8" cy="8" r="2.5"/></g></svg>';
  var ICONS = {
    wedding: '<svg class="ev-icon" viewBox="0 0 70 66" aria-hidden="true"><defs><radialGradient id="fl" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f0b040"/><stop offset="1" stop-color="#d86d25" stop-opacity="0"/></radialGradient></defs><circle cx="35" cy="24" r="22" fill="#f3c66a" opacity=".22"/><path class="flame" d="M35 4 C42 16 42 27 35 34 C28 27 28 16 35 4Z" fill="url(#fl)"/><path d="M5 38 C9 56 25 62 35 62 C45 62 61 56 65 38 C53 44 17 44 5 38Z" fill="#a95a37"/><path d="M5 38 C17 44 53 44 65 38" fill="none" stroke="#e6c57f" stroke-width="1.6"/><path d="M20 50 C28 54 42 54 50 50" fill="none" stroke="#e6c57f" stroke-width="1.2" stroke-dasharray="1.5 4"/></svg>',
    engagement: '<svg class="ev-icon" viewBox="0 0 76 70" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d58f"/><stop offset=".5" stop-color="#c08a2c"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient></defs><circle cx="38" cy="30" r="30" fill="#f3c66a" opacity=".18"/><circle cx="29" cy="44" r="15" fill="none" stroke="url(#rg)" stroke-width="4"/><circle cx="47" cy="44" r="15" fill="none" stroke="url(#rg)" stroke-width="4"/><path class="gem" d="M29 22 L33 16 H41 L45 22 L37 31Z" fill="#fbf3e2" stroke="#c08a2c" stroke-width="1.2"/><path d="M29 22 H45 M33 16 L37 31 L41 16" fill="none" stroke="#e6c57f" stroke-width=".9"/></svg>'
  };

  $("n1").textContent = W.couple.two.first;
  $("n2").textContent = W.couple.one.first;
  [["p1", W.couple.two.parents], ["p2", W.couple.one.parents]].forEach(function (pp) {
    var box = $(pp[0]);
    pp[1].forEach(function (nm, i) { h("span", null, (i ? "& " : "") + nm, box); });
  });

  var active = [], slideEls = [], dotEls = [];
  var datesSec = $("dates");

  function gcal(e) {
    var z = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    return "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(W.couple.two.first + " & " + W.couple.one.first + " · " + e.title)
      + "&dates=" + z(e.startD) + "/" + z(e.endD)
      + "&ctz=" + encodeURIComponent(TZ)
      + "&details=" + encodeURIComponent("Celebrating " + W.couple.two.full + " & " + W.couple.one.full + ". Details: " + location.origin + location.pathname)
      + "&location=" + encodeURIComponent(e.venue + ", " + e.address);
  }
  function localNote(e) {
    var lz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!lz || lz === TZ) return "";
    return " (" + new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(e.startD) + " your time)";
  }

  function render(ids) {
    active = W.events.filter(function (e) { return ids.indexOf(e.id) > -1; });
    var two = active.length > 1;
    document.documentElement.classList.toggle("both", two);

    // hero dates (unboxed)
    var dc = $("datecard"); dc.textContent = ""; dc.className = "when" + (two ? "" : " one");
    active.forEach(function (e, i) {
      if (i) { var o = h("div", "orn", null, dc); o.innerHTML = '<i></i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0 L10 6 L16 8 L10 10 L8 16 L6 10 L0 8 L6 6Z" fill="currentColor"/></svg><i></i>'; }
      var col = h("div", "ev", null, dc);
      h("span", "lbl", e.id === "wedding" ? (two ? "Wedding" : "The Wedding") : e.title, col);
      h("span", "day gilt", fmt(e.startD, { day: "numeric" }), col);
      h("span", "mon", fmt(e.startD, { month: two ? "short" : "long", year: "numeric" }), col);
      var tm = h("span", "tm", fmt(e.startD, { weekday: two ? "short" : "long" }) + " · ", col);
      h("b", null, e.timeLabel.replace(" onwards", ""), tm);
    });
    $("deva").textContent = two ? "॥ शुभ सगाई एवं शुभ विवाह ॥" : "॥ शुभ विवाह ॥";
    $("heroSub").textContent = two ? "are getting engaged & married" : "are getting married";
    $("famWord").textContent = two ? "two celebrations" : "one celebration";
    document.title = W.couple.two.first + " & " + W.couple.one.first + (two ? "'s Engagement & Wedding" : "'s Wedding");
    $("pinvite").textContent = "request the pleasure of your company at the " + (two ? "engagement and wedding" : "wedding") + " of their children";

    // dates scene
    var sl = $("slides"), dots = $("dots");
    sl.textContent = ""; dots.textContent = ""; slideEls = []; dotEls = [];
    datesSec.style.setProperty("--n", active.length);
    $("datesEyebrow").textContent = two ? "Save the dates" : "Save the date";
    active.forEach(function (e) {
      var s = h("div", "slide", null, sl);
      var parts = {};
      parts.name = h("p", "sl-name", e.id === "wedding" ? "The Wedding" : "The " + e.title, s);
      parts.date = h("div", "bigdate", null, s);
      parts.l = h("div", "side", fmt(e.startD, { month: "long" }), parts.date);
      parts.num = h("div", "num gilt", fmt(e.startD, { day: "2-digit" }), parts.date);
      parts.r = h("div", "side", fmt(e.startD, { year: "numeric" }), parts.date);
      parts.day = h("p", "sl-day caps", fmt(e.startD, { weekday: "long" }), s);
      parts.time = h("p", "timeline", e.timeLabel, s);
      parts.venue = ext(h("a", "sl-venue", null, s), mapsUrl(e)); parts.venue.setAttribute("aria-label", e.venue + " (open in Google Maps)");
      parts.venue.innerHTML = PIN;
      parts.venue.appendChild(document.createTextNode(e.venue));
      slideEls.push(parts);
      if (two) { var d = h("i", null, null, dots); dotEls.push(h("b", null, null, d)); }
    });

    // cards
    var cards = $("cards"); cards.textContent = ""; cards.className = "cards" + (two ? " two" : "");
    $("celebWord").textContent = two ? "celebrations" : "celebration";
    active.forEach(function (e, i) {
      var c = h("div", "card", null, cards);
      c.setAttribute("data-sc", i % 2 ? "cardR" : "cardL");
      c.innerHTML = ["tl", "tr", "bl", "br"].map(function (k) { return CORNER.replace("%", k); }).join("") + ICONS[e.id];
      var head = h("div", "head", null, c);
      h("p", "eyebrow caps", e.id === "wedding" ? "Join us for the" : "Join us for our", head);
      h("h3", null, e.title, head);
      h("p", "tagline", e.tagline, head);
      head.insertAdjacentHTML("beforeend", '<svg class="flourish in" viewBox="0 0 260 36" aria-hidden="true" style="margin:16px auto 18px;width:190px"><path d="M0 18 H104 M156 18 H260"/><path d="M130 6 L142 18 L130 30 L118 18Z"/><circle cx="110" cy="18" r="2.5"/><circle cx="150" cy="18" r="2.5"/></svg>');
      var d1 = h("div", "detail", null, c);
      d1.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
      var t1 = h("div", null, null, d1);
      h("strong", null, fmt(e.startD, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), t1);
      h("span", null, e.timeLabel + localNote(e), t1);
      var d2 = h("div", "detail", null, c);
      d2.innerHTML = PIN.replace(' aria-hidden="true"', "");
      var t2 = ext(h("a", "venue-link", null, d2), mapsUrl(e));
      h("strong", null, e.venue, t2);
      h("span", null, e.address, t2);
      h("em", null, "Tap for directions →", t2);
      if (W.dressCode) {
        var d3 = h("div", "detail", null, c);
        d3.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 3l3 3 3-3 5 3-2 5-3-1v11H9V10l-3 1-2-5 5-3Z"/></svg>';
        var t3 = h("div", null, null, d3); h("strong", null, "Dress code", t3); h("span", null, W.dressCode, t3);
      }
      var row = h("div", "btn-row", null, c);
      var a1 = h("a", "btn", "Google Calendar", row); a1.href = gcal(e); a1.target = "_blank"; a1.rel = "noopener noreferrer";
      var a2 = h("a", "btn", "Apple / Outlook", row); a2.href = e.ics; a2.setAttribute("download", "Aditi-Ritik-" + e.title.split(" ")[0] + ".ics");
      var row2 = h("div", "btn-row", null, c);
      var a3 = ext(h("a", "btn solid", "Google Maps", row2), mapsUrl(e));
      a3.insertAdjacentHTML("afterbegin", PIN);
      var a4 = ext(h("a", "btn solid", "Apple Maps", row2), appleUrl(e));
      a4.insertAdjacentHTML("afterbegin", PIN);
    });

    buildFlow();
    collectScrub();
    tick();
  }

  function tick() {
    var box = $("countdown"), now = Date.now();
    var next = active.filter(function (e) { return e.startD > now; })[0];
    box.textContent = "";
    if (!next) return;
    var ms = next.startD - now;
    [[Math.floor(ms / 864e5), "days"], [Math.floor(ms / 36e5) % 24, "hours"], [Math.floor(ms / 6e4) % 60, "minutes"]].forEach(function (p) {
      var d = h("div", null, null, box);
      h("b", null, p[0], d); h("span", null, p[1], d);
    });
    if (active.length > 1) h("span", "to caps", "until the " + next.title.toLowerCase(), box).style.cssText = "display:block;width:100%;margin-top:10px;font-size:9.5px;letter-spacing:.3em;color:var(--muted)";
  }
  setInterval(tick, 30000);

  /* ================= illustrations ================= */

  function onion(cx, base, w, h) {
    var x0 = cx - w / 2, x1 = cx + w / 2;
    return "M" + x0 + " " + base +
      " C" + (x0 - w * .06) + " " + (base - h * .42) + " " + (cx - w * .42) + " " + (base - h * .7) + " " + (cx - w * .14) + " " + (base - h * .88) +
      " C" + (cx - w * .05) + " " + (base - h * .94) + " " + cx + " " + (base - h * .97) + " " + cx + " " + (base - h) +
      " C" + cx + " " + (base - h * .97) + " " + (cx + w * .05) + " " + (base - h * .94) + " " + (cx + w * .14) + " " + (base - h * .88) +
      " C" + (cx + w * .42) + " " + (base - h * .7) + " " + (x1 + w * .06) + " " + (base - h * .42) + " " + x1 + " " + base + "Z";
  }
  function archWin(x, y, w, h) {
    var r = w / 2;
    return "M" + x + " " + (y + h) + " V" + (y + r * .9) + " Q" + x + " " + y + " " + (x + r) + " " + (y - r * .35) + " Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r * .9) + " V" + (y + h) + "Z";
  }
  function finial(g, cx, top, s, color) {
    el("path", { d: "M" + cx + " " + top + " V" + (top - 18 * s), stroke: color, "stroke-width": 2 * s }, g);
    el("circle", { cx: cx, cy: top - 6 * s, r: 3.2 * s, fill: color }, g);
    el("circle", { cx: cx, cy: top - 13 * s, r: 2.4 * s, fill: color }, g);
  }

  (function far() {
    var s = $("far");
    el("path", { d: "M0 250 C140 190 260 220 400 200 C560 176 640 236 800 210 C940 186 1060 170 1200 214 V400 H0Z", fill: "#d9a77c", opacity: ".55" }, s);
    var g = el("g", { fill: "#c98d64", opacity: ".55" }, s);
    el("path", { d: "M90 260 V226 H120 V214 H150 V226 H190 V260Z" }, g);
    el("path", { d: onion(135, 214, 30, 26) }, g);
    el("path", { d: "M960 250 V200 H990 V186 H1030 V200 H1070 V250Z" }, g);
    el("path", { d: onion(1010, 186, 40, 34) }, g);
    el("path", { d: "M0 300 C180 250 320 290 480 270 C660 248 780 300 940 280 C1060 266 1130 256 1200 270 V400 H0Z", fill: "#c57f56", opacity: ".55" }, s);
  })();

  (function palace() {
    var s = $("palace");
    var defs = el("defs", {}, s);
    var wg = el("linearGradient", { id: "water", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#c98256" }, wg);
    el("stop", { offset: 1, "stop-color": "#8c4b2e" }, wg);
    var lg = el("radialGradient", { id: "portal", cx: .5, cy: .8, r: .8 }, defs);
    el("stop", { offset: 0, "stop-color": "#ffe1a0" }, lg);
    el("stop", { offset: 1, "stop-color": "#d88a4e" }, lg);
    var mg = el("linearGradient", { id: "fadeM", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": .55 }, mg);
    el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, mg);
    var mask = el("mask", { id: "refl" }, defs);
    el("rect", { x: -2400, y: 430, width: 6000, height: 130, fill: "url(#fadeM)" }, mask);

    var body = "#9b5737", shade = "#87482c", lit = "#f6c57c";
    var pal = el("g", { id: "pal" }, s);
    var b = el("g", { fill: body }, pal);

    el("rect", { x: 120, y: 398, width: 960, height: 32 }, b);
    el("rect", { x: 100, y: 416, width: 1000, height: 14 }, b);

    [[160, 380], [820, 1040]].forEach(function (r) {
      el("rect", { x: r[0], y: 300, width: r[1] - r[0], height: 100 }, b);
      for (var x = r[0]; x < r[1]; x += 20) el("rect", { x: x + 4, y: 292, width: 12, height: 10 }, b);
    });
    [200, 345, 855, 1000].forEach(function (cx) {
      el("rect", { x: cx - 26, y: 286, width: 52, height: 6 }, b);
      el("rect", { x: cx - 22, y: 262, width: 5, height: 26 }, b);
      el("rect", { x: cx + 17, y: 262, width: 5, height: 26 }, b);
      el("rect", { x: cx - 26, y: 256, width: 52, height: 7 }, b);
      el("path", { d: onion(cx, 257, 44, 38) }, b);
      finial(b, cx, 219, .7, body);
    });
    [150, 1050].forEach(function (cx) {
      el("rect", { x: cx - 13, y: 150, width: 26, height: 250 }, b);
      el("rect", { x: cx - 20, y: 300, width: 40, height: 8 }, b);
      el("rect", { x: cx - 20, y: 226, width: 40, height: 8 }, b);
      el("rect", { x: cx - 18, y: 146, width: 36, height: 7 }, b);
      el("path", { d: onion(cx, 147, 34, 34) }, b);
      finial(b, cx, 113, .7, body);
    });

    el("rect", { x: 380, y: 250, width: 440, height: 150 }, b);
    for (var mx = 380; mx < 820; mx += 22) el("rect", { x: mx + 5, y: 242, width: 12, height: 10 }, b);
    el("rect", { x: 470, y: 212, width: 260, height: 40 }, b);
    el("path", { d: onion(600, 214, 250, 176) }, b);
    finial(b, 600, 38, 1.2, body);
    [425, 775].forEach(function (cx) {
      el("rect", { x: cx - 36, y: 226, width: 72, height: 26 }, b);
      el("path", { d: onion(cx, 228, 76, 66) }, b);
      finial(b, cx, 162, .8, body);
    });

    var ribs = el("g", { fill: "none", stroke: "#b8714a", "stroke-width": 1.2, opacity: .45 }, pal);
    el("path", { d: "M600 44 C560 90 540 160 548 214 M600 44 C640 90 660 160 652 214 M600 44 C590 110 588 170 592 214" }, ribs);
    el("path", { d: "M480 232 H720 M392 268 H808" }, ribs);

    var shadeG = el("g", { fill: shade }, pal);
    el("path", { d: "M540 400 V312 Q540 272 600 262 Q660 272 660 312 V400Z" }, shadeG);
    var lights = el("g", {}, pal);
    el("path", { d: "M552 400 V318 Q552 284 600 276 Q648 284 648 318 V400Z", fill: "url(#portal)", class: "lit" }, lights);
    [[404, 300], [452, 300], [700, 300], [748, 300], [404, 350], [452, 350], [700, 350], [748, 350]].forEach(function (p) {
      el("path", { d: archWin(p[0], p[1], 26, 36), fill: lit, class: "lit", opacity: .9 }, lights);
    });
    [178, 212, 246, 280, 314, 348, 838, 872, 906, 940, 974, 1008].forEach(function (x, i) {
      el("path", { d: archWin(x, 330, 14, 22), fill: lit, class: "lit", opacity: i % 3 ? .75 : .95 }, lights);
      el("path", { d: archWin(x, 366, 14, 22), fill: shade }, lights);
    });
    for (var k = 0; k < 8; k++) el("path", { d: archWin(494 + k * 28, 222, 12, 20), fill: k % 2 ? lit : shade, class: k % 2 ? "lit" : "" }, lights);

    el("rect", { x: -2400, y: 430, width: 6000, height: 400, fill: "url(#water)" }, s);
    var r = el("use", { href: "#pal", transform: "translate(0 860) scale(1 -1)", mask: "url(#refl)", opacity: .7 }, s);
    r.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#pal");
    var sh = el("g", { class: "shimmer", stroke: "#ffe3b0", "stroke-width": 2, "stroke-linecap": "round" }, s);
    [[560, 448, 80], [520, 470, 50], [610, 492, 110], [470, 515, 40], [680, 530, 60], [300, 460, 40], [860, 480, 50]].forEach(function (l) {
      el("line", { x1: l[0], y1: l[1], x2: l[0] + l[2], y2: l[1] }, sh);
    });
    var lotus = el("g", { fill: "#6f7d3c", opacity: .8 }, s);
    [[140, 520, 26], [230, 540, 18], [990, 528, 24], [1080, 546, 16]].forEach(function (p) {
      el("ellipse", { cx: p[0], cy: p[1], rx: p[2], ry: p[2] * .28 }, lotus);
    });
    [[148, 512], [996, 520]].forEach(function (p) {
      el("path", { d: "M" + p[0] + " " + p[1] + " c-6 -6 -4 -14 0 -18 c4 4 6 12 0 18z M" + p[0] + " " + p[1] + " c-10 -2 -14 -8 -14 -12 c6 0 12 4 14 12z M" + p[0] + " " + p[1] + " c10 -2 14 -8 14 -12 c-6 0 -12 4 -14 12z", fill: "#e8a98a" }, s);
    });
  })();

  (function birds() {
    var host = $("birds");
    for (var i = 0; i < 5; i++) {
      var b = document.createElement("div");
      b.className = "bird";
      b.style.top = (10 + Math.random() * 70) + "%";
      b.style.animationDuration = (22 + Math.random() * 16) + "s";
      b.style.animationDelay = (-Math.random() * 30) + "s";
      b.style.width = (14 + Math.random() * 10) + "px";
      var s = el("svg", { viewBox: "0 0 24 10" });
      el("path", { d: "M0 6 Q6 0 12 6 Q18 0 24 6", fill: "none", stroke: "#6f3b22", "stroke-width": 1.6, "stroke-linecap": "round" }, s);
      s.querySelector("path");
      b.appendChild(s);
      s.style.animationDelay = (-Math.random()) + "s";
      host.appendChild(b);
    }
  })();

  (function toran() {
    var t = $("toran");
    var defs = el("defs", {}, t);
    [["mgO", "#ffad48", "#c9561a"], ["mgY", "#ffd463", "#d48c18"]].forEach(function (c) {
      var g = el("radialGradient", { id: c[0], cx: ".4", cy: ".35", r: ".75" }, defs);
      el("stop", { offset: "0", "stop-color": c[1] }, g);
      el("stop", { offset: "1", "stop-color": c[2] }, g);
    });
    var bell = el("linearGradient", { id: "brass", x1: 0, x2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#8a5d22" }, bell);
    el("stop", { offset: .45, "stop-color": "#f4dc9c" }, bell);
    el("stop", { offset: 1, "stop-color": "#9b6c2a" }, bell);

    function flower(g, x, y, r, i) {
      var f = i % 2 ? "url(#mgY)" : "url(#mgO)";
      for (var k = 0; k < 9; k++) {
        var a = k / 9 * Math.PI * 2 + i;
        el("circle", { cx: x + Math.cos(a) * r * .62, cy: y + Math.sin(a) * r * .62, r: r * .48, fill: f }, g);
      }
      el("circle", { cx: x, cy: y, r: r * .55, fill: f }, g);
      el("circle", { cx: x, cy: y, r: r * .22, fill: i % 2 ? "#c47a12" : "#a8420f", opacity: .7 }, g);
    }
    function leaf(g, x, y, rot, len) {
      var tr = "translate(" + x + " " + y + ") rotate(" + rot + ")";
      el("path", { d: "M0 0 C7 " + len * .25 + " 7 " + len * .7 + " 0 " + len + " C-7 " + len * .7 + " -7 " + len * .25 + " 0 0Z", fill: "#647236", transform: tr }, g);
      el("path", { d: "M0 2 V" + (len - 3), stroke: "#46521f", "stroke-width": .9, transform: tr }, g);
    }
    var top = el("g", {}, t);
    el("path", { d: "M0 6 H1000", stroke: "#8a5d22", "stroke-width": 2 }, top);
    for (var lx = 8, n = 0; lx < 1000; lx += 26, n++) leaf(top, lx, 6, (n % 2 ? 1 : -1) * 7, 30 + (n % 3) * 4);
    var hooks = [0, 125, 250, 375, 500, 625, 750, 875, 1000];
    for (var h = 0; h < hooks.length - 1; h++) {
      var x0 = hooks[h], x1 = hooks[h + 1], steps = 9;
      for (var i = 0; i <= steps; i++) {
        var u = i / steps, x = x0 + (x1 - x0) * u, y = 12 + 4 * 22 * u * (1 - u);
        flower(top, x, y, 8.5, i + h);
      }
    }
    [125, 250, 375, 625, 750, 875].forEach(function (sx, j) {
      var g = el("g", { class: "strand" }, t);
      g.style.transformOrigin = sx + "px 12px";
      var n = [4, 3, 2, 2, 3, 4][j];
      for (var m = 0; m < n; m++) flower(g, sx, 26 + m * 15, 7, m + j);
      var by = 26 + n * 15;
      el("path", { d: "M" + sx + " " + (by - 6) + " V" + by, stroke: "#8a5d22", "stroke-width": 1.4 }, g);
      el("path", { d: "M" + (sx - 3) + " " + by + " C" + (sx - 4) + " " + (by + 8) + " " + (sx - 9) + " " + (by + 14) + " " + (sx - 10) + " " + (by + 17) + " H" + (sx + 10) + " C" + (sx + 9) + " " + (by + 14) + " " + (sx + 4) + " " + (by + 8) + " " + (sx + 3) + " " + by + "Z", fill: "url(#brass)" }, g);
      el("circle", { cx: sx, cy: by + 19, r: 2.4, fill: "#8a5d22" }, g);
    });
  })();

  (function mandala() {
    var g = $("mandalaG");
    [[8, 22, 70, 18], [16, 80, 140, 20], [24, 150, 205, 15], [32, 215, 255, 10], [48, 262, 292, 6]].forEach(function (r, ri) {
      var ring = el("g", {}, g);
      for (var i = 0; i < r[0]; i++) {
        var a = 360 / r[0] * i, w = r[3];
        el("path", { d: "M0 " + -r[1] + " C" + w + " " + -(r[1] + r[2]) / 2 + " " + w * .6 + " " + (-r[2] + 8) + " 0 " + -r[2] + " C" + -w * .6 + " " + (-r[2] + 8) + " " + -w + " " + -(r[1] + r[2]) / 2 + " 0 " + -r[1] + "Z", transform: "rotate(" + a + ")" }, ring);
        if (ri < 4) el("circle", { cx: 0, cy: -r[2] - 5, r: 1.8, transform: "rotate(" + (a + 180 / r[0]) + ")" }, ring);
        if (ri === 1 || ri === 2) el("path", { d: "M0 " + -(r[1] + 6) + " V" + -(r[2] - 14), transform: "rotate(" + a + ")", opacity: .6 }, ring);
      }
      el("circle", { cx: 0, cy: 0, r: r[2] + 2 }, ring);
    });
    el("circle", { cx: 0, cy: 0, r: 12 }, g);
    el("circle", { cx: 0, cy: 0, r: 4 }, g);
  })();

  var winEl = $("window"), archArt = $("archArt");
  function drawArch() {
    var w = winEl.clientWidth, h = winEl.clientHeight;
    var W2 = w * 1.44, H2 = h * 1.21, ox = w * .22, oy = h * .21;
    archArt.setAttribute("viewBox", "0 0 " + W2 + " " + H2);
    archArt.textContent = "";
    var ry = h * .32, base = oy + ry, bottom = oy + h, cx = ox + w / 2;
    function round(d) {
      return "M" + (ox - d) + " " + bottom + " V" + base + " A" + (w / 2 + d) + " " + (ry + d) + " 0 0 1 " + (ox + w + d) + " " + base + " V" + bottom;
    }
    function pointed(d, lift) {
      var x0 = ox - d, x1 = ox + w + d, tipY = oy - d - lift;
      return "M" + x0 + " " + bottom + " V" + base +
        " C" + x0 + " " + (base - ry * .7) + " " + (cx - w * .3) + " " + (oy - d * .4) + " " + cx + " " + tipY +
        " C" + (cx + w * .3) + " " + (oy - d * .4) + " " + x1 + " " + (base - ry * .7) + " " + x1 + " " + base + " V" + bottom;
    }
    function cusped(d) {
      var pts = [], n = 9, rx = w / 2 + d, rr = ry + d, out = "";
      for (var i = 0; i <= n; i++) {
        var a = Math.PI - Math.PI * i / n;
        pts.push([cx + Math.cos(a) * rx, base - Math.sin(a) * rr]);
      }
      out = "M" + (ox - d) + " " + bottom + " V" + base;
      for (var j = 1; j < pts.length; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        var mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
        var nx = cx - mx, ny = base - my, nl = Math.sqrt(nx * nx + ny * ny) || 1;
        out += " Q" + (mx + nx / nl * 9) + " " + (my + ny / nl * 9) + " " + p1[0] + " " + p1[1];
      }
      return out + " V" + bottom;
    }
    var g = el("g", { fill: "none", "stroke-linecap": "round" }, archArt);
    el("path", { d: cusped(9), stroke: "#c08a2c", "stroke-width": 1.2 }, g);
    el("path", { d: round(20), stroke: "#a95a37", "stroke-width": 1.8 }, g);
    el("path", { d: pointed(32, h * .05), stroke: "#a95a37", "stroke-width": 1 }, g);
    el("path", { d: pointed(44, h * .07), stroke: "#c08a2c", "stroke-width": .9 }, g);
    var fx = ox - 62, fx2 = ox + w + 62, fy = oy - h * .07 - 62;
    el("path", { d: "M" + fx + " " + bottom + " V" + fy + " H" + fx2 + " V" + bottom, stroke: "#a95a37", "stroke-width": 1.2 }, g);
    el("path", { d: "M" + (fx + 8) + " " + bottom + " V" + (fy + 8) + " H" + (fx2 - 8) + " V" + bottom, stroke: "#c08a2c", "stroke-width": .8 }, g);
    [[fx + 34, fy + 40], [fx2 - 34, fy + 40]].forEach(function (p) {
      var rg = el("g", { transform: "translate(" + p[0] + " " + p[1] + ")", stroke: "#a95a37", "stroke-width": 1 }, g);
      el("circle", { r: 14 }, rg); el("circle", { r: 4, fill: "#c08a2c", stroke: "none" }, rg);
      for (var k = 0; k < 8; k++) el("path", { d: "M0 -5 C4 -9 4 -12 0 -14 C-4 -12 -4 -9 0 -5Z", transform: "rotate(" + k * 45 + ")" }, rg);
    });
    var tip = oy - 44 - h * .07;
    var kg = el("g", { stroke: "#a95a37", "stroke-width": 1.3, fill: "#e6cf9f" }, g);
    el("path", { d: "M" + (cx - 12) + " " + (tip - 2) + " C" + (cx - 16) + " " + (tip - 16) + " " + cx + " " + (tip - 20) + " " + cx + " " + (tip - 30) + " C" + cx + " " + (tip - 20) + " " + (cx + 16) + " " + (tip - 16) + " " + (cx + 12) + " " + (tip - 2) + "Z" }, kg);
    el("path", { d: "M" + cx + " " + (tip - 30) + " V" + (tip - 40), fill: "none" }, kg);
    el("circle", { cx: cx, cy: tip - 43, r: 3 }, kg);
  }
  drawArch();

  var palaceSvg = $("palace");
  function fitScenes() {
    var wide = window.innerWidth / window.innerHeight > 1.15;
    palaceSvg.setAttribute("preserveAspectRatio", wide ? "xMidYMax meet" : "xMidYMax slice");
    palaceSvg.style.height = wide ? "44%" : "";
  }
  fitScenes();

  /* lede words */
  var lede = $("lede");
  var words = lede.textContent.trim().split(/\s+/);
  lede.textContent = "";
  words.forEach(function (w, i) {
    var s = document.createElement("span"); s.className = "w"; s.textContent = w;
    lede.appendChild(s);
    if (i < words.length - 1) lede.appendChild(document.createTextNode(" "));
  });
  var wordEls = lede.querySelectorAll(".w");

  /* line-drawing setup */
  function prepDraw(svg) {
    var list = [];
    svg.querySelectorAll("path, circle").forEach(function (p) {
      if (p.closest(".bloom")) return;
      var len = 0;
      try { len = p.getTotalLength(); } catch (_) {}
      if (!len) return;
      p.style.strokeDasharray = len + " " + len;
      p.style.strokeDashoffset = reduce ? 0 : len;
      list.push({ p: p, len: len });
    });
    return list;
  }
  /* ================= mandap ================= */
  var mandapSvg = $("mandap"), mandapWrap = $("mandapWrap");
  var M = (function buildMandap() {
    var s = mandapSvg;
    var defs = el("defs", {}, s);
    function lin(id, stops, x2, y2) {
      var g = el("linearGradient", { id: id, x1: 0, y1: 0, x2: x2 === undefined ? 1 : x2, y2: y2 || 0 }, defs);
      stops.forEach(function (st) { el("stop", { offset: st[0], "stop-color": st[1] }, g); });
    }
    function rad(id, stops) {
      var g = el("radialGradient", { id: id, cx: .5, cy: .5, r: .5 }, defs);
      stops.forEach(function (st) { el("stop", { offset: st[0], "stop-color": st[1], "stop-opacity": st[2] === undefined ? 1 : st[2] }, g); });
    }
    lin("mPil", [[0, "#7e3f22"], [.45, "#c47b4e"], [.6, "#b26a40"], [1, "#7e3f22"]]);
    lin("mDome", [[0, "#cf8150"], [1, "#94502f"]], 0, 1);
    lin("mGold", [[0, "#9b6c2a"], [.5, "#f2d58f"], [1, "#a8772d"]]);
    lin("mCopper", [[0, "#8f4a22"], [.4, "#e09a55"], [1, "#8a4520"]]);
    lin("mStep", [[0, "#e9d3ab"], [1, "#d2b283"]], 0, 1);
    lin("mDrape", [[0, "#f6e2c2"], [1, "#e8c08f"]], 0, 1);
    lin("mBack", [[0, "#f1d3a6"], [1, "#f8e9d0"]], 0, 1);
    rad("mGlow", [[0, "#ffd98a", .9], [1, "#ffb347", 0]]);
    rad("mHalo", [[0, "#fff0cc", .8], [.6, "#f6d39a", .25], [1, "#f6d39a", 0]]);

    var fills = el("g", { opacity: 0 }, s);
    var ink = el("g", { class: "ink" }, s);
    function shape(d, fill, parent, extra) {
      var a = { d: d, fill: fill };
      for (var k in extra || {}) a[k] = extra[k];
      el("path", a, parent || fills);
      el("path", { d: d }, ink);
    }

    var halo = el("circle", { cx: 200, cy: 200, r: 190, fill: "url(#mHalo)", opacity: 0 }, s);
    s.insertBefore(halo, fills);

    // rangoli
    var rang = el("g", { transform: "translate(200 368) scale(1 .24)" }, s);
    s.insertBefore(rang, fills);
    var rIn = el("g", { class: "spin", style: "transform-origin:0 0" }, rang);
    el("circle", { r: 92, fill: "#e9b440" }, rIn);
    for (var i = 0; i < 16; i++) el("ellipse", { cx: 0, cy: -76, rx: 11, ry: 18, fill: i % 2 ? "#d0602a" : "#b8475a", transform: "rotate(" + i * 22.5 + ")" }, rIn);
    el("circle", { r: 58, fill: "#fbf3e2" }, rIn);
    for (var j = 0; j < 12; j++) el("ellipse", { cx: 0, cy: -40, rx: 9, ry: 15, fill: j % 2 ? "#6f7d3c" : "#e8902b", transform: "rotate(" + j * 30 + ")" }, rIn);
    el("circle", { r: 20, fill: "#b8475a" }, rIn);
    el("circle", { r: 8, fill: "#f3c46a" }, rIn);
    rang.style.opacity = 0;

    // back drape / inner wall
    shape("M118 314 V190 C118 160 160 150 200 150 C240 150 282 160 282 190 V314Z", "url(#mBack)");
    // back pillars
    shape("M140 314 V168 H152 V314Z", "#8d4a2b");
    shape("M248 314 V168 H260 V314Z", "#8d4a2b");
    // steps
    shape("M30 352 H370 V340 H30Z", "url(#mStep)");
    shape("M50 340 H350 V327 H50Z", "url(#mStep)");
    shape("M70 327 H330 V314 H70Z", "url(#mStep)");
    var trim = el("g", { stroke: "#c08a2c", "stroke-width": 1, fill: "none", opacity: .7 }, fills);
    el("path", { d: "M34 346 H366 M54 333.5 H346 M74 320.5 H326" , "stroke-dasharray": "2 5" }, trim);

    // front pillars
    [[86, 110], [290, 314]].forEach(function (x) {
      shape("M" + x[0] + " 314 V156 H" + x[1] + " V314Z", "url(#mPil)");
      shape("M" + (x[0] - 6) + " 156 H" + (x[1] + 6) + " V146 H" + (x[0] - 6) + "Z", "url(#mGold)");
      shape("M" + (x[0] - 6) + " 314 H" + (x[1] + 6) + " V302 H" + (x[0] - 6) + "Z", "url(#mGold)");
      [196, 236, 276].forEach(function (y) { el("rect", { x: x[0], y: y, width: x[1] - x[0], height: 4, fill: "url(#mGold)" }, fills); });
    });

    // canopy
    shape("M66 146 H334 V132 H66Z", "#7e3f22");
    shape("M90 132 C90 88 150 62 200 36 C250 62 310 88 310 132Z", "url(#mDome)");
    shape("M60 132 C60 112 72 100 88 96 L90 132Z", "url(#mDome)");
    shape("M340 132 C340 112 328 100 312 96 L310 132Z", "url(#mDome)");
    var ribs = el("g", { stroke: "#f0cf8a", "stroke-width": 1, fill: "none", opacity: .75 }, fills);
    el("path", { d: "M200 40 C176 70 160 100 156 132 M200 40 C224 70 240 100 244 132 M200 40 V132 M118 132 C122 104 150 84 178 66 M282 132 C278 104 250 84 222 66" }, ribs);
    el("path", { d: "M66 139 H334", stroke: "url(#mGold)", "stroke-width": 3 }, fills);
    // finial
    shape("M190 38 C186 28 196 22 200 12 C204 22 214 28 210 38Z", "url(#mGold)");
    el("circle", { cx: 200, cy: 9, r: 3.5, fill: "url(#mGold)" }, fills);
    // valance scallops
    var val = "M68 146";
    for (var x = 68; x < 332; x += 16) val += " q8 16 16 0";
    shape(val + " Z", "#d89a3c");
    var vt = "M68 146";
    for (var x2 = 68; x2 < 332; x2 += 16) vt += " q8 16 16 0";
    el("path", { d: vt, stroke: "#f6dc9a", "stroke-width": 1.2, fill: "none" }, fills);

    // kalash + diya on each side
    [[46, 1], [354, -1]].forEach(function (k) {
      var cx = k[0];
      shape("M" + (cx - 13) + " 340 C" + (cx - 20) + " 324 " + (cx - 15) + " 308 " + cx + " 304 C" + (cx + 15) + " 308 " + (cx + 20) + " 324 " + (cx + 13) + " 340Z", "url(#mCopper)");
      shape("M" + (cx - 6) + " 304 H" + (cx + 6) + " V298 H" + (cx - 6) + "Z", "url(#mGold)");
      var lv = el("g", { fill: "#66763a" }, fills);
      [-50, -25, 0, 25, 50].forEach(function (a) {
        el("path", { d: "M0 0 C5 -6 5 -18 0 -24 C-5 -18 -5 -6 0 0Z", transform: "translate(" + cx + " 298) rotate(" + a + ")" }, lv);
      });
      el("ellipse", { cx: cx, cy: 290, rx: 7, ry: 8, fill: "#7a4a22" }, fills);
      el("path", { d: "M" + (cx - 8) + " 322 H" + (cx + 8), stroke: "#f2d58f", "stroke-width": 1.4 }, fills);
      var dx = cx + 26 * k[1];
      el("path", { d: "M" + (dx - 8) + " 340 C" + (dx - 6) + " 346 " + (dx + 6) + " 346 " + (dx + 8) + " 340Z", fill: "#a95a37" }, fills);
    });

    // drapes
    var drapes = el("g", { opacity: 0 }, s);
    [[1, 72, 98], [-1, 328, 302]].forEach(function (d) {
      var g = el("g", { class: "sway", style: "transform-origin:" + d[1] + "px 146px" }, drapes);
      var a = d[1], tie = d[2], w = 58 * d[0];
      el("path", { d: "M" + a + " 146 C" + (a + w * .1) + " 190 " + (tie - 2 * d[0]) + " 214 " + tie + " 232 C" + (tie + w * .3) + " 210 " + (a + w * .8) + " 176 " + (a + w) + " 146Z", fill: "url(#mDrape)", opacity: .95 }, g);
      el("path", { d: "M" + (a + w * .3) + " 150 C" + (a + w * .32) + " 180 " + (tie + 2 * d[0]) + " 210 " + tie + " 228 M" + (a + w * .6) + " 150 C" + (a + w * .55) + " 180 " + (tie + 6 * d[0]) + " 204 " + tie + " 226", stroke: "#d4a06a", "stroke-width": .9, fill: "none" }, g);
      el("path", { d: "M" + tie + " 232 C" + (tie - 10 * d[0]) + " 262 " + (tie - 16 * d[0]) + " 292 " + (tie - 18 * d[0]) + " 314 H" + (tie + 2 * d[0]) + " C" + (tie + 1 * d[0]) + " 290 " + (tie + 2 * d[0]) + " 260 " + tie + " 232Z", fill: "url(#mDrape)" }, g);
      el("circle", { cx: tie, cy: 232, r: 4, fill: "#c08a2c" }, g);
    });

    // marigold strings
    var strings = [];
    [[124, 7], [146, 9], [168, 6], [232, 6], [254, 9], [276, 7]].forEach(function (st, si) {
      var g = el("g", { opacity: 0 }, s);
      for (var m = 0; m < st[1]; m++) {
        el("circle", { cx: st[0], cy: 158 + m * 9, r: 4, fill: (m + si) % 2 ? "#f2b23a" : "#e2782a" }, g);
        el("circle", { cx: st[0], cy: 158 + m * 9, r: 1.5, fill: "#a8420f", opacity: .6 }, g);
      }
      el("path", { d: "M" + st[0] + " " + (158 + st[1] * 9 - 3) + " l-4 10 h8z", fill: "url(#mGold)" }, g);
      strings.push(g);
    });
    var bell = el("g", { opacity: 0 }, s);
    el("path", { d: "M200 150 V160", stroke: "#9b6c2a", "stroke-width": 1.4 }, bell);
    el("path", { d: "M196 160 C194 170 188 176 186 180 H214 C212 176 206 170 204 160Z", fill: "url(#mGold)" }, bell);
    el("circle", { cx: 200, cy: 183, r: 2.6, fill: "#9b6c2a" }, bell);

    // havan kund + fire
    var kund = el("g", { opacity: 0 }, s);
    el("path", { d: "M172 314 L177 294 H223 L228 314Z", fill: "#9b5737" }, kund);
    el("path", { d: "M176 300 H224 M174 307 H226 M190 294 V300 M210 294 V300 M182 300 V307 M200 300 V307 M218 300 V307", stroke: "#7e3f22", "stroke-width": .8 }, kund);
    el("rect", { x: 170, y: 290, width: 60, height: 5, fill: "url(#mGold)" }, kund);
    var fire = el("g", { opacity: 0, style: "transform-origin:200px 290px" }, s);
    el("circle", { cx: 200, cy: 270, r: 34, fill: "url(#mGlow)", class: "pulse" }, fire);
    el("path", { class: "flick", style: "transform-origin:200px 290px", d: "M200 238 C214 256 218 276 200 290 C182 276 186 256 200 238Z", fill: "#e2702a" }, fire);
    el("path", { class: "flick b", style: "transform-origin:200px 290px", d: "M200 250 C210 264 212 278 200 290 C188 278 190 264 200 250Z", fill: "#f3a53a" }, fire);
    el("path", { class: "flick c", style: "transform-origin:200px 290px", d: "M200 262 C206 271 207 281 200 290 C193 281 194 271 200 262Z", fill: "#ffe7a0" }, fire);
    for (var sp = 0; sp < 6; sp++) {
      el("circle", { class: "spark", cx: 194 + sp * 2.4, cy: 250, r: 1.3, fill: "#ffd27a", style: "animation-delay:" + (-sp * .4) + "s;--sx:" + ((sp - 2.5) * 5) + "px" }, fire);
    }

    var inkEls = [];
    ink.querySelectorAll("path").forEach(function (pth) {
      var len = 0;
      try { len = pth.getTotalLength(); } catch (_) {}
      if (!len) return;
      pth.style.strokeDasharray = len + " " + len;
      pth.style.strokeDashoffset = len;
      inkEls.push({ p: pth, len: len });
    });

    function seg(p, a, b) { return ease(clamp((p - a) / (b - a))); }
    return function update(p) {
      var n = inkEls.length;
      for (var i = 0; i < n; i++) {
        var local = clamp((p / .34) * 1.3 - (i / n) * .3);
        inkEls[i].p.style.strokeDashoffset = (inkEls[i].len * (1 - ease(local))).toFixed(1);
      }
      var f = seg(p, .26, .5);
      fills.setAttribute("opacity", f.toFixed(3));
      ink.setAttribute("opacity", (1 - .75 * f).toFixed(3));
      halo.setAttribute("opacity", seg(p, .3, .6).toFixed(3));
      var dr = seg(p, .45, .64);
      drapes.setAttribute("opacity", dr.toFixed(3));
      drapes.setAttribute("transform", "translate(0 " + ((1 - dr) * -18).toFixed(1) + ")");
      for (var k = 0; k < strings.length; k++) {
        var q = seg(p, .55 + k * .035, .7 + k * .035);
        strings[k].setAttribute("opacity", q.toFixed(3));
        strings[k].setAttribute("transform", "translate(0 " + ((1 - q) * -26).toFixed(1) + ")");
      }
      var bq = seg(p, .62, .76);
      bell.setAttribute("opacity", bq.toFixed(3));
      bell.setAttribute("transform", "translate(0 " + ((1 - bq) * -20).toFixed(1) + ")");
      kund.setAttribute("opacity", seg(p, .4, .6).toFixed(3));
      var fq = seg(p, .72, .9);
      fire.setAttribute("opacity", fq.toFixed(3));
      fire.style.transform = "scale(" + (.3 + .7 * fq).toFixed(3) + ")";
      var rq = seg(p, .7, .95);
      rang.style.opacity = rq.toFixed(3);
      rang.setAttribute("transform", "translate(200 368) scale(" + (.4 + .6 * rq).toFixed(3) + " " + (.24 * (.4 + .6 * rq)).toFixed(3) + ")");
    };
  })();
  (function petalsCss() {
    var cols = ["#e8902b", "#f0b43c", "#c4602f", "#b8475a", "#ecc98e"];
    for (var i = 0; i < 12; i++) {
      var d = document.createElement("span");
      d.className = "fall";
      d.style.left = (5 + Math.random() * 90) + "%";
      d.style.background = cols[i % cols.length];
      d.style.animationDuration = (7 + Math.random() * 6) + "s";
      d.style.animationDelay = (-Math.random() * 12) + "s";
      d.style.transform = "scale(" + (.6 + Math.random() * .6) + ")";
      mandapWrap.appendChild(d);
    }
  })();
  if (reduce) M(1);
  var lotusArt = $("lotusArt"), lotusPaths = prepDraw(lotusArt);
  function drawTo(list, p) {
    var n = list.length;
    for (var i = 0; i < n; i++) {
      var local = clamp(p * 1.35 - (i / n) * .35);
      list[i].p.style.strokeDashoffset = (list[i].len * (1 - ease(local))).toFixed(1);
    }
  }

  /* reveal on enter */
  var rvs = document.querySelectorAll(".rv, .flourish, .mask, .numeral");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    rvs.forEach(function (n) { io.observe(n); });
  } else {
    rvs.forEach(function (n) { n.classList.add("in"); });
  }

  /* ================= petals ================= */
  var cv = $("petals"), cx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
  function sizeCanvas() {
    cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  var cols = ["#e8902b", "#f0b43c", "#c4602f", "#ecc98e", "#b65b33", "#d9784a"];
  var petals = [];
  for (var i = 0; i < 30; i++) petals.push({ x: Math.random(), y: Math.random(), s: 5 + Math.random() * 8, v: .018 + Math.random() * .03, a: Math.random() * 6.28, r: (Math.random() - .5) * 1.8, c: cols[i % cols.length], sw: 12 + Math.random() * 30, d: .6 + Math.random() * .6 });

  /* scroll-scrubbed motion */
  var scrubEls = [];
  function collectScrub() {
    scrubEls = [];
    document.querySelectorAll("[data-sc]").forEach(function (n) {
      scrubEls.push({ n: n, k: n.getAttribute("data-sc"), cur: reduce ? 1 : 0 });
    });
  }
  function scrub(dt) {
    for (var i = 0; i < scrubEls.length; i++) {
      var o = scrubEls[i], r = o.n.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) { if (r.top > vh) o.cur = 0; continue; }
      var t = clamp((vh * .98 - r.top) / (vh * (o.k.indexOf("card") === 0 ? .55 : .38)));
      o.cur += (t - o.cur) * Math.min(1, dt * 7);
      var e = ease(o.cur), drift = ((r.top + r.height / 2) - vh / 2) * -.045;
      var x = 0, y = (1 - e) * 46 + drift, sc = 1, rot = 0;
      if (o.k === "left") x = (1 - e) * -60;
      else if (o.k === "right") x = (1 - e) * 60;
      else if (o.k === "zoom") { sc = .4 + .6 * e; y = drift; rot = (1 - e) * -90; }
      else if (o.k === "cardL" || o.k === "cardR") { var sgn = o.k === "cardL" ? -1 : 1; x = (1 - e) * 70 * sgn; y = (1 - e) * 90; rot = (1 - e) * 5 * sgn; sc = .94 + .06 * e; }
      else if (o.k === "card") { y = (1 - e) * 80; sc = .95 + .05 * e; }
      o.n.style.opacity = e.toFixed(3);
      o.n.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";
    }
  }

  /* pinned save-the-date scene */
  var datesCur = 0;
  function datesScene(dt) {
    var r = datesSec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    var tgt = clamp((vh * .55 - r.top) / (r.height - vh + vh * .55));
    datesCur += (tgt - datesCur) * Math.min(1, dt * 6);
    var p = datesCur, n = slideEls.length;
    mandala.style.transform = "rotate(" + (p * 150).toFixed(2) + "deg) scale(" + (.8 + p * .35).toFixed(4) + ")";
    for (var i = 0; i < n; i++) {
      var seg = p * n - i;                       // 0..1 while this slide owns the stage
      var inP = i === 0 ? ease(clamp(seg / .3 + .15)) : ease(clamp((seg + .38) / .42));
      var outP = i === n - 1 ? 0 : ease(clamp((seg - .6) / .32));
      var s = slideEls[i], vis = inP * (1 - outP);
      var lift = (1 - inP) * 60 - outP * 70;
      s.name.style.opacity = vis.toFixed(3);
      s.name.style.transform = "translateY(" + (lift * 1.2).toFixed(1) + "px)";
      s.num.style.opacity = vis.toFixed(3);
      s.num.style.transform = "translateY(" + (lift * .6).toFixed(1) + "px) scale(" + (1.5 - .5 * inP + outP * .25).toFixed(4) + ")";
      s.l.style.opacity = s.r.style.opacity = vis.toFixed(3);
      s.l.style.transform = "translateX(" + ((1 - inP) * -70 - outP * 40).toFixed(1) + "px)";
      s.r.style.transform = "translateX(" + ((1 - inP) * 70 + outP * 40).toFixed(1) + "px)";
      var late = ease(clamp((inP - .35) / .65)) * (1 - outP);
      s.day.style.opacity = s.time.style.opacity = late.toFixed(3);
      s.day.style.transform = s.time.style.transform = "translateY(" + ((1 - late) * 24 + lift * .4).toFixed(1) + "px)";
      var later = ease(clamp((inP - .6) / .4)) * (1 - outP);
      s.venue.style.opacity = later.toFixed(3);
      s.venue.style.pointerEvents = later > .5 ? "auto" : "none";
      s.venue.style.transform = "translateY(" + ((1 - later) * 20 + lift * .3).toFixed(1) + "px) scale(" + (.92 + .08 * later).toFixed(3) + ")";
      if (dotEls[i]) dotEls[i].style.transform = "scaleX(" + clamp(seg).toFixed(3) + ")";
    }
    if (n > 1) $("datesTint").style.opacity = clamp(p * n - .6).toFixed(3);
  }

  /* ================= page frame (after the hero) ================= */
  var deco = $("deco");
  function drawDeco() {
    var w = window.innerWidth, H = window.innerHeight, s = deco;
    while (s.firstChild) s.removeChild(s.firstChild);
    s.setAttribute("viewBox", "0 0 " + w + " " + H);
    var k = Math.min(1, w / 520), top = 104 * k + 18, m = 9;
    var defs = el("defs", {}, s);
    var fg = el("linearGradient", { id: "dfade", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#efe3cf", "stop-opacity": .98 }, fg);
    el("stop", { offset: 1, "stop-color": "#f3eadb", "stop-opacity": .92 }, fg);
    var bg = el("linearGradient", { id: "dfadeB", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#f3eadb", "stop-opacity": 0 }, bg);
    el("stop", { offset: 1, "stop-color": "#f1e5d1", "stop-opacity": .95 }, bg);
    function arch(off) {
      var y = function (v) { return v * k + off; }, c = w / 2;
      var L = "M" + (m + off * .6) + " " + (top + off) +
        " C" + (m + off * .6) + " " + y(70) + " " + (w * .09) + " " + y(58) + " " + (w * .19) + " " + y(60) +
        " C" + (w * .23) + " " + y(42) + " " + (w * .31) + " " + y(34) + " " + (w * .36) + " " + y(40) +
        " C" + (w * .42) + " " + y(40) + " " + (c - 18 * k) + " " + y(24) + " " + c + " " + y(4);
      var R = " C" + (c + 18 * k) + " " + y(24) + " " + (w * .58) + " " + y(40) + " " + (w * .64) + " " + y(40) +
        " C" + (w * .69) + " " + y(34) + " " + (w * .77) + " " + y(42) + " " + (w * .81) + " " + y(60) +
        " C" + (w * .91) + " " + y(58) + " " + (w - m - off * .6) + " " + y(70) + " " + (w - m - off * .6) + " " + (top + off);
      return L + R;
    }
    // paper above the arch so content scrolls beneath it
    el("path", { d: arch(0) + " L" + (w - m) + " 0 H" + m + " Z M0 0 H" + m + " V" + (top + 40) + " H0Z M" + w + " 0 H" + (w - m) + " V" + (top + 40) + " H" + w + "Z", fill: "url(#dfade)" }, s);
    el("path", { d: arch(0), fill: "none", stroke: "#b8862f", "stroke-width": 1.4 }, s);
    el("path", { d: arch(7), fill: "none", stroke: "#a95a37", "stroke-width": .8, opacity: .6 }, s);
    // side rules
    var bot = H - 70 * k;
    el("path", { d: "M" + m + " " + top + " V" + bot + " M" + (w - m) + " " + top + " V" + bot, stroke: "#b8862f", "stroke-width": 1.2, fill: "none" }, s);
    el("path", { d: "M" + (m + 4.2) + " " + (top + 7) + " V" + bot + " M" + (w - m - 4.2) + " " + (top + 7) + " V" + bot, stroke: "#a95a37", "stroke-width": .7, fill: "none", opacity: .55 }, s);
    // apex lotus
    var lo = el("g", { transform: "translate(" + w / 2 + " " + (4 * k + 2) + ") scale(" + (.55 + .3 * k) + ")" }, s);
    el("path", { d: "M0 -2 C-5 6 -5 14 0 20 C5 14 5 6 0 -2Z", fill: "#c4602f" }, lo);
    el("path", { d: "M-2 20 C-12 16 -16 8 -16 2 C-8 4 -3 12 -2 20Z M2 20 C12 16 16 8 16 2 C8 4 3 12 2 20Z", fill: "#e08a3a" }, lo);
    // corner sprigs
    [1, -1].forEach(function (dir) {
      var g = el("g", { transform: "translate(" + (dir > 0 ? 0 : w) + " 0) scale(" + (dir * (.7 + .3 * k)) + " " + (.7 + .3 * k) + ")" }, s);
      el("path", { d: "M4 4 C30 18 52 30 70 56 C80 70 96 76 118 74", fill: "none", stroke: "#6f7d3c", "stroke-width": 1.4 }, g);
      [[18, 12, 30], [34, 22, 60], [50, 36, 20], [64, 50, 70], [86, 68, 40], [104, 74, 100]].forEach(function (l, i) {
        el("path", { d: "M0 0 C5 -5 14 -6 20 -1 C14 4 5 4 0 0Z", fill: i % 2 ? "#7d8a46" : "#66763a", transform: "translate(" + l[0] + " " + l[1] + ") rotate(" + l[2] + ")" }, g);
      });
      [[40, 26, 7, "#e2782a"], [74, 60, 6, "#f0b43c"], [22, 10, 5, "#c4602f"]].forEach(function (f) {
        for (var a = 0; a < 8; a++) el("ellipse", { cx: f[0] + Math.cos(a * .785) * f[2] * .55, cy: f[1] + Math.sin(a * .785) * f[2] * .55, rx: f[2] * .5, ry: f[2] * .32, fill: f[3], transform: "rotate(" + a * 45 + " " + (f[0] + Math.cos(a * .785) * f[2] * .55) + " " + (f[1] + Math.sin(a * .785) * f[2] * .55) + ")" }, g);
        el("circle", { cx: f[0], cy: f[1], r: f[2] * .35, fill: "#a8420f" }, g);
      });
    });
    // bottom fade + pavilions
    el("rect", { x: 0, y: H - 60, width: w, height: 60, fill: "url(#dfadeB)" }, s);
    [1, -1].forEach(function (dir) {
      var sc = .62 + .38 * k;
      var g = el("g", { transform: "translate(" + (dir > 0 ? 2 : w - 2) + " " + H + ") scale(" + dir * sc + " " + sc + ")" }, s);
      var stone = "#e3c99c", edge = "#b98a55", shade = "#d2b182";
      el("path", { d: "M0 0 V-10 H78 V0Z", fill: shade }, g);
      el("path", { d: "M6 -10 V-14 H72 V-10Z", fill: stone, stroke: edge, "stroke-width": .8 }, g);
      el("path", { d: "M12 -14 V-62 H66 V-14Z", fill: stone, stroke: edge, "stroke-width": .8 }, g);
      el("path", { d: "M22 -14 V-46 C22 -54 30 -58 39 -60 C48 -58 56 -54 56 -46 V-14Z", fill: "#c9a06c", opacity: .55 }, g);
      el("path", { d: "M18 -14 V-60 M60 -14 V-60", stroke: edge, "stroke-width": 1 }, g);
      el("path", { d: "M4 -62 H74 L70 -70 H8Z", fill: stone, stroke: edge, "stroke-width": .8 }, g);
      el("path", { d: "M14 -70 C12 -92 28 -104 39 -110 C50 -104 66 -92 64 -70Z", fill: stone, stroke: edge, "stroke-width": .8 }, g);
      el("path", { d: "M39 -110 V-122", stroke: "#b8862f", "stroke-width": 1.6 }, g);
      el("circle", { cx: 39, cy: -116, r: 2.4, fill: "#b8862f" }, g);
      el("path", { d: "M26 -72 C26 -86 32 -96 39 -102 M52 -72 C52 -86 46 -96 39 -102", stroke: edge, "stroke-width": .6, fill: "none", opacity: .7 }, g);
      var lv = el("g", {}, g);
      [[70, -4, -30], [82, -12, -60], [92, -6, -15], [100, -18, -70], [64, -16, -110], [108, -4, -20]].forEach(function (l, i) {
        el("path", { d: "M0 0 C6 -6 18 -7 26 -1 C18 5 6 5 0 0Z", fill: i % 2 ? "#7d8a46" : "#5f6e34", transform: "translate(" + l[0] + " " + l[1] + ") rotate(" + l[2] + ")" }, lv);
      });
      el("circle", { cx: 88, cy: -16, r: 4, fill: "#f0b43c" }, lv);
      el("circle", { cx: 98, cy: -26, r: 3.2, fill: "#e2782a" }, lv);
    });
  }
  drawDeco();

  /* ================= scroll engine ================= */
  var hero = $("hero"), frame = $("frame"), doorL = $("doorL"), doorR = $("doorR"), names = $("names"),
      hint = $("hint"), sun = $("sun"), palace = $("palace"), far = $("far"), toran = $("toran"),
      mandala = $("mandala"), prog = $("progress");
  var vh = window.innerHeight, target = 0, cur = reduce ? 1 : 0, mandapCur = 0, lotusCur = 0, last = performance.now();

  function sectionProgress(node, startFrac, span) {
    var r = node.getBoundingClientRect();
    return clamp((vh * startFrac - r.top) / (r.height * span + 1));
  }

  function frameLoop(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    vh = window.innerHeight;
    var sy = window.scrollY || window.pageYOffset;
    var docH = document.documentElement.scrollHeight - vh;
    prog.style.transform = "scaleX(" + (docH > 0 ? sy / docH : 0).toFixed(4) + ")";

    var hr = hero.getBoundingClientRect();
    target = reduce ? 1 : clamp(-hr.top / Math.max(1, hr.height - vh));
    cur += (target - cur) * Math.min(1, dt * 7);
    if (Math.abs(target - cur) < .0005) cur = target;
    var p = cur;
    var heroVisible = hr.bottom > 0;
    var dv = clamp((vh * .55 - hr.bottom) / (vh * .35));
    if (dv !== deco._v) { deco.style.opacity = dv.toFixed(3); deco.style.visibility = dv > 0 ? "visible" : "hidden"; deco._v = dv; }

    if (heroVisible) {
      var open = ease(clamp(p / .42));
      var zoomP = ease(clamp((p - .38) / .47));
      var nameP = ease(clamp((p - .22) / .38));
      doorL.style.transform = "rotateY(" + (-110 * open).toFixed(2) + "deg)";
      doorR.style.transform = "rotateY(" + (110 * open).toFixed(2) + "deg)";
      frame.style.transform = "scale(" + (1 + zoomP * 2.6).toFixed(4) + ")";
      frame.style.opacity = (1 - clamp((p - .66) / .22)).toFixed(3);
      toran.style.transform = "translateX(-50%) translateY(" + (-zoomP * 180).toFixed(1) + "px)";
      toran.style.opacity = (1 - zoomP).toFixed(3);
      hint.style.opacity = (1 - clamp(p / .06)).toFixed(3);
      names.style.opacity = nameP.toFixed(3);
      names.style.transform = "translateY(" + ((1 - nameP) * 40 - zoomP * 24).toFixed(1) + "px) scale(" + (.62 + .38 * zoomP).toFixed(4) + ")";
      sun.style.transform = "translateY(" + (p * 16).toFixed(2) + "vh) scale(" + (1 + p * .15).toFixed(3) + ")";
      palace.style.transform = "translateY(" + (p * -5).toFixed(2) + "vh) scale(" + (1 + zoomP * .05).toFixed(4) + ")";
      far.style.transform = "translateY(" + (p * -1.5).toFixed(2) + "vh)";

      var w = cv.clientWidth, h = cv.clientHeight;
      cx.clearRect(0, 0, w, h);
      if (p > .12 && !reduce) {
        cx.globalAlpha = Math.min(1, (p - .12) / .2) * (1 - clamp((p - .9) / .1));
        for (var k = 0; k < petals.length; k++) {
          var pt = petals[k];
          pt.y += pt.v * dt * 5 * pt.d; if (pt.y > 1.05) { pt.y = -.05; pt.x = Math.random(); }
          pt.a += pt.r * dt;
          var x = pt.x * w + Math.sin(pt.a * 1.3) * pt.sw, y = pt.y * h, s = pt.s * pt.d;
          cx.save(); cx.translate(x, y); cx.rotate(pt.a); cx.scale(1, .45 + .55 * Math.abs(Math.sin(pt.a * 2)));
          cx.fillStyle = pt.c; cx.beginPath();
          cx.moveTo(0, -s); cx.bezierCurveTo(s * .9, -s * .5, s * .6, s * .7, 0, s); cx.bezierCurveTo(-s * .6, s * .7, -s * .9, -s * .5, 0, -s);
          cx.fill(); cx.restore();
        }
        cx.globalAlpha = 1;
      }
    }

    if (!reduce) {
      var lr = lede.getBoundingClientRect();
      if (lr.top < vh && lr.bottom > 0) {
        var lp = clamp((vh * .85 - lr.top) / (lr.height + vh * .3));
        var on = Math.round(lp * wordEls.length);
        for (var wi = 0; wi < wordEls.length; wi++) wordEls[wi].classList.toggle("on", wi < on);
        lotusCur += (clamp((vh * .95 - lotusArt.getBoundingClientRect().top) / (vh * .4)) - lotusCur) * Math.min(1, dt * 6);
        drawTo(lotusPaths, lotusCur);
      }
      var mr = mandapWrap.getBoundingClientRect();
      if (mr.top < vh && mr.bottom > 0) {
        var mt = clamp((vh * .92 - mr.top) / (mr.height * .95 + vh * .2));
        mandapCur += (mt - mandapCur) * Math.min(1, dt * 4);
        M(mandapCur);
        mandapWrap.classList.toggle("live", mandapCur > .7);
      }
      datesScene(dt);
      scrub(dt);
    }
    requestAnimationFrame(frameLoop);
  }
  window.addEventListener("resize", function () { sizeCanvas(); drawArch(); fitScenes(); drawDeco(); });
  sizeCanvas();
  requestAnimationFrame(frameLoop);

  function openDoors() {
    var y = hero.offsetTop + (hero.offsetHeight - vh) * .6;
    window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }
  winEl.addEventListener("click", openDoors);
  winEl.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDoors(); } });

  /* ================= music ================= */
  var audio = $("audio"), btn = $("music"), wantMusic = store.get("music") !== "off", playing = false, fadeTimer = null;
  audio.volume = 0;
  function fadeTo(v, ms, done) {
    clearInterval(fadeTimer);
    var from = audio.volume, t0 = performance.now();
    fadeTimer = setInterval(function () {
      var k = clamp((performance.now() - t0) / ms);
      audio.volume = clamp(from + (v - from) * k);
      if (k >= 1) { clearInterval(fadeTimer); if (done) done(); }
    }, 40);
  }
  function setUI() {
    btn.classList.toggle("on", playing);
    btn.setAttribute("aria-pressed", playing ? "true" : "false");
    btn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  }
  function play() {
    if (playing) return;
    if (audio.preload === "none") { audio.preload = "auto"; audio.load(); }
    var pr = audio.play();
    playing = true; setUI(); btn.classList.remove("ask");
    fadeTo(.55, 2500);
    if (pr && pr.catch) pr.catch(function () { playing = false; setUI(); });
  }
  function pause() {
    if (!playing) return;
    playing = false; setUI();
    fadeTo(0, 600, function () { audio.pause(); });
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (playing) { pause(); wantMusic = false; store.set("music", "off"); }
    else { wantMusic = true; store.set("music", "on"); play(); }
  });
  function firstGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest("#music")) return;
    window.removeEventListener("pointerdown", firstGesture, true);
    window.removeEventListener("keydown", firstGesture, true);
    if (wantMusic) play();
  }
  window.addEventListener("pointerdown", firstGesture, true);
  window.addEventListener("keydown", firstGesture, true);
  setTimeout(function () { if (!playing) btn.classList.add("ask"); }, 2200);
  setTimeout(function () { btn.classList.remove("ask"); }, 9000);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && playing) { audio.pause(); }
    else if (!document.hidden && playing) { audio.play().catch(function () {}); }
  });

  /* ================= RSVP (step flow) ================= */
  var code = (params.get("g") || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(code)) code = "";
  var ekey = (params.get("e") || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(ekey)) ekey = "";
  var api = W.scriptUrl;
  var maxParty = 10, guest = null, attend = "", picked = {}, counts = {}, stepIdx = 0, startedAt = Date.now();
  var form = $("form"), nextBtn = $("next"), backBtn = $("back"), st = $("status");

  function route() {
    var r = ["attend"];
    if (attend === "yes") {
      if (active.length > 1) r.push("which");
      r.push("count");
    }
    r.push("details", "note");
    return r;
  }
  function chosen() { return active.filter(function (e) { return attend === "yes" && (active.length === 1 || picked[e.id]); }); }

  function buildFlow() {
    active.forEach(function (e) {
      if (!(e.id in picked)) picked[e.id] = true;
      if (!counts[e.id]) counts[e.id] = Math.min(maxParty, 2);
    });
    var pk = $("picks"); pk.textContent = "";
    active.forEach(function (e) {
      var lb = h("label", "pick", null, pk);
      var inp = h("input", null, null, lb); inp.type = "checkbox"; inp.checked = !!picked[e.id];
      h("span", "box", null, lb);
      var t = h("span", null, null, lb);
      h("b", null, e.title, t);
      h("small", null, fmt(e.startD, { weekday: "short", day: "numeric", month: "short" }) + " · " + e.timeLabel + " · " + e.venue.split(",")[0], t);
      inp.onchange = function () { picked[e.id] = inp.checked; validate(); };
    });
    showStep(Math.min(stepIdx, route().length - 1), true);
  }

  function buildCounts() {
    var box = $("counts"); box.textContent = "";
    chosen().forEach(function (e) {
      var row = h("div", "cntrow", null, box);
      var t = h("div", null, null, row);
      h("b", null, e.title, t);
      h("small", null, fmt(e.startD, { day: "numeric", month: "short" }), t);
      var sp = h("div", "stepper lg", null, row);
      var minus = h("button", null, "−", sp); minus.type = "button"; minus.setAttribute("aria-label", "Fewer guests for " + e.title);
      var out = h("output", null, null, sp); out.setAttribute("aria-live", "polite");
      var plus = h("button", null, "+", sp); plus.type = "button"; plus.setAttribute("aria-label", "More guests for " + e.title);
      function set(n) {
        counts[e.id] = Math.max(1, Math.min(maxParty, n));
        out.textContent = counts[e.id]; minus.disabled = counts[e.id] <= 1; plus.disabled = counts[e.id] >= maxParty;
      }
      minus.onclick = function () { set(counts[e.id] - 1); };
      plus.onclick = function () { set(counts[e.id] + 1); };
      set(counts[e.id]);
    });
  }

  function showStep(i, quiet, dir) {
    var r = route();
    stepIdx = Math.max(0, Math.min(r.length - 1, i));
    var name = r[stepIdx];
    form.querySelectorAll(".step").forEach(function (s) {
      var on = s.getAttribute("data-step") === name;
      if (on && s.hidden) { s.classList.toggle("back", dir < 0); s.style.animation = "none"; void s.offsetWidth; s.style.animation = ""; }
      s.hidden = !on;
    });
    if (name === "count") buildCounts();
    var dots = $("stepDots"); dots.textContent = "";
    r.forEach(function (_, k) { h("i", k === stepIdx ? "on" : k < stepIdx ? "done" : null, null, dots); });
    form.querySelector(".nav").classList.toggle("solo", stepIdx === 0);
    nextBtn.textContent = stepIdx === r.length - 1 ? "Send RSVP" : "Continue";
    st.className = "status"; st.textContent = "";
    validate();
    if (!quiet) {
      var top = $("flowCard").getBoundingClientRect().top;
      if (top < 0 || top > vh * .5) window.scrollTo({ top: window.scrollY + top - 70, behavior: reduce ? "auto" : "smooth" });
      var f = form.querySelector('.step:not([hidden]) input:not([type=radio]):not([type=checkbox]), .step:not([hidden]) textarea');
      if (f && !("ontouchstart" in window)) f.focus({ preventScroll: true });
    }
  }

  function validate() {
    var name = route()[stepIdx], ok = true;
    if (name === "attend") ok = !!attend;
    else if (name === "which") ok = active.some(function (e) { return picked[e.id]; });
    else if (name === "details") ok = $("fname").value.trim().replace(/[^\p{L}]/gu, "").length >= 2;
    nextBtn.disabled = !ok;
    return ok;
  }
  form.querySelectorAll("input[name=attend]").forEach(function (r) {
    r.onchange = function () { attend = r.value; validate(); };
  });
  $("fname").addEventListener("input", function () { this.classList.remove("bad"); validate(); });
  ["phone", "email"].forEach(function (id) { $(id).addEventListener("input", function () { this.classList.remove("bad"); }); });
  backBtn.onclick = function () { showStep(stepIdx - 1, false, -1); };

  function checkDetails() {
    var ph = $("phone").value.trim(), em = $("email").value.trim(), d = ph.replace(/\D/g, "");
    if (ph && (d.length < 7 || d.length > 15)) { $("phone").classList.add("bad"); return "Please check the WhatsApp number (include the country code, e.g. +91)."; }
    if (em && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(em)) { $("email").classList.add("bad"); return "Please check the email address."; }
    return "";
  }

  var errors = {
    "too many": "You've updated your RSVP several times in the last hour. Please try again a little later.",
    "busy": "Lots of replies coming in right now. Please try again in a minute.",
    "unknown invite": "We couldn't find your invitation. Please use the link we sent you.",
    "name": "Please enter your full name.",
    "phone": "Please check the WhatsApp number.",
    "email": "Please check the email address."
  };

  form.onsubmit = function (ev) {
    ev.preventDefault();
    if (!validate()) return;
    var r = route(), name = r[stepIdx];
    if (name === "details") { var m = checkDetails(); if (m) { st.className = "status err"; st.textContent = m; return; } }
    if (stepIdx < r.length - 1) { showStep(stepIdx + 1, false, 1); return; }
    send();
  };

  function payload() {
    var c = chosen().map(function (e) { return e.id; });
    var p = {
      code: code, key: ekey,
      name: $("fname").value.trim().slice(0, 80),
      phone: $("phone").value.trim().slice(0, 20),
      email: $("email").value.trim().slice(0, 120),
      note: $("note").value.trim().slice(0, 500),
      hp: $("hp").value, t: Date.now() - startedAt
    };
    active.forEach(function (e) {
      var yes = c.indexOf(e.id) > -1;
      p[e.id] = { rsvp: yes ? "yes" : "no", count: yes ? counts[e.id] : 0 };
    });
    return p;
  }

  function rid() {
    var b = new Uint8Array(12), s = "", c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    (window.crypto || window.msCrypto).getRandomValues(b);
    for (var i = 0; i < b.length; i++) s += c[b[i] % c.length];
    return s;
  }

  // One submission id per Send tap, reused across retries so the server never stores it twice.
  function post(p, attempt) {
    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = ctl && setTimeout(function () { ctl.abort(); }, 45000);
    return fetch(api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p), credentials: "omit", referrerPolicy: "no-referrer", signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        if (j && j.ok) return j;
        if (j && j.error && j.error !== "busy" && j.error !== "server") { var e = new Error(errors[j.error] || ""); e.final = true; throw e; }
        throw new Error("retry");
      }, function () { clearTimeout(timer); throw new Error("retry"); })
      .catch(function (er) {
        if (er.final || attempt >= 9) throw er.final ? er : new Error("");
        if (attempt >= 1) st.textContent = "Lots of guests are replying right now — still sending…";
        var wait = Math.min(15000, 1200 * Math.pow(1.8, attempt)) * (0.6 + Math.random() * 0.8);
        return new Promise(function (res) { setTimeout(res, wait); }).then(function () { return post(p, attempt + 1); });
      });
  }

  var PENDING = "rsvp-pending:" + location.search;
  function markSaved(p) {
    store.del(PENDING);
    store.set("rsvp:" + location.search, JSON.stringify({ name: p.name, events: active.map(function (e) { return [e.id, p[e.id].rsvp, p[e.id].count]; }) }));
  }

  function send() {
    var p = payload();
    if (!api) { showThanks(p, false); return; }
    p.rid = rid();
    nextBtn.disabled = true; backBtn.disabled = true; st.className = "status"; st.textContent = "Sending…";
    post(p, 0)
      .then(function () {
        nextBtn.disabled = false; backBtn.disabled = false;
        st.textContent = "";
        markSaved(p);
        showThanks(p, false);
      })
      .catch(function (er) {
        nextBtn.disabled = false; backBtn.disabled = false;
        st.className = "status err";
        if (er && er.final) { st.textContent = er.message || "Something looks off. Please check your details."; return; }
        // Keep the reply on this phone and send it automatically the next time the invite is opened.
        store.set(PENDING, JSON.stringify(p));
        st.textContent = "We couldn't reach our guest list just now. Your reply is saved on this phone and will be sent automatically next time you open this invite — or tap Send RSVP to try again.";
      });
  }

  function showThanks(p, returning) {
    form.hidden = true; $("stepDots").hidden = true;
    $("thanks").hidden = false;
    var yes = active.filter(function (e) { return p[e.id] && p[e.id].rsvp === "yes"; });
    $("thanksBig").textContent = yes.length ? "See you there!" : "You'll be missed";
    var m = $("thanksMsg"); m.textContent = "";
    h("p", null, (returning ? "Welcome back" : "Thank you") + (p.name ? ", " + p.name.split(/\s+/)[0] : "") + "! " + (returning ? "Here's your reply:" : "Your reply is with us."), m);
    var ul = h("ul", "sum", null, m);
    active.forEach(function (e) {
      var a = p[e.id]; if (!a) return;
      var li = h("li", null, null, ul);
      h("b", null, e.title + ": ", li);
      li.appendChild(document.createTextNode(a.rsvp === "yes" ? "attending, " + a.count + (a.count > 1 ? " guests" : " guest") : "can't make it"));
    });
    if (yes.length && !returning) h("p", null, "Don't forget to add the date" + (yes.length > 1 ? "s" : "") + " to your calendar above.", m);
  }
  $("edit").onclick = function () {
    $("thanks").hidden = true; form.hidden = false; $("stepDots").hidden = false;
    startedAt = Date.now() - 5000;
    showStep(0, false, -1);
  };

  function applyGuest(g) {
    guest = g;
    maxParty = Math.max(1, Math.min(20, Number(g.party) || 1));
    $("greet").hidden = false;
    $("greet").textContent = "Dear " + g.name + ",";
    if (g.name && !$("fname").value) $("fname").value = g.name;
    if (g.phone && !$("phone").value) $("phone").value = g.phone;
    if (g.email && !$("email").value) $("email").value = g.email;
    if (g.note) $("note").value = g.note;
    var ids = Array.isArray(g.events) && g.events.length ? g.events : ["wedding"];
    var prev = {}, any = false;
    ids.forEach(function (id) {
      var r = g[id];
      if (r) { any = true; prev[id] = { rsvp: r.rsvp, count: r.count }; if (r.rsvp === "yes") counts[id] = r.count; picked[id] = r.rsvp === "yes"; }
    });
    if (any) attend = ids.some(function (id) { return prev[id] && prev[id].rsvp === "yes"; }) ? "yes" : "no";
    $("att-" + (attend || "yes")).checked = !!attend;
    render(ids);
    if (any) { prev.name = g.name; showThanks(prev, true); }
  }

  render(ekey ? ["engagement", "wedding"] : ["wedding"]);

  if (api) {
    // nudge the sheet writer so any reply still queued on the server is written promptly
    fetch(api + "?drain=1", { credentials: "omit", referrerPolicy: "no-referrer" }).catch(function () {});
    try {
      var pend = JSON.parse(store.get(PENDING) || "null");
      if (pend && pend.rid) post(pend, 0).then(function () { markSaved(pend); if (!form.hidden) showThanks(pend, false); }, function () {});
    } catch (_) {}
  }
  if (!api) {
    $("previewNote").hidden = false;
  } else if (code) {
    st.textContent = "Finding your invitation…";
    fetch(api + "?code=" + encodeURIComponent(code), { credentials: "omit", referrerPolicy: "no-referrer" })
      .then(function (r) { return r.json(); })
      .then(function (j) { st.textContent = ""; if (j && j.ok && j.guest) applyGuest(j.guest); })
      .catch(function () { st.textContent = ""; });
  } else {
    try {
      var saved = JSON.parse(store.get("rsvp:" + location.search) || "null");
      if (saved && saved.events) {
        var pv = { name: saved.name };
        saved.events.forEach(function (x) { pv[x[0]] = { rsvp: x[1], count: x[2] }; });
        if (active.every(function (e) { return pv[e.id]; })) { $("fname").value = saved.name || ""; showThanks(pv, true); }
      }
    } catch (_) {}
  }
})();
