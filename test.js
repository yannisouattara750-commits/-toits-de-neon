const assert = require('node:assert');
const { nouvellePartie, agir, avancer, score } = require('./jeu.js');

// Place un objet juste devant le joueur et avance jusqu'à le dépasser.
function essai(type, gestes = [], attente = 0) {
  const p = nouvellePartie();
  p.prochaine = 1e9;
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

// Sur une longue course : jamais trois obstacles sur la même rangée.
let graine = 1;
const r = nouvellePartie(() => (graine = (graine * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 20000; i++) {
  if (r.fini) { r.fini = false; r.objets = r.objets.filter(o => o.z > 0.01); }
  avancer(r, 0.02);
  const rangees = {};
  for (const o of r.objets) if (o.type !== 'piece') rangees[o.z.toFixed(3)] = (rangees[o.z.toFixed(3)] || 0) + 1;
  assert(Object.values(rangees).every(n => n < 3));
}
assert(r.vitesse === 28);
console.log('OK');
