/* fame.js — Portail El-Padré de la Cornus (R3R Production)
   Bascule de langue FR / EN via les attributs data-fr / data-en. */

(function () {
  'use strict';

  function setLangText(el, value) {
    if (value == null) { return; }
    if (el.children.length === 0) {
      el.textContent = value;
    }
  }

  function setLang(lang) {
    var l = (lang === 'en') ? 'en' : 'fr';
    document.querySelectorAll('[data-fr]').forEach(function (el) {
      var value = (l === 'fr') ? el.getAttribute('data-fr') : el.getAttribute('data-en');
      setLangText(el, value);
    });
    document.documentElement.lang = (l === 'fr') ? 'fr-CA' : 'en';
    var btnFr = document.getElementById('btn-fr');
    var btnEn = document.getElementById('btn-en');
    if (btnFr) { btnFr.classList.toggle('active', l === 'fr'); }
    if (btnEn) { btnEn.classList.toggle('active', l === 'en'); }
    try { localStorage.setItem('elpadre-lang', l); } catch (e) { /* stockage indisponible */ }
  }

  function init() {
    var saved = null;
    try { saved = localStorage.getItem('elpadre-lang'); } catch (e) { saved = null; }
    if (saved === 'en' || saved === 'fr') { setLang(saved); }
    var btnFr = document.getElementById('btn-fr');
    var btnEn = document.getElementById('btn-en');
    if (btnFr) { btnFr.addEventListener('click', function () { setLang('fr'); }); }
    if (btnEn) { btnEn.addEventListener('click', function () { setLang('en'); }); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
