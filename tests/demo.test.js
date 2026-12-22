const test = require('node:test');
const assert = require('node:assert');
const { creer } = require(process.env.POMPA_BACKEND === 'php' ? './aide-php' : './aide');
const app = creer(); const { call, env, ok, fail } = app; const T = {};
const jour = (decalageMs) => new Date(Date.now() + decalageMs).toLocaleDateString('sv-SE', { timeZone: 'Africa/Algiers' });

test('démo : comptes demo / demo, station fictive datée d\'aujourd\'hui', () => {
  env.props.INSTALL_KEY = 'secret-123';
  ok(call(null, 'install', 'ed@t.fr', 'editeurpw1', 'Éditeur', 'secret-123'));
  fail(call(null, 'login', 'demo', 'mauvais', ''), /Code entreprise|incorrect/);
  const g = ok(call(null, 'login', 'demo', 'demo', ''));
  assert.strictEqual(g.user.role, 'admin'); T.g = g.token;
  const postes = ok(call(T.g, 'postes', { du: '2000-01-01' }));
  assert.ok(postes.length >= 12, 'au moins deux semaines… de postes : ' + postes.length);
  const jours = [...new Set(postes.map((p) => p.jour))].sort();
  assert.strictEqual(jours[jours.length - 1], jour(0), 'le dernier jour est aujourd\'hui');
  assert.strictEqual(postes.filter((p) => p.statut === 'ouvert').length, 1, 'un poste en cours');
  assert.strictEqual(ok(call(T.g, 'me')).code, 'DEMO');
  assert.strictEqual(ok(call(null, 'login', 'demo-chef', 'demo', '')).user.role, 'chef');
  const p = ok(call(null, 'demo', 'demo-pompiste')); assert.strictEqual(p.user.role, 'agent');
  assert.strictEqual(ok(call(null, 'demo')).user.role, 'admin');
  assert.strictEqual(ok(call(null, 'entreprises')).entreprises.length, 0, 'la démo n\'est pas dans « Ils nous font confiance »');
  fail(call(null, 'demo', 'ed@t.fr'), /incorrect/);
});

test('démo : la remise à zéro du lendemain reconstruit la station', () => {
  const avant = ok(call(T.g, 'postes', { du: '2000-01-01' })).map((p) => p.id);
  env.decalage += 86400000; // le lendemain (les sessions durent 6 h : on se reconnecte)
  const g2 = ok(call(null, 'login', 'demo', 'demo', '')).token;
  const apres = ok(call(g2, 'postes', { du: '2000-01-01' }));
  assert.ok(apres.length >= 12);
  assert.strictEqual([...new Set(apres.map((p) => p.jour))].sort().pop(), jour(86400000));
  assert.ok(!apres.some((p) => avant.includes(p.id)), 'données refaites, aucune trace de la veille');
  env.decalage = 0;
});
