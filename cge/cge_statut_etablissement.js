/*
 * Statut public / privé de l'établissement, pour 123FormBuilder.
 * Observatoire Pix des compétences numériques, enquête cybersécurité, volet PRO adapté pour la CGE.
 *
 * Principe : le répondant choisit son établissement dans une liste déroulante native (Q2).
 * Ce script écrit dans le champ caché statut_etablissement :
 *     public    si l'établissement fait partie de la liste PUBLICS
 *     privé     pour tout autre établissement de la liste
 *     (vide)    tant que la Q2 n'a pas de réponse
 * Pour l'option « Mon établissement n'est pas dans la liste », le statut est recopié depuis
 * la question visible « Votre établissement est-il public ou privé ? » (Public / Privé).
 * Les règles 123FormBuilder s'appuient ensuite uniquement sur statut_etablissement.
 *
 * Diagnostic : dans la console du navigateur, taper PixCGE.diagnostic()
 * Seule la partie CONFIGURATION est à modifier.
 */
(function () {
  'use strict';

  /* ===================== CONFIGURATION ===================== */
  var CONFIG = {
    // Identifiants des champs 123FormBuilder (attribut data-id, visible avec clic droit > Inspecter)
    champEtablissement: '3654589', // Q2, liste déroulante des établissements
    champPublicPrive: '3654527',   // question « Votre établissement est-il public ou privé ? » (hors liste)
    champStatut: '3654625',        // champ texte court caché statut_etablissement

    // Libellé de l'option hors liste dans la Q2
    horsListe: 'Mon établissement n\'est pas dans la liste',

    // Valeurs écrites dans statut_etablissement (à reprendre telles quelles dans les règles)
    valeurPublic: 'public',
    valeurPrive: 'privé'
  };

  var PUBLICS = [
    "AgroParisTech (Institut national des Sciences et Industries du Vivant et de l'Environnement)",
    "AMGN (Académie Militaire de la Gendarmerie Nationale)",
    "AMSCC (Académie Militaire de Saint-Cyr Coëtquidan)",
    "Arts et Métiers  (Ecole Nationale Supérieure d'Arts et Métiers - ENSAM)",
    "Bordeaux Sciences Agro (Ecole Nationale Supérieure des Sciences Agronomiques de Bordeaux Aquitaine)",
    "Bordeaux-INP - ENSEIRB-MATMECA (Ecole nationale supérieure d'électronique, informatique, télécommunications, mathématique et mécanique de Bordeaux)",
    "CELSA Sorbonne-Université (École des hautes études en sciences de l'information et de la communication)",
    "Centrale Lille (Centrale Lille Institut)",
    "Centrale Lyon (École Centrale de Lyon)",
    "Centrale Lyon ENISE (Ecole nationale d'ingénieurs de Saint Etienne)",
    "Centrale Méditerranée",
    "Centrale Nantes (Ecole centrale de Nantes)",
    "CentraleSupélec",
    "Chimie ParisTech (Ecole nationale supérieure de chimie de Paris)",
    "CNAM (Conservatoire national des arts et métiers)",
    "CY Tech",
    "EAE (Ecole de l'Air et de l'Espace)",
    "École polytechnique (École polytechnique - X)",
    "ECPM (Ecole européenne de Chimie Polymères et Matériaux de Strasbourg)",
    "EEIGM (Ecole Européenne d'Ingénieurs en Génie des Matériaux)",
    "EHESP (Ecole des hautes études en santé publique)",
    "EIVP (Ecole des Ingénieurs de la Ville de Paris)",
    "EM Strasbourg (Ecole de Management de Strasbourg)",
    "EN (Ecole navale)",
    "ENAC (Ecole nationale de l'aviation civile)",
    "ENGEES (Ecole nationale du génie de l'eau et de l'environnement de Strasbourg)",
    "ENI Metz (Ecole Nationale d'Ingénieurs de Metz)",
    "ENI Tarbes (Ecole nationale d'ingénieurs de Tarbes)",
    "ENI Brest (Ecole Nationale d'Ingénieurs de Brest)",
    "Toulouse INP - ENM (Ecole nationale de la météorologie)",
    "ENPC (École nationale des ponts et chaussées)",
    "ENS (Ecole normale supérieure)",
    "ENS Paris-Saclay (Ecole normale supérieure Paris-Saclay)",
    "ENS Rennes (Ecole normale supérieure de Rennes)",
    "ENSA de Paris-Est (École d’architecture de la ville & des territoires Paris-Est)",
    "ENSA Lyon (Ecole Nationale Supérieure d'Architecture de Lyon)",
    "ensa Nantes (École nationale supérieure d'architecture de Nantes)",
    "ENSA Normandie (École nationale supérieure d’architecture de Normandie)",
    "ENSA PVS (ENSA Paris Val de Seine)",
    "ENSA Strasbourg (Ecole Nationale Supérieure d'Architecture de Strasbourg)",
    "ÉNSA Versailles (École nationale supérieure d'architecture de Versailles)",
    "ENSA-PB (Ecole nationale supérieure d'architecture de Paris-Belleville)",
    "ENSAD (Ecole Nationale Supérieure des Arts Décoratifs à Paris)",
    "ENSAE Paris (Ecole nationale de la statistique et de l'administration économique Paris)",
    "ENSAI (Ecole nationale de la statistique et de l'analyse de l'information)",
    "ENSAIA (Ecole nationale supérieure d'agronomie et des industries alimentaires)",
    "ENSAIT (Ecole Nationale Supérieure des Arts et Industries Textiles)",
    "ENSAP Bordeaux (Ecole nationale supérieur d'architecture et de Paysage de Bordeaux)",
    "ENSAPM (Ecole Nationale Supérieure d’Architecture de Paris-Malaquais)",
    "ENSarchitecture de Nancy (Ecole nationale supérieure d'architecture de Nancy)",
    "ENSASE (Ecole Nationale Supérieure d'Architecture de Saint-Etienne)",
    "ENSC - Bordeaux-INP (Ecole Nationale Supérieure de Cognitique)",
    "ENSC Lille (Ecole nationale supérieure de chimie de Lille)",
    "ENSC Montpellier (Ecole nationale supérieure de chimie de Montpellier)",
    "ENSC Mulhouse (Ecole nationale supérieure de chimie de Mulhouse)",
    "ENSC Rennes (Ecole nationale supérieure de chimie de Rennes)",
    "ENSCI Les Ateliers (Ecole nationale supérieure de création industrielle - Les Ateliers)",
    "ENSEA (Ecole nationale supérieure de l'électronique et de ses applications)",
    "ENSEM (Ecole nationale supérieure d'électricité et de mécanique)",
    "ENSG - Géologie (Ecole Nationale Supérieure de Géologie)",
    "ENSGSI (Ecole Nationale Supérieure en Génie des Systèmes et de l'Innovation)",
    "ENSGTI (L'Ecole Nationale Supérieure en Génie des Technologies Industrielles)",
    "ENSI Poitiers (Ecole Nationale Supérieure d'Ingénieurs de Poitiers)",
    "ENSIBS (Ecole Nationale Supérieure d'Ingénieur de Bretagne Sud - Université de Bretagne Sud)",
    "ENSIC (Ecole nationale supérieure des industries chimiques de Nancy)",
    "ENSICAEN (Ecole nationale supérieure d'ingénieurs de Caen & Centre de Recherche)",
    "ensIIE (Ecole nationale supérieure d'informatique pour l'industrie et l'entreprise)",
    "ENSIL-ENSCI (Ecole d’ingénieurs de Limoges)",
    "ENSISA (Ecole nationale supérieure d'ingénieurs sud Alsace)",
    "ENSMM (Ecole nationale supérieure de mécanique et des microtechniques)",
    "ENSP (École Nationale Supérieure de la Police)",
    "ENSSAT (Ecole Nationale Supérieure des Sciences Appliquées et de Technologie)",
    "ENSTA (Ecole nationale supérieure de techniques avancées)",
    "ENSTIB (Ecole nationale supérieure des technologies et industries du bois)",
    "ENTPE (Ecole de l’aménagement durable des territoires)",
    "ENV Alfort (Ecole nationale vétérinaire  d'Alfort)",
    "ENVT (Ecole nationale vétérinaire de Toulouse)",
    "ESA Lyon-Bron (Ecole de santé des armées de Lyon-Bron)",
    "ésam Caen/Cherbourg (école supérieure d’arts & médias de Caen/Cherbourg)",
    "ESPCI Paris (Ecole supérieure de physique et de chimie industrielles de la Ville de Paris)",
    "EVDG (Ecole du Val de Grace)",
    "Géodata Paris (Ecole nationale des sciences géographiques)",
    "Grenoble IAE - INP, UGA",
    "Grenoble INP - Ense3 (Ecole nationale supérieure de l'énergie, l'eau et l'environnement)",
    "Grenoble INP - ENSIMAG (Ecole nationale supérieure d'informatique et de mathématiques appliquées de Grenoble)",
    "Grenoble INP - ESISAR (Ecole Nationale Supérieure en Système Avancés et Réseaux)",
    "Grenoble INP - Génie Industriel (Ecole Nationale Supérieure de Génie Industriel)",
    "Grenoble INP - Pagora (Ecole internationale du papier, de la communication imprimée et des biomatériaux)",
    "Grenoble INP - PHELMA (Ecole nationale supérieure de physique, électronique et matériaux)",
    "IEP Lille (Institut d’Etudes Politiques de Lille – Sciences Po Lille)",
    "IEP Rennes (Institut d'Etudes Politiques de Rennes - Sciences Po Rennes)",
    "IFP School (IFP School - Ecole Nationale Supérieure du Pétrole et des Moteurs - ENSPM)",
    "IMT Atlantique Bretagne-Pays de la Loire (Ecole nationale supérieure Mines-Télécom Atlantique Bretagne-Pays de la Loire)",
    "IMT Mines Albi (Ecole nationale supérieure des Mines d'Albi-Carmaux)",
    "IMT Mines Alès (Ecole des Mines d'Alès)",
    "IMT Nord Europe",
    "INP (institut National du Patrimoine)",
    "INSA Centre Val de Loire (Institut Nationale des Sciences Appliquées Centre Val de Loire)",
    "INSA Hauts-de-France",
    "INSA Lyon (Institut national des sciences appliquées de Lyon)",
    "INSA Rennes (Institut national des sciences appliquées de Rennes)",
    "INSA Rouen Normandie (Institut National des Sciences Appliquées Rouen Normandie)",
    "INSA Strasbourg (Institut national des sciences appliquées de Strasbourg)",
    "INSA Toulouse (Institut national des sciences appliquées de Toulouse)",
    "INSP (Institut national du service public)",
    "Institut Agro (Institut national d'enseignement supérieur pour l'agriculture, l'alimentation et l'environnement)",
    "Institut Mines-Télécom Business School",
    "INSTN (Institut national des sciences et techniques nucléaires)",
    "ISAE-ENSMA (Ecole nationale supérieure de mécanique et d'aérotechnique)",
    "ISAE-SUPAERO (Institut supérieur de l'aéronautique et de l'espace-SUPAERO)",
    "ISAE-SUPMÉCA (Institut Supérieur de Mécanique de Paris)",
    "ISAT (Institut Supérieur de l'Automobile et des Transports)",
    "Mines Nancy (Ecole nationale supérieure des mines de Nancy)",
    "MINES Paris-PSL (École des Mines de Paris )",
    "Mines Saint-Etienne (Ecole nationale supérieure des mines de Saint-Etienne)",
    "Oniris VetAgroBio",
    "Polytech Angers  (Ecole Polytechnique Universitaire de l'Université d'Angers)",
    "Polytech Clermont (Clermont Auvergne INP - Polytech Clermont)",
    "Polytech Grenoble (Ecole polytechnique de l'Université Grenoble Alpes)",
    "Polytech Lille (Ecole polytechnique universitaire de Lille)",
    "Polytech Marseille (Ecole Polytechnique Universitaire de Marseille)",
    "Polytech Montpellier (Ecole polytechnique universitaire de Montpellier)",
    "Polytech Nancy (Ecole polytechnique de l'Université de Lorraine)",
    "Polytech Nantes (Ecole polytechnique de l'université de Nantes)",
    "Polytech Orléans (Ecole Polytechnique Universitaire (EPU) de l'université d'Orléans)",
    "Polytech Paris-Saclay",
    "Polytech Sorbonne",
    "Polytech Tours (Ecole polytechnique de l'université de Tours)",
    "Sciences Po Aix (Institut d'Etudes Politiques d'Aix-en-Provence)",
    "Sciences Po Bordeaux (Institut d'Etudes Politiques de Bordeaux - Sciences Po Bordeaux)",
    "Sciences Po Grenoble (IEP G) (Institut d'études politiques de Grenoble)",
    "Sciences Po Lyon (Institut d'Etudes Politiques de Lyon)",
    "Sciences Po Paris",
    "Sciences Po Saint-Germain-en-Laye",
    "Sciences Po Toulouse (Institut d'Etudes Politiques de Toulouse)",
    "SIGMA Clermont",
    "TELECOM Paris",
    "Télécom Physique Strasbourg",
    "Télécom Saint-Étienne",
    "Télécom SudParis",
    "Toulouse INP - AGROTOULOUSE (Ecole Nationale Supérieure Agronomique de Toulouse)",
    "Toulouse INP - ENSEEIHT (Ecole nationale supérieure d'électrotechnique, d'électronique, d'informatique, d'hydraulique et des télécommunications)",
    "Toulouse INP - ENSIACET (Ecole nationale supérieure des ingénieurs en arts chimiques et technologiques)",
    "Université Paris Dauphine - PSL",
    "UTBM (Université de Technologie Belfort-Montbéliard)",
    "UTC (Université de Technologie de Compiègne)",
    "UTT (Université de Technologie de Troyes)",
    "VetAgro Sup (Institut d'enseignement supérieur et de recherche en alimentation, santé animale, sciences agronomiques et de l'environnement)"
  ];
  /* ========================================================= */

  var VERSION_SCRIPT = '2026-12-14-3';

  /* ---------- Outils texte ---------- */
  // Insensible aux majuscules, accents, apostrophes, ponctuation et espaces en trop
  function normaliser(s) {
    return String(s || '').toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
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

  // 123FormBuilder renvoie false, null ou une chaîne vide quand il n'a pas de réponse exploitable
  function estVide(v) {
    return v === undefined || v === null || v === false || v === '' || (Array.isArray(v) && !v.length);
  }

  // Texte affiché par la liste déroulante tant que rien n'est choisi
  var TEXTES_PAR_DEFAUT = ['please select', 'select', 'selectionnez', 'veuillez selectionner', 'choisissez', 'choisir'];
  function estTexteParDefaut(texte) {
    var t = normaliser(texte);
    return TEXTES_PAR_DEFAUT.some(function (d) { return t === d || t.indexOf(d + ' ') === 0; });
  }

  var estPublic = {};
  PUBLICS.forEach(function (nom) { estPublic[normaliser(nom)] = true; });

  /* ---------- Accès aux champs 123FormBuilder ---------- */
  function documentFormulaire() {
    try { return window.loader.getEngine().getDocument(); } catch (e) { return null; }
  }

  // Le moteur 123FormBuilder attend un identifiant numérique (une chaîne renvoie null)
  function controle(id) {
    var d = documentFormulaire();
    if (!d || !id) return null;
    try { var c = d.getElementById(Number(id)); if (c) return c; } catch (e) { /* essai suivant */ }
    try { return d.getElementById(String(id)); } catch (e) { return null; }
  }

  function conteneur(id) {
    return id ? document.querySelector('[data-id="' + String(id).replace(/"/g, '') + '"]') : null;
  }

  function coucheDom() {
    try { return window.loader.getDOMAbstractionLayer(); } catch (e) { return null; }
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
    if (sel) {
      var opt = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
      if (!opt || opt.value === '' || opt.disabled) return '';
      return opt.text;
    }
    var coche = c.querySelector('input[type="radio"]:checked, input[type="checkbox"]:checked');
    if (coche) return texteChoix(coche, c).trim();
    var aria = c.querySelector('[role="radio"][aria-checked="true"], [role="option"][aria-selected="true"]');
    if (aria) return (aria.getAttribute('aria-label') || aria.textContent || '').trim();
    var saisie = c.querySelector('input[type="text"], input:not([type]), textarea');
    return saisie ? saisie.value : '';
  }

  function lireValeur(id) {
    if (!id) return '';
    var c = controle(id), v;
    if (c) { try { v = c.getProperty('value.value'); } catch (e) { v = undefined; } }
    if (estVide(v) || typeof v === 'boolean') {
      var dal = coucheDom();
      if (dal) { try { v = dal.getControlValueById(String(id)); } catch (e) { v = undefined; } }
    }
    // Pour un bouton radio, la couche DOM renvoie true : le libellé est alors lu dans la page
    if (typeof v === 'boolean') v = undefined;
    var texte = estVide(v) ? '' : versTexte(v);
    texte = texte || lireDepuisDom(id);
    return estTexteParDefaut(texte) ? '' : texte;
  }

  function ecrireDansChamp(saisie, texte) {
    var proto = saisie.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(saisie, texte); else saisie.value = texte;
    saisie.dispatchEvent(new Event('input', { bubbles: true }));
    saisie.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Écriture par la couche DOM d'abord : c'est la voie validée en test avec les règles 123FormBuilder
  function ecrireValeur(id, texte) {
    var dal = coucheDom();
    if (dal) {
      try {
        dal.setControlValueById(String(id), texte);
        var relu = dal.getControlValueById(String(id));
        if ((estVide(relu) ? '' : versTexte(relu)) === texte) return;
      } catch (e) { /* solution suivante */ }
    }
    var c = controle(id);
    if (c) {
      try { c.setValue({ value: texte }); return; } catch (e) { /* solution suivante */ }
    }
    var cont = conteneur(id);
    var saisie = cont ? cont.querySelector('input[type="text"], input:not([type]), textarea') : null;
    if (saisie) ecrireDansChamp(saisie, texte);
  }

  function ecouter(id, fn) {
    var c = controle(id);
    if (c && typeof c.on === 'function') {
      try { c.on('value-change', fn); return true; } catch (e) { return false; }
    }
    return false;
  }

  /* ---------- Calcul du statut ---------- */
  function calculerStatut() {
    var etab = normaliser(lireValeur(CONFIG.champEtablissement));
    if (!etab) return '';
    if (etab === normaliser(CONFIG.horsListe)) {
      var reponse = normaliser(lireValeur(CONFIG.champPublicPrive));
      if (reponse.indexOf('public') === 0) return CONFIG.valeurPublic;
      if (reponse.indexOf('prive') === 0) return CONFIG.valeurPrive;
      return '';
    }
    return estPublic[etab] ? CONFIG.valeurPublic : CONFIG.valeurPrive;
  }

  var dernierStatut = null;
  function synchroniser() {
    var statut = calculerStatut();
    if (statut === dernierStatut && statut === lireValeur(CONFIG.champStatut)) return;
    dernierStatut = statut;
    ecrireValeur(CONFIG.champStatut, statut);
  }

  /* ---------- Démarrage ---------- */
  function avertir(message) {
    if (window.console && console.warn) console.warn('[cge_statut_etablissement.js] ' + message);
  }

  function diagnostiquer() {
    if (!documentFormulaire()) avertir('interface JavaScript 123FormBuilder (loader.getEngine) introuvable : lecture directe des champs');
    ['champEtablissement', 'champPublicPrive', 'champStatut'].forEach(function (cle) {
      if (CONFIG[cle] && !conteneur(CONFIG[cle]) && !controle(CONFIG[cle])) avertir(cle + ' = ' + CONFIG[cle] + ' : aucun champ avec cet identifiant (data-id)');
    });
    avertir('version ' + VERSION_SCRIPT + ' | établissement = "' + lireValeur(CONFIG.champEtablissement) +
      '", public/privé = "' + lireValeur(CONFIG.champPublicPrive) +
      '", statut calculé = "' + calculerStatut() + '", statut enregistré = "' + lireValeur(CONFIG.champStatut) + '"');
  }

  var essais = 0;
  function demarrer() {
    if (!documentFormulaire() && essais++ < 50) { setTimeout(demarrer, 200); return; }
    window.PixCGE = window.PixCGE || {};
    window.PixCGE.diagnostic = diagnostiquer;
    ecouter(CONFIG.champEtablissement, synchroniser);
    ecouter(CONFIG.champPublicPrive, synchroniser);
    // Filet de sécurité si l'événement value-change n'est pas transmis
    setInterval(synchroniser, 300);
    synchroniser();
  }

  if (document.readyState === 'complete') demarrer();
  else window.addEventListener('load', demarrer);
})();
