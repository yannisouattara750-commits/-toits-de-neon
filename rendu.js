// Coureurs : différences visuelles seulement, aucun avantage en jeu.
const PERSOS = [
  { id: 'nova', nom: 'Nova', prix: 0, corps: '#ff8a3d', jambes: '#fff1d6', casque: '#170f38', visiere: '#2fd6c4', echarpe: '#2fd6c4' },
  { id: 'brio', nom: 'Brio', prix: 100, corps: '#2fd6c4', jambes: '#fff1d6', casque: '#fff1d6', visiere: '#170f38', echarpe: '#ff8a3d', accessoire: 'antennes' },
  { id: 'volta', nom: 'Volta', prix: 250, corps: '#e8607a', jambes: '#170f38', casque: '#2fd6c4', visiere: '#170f38', echarpe: '#fff1d6', accessoire: 'crete' },
  { id: 'aster', nom: 'Aster', prix: 500, corps: '#fff1d6', jambes: '#ff8a3d', casque: '#ff8a3d', visiere: '#170f38', echarpe: '#e8607a', accessoire: 'ailes' },
];

// x, y : point au sol entre les pieds ; u : taille d'une voie en pixels.
function dessinerCoureur(c, perso, x, y, u, { glisse = false, pas = 0, vent = 0 } = {}) {
  const boite = (dx, dy, l, h, couleur) => {
    c.fillStyle = couleur; c.beginPath(); (c.roundRect || c.rect).call(c, x + dx * u, y + dy * u, l * u, h * u, u * 0.06); c.fill();
  };
  const triangle = (couleur, ...pts) => {
    c.fillStyle = couleur; c.beginPath();
    pts.forEach(([dx, dy]) => c.lineTo(x + dx * u, y + dy * u));
    c.fill();
  };
  const haut = glisse ? -0.38 : -0.8;
  if (perso.accessoire === 'ailes') {
    for (const k of [-1, 1]) triangle(perso.echarpe, [k * 0.2, haut + 0.05], [k * 0.44, haut - 0.08], [k * 0.38, haut + 0.32], [k * 0.2, haut + 0.24]);
  }
  if (!glisse) {
    boite(-0.17, -0.34, 0.13, 0.34 - Math.max(0, pas) * 0.13, perso.jambes);
    boite(0.04, -0.34, 0.13, 0.34 - Math.max(0, -pas) * 0.13, perso.jambes);
  }
  boite(-0.23, haut, 0.46, glisse ? 0.34 : 0.5, perso.corps);
  boite(-0.14, haut + 0.1, 0.28, 0.2, '#170f38'); // sac
  if (perso.accessoire === 'antennes') {
    boite(-0.12, haut - 0.42, 0.04, 0.2, perso.casque); boite(0.08, haut - 0.42, 0.04, 0.2, perso.casque);
    boite(-0.14, haut - 0.46, 0.08, 0.08, perso.echarpe); boite(0.06, haut - 0.46, 0.08, 0.08, perso.echarpe);
  }
  if (perso.accessoire === 'crete') triangle(perso.corps, [-0.1, haut - 0.24], [-0.04, haut - 0.46], [0, haut - 0.34], [0.06, haut - 0.46], [0.1, haut - 0.24]);
  c.fillStyle = perso.casque; c.beginPath(); c.arc(x, y + (haut - 0.14) * u, u * 0.16, 0, 7); c.fill();
  boite(-0.16, haut - 0.17, 0.32, 0.05, perso.visiere);
  triangle(perso.echarpe, [0.05, haut], [0.46, haut - 0.06 + vent], [0.1, haut + 0.09]);
}

