/* Installation : le navigateur peut signaler « installable » avant la fin du chargement ; on garde l'événement pour le bouton (voir montePied). */
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__bip = e; });
