/* Pompa — noyau de la page : état, petits outils (h, call, act…), langue, fenêtres, impression. Sans dépendance. */
'use strict';
var ROUTES = {};
var S = { token: null, user: null, owner: false, back: null, info: null, me: null, path: '/', lang: 'fr', badges: null, announced: {}, clientsFetched: false };
var ROLE_LIB = { admin: 'Gérant', chef: 'Responsable', agent: 'Pompiste', client: 'Client' };
var UNITE_LIB = { pce: 'pce', l: 'L', kg: 'kg', boite: 'boîte', pack: 'pack' };
var CAT_LIB = { huile: 'Huiles', filtre: 'Filtres', consommable: 'Consommables', autre: 'Autres' };
var TYPE_MVT = { entree: ['Entrée', 'info'], vente: ['Vente', ''], interne: ['Usage interne', 'gray'], perte: ['Perte', 'danger'], inventaire: ['Inventaire', 'warn'], ajustement: ['Ajustement', 'warn'] };

/* ---------- DOM ---------- */
// replaceChildren accepte aussi des tableaux (et ignore null / false) : plus simple pour construire les listes.
(function () {
  var natif = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function () { var a = []; (function aplatir(l) { l.forEach(function (c) { if (Array.isArray(c)) aplatir(c); else if (c !== null && c !== undefined && c !== false) a.push(c); }); })(Array.prototype.slice.call(arguments)); return natif.apply(this, a); };
})();
function h(tag, attrs) {
  var el = document.createElement(tag); var later = {};
  if (attrs) Object.keys(attrs).forEach(function (k) {
    var v = attrs[k]; if (v === null || v === undefined || v === false) return;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') el[k] = v;
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected' || k === 'readOnly' || k === 'required' || k === 'multiple') later[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  });
  (function add(list) { list.forEach(function (c) { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) add(c); else el.append(c.nodeType ? c : document.createTextNode(tr(String(c), true))); }); })(Array.prototype.slice.call(arguments, 2));
  Object.keys(later).forEach(function (k) { el[k] = later[k]; });
  return el;
}
function loading() { return h('div', { class: 'spin', role: 'status', 'aria-label': tr('Chargement') }); }
function empty(emoji, text) { return h('div', { class: 'empty' }, h('span', { class: 'big-e' }, emoji), tr(text)); }
function msgBox() { var el = h('p', { class: 'msg', role: 'status' }); el.show = function (t, ok) { el.className = 'msg ' + (ok ? 'ok' : 'err'); el.textContent = t; }; el.clear = function () { el.className = 'msg'; el.textContent = ''; }; return el; }
function field(label, input, cls) { return h('label', { class: 'fld' + (cls ? ' ' + cls : '') }, h('span', { class: 'lbl' }, tr(label)), input); }
function toast(msg) { var t = h('div', { class: 'toast', role: 'status' }, tr(msg)); document.body.append(t); setTimeout(function () { t.remove(); }, 3200); }
function asyncBlock(fn) {
  var box = h('div', null, loading());
  Promise.resolve().then(fn).then(function (el) { box.replaceChildren(el); }).catch(function (e) { box.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
  return box;
}
function act(btn, box, fn, okMsg) {
  if (btn) btn.disabled = true; if (box && box.clear) box.clear();
  return Promise.resolve().then(fn).then(function (r) { if (btn) btn.disabled = false; if (box && okMsg) box.show('✓ ' + tr(okMsg), true); return r === undefined ? true : r; },
    function (e) { if (btn) btn.disabled = false; if (box && box.show) box.show(tr(e.message), false); else toast(e.message); return undefined; });
}
function modal(title, content, opts) {
  opts = opts || {}; var ov = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true' });
  function close() { ov.remove(); document.removeEventListener('keydown', esc); if (opts.onClose) opts.onClose(); }
  function esc(e) { if (e.key === 'Escape') close(); }
  var dlg = h('div', { class: 'dialog' + (opts.wide ? ' wide' : '') }, h('h2', null, tr(title), h('button', { class: 'ghost x sm', type: 'button', 'aria-label': tr('Fermer'), onclick: close }, '✕')), content);
  ov.append(dlg); ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', esc); document.body.append(ov);
  var first = dlg.querySelector('input:not([type=checkbox]),select,textarea'); if (first && !opts.noFocus) setTimeout(function () { first.focus(); }, 30);
  return { close: close, el: dlg };
}
function confirmBox(text, label, danger) {
  return new Promise(function (resolve) {
    var done = false; var m;
    function fin(v) { if (done) return; done = true; m.close(); resolve(v); }
    var body = h('div', null, h('p', null, tr(text)), h('div', { class: 'foot' }, h('button', { type: 'button', onclick: function () { fin(false); } }, tr('Annuler')), h('button', { type: 'button', class: danger ? 'danger solid' : 'primary', onclick: function () { fin(true); } }, tr(label || 'Confirmer'))));
    m = modal('Confirmation', body, { onClose: function () { fin(false); } });
  });
}
function askBox(title, label, value, opts) {
  opts = opts || {};
  return new Promise(function (resolve) {
    var done = false; var m; var inp = h('input', { type: opts.type || 'text', value: value === undefined ? '' : value, step: opts.step || 'any', inputmode: opts.inputmode, placeholder: opts.placeholder || '' });
    function fin(v) { if (done) return; done = true; m.close(); resolve(v); }
    var form = h('form', { onsubmit: function (e) { e.preventDefault(); fin(inp.value); } }, field(label, inp), h('div', { class: 'foot' }, h('button', { type: 'button', onclick: function () { fin(null); } }, tr('Annuler')), h('button', { class: 'primary', type: 'submit' }, tr('Valider'))));
    m = modal(title, form, { onClose: function () { fin(null); } }); setTimeout(function () { inp.select(); }, 40);
  });
}

/* Les tableaux (y compris ceux de la console de l'éditeur) défilent horizontalement sur téléphone au lieu de déborder de la page. */
new MutationObserver(function () {
  document.querySelectorAll('table.table').forEach(function (t) { if (!t.parentNode.classList.contains('gridwrap')) { var w = document.createElement('div'); w.className = 'gridwrap'; t.parentNode.insertBefore(w, t); w.append(t); } });
}).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- Langue ---------- */
var I18N = window.I18N || {};
var PREFIXES = {};
function tr(t, discret) {
  var d = I18N[S.lang]; if (!d || !t) return t; if (d[t]) return d[t];
  var p = PREFIXES[S.lang] || (PREFIXES[S.lang] = Object.keys(d).filter(function (k) { return k.length > 6 && /[: (]$/.test(k); }));
  for (var i = 0; i < p.length; i += 1) if (t.indexOf(p[i]) === 0) return d[p[i]] + t.slice(p[i].length);
  var m; // textes à nombres (écran Connexions de la brique comptespreme)
  if ((m = /^(\d+) comptes actifs · (\d+) déjà connectés · (\d+) jamais connectés$/.exec(t))) return S.lang === 'ar' ? m[1] + ' حسابات نشطة · ' + m[2] + ' سبق لهم الدخول · ' + m[3] + ' لم يدخلوا أبداً' : m[1] + ' active accounts · ' + m[2] + ' already signed in · ' + m[3] + ' never signed in';
  if ((m = /^(\d+) comptes actifs, toutes entreprises confondues$/.exec(t))) return S.lang === 'ar' ? m[1] + ' حسابات نشطة، جميع الشركات' : m[1] + ' active accounts, all companies';
  if (!discret && window.__manque && S.lang !== 'fr' && !tr.vu[t] && /[a-zA-ZÀ-ÿ]{3}/.test(t)) { tr.vu[t] = 1; console.log('I18N-MANQUE:' + t); }
  return t;
}
tr.vu = {};
function trf(t, vars) { return tr(t).replace(/\{(\w+)\}/g, function (_, k) { return vars[k] === undefined ? '' : vars[k]; }); }
function plural(n, word) { var w = tr(word); return n + ' ' + w + (S.lang === 'fr' && n > 1 && !/s$/.test(w) ? 's' : ''); }
function setLang(code) { S.lang = code; document.documentElement.lang = code; render(); }

/* ---------- Formats ---------- */
function locale() { return S.lang === 'en' ? 'en-GB' : 'fr-FR'; }
function nf(n, d) { return Number(n || 0).toLocaleString(locale(), { maximumFractionDigits: d === undefined ? 2 : d }); }
function devise() { return (S.me && S.me.params && S.me.params.devise) || 'DA'; }
function money(n) { var t = nf(n) + ' ' + devise(); return S.lang === 'ar' ? '\u2066' + t + '\u2069' : t; }
function qte(n, u) { return nf(n, 3) + (u && u !== 'pce' ? ' ' + (UNITE_LIB[u] || u) : ''); }
function lit(n) { var t = nf(n, 2) + ' L'; return S.lang === 'ar' ? '\u2066' + t + '\u2069' : t; }
function hhmm(iso) { return iso ? String(iso).slice(11, 16) : ''; }
function frDate(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso); }
function frDateTime(iso) {
  if (!iso) return ''; var s = String(iso);
  if (s.indexOf('T') > 0) { var d = new Date(s); return isNaN(d) ? s : d.toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' }); }
  return frDate(s) + ' ' + s.slice(11, 16);
}
function today() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function addDays(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function initials(n) { return String(n || '?').replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
function normalise(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function download(nom, texte, mime) { var a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + texte], { type: mime || 'text/csv;charset=utf-8' })), download: nom }); document.body.append(a); a.click(); setTimeout(function () { a.remove(); }, 500); }
function csv(rows) { return rows.map(function (r) { return r.map(function (v) { v = v === null || v === undefined ? '' : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n'); }
function parseCsv(text) {
  var sep = text.indexOf(';') >= 0 && text.indexOf(';') < (text.indexOf(',') < 0 ? 1e9 : text.indexOf(',')) ? ';' : ','; var rows = []; var row = []; var cur = ''; var q = false;
  for (var i = 0; i < text.length; i += 1) { var c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i += 1; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i += 1; row.push(cur); cur = ''; if (row.some(function (x) { return x !== ''; })) rows.push(row); row = []; } else cur += c; }
  row.push(cur); if (row.some(function (x) { return x !== ''; })) rows.push(row); return rows;
}

/* ---------- Appels au serveur ----------
 * Dans Apps Script, google.script.run existe ; ailleurs (serveur local, GitHub Pages) un équivalent envoie la requête à l'API (config.js). */
(function () {
  if (window.google && google.script && google.script.run) return;
  function runner(ok, ko) {
    return { withSuccessHandler: function (f) { return runner(f, ko); }, withFailureHandler: function (f) { return runner(ok, f); },
      rpc: function (token, fn, args) {
        var api = (window.POMPA && window.POMPA.api) || '/api';
        fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: token, fn: fn, args: args || [] }) })
          .then(function (r) { return r.json(); }).then(function (r) { if (ok) ok(r); }).catch(function (e) { if (ko) ko(e); });
      } };
  }
  window.google = { script: { run: runner(null, null) } };
})();
function rpcRaw(token, fn, args) {
  return new Promise(function (resolve, reject) { google.script.run.withSuccessHandler(resolve).withFailureHandler(function () { reject(new Error('Connexion impossible : vérifiez le réseau')); }).rpc(token, fn, args || []); });
}
function call(fn) {
  var args = Array.prototype.slice.call(arguments, 1);
  return rpcRaw(S.token, fn, args).then(function (r) {
    if (r && r.ok) return r.data;
    var e = new Error((r && r.error) || 'Erreur'); e.code = r && r.code;
    if (e.code === 'AUTH' && S.user) { sessionEnd(); }
    throw e;
  });
}
function saveSession(token) { S.token = token; try { sessionStorage.setItem('tk', token); localStorage.setItem('pompa-tk', token); } catch (e) { /* ignore */ } }
function sessionEnd() {
  S.token = null; S.user = null; S.me = null; S.owner = false; S.badges = null; S.clientsFetched = false; setBack(null);
  try { sessionStorage.removeItem('tk'); sessionStorage.removeItem('cl'); localStorage.removeItem('pompa-tk'); } catch (e) { /* ignore */ }
  if (typeof boot === 'function') boot();
}

/* ---------- Impression : bordereau de poste (A5 / A4) dans un cadre invisible ---------- */
// Android (appli TWA / WebView) : window.print() imprime la page principale, pas un cadre. Le bordereau est donc posé dans une zone à style isolé (shadow DOM), le reste de la page est masqué à l'impression, puis la zone est retirée.
function printPage(html, css) {
  var zone = h('div', { id: 'zone-impression', dir: S.lang === 'ar' ? 'rtl' : 'ltr' }); var root = zone.attachShadow({ mode: 'open' });
  var doc = new DOMParser().parseFromString(html, 'text/html');
  root.append(h('style', null, css.replace(/@page\{[^}]*\}/, '').replace(/(^|\})body\{/g, '$1:host{')), document.importNode(doc.body, true));
  var st = h('style', null, '@page{margin:12mm}@media screen{#zone-impression{display:none}}@media print{body>*:not(#zone-impression){display:none!important}}');
  document.head.append(st); document.body.append(zone);
  var fin = function () { zone.remove(); st.remove(); window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  setTimeout(function () { try { window.print(); } finally { setTimeout(fin, 60000); } }, 250);
}
function printHtml(html, css) {
  if (/Android/i.test(navigator.userAgent)) return printPage(html, css);
  var f = h('iframe', { style: 'position:fixed;width:0;height:0;border:0;inset-inline-start:-100px', 'aria-hidden': 'true' }); document.body.append(f);
  var d = f.contentWindow.document; d.open(); d.write('<!doctype html><meta charset="utf-8"><style>' + css + '</style><body dir="' + (S.lang === 'ar' ? 'rtl' : 'ltr') + '">' + html); d.close();
  setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } finally { setTimeout(function () { f.remove(); }, 2000); } }, 250);
}
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
var POSTE_CSS = '@page{margin:12mm}body{font:13px/1.4 system-ui,sans-serif;color:#000}h1{font-size:18px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:10px 0}th,td{padding:5px 6px;border-bottom:1px solid #999;text-align:start}.r{text-align:end}.tot td{font-weight:bold;border-top:2px solid #000}.sig{display:flex;gap:40px;margin-top:40px}.sig div{flex:1;border-top:1px solid #000;padding-top:4px;font-size:12px}';
function posteHtml(d) {
  var p = (S.me && S.me.params) || {}; var x = d.poste; var l = ['<h1>' + esc(p.emoji || '') + ' ' + esc(p.prestataire_nom) + '</h1><div>' + esc(tr('Poste')) + ' ' + esc(x.num) + ' · ' + esc(x.agent_nom) + '<br>' + esc(frDateTime(x.ouvert_le)) + (x.ferme_le ? ' → ' + esc(frDateTime(x.ferme_le)) : '') + '</div>'];
  l.push('<table><tr><th>' + esc(tr('Pistolet')) + '</th><th class="r">' + esc(tr('Départ')) + '</th><th class="r">' + esc(tr('Fin')) + '</th><th class="r">L</th><th class="r">' + esc(tr('Prix')) + '</th><th class="r">' + esc(tr('Montant')) + '</th></tr>');
  d.releves.forEach(function (r) { l.push('<tr><td>' + esc(r.nom) + '</td><td class="r">' + esc(nf(r.debut)) + '</td><td class="r">' + esc(r.fin === null ? '' : nf(r.fin)) + '</td><td class="r">' + esc(nf(r.litres)) + '</td><td class="r">' + esc(nf(r.prix)) + '</td><td class="r">' + esc(nf(r.montant)) + '</td></tr>'); });
  l.push('<tr class="tot"><td colspan="3">' + esc(tr('Total')) + '</td><td class="r">' + esc(nf(x.litres)) + '</td><td></td><td class="r">' + esc(nf(x.attendu - x.comptoir)) + '</td></tr></table><table>');
  if (x.comptoir) l.push('<tr><td>' + esc(tr('Ventes au comptoir')) + '</td><td class="r">' + esc(money(x.comptoir)) + '</td></tr>');
  l.push('<tr><td>' + esc(tr('Recette attendue')) + '</td><td class="r">' + esc(money(x.attendu)) + '</td></tr><tr><td>' + esc(tr('Espèces')) + '</td><td class="r">' + esc(money(x.especes)) + '</td></tr><tr><td>' + esc(tr('Carte')) + '</td><td class="r">' + esc(money(x.carte)) + '</td></tr><tr><td>' + esc(tr('Bons')) + '</td><td class="r">' + esc(money(x.bons)) + '</td></tr><tr class="tot"><td>' + esc(tr('Écart')) + '</td><td class="r">' + esc(money(x.ecart)) + '</td></tr></table>');
  if (x.note) l.push('<p>' + esc(x.note) + '</p>'); l.push('<div class="sig"><div>' + esc(tr('Pompiste')) + '</div><div>' + esc(tr('Gérant')) + '</div></div>');
  return l.join('');
}
function printPoste(d) { printHtml(posteHtml(d), POSTE_CSS); }