// Dessin en pseudo-3D : caméra derrière le coureur, z = mètres devant lui.
function creerRendu(toile) {
  const c = toile.getContext('2d');
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const C = { encre: '#170f38', indigo: '#2b2160', violet: '#6b3f8f', soleil: '#ff8a3d',
    turquoise: '#2fd6c4', creme: '#fff1d6', rose: '#e8607a' };
  let L, H, horizon, sol, voie, xVisuel = 1, temps = 0, pivot = 0, virageVu;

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
  // Pendant un virage, le lointain balaie l'écran puis revient en place (pivot : de ±1 à 0).
  // Point du monde : x en largeurs de voie depuis le centre, h en largeurs de voie au-dessus du toit.
  const point = (x, z, h = 0) => {
    const s = echelle(z);
    return [L / 2 + x * voie * s + pivot * L * (1 - s), horizon + (sol - horizon) * s - h * voie * s];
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

  // Bout du toit : façade en face, toit qui part sur le côté, panneau fléché.
  function croisement({ z, sens, pris }) {
    mur(-5, 5, z + 6, -3, 1.1, C.indigo);
    forme([point(0, z + 3), point(sens * 14, z + 3), point(sens * 14, z - 1.5), point(0, z - 1.5)], '#4a3a82');
    c.strokeStyle = C.turquoise; c.lineWidth = 3;
    c.beginPath(); c.moveTo(...point(-sens * 1.6, z + 3)); c.lineTo(...point(sens * 14, z + 3)); c.stroke();
    mur(-1.3, -1.2, z + 3, 0, 0.6, C.creme); mur(1.2, 1.3, z + 3, 0, 0.6, C.creme);
    mur(-1.6, 1.6, z + 3, 0.55, 1.65, pris ? C.turquoise : C.soleil);
    for (const x of [-0.95, 0, 0.95]) {
      const f = (dx, h) => point(x + sens * dx, z + 3, h);
      forme([f(-0.3, 0.75), f(0, 0.75), f(0.35, 1.1), f(0, 1.45), f(-0.3, 1.45), f(0.05, 1.1)], C.encre);
    }
  }

  function decor(dist, virage) {
    const bout = Math.min(90, virage.z + 3);
    let croise = bout === 90;
    c.fillStyle = C.encre; c.fillRect(0, horizon, L, H - horizon);
    // Tours de part et d'autre, du fond vers l'avant.
    const pas = 9, n0 = Math.floor(dist / pas);
    for (let n = n0 + 11; n >= n0; n--) {
      const z = n * pas - dist;
      if (z < -4) continue;
      if (!croise && z < bout) { croisement(virage); croise = true; }
      for (const cote of [-1, 1]) {
        if (cote === virage.sens && z + 4 > virage.z - 2 && z < bout) continue; // passage du toit de côté
        const k = (n * 7 + (cote > 0 ? 3 : 0)) % 5;
        const x1 = cote * (2.7 + k * 0.25), x2 = x1 + cote * 2.2, h = 1.2 + k * 0.8;
        mur(x1, x2, z, -3, h, k % 2 ? C.indigo : '#3d2a72');
        forme([point(x1, z, h), point(x1, z + 4, h), point(x1, z + 4, -3), point(x1, z, -3)], '#21184d');
        for (let e = 0; e < h; e += 0.55) {
          mur(x1 + cote * 0.3, x1 + cote * 1.8, z, e, e + 0.14, (k + Math.round(e * 2)) % 3 ? C.turquoise : C.soleil);
        }
      }
    }
    if (!croise) croisement(virage);
    // Toit : piste, dalles qui défilent et séparations de voies.
    forme([point(-1.6, bout), point(1.6, bout), point(1.6, -4), point(-1.6, -4)], '#4a3a82');
    for (let z = 6 - (dist % 6); z < bout; z += 6) mur(-1.6, 1.6, z, 0, 0.05, '#6c58a8');
    const finLignes = bout === 90 ? 90 : Math.max(-3.9, virage.z - 1.5);
    c.lineWidth = 3;
    for (const [x, couleur] of [[-1.6, C.turquoise], [-0.5, C.creme], [0.5, C.creme], [1.6, C.turquoise]]) {
      c.strokeStyle = couleur; c.beginPath(); c.moveTo(...point(x, finLignes)); c.lineTo(...point(x, -4)); c.stroke();
    }
  }

  // Chaque obstacle a sa propre silhouette : lisible sans distinguer les couleurs.
  function objet(o, p) {
    const z = o.z, s = echelle(z);
    // Avec l'aimant, les pièces proches filent vers le coureur.
    const tire = o.type === 'piece' && p.aimant > 0 ? Math.min(1, Math.max(0, 1 - z / 10)) : 0;
    const x = o.voie - 1 + (p.voie - o.voie) * tire;
    if (o.type === 'piece') {
      const [px, py] = point(x, z, 0.35);
      c.fillStyle = C.creme; c.strokeStyle = C.soleil; c.lineWidth = 5 * s;
      c.beginPath(); c.ellipse(px, py, voie * 0.14 * s * (0.45 + 0.55 * Math.abs(Math.cos(temps * 4 + z))), voie * 0.14 * s, 0, 0, 7);
      c.fill(); c.stroke();
    } else if (o.type === 'aimant') {
      // Fer à cheval, pointes en haut.
      const [px, py] = point(x, z, 0.45), r = voie * 0.2 * s;
      c.lineWidth = r * 0.75;
      c.strokeStyle = C.rose; c.beginPath(); c.moveTo(px - r, py - r); c.lineTo(px - r, py); c.arc(px, py, r, Math.PI, 0, true); c.lineTo(px + r, py - r); c.stroke();
      c.strokeStyle = C.creme; c.beginPath(); c.moveTo(px - r, py - r * 1.5); c.lineTo(px - r, py - r); c.moveTo(px + r, py - r * 1.5); c.lineTo(px + r, py - r); c.stroke();
    } else if (o.type === 'bouclier') {
      const ecu = (k, couleur) => forme([[-0.26, 0.28], [0, 0.36], [0.26, 0.28], [0.22, -0.08], [0, -0.32], [-0.22, -0.08]]
        .map(([dx, h]) => point(x + dx * k, z, 0.5 + h * k)), couleur);
      ecu(1, C.creme); ecu(0.78, C.encre); ecu(0.45, C.turquoise);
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

  function coureur(p, anime, perso) {
    const u = voie, x = L / 2 + (xVisuel - 1) * voie, y = sol - p.y * voie * 0.7;
    const glisse = p.glisse > 0 && p.y === 0;
    const pas = anime && !glisse && p.y === 0 ? Math.sin(p.dist * 2.4) : 0;
    c.fillStyle = 'rgb(23 15 56 / .5)';
    c.beginPath(); c.ellipse(x, sol, u * 0.3, u * 0.07, 0, 0, 7); c.fill();
    dessinerCoureur(c, perso, x, y, u, { glisse, pas, vent: calme.matches ? 0 : Math.sin(temps * 14) * 0.08 });
    if (p.bouclier) {
      c.strokeStyle = C.creme; c.lineWidth = 4;
      c.beginPath(); c.ellipse(x, y - u * (glisse ? 0.28 : 0.52), u * 0.46, u * (glisse ? 0.4 : 0.66), 0, 0, 7); c.stroke();
    }
  }

  return function dessiner(p, dt, anime, perso) {
    if (p.virage !== virageVu) {
      if (virageVu && virageVu.z <= 0 && !calme.matches) pivot = virageVu.sens;
      virageVu = p.virage;
    }
    if (anime) pivot = Math.sign(pivot) * Math.max(0, Math.abs(pivot) - dt / 0.35);
    if (anime) temps += dt;
    xVisuel += (p.voie - xVisuel) * Math.min(1, dt * 18);
    c.clearRect(0, 0, L, H);
    ciel();
    decor(p.dist, p.virage);
    const tries = p.objets.filter(o => o.z < p.virage.z).sort((a, b) => b.z - a.z);
    tries.filter(o => o.z > 0).forEach(o => objet(o, p));
    coureur(p, anime, perso);
    tries.filter(o => o.z <= 0).forEach(o => objet(o, p));
  };
}
