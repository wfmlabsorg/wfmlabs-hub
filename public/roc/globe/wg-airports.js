/* =========================================================================
 * wg-airports.js — airport squares with live FAA programmes, as a World Glass plugin layer.
 *   One square per registry airport, from /api/airport-status (free data). Every other layer draws circles.
 *     RED = FAA closure or ground stop · YELLOW = FAA delay programme · VIOLET + cross = military
 *     GREY = no FAA programme. Flight delays are not measured, so grey never means "fine".
 *   A nationwide or carrier-wide FAA stop shows as one chip in the top bar.
 * Replaced wg-misery.js on 2026-12-27, when the paid AeroDataBox feed ended.
 * ====================================================================== */
(function () {
'use strict';
var WG = window.WG; if (!WG) return;
var Cesium = WG.Cesium, C = WG.C, esc = WG.esc;
var C_STOP = '#ef4444', C_DELAY = '#eab308', C_NONE = '#94a3b8', C_MILITARY = '#a78bfa';

/* ── the glyph: a rounded square, cached per (size, fill, outline, style) ── */
var glyphCache = {};
function squareGlyph(px, fill, outline, style) {
  var key = px + '|' + fill + '|' + outline + '|' + (style || '');
  if (glyphCache[key]) return glyphCache[key];
  var pad = 3, w = px + pad * 2, c = document.createElement('canvas'); c.width = w; c.height = w;
  var g = c.getContext('2d'), r = Math.max(2, Math.round(px / 5));
  g.beginPath(); g.moveTo(pad + r, pad); g.lineTo(pad + px - r, pad); g.quadraticCurveTo(pad + px, pad, pad + px, pad + r);
  g.lineTo(pad + px, pad + px - r); g.quadraticCurveTo(pad + px, pad + px, pad + px - r, pad + px); g.lineTo(pad + r, pad + px);
  g.quadraticCurveTo(pad, pad + px, pad, pad + px - r); g.lineTo(pad, pad + r); g.quadraticCurveTo(pad, pad, pad + r, pad); g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = style === 'thin' ? 1 : 1.5; g.strokeStyle = outline; g.stroke();
  if (style === 'cross') {   // military: a white cross so the violet square reads as "base" even when tiny
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = Math.max(1.5, px / 6); var m = pad + px / 2, a = px * 0.28;
    g.beginPath(); g.moveTo(m - a, m); g.lineTo(m + a, m); g.moveTo(m, m - a); g.lineTo(m, m + a); g.stroke();
  }
  glyphCache[key] = c; return c;
}

function colorOf(a) {
  if (a.military) return C_MILITARY;
  var p = a.faa && a.faa[0]; if (!p) return C_NONE;
  return p.kind === 'closure' || p.kind === 'ground_stop' ? C_STOP : C_DELAY;
}

WG.card('airportStatus', function (x) {
  var a = x.a, list = a.faa || [];
  var h = '<div class="h" style="color:' + colorOf(a) + '">' + (a.military ? 'Military airbase' : 'Airport') + (list.length ? ' · FAA programme' : '') + '</div><div class="ct">' + esc(a.name || a.icao) + '</div>';
  h += WG.kvs([['codes', (a.iata ? a.iata + ' · ' : '') + a.icao], ['where', [a.city, a.country].filter(Boolean).join(', ')]].concat(list.map(function (p) {
    return ['FAA ' + p.label, p.title + (p.detail ? ' — ' + p.detail : '') + (p.ends_at ? ' · until ' + p.ends_at.slice(11, 16) + 'Z' : '')];
  })));
  if (!list.length && !a.military) h += '<pre>No FAA programme here. The FAA covers the United States only, and flight delays are not measured, so this is not an all-clear.</pre>';
  return { html: h, at: [a.lon, a.lat] };
});

/** Live system- or carrier-scope FAA programmes, as one chip next to the feeds list. Every value is escaped. */
function wideChip(meta) {
  var wide = (meta && meta.faa && meta.faa.wide) || []; if (!wide.length) return { html: "", title: "" };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var words = wide.map(function (p) {
    var what = p.kind === "ground_stop" ? "GROUND STOP" : "GROUND DELAY";
    return p.scope === "system" ? "NATIONWIDE " + what : (p.carrier || "CARRIER") + " " + what;
  });
  var stop = wide.some(function (p) { return p.kind === "ground_stop"; });
  return {
    html: "<b style=\"background:" + (stop ? "#dc2626" : "#eab308") + ";color:" + (stop ? "#fff" : "#0b1220") + ";padding:2px 5px;border-radius:3px;letter-spacing:.06em\">" + esc(words.join(" · ")) + "</b> ",
    title: "FAA: " + wide.map(function (p) { return p.title + (p.detail ? " — " + p.detail : ""); }).join(" | ")
      + (meta.faa.held_by_system ? " · " + meta.faa.held_by_system + " US airports tagged GS" : "")
  };
}
function renderChip(meta) {
  var el = document.getElementById('faa-wide'), chip = wideChip(meta);
  if (!el) {
    var host = document.getElementById('feeds'); if (!host || !host.parentNode) return;
    el = document.createElement('span'); el.id = 'faa-wide'; el.style.cssText = 'font-size:10px;line-height:1;white-space:nowrap';
    host.parentNode.insertBefore(el, host.nextSibling);
  }
  el.innerHTML = chip.html; el.title = chip.title;
}

function load(src) {
  return fetch('/api/airport-status', { signal: AbortSignal.timeout(25000) })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      var list = d.airports || []; if (!list.length) throw new Error('empty airport payload');
      src.entities.removeAll();
      list.forEach(function (a) {
        if (a.lat == null || a.lon == null) return;
        var id = 'as:' + a.icao, col = colorOf(a), p = (a.faa || [])[0], px = p ? 13 : a.military ? 9 : 7, code = a.iata || a.icao;
        WG.put(id, { kind: 'airportStatus', a: a });
        src.entities.add({ id: id, position: Cesium.Cartesian3.fromDegrees(a.lon, a.lat),
          billboard: { image: squareGlyph(px, p || a.military ? col : '#1e293b', p || a.military ? '#0f172a' : col, a.military ? 'cross' : p ? '' : 'thin'), verticalOrigin: Cesium.VerticalOrigin.CENTER },
          label: { text: (p ? p.label + ' ' : '') + code, font: '11px monospace', fillColor: C(col), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, -(px / 2 + 9)), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, p ? 1.2e7 : 2.5e6) } });
      });
      renderChip(d.meta);
      var m = d.meta || {}, f = m.faa || {};
      WG.feed('airports', !f.error, list.length, f.checked_at, (m.with_programme || 0) + ' with an FAA programme · flight delays not measured' + (f.error ? ' · ' + f.error : ''));
    });
}

WG.addLayer({ id: 'airports', label: 'Airports & FAA programmes', color: '#94a3b8', on: true, first: true, refreshMs: 5 * 60e3, load: load });
})();
