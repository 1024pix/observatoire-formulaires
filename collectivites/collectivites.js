/*
 * Liste des collectivités filtrée par département, pour 123FormBuilder.
 * Observatoire Pix des compétences numériques, enquête cybersécurité, volet collectivités territoriales.
 *
 * Principe : le répondant choisit son type de structure et son département dans des questions
 * natives 123FormBuilder. Ce script remplace l'affichage d'un champ texte court par une liste
 * filtrée (communes, intercommunalités ou métropoles du département choisi) avec recherche
 * par nom, ancien nom ou code postal. La valeur enregistrée dans le champ texte est :
 *     SIREN | Nom            exemple : 219103777 | Massy
 *     NON_TROUVEE            si le répondant indique que sa collectivité n'apparaît pas
 *     NON_CHARGEE            si la liste n'a pas pu être chargée (problème réseau)
 *
 * Seule la partie CONFIGURATION est à modifier.
 */
(function () {
  'use strict';

  /* ===================== CONFIGURATION ===================== */
  var CONFIG = {
    // Adresse du dossier "collectivites" publié sur GitHub Pages, avec la barre oblique finale
    baseUrl: 'https://1024pix.github.io/observatoire-formulaires/collectivites/',

    // Identifiants des champs 123FormBuilder (attribut data-id, visible avec clic droit > Inspecter)
    champType: '3651988',          // question « type de structure » (laisser vide pour ne pas filtrer par type)
    champDepartement: '3652339',   // menu déroulant des départements (options de listes_a_coller/departements.txt)
    champCollectivite: '3652341',  // champ texte court, obligatoire, qui reçoit la valeur

    // Début du libellé de chaque réponse à la question « type » (sans accent ni majuscule)
    // et types de structures proposés dans la liste pour cette réponse
    types: {
      'commune': ['COM'],
      'intercommunalite': ['CC', 'CA', 'CU', 'EPT'],
      'metropole': ['METRO', 'MET69']
    },

    maxResultats: 80,

    textes: {
      choisirDepartement: 'Choisissez d\'abord votre département',
      rechercher: 'Tapez le nom ou le code postal',
      chargement: 'Chargement de la liste…',
      erreur: 'La liste n\'a pas pu être chargée. Vérifiez votre connexion puis rechargez la page, ou continuez sans préciser votre collectivité.',
      continuerSansPreciser: 'Continuer sans préciser ma collectivité',
      nonTrouvee: 'Ma collectivité n\'apparaît pas dans la liste',
      aucunResultat: 'Aucun résultat pour cette recherche.',
      tropDeResultats: 'Précisez votre recherche pour voir les autres résultats.',
      selection: 'Collectivité sélectionnée : ',
      comprend: 'comprend ',
      typesLibelles: {
        CC: 'communauté de communes', CA: 'communauté d\'agglomération', CU: 'communauté urbaine',
        EPT: 'établissement public territorial', METRO: 'métropole', MET69: 'métropole'
      }
    }
  };
  /* ========================================================= */

  var VERSION = '2026-12-09';        // version des listes de communes (à changer seulement si elles sont régénérées)
  var VERSION_SCRIPT = '2026-12-10-2'; // version du script, affichée par PixCollectivites.diagnostic()
  var VALEUR_NON_TROUVEE = 'NON_TROUVEE';
  var VALEUR_NON_CHARGEE = 'NON_CHARGEE';
  var SEPARATEUR = ' | ';
  var CODES_DEPARTEMENTS = ('01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 2A 2B 21 22 23 24 25 26 27 28 29 30 ' +
    '31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 ' +
    '69 70 71 72 73 74 75 76 77 78 79 80 81 82 83 84 85 86 87 88 89 90 91 92 93 94 95 971 972 973 974 976').split(' ');

  // Surcharge facultative (utilisée par la page de démonstration)
  if (window.PixCollectivitesConfig) {
    for (var k in window.PixCollectivitesConfig) {
      if (Object.prototype.hasOwnProperty.call(window.PixCollectivitesConfig, k)) CONFIG[k] = window.PixCollectivitesConfig[k];
    }
  }

  /* ---------- Outils texte ---------- */
  function normaliser(s) {
    return String(s || '').toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\bsainte\b/g, 'ste').replace(/\bsaint\b/g, 'st')
      .trim();
  }

  function versTexte(v) {
    if (v === null || v === undefined) return '';
    if (Array.isArray(v)) return v.map(versTexte).filter(Boolean).join(' ');
    if (typeof v === 'object') {
      if (v.value !== undefined) return versTexte(v.value);
      if (v.text !== undefined) return versTexte(v.text);
      if (v.label !== undefined) return versTexte(v.label);
      return '';
    }
    return String(v);
  }

  function codeDepartement(texte) {
    var m = /(?:^|[^0-9a-z])(2a|2b|97[1-6]|[0-9]{2})(?=$|[^0-9a-z])/i.exec(String(texte || ''));
    if (!m) return null;
    var code = m[1].toUpperCase();
    return CODES_DEPARTEMENTS.indexOf(code) >= 0 ? code : null;
  }

  function cleType(texte) {
    if (!CONFIG.champType) return null;
    var t = normaliser(texte);
    if (!t) return null;
    for (var cle in CONFIG.types) {
      if (Object.prototype.hasOwnProperty.call(CONFIG.types, cle) && t.indexOf(normaliser(cle)) === 0) return cle;
    }
    return null;
  }

  /* ---------- Accès aux champs 123FormBuilder ---------- */
  function documentFormulaire() {
    try { return window.loader.getEngine().getDocument(); } catch (e) { return null; }
  }

  function controle(id) {
    var d = documentFormulaire();
    if (!d || !id) return null;
    try { return d.getElementById(String(id)); } catch (e) { return null; }
  }

  function conteneur(id) {
    return id ? document.querySelector('[data-id="' + String(id).replace(/"/g, '') + '"]') : null;
  }

  // Champ de saisie d'origine de 123FormBuilder (à l'exclusion de celui ajouté par ce script)
  function champNatif(cont) {
    return cont ? cont.querySelector('input[type="text"]:not(.pix-coll-saisie), input:not([type]):not(.pix-coll-saisie), textarea') : null;
  }

  function coucheDom() {
    try { return window.loader.getDOMAbstractionLayer(); } catch (e) { return null; }
  }

  // 123FormBuilder renvoie false, null ou une chaîne vide quand il n'a pas de réponse exploitable
  function estVide(v) {
    return v === undefined || v === null || v === false || v === '' || (Array.isArray(v) && !v.length);
  }

  function texteChoix(el, cont) {
    if (!el) return '';
    if (el.labels && el.labels.length) return el.labels[0].textContent;
    var parentLabel = el.closest ? el.closest('label') : null;
    if (parentLabel) return parentLabel.textContent;
    var lab = el.id ? cont.querySelector('label[for="' + el.id + '"]') : null;
    if (lab) return lab.textContent;
    return el.getAttribute('aria-label') || el.value || el.textContent || '';
  }

  function lireDepuisDom(id) {
    var c = conteneur(id);
    if (!c) return '';
    var sel = c.querySelector('select');
    if (sel && sel.selectedIndex >= 0) return sel.options[sel.selectedIndex].text;
    var coche = c.querySelector('input[type="radio"]:checked, input[type="checkbox"]:checked');
    if (coche) return texteChoix(coche, c).trim();
    var aria = c.querySelector('[role="radio"][aria-checked="true"], [role="option"][aria-selected="true"]');
    if (aria) return (aria.getAttribute('aria-label') || aria.textContent || '').trim();
    var saisie = champNatif(c);
    return saisie ? saisie.value : '';
  }

  function lireValeur(id) {
    if (!id) return '';
    var c = controle(id), v;
    if (c) { try { v = c.getProperty('value.value'); } catch (e) { v = undefined; } }
    if (estVide(v)) {
      var dal = coucheDom();
      if (dal) { try { v = dal.getControlValueById(String(id)); } catch (e) { v = undefined; } }
    }
    var texte = estVide(v) ? '' : versTexte(v);
    return texte || lireDepuisDom(id);
  }

  // Écrit la valeur dans un champ texte géré par un framework (React ou équivalent)
  function ecrireDansChamp(saisie, texte) {
    var proto = saisie.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(saisie, texte); else saisie.value = texte;
    saisie.dispatchEvent(new Event('input', { bubbles: true }));
    saisie.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function ecrireValeur(id, texte) {
    var c = controle(id);
    if (c) {
      try { c.setValue({ value: texte }); return; } catch (e) { /* solution suivante */ }
    }
    var dal = coucheDom();
    if (dal) {
      try {
        dal.setControlValueById(String(id), texte);
        var relu = dal.getControlValueById(String(id));
        if ((estVide(relu) ? '' : versTexte(relu)) === texte) return;
      } catch (e) { /* solution suivante */ }
    }
    var saisie = champNatif(conteneur(id));
    if (saisie) ecrireDansChamp(saisie, texte);
  }

  function ecouter(id, fn) {
    var c = controle(id);
    if (c && typeof c.on === 'function') {
      try { c.on('value-change', fn); return true; } catch (e) { return false; }
    }
    return false;
  }

  /* ---------- Chargement des listes (une par département) ---------- */
  var cache = {};
  var attentes = {};

  window.PixCollectivites = window.PixCollectivites || {};
  window.PixCollectivites.recevoir = function (dep, lignes) {
    cache[dep] = lignes.map(preparer);
    var a = attentes[dep];
    delete attentes[dep];
    if (a) {
      clearTimeout(a.minuteur);
      a.rappels.forEach(function (fn) { fn(null, cache[dep]); });
    }
  };

  function preparer(l) {
    var alias = l[4] ? l[4].split('|') : [];
    var motsNom = normaliser(l[1]).split(' ');
    var motsAlias = normaliser(alias.join(' ')).split(' ').filter(Boolean);
    var cps = l[3] ? l[3].split(' ') : [];
    return {
      siren: l[0], nom: l[1], type: l[2], cps: cps, alias: alias,
      nomN: motsNom.join(' '), motsNom: motsNom, motsAlias: motsAlias
    };
  }

  function charger(dep, rappel) {
    if (cache[dep]) { rappel(null, cache[dep]); return; }
    if (attentes[dep]) { attentes[dep].rappels.push(rappel); return; }
    var a = { rappels: [rappel], minuteur: null };
    attentes[dep] = a;
    var echec = function () {
      if (attentes[dep] !== a) return;
      delete attentes[dep];
      avertir('liste du département ' + dep + ' non chargée depuis ' + CONFIG.baseUrl + 'data/ (vérifier baseUrl)');
      a.rappels.forEach(function (fn) { fn(new Error('Liste non chargée')); });
    };
    a.minuteur = setTimeout(echec, 15000);
    var s = document.createElement('script');
    s.src = CONFIG.baseUrl + 'data/' + dep + '.js?v=' + VERSION;
    s.async = true;
    s.onerror = echec;
    (document.head || document.body).appendChild(s);
  }

  /* ---------- Recherche ---------- */
  function prefixeDe(mots, jeton) {
    for (var i = 0; i < mots.length; i++) if (mots[i].indexOf(jeton) === 0) return true;
    return false;
  }

  // 0 : le nom commence par la recherche ; 1 : tous les mots trouvés dans le nom ;
  // 2 : code postal ; 3 : ancien nom ; -1 : pas de correspondance
  function score(e, q, jetons) {
    if (!jetons.length) return 1;
    var dansNom = true, viaCp = false;
    for (var i = 0; i < jetons.length; i++) {
      var j = jetons[i];
      if (prefixeDe(e.motsNom, j)) continue;
      dansNom = false;
      if (/^[0-9]+$/.test(j) && prefixeDe(e.cps, j)) { viaCp = true; continue; }
      if (prefixeDe(e.motsAlias, j)) continue;
      return -1;
    }
    if (dansNom) return e.nomN.indexOf(q) === 0 ? 0 : 1;
    return viaCp ? 2 : 3;
  }

  function rechercher(entrees, texte, typesAutorises) {
    var q = normaliser(texte);
    var jetons = q ? q.split(' ') : [];
    var res = [];
    for (var i = 0; i < entrees.length; i++) {
      var e = entrees[i];
      if (typesAutorises && typesAutorises.indexOf(e.type) < 0) continue;
      var s = score(e, q, jetons);
      if (s >= 0) res.push({ e: e, s: s, ordre: i });
    }
    res.sort(function (a, b) { return a.s - b.s || a.ordre - b.ordre; });
    return res;
  }

  /* ---------- Interface ---------- */
  var STYLE = [
    '.pix-coll{font-size:16px}',
    '.pix-coll .pix-coll-champ{position:relative}',
    '.pix-coll input.pix-coll-saisie{width:100%;box-sizing:border-box;font-size:16px;padding:10px 40px 10px 14px;border:1px solid #9aa3ad;border-radius:4px;background-color:#fff;color:#1f2933;' +
      'background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2718%27 height=%2718%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236b7280%27 stroke-width=%272.2%27 stroke-linecap=%27round%27%3E%3Ccircle cx=%2711%27 cy=%2711%27 r=%277%27/%3E%3Cpath d=%27M20 20l-4-4%27/%3E%3C/svg%3E");' +
      'background-repeat:no-repeat;background-position:right 14px center}',
    '.pix-coll input.pix-coll-saisie:focus{outline:2px solid #3d68ff;outline-offset:1px}',
    '.pix-coll input.pix-coll-saisie:disabled{background-color:#f1f3f5;color:#6b7280}',
    '.pix-coll ul.pix-coll-liste{list-style:none;margin:4px 0 0;padding:0;max-height:280px;overflow-y:auto;border:1px solid #9aa3ad;border-radius:8px;background:#fff;position:absolute;left:0;right:0;z-index:1000;box-shadow:0 4px 12px rgba(0,0,0,.12)}',
    '.pix-coll li.pix-coll-option{padding:9px 12px;cursor:pointer;line-height:1.3;color:#1f2933}',
    '.pix-coll li.pix-coll-option[aria-selected="true"],.pix-coll li.pix-coll-option:hover{background:#e8eefc}',
    '.pix-coll li.pix-coll-autre{border-top:1px solid #e5e7eb;font-style:italic}',
    '.pix-coll .pix-coll-detail{display:block;font-size:13px;color:#5b6470}',
    '.pix-coll li.pix-coll-info{padding:8px 12px;font-size:13px;color:#5b6470;cursor:default}',
    '.pix-coll .pix-coll-statut{font-size:13px;color:#5b6470;margin-top:6px;padding-left:14px;min-height:1em}',
    '.pix-coll .pix-coll-statut.pix-coll-ok{color:#1b7a43}',
    '.pix-coll .pix-coll-statut.pix-coll-erreur{color:#b42318}'
  ].join('\n');

  var ui = null;
  var etat = {
    dep: undefined, typeCle: undefined, entrees: null, erreur: false,
    resultats: [], actif: -1, libelleChoisi: '', valeur: '', choixDep: null, choixType: null
  };

  function injecterStyle() {
    if (document.getElementById('pix-coll-style')) return;
    var st = document.createElement('style');
    st.id = 'pix-coll-style';
    st.textContent = STYLE;
    (document.head || document.body).appendChild(st);
  }

  function creerInterface() {
    var racine = document.createElement('div');
    racine.className = 'pix-coll';
    var saisie = document.createElement('input');
    saisie.type = 'text';
    saisie.className = 'pix-coll-saisie';
    saisie.setAttribute('role', 'combobox');
    saisie.setAttribute('aria-autocomplete', 'list');
    saisie.setAttribute('aria-expanded', 'false');
    saisie.setAttribute('aria-controls', 'pix-coll-liste');
    saisie.setAttribute('autocomplete', 'off');
    saisie.setAttribute('autocorrect', 'off');
    saisie.setAttribute('spellcheck', 'false');
    var liste = document.createElement('ul');
    liste.className = 'pix-coll-liste';
    liste.id = 'pix-coll-liste';
    liste.setAttribute('role', 'listbox');
    liste.hidden = true;
    var statut = document.createElement('div');
    statut.className = 'pix-coll-statut';
    statut.setAttribute('aria-live', 'polite');
    var champ = document.createElement('div');
    champ.className = 'pix-coll-champ';
    champ.appendChild(saisie);
    champ.appendChild(liste);
    racine.appendChild(champ);
    racine.appendChild(statut);

    saisie.addEventListener('input', function () {
      if (etat.valeur && saisie.value !== etat.libelleChoisi) enregistrer('', '');
      afficherResultats();
    });
    saisie.addEventListener('focus', function () { afficherResultats(); });
    saisie.addEventListener('click', function () { afficherResultats(); });
    saisie.addEventListener('blur', function () { setTimeout(fermer, 250); });
    saisie.addEventListener('keydown', function (ev) {
      var n = liste.querySelectorAll('li.pix-coll-option').length;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (liste.hidden) afficherResultats();
        activer(Math.min(etat.actif + 1, n - 1));
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        activer(Math.max(etat.actif - 1, 0));
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (!liste.hidden && etat.actif >= 0) choisirIndex(etat.actif);
      } else if (ev.key === 'Escape') {
        fermer();
      }
    });
    liste.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    liste.addEventListener('click', function (ev) {
      var li = ev.target.closest ? ev.target.closest('li.pix-coll-option') : null;
      if (li) choisirIndex(Number(li.getAttribute('data-index')));
    });

    // Isole la zone de recherche des gestionnaires d'événements du formulaire
    ['keydown', 'keyup', 'keypress', 'input', 'change', 'mousedown', 'mouseup', 'click',
      'pointerdown', 'pointerup', 'touchstart', 'touchend', 'focusin', 'focusout'].forEach(function (type) {
      racine.addEventListener(type, function (ev) { ev.stopPropagation(); });
    });

    return { racine: racine, saisie: saisie, liste: liste, statut: statut };
  }

  function estVisible(el) {
    return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  }

  // Cadre visible du champ d'origine : la zone de saisie et les éléments vides qui l'entourent,
  // sans remonter jusqu'au texte d'aide ni au message d'erreur de 123FormBuilder
  function cadreNatif(natif, cont) {
    var hauteur = natif.getBoundingClientRect().height, cadre = natif, el = natif.parentElement;
    while (el && el !== cont) {
      if ((el.textContent || '').trim()) break;
      if (el.querySelector('[id*="error"], [class*="error"], [role="alert"], [aria-live]')) break;
      if (el.getBoundingClientRect().height > hauteur + 24) break;
      cadre = el;
      el = el.parentElement;
    }
    return cadre;
  }

  // Relève l'apparence du champ d'origine (bordure, arrondi, hauteur, police) pour que la zone de recherche lui ressemble
  var apparence = null;
  function releverApparence(natif, cadre) {
    var porteur = natif, el = natif;
    while (el) {
      var c = window.getComputedStyle(el);
      if (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none') { porteur = el; break; }
      if (el === cadre) break;
      el = el.parentElement;
    }
    var cb = window.getComputedStyle(porteur), ci = window.getComputedStyle(natif);
    return {
      arrondi: cb.borderTopLeftRadius, couleurBord: cb.borderTopColor, epaisseurBord: cb.borderTopWidth,
      hauteur: Math.round(porteur.getBoundingClientRect().height), police: ci.fontFamily
    };
  }

  function appliquerApparence() {
    if (!ui || !apparence) return;
    var s = ui.saisie.style;
    if (parseFloat(apparence.epaisseurBord) > 0) {
      s.borderRadius = apparence.arrondi;
      s.borderColor = apparence.couleurBord;
      s.borderWidth = apparence.epaisseurBord;
      ui.liste.style.borderRadius = Math.min(parseFloat(apparence.arrondi) || 0, 12) + 'px';
    }
    if (apparence.hauteur >= 30 && apparence.hauteur <= 70) s.minHeight = apparence.hauteur + 'px';
    if (apparence.police) s.fontFamily = apparence.police;
  }

  // La zone de recherche est placée juste APRÈS le bloc de la question, et non à l'intérieur :
  // 123FormBuilder gère lui-même les clics et le focus dans ses blocs de question.
  function monter() {
    var cont = conteneur(CONFIG.champCollectivite);
    if (!cont || !cont.parentNode) return;
    if (!ui) ui = creerInterface();
    // Le champ d'origine et son cadre sont masqués dès que la question est affichée
    // (ils doivent être visibles un instant pour relever leur apparence)
    var natif = champNatif(cont);
    if (natif && natif.style.display !== 'none' && estVisible(cont)) {
      var cadre = cadreNatif(natif, cont);
      apparence = releverApparence(natif, cadre);
      cadre.style.display = 'none';
      natif.style.display = 'none';
      appliquerApparence();
    }
    if (!ui.racine.isConnected || ui.racine.previousElementSibling !== cont) {
      cont.parentNode.insertBefore(ui.racine, cont.nextSibling);
      if (!etat.valeur && etat.dep === undefined) restaurer();
      if (etat.valeur) {
        ui.saisie.value = etat.libelleChoisi;
        afficherStatut(CONFIG.textes.selection + etat.libelleChoisi, 'ok');
      }
      rafraichirEtatSaisie();
    }
    // Suit les règles d'affichage de 123FormBuilder : masquée quand la question l'est
    var visible = estVisible(cont);
    if (ui.racine.hidden === visible) ui.racine.hidden = !visible;
    if (visible) aligner(cont);
  }

  // Aligne la zone de recherche sur l'intitulé de la question, quelle que soit la mise en page du formulaire
  function aligner(cont) {
    var s = ui.racine.style;
    var cs = window.getComputedStyle(cont);
    if (cs.gridColumn && cs.gridColumn !== 'auto' && s.gridColumn !== cs.gridColumn) s.gridColumn = cs.gridColumn;
    s.boxSizing = 'border-box';
    s.width = '100%';
    s.flexBasis = '100%';
    s.maxWidth = cont.offsetWidth + 'px';
    var ref = cont.querySelector('[data-role="label"], label');
    if (ref) {
      var ecart = Math.max(0, Math.round(ref.getBoundingClientRect().left - cont.getBoundingClientRect().left)) + 'px';
      if (s.paddingLeft !== ecart) { s.paddingLeft = ecart; s.paddingRight = ecart; }
    }
    // Rapproche la zone du texte d'aide de la question, en gardant l'espacement avant la question suivante
    var pb = parseFloat(cs.paddingBottom) || 0;
    if (pb > 8) {
      var haut = (-(pb - 8)) + 'px', bas = pb + 'px';
      if (s.marginTop !== haut) { s.marginTop = haut; s.paddingBottom = bas; }
    }
  }

  // Si le champ contient déjà une valeur (retour sur la page), l'afficher
  function restaurer() {
    var v = lireValeur(CONFIG.champCollectivite);
    if (!v) return;
    etat.valeur = v;
    etat.choixDep = '*';
    etat.choixType = '*';
    if (v === VALEUR_NON_TROUVEE) etat.libelleChoisi = CONFIG.textes.nonTrouvee;
    else if (v === VALEUR_NON_CHARGEE) etat.libelleChoisi = CONFIG.textes.continuerSansPreciser;
    else etat.libelleChoisi = v.split(SEPARATEUR).slice(1).join(SEPARATEUR) || v;
    if (ui) {
      ui.saisie.value = etat.libelleChoisi;
      afficherStatut(CONFIG.textes.selection + etat.libelleChoisi, 'ok');
    }
  }

  function afficherStatut(texte, genre) {
    if (!ui) return;
    ui.statut.textContent = texte || '';
    ui.statut.className = 'pix-coll-statut' + (genre ? ' pix-coll-' + genre : '');
  }

  function rafraichirEtatSaisie() {
    if (!ui) return;
    var pret = !!etat.dep && (etat.entrees || etat.erreur);
    ui.saisie.disabled = !etat.dep;
    if (!etat.dep) {
      ui.saisie.placeholder = CONFIG.textes.choisirDepartement;
    } else if (!pret) {
      ui.saisie.placeholder = CONFIG.textes.chargement;
    } else {
      ui.saisie.placeholder = CONFIG.textes.rechercher;
    }
    if (etat.erreur && !etat.valeur) afficherStatut(CONFIG.textes.erreur, 'erreur');
  }

  function enregistrer(valeur, libelle) {
    etat.valeur = valeur;
    etat.libelleChoisi = libelle;
    etat.choixDep = etat.dep;
    etat.choixType = etat.typeCle;
    ecrireValeur(CONFIG.champCollectivite, valeur);
    if (valeur) afficherStatut(CONFIG.textes.selection + libelle, 'ok');
    else afficherStatut('');
  }

  function typesAutorises() {
    if (!etat.typeCle) return null;
    return CONFIG.types[etat.typeCle] || null;
  }

  function detail(e, q) {
    if (e.type === 'COM') {
      var jetons = q ? normaliser(q).split(' ') : [];
      for (var i = 0; i < jetons.length; i++) {
        if (!prefixeDe(e.motsNom, jetons[i]) && prefixeDe(e.motsAlias, jetons[i])) {
          var trouves = e.alias.filter(function (a) { return prefixeDe(normaliser(a).split(' '), jetons[i]); });
          if (trouves.length) return CONFIG.textes.comprend + trouves.join(', ');
        }
      }
      if (!e.cps.length) return '';
      return e.cps.length > 3 ? e.cps[0] + ', ' + e.cps[1] + '…' : e.cps.join(', ');
    }
    return CONFIG.textes.typesLibelles[e.type] || '';
  }

  function ajouterOption(texte, sousTexte, index, classe) {
    var li = document.createElement('li');
    li.className = 'pix-coll-option' + (classe ? ' ' + classe : '');
    li.id = 'pix-coll-opt-' + index;
    li.setAttribute('role', 'option');
    li.setAttribute('data-index', String(index));
    li.setAttribute('aria-selected', 'false');
    li.appendChild(document.createTextNode(texte));
    if (sousTexte) {
      var span = document.createElement('span');
      span.className = 'pix-coll-detail';
      span.textContent = sousTexte;
      li.appendChild(span);
    }
    ui.liste.appendChild(li);
  }

  function ajouterInfo(texte) {
    var li = document.createElement('li');
    li.className = 'pix-coll-info';
    li.setAttribute('aria-disabled', 'true');
    li.textContent = texte;
    ui.liste.appendChild(li);
  }

  function afficherResultats() {
    if (!ui || ui.saisie.disabled) return;
    var q = ui.saisie.value;
    if (etat.valeur && q === etat.libelleChoisi) q = '';
    ui.liste.textContent = '';
    etat.resultats = [];
    etat.actif = -1;
    if (etat.erreur) {
      etat.resultats = [{ special: VALEUR_NON_CHARGEE, libelle: CONFIG.textes.continuerSansPreciser }];
      ajouterOption(CONFIG.textes.continuerSansPreciser, '', 0, 'pix-coll-autre');
    } else if (etat.entrees) {
      var res = rechercher(etat.entrees, q, typesAutorises());
      var affiches = res.slice(0, CONFIG.maxResultats);
      for (var i = 0; i < affiches.length; i++) {
        etat.resultats.push({ e: affiches[i].e });
        ajouterOption(affiches[i].e.nom, detail(affiches[i].e, q), i);
      }
      if (!res.length) ajouterInfo(CONFIG.textes.aucunResultat);
      else if (res.length > affiches.length) ajouterInfo(CONFIG.textes.tropDeResultats);
      etat.resultats.push({ special: VALEUR_NON_TROUVEE, libelle: CONFIG.textes.nonTrouvee });
      ajouterOption(CONFIG.textes.nonTrouvee, '', etat.resultats.length - 1, 'pix-coll-autre');
    } else {
      return;
    }
    ui.liste.hidden = false;
    ui.saisie.setAttribute('aria-expanded', 'true');
    ui.liste.scrollTop = 0;
  }

  function activer(i) {
    var options = ui.liste.querySelectorAll('li.pix-coll-option');
    if (!options.length) return;
    for (var k = 0; k < options.length; k++) options[k].setAttribute('aria-selected', 'false');
    etat.actif = i;
    if (i >= 0 && options[i]) {
      options[i].setAttribute('aria-selected', 'true');
      ui.saisie.setAttribute('aria-activedescendant', options[i].id);
      if (options[i].scrollIntoView) options[i].scrollIntoView({ block: 'nearest' });
    }
  }

  function choisirIndex(i) {
    var r = etat.resultats[i];
    if (!r) return;
    if (r.special) {
      enregistrer(r.special, r.libelle);
      ui.saisie.value = r.libelle;
    } else {
      enregistrer(r.e.siren + SEPARATEUR + r.e.nom, r.e.nom);
      ui.saisie.value = r.e.nom;
    }
    fermer();
  }

  function fermer() {
    if (!ui) return;
    ui.liste.hidden = true;
    ui.saisie.setAttribute('aria-expanded', 'false');
    ui.saisie.removeAttribute('aria-activedescendant');
  }

  /* ---------- Synchronisation avec les réponses type / département ---------- */
  function effacerChoix() {
    enregistrer('', '');
    if (ui) ui.saisie.value = '';
  }

  // Garde la sélection seulement si elle correspond encore au département et au type choisis.
  // Une valeur restaurée (retour sur la page) est acceptée dès qu'elle est cohérente.
  function verifierCoherence() {
    if (!etat.valeur) return;
    var restauree = etat.choixDep === '*';
    if (!etat.dep) {
      if (!restauree) effacerChoix();
      return;
    }
    if (etat.valeur === VALEUR_NON_TROUVEE || etat.valeur === VALEUR_NON_CHARGEE) {
      if (restauree) { etat.choixDep = etat.dep; etat.choixType = etat.typeCle; return; }
      if (etat.choixDep !== etat.dep || etat.choixType !== etat.typeCle) effacerChoix();
      return;
    }
    if (!etat.entrees) return; // liste pas encore chargée (ou en erreur) : vérification impossible
    var siren = etat.valeur.split(SEPARATEUR)[0];
    var types = typesAutorises();
    var trouve = etat.entrees.some(function (e) {
      return e.siren === siren && (!types || types.indexOf(e.type) >= 0);
    });
    if (!trouve) effacerChoix();
    else if (restauree) { etat.choixDep = etat.dep; etat.choixType = etat.typeCle; }
  }

  function synchroniser() {
    var dep = codeDepartement(lireValeur(CONFIG.champDepartement));
    var typeCle = cleType(lireValeur(CONFIG.champType));
    if (dep === etat.dep && typeCle === etat.typeCle) return;
    var premiereLecture = etat.dep === undefined;
    var depChange = dep !== etat.dep;
    etat.dep = dep;
    etat.typeCle = typeCle;
    if (premiereLecture && !etat.valeur) restaurer();
    if (!premiereLecture) fermer();

    if (depChange) {
      etat.entrees = null;
      etat.erreur = false;
      if (dep) {
        charger(dep, function (err, entrees) {
          if (etat.dep !== dep) return;
          if (err) { etat.erreur = true; } else { etat.entrees = entrees; }
          verifierCoherence();
          rafraichirEtatSaisie();
          if (ui && document.activeElement === ui.saisie) afficherResultats();
        });
      }
    }
    verifierCoherence();
    rafraichirEtatSaisie();
  }

  /* ---------- Démarrage ---------- */
  function avertir(message) {
    if (window.console && console.warn) console.warn('[collectivites.js] ' + message);
  }

  function diagnostiquer() {
    if (!documentFormulaire()) avertir('interface JavaScript 123FormBuilder (loader.getEngine) introuvable : lecture directe des champs');
    if (!CONFIG.champCollectivite || !CONFIG.champDepartement) {
      avertir('identifiants des champs à renseigner dans CONFIG');
      return;
    }
    ['champType', 'champDepartement', 'champCollectivite'].forEach(function (cle) {
      if (CONFIG[cle] && !conteneur(CONFIG[cle]) && !controle(CONFIG[cle])) avertir(cle + ' = ' + CONFIG[cle] + ' : aucun champ avec cet identifiant (data-id)');
    });
    avertir('version ' + VERSION_SCRIPT + ' | lecture actuelle : type = "' + lireValeur(CONFIG.champType) + '" (type reconnu : ' +
      etat.typeCle + '), département = "' + lireValeur(CONFIG.champDepartement) + '" (code reconnu : ' + etat.dep + ')' +
      ', valeur enregistrée = "' + lireValeur(CONFIG.champCollectivite) + '"');
    if (ui) {
      avertir('zone de recherche : ' + (ui.racine.isConnected ? 'présente' : 'absente') + ', ' +
        (ui.racine.hidden ? 'masquée' : 'visible') + ', ' + (ui.saisie.disabled ? 'désactivée' : 'active'));
      if (ui.racine.isConnected && !ui.racine.hidden && !ui.saisie.disabled) {
        ui.saisie.focus();
        setTimeout(function () {
          avertir('focus dans la zone de recherche : ' + (document.activeElement === ui.saisie ? 'oui' : 'non (pris par ' +
            (document.activeElement ? document.activeElement.tagName + ' ' + (document.activeElement.className || '') : 'rien') + ')'));
        }, 300);
      }
    }
  }

  var essais = 0;
  function demarrer() {
    if (!documentFormulaire() && essais++ < 50) { setTimeout(demarrer, 200); return; }
    window.PixCollectivites.diagnostic = diagnostiquer;
    if (!CONFIG.champCollectivite || !CONFIG.champDepartement) avertir('identifiants des champs à renseigner dans CONFIG');
    injecterStyle();
    monter();
    ecouter(CONFIG.champType, synchroniser);
    ecouter(CONFIG.champDepartement, synchroniser);
    var minuteur = null;
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (minuteur) return;
        minuteur = setTimeout(function () { minuteur = null; monter(); synchroniser(); }, 100);
      }).observe(document.body, { childList: true, subtree: true });
    }
    setInterval(function () { monter(); synchroniser(); }, 300);
    synchroniser();
  }

  if (document.readyState === 'complete') demarrer();
  else window.addEventListener('load', demarrer);
})();
