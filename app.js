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
  function ext(a, href) { a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
  function h(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  var PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>';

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

  function render(ids) {
    active = W.events.filter(function (e) { return ids.indexOf(e.id) > -1; });
    var two = active.length > 1;
    document.documentElement.classList.toggle("both", two);

    $("deva").textContent = two ? "॥ शुभ सगाई एवं शुभ विवाह ॥" : "॥ शुभ विवाह ॥";
    $("heroSub").textContent = two ? "The Engagement & Wedding" : "The Wedding";
    document.title = W.couple.two.first + " & " + W.couple.one.first + (two ? "'s Engagement & Wedding" : "'s Wedding");
    $("pinvite").textContent = "request the pleasure of your esteemed presence, with family, on the auspicious occasion of the " + (two ? "engagement and wedding" : "wedding") + " of their children";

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
      if (e.schedule) {
        parts.time = h("div", "timeline sched", null, s);
        e.schedule.forEach(function (it) {
          var row = h("p", null, null, parts.time);
          h("span", "t", it.time, row); h("span", "w caps", it.what, row);
        });
      } else parts.time = h("p", "timeline", e.timeLabel, s);
      parts.venue = ext(h("a", "sl-venue", null, s), mapsUrl(e)); parts.venue.setAttribute("aria-label", e.venue + " (open in Google Maps)");
      parts.venue.innerHTML = PIN;
      parts.venue.appendChild(document.createTextNode(e.venue));
      parts.cal = h("div", "sl-cal", null, s);
      var g1 = h("a", null, "Google Calendar", parts.cal); g1.href = gcal(e); g1.target = "_blank"; g1.rel = "noopener noreferrer";
      var g2 = h("a", null, "Apple / Outlook", parts.cal); g2.href = e.ics; g2.setAttribute("download", "Aditi-Ritik-" + e.title.split(" ")[0] + ".ics");
      slideEls.push(parts);
      if (two) { var d = h("i", null, null, dots); dotEls.push(h("b", null, null, d)); }
    });

    buildFlow();
    collectScrub();
    tick();
  }

  // countdown for the event whose slide is on screen; ticks every few seconds and when the tab returns
  var cdIdx = -1, cdKey = "";
  function tick() {
    var box = $("countdown"), now = Date.now();
    if (!active.length) return;
    var ev;
    if (cdIdx >= 0 && active[cdIdx]) ev = active[cdIdx];
    else ev = active.filter(function (e) { return e.endD > now; })[0] || active[active.length - 1];
    var parts, label = active.length > 1 ? (ev.id === "engagement" ? "the engagement" : "the wedding") : "";
    if (now < ev.startD) {
      var ms = ev.startD - now;
      parts = [[Math.floor(ms / 864e5), Math.floor(ms / 864e5) === 1 ? "day" : "days"], [Math.floor(ms / 36e5) % 24, Math.floor(ms / 36e5) % 24 === 1 ? "hour" : "hours"], [Math.floor(ms / 6e4) % 60, Math.floor(ms / 6e4) % 60 === 1 ? "minute" : "minutes"]];
      label = label ? "until " + label : "";
    } else if (now < ev.endD) {
      parts = null; label = (ev.id === "engagement" ? "The engagement" : "The wedding") + " is happening now";
    } else {
      parts = null; label = "Thank you for celebrating with us";
    }
    var key = ev.id + "|" + (parts ? parts.map(function (q) { return q[0]; }).join(",") : "") + "|" + label;
    if (key === cdKey) return;
    cdKey = key;
    box.textContent = "";
    if (parts) parts.forEach(function (q) {
      var d = h("div", null, null, box);
      h("b", null, q[0], d); h("span", null, q[1], d);
    });
    if (label) h("span", "to caps", label, box).style.cssText = parts ? "display:block;width:100%;margin-top:10px;font-size:9.5px;letter-spacing:.3em;color:var(--muted)" : "display:block;width:100%;font-size:12px;letter-spacing:.3em;color:var(--clay-dk)";
  }
  function showCountdownFor(i) {
    if (i === cdIdx) return;
    cdIdx = i;
    var box = $("countdown");
    box.style.opacity = "0";
    setTimeout(function () { cdKey = ""; tick(); box.style.opacity = "1"; }, 180);
  }
  setInterval(tick, 5000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });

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

  /* Aditi & Ritik walking in, revealed behind the doors */
  var couple = (function () {
    var s = $("palace");
    var defs = el("defs", {}, s);
    var fg = el("linearGradient", { id: "floor", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#d9a77c" }, fg);
    el("stop", { offset: 1, "stop-color": "#a8603c" }, fg);
    var hg = el("radialGradient", { id: "halo", cx: .5, cy: .5, r: .5 }, defs);
    el("stop", { offset: 0, "stop-color": "#fff1cf", "stop-opacity": .9 }, hg);
    el("stop", { offset: 1, "stop-color": "#fff1cf", "stop-opacity": 0 }, hg);
    el("rect", { x: -2400, y: 486, width: 6000, height: 400, fill: "url(#floor)" }, s);
    el("rect", { x: -2400, y: 486, width: 6000, height: 3, fill: "#f2cf9a", opacity: .7 }, s);
    var tiles = el("g", { stroke: "#f6d9ad", "stroke-width": 1.2, opacity: .32 }, s);
    for (var k = -14; k <= 14; k++) el("line", { x1: 600 + k * 70, y1: 489, x2: 600 + k * 260, y2: 760 }, tiles);
    [512, 548, 600].forEach(function (y) { el("line", { x1: -2400, y1: y, x2: 3600, y2: y }, tiles); });
    // a soft gold arch behind the couple, with marigolds, hanging strands and fairy lights
    var ag = el("linearGradient", { id: "archFill", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#fff4dc", "stop-opacity": .55 }, ag);
    el("stop", { offset: 1, "stop-color": "#ffe6bd", "stop-opacity": .25 }, ag);
    var arch = el("g", {}, s);
    var outer = "M352 486 V188 C352 98 468 38 600 -14 C732 38 848 98 848 188 V486";
    var inner = "M376 486 V192 C376 110 480 56 600 12 C720 56 824 110 824 192 V486";
    el("path", { d: outer + " Z", fill: "url(#archFill)" }, arch);
    el("path", { d: outer, fill: "none", stroke: "#c9a14a", "stroke-width": 3.2, opacity: .85 }, arch);
    el("path", { d: inner, fill: "none", stroke: "#d8b46a", "stroke-width": 1.3, opacity: .8 }, arch);
    [[332, 372], [828, 868]].forEach(function (c) {
      el("rect", { x: c[0] + 6, y: 188, width: c[1] - c[0] - 12, height: 298, fill: "#ecd3a0", opacity: .7 }, arch);
      el("rect", { x: c[0] + 10, y: 198, width: 4, height: 278, fill: "#d2ac62", opacity: .6 }, arch);
      el("rect", { x: c[1] - 14, y: 198, width: 4, height: 278, fill: "#d2ac62", opacity: .6 }, arch);
      el("rect", { x: c[0], y: 178, width: c[1] - c[0], height: 12, rx: 3, fill: "#d9b46c" }, arch);
      el("rect", { x: c[0], y: 472, width: c[1] - c[0], height: 14, rx: 3, fill: "#d9b46c" }, arch);
    });
    var tmpPath = el("path", { d: inner, fill: "none" }, arch), L = tmpPath.getTotalLength();
    var mg = el("g", {}, arch), lights = el("g", {}, arch);
    for (var d0 = 278; d0 < L - 278; d0 += 11) {
      var pt = tmpPath.getPointAtLength(d0), odd = Math.round(d0 / 11) % 2;
      el("circle", { cx: pt.x.toFixed(1), cy: (pt.y + 4).toFixed(1), r: 6.4, fill: odd ? "#f28a24" : "#f7b531" }, mg);
      el("circle", { cx: pt.x.toFixed(1), cy: (pt.y + 4).toFixed(1), r: 2.2, fill: odd ? "#d9661a" : "#e59a1c" }, mg);
    }
    var op = el("path", { d: outer, fill: "none" }, arch), L2 = op.getTotalLength();
    for (var d1 = 300; d1 < L2 - 300; d1 += 19) {
      var q = op.getPointAtLength(d1);
      el("circle", { cx: q.x.toFixed(1), cy: (q.y - 7).toFixed(1), r: 2.3, fill: "#fff3c8", class: "lit" }, lights);
    }
    arch.removeChild(tmpPath); arch.removeChild(op);
    [396, 424, 776, 804].forEach(function (x, i) {
      var top = 172 + (i % 3 ? 26 : 0), len = (i % 3 ? 120 : 160);
      var strand = el("g", {}, arch);
      el("line", { x1: x, y1: top - 20, x2: x, y2: top + len, stroke: "#6f7d3c", "stroke-width": 1, opacity: .6 }, strand);
      for (var y = top; y <= top + len; y += 10) el("circle", { cx: x, cy: y, r: 4.6, fill: (y / 10) % 2 ? "#f6b52f" : "#f08a26" }, strand);
      el("path", { d: "M" + (x - 5) + " " + (top + len + 10) + " L" + x + " " + (top + len + 22) + " L" + (x + 5) + " " + (top + len + 10) + " Z", fill: "#c9a14a" }, strand);
    });
    // scattered petals on the floor
    var petalsG = el("g", {}, s), seed = 3;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var k2 = 0; k2 < 46; k2++) {
      var px = 120 + rnd() * 960, py = 494 + rnd() * 62;
      if (Math.abs(px - 600) < 170 && py > 520) continue;
      el("ellipse", { cx: px.toFixed(1), cy: py.toFixed(1), rx: (3 + rnd() * 3).toFixed(1), ry: (1.6 + rnd() * 1.2).toFixed(1), fill: ["#e0663a", "#f2a23a", "#f4c2b8", "#d9483a"][k2 % 4], opacity: .75, transform: "rotate(" + Math.round(rnd() * 180) + " " + px.toFixed(1) + " " + py.toFixed(1) + ")" }, petalsG);
    }
    el("ellipse", { cx: 600, cy: 360, rx: 340, ry: 250, fill: "url(#halo)" }, s);
    var diyas = el("g", {}, s);
    [-150, 110, 300, 900, 1090, 1350].forEach(function (x, i) {
      var d = el("g", { transform: "translate(" + x + " 500)" }, diyas);
      el("path", { d: "M-16 0 Q0 14 16 0 Z", fill: "#8c4b2e" }, d);
      el("ellipse", { cx: 0, cy: -9, rx: 7, ry: 10, fill: "#ffe3a3", opacity: .45 }, d);
      el("path", { d: "M0 -14 Q5 -6 0 -1 Q-5 -6 0 -14 Z", fill: "#ffb23c", class: "lit" }, d);
    });
    var holder = el("g", {}, s);
    // two illustrations, both scaled so Ritik is the same height, feet at the origin:
    // walking hand in hand (993x1358), then together with Aditi holding his arm (858x1498)
    var CH = 440;
    function pic(src, w, h) {
      var g = el("g", {}, fig), W = CH * w / h;
      var im = el("image", { href: src, x: (-W / 2).toFixed(1), y: -CH, width: W.toFixed(1), height: CH, preserveAspectRatio: "xMidYMax meet" }, g);
      im.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", src);
      return g;
    }
    el("ellipse", { cx: 0, cy: -4, rx: 150, ry: 12, fill: "#6f3b22", opacity: .18 }, holder);
    var fig = el("g", {}, holder);
    var walkPic = el("g", {}, fig);
    fig.removeChild(walkPic);
    var stepA = pic("/walk.webp?v=eceb6035", 993, 1358), stepB = pic("/walk2.webp?v=eceb6035", 993, 1358), restPic = pic("/couple.webp?v=eceb6035", 858, 1498);
    fig.insertBefore(walkPic, stepA); walkPic.appendChild(stepA); walkPic.appendChild(stepB);
    stepB.style.display = "none";
    var mix = reduce ? 1 : 0;
    function update(phase, amp, t, arrived, dt) {
      // a soft, time-based blend into the final pose once the walk is over (never stuck halfway)
      mix = clamp(mix + (arrived ? 1 : -1) * dt / .6);
      var e = mix * mix * (3 - 2 * mix);
      walkPic.setAttribute("opacity", (1 - e).toFixed(3));
      walkPic.setAttribute("transform", "scale(" + (1 - .14 * e).toFixed(4) + " 1)");
      restPic.setAttribute("opacity", e.toFixed(3));
      restPic.setAttribute("transform", "scale(" + (1.08 - .08 * e).toFixed(4) + " 1)");
      restPic.style.display = e > .001 ? "" : "none";
      walkPic.style.display = e < .999 ? "" : "none";
      // walking: alternate the two steps; resting: a slow breath
      var left = Math.sin(phase) >= 0;
      if (left !== stepA._on) { stepA.style.display = left ? "" : "none"; stepB.style.display = left ? "none" : ""; stepA._on = left; }
      var bob = 0;
      var breathe = Math.sin(t * 1.3) * .005 * e;
      fig.setAttribute("transform", "translate(0 " + (-bob).toFixed(2) + ") scale(" + (1 + breathe).toFixed(4) + " " + (1 + breathe * 1.4).toFixed(4) + ")");
    }
    var w = -1, dist = 0, amp = 0;
    return {
      fit: function () {},
      tick: function (p, dt, t) {
        var nw = reduce ? 1 : clamp((p - .14) / .72); nw = 1 - Math.pow(1 - nw, 1.15);
        if (w < 0) w = nw;
        var dw = Math.abs(nw - w); w = nw;
        dist += dw;
        amp += (clamp((dt > 0 ? dw / dt : 0) / .25) - amp) * Math.min(1, dt * 6);
        if (reduce) amp = 0;
        var sc = .5 + .62 * w, fy = 492 + 54 * w;
        holder.setAttribute("transform", "translate(600 " + fy.toFixed(1) + ") scale(" + sc.toFixed(4) + ")");
        update(dist * 3 * Math.PI * 2, amp, t, reduce || w > .985, dt);
      }
    };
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
    palaceSvg.style.height = wide ? "58%" : "";
    // keep the top of the arch (and its lights) clear of the heading text above it
    var stageH = palaceSvg.parentNode.clientHeight, W1 = palaceSvg.clientWidth || window.innerWidth;
    var nm = $("names"), textBottom = nm.offsetTop + nm.offsetHeight - 24 + 16;
    function archTop(H) {
      var k = wide ? Math.min(W1 / 1200, H / 560) : Math.max(W1 / 1200, H / 560);
      var y = stageH - 586 * k, c = stageH - H / 2;   // arch apex incl. lights, then the end-state zoom and lift
      return c + (y - c) * 1.05 - stageH * .05;
    }
    var H0 = palaceSvg.getBoundingClientRect().height;
    if (H0 > 0 && archTop(H0) < textBottom) {
      var lo = H0 * .4, hi = H0;
      for (var it = 0; it < 18; it++) { var mid = (lo + hi) / 2; if (archTop(mid) >= textBottom) lo = mid; else hi = mid; }
      palaceSvg.style.height = lo.toFixed(1) + "px";
    }
    var r = palaceSvg.getBoundingClientRect(), W2 = window.innerWidth;
    if (r.height > 0) {
      var sc = wide ? Math.min(r.width / 1200, r.height / 560) : Math.max(r.width / 1200, r.height / 560);
      couple.fit(600 - (W2 / 2) / sc);
    }
  }
  fitScenes();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitScenes);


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
      s.venue.style.pointerEvents = s.cal.style.pointerEvents = later > .5 ? "auto" : "none";
      s.cal.style.opacity = later.toFixed(3);
      s.cal.style.transform = "translateY(" + ((1 - later) * 26 + lift * .3).toFixed(1) + "px)";
      s.venue.style.transform = "translateY(" + ((1 - later) * 20 + lift * .3).toFixed(1) + "px) scale(" + (.92 + .08 * later).toFixed(3) + ")";
      if (dotEls[i]) dotEls[i].style.transform = "scaleX(" + clamp(seg).toFixed(3) + ")";
    }
    if (n > 1) $("datesTint").style.opacity = clamp(p * n - .6).toFixed(3);
    showCountdownFor(Math.min(n - 1, Math.max(0, Math.floor(p * n + .24))));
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
  var vh = window.innerHeight, target = 0, cur = reduce ? 1 : 0, lotusCur = 0, last = performance.now();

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
      var open = ease(clamp(p / .3));
      var zoomP = ease(clamp((p - .24) / .36));
      var nameP = reduce ? 1 : ease(clamp((p - .8) / .15));
      doorL.style.transform = "rotateY(" + (-110 * open).toFixed(2) + "deg)";
      doorR.style.transform = "rotateY(" + (110 * open).toFixed(2) + "deg)";
      frame.style.transform = "scale(" + (1 + zoomP * 2.6).toFixed(4) + ")";
      frame.style.opacity = (1 - clamp((p - .45) / .17)).toFixed(3);
      toran.style.transform = "translateX(-50%) translateY(" + (-zoomP * 180).toFixed(1) + "px)";
      toran.style.opacity = (1 - zoomP).toFixed(3);
      hint.style.opacity = (1 - clamp(p / .06)).toFixed(3);
      names.style.opacity = nameP.toFixed(3);
      names.style.transform = "translateY(" + ((1 - nameP) * 40 - zoomP * 24).toFixed(1) + "px) scale(" + (.62 + .38 * zoomP).toFixed(4) + ")";
      sun.style.transform = "translateY(" + (p * 16).toFixed(2) + "vh) scale(" + (1 + p * .15).toFixed(3) + ")";
      palace.style.transform = "translateY(" + (p * -5).toFixed(2) + "vh) scale(" + (1 + zoomP * .05).toFixed(4) + ")";
      far.style.transform = "translateY(" + (p * -1.5).toFixed(2) + "vh)";
      couple.tick(p, dt, now / 1000);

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
      var lr = lotusArt.getBoundingClientRect();
      if (lr.top < vh && lr.bottom > 0) {
        lotusCur += (clamp((vh * .95 - lr.top) / (vh * .4)) - lotusCur) * Math.min(1, dt * 6);
        drawTo(lotusPaths, lotusCur);
      }
      datesScene(dt);
      scrub(dt);
    }
    requestAnimationFrame(frameLoop);
  }
  window.addEventListener("resize", function () { sizeCanvas(); drawArch(); fitScenes(); drawDeco(); });
  sizeCanvas();
  requestAnimationFrame(frameLoop);

  /* ---- guided tour: a second after landing, open the doors and glide through the couple's walk ----
     It starts by itself, pauses while the guest scrolls on their own, carries on from wherever they are
     once they stop, and ends for good when the walk is over. From there the guest scrolls themselves. */
  var START_MS = 1000, IDLE_MS = 2500;
  var tour = null, tourDone = reduce, userAt = performance.now() - (IDLE_MS - START_MS), recentY = [], touchY0 = null, ignoreUntil = 0;
  // The doors open by themselves only once the music is playing. Where the browser blocks sound until the
  // guest touches the page (phones, first visits), they wait for a tap instead, and that one tap starts the
  // music and opens the doors together. Scrolling also opens them, without music.
  var waitTap = !reduce;
  function autoOpen() { waitTap = false; }
  function sy() { return window.scrollY || window.pageYOffset; }
  function heroY(p) { return hero.offsetTop + (hero.offsetHeight - vh) * p; }
  function togetherY() { return heroY(.975); }
  // From the top: the doors swing open gently (~2.6 s), then the glide eases down to an unhurried
  // pace for the couple's walk (~9 s). Speed profile: ramp up, faster, blend to walking pace, ease out.
  var PROFILE = (function () {
    var T = 11.5, n = 400, fast = 1.5, out = [0], acc = 0;
    function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x); }
    function speed(t) {
      var v = fast + (1 - fast) * smooth((t - 2.2) / 1);
      return v * smooth(t / .8) * smooth((T - t) / 1.2);
    }
    for (var k = 1; k <= n; k++) { acc += speed((k - .5) * T / n); out.push(acc); }
    for (k = 0; k <= n; k++) out[k] /= acc;
    return { secs: T, at: function (u) { var x = u * n, i = Math.min(n - 1, Math.floor(x)); return out[i] + (out[i + 1] - out[i]) * (x - i); } };
  })();
  function planLegs() {
    var y = sy(), tog = togetherY();
    if (y < heroY(.05)) return { legs: [{ to: togetherY, secs: PROFILE.secs, shape: PROFILE.at }], i: 0, from: y, u: 0 };
    return { legs: [{ to: togetherY, secs: Math.max(2.5, 8.5 * (tog - y) / Math.max(1, tog - heroY(.3))) }], i: 0, from: y, u: 0 };
  }
  function userScrolled() {
    if (performance.now() < ignoreUntil) return;
    userAt = performance.now(); if (tour) tour.stale = true;
    if (waitTap) { waitTap = false; if (wantMusic && !playing) btn.classList.add("ask"); }
  }
  function tourTick(now) {
    if (tourDone) return;
    requestAnimationFrame(tourTick);
    var dt = Math.min(.05, (now - (tourTick.last || now)) / 1000); tourTick.last = now;   // pauses while the tab is hidden
    if ((!tour || tour.stale) && sy() >= togetherY() - 20) { tourDone = true; tour = null; return; }   // guest scrolled past the walk themselves
    if (waitTap) return;                                                                    // waiting for the guest's tap
    if (now - userAt < IDLE_MS) return;                                                     // guest is scrolling: wait
    if (!tour || tour.stale) tour = planLegs();
    var leg = tour.legs[tour.i];
    tour.u = Math.min(1, tour.u + dt / (leg.hold || leg.secs));
    if (!leg.hold) {
      var u = tour.u, e = leg.shape ? leg.shape(u) : u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
      var ny = Math.round(tour.from + (leg.to() - tour.from) * e);
      recentY.push(ny); if (recentY.length > 8) recentY.shift();   // scroll events arrive a frame or two late
      window.scrollTo(0, ny);
    }
    if (tour.u >= 1) {
      if (!leg.hold) tour.from = leg.to();
      tour.i++; tour.u = 0;
      if (tour.i >= tour.legs.length) { tourDone = true; tour = null; }
    }
  }
  function startTour() { if (tourDone) return false; waitTap = false; userAt = 0; ignoreUntil = performance.now() + 500; return true; }   // the tap's focus nudge isn't a scroll
  // what counts as the guest scrolling: wheel, a real finger drag, scroll keys, or any scroll we didn't make
  window.addEventListener("wheel", userScrolled, { passive: true });
  window.addEventListener("touchstart", function (e) { touchY0 = e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (touchY0 !== null && e.touches[0] && Math.abs(e.touches[0].clientY - touchY0) > 10) userScrolled();
  }, { passive: true });
  window.addEventListener("keydown", function (e) {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Spacebar"].indexOf(e.key) > -1 && !(e.target && e.target.closest && e.target.closest("#window, input, textarea"))) userScrolled();
  });
  window.addEventListener("scroll", function () {
    var y = sy();
    if (!recentY.some(function (r) { return Math.abs(y - r) <= 3; })) userScrolled();
  }, { passive: true });
  if (!tourDone) requestAnimationFrame(tourTick);

  function openDoors() {
    if (startTour()) return;
    var y = hero.offsetTop + (hero.offsetHeight - vh) * .5;
    window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }
  winEl.addEventListener("click", openDoors);
  winEl.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDoors(); } });

  /* ================= music ================= */
  var audio = $("audio"), btn = $("music"), wantMusic = sess("music") !== "off", playing = false, fadeTimer = null;
  audio.volume = 0;
  // a pause lasts for this visit only: every new visit tries to start the music again
  function sess(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (_) { return null; } }
  store.del("music");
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
  // Browsers only allow sound once the visitor interacts, so: try right away (works where autoplay
  // is allowed), then retry on every tap / click / key until playback has actually started.
  var GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  function detachGestures() { GESTURES.forEach(function (n) { window.removeEventListener(n, onGesture, true); }); }
  function play() {
    if (playing) return;
    if (audio.preload !== "auto") { audio.preload = "auto"; audio.load(); }
    var pr = audio.play();
    playing = true; setUI();
    fadeTo(.55, 2500);
    if (pr && pr.then) pr.then(function () { btn.classList.remove("ask"); detachGestures(); autoOpen(); }, function (err) {
      playing = false; setUI(); clearInterval(fadeTimer); audio.volume = 0;
      if (err && err.name === "NotAllowedError" && waitTap) { hint.firstChild.nodeValue = "Tap to open"; return; }   // doors wait for the tap
      btn.classList.add("ask"); autoOpen();
    });
    else { btn.classList.remove("ask"); detachGestures(); autoOpen(); }
  }
  function pause() {
    if (!playing) return;
    playing = false; setUI();
    fadeTo(0, 600, function () { audio.pause(); });
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (playing) { pause(); wantMusic = false; sess("music", "off"); detachGestures(); btn.classList.remove("ask"); }
    else { wantMusic = true; sess("music", "on"); play(); }
  });
  function onGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest("#music")) return;
    if (wantMusic && !playing) play();
  }
  if (wantMusic) {
    GESTURES.forEach(function (n) { window.addEventListener(n, onGesture, true); });
    play();
    setTimeout(function () { if (playing) autoOpen(); }, 4000);   // music allowed but still loading on a slow connection: don't keep the doors shut
  } else autoOpen();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && playing) { audio.pause(); }
    else if (!document.hidden && playing) { audio.play().catch(function () {}); }
  });

  /* ================= RSVP (step flow) ================= */
  // Pages without an RSVP section are view-only invitations: they list their events in data-events,
  // and none of the RSVP code below runs (nothing is sent to the Sheet).
  var viewOnly = !$("rsvp");
  if (viewOnly) { render((document.documentElement.getAttribute("data-events") || "wedding").split(",")); return; }
  var code = (params.get("g") || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(code)) code = "";
  var ekey = (document.documentElement.getAttribute("data-k") || params.get("e") || "").trim().toUpperCase();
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
    if (viewOnly) return;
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

  var PENDING = "rsvp-pending:" + location.pathname + location.search, SAVED = "rsvp:" + location.pathname + location.search;
  function lastSaved() { try { return JSON.parse(store.get(SAVED) || "null"); } catch (_) { return null; } }
  function markSaved(p) {
    store.del(PENDING);
    // keep the id of this reply so a later change replaces it in the guest list instead of adding a second row
    store.set(SAVED, JSON.stringify({ name: p.name, phone: p.phone, email: p.email, note: p.note, rid: p.rid,
      events: active.map(function (e) { return [e.id, p[e.id].rsvp, p[e.id].count]; }) }));
  }

  function send() {
    var p = payload();
    if (!api) { showThanks(p, false); return; }
    p.rid = rid();
    var before = !code && lastSaved();
    if (before && before.rid) p.prev = before.rid;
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
    var saved = lastSaved();
    if (saved && saved.events) {
      var pv = { name: saved.name };
      saved.events.forEach(function (x) { pv[x[0]] = { rsvp: x[1], count: x[2] }; });
      if (active.every(function (e) { return pv[e.id]; })) {
        $("fname").value = saved.name || ""; $("phone").value = saved.phone || ""; $("email").value = saved.email || ""; $("note").value = saved.note || "";
        active.forEach(function (e) { if (pv[e.id].rsvp === "yes") counts[e.id] = Math.max(1, Math.min(maxParty, pv[e.id].count)); picked[e.id] = pv[e.id].rsvp === "yes"; });
        attend = active.some(function (e) { return pv[e.id].rsvp === "yes"; }) ? "yes" : "no";
        $("att-" + attend).checked = true;
        buildFlow();
        showThanks(pv, true);
      }
    }
  }
})();
