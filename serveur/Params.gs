/** Réglages de la station (onglet « Params » : clé / valeur). Les valeurs absentes prennent la valeur par défaut. */
var Params = (function () {
  var DEFAUTS = {
    prestataire_nom: '',            // nom de la station
    devise: 'DA',
    adresse: '', tel: '', email: '', nif: '',
    tolerance_caisse: '100',        // écart de caisse toléré par poste (dans la devise) : au-delà, alerte
    tolerance_cuve: '50',           // écart toléré entre jauge et stock théorique (litres) : au-delà, alerte
    seuil_defaut: '5',              // alerte de stock bas par défaut (produits)
    stock_negatif: '0',             // 1 = vendre au comptoir même sans stock
    modele: '',                     // petite | standard | grande (vide = pas encore configurée)
    emoji: '⛽'
  };
  function get() {
    var p = Object.assign({}, DEFAUTS);
    Store.readTable('Params').forEach(function (r) { if (r.cle in DEFAUTS) p[r.cle] = r.valeur; });
    return p;
  }
  function set(patch) {
    patch = patch || {}; var rows = Store.readTable('Params'); var upd = [];
    Object.keys(patch).forEach(function (k) {
      if (!(k in DEFAUTS)) return;
      var v = clip_(patch[k], 200); var r = rows.filter(function (x) { return x.cle === k; })[0];
      if (r) { r.valeur = v; upd.push(r); } else upd.push({ cle: k, valeur: v });
    });
    Store.upsertMany('Params', upd);
    return get();
  }
  // Valeurs contrôlées (réglages envoyés par la page).
  function save(user, o) {
    o = o || {}; var out = {};
    ['prestataire_nom', 'adresse', 'tel', 'email', 'nif', 'emoji', 'devise'].forEach(function (k) { if (o[k] !== undefined) out[k] = clip_(o[k], 120); });
    ['tolerance_caisse', 'tolerance_cuve', 'seuil_defaut'].forEach(function (k) {
      if (o[k] === undefined) return; var n = num_(o[k]); if (n < 0 || n > 1000000) throw httpErr_('Valeur invalide : ' + k); out[k] = String(n);
    });
    if (o.stock_negatif !== undefined) out.stock_negatif = bool_(o.stock_negatif) ? '1' : '0';
    if (out.prestataire_nom !== undefined && out.prestataire_nom.length < 2) throw httpErr_('Nom de la station obligatoire');
    if (out.devise !== undefined && !out.devise) throw httpErr_('Devise obligatoire');
    return set(out);
  }
  return { get: get, set: set, save: save, DEFAUTS: DEFAUTS };
})();
