// Envoi des e-mails par SMTP authentifié (version PHP) : serveur SMTP factice local.
const test = require('node:test');
const assert = require('node:assert');
const net = require('node:net');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const PHP = process.env.POMPA_BACKEND === 'php';

function serveurFactice(refuserAuth) {
  const recu = { cmds: [], data: '' };
  const srv = net.createServer((s) => {
    let mode = 'cmd'; let tampon = ''; s.write('220 test ESMTP\r\n');
    s.on('data', (d) => {
      tampon += d.toString();
      for (;;) {
        if (mode === 'data') { const i = tampon.indexOf('\r\n.\r\n'); if (i < 0) return; recu.data = tampon.slice(0, i); tampon = tampon.slice(i + 5); mode = 'cmd'; s.write('250 ok\r\n'); continue; }
        const i = tampon.indexOf('\r\n'); if (i < 0) return; const l = tampon.slice(0, i); tampon = tampon.slice(i + 2); recu.cmds.push(l);
        if (/^EHLO/.test(l)) s.write('250-test\r\n250 AUTH LOGIN\r\n'); else if (l === 'AUTH LOGIN') s.write('334 VXNlcm5hbWU6\r\n');
        else if (recu.cmds.length && /^AUTH LOGIN$/.test(recu.cmds[recu.cmds.length - 2] || '')) s.write('334 UGFzc3dvcmQ6\r\n');
        else if (recu.cmds[recu.cmds.length - 2] && Buffer.from(recu.cmds[recu.cmds.length - 2], 'base64').toString() === 'pompa@jawladev.com' && !/^(MAIL|RCPT|DATA|QUIT)/.test(l)) s.write(refuserAuth ? '535 refusé\r\n' : '235 ok\r\n');
        else if (/^MAIL|^RCPT/.test(l)) s.write('250 ok\r\n'); else if (l === 'DATA') { s.write('354 go\r\n'); mode = 'data'; } else if (l === 'QUIT') { s.write('221 bye\r\n'); s.end(); }
      }
    });
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, recu, port: srv.address().port })));
}
const envoyer = (port) => new Promise((resolve) => {
  const code = `require '${path.join(__dirname, '..', 'php', 'inc', 'bootstrap.php')}'; Cfg::$conf = ['mail_from' => 'no-reply@pompa.jawladev.com', 'smtp' => ['host' => '127.0.0.1', 'port' => ${port}, 'secure' => 'none', 'user' => 'pompa@jawladev.com', 'pass' => 'secret-smtp']];
    Mail::send(['to' => 'dest@exemple.org', 'subject' => 'Votre essai de Pompa — École', 'body' => "Bonjour\\n.ligne avec un point", 'cta' => ['label' => 'Choisir', 'url' => 'https://pompa.jawladev.com/?c=X&invitation=abc']]); echo 'fini';`;
  const r = require('node:child_process').spawn('php', ['-r', code], { stdio: ['ignore', 'pipe', 'pipe'] }); let err = ''; r.stderr.on('data', (d) => { err += d; }); r.on('close', () => resolve(err));
});

test('SMTP : authentification, expéditeur = la boîte, message complet', { skip: !PHP && 'version PHP uniquement' }, async () => {
  const { srv, recu, port } = await serveurFactice(false); const err = await envoyer(port); srv.close();
  assert.ok(recu.cmds.includes('MAIL FROM:<pompa@jawladev.com>'), 'expéditeur : ' + recu.cmds.join(' | '));
  assert.ok(recu.cmds.includes('RCPT TO:<dest@exemple.org>'));
  assert.ok(recu.cmds.includes(Buffer.from('pompa@jawladev.com').toString('base64')) && recu.cmds.includes(Buffer.from('secret-smtp').toString('base64')));
  assert.match(recu.data, /^From: Pompa <pompa@jawladev.com>/m); assert.match(recu.data, /^To: dest@exemple.org/m); assert.match(recu.data, /Subject: =\?UTF-8\?B\?/);
  const corps = Buffer.from(recu.data.split('\r\n\r\n').slice(1).join('').replace(/\s/g, ''), 'base64').toString('utf8'); assert.match(corps, /invitation=abc/); assert.match(corps, /\.ligne avec un point/);
  assert.doesNotMatch(err, /secret-smtp/, 'le mot de passe n\'est jamais journalisé');
});

test('SMTP : authentification refusée → erreur journalisée sans mot de passe', { skip: !PHP && 'version PHP uniquement' }, async () => {
  const { srv, port } = await serveurFactice(true); const err = await envoyer(port); srv.close();
  assert.match(err, /535/); assert.doesNotMatch(err, /secret-smtp|c2VjcmV0/);
});
