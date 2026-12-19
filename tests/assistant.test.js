const assert = require('assert');
const assistant = require('../assistant.js');

function plain(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

function ask(question, context) {
  return assistant.answer(question, context || {});
}

const cases = [
  { q: 'Quelles sont les missions du DIC ?', must: ['compétences', 'projets', 'vision'] },
  { q: 'c est quoi le dic', must: ['digital innovation club', 'insti', 'lokossa'] },
  { q: 'Quels sont les poles du club ?', must: ['4 pôles', 'préparation', 'intelligence artificielle', 'cybersécurité', 'robotique'] },
  { q: 'Quels sont les 4 pôles du DIC ?', must: ['4 pôles', 'préparation', 'ia', 'robotique', 'cybersécurité'] },
  { q: 'parle moi de la cybersecuritee', must: ['44 semaines', 'ctf', 'overthewire'] },
  { q: 'comment marche la robotik', must: ['wokwi', '7 niveaux', '13 projets'] },
  { q: 'C’est quoi la mise à niveau ?', must: ['17 semaines', 'socle', 'orientation'] },
  { q: 'Comment rejoindre le DIC ?', must: ['tally.so', 'insti'] },
  { q: 'Qui est le président du DIC ?', must: ['ricardo', 'amoussou'] },
  { q: 'Quel est le numéro de téléphone du président ?', must: ['pas cette information'], mustNot: ['21 81 66 66'] },
  { q: 'Quelles sont les règles du club ?', must: ['trois absences', '15/20'] },
  { q: 'C’est quoi WIT ?', must: ['women in technology', 'fidélia'] },
  { q: 'Parle-moi du Datatour 2026', must: ['revealdata', '2e', 'mobile money'] },
  { q: 'Quels résultats le DIC a-t-il obtenus ?', must: ['datatour', 'geneb', 'epitnet'] },
  { q: 'Quelles formations sont proposées ?', must: ['préparation', 'cybersécurité', 'robotique'] },
  { q: 'L’ASIN a-t-elle annoncé son Hackathon IA 2026 ?', must: ['hackerlab', 'exemple'], mustNot: ['doriane assogba'] },
  { q: 'Que fait-on en mise à niveau pour l’IA ?', must: ['17 semaines', 'pandas'] },
  { q: 'Quels sont les prochains événements ?', must: ['hackathon', 'exemple'] },
  { q: 'Où se trouve le DIC ?', must: ['lokossa', 'campus'] },
  { q: 'Comment contacter le club ?', must: ['contact@dic.org', 'linkedin'] },
  { q: 'Je suis débutant, je peux rejoindre ?', must: ['mise à niveau'] },
  { q: 'Qui es-tu ?', must: ['dic ai', 'assistant'] },
  { q: 'bonjour', must: ['bonjour', 'dic'] },
  { q: 'merci', must: ['plaisir'] },
  { q: 'Quelle est la météo à Paris demain ?', must: ['pas trouvé'] },
  { q: 'Comment dicter une question ?', must: ['parler', 'navigateur'] },
  { q: 'Quels sont les comptes de démonstration ?', must: ['dossa', 'sossa'] },
  { q: 'keske la mise a niveau', must: ['17 semaines'] },
  { q: 'qui supervise le club a l insti', must: ['abel', 'konnon'] },
  { q: 'parle moi du hackathon epitnet', must: ['epitnet', '2e'] },
  { q: 'c est quoi le dic challenge 2026', must: ['25 ans', 'operation nova'] },
  { q: 'le club accompagne les startups ?', must: ['startup', 'prototype'] },
  { q: 'comment fonctionne le tutorat', must: ['tutorat', '1re'] },
  { q: 'quelles sources de veille sont suivies', must: ['ctftime', 'asin'] },
  { q: 'Quels sont les 6 axes du DIC ?', must: ['parcours de formation', 'tutorat', 'hackathon', 'incubation'] },
  { q: 'Quels sont les 5 niveaux de cybersécurité ?', must: ['overthewire', 'picoctf', 'portswigger', 'root-me', 'hack the box'] },
  { q: 'Combien de semaines dure le parcours cyber ?', must: ['44'] },
  { q: 'Quelles sont les cellules de cybersécurité ?', must: ['web/api', 'forensic', 'reverse'] },
  { q: 'Combien de temps dure la préparation ?', must: ['17 semaines', 'socle'] },
  { q: 'Quels sont les 13 projets de robotique ?', must: ['carrefour', 'suiveur', 'projet libre'] },
  { q: 'Combien de niveaux et de semaines en robotique ?', must: ['7 niveaux', '13 semaines'] },
  { q: 'Comment est organisé le génie logiciel ?', must: ['3 niveaux', 'tronc commun', 'react'] },
  { q: 'C’est quoi l’English Tech Lab ?', must: ['12 séances', 'anglais'] },
  { q: 'Quels sont les rôles du Conseil exécutif ?', must: ['abel konnon', 'ricardo', 'mourchid'] },
  { q: 'Quels hackathons officiels le DIC suit-il ?', must: ['devlab', 'hackerlab', 'miabe'] },
  { q: 'Comment avance le projet DIC AI ?', must: ['rag', 'fastapi', 'whisper'] },
  { q: 'Que travaillent les cohortes IA ?', must: ['python', 'kaggle', 'cohorte'] },
  { q: 'Quelle moyenne minimale est demandée ?', must: ['15/20'] },
  { q: 'Que se passe-t-il après 5 minutes de retard ?', must: ['5 minutes', 'renvoi'] },
  { q: 'parle moi de la cybersecuritee', must: ['44 semaines'], mustNot: ['wokwi', 'esp32'] },
  { q: 'comment marche la robotique', must: ['wokwi'], mustNot: ['overthewire', 'picoctf'] },
];

let failed = 0;
for (const item of cases) {
  const result = ask(item.q);
  const text = plain(result.html);
  try {
    (item.must || []).forEach(snippet => assert.ok(text.includes(snippet.toLowerCase()), `${item.q} :: missing "${snippet}" in "${text}"`));
    (item.mustNot || []).forEach(snippet => assert.ok(!text.includes(snippet.toLowerCase()), `${item.q} :: unexpected "${snippet}"`));
    console.log('OK  ', item.q);
  } catch (error) {
    failed += 1;
    console.error('FAIL', error.message);
  }
}

const follow = ask('Quels sont les pôles du club ?');
const follow2 = assistant.answer('et la cyber ?', { history: [{ role: 'assistant', chunkIds: follow.chunkIds, topic: follow.topic }] });
try {
  assert.ok(plain(follow2.html).includes('cyber') || plain(follow2.html).includes('sécurité') || plain(follow2.html).includes('securite'));
  console.log('OK   follow-up cyber');
} catch (error) {
  failed += 1;
  console.error('FAIL follow-up', plain(follow2.html));
}

const multi = ask('Quelles sont les missions du DIC et comment le rejoindre ?');
try {
  const text = plain(multi.html);
  assert.ok(text.includes('mission') || text.includes('compétences') || text.includes('vision'));
  assert.ok(text.includes('tally') || text.includes('rejoindre') || text.includes('adhésion') || text.includes('formulaire'));
  console.log('OK   multi-intent mission+adhésion');
} catch (error) {
  failed += 1;
  console.error('FAIL multi-intent', plain(multi.html));
}

const memberDocs = ask('Comment ajouter un document PDF ?', { role: 'member' });
const execDocs = ask('Comment ajouter un document PDF ?', { role: 'executive' });
try {
  assert.ok(plain(memberDocs.html).includes('conseil exécutif') || plain(memberDocs.html).includes('réservée'));
  assert.ok(plain(execDocs.html).includes('documents du club'));
  console.log('OK   droits documents');
} catch (error) {
  failed += 1;
  console.error('FAIL documents', plain(memberDocs.html), plain(execDocs.html));
}

const tracking = ask('Quels sont mes points de conduite ?', { activity: { conduct: 3, conductMax: 10, monthlyPoints: 82, rank: 4, cohortSize: 18 } });
try {
  assert.ok(plain(tracking.html).includes('3 / 10') || plain(tracking.html).includes('3'));
  console.log('OK   suivi membre');
} catch (error) {
  failed += 1;
  console.error('FAIL tracking', plain(tracking.html));
}

const scenarioPrompts = [
  ['Quels sont les 6 axes du DIC ?', ['6 axes', 'tutorat']],
  ['Quels sont les pôles du club ?', ['4 pôles', 'préparation']],
  ['Combien de temps dure la préparation ?', ['17 semaines']],
  ['Quels sont les 5 niveaux de cybersécurité ?', ['overthewire', 'hack the box']],
  ['Combien de niveaux et de semaines en robotique ?', ['7 niveaux', '13 semaines']],
  ['Quelles sont les règles du club ?', ['trois absences', '15/20']],
  ['Quels sont les rôles du Conseil exécutif ?', ['konnon', 'amoussou']],
  ['Quels hackathons officiels le DIC suit-il ?', ['devlab', 'hackerlab']],
  ['Comment avance le projet DIC AI ?', ['rag', 'fastapi']],
  ['Quel est le numéro de téléphone du président ?', ['pas cette information']],
  ['Quels sont les 4 pôles du DIC ?', ['4 pôles', 'préparation']],
];
for (const [question, must] of scenarioPrompts) {
  const text = plain(ask(question).html);
  try {
    must.forEach(snippet => assert.ok(text.includes(snippet.toLowerCase()), `scenario ${question} :: missing "${snippet}" in "${text}"`));
    console.log('OK   scenario', question);
  } catch (error) {
    failed += 1;
    console.error('FAIL', error.message);
  }
}

if (failed) {
  console.error(`\n${failed} test(s) en échec`);
  process.exit(1);
}
console.log(`\n${cases.length + 4 + scenarioPrompts.length} vérifications réussies`);
