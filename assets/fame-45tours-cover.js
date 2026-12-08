/* ============================================================================
   fame-45tours-cover.js — v1.0.0 — 7 déc. 2026
   Pochette de l'album en cercle sur le 45 tours du lecteur.
   ----------------------------------------------------------------------------
   Modèle (identique sur les 6 portails artistes) : le vinyle #lecteur-vinyle
   porte une étiquette centrale ronde (.vinyle-etiquette, 34 % du disque).
   Ce module y ajoute la pochette de la chanson en cours, découpée en
   cercle à la même taille, à la place de l'étiquette texte — et elle tourne
   avec le disque (elle est dedans, .vinyle.playing l'anime déjà).

   Source de vérité : #lecteur-pochette, l'image du panneau « en cours »,
   déjà mise à jour par player-engine.js (afficherTitreCourant) à chaque
   changement de chanson. Ce module ne fait que la recopier sur le vinyle :
   chaque chanson jouée affiche donc sa propre pochette, automatiquement.
   Aucune pochette n'est inventée : sans pochette (image masquée, sans src,
   ou aucun titre choisi), le vinyle garde son étiquette texte d'origine.
   ========================================================================== */
(function () {
  'use strict';

  var CSS =
    '#lecteur .vinyle .vinyle-pochette{' +
      'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);' +
      'width:34%;height:34%;border-radius:50%;object-fit:cover;' +
      'display:none;z-index:2;border:2px solid rgba(255,255,255,.25);' +
      'background:#000;' +
    '}' +
    '#lecteur .vinyle.a-pochette .vinyle-pochette{display:block;}' +
    '#lecteur .vinyle.a-pochette .vinyle-etiquette{visibility:hidden;}' +
    '#lecteur .vinyle .vinyle-axe{z-index:3;}';

  /* Textes affichés par player-engine tant qu'aucun titre n'est choisi. */
  var TITRES_ATTENTE = [
    'Choisis un titre ci-dessous',
    'Choose a track below'
  ];

  var vinyle = null, imgVinyle = null, imgPanneau = null, elTitre = null;

  function titreChoisi() {
    if (!elTitre) return true;
    var t = (elTitre.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) return false;
    for (var i = 0; i < TITRES_ATTENTE.length; i++) {
      if (t === TITRES_ATTENTE[i]) return false;
    }
    return true;
  }

  function masquer() {
    if (imgVinyle) {
      imgVinyle.removeAttribute('src');
      imgVinyle.alt = '';
    }
    if (vinyle) vinyle.classList.remove('a-pochette');
  }

  function afficher(src, alt) {
    if (!imgVinyle || !vinyle) return;
    if (imgVinyle.getAttribute('src') !== src) imgVinyle.setAttribute('src', src);
    imgVinyle.alt = alt || '';
    vinyle.classList.add('a-pochette');
  }

  function sync() {
    if (!vinyle || !imgVinyle) return;
    if (!imgPanneau || !titreChoisi()) { masquer(); return; }
    /* player-engine masque l'image du panneau (display:none, src retiré)
       quand le titre n'a pas de pochette : le vinyle reste sans image. */
    if (imgPanneau.style && imgPanneau.style.display === 'none') { masquer(); return; }
    var src = imgPanneau.getAttribute('src');
    if (!src) { masquer(); return; }
    afficher(src, imgPanneau.alt || '');
  }

  function init() {
    vinyle = document.getElementById('lecteur-vinyle');
    imgPanneau = document.getElementById('lecteur-pochette');
    elTitre = document.getElementById('lecteur-titre');
    if (!vinyle) return;

    var style = document.createElement('style');
    style.id = 'fame-45tours-cover-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    imgVinyle = document.createElement('img');
    imgVinyle.className = 'vinyle-pochette';
    imgVinyle.alt = '';
    imgVinyle.setAttribute('aria-hidden', 'true');
    imgVinyle.addEventListener('error', masquer);
    vinyle.insertBefore(imgVinyle, vinyle.firstChild);

    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(sync);
      if (imgPanneau) obs.observe(imgPanneau, { attributes: true, attributeFilter: ['src', 'style', 'alt'] });
      if (elTitre) obs.observe(elTitre, { childList: true, characterData: true, subtree: true });
    } else if (typeof setInterval !== 'undefined') {
      setInterval(sync, 500);
    }
    sync();
  }

  window.Fame45ToursCover = {
    sync: sync,
    setCover: function (url, alt) {
      if (!url) { masquer(); return; }
      afficher(url, alt || '');
    },
    version: '1.0.0'
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
