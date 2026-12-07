// CayuOS · démarrage
import { D, load, on, VERSION } from './ui/data.js';
import { $, X, toast, applyTheme } from './ui/common.js';
import './ui/apps.js';
import './ui/settings.js';
import './ui/media.js';
import './ui/cursor.js';
import { renderHome } from './ui/home.js';
import { launchOS } from './ui/desktop.js';

X.launch = launchOS;
// pas de zoom à deux doigts ni au double tap : l'app se comporte comme un écran d'ordinateur
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
$('#launch').onclick = launchOS;

(async () => {
  let res = { migrated: false };
  try { res = await load(); } catch (e) { console.error(e); toast('Impossible de charger vos fichiers. Rechargez la page.'); return; }
  applyTheme();
  renderHome();
  if (res.migrated === '0.2') toast('CayuOS passe en version ' + VERSION + ' : vos fichiers ont été transférés vers le nouveau stockage.');
  else if (res.migrated === '0.3') toast('Nouvelle organisation : « Accueil » et « Mes fichiers », avec des dossiers Textes, Classeurs et Présentations. Vos fichiers n’ont pas bougé.');
  if (!D.persistent) toast('Stockage temporaire : vos fichiers ne seront pas conservés dans ce navigateur.');
  on((kind, info) => { if (kind === 'error') toast(info.msg); });
  if (location.hash === '#bureau') launchOS();
})();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
