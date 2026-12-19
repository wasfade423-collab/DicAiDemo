(() => {
  const KEYS = { user: 'dic-ai-preview-user-v3', theme: 'dic-ai-preview-theme-v2', docs: 'dic-ai-preview-docs-v2' };
  const demoUsers = {
    'dossa emmanuel': { id: 'dossa emmanuel', name: 'DOSSA Emmanuel', password: '1234', role: 'member', title: 'Membre', initial: 'D' },
    'sossa victoire': { id: 'sossa victoire', name: 'SOSSA Victoire', password: '4321', role: 'executive', title: 'Conseil exécutif', initial: 'S' },
  };
  const memberActivity = {
    'dossa emmanuel': { conduct: 3, conductMax: 10, monthlyPoints: 82, rank: 4, cohortSize: 18, pole: 'Pôle du membre connecté', period: 'Mois en cours' },
    'sossa victoire': { conduct: 7, conductMax: 10, monthlyPoints: 115, rank: 2, cohortSize: 18, pole: 'Pôle du membre connecté', period: 'Mois en cours' },
  };
  const baseDocs = [
    { name: 'Presentation_Digital_Innovation_Club.pdf', size: '1,8 Mo', pages: 8, topic: 'Mission du club' },
    { name: 'Guide_des_poles_DIC.pdf', size: '940 Ko', pages: 12, topic: 'IA, cybersécurité et robotique' },
    { name: 'Reglement_et_fonctionnement.pdf', size: '620 Ko', pages: 6, topic: 'Organisation du club' },
    { name: 'FAQ_nouveaux_membres.pdf', size: '420 Ko', pages: 4, topic: 'Adhésion et activités' },
  ];
  const opportunities = [
    { title: 'Hackathon IA 2026', source: 'ASIN', category: 'Hackathon', place: 'Cotonou · format hybride', dates: '20–22 janvier 2027', deadline: '12 janvier 2027', status: 'Inscriptions ouvertes', description: 'Rencontre dédiée à l’intelligence artificielle et aux solutions numériques pour les communautés locales.', tone: 'blue' },
    { title: 'Challenge cybersécurité étudiant', source: 'MTN Bénin', category: 'Concours', place: 'En ligne', dates: '24 janvier 2027', deadline: '18 janvier 2027', status: 'À venir', description: 'Challenge de sécurité informatique destiné aux étudiants et aux clubs technologiques.', tone: 'gold' },
    { title: 'Atelier Cloud & DevOps', source: 'GDG Bénin', category: 'Formation', place: 'Cotonou', dates: '27 janvier 2027', deadline: '21 janvier 2027', status: 'Places disponibles', description: 'Session pratique autour du déploiement d’applications et des outils cloud.', tone: 'blue' },
    { title: 'Compétition robotique inter-écoles', source: 'Celtis', category: 'Robotique', place: 'Lokossa', dates: '8 février 2027', deadline: '2 février 2027', status: 'À venir', description: 'Rencontre consacrée à la robotique et aux systèmes embarqués pour les clubs étudiants.', tone: 'gold' },
  ];
  const scenarios = [
    { title: 'Missions du club', text: 'Demander les objectifs et les activités du DIC.', prompt: 'Quelles sont les missions du DIC ?', expected: 'Réponse synthétique et références documentaires.' },
    { title: 'Découvrir les pôles', text: 'Explorer les domaines IA, cybersécurité et robotique.', prompt: 'Quels sont les pôles du club ?', expected: 'Présentation des trois pôles.' },
    { title: 'Veille ASIN', text: 'Interroger l’assistant sur le Hackathon IA 2026.', prompt: 'L’ASIN a-t-elle annoncé son Hackathon IA 2026 ?', expected: 'Réponse avec date et statut affichés dans l’aperçu.' },
    { title: 'Formation', text: 'Rechercher un atelier technologique à venir.', prompt: 'Quelles formations sont proposées ?', expected: 'Mise en avant de l’atelier Cloud & DevOps.' },
    { title: 'Question hors corpus', text: 'Vérifier la réponse quand l’information n’est pas disponible.', prompt: 'Quel est le numéro de téléphone du président ?', expected: 'L’assistant indique qu’il ne dispose pas de cette information.' },
    { title: 'Accès aux documents', text: 'Vérifier la différence de droits entre les deux profils.', action: 'documents', expected: 'Gestion documentaire visible pour le Conseil exécutif.' },
    { title: 'Parcours vocal', text: 'Préremplir une question puis écouter une réponse.', prompt: 'Quels sont les prochains événements ?', voice: true, expected: 'Question vocale illustrée et lecture via le navigateur.' },
    { title: 'Recherche et filtres', text: 'Filtrer les opportunités par catégorie ou mot-clé.', action: 'opportunities', expected: 'Les résultats se mettent à jour selon les filtres.' },
    { title: 'Conduite et scoring', text: 'Voir son alerte de conduite et son rang mensuel personnel.', action: 'tracking', expected: 'Le membre ne voit que ses propres points et son rang.' },
  ];
  const state = {
    userId: localStorage.getItem(KEYS.user) || '',
    role: 'member',
    theme: localStorage.getItem(KEYS.theme) || 'light',
    page: 'assistant',
    docs: loadDocs(),
    messages: [],
    miniMessages: [],
    opportunityQuery: '',
    category: 'Toutes',
    widgetOpen: false,
    recognition: null,
    listening: false,
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const pageRoot = $('#pageRoot');
  const pageTitles = { assistant: 'Assistant', opportunities: 'Veille & opportunités', documents: 'Documents du club', tracking: 'Mon activité', scenarios: 'Parcours de présentation' };
  const navItems = [
    { id: 'assistant', label: 'Assistant', icon: 'i-spark' },
    { id: 'opportunities', label: 'Veille & opportunités', icon: 'i-calendar' },
    { id: 'tracking', label: 'Mon activité', icon: 'i-grid', authenticated: true },
    { id: 'documents', label: 'Documents du club', icon: 'i-file', executive: true },
    { id: 'scenarios', label: 'Parcours de présentation', icon: 'i-check' },
  ];
  if (demoUsers[state.userId]) state.role = demoUsers[state.userId].role;

  function icon(name, extra = '') { return `<svg class="icon ${extra}" aria-hidden="true"><use href="#${name}"></use></svg>`; }
  function esc(value) { return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); }
  function loadDocs() { try { return JSON.parse(localStorage.getItem(KEYS.docs)) || baseDocs.map(doc => ({ ...doc })); } catch { return baseDocs.map(doc => ({ ...doc })); } }
  function saveDocs() { try { localStorage.setItem(KEYS.docs, JSON.stringify(state.docs)); } catch { toast('Le navigateur ne permet pas de conserver la liste.'); } }
  function currentRole() { return demoUsers[state.userId] || { name: 'Se connecter', title: 'Session fermée', initial: 'D' }; }
  function authenticate(username, password) {
    const account = demoUsers[String(username).trim().toLocaleLowerCase('fr')];
    if (!account || account.password !== password) {
      $('#loginError').textContent = 'Nom ou mot de passe incorrect. Vérifie les identifiants et réessaie.';
      $('#loginError').hidden = false;
      return;
    }
    state.userId = account.id;
    state.role = account.role;
    localStorage.setItem(KEYS.user, account.id);
    $('#profileModal').hidden = true;
    $('#loginError').hidden = true;
    if (state.role !== 'executive' && state.page === 'documents') state.page = 'assistant';
    render();
    toast(`Connecté en tant que ${account.name} · ${account.title}.`);
  }
  function logout() {
    state.userId = '';
    state.role = 'member';
    state.page = 'assistant';
    localStorage.removeItem(KEYS.user);
    $('#profileModal').hidden = false;
    $('#loginName').value = '';
    $('#loginPassword').value = '';
    $('#loginError').hidden = true;
    render();
    updateLoginModal();
  }
  function updateLoginModal() {
    const connected = Boolean(demoUsers[state.userId]);
    $('#profileModal').classList.toggle('authenticated', connected);
    $('#logoutButton').hidden = !connected;
    $('.modal-close', $('#profileModal')).hidden = !connected;
    $('#loginName').value = '';
    $('#loginPassword').value = '';
    $('#loginError').hidden = true;
    $('#loginError').textContent = '';
    $('#profileModalTitle').textContent = connected ? 'Changer de compte' : 'Connexion à DIC AI';
    $('.modal-intro', $('#profileModal')).textContent = connected
      ? `Connecté en tant que ${demoUsers[state.userId].name}. Saisis les identifiants d’un autre compte pour changer de profil.`
      : 'Connecte-toi avec l’un des comptes de présentation pour accéder aux espaces correspondant à son profil.';
  }
  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(KEYS.theme, theme);
    const dark = theme === 'dark';
    $('#themeIcon use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    $('#themeToggle').setAttribute('aria-label', dark ? 'Activer le thème clair' : 'Activer le thème sombre');
    $('#themeToggle').title = dark ? 'Passer au thème clair' : 'Passer au thème sombre';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101722' : '#f5f7fb';
  }
  function updateProfile() {
    const role = currentRole();
    $('#profileName').textContent = role.name;
    $('#profileRole').textContent = role.title;
    $('#profileAvatar').textContent = role.initial;
    $('#topAvatar').textContent = role.initial;
    $('#topAccountName').textContent = role.name;
  }
  function renderNav() {
    $('#primaryNav').innerHTML = navItems.filter(item => (!item.executive || state.role === 'executive') && (!item.authenticated || Boolean(state.userId))).map(item =>
      `<button class="nav-link ${state.page === item.id ? 'active' : ''}" data-page="${item.id}">${icon(item.icon)}<span>${item.label}</span></button>`
    ).join('');
    $$('.nav-link').forEach(button => button.addEventListener('click', () => navigate(button.dataset.page)));
  }
  function navigate(page) {
    if (page === 'tracking' && !demoUsers[state.userId]) { openRoleModal(); toast('Connecte-toi pour consulter ton activité.'); return; }
    if (page === 'documents' && state.role !== 'executive') {
      openRoleModal();
      toast('La gestion des documents est réservée au Conseil exécutif.');
      return;
    }
    state.page = page;
    $('#sidebar').classList.remove('open');
    render();
  }
  function render() {
    renderNav();
    updateProfile();
    $('#pageLabel').textContent = pageTitles[state.page];
    setTheme(state.theme);
    pageRoot.innerHTML = state.page === 'assistant' ? assistantPage() : state.page === 'opportunities' ? opportunitiesPage() : state.page === 'documents' ? documentsPage() : state.page === 'tracking' ? trackingPage() : scenariosPage();
    if (state.page === 'assistant' && demoUsers[state.userId]) $('.dashboard-grid', pageRoot).insertAdjacentHTML('beforebegin', trackingSummary());
    bindPage();
    renderWidget();
  }
  function heading(eyebrow, title, description, action = '') {
    return `<header class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${action ? `<div class="heading-actions">${action}</div>` : ''}</header>`;
  }
  function metric(label, value, note, symbol) {
    return `<div class="metric"><div class="metric-label"><span>${label}</span>${icon(symbol)}</div><div class="metric-value">${value}</div><div class="metric-foot">${note}</div></div>`;
  }
  function trackingSummary() {
    const activity = memberActivity[state.userId];
    if (!activity) return '';
    const danger = activity.conduct < 4;
    return `<section class="member-summary card"><div class="member-summary-head"><div><div class="eyebrow">TON ESPACE PERSONNEL</div><h2>Ton suivi au DIC</h2></div><button class="button small" data-nav="tracking">Voir mon suivi ${icon('i-chevron')}</button></div><div class="member-stat-grid"><article class="member-stat ${danger ? 'at-risk' : ''}"><div class="member-stat-title"><span>Conduite</span><span class="sample-mark">Exemple</span></div><div class="member-stat-value">${activity.conduct}<small> / ${activity.conductMax} points</small></div><div class="score-track"><span style="width:${activity.conduct / activity.conductMax * 100}%"></span></div>${danger ? `<div class="conduct-alert"><b>Point de vigilance</b><span>Tu as moins de 4 points. À zéro, la règle du club prévoit l’exclusion.</span></div>` : '<div class="member-stat-note">Ton capital de conduite actuel.</div>'}</article><article class="member-stat"><div class="member-stat-title"><span>Scoring · ${esc(activity.period)}</span><span class="sample-mark">Exemple</span></div><div class="member-score-layout"><div class="member-stat-value">${activity.monthlyPoints}<small> points</small></div><div class="member-rank"><span>Ton rang</span><b>${activity.rank}<small> / ${activity.cohortSize}</small></b></div></div><div class="member-stat-note">Points obtenus aux compétitions et défis du mois · ${esc(activity.pole)}.</div></article></div><div class="privacy-note">Tu vois uniquement tes propres points et ton rang. Le classement des autres membres n’est pas affiché.</div></section>`;
  }
  function trackingPage() {
    const activity = memberActivity[state.userId];
    if (!activity) return `${heading('ESPACE MEMBRE','Connecte-toi pour voir ton suivi.','Tes points de conduite et ton scoring personnel s’affichent après connexion.')}<button class="button primary" id="openLogin">Se connecter</button>`;
    const danger = activity.conduct < 4;
    return `${heading('ESPACE MEMBRE','Ton activité au DIC.','Retrouve tes points de conduite et ton résultat personnel du mois.')}${trackingSummary()}<div class="tracking-explain"><section class="card"><div class="card-header"><h2>Conduite</h2><span class="sample-mark">Donnée d’exemple</span></div><div class="card-body"><p>Chaque membre commence avec un capital de 10 points. Des points sont retirés en cas de faux pas. À zéro, la règle du club prévoit l’exclusion.</p><p>Le seuil de vigilance affiché ici est de moins de 4 points.</p>${danger ? '<div class="conduct-alert"><b>Ton compte est en zone de vigilance.</b><span>Il te reste peu de points. Prends connaissance des règles du club et rapproche-toi du Conseil exécutif.</span></div>' : `<div class="role-access">Tu as ${activity.conduct} points sur ${activity.conductMax}. Tu es au-dessus du seuil de vigilance.</div>`}</div></section><section class="card"><div class="card-header"><h2>Scoring mensuel</h2><span class="sample-mark">Donnée d’exemple</span></div><div class="card-body"><p>Les points reflètent ta participation aux compétitions et défis du mois au sein de ton pôle.</p><p>Ce résultat sert à repérer les membres susceptibles de représenter le club lors des grandes compétitions.</p><div class="role-access"><b>Affichage personnel</b><br>Cette page montre ton score et ton rang uniquement. Elle ne publie pas les scores ni les noms des autres membres.</div></div></section></div>`;
  }
  function assistantPage() {
    const action = `<button class="button" data-nav="scenarios">${icon('i-check')} Parcours guidé</button>`;
    const user = currentRole();
    const hello = user.name === 'Se connecter' ? 'Bonjour, prêt à explorer le DIC ?' : `Bonjour ${esc(user.name)}.`;
    const tailored = user.title === 'Conseil exécutif' ? 'Je peux t’aider à retrouver une information du club, repérer une opportunité ou gérer le corpus documentaire.' : 'Je peux t’aider à découvrir le club, ses pôles et les opportunités qui peuvent t’intéresser.';
    const transcript = state.messages.length ? state.messages.map(fullMessage).join('') : `<div class="welcome"><div class="welcome-mark">${icon('i-spark')}</div><h2>${hello}</h2><p>${tailored} Dis-moi ce que tu recherches et je t’oriente.</p><div class="prompt-list"><button class="prompt-chip" data-prompt="Quelles sont les missions du DIC ?">Les missions du club</button><button class="prompt-chip" data-prompt="Quels sont les pôles du club ?">Les pôles du DIC</button><button class="prompt-chip" data-prompt="L’ASIN a-t-elle annoncé son Hackathon IA 2026 ?">Hackathon IA 2026</button></div></div>`;
    return `${heading('ASSISTANT DU DIGITAL INNOVATION CLUB','Une question, un point de départ.','Explore les connaissances du club et les opportunités à suivre.',action)}<div class="metrics">${metric('Documents disponibles',state.docs.length,'Corpus documentaire', 'i-file')}${metric('Opportunités à découvrir',opportunities.length,'Événements et formations','i-calendar')}${metric('Domaines du club','03','IA · cybersécurité · robotique','i-grid')}</div><div class="dashboard-grid"><section class="card"><div class="card-header"><div><h2>Assistant DIC AI</h2><p>Club · projets · opportunités</p></div><div class="status-inline"><i class="status-dot"></i>Disponible</div></div><div class="chat-scroll" id="fullChat">${transcript}</div><form class="chat-compose" id="fullChatForm"><div class="compose-box"><textarea id="fullChatInput" maxlength="1000" rows="2" placeholder="Pose ta question sur le DIC…" aria-label="Ta question"></textarea><div class="voice-transcription" id="voiceTranscription" hidden><span class="voice-live-dot"></span><span id="voiceStatus">En attente de la voix…</span><span class="voice-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div><div class="compose-actions"><div class="compose-tools"><button class="text-tool" type="button" id="voiceButton" aria-pressed="false">${icon('i-mic')} Parler</button><button class="text-tool" type="button" id="speakButton">${icon('i-volume')} Écouter la réponse</button></div><button class="send-button">Envoyer ${icon('i-send')}</button></div></div><div class="compose-footnote">Utilise « Parler » pour dicter, relis la transcription, puis envoie ta question. L’écoute de la réponse utilise la voix du navigateur.</div></form></section><aside class="side-column"><section class="card"><div class="card-header"><h3>Opportunités à suivre</h3><button class="button quiet small" data-nav="opportunities">Tout voir ${icon('i-chevron')}</button></div><div class="card-body">${opportunities.slice(0,3).map(miniOpportunity).join('')}</div></section><section class="card"><div class="card-header"><h3>Explore le club</h3></div><div class="card-body activity-list"><div class="activity-row"><span class="activity-number">01</span><span>Découvre les pôles d’expertise.<small>Intelligence artificielle, cybersécurité, robotique</small></span></div><div class="activity-row"><span class="activity-number">02</span><span>Repère les occasions de participer.<small>Challenges, formations et événements</small></span></div><div class="activity-row"><span class="activity-number">03</span><span>Prépare ton prochain projet.<small>Ateliers et partage de compétences</small></span></div></div></section></aside></div>`;
  }
  function miniOpportunity(item) {
    return `<div class="opportunity-mini"><div class="mini-title-row"><span class="mini-title">${esc(item.title)}</span><span class="tag ${item.tone === 'gold' ? 'gold' : ''}">${esc(item.category)}</span></div><div class="mini-meta"><span>${esc(item.source)}</span><span>·</span><span>${esc(item.dates)}</span></div></div>`;
  }
  function fullMessage(message) {
    const face = message.role === 'user' ? esc(currentRole().initial) : icon('i-spark');
    const citations = message.citations?.length ? `<div class="citation-row">${message.citations.map(citation => `<span class="citation">${esc(citation)}</span>`).join('')}</div>` : '';
    const author = message.role === 'user' ? currentRole().name : 'DIC AI · ton assistant du club';
    return `<div class="chat-message ${message.role === 'user' ? 'user' : ''}"><span class="chat-face">${face}</span><div class="chat-message-body"><div class="chat-bubble">${message.html}</div>${citations}<div class="chat-meta">${message.time} · ${esc(author)}</div></div></div>`;
  }
  function answerFor(question) {
    const q = question.toLowerCase();
    if (/mission|objectif|but du club|que fait le dic/.test(q)) return {
      html: '<p>Le <b>Digital Innovation Club</b> rassemble des étudiants autour de l’innovation numérique. Il encourage l’apprentissage par la pratique, la réalisation de projets et la participation à des challenges.</p><p>Ses trois domaines sont l’<b>intelligence artificielle</b>, la <b>cybersécurité</b> et la <b>robotique et les systèmes embarqués</b>.</p>',
      citations: ['Présentation du DIC · p. 2', 'FAQ nouveaux membres · p. 1'],
    };
    if (/pôle|pole|domaines|spécialit|specialit/.test(q)) return {
      html: '<p>Le club s’organise autour de trois pôles :</p><p><b>Intelligence artificielle</b> — apprentissage automatique, traitement des données et modèles.<br><b>Cybersécurité</b> — analyse de vulnérabilités, sécurité applicative et CTF.<br><b>Robotique et systèmes embarqués</b> — capteurs, électronique et programmation de systèmes physiques.</p>',
      citations: ['Guide des pôles DIC · p. 3–7'],
    };
    if (/asin|hackathon|concours|événement|evenement|inscription|formation|opportunit/.test(q)) {
      const event = opportunities[0];
      return {
        html: `<p>La veille affiche <b>${esc(event.title)}</b>, avec les dates du <b>${esc(event.dates)}</b> et une clôture des inscriptions indiquée au <b>${esc(event.deadline)}</b>.</p><p>Dans cet aperçu local, il s’agit d’un exemple de présentation. Vérifie l’annonce auprès de l’organisme avant de prendre une décision.</p>`,
        citations: [`Veille · ${esc(event.source)}`, 'Calendrier · exemple'],
      };
    }
    if (/document|pdf|ajouter|mettre à jour|mettre a jour/.test(q)) return {
      html: state.role === 'executive' ? '<p>Tu peux consulter et gérer le corpus dans <b>Documents du club</b>. L’espace de gestion est réservé au Conseil exécutif.</p>' : '<p>La gestion du corpus documentaire est réservée aux membres du Conseil exécutif. Tu peux toutefois consulter les informations du club et les opportunités depuis les autres espaces.</p>',
      citations: ['Documents du club'],
    };
    if (/voix|parler|audio|transcri/.test(q)) return {
      html: '<p>Tu peux dicter une question dans l’aperçu et écouter une réponse grâce aux fonctions vocales disponibles dans ton navigateur.</p>',
      citations: ['Fonctions vocales'],
    };
    return {
      html: '<p>Je n’ai pas trouvé cette information dans les éléments disponibles ici. Tu peux m’interroger sur les missions du DIC, les pôles du club ou les opportunités affichées dans la veille.</p>',
      citations: [],
    };
  }
  function timestamp() { return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  function addAnswer(target, question) {
    const answer = personalizeAnswer(answerFor(question));
    target.push({ role: 'assistant', html: answer.html, citations: answer.citations, time: timestamp() });
  }
  function submitFullChat() {
    const input = $('#fullChatInput');
    const question = input.value.trim();
    if (!question) return;
    state.messages.push({ role: 'user', html: esc(question), time: timestamp() });
    input.value = '';
    renderAssistantOnly();
    const area = $('#fullChat');
    area.insertAdjacentHTML('beforeend', `<div class="chat-message" id="typingRow"><span class="chat-face">${icon('i-spark')}</span><div class="chat-bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>`);
    area.scrollTop = area.scrollHeight;
    window.setTimeout(() => { addAnswer(state.messages, question); renderAssistantOnly(); }, 480);
  }
  function renderAssistantOnly() {
    const inputValue = $('#fullChatInput')?.value || '';
    const area = $('#fullChat');
    if (!area) return;
    area.innerHTML = state.messages.map(fullMessage).join('');
    const input = $('#fullChatInput');
    input.value = inputValue;
    area.scrollTop = area.scrollHeight;
  }
  function opportunitiesPage() {
    const categories = ['Toutes', ...new Set(opportunities.map(item => item.category))];
    const results = opportunities.filter(item => (state.category === 'Toutes' || item.category === state.category) && `${item.title} ${item.source} ${item.description}`.toLowerCase().includes(state.opportunityQuery.toLowerCase()));
    const cards = results.length ? results.map((item, index) => `<article class="card opportunity-card"><div class="mini-title-row"><span class="tag ${item.tone === 'gold' ? 'gold' : ''}">${esc(item.category)}</span><span class="status-inline"><i class="status-dot"></i>${esc(item.status)}</span></div><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p><div class="opportunity-details"><span>${icon('i-map')} ${esc(item.place)}</span><span>${icon('i-clock')} ${esc(item.dates)}</span><span>Limite ${esc(item.deadline)}</span></div><div class="opportunity-foot"><span class="opportunity-source">${esc(item.source)}</span><button class="detail-button" data-event="${index}">Voir le détail</button></div></article>`).join('') : '<div class="empty-state"><b>Aucun résultat</b>Essaie un autre mot-clé ou une autre catégorie.</div>';
    return `${heading('VEILLE TECHNOLOGIQUE','Les opportunités à saisir.','Hackathons, concours, formations et rendez-vous pour la communauté DIC.',`<span class="section-label">${opportunities.length} opportunités</span>`)}<section class="card watch-workflow"><div class="watch-workflow-head"><div><div class="eyebrow">PARCOURS DE VEILLE</div><h2>Comment une opportunité est repérée</h2><p>Rejoue les étapes avec les données d’exemple de la démo.</p></div><button class="button primary" id="runWatchDemo">${icon('i-search')} Lancer une veille d’exemple</button></div><div class="watch-stages"><div class="watch-stage"><span>01</span><b>Sources suivies</b><small>ASIN · MTN Bénin · Celtis · GDG Bénin</small></div><div class="watch-stage"><span>02</span><b>Informations extraites</b><small>Titre · dates · lieu · échéance</small></div><div class="watch-stage"><span>03</span><b>Résultats consultables</b><small>Recherche · filtres · fiche détail</small></div></div><div class="watch-run-status" id="watchRunStatus" aria-live="polite">Données d’exemple préchargées · aucun site externe n’est interrogé.</div></section><div class="search-tools"><label class="search-field">${icon('i-search')}<input type="search" id="opportunitySearch" placeholder="Rechercher une opportunité…" value="${esc(state.opportunityQuery)}"></label><select id="categorySelect" class="select-field" aria-label="Filtrer par catégorie">${categories.map(category => `<option ${category === state.category ? 'selected' : ''}>${esc(category)}</option>`).join('')}</select><button class="button" id="clearSearch">Réinitialiser</button></div><div class="opportunity-grid">${cards}</div>`;
  }
  function documentsPage() {
    if (state.role !== 'executive') return `${heading('ESPACE RÉSERVÉ','Accès au corpus documentaire.','La gestion des documents est réservée aux membres du Conseil exécutif.')}<section class="card card-body"><div class="role-access"><b>Accès restreint</b><br>Connecte-toi avec le profil Conseil exécutif pour ajouter ou retirer des documents.</div><button class="button primary" id="chooseExecutive" style="margin-top:13px">Choisir le profil exécutif</button></section>`;
    return `${heading('ESPACE DU CONSEIL EXÉCUTIF','Corpus documentaire.','Gère les documents mis à disposition de l’assistant.',`<button class="button primary" id="addPdfButton">${icon('i-plus')} Ajouter un document</button>`)}<div class="metrics">${metric('Documents',state.docs.length,'Fichiers dans le corpus','i-file')}${metric('Traitement','Automatique','Extraction et découpage','i-spark')}${metric('Espace','Conseil exécutif','Gestion du corpus','i-shield')}</div><div class="document-layout"><section class="card"><div class="card-header"><div><h2>Documents du club</h2><p>Fichiers ajoutés au corpus documentaire</p></div><span class="status-inline"><i class="status-dot"></i>Corpus disponible</span></div><div class="card-body"><label class="drop-area" id="dropArea" for="pdfInput">${icon('i-upload')}<b>Déposer un PDF ou parcourir les fichiers</b><small>PDF · sélection locale pour l’aperçu</small></label><div class="document-list" id="documentList">${state.docs.length ? state.docs.map((doc, index) => documentRow(doc, index)).join('') : '<div class="empty-state"><b>Aucun document</b>Ajoute un PDF pour le voir apparaître dans cette liste.</div>'}</div></div></section><aside class="side-column"><section class="card"><div class="card-header"><h3>Étapes de traitement</h3></div><div class="card-body doc-process"><div class="process-item"><span class="process-step">01</span><span>Ajouter le document<small>Sélectionner le PDF depuis ton appareil</small></span></div><div class="process-item"><span class="process-step">02</span><span>Extraire le contenu<small>Récupérer le texte et les pages</small></span></div><div class="process-item"><span class="process-step">03</span><span>Indexer les passages<small>Rendre le document consultable par DIC AI</small></span></div><div class="role-access"><b>Profil Conseil exécutif</b><br>Les membres et visiteurs consultent les espaces publics, sans accès aux commandes de gestion.</div></div></section></aside></div>`;
  }
  function documentRow(doc, index) {
    return `<div class="document-row"><span class="pdf-mark">PDF</span><span class="document-copy"><span class="document-name">${esc(doc.name)}</span><span class="document-meta">${esc(doc.topic || 'Document ajouté')} · ${esc(doc.pages || '—')} pages · ${esc(doc.size || '—')}</span></span><span class="document-indexed">Présent</span><button class="remove-document" data-remove="${index}" aria-label="Retirer ${esc(doc.name)}" title="Retirer le document">${icon('i-close')}</button></div>`;
  }
  function scenariosPage() {
    return `${heading('PARCOURS DE PRÉSENTATION','Les usages de DIC AI.','Huit exemples pour parcourir l’assistant, la veille et les espaces du club.')}<div class="scenario-grid">${scenarios.map((scenario, index) => `<article class="card scenario-card"><div class="scenario-header"><span class="scenario-number">ÉTAPE ${String(index + 1).padStart(2, '0')}</span>${icon(index === 5 ? 'i-shield' : 'i-check')}</div><h3>${esc(scenario.title)}</h3><p>${esc(scenario.text)}</p><button class="button small" data-scenario="${index}">${scenario.action ? 'Ouvrir l’espace' : 'Lancer cet exemple'} ${icon('i-chevron')}</button><div class="scenario-expected">${esc(scenario.expected)}</div></article>`).join('')}</div>`;
  }
  function bindPage() {
    $$('[data-nav]', pageRoot).forEach(button => button.addEventListener('click', () => navigate(button.dataset.nav)));
    if (state.page === 'assistant') {
      $('#fullChatForm').addEventListener('submit', event => { event.preventDefault(); submitFullChat(); });
      $('#fullChatInput').addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submitFullChat(); } });
      $$('.prompt-chip').forEach(button => button.addEventListener('click', () => { $('#fullChatInput').value = button.dataset.prompt; submitFullChat(); }));
      $('#voiceButton').addEventListener('click', toggleVoiceRecognition);
      $('#speakButton').addEventListener('click', speakLatest);
    }
    if (state.page === 'opportunities') {
      $('#runWatchDemo').addEventListener('click', runWatchDemo);
      $('#opportunitySearch').addEventListener('input', event => { state.opportunityQuery = event.target.value; const start = event.target.selectionStart; const end = event.target.selectionEnd; const scroll = window.scrollY; render(); const next = $('#opportunitySearch'); next.focus(); next.setSelectionRange(start, end); window.scrollTo(0, scroll); });
      $('#categorySelect').addEventListener('change', event => { state.category = event.target.value; render(); });
      $('#clearSearch').addEventListener('click', () => { state.category = 'Toutes'; state.opportunityQuery = ''; render(); });
      $$('[data-event]').forEach(button => button.addEventListener('click', () => showEvent(opportunities[Number(button.dataset.event)])));
    }
    if (state.page === 'documents' && state.role === 'executive') bindDocuments();
    if (state.page === 'documents' && state.role !== 'executive') $('#chooseExecutive').addEventListener('click', openRoleModal);
    if (state.page === 'scenarios') $$('[data-scenario]').forEach(button => button.addEventListener('click', () => runScenario(Number(button.dataset.scenario))));
  }
  function runWatchDemo() {
    const button = $('#runWatchDemo');
    const status = $('#watchRunStatus');
    const stages = $$('.watch-stage');
    button.disabled = true;
    button.textContent = 'Parcours en cours…';
    stages.forEach(stage => stage.classList.remove('active', 'complete'));
    const steps = [
      'Étape 1/3 · organismes suivis : ASIN, MTN Bénin, Celtis et GDG Bénin.',
      'Étape 2/3 · exemple d’extraction : titre, dates, lieu et clôture.',
      'Étape 3/3 · résultats prêts : recherche, filtres et fiches détaillées.',
    ];
    let step = 0;
    const advance = () => {
      if (step >= stages.length) {
        stages.forEach(stage => { stage.classList.remove('active'); stage.classList.add('complete'); });
        status.textContent = `${opportunities.length} opportunités d’exemple présentées. Les cartes ci-dessous peuvent être recherchées, filtrées et ouvertes.`;
        button.disabled = false;
        button.innerHTML = `${icon('i-search')} Relancer la veille d’exemple`;
        return;
      }
      stages.forEach((stage, index) => { stage.classList.remove('active'); stage.classList.toggle('complete', index < step); });
      stages[step].classList.add('active');
      status.textContent = steps[step];
      step += 1;
      window.setTimeout(advance, 650);
    };
    advance();
  }
  function personalizeAnswer(answer) {
    const user = demoUsers[state.userId];
    if (!user) return answer;
    const intro = user.role === 'executive'
      ? `<p>${esc(user.name)}, pour ton rôle au Conseil exécutif, voici l’information la plus utile :</p>`
      : `<p>${esc(user.name)}, voici ce que j’ai trouvé pour toi :</p>`;
    return { ...answer, html: `${intro}${answer.html}` };
  }
  function toggleVoiceRecognition() {
    const input = $('#fullChatInput');
    const panel = $('#voiceTranscription');
    const status = $('#voiceStatus');
    const button = $('#voiceButton');
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      panel.hidden = false;
      input.value = 'Quels sont les prochains événements ?';
      input.focus();
      status.textContent = 'Exemple de transcription · reconnaissance vocale indisponible dans ce navigateur';
      panel.classList.remove('is-listening');
      toast('La reconnaissance vocale n’est pas prise en charge ici. Une transcription d’exemple est affichée.');
      return;
    }
    if (state.listening && state.recognition) {
      state.recognition.stop();
      return;
    }
    const recognition = new Recognition();
    state.recognition = recognition;
    recognition.lang = 'fr-FR';
    recognition.interimResults = true;
    recognition.continuous = false;
    panel.hidden = false;
    status.textContent = 'Je t’écoute… parle maintenant.';
    panel.classList.add('is-listening');
    button.setAttribute('aria-pressed', 'true');
    button.innerHTML = `${icon('i-stop')} Arrêter`;
    state.listening = true;
    recognition.onresult = event => {
      let transcript = '';
      for (let index = 0; index < event.results.length; index += 1) transcript += event.results[index][0].transcript;
      if (transcript.trim()) {
        input.value = transcript.trim();
        status.textContent = event.results[event.results.length - 1].isFinal ? 'Transcription prête · relis-la puis envoie.' : 'Transcription en cours…';
      }
    };
    recognition.onerror = event => {
      const reason = event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Accès au microphone refusé. Autorise le microphone dans le navigateur, puis réessaie.'
        : event.error === 'no-speech' ? 'Aucune voix détectée. Clique sur Parler et parle près du microphone.'
          : 'La reconnaissance vocale a rencontré un problème. Tu peux écrire ta question.';
      status.textContent = reason;
      panel.classList.remove('is-listening');
      resetVoiceButton();
    };
    recognition.onend = () => {
      state.listening = false;
      panel.classList.remove('is-listening');
      button.setAttribute('aria-pressed', 'false');
      button.innerHTML = `${icon('i-mic')} Parler`;
      if (input.value.trim() && status.textContent.includes('écoute')) status.textContent = 'Transcription prête · relis-la puis envoie.';
    };
    try { recognition.start(); }
    catch { status.textContent = 'Le microphone est déjà utilisé. Ferme l’autre écoute puis réessaie.'; panel.classList.remove('is-listening'); resetVoiceButton(); }
    function resetVoiceButton() { state.listening = false; button.setAttribute('aria-pressed', 'false'); button.innerHTML = `${icon('i-mic')} Parler`; }
  }
  function bindDocuments() {
    $('#addPdfButton').addEventListener('click', () => $('#pdfInput').click());
    const dropArea = $('#dropArea');
    dropArea.addEventListener('dragover', event => { event.preventDefault(); dropArea.classList.add('dragging'); });
    dropArea.addEventListener('dragleave', () => dropArea.classList.remove('dragging'));
    dropArea.addEventListener('drop', event => { event.preventDefault(); dropArea.classList.remove('dragging'); const file = event.dataTransfer.files[0]; if (file) addDocument(file); });
    $$('[data-remove]').forEach(button => button.addEventListener('click', () => {
      if (state.role !== 'executive') return;
      const [removed] = state.docs.splice(Number(button.dataset.remove), 1); saveDocs(); render(); toast(`${removed?.name || 'Document'} retiré du corpus.`);
    }));
  }
  function addDocument(file) {
    if (state.role !== 'executive') { toast('Accès réservé au Conseil exécutif.'); return; }
    if (!file.name.toLowerCase().endsWith('.pdf')) { toast('Sélectionne un document PDF.'); return; }
    if (state.docs.some(doc => doc.name === file.name)) { toast('Ce document figure déjà dans le corpus.'); return; }
    const size = file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} Ko` : `${(file.size / 1024 / 1024).toFixed(1)} Mo`;
    state.docs.unshift({ name: file.name, size, pages: '—', topic: 'Nouveau document' });
    saveDocs(); render(); toast('Document ajouté à la liste de présentation.');
  }
  function showEvent(event) {
    $('#eventModalContent').innerHTML = `<div class="modal-eyebrow">${esc(event.category)} · ${esc(event.source)}</div><h2 id="eventModalTitle">${esc(event.title)}</h2><p class="modal-intro">${esc(event.description)}</p><div class="role-options"><div class="role-access"><b>Date</b><br>${esc(event.dates)}</div><div class="role-access"><b>Lieu</b><br>${esc(event.place)}</div><div class="role-access"><b>Clôture des inscriptions</b><br>${esc(event.deadline)}</div><div class="role-access"><b>État</b><br>${esc(event.status)}</div></div><button class="button primary" data-close-modal style="margin-top:15px">Compris</button>`;
    $('#eventModal').hidden = false;
    $$('[data-close-modal]', $('#eventModal')).forEach(button => button.addEventListener('click', closeModals));
  }
  function openRoleModal() { updateLoginModal(); $('#profileModal').hidden = false; $('#loginName').focus(); }
  function closeModals() { if (state.userId) $$('.modal-backdrop').forEach(modal => { modal.hidden = true; }); }
  function runScenario(index) {
    const scenario = scenarios[index];
    if (scenario.action === 'documents' && state.role !== 'executive') { openRoleModal(); toast('Connecte-toi au profil Conseil exécutif pour ouvrir cet espace.'); return; }
    if (scenario.action) { navigate(scenario.action); return; }
    navigate('assistant');
    $('#fullChatInput').value = scenario.prompt;
    submitFullChat();
    if (scenario.voice) toast('Exemple vocal prêt. Utilise « Écouter » pour entendre la réponse.');
  }
  function widgetGreeting() { const user = demoUsers[state.userId]; const hello = user ? `Bonjour ${esc(user.name)}. Je suis là pour t’aider à avancer.` : 'Bonjour. Je peux t’aider sur le DIC et les opportunités.'; return `<div class="widget-start">${hello}<div class="widget-prompts"><button data-widget-prompt="Quelles sont les missions du DIC ?">Missions</button><button data-widget-prompt="Quels sont les pôles du club ?">Pôles</button></div></div>`; }
  function renderWidgetMessages() {
    const area = $('#widgetMessages');
    if (!area) return;
    area.innerHTML = state.miniMessages.length ? state.miniMessages.map(message => `<div class="widget-bubble ${message.role === 'user' ? 'mine' : ''}">${message.html}${message.role === 'assistant' && message.citations?.length ? `<small>${message.citations.map(esc).join(' · ')}</small>` : ''}</div>`).join('') : widgetGreeting();
    area.scrollTop = area.scrollHeight;
    $$('[data-widget-prompt]', area).forEach(button => button.addEventListener('click', () => sendWidget(button.dataset.widgetPrompt)));
  }
  function renderWidget() {
    const widget = $('#assistantWidget');
    widget.hidden = state.page === 'assistant';
    $('#widgetPanel').hidden = !state.widgetOpen;
    $('#widgetLauncher').setAttribute('aria-expanded', String(state.widgetOpen));
    renderWidgetMessages();
  }
  function sendWidget(question) {
    const text = question.trim();
    if (!text) return;
    state.miniMessages.push({ role: 'user', html: esc(text) });
    renderWidgetMessages();
    window.setTimeout(() => { const answer = personalizeAnswer(answerFor(text)); state.miniMessages.push({ role: 'assistant', html: answer.html.replace(/<\/?p>/g, ''), citations: answer.citations }); renderWidgetMessages(); }, 450);
  }
  function speakLatest() {
    const latest = [...state.messages].reverse().find(message => message.role === 'assistant');
    if (!latest) { toast('Pose une question avant de lancer la lecture.'); return; }
    if (!('speechSynthesis' in window)) { toast('La lecture vocale n’est pas disponible dans ce navigateur.'); return; }
    const text = latest.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    toast('Lecture de la réponse lancée.');
  }
  function toast(message) {
    const node = document.createElement('div'); node.className = 'toast'; node.textContent = message; $('#toastRegion').append(node);
    window.setTimeout(() => node.remove(), 3200);
  }

  $('#profileSwitch').addEventListener('click', openRoleModal);
  $('#accountButton').addEventListener('click', openRoleModal);
  $('#loginForm').addEventListener('submit', event => { event.preventDefault(); authenticate($('#loginName').value, $('#loginPassword').value); });
  $('#logoutButton').addEventListener('click', logout);
  $$('[data-close-modal]').forEach(button => button.addEventListener('click', closeModals));
  $$('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => { if (event.target === backdrop && (backdrop.id !== 'profileModal' || state.userId)) closeModals(); }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModals(); });
  $('#themeToggle').addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));
  $('#mobileMenu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#widgetLauncher').addEventListener('click', () => { state.widgetOpen = !state.widgetOpen; renderWidget(); if (state.widgetOpen) $('#widgetInput').focus(); });
  $('#closeWidget').addEventListener('click', () => { state.widgetOpen = false; renderWidget(); });
  $('#widgetForm').addEventListener('submit', event => { event.preventDefault(); const input = $('#widgetInput'); const value = input.value; input.value = ''; sendWidget(value); });
  $('#pdfInput').addEventListener('change', event => { if (state.page === 'documents' && event.target.files[0]) addDocument(event.target.files[0]); event.target.value = ''; });
  setTheme(state.theme);
  render();
  if (!demoUsers[state.userId]) openRoleModal();
})();
