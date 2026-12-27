// Dessin en pseudo-3D : caméra derrière le coureur, z = mètres devant lui.
function creerRendu(toile) {
  const c = toile.getContext('2d');
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const C = { encre: '#170f38', indigo: '#2b2160', violet: '#6b3f8f', soleil: '#ff8a3d',
    turquoise: '#2fd6c4', creme: '#fff1d6', rose: '#e8607a' };
  let L, H, horizon, sol, voie, xVisuel = 1, temps = 0;

  function taille() {
    const d = Math.min(devicePixelRatio || 1, 2);
    L = innerWidth; H = innerHeight;
    toile.width = L * d; toile.height = H * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    horizon = H * 0.36; sol = H * 0.84;
    voie = Math.min(L * 0.3, H * 0.17);
  }
  addEventListener('resize', taille);
  taille();

  const echelle = z => 6 / (6 + z);
  // Point du monde : x en largeurs de voie depuis le centre, h en largeurs de voie au-dessus du toit.
  const point = (x, z, h = 0) => {
    const s = echelle(z);
    return [L / 2 + x * voie * s, horizon + (sol - horizon) * s - h * voie * s];
  };

  function forme(points, couleur) {
    c.beginPath();
    points.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
    c.closePath();
    c.fillStyle = couleur;
    c.fill();
  }
  const mur = (x1, x2, z, h1, h2, couleur) =>
    forme([point(x1, z, h1), point(x2, z, h1), point(x2, z, h2), point(x1, z, h2)], couleur);

  function ciel() {
    const g = c.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, C.indigo); g.addColorStop(0.55, C.violet); g.addColorStop(1, C.soleil);
    c.fillStyle = g; c.fillRect(0, 0, L, horizon + 1);
    c.fillStyle = C.creme;
    c.beginPath(); c.arc(L / 2, horizon, Math.min(L, H) * 0.17, Math.PI, 0); c.fill();
    // Silhouette lointaine, toujours la même (formule, pas de hasard).
    for (let i = 0, x = 0; x < L; i++) {
      const l = 18 + (i * 37) % 30, h = H * (0.03 + ((i * 53) % 11) / 100);
      c.fillStyle = C.indigo; c.fillRect(x, horizon - h, l, h);
      c.fillStyle = C.turquoise; c.fillRect(x + l / 2 - 1, horizon - h - 8, 2, 8);
      x += l + 2;
    }
  }

  function decor(dist) {
    c.fillStyle = C.encre; c.fillRect(0, horizon, L, H - horizon);
    // Tours de part et d'autre, du fond vers l'avant.
    const pas = 9, n0 = Math.floor(dist / pas);
    for (let n = n0 + 11; n >= n0; n--) {
      const z = n * pas - dist;
      if (z < -4) continue;
      for (const cote of [-1, 1]) {
        const k = (n * 7 + (cote > 0 ? 3 : 0)) % 5;
        const x1 = cote * (2.7 + k * 0.25), x2 = x1 + cote * 2.2, h = 1.2 + k * 0.8;
        mur(x1, x2, z, -3, h, k % 2 ? C.indigo : '#3d2a72');
        forme([point(x1, z, h), point(x1, z + 4, h), point(x1, z + 4, -3), point(x1, z, -3)], '#21184d');
        for (let e = 0; e < h; e += 0.55) {
          mur(x1 + cote * 0.3, x1 + cote * 1.8, z, e, e + 0.14, (k + Math.round(e * 2)) % 3 ? C.turquoise : C.soleil);
        }
      }
    }
    // Toit : piste, dalles qui défilent et séparations de voies.
    forme([point(-1.6, 90), point(1.6, 90), point(1.6, -4), point(-1.6, -4)], '#4a3a82');
    for (let z = 6 - (dist % 6); z < 90; z += 6) mur(-1.6, 1.6, z, 0, 0.05, '#6c58a8');
    c.lineWidth = 3;
    for (const [x, couleur] of [[-1.6, C.turquoise], [-0.5, C.creme], [0.5, C.creme], [1.6, C.turquoise]]) {
      c.strokeStyle = couleur; c.beginPath(); c.moveTo(...point(x, 90)); c.lineTo(...point(x, -4)); c.stroke();
    }
  }

  // Chaque obstacle a sa propre silhouette : lisible sans distinguer les couleurs.
  function objet(o) {
    const x = o.voie - 1, z = o.z, s = echelle(z);
    if (o.type === 'piece') {
      const [px, py] = point(x, z, 0.35);
      c.fillStyle = C.creme; c.strokeStyle = C.soleil; c.lineWidth = 5 * s;
      c.beginPath(); c.ellipse(px, py, voie * 0.14 * s * (0.45 + 0.55 * Math.abs(Math.cos(temps * 4 + z))), voie * 0.14 * s, 0, 0, 7);
      c.fill(); c.stroke();
    } else if (o.type === 'barriere') {
      mur(x - 0.38, x - 0.3, z, 0, 0.3, C.creme); mur(x + 0.3, x + 0.38, z, 0, 0.3, C.creme);
      mur(x - 0.45, x + 0.45, z, 0.22, 0.5, C.soleil);
      for (let i = -0.45; i < 0.3; i += 0.3) {
        forme([point(x + i, z, 0.22), point(x + i + 0.13, z, 0.22), point(x + i + 0.25, z, 0.5), point(x + i + 0.12, z, 0.5)], C.encre);
      }
    } else if (o.type === 'portique') {
      mur(x - 0.48, x - 0.4, z, 0, 1.5, C.creme); mur(x + 0.4, x + 0.48, z, 0, 1.5, C.creme);
      mur(x - 0.48, x + 0.48, z, 1.3, 1.5, C.creme);
      for (const h of [0.62, 0.84, 1.06]) mur(x - 0.4, x + 0.4, z, h, h + 0.09, C.rose);
      forme([point(x - 0.14, z, 1.46), point(x + 0.14, z, 1.46), point(x, z, 1.33)], C.encre);
    } else {
      mur(x - 0.44, x + 0.44, z, 0, 1.35, C.turquoise);
      forme([point(x - 0.44, z, 1.35), point(x - 0.44, z + 1.5, 1.35), point(x + 0.44, z + 1.5, 1.35), point(x + 0.44, z, 1.35)], '#a5efe6');
      c.strokeStyle = C.encre; c.lineWidth = 9 * s; c.beginPath();
      c.moveTo(...point(x - 0.3, z, 0.2)); c.lineTo(...point(x + 0.3, z, 1.15));
      c.moveTo(...point(x + 0.3, z, 0.2)); c.lineTo(...point(x - 0.3, z, 1.15));
      c.stroke();
    }
  }

  function coureur(p, anime) {
    const u = voie, x = L / 2 + (xVisuel - 1) * voie, y = sol - p.y * voie * 0.7;
    const glisse = p.glisse > 0 && p.y === 0;
    const pas = anime && !glisse && p.y === 0 ? Math.sin(p.dist * 2.4) : 0;
    const boite = (dx, dy, l, h, couleur) => {
      c.fillStyle = couleur; c.beginPath(); (c.roundRect || c.rect).call(c, x + dx * u, y + dy * u, l * u, h * u, u * 0.06); c.fill();
    };
    c.fillStyle = 'rgb(23 15 56 / .5)';
    c.beginPath(); c.ellipse(x, sol, u * 0.3, u * 0.07, 0, 0, 7); c.fill();
    const haut = glisse ? -0.38 : -0.8;
    if (!glisse) {
      boite(-0.17, -0.34, 0.13, 0.34 - Math.max(0, pas) * 0.13, C.creme);
      boite(0.04, -0.34, 0.13, 0.34 - Math.max(0, -pas) * 0.13, C.creme);
    }
    boite(-0.23, haut, 0.46, glisse ? 0.34 : 0.5, C.soleil);
    boite(-0.14, haut + 0.1, 0.28, 0.2, C.encre); // sac
    c.fillStyle = C.encre; c.beginPath(); c.arc(x, y + (haut - 0.14) * u, u * 0.16, 0, 7); c.fill();
    boite(-0.16, haut - 0.17, 0.32, 0.05, C.turquoise);
    const vent = calme.matches ? 0 : Math.sin(temps * 14) * 0.08;
    forme([[x + u * 0.05, y + haut * u], [x + u * 0.46, y + (haut - 0.06 + vent) * u], [x + u * 0.1, y + (haut + 0.09) * u]], C.turquoise);
  }

  return function dessiner(p, dt, anime) {
    if (anime) temps += dt;
    xVisuel += (p.voie - xVisuel) * Math.min(1, dt * 18);
    c.clearRect(0, 0, L, H);
    ciel();
    decor(p.dist);
    const tries = [...p.objets].sort((a, b) => b.z - a.z);
    tries.filter(o => o.z > 0).forEach(objet);
    coureur(p, anime);
    tries.filter(o => o.z <= 0).forEach(objet);
  };
}
