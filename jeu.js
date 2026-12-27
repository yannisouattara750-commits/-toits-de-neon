// Logique du jeu, sans affichage : distances en mètres, temps en secondes.
(function () {
  const G = 26, SAUT = 9, GLISSE = 0.65, HORIZON = 90;

  function nouvellePartie(hasard = Math.random) {
    return { hasard, voie: 1, y: 0, vy: 0, glisse: 0, dist: 0, pieces: 0,
      vitesse: 12, prochaine: 30, objets: [], fini: false };
  }

  function agir(p, geste) {
    if (p.fini) return;
    if (geste === 'gauche') p.voie = Math.max(0, p.voie - 1);
    if (geste === 'droite') p.voie = Math.min(2, p.voie + 1);
    if (geste === 'haut' && p.y === 0) { p.vy = SAUT; p.glisse = 0; }
    if (geste === 'bas') {
      if (p.y > 0 || p.vy > 0) p.vy = -SAUT * 1.5; // retombe vite puis glisse
      p.glisse = GLISSE;
    }
  }

  // Une rangée : 1 ou 2 obstacles, donc toujours au moins une voie libre.
  function rangee(p, z) {
    const h = p.hasard;
    const voies = [0, 1, 2];
    const prendre = () => voies.splice(Math.floor(h() * voies.length), 1)[0];
    const nb = h() < Math.min(0.2 + p.dist / 1500, 0.65) ? 2 : 1;
    for (let i = 0; i < nb; i++) {
      p.objets.push({ type: ['barriere', 'portique', 'bloc'][Math.floor(h() * 3)], voie: prendre(), z });
    }
    if (h() < 0.7) {
      const voie = prendre();
      for (let i = 0; i < 4; i++) p.objets.push({ type: 'piece', voie, z: z - 3 + i * 2 });
    }
  }

  function heurte(p, type) {
    if (type === 'barriere') return p.y < 0.6;
    if (type === 'portique') return p.glisse === 0 || p.y > 0.3;
    return true;
  }

  // Avance d'un pas et renvoie les événements ('piece', 'choc').
  function avancer(p, dt) {
    const evenements = [];
    if (p.fini) return evenements;
    p.vitesse = Math.min(12 + p.dist * 0.012, 28);
    const pas = p.vitesse * dt;
    p.dist += pas;
    if (p.y > 0 || p.vy > 0) {
      p.vy -= G * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
      if (p.y === 0) p.vy = 0;
    }
    // La glissade demandée en l'air ne s'écoule qu'une fois au sol.
    if (p.y === 0) p.glisse = Math.max(0, p.glisse - dt);

    for (const o of p.objets) {
      const avant = o.z;
      o.z -= pas;
      // Le bloc a 1,5 m de profondeur : on peut aussi y entrer par le côté.
      const touche = o.z <= 0 && (avant > 0 || (o.type === 'bloc' && o.z > -1.5));
      if (touche && o.voie === p.voie && !o.pris) {
        if (o.type === 'piece') { o.pris = true; p.pieces++; evenements.push('piece'); }
        else if (heurte(p, o.type)) { p.fini = true; evenements.push('choc'); o.z = 0.01; break; }
      }
    }
    p.objets = p.objets.filter(o => o.z > -5 && !o.pris);

    p.prochaine -= pas;
    while (p.prochaine < HORIZON) {
      rangee(p, p.prochaine);
      p.prochaine += Math.max(14, p.vitesse * 0.95) + p.hasard() * 6;
    }
    return evenements;
  }

  const score = p => Math.floor(p.dist) + p.pieces * 10;

  const api = { nouvellePartie, agir, avancer, score };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Jeu = api;
})();
