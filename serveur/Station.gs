/** Configuration de la station : carburants et prix, cuves, pompes et pistolets (gérant). Un élément déjà utilisé est archivé plutôt que supprimé. */
var Station = (function () {
  function admin(u) { return u && u.role === 'admin'; }
  function actifs(l) { return l.filter(function (x) { return x.actif === '1'; }); }
  function carburants() { return Store.readTable('Carburants').map(function (c) { c.prix = num_(c.prix); c.ordre = num_(c.ordre); c.actif = c.actif === '1'; return c; }).sort(function (a, b) { return a.ordre - b.ordre; }); }
  function cuves() { return Store.readTable('Cuves').map(function (c) { c.capacite = num_(c.capacite); c.initial = num_(c.initial); c.seuil = num_(c.seuil); c.actif = c.actif === '1'; return c; }); }
  function pompes() { return Store.readTable('Pompes').map(function (c) { c.actif = c.actif === '1'; return c; }); }
  function pistolets() { return Store.readTable('Pistolets').map(function (c) { c.indexe = num_(c.indexe); c.actif = c.actif === '1'; return c; }); }
  function configuration() { return { carburants: carburants(), cuves: cuves(), pompes: pompes(), pistolets: pistolets() }; }

  function trouver(table, id, msg) { var r = Store.readTable(table).filter(function (x) { return x.id === id; })[0]; if (!r) throw httpErr_(msg); return r; }
  function nomOk(v, msg) { var n = clip_(v, 60); if (n.length < 1) throw httpErr_(msg); return n; }

  function carburantSave(u, o) {
    o = o || {}; var nom = nomOk(o.nom, 'Nom du carburant obligatoire'); var prix = round2_(num_(o.prix)); if (!(prix > 0)) throw httpErr_('Prix invalide');
    var rows = Store.readTable('Carburants'); var c = o.id ? rows.filter(function (x) { return x.id === o.id; })[0] : null; if (o.id && !c) throw httpErr_('Carburant introuvable');
    if (rows.some(function (x) { return x.nom.toLowerCase() === nom.toLowerCase() && (!c || x.id !== c.id) && x.actif === '1'; })) throw httpErr_('Ce carburant existe déjà');
    c = c || { id: newId_('G'), ordre: String(rows.length + 1), actif: '1' };
    c.nom = nom; c.prix = String(prix); c.couleur = /^#[0-9a-fA-F]{6}$/.test(o.couleur || '') ? o.couleur : (c.couleur || '#1E5AA8'); if (o.actif !== undefined) c.actif = bool_(o.actif) ? '1' : '0';
    Store.upsert('Carburants', c); return configuration().carburants.filter(function (x) { return x.id === c.id; })[0];
  }
  function carburantDelete(u, id) {
    var c = trouver('Carburants', id, 'Carburant introuvable');
    var used = Store.readTable('Cuves').some(function (x) { return x.carburant_id === id; }) || Store.readTable('Pistolets').some(function (x) { return x.carburant_id === id; });
    if (used) { c.actif = '0'; Store.upsert('Carburants', c); return { archive: id }; }
    Store.remove('Carburants', id); return { supprime: id };
  }
  function cuveSave(u, o) {
    o = o || {}; var nom = nomOk(o.nom, 'Nom de la cuve obligatoire'); trouver('Carburants', o.carburant_id, 'Carburant introuvable');
    var cap = round2_(num_(o.capacite)); if (!(cap > 0)) throw httpErr_('Capacité invalide'); var ini = round2_(num_(o.initial)); if (ini < 0 || ini > cap) throw httpErr_('Volume initial invalide (de 0 à la capacité)');
    var seuil = round2_(num_(o.seuil)); if (seuil < 0 || seuil > cap) throw httpErr_('Seuil invalide');
    var rows = Store.readTable('Cuves'); var c = o.id ? rows.filter(function (x) { return x.id === o.id; })[0] : null; if (o.id && !c) throw httpErr_('Cuve introuvable');
    if (c && c.carburant_id !== o.carburant_id && Store.readTable('Pistolets').some(function (p) { return p.cuve_id === c.id && p.actif === '1'; })) throw httpErr_('Des pistolets sont reliés à cette cuve : changez-les d\'abord');
    c = c || { id: newId_('T'), actif: '1' };
    c.nom = nom; c.carburant_id = o.carburant_id; c.capacite = String(cap); c.seuil = String(seuil); if (!o.id || o.initial !== undefined) c.initial = String(ini); if (o.actif !== undefined) c.actif = bool_(o.actif) ? '1' : '0';
    Store.upsert('Cuves', c); return configuration().cuves.filter(function (x) { return x.id === c.id; })[0];
  }
  function cuveDelete(u, id) {
    var c = trouver('Cuves', id, 'Cuve introuvable');
    var used = Store.readTable('Pistolets').some(function (x) { return x.cuve_id === id; }) || Store.readTable('Livraisons').some(function (x) { return x.cuve_id === id; }) || Store.readTable('Jaugeages').some(function (x) { return x.cuve_id === id; });
    if (used) { c.actif = '0'; Store.upsert('Cuves', c); return { archive: id }; }
    Store.remove('Cuves', id); return { supprime: id };
  }
  function pompeSave(u, o) {
    o = o || {}; var nom = nomOk(o.nom, 'Nom de la pompe obligatoire'); var rows = Store.readTable('Pompes'); var p = o.id ? rows.filter(function (x) { return x.id === o.id; })[0] : null; if (o.id && !p) throw httpErr_('Pompe introuvable');
    p = p || { id: newId_('P'), actif: '1' }; p.nom = nom; if (o.actif !== undefined) p.actif = bool_(o.actif) ? '1' : '0'; Store.upsert('Pompes', p); return configuration().pompes.filter(function (x) { return x.id === p.id; })[0];
  }
  function pompeDelete(u, id) {
    var p = trouver('Pompes', id, 'Pompe introuvable'); var ps = Store.readTable('Pistolets').filter(function (x) { return x.pompe_id === id; });
    if (ps.some(function (x) { return usedNozzle(x.id); })) { p.actif = '0'; Store.upsert('Pompes', p); ps.forEach(function (x) { x.actif = '0'; }); Store.upsertMany('Pistolets', ps); return { archive: id }; }
    ps.forEach(function (x) { Store.remove('Pistolets', x.id); }); Store.remove('Pompes', id); return { supprime: id };
  }
  function usedNozzle(id) { return Store.readTable('Releves').some(function (r) { return r.pistolet_id === id; }); }
  function pistoletSave(u, o) {
    o = o || {}; var nom = nomOk(o.nom, 'Nom du pistolet obligatoire'); trouver('Pompes', o.pompe_id, 'Pompe introuvable'); var cu = trouver('Cuves', o.cuve_id, 'Cuve introuvable');
    var f = trouver('Carburants', o.carburant_id || cu.carburant_id, 'Carburant introuvable'); if (cu.carburant_id !== f.id) throw httpErr_('La cuve ne contient pas ce carburant');
    var rows = Store.readTable('Pistolets'); var p = o.id ? rows.filter(function (x) { return x.id === o.id; })[0] : null; if (o.id && !p) throw httpErr_('Pistolet introuvable');
    if (p && usedNozzle(p.id) && (p.cuve_id !== o.cuve_id)) throw httpErr_('Ce pistolet a déjà servi : créez-en un nouveau pour changer de cuve');
    var idx = round2_(num_(o.indexe)); if (idx < 0) throw httpErr_('Index invalide');
    if (p && usedNozzle(p.id) && o.indexe !== undefined && idx !== num_(p.indexe) && !admin(u)) throw httpErr_('Accès refusé', 'FORBIDDEN');
    p = p || { id: newId_('N'), actif: '1', indexe: '0' }; p.pompe_id = o.pompe_id; p.nom = nom; p.carburant_id = f.id; p.cuve_id = cu.id; if (o.indexe !== undefined) p.indexe = String(idx); if (o.actif !== undefined) p.actif = bool_(o.actif) ? '1' : '0';
    Store.upsert('Pistolets', p); return configuration().pistolets.filter(function (x) { return x.id === p.id; })[0];
  }
  function pistoletDelete(u, id) {
    var p = trouver('Pistolets', id, 'Pistolet introuvable');
    if (usedNozzle(id)) { p.actif = '0'; Store.upsert('Pistolets', p); return { archive: id }; }
    Store.remove('Pistolets', id); return { supprime: id };
  }
  return { configuration: configuration, carburants: carburants, cuves: cuves, pompes: pompes, pistolets: pistolets, carburantSave: carburantSave, carburantDelete: carburantDelete, cuveSave: cuveSave, cuveDelete: cuveDelete, pompeSave: pompeSave, pompeDelete: pompeDelete, pistoletSave: pistoletSave, pistoletDelete: pistoletDelete, actifs: actifs };
})();
