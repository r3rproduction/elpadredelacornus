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

/* Corrections bêta phase 2 (2026-12-11) — Écouter le MP3 + téléchargement promo.
   Même mécanisme que le portail Chikas : validation côté serveur uniquement
   (POST /api/promo/validate), aucune valeur de code en clair ici ;
   localStorage ne stocke QUE {"expires_at": "<ISO 8601>"} — jamais le code.
   Sans code valide : « Paiement bientôt disponible », aucun fichier distribué.
   Titre sans MP3 réel : message honnête, aucun téléchargement, même avec promo. */
(function () {
  'use strict';
  var PROMO_API = 'https://fame-server.thastevefame.workers.dev/api/promo/validate';
  var PROMO_KEY = 'elpadre_promo';
  var promoExpiresAt = null, promoUnlocked = false;
  function isEn() { return (document.documentElement.lang || '').indexOf('en') === 0; }
  function txt(fr, en) { return isEn() ? en : fr; }
  function fmtDate(iso) { if (!iso) return ''; try { var d = new Date(iso); if (isNaN(d.getTime())) return iso; return d.toLocaleDateString(isEn() ? 'en-CA' : 'fr-CA', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return iso; } }
  function okText() { var b = txt('Code accepté \u2014 téléchargements gratuits et illimités', 'Code accepted \u2014 free unlimited downloads'); var d = fmtDate(promoExpiresAt); return d ? b + txt(' (valide jusqu\'au ' + d + ')', ' (valid until ' + d + ')') : b; }
  function readStored() { try { var raw = localStorage.getItem(PROMO_KEY); if (!raw) return false; var d = JSON.parse(raw); if (!d || !d.expires_at) return false; var t = Date.parse(d.expires_at); if (isNaN(t) || t <= Date.now()) return false; promoExpiresAt = d.expires_at; return true; } catch (e) { return false; } }
  function clearStored() { try { localStorage.removeItem(PROMO_KEY); } catch (e) {} promoExpiresAt = null; }
  promoUnlocked = readStored(); if (!promoUnlocked) clearStored();
  function msgFor(btn) {
    var host = btn.closest('li') || btn.closest('.carte-single') || btn.parentNode;
    var m = host ? host.querySelector('.dl-msg') : null;
    if (!m && host) { m = document.createElement('span'); m.className = 'dl-msg'; m.setAttribute('role', 'status'); m.setAttribute('aria-live', 'polite'); host.appendChild(m); }
    return m;
  }
  function refreshLabels() {
    document.querySelectorAll('.dl-btn').forEach(function (btn) {
      if (promoUnlocked && btn.getAttribute('data-mp3')) { btn.textContent = txt('Télécharger \u2014 gratuit', 'Download \u2014 free'); return; }
      var lab = btn.getAttribute(isEn() ? 'data-en' : 'data-fr'); if (lab) btn.textContent = lab;
    });
    var m = document.getElementById('promo-msg');
    if (m && promoUnlocked) m.textContent = okText();
  }
  function init() {
    document.querySelectorAll('.dl-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var msg = msgFor(btn), item = btn.getAttribute('data-item') || '', url = btn.getAttribute('data-mp3');
        if (!url) { if (msg) msg.textContent = txt('MP3 pas encore disponible pour ce titre \u2014 aucun fichier à télécharger pour l\'instant.', 'MP3 not available yet for this track \u2014 no file to download yet.'); return; }
        if (promoUnlocked) {
          var a = document.createElement('a'); a.href = url;
          var base = url.split('?')[0].split('/').pop(); if (base) a.download = base;
          document.body.appendChild(a); a.click(); a.remove();
          if (msg) msg.textContent = txt('Téléchargement lancé \u2014 ', 'Download started \u2014 ') + item;
          return;
        }
        if (msg) msg.textContent = txt('Paiement bientôt disponible \u2014 ', 'Payment coming soon \u2014 ') + item;
        var pm = document.getElementById('payment-msg');
        if (pm && pm !== msg) pm.textContent = txt('Paiement bientôt disponible \u2014 le paiement PayPal n\'est pas encore branché.', 'Payment coming soon \u2014 PayPal payment is not connected yet.');
      });
    });
    document.querySelectorAll('.listen-mp3-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-playlist-index'), 10), tries = 0;
        var sec = document.getElementById('lecteur');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        (function attempt() {
          if (window.Lecteur45Tours && window.Lecteur45Tours.jouerTitreParIndexPlaylist(idx)) return;
          if (++tries < 50) setTimeout(attempt, 200);
        })();
      });
    });
    document.querySelectorAll('.lecteur-piste.jouable').forEach(function (ligne) {
      ligne.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ligne.click(); }
      });
    });
    var apply = document.getElementById('promo-apply');
    if (apply) apply.addEventListener('click', function () {
      var inp = document.getElementById('promo-code'), v = inp ? inp.value.trim() : '', m = document.getElementById('promo-msg');
      if (!v) { if (m) m.textContent = txt('Code invalide', 'Invalid code'); return; }
      if (m) m.textContent = txt('Vérification\u2026', 'Checking\u2026');
      apply.disabled = true;
      fetch(PROMO_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: v }) })
        .then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d || {} }; }); })
        .then(function (res) {
          apply.disabled = false; var d = res.data;
          if (res.status === 200 && d.valid) {
            promoUnlocked = true; promoExpiresAt = d.expires_at || null;
            try { localStorage.setItem(PROMO_KEY, JSON.stringify({ expires_at: d.expires_at })); } catch (e) {}
            if (inp) inp.value = '';
            if (m) m.textContent = okText(); refreshLabels();
          } else if (res.status === 200 && d.reason === 'expired') {
            promoUnlocked = false; clearStored(); refreshLabels();
            var dd = fmtDate(d.expires_at);
            if (m) m.textContent = dd ? txt('Code expiré le ' + dd, 'Code expired on ' + dd) : txt('Code expiré', 'Code expired');
          } else if (res.status === 429) {
            var s = d.retry_after_seconds || 60;
            if (m) m.textContent = txt('Trop de tentatives \u2014 réessayez dans ' + s + ' secondes.', 'Too many attempts \u2014 try again in ' + s + ' seconds.');
          } else if (res.status === 200) {
            if (m) m.textContent = txt('Code invalide', 'Invalid code');
          } else if (m) m.textContent = txt('Vérification impossible \u2014 vérifiez la connexion puis réessayez.', 'Could not verify \u2014 check your connection and try again.');
        }).catch(function () {
          apply.disabled = false;
          if (m) m.textContent = txt('Vérification impossible \u2014 vérifiez la connexion puis réessayez.', 'Could not verify \u2014 check your connection and try again.');
        });
    });
    ['btn-fr', 'btn-en'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener('click', function () { setTimeout(refreshLabels, 0); });
    });
    document.querySelectorAll('.lang button[data-set-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(refreshLabels, 0); });
    });
    refreshLabels();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
