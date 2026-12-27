const assert = require('node:assert');
const { nouvellePartie, agir, avancer, score, virageOuvert } = require('./jeu.js');

// Place un objet juste devant le joueur et avance jusqu'à le dépasser.
function vide() {
  const p = nouvellePartie();
  p.prochaine = p.virage.z = 1e9;
  return p;
}
function essai(type, gestes = [], attente = 0) {
  const p = vide();
  gestes.forEach(g => agir(p, g));
  for (let t = 0; t < attente; t += 0.01) avancer(p, 0.01);
  p.objets = [{ type, voie: 1, z: 1 }];
  for (let i = 0; i < 20; i++) avancer(p, 0.01);
  return p;
}

assert(essai('barriere').fini);
assert(!essai('barriere', ['haut'], 0.15).fini, 'sauter passe la barrière');
assert(essai('portique').fini);
assert(essai('portique', ['haut'], 0.15).fini);
assert(!essai('portique', ['bas']).fini, 'glisser passe le portique');
assert(!essai('portique', ['haut', 'bas'], 0.2).fini, 'glissade demandée en plein saut');
assert(essai('bloc', ['haut'], 0.15).fini);
assert(!essai('bloc', ['gauche']).fini);

const cote = essai('bloc', ['gauche']);
cote.objets = [{ type: 'bloc', voie: 1, z: -0.5 }];
agir(cote, 'droite');
avancer(cote, 0.01);
assert(cote.fini, 'entrer dans un bloc par le côté fait tomber');

const p = essai('piece');
assert.strictEqual(p.pieces, 1);
assert.strictEqual(score(p), Math.floor(p.dist) + 10);

const q = nouvellePartie();
['gauche', 'gauche'].forEach(g => agir(q, g));
assert.strictEqual(q.voie, 0);

// Aimant : prend les pièces des autres voies, puis s'arrête.
const a = essai('aimant');
assert(a.aimant > 7);
a.objets = [{ type: 'piece', voie: 0, z: 0.1 }, { type: 'piece', voie: 2, z: 0.1 }];
avancer(a, 0.02);
assert.strictEqual(a.pieces, 2);
for (let i = 0; i < 450; i++) avancer(a, 0.02);
assert.strictEqual(a.aimant, 0);
a.objets = [{ type: 'piece', voie: 0, z: 0.1 }];
avancer(a, 0.02);
assert.strictEqual(a.pieces, 2);

// Bouclier : un choc absorbé, pas deux.
const b = essai('bouclier');
b.objets = [{ type: 'bloc', voie: 1, z: 0.1 }];
assert(avancer(b, 0.02).includes('protege') && !b.fini && !b.bouclier);
b.objets = [{ type: 'bloc', voie: 1, z: 0.1 }];
avancer(b, 0.02);
assert(b.fini);

// Virages.
function virage(geste, bouclier = false, z = 5) {
  const p = vide();
  p.virage = { z, sens: 1, pris: false };
  p.bouclier = bouclier;
  if (geste) agir(p, geste);
  for (let i = 0; i < 50; i++) avancer(p, 0.02);
  return p;
}
assert(!virage('droite').fini && virage('droite').voie === 1, 'bon sens : tourne sans changer de voie');
assert(virage('gauche').fini, 'mauvais sens');
assert(virage().fini, 'virage manqué');
assert(!virage(null, true).fini && !virage(null, true).bouclier, 'le bouclier fait tourner');
assert.strictEqual(virage('droite', false, 60).voie, 2, 'trop loin : change de voie');

// Sur une longue course : jamais trois obstacles sur la même rangée.
let graine = 1, virages = 0;
const r = nouvellePartie(() => (graine = (graine * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 20000; i++) {
  if (r.fini) { r.fini = false; r.objets = r.objets.filter(o => o.z > 0.01); }
  if (virageOuvert(r)) {
    assert(!r.objets.some(o => o.type !== 'piece' && o.z > 0 && o.z < r.virage.z + 15), 'zone dégagée au virage');
    agir(r, r.virage.sens < 0 ? 'gauche' : 'droite');
  }
  if (avancer(r, 0.02).includes('virage')) virages++;
  const rangees = {};
  for (const o of r.objets) if (['barriere', 'portique', 'bloc'].includes(o.type)) rangees[o.z.toFixed(3)] = (rangees[o.z.toFixed(3)] || 0) + 1;
  assert(Object.values(rangees).every(n => n < 3));
}
assert(r.vitesse === 28 && virages > 20);
console.log('OK');
