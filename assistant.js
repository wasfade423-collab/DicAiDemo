/* Moteur local DIC AI : normalisation, BM25, fuzzy, intentions, mémoire. */
(function (root) {
  const knowledge = root.DIC_KNOWLEDGE || (typeof require === 'function' ? require('./knowledge.js') : null);
  if (!knowledge) throw new Error('DIC_KNOWLEDGE manquant');

  const { CHUNKS, SYNONYMS, STOPWORDS, INTENTS } = knowledge;
  const BM25_K1 = 1.45;
  const BM25_B = 0.72;

  function stripAccents(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function normalize(value) {
    return stripAccents(value)
      .toLowerCase()
      .replace(/['’`]/g, ' ')
      .replace(/[^a-z0-9+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const rows = Array.from({ length: a.length + 1 }, (_, i) => i);
    for (let j = 1; j <= b.length; j += 1) {
      let prev = rows[0];
      rows[0] = j;
      for (let i = 1; i <= a.length; i += 1) {
        const current = rows[i];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        rows[i] = Math.min(rows[i] + 1, rows[i - 1] + 1, prev + cost);
        prev = current;
      }
    }
    return rows[a.length];
  }

  function tokenize(value) {
    return normalize(value).split(' ').filter(token => token && !STOPWORDS.has(token) && token.length > 1);
  }

  function unique(list) {
    return [...new Set(list.filter(Boolean))];
  }

  const documents = CHUNKS.map(chunk => {
    const text = [chunk.title, chunk.text, (chunk.keywords || []).join(' '), (chunk.intents || []).join(' ')].join(' ');
    const tokens = tokenize(text);
    const tf = Object.create(null);
    tokens.forEach(token => { tf[token] = (tf[token] || 0) + 1; });
    return { chunk, tokens, tf, length: tokens.length || 1 };
  });

  const avgLength = documents.reduce((sum, doc) => sum + doc.length, 0) / documents.length;
  const df = Object.create(null);
  documents.forEach(doc => {
    unique(doc.tokens).forEach(token => { df[token] = (df[token] || 0) + 1; });
  });
  const vocab = Object.keys(df);

  function idf(token) {
    const freq = df[token] || 0;
    return Math.log(1 + (documents.length - freq + 0.5) / (freq + 0.5));
  }

  function fuzzyLookup(token) {
    if (df[token] || token.length < 4) return token;
    const prefix = vocab
      .filter(candidate => (candidate.startsWith(token) || token.startsWith(candidate)) && Math.abs(candidate.length - token.length) <= 3)
      .sort((a, b) => Math.abs(a.length - token.length) - Math.abs(b.length - token.length))[0];
    if (prefix) return prefix;
    let best = token;
    let bestDistance = token.length >= 7 ? 2 : 1;
    for (const candidate of vocab) {
      if (Math.abs(candidate.length - token.length) > bestDistance) continue;
      const distance = levenshtein(token, candidate);
      if (distance > 0 && distance < bestDistance) {
        best = candidate;
        bestDistance = distance;
      } else if (distance === bestDistance && best === token) {
        best = candidate;
      }
    }
    return best;
  }

  function expandQuery(question) {
    const rawTokens = tokenize(question);
    const expanded = [];
    rawTokens.forEach(token => {
      const corrected = fuzzyLookup(token);
      expanded.push(corrected);
      const extras = SYNONYMS[corrected] || SYNONYMS[token] || [];
      extras.forEach(extra => tokenize(extra).forEach(part => expanded.push(fuzzyLookup(part))));
    });
    const normalized = normalize(question);
    if (normalized.includes('mise a niveau')) expanded.push('mise', 'niveau', 'socle', 'orientation');
    if (normalized.includes('digital innovation')) expanded.push('dic', 'club');
    if (/\bia\b/.test(normalized) || normalized.includes('intelligence artificielle')) expanded.push('ia', 'intelligence', 'artificielle');
    return { tokens: unique(expanded), rawTokens, normalized };
  }

  function detectIntents(normalized) {
    return INTENTS.filter(intent => intent.patterns.some(pattern => pattern.test(normalized))).map(intent => intent.id);
  }

  function bm25(doc, queryTokens) {
    let score = 0;
    queryTokens.forEach(token => {
      const freq = doc.tf[token] || 0;
      if (!freq) return;
      const denom = freq + BM25_K1 * (1 - BM25_B + BM25_B * (doc.length / avgLength));
      score += idf(token) * ((freq * (BM25_K1 + 1)) / denom);
    });
    return score;
  }

  function keywordBoost(chunk, normalized, queryTokens) {
    let boost = 0;
    (chunk.keywords || []).forEach(keyword => {
      const key = normalize(keyword);
      if (key && normalized.includes(key)) boost += key.includes(' ') ? 3.4 : 1.5;
    });
    queryTokens.forEach(token => {
      if ((chunk.keywords || []).some(keyword => normalize(keyword).split(' ').includes(token))) boost += 0.35;
    });
    if (normalize(chunk.title).split(' ').some(token => queryTokens.includes(token))) boost += 0.8;
    return boost;
  }

  function intentBoost(chunk, intents) {
    if (!intents.length) return 0;
    const overlap = (chunk.intents || []).filter(intent => intents.includes(intent)).length;
    return overlap * 2.1;
  }

  function scoreChunks(question, context = {}) {
    const expanded = expandQuery(question);
    const intents = detectIntents(expanded.normalized);
    const history = context.history || [];
    const lastAssistant = [...history].reverse().find(item => item.role === 'assistant');
    const followup = intents.includes('followup') || (expanded.rawTokens.length <= 3 && lastAssistant);
    const ranked = documents.map(doc => {
      let score = bm25(doc, expanded.tokens) + keywordBoost(doc.chunk, expanded.normalized, expanded.tokens) + intentBoost(doc.chunk, intents);
      if (intents.includes(doc.chunk.topic)) score += 2.4;
      if (/\basin\b/.test(expanded.normalized) && doc.chunk.id === 'asin') score += 10;
      if (/\basin\b/.test(expanded.normalized) && doc.chunk.id === 'ia') score -= 12;
      if (expanded.normalized.includes('mise a niveau') && doc.chunk.id === 'mise-a-niveau') score += 8;
      if (expanded.normalized.includes('mise a niveau') && doc.chunk.id === 'ia') score -= 6;
      if (/\bdebutants?\b/.test(expanded.normalized) && doc.chunk.id === 'faq-beginner') score += 8;
      if (/\b(genie logiciel|laravel|react native|fullstack)\b/.test(expanded.normalized) && doc.chunk.topic === 'genie') score += 8;
      if (/\b(english tech lab|tech english|anglais)\b/.test(expanded.normalized) && doc.chunk.topic === 'english') score += 8;
      if (/\b(6 axes|six axes|axes)\b/.test(expanded.normalized) && doc.chunk.id === 'axes') score += 8;
      if (/\b(dic ai|projet dic ai)\b/.test(expanded.normalized) && doc.chunk.id === 'dic-ai-project') score += 7;
      if (/\bprojet dic ai\b|\bavance le projet\b|\bcomment avance\b/.test(expanded.normalized) && doc.chunk.id === 'dicai') score -= 8;
      if (/\b(devlab|miabe|csctf|soracert|liste officielle|hackathons officiels)\b/.test(expanded.normalized) && doc.chunk.id === 'hackathons-officiels') score += 8;
      if (/\b(hackathon ia|hackerlab)\b/.test(expanded.normalized) && /\b2026\b/.test(expanded.normalized) && doc.chunk.id === 'asin') score += 10;
      if (/\bepitnet\b/.test(expanded.normalized) && doc.chunk.id === 'results') score += 10;
      if (/\bdic challenge\b/.test(expanded.normalized) && doc.chunk.id === 'dic-challenge') score += 12;
      const poleTopics = { cyber: 'cyber', ia: 'ia', robotique: 'robotique', genie: 'genie', english: 'english' };
      Object.entries(poleTopics).forEach(([intent, topic]) => {
        if (intents.includes(intent) && doc.chunk.topic !== topic && ['cyber', 'ia', 'robotique', 'genie', 'english'].includes(doc.chunk.topic)) score -= 5;
      });
      if (followup && lastAssistant?.chunkIds?.includes(doc.chunk.id)) score += 2.8;
      if (followup && lastAssistant?.topic && doc.chunk.topic === lastAssistant.topic) score += 1.6;
      if (context.role === 'executive' && doc.chunk.id === 'documents') score += intents.includes('documents') ? 0.6 : 0;
      return { chunk: doc.chunk, score };
    }).sort((a, b) => b.score - a.score);
    return { ranked, intents, expanded, followup, lastAssistant };
  }

  function greetingHtml(context) {
    const name = context.userName && context.userName !== 'Se connecter' ? ` ${context.userName}` : '';
    return `<p>Bonjour${name}. Je suis DIC AI, l’assistant du Digital Innovation Club de l’INSTI Lokossa. Tu peux me demander la mission du club, les ateliers, l’adhésion, le palmarès ou les contacts publics.</p>`;
  }

  function thanksHtml() {
    return '<p>Avec plaisir. Si tu veux, je peux enchaîner sur les pôles, l’adhésion ou le palmarès du DIC.</p>';
  }

  function privateHtml() {
    return '<p>Je n’ai pas cette information. Je ne dispose pas de numéros personnels, ni de coordonnées privées des membres ou du président. Pour un contact public, le site du club indique <b>contact@dic.org</b> et le formulaire d’adhésion <b>https://tally.so/r/aQV8Wq</b>.</p>';
  }

  function unknownHtml() {
    return '<p>Je n’ai pas trouvé cette information dans la base DIC disponible ici. Tu peux me demander l’identité du club, ses missions, les ateliers, l’adhésion, les règles, le bureau, WIT, le palmarès ou les contacts publics.</p>';
  }

  function documentsHtml(context) {
    if (context.role === 'executive') {
      return '<p>Tu peux consulter et gérer le corpus dans <b>Documents du club</b>. Cet espace est réservé au Conseil exécutif. Dans la démo, les PDF illustrent le parcours documentaire et ne sont pas extraits en temps réel.</p>';
    }
    return '<p>La gestion du corpus documentaire est réservée aux membres du Conseil exécutif. Tu peux toutefois consulter les informations du club, les ateliers et les opportunités depuis les autres espaces.</p>';
  }

  function trackingHtml(context) {
    const activity = context.activity;
    if (!activity) {
      return '<p>Le suivi personnel s’affiche après connexion avec un compte de présentation. Dans la démo, chaque membre voit uniquement ses points de conduite, son scoring mensuel et son rang. Ces chiffres sont fictifs.</p>';
    }
    const vigilance = activity.conduct < 4
      ? ' Ton capital de conduite d’exemple est en zone de vigilance.'
      : ' Ton capital de conduite d’exemple est au-dessus du seuil de vigilance.';
    return `<p>Voici ton suivi d’exemple : <b>${activity.conduct} / ${activity.conductMax}</b> points de conduite, <b>${activity.monthlyPoints}</b> points de scoring, rang <b>${activity.rank} / ${activity.cohortSize}</b>.${vigilance}</p><p>Ces chiffres sont fictifs. Tu ne vois que tes propres résultats.</p>`;
  }

  function combineHtml(chunks) {
    return chunks.map(chunk => chunk.html).join('');
  }

  function uniqueCitations(chunks) {
    return unique(chunks.flatMap(chunk => chunk.citations || [])).slice(0, 4);
  }

  function uniqueFollowups(chunks) {
    return unique(chunks.flatMap(chunk => chunk.followups || [])).slice(0, 3);
  }

  function pickChunks(ranked, intents) {
    const best = ranked[0];
    if (!best || best.score < 2.15) return [];
    const selected = [best.chunk];
    ranked.slice(1, 5).forEach(item => {
      if (selected.length >= 3) return;
      const close = item.score >= best.score * 0.78 && item.score >= 2.4;
      const complementary = (item.chunk.intents || []).some(intent => intents.includes(intent) && !(best.chunk.intents || []).includes(intent));
      const sameTopic = item.chunk.topic === best.chunk.topic;
      if ((close && (complementary || sameTopic)) || (complementary && item.score >= best.score * 0.7 && item.score >= 2.6)) selected.push(item.chunk);
    });
    return selected;
  }

  function specialAnswer(question, context, analysis) {
    const { intents, expanded } = analysis;
    if (intents.includes('private') && /\b(telephone|numero|portable|whatsapp)\b/.test(expanded.normalized)) {
      return { html: privateHtml(), citations: ['Contacts publics du DIC'], followups: ['Comment contacter le club ?', 'Qui est le président du DIC ?'], chunkIds: ['contact'], topic: 'contact', confidence: 0.92 };
    }
    if (intents.includes('greeting') && expanded.rawTokens.length <= 3) {
      return { html: greetingHtml(context), citations: ['DIC AI'], followups: ['Quelles sont les missions du DIC ?', 'Comment rejoindre le club ?'], chunkIds: ['identity'], topic: 'identity', confidence: 0.9 };
    }
    if (intents.includes('thanks') && expanded.rawTokens.length <= 4) {
      return { html: thanksHtml(), citations: [], followups: ['Quels sont les pôles du DIC ?'], chunkIds: ['help'], topic: 'dicai', confidence: 0.88 };
    }
    if (intents.includes('documents')) {
      return { html: documentsHtml(context), citations: ['Documents du club · démo'], followups: ['Qui peut gérer les documents ?'], chunkIds: ['documents'], topic: 'documents', confidence: 0.9 };
    }
    if (intents.includes('tracking')) {
      return { html: trackingHtml(context), citations: ['Espace membre · démo'], followups: ['Comment fonctionne la conduite ?'], chunkIds: ['tracking'], topic: 'demo', confidence: 0.9 };
    }
    return null;
  }

  function answer(question, context = {}) {
    const cleaned = String(question || '').trim();
    if (!cleaned) {
      return { html: '<p>Pose une question sur le DIC, par exemple ses missions, ses pôles ou l’adhésion.</p>', citations: [], followups: ['Quelles sont les missions du DIC ?'], chunkIds: [], topic: '', confidence: 0 };
    }
    const analysis = scoreChunks(cleaned, context);
    const special = specialAnswer(cleaned, context, analysis);
    if (special) return special;

    if (analysis.followup && analysis.lastAssistant && analysis.expanded.rawTokens.length <= 4 && analysis.ranked[0]?.score < 3.2) {
      const previous = CHUNKS.filter(chunk => analysis.lastAssistant.chunkIds?.includes(chunk.id));
      if (previous.length) {
        return {
          html: `<p>Pour préciser le point précédent :</p>${combineHtml(previous)}`,
          citations: uniqueCitations(previous),
          followups: uniqueFollowups(previous),
          chunkIds: previous.map(chunk => chunk.id),
          topic: previous[0].topic,
          confidence: 0.7,
        };
      }
    }

    const clubHints = ['dic', 'club', 'insti', 'lokossa', 'pole', 'atelier', 'cyber', 'robot', 'ia', 'membre', 'adhesion', 'wit', 'hackathon', 'ctf', 'assistant', 'genie', 'anglais', 'english', 'axes', 'preparation', 'rag'];
    const hasClubHint = analysis.expanded.tokens.some(token => clubHints.includes(token) || token.startsWith('robot') || token.startsWith('cyber'));
    const selected = pickChunks(analysis.ranked, analysis.intents);
    if (!selected.length || (!analysis.intents.length && !hasClubHint && (analysis.ranked[0]?.score || 0) < 4.2)) {
      return { html: unknownHtml(), citations: [], followups: ['Que peux-tu m’expliquer sur le DIC ?', 'Quelles sont les missions du DIC ?'], chunkIds: [], topic: '', confidence: 0.2 };
    }

    let html = combineHtml(selected);
    if (analysis.intents.includes('greeting')) html = `${greetingHtml(context)}${html}`;
    if (selected.some(chunk => chunk.demoOnly) && !/exemple|demo|fictif/.test(normalize(html))) {
      html += '<p>Les éléments propres à cette démo restent des exemples de présentation.</p>';
    }
    return {
      html,
      citations: uniqueCitations(selected),
      followups: uniqueFollowups(selected),
      chunkIds: selected.map(chunk => chunk.id),
      topic: selected[0].topic,
      confidence: Math.min(0.98, selected[0] ? analysis.ranked[0].score / 12 : 0.3),
    };
  }

  async function answerAsync(question, context = {}) {
    const local = answer(question, context);
    const endpoint = context.llmEndpoint || (typeof localStorage !== 'undefined' ? localStorage.getItem('dic-ai-llm-endpoint') : '');
    if (!endpoint) return local;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context: { role: context.role || 'visitor', userName: context.userName || '' },
          history: (context.history || []).slice(-5),
          evidence: local,
        }),
      });
      if (!response.ok) return local;
      const payload = await response.json();
      if (payload && typeof payload.html === 'string' && payload.html.trim()) {
        return {
          html: payload.html,
          citations: Array.isArray(payload.citations) ? payload.citations : local.citations,
          followups: Array.isArray(payload.followups) ? payload.followups : local.followups,
          chunkIds: local.chunkIds,
          topic: local.topic,
          confidence: local.confidence,
        };
      }
    } catch {
      return local;
    }
    return local;
  }

  const api = { normalize, tokenize, expandQuery, detectIntents, scoreChunks, answer, answerAsync, CHUNKS };
  root.DicAssistant = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
