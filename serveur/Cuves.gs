/**
 * Cuves : stock théorique et jaugeage (mesure réelle à la jauge).
 * Stock théorique = dernier jaugeage (sinon volume initial) + carburant reçu depuis − litres vendus (postes clos) depuis.
 * L'écart d'un jaugeage = volume mesuré − stock théorique au moment de la mesure : négatif = perte (évaporation, fuite, vol, erreur de saisie).
 */
var Cuves = (function () {
  function staff(u) { return u && (u.role === 'admin' || u.role === 'chef'); }
  // Données nécessaires au calcul, lues une seule fois pour toutes les cuves.
  function charger() {
    var jaug = Store.readTable('Jaugeages'); var cu = Store.readTable('Cuves').filter(function (c) { return c.actif === '1'; });
    var tous = cu.length && cu.every(function (c) { return jaug.some(function (j) { return j.cuve_id === c.id; }); });
    var min = ''; if (tous) cu.forEach(function (c) { var d = lastOf(jaug, c.id).date; if (!min || d < min) min = d; });
    var jour = min ? Dates.addDays(min.slice(0, 10), -2) : '';
    return { jaug: jaug, liv: Store.readTable('Livraisons'), rel: min ? Store.readWhile('Releves', function (r) { return r.jour >= jour; }) : Store.readTable('Releves') };
  }
  function lastOf(jaug, id) { return jaug.filter(function (j) { return j.cuve_id === id; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; })[0] || null; }
  function theorique(c, d, jusque) {
    var dip = lastOf(d.jaug, c.id); var depuis = dip ? dip.date : ''; var vol = dip ? num_(dip.mesure) : num_(c.initial);
    d.liv.forEach(function (l) { if (l.cuve_id === c.id && l.date > depuis && (!jusque || l.date <= jusque)) vol += num_(l.recu); });
    d.rel.forEach(function (r) { if (r.cuve_id === c.id && r.fin !== '' && r.date > depuis && (!jusque || r.date <= jusque)) vol -= num_(r.litres); });
    return round2_(vol);
  }
  function vue(c, d) {
    var cap = num_(c.capacite); var th = theorique(c, d); var dip = lastOf(d.jaug, c.id); var tol = num_(Params.get().tolerance_cuve);
    return { id: c.id, nom: c.nom, carburant_id: c.carburant_id, capacite: cap, seuil: num_(c.seuil), initial: num_(c.initial), actif: c.actif === '1', theorique: th, niveau: cap ? Math.max(0, Math.min(100, round2_(th / cap * 100))) : 0, bas: th <= num_(c.seuil), place: round2_(Math.max(0, cap - th)),
      dernier: dip ? { date: dip.date, mesure: num_(dip.mesure), ecart: num_(dip.ecart), alerte: Math.abs(num_(dip.ecart)) > tol } : null };
  }
  function liste(u) { var d = charger(); return Store.readTable('Cuves').filter(function (c) { return c.actif === '1'; }).map(function (c) { return vue(c, d); }); }
  function une(id) { var c = Store.readTable('Cuves').filter(function (x) { return x.id === id; })[0]; if (!c) throw httpErr_('Cuve introuvable'); return c; }

  function jaugeageCreer(u, o) {
    o = o || {}; var c = une(o.cuve_id); var m = round2_(num_(o.mesure)); if (!(o.mesure !== '' && o.mesure !== undefined && m >= 0)) throw httpErr_('Volume mesuré invalide');
    if (m > num_(c.capacite) * 1.02) throw httpErr_('Le volume mesuré dépasse la capacité de la cuve');
    var d = charger(); var th = theorique(c, d); var j = { id: newId_('J'), date: Dates.now(), jour: Dates.today(), cuve_id: c.id, cuve_nom: c.nom, mesure: String(m), theorique: String(th), ecart: String(round2_(m - th)), agent_nom: u.nom, note: clip_(o.note, 200) };
    Store.append('Jaugeages', j); return typed(j);
  }
  function typed(j) { var o = Object.assign({}, j); ['mesure', 'theorique', 'ecart'].forEach(function (k) { o[k] = num_(j[k]); }); return o; }
  function jaugeages(u, o) {
    o = o || {}; var du = Dates.valid(o.du) ? o.du : Dates.addDays(Dates.today(), -30); var au = Dates.valid(o.au) ? o.au : Dates.today();
    var rows = Store.readWhile('Jaugeages', function (j) { return j.jour >= du; }).filter(function (j) { return j.jour <= au; });
    if (o.cuve_id) rows = rows.filter(function (j) { return j.cuve_id === o.cuve_id; });
    return rows.reverse().slice(0, 300).map(typed);
  }
  return { liste: liste, jaugeageCreer: jaugeageCreer, jaugeages: jaugeages, theorique: theorique, charger: charger, vue: vue, une: une };
})();
