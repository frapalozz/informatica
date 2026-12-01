/* Italiano / inglese, tutto nel browser: gli indirizzi restano gli stessi.
   - Nei template il testo italiano resta com'è; l'inglese sta accanto:
       data-en="..."           testo dell'elemento
       data-en-html="..."      contenuto con markup (solo testi scritti da noi nei template)
       data-en-<attributo>     es. data-en-aria-label, data-en-placeholder, data-en-title
       data-en-parole          traduce il testo con la lista "parole" di _data/traduzioni.yml
   - Le frasi usate dal JavaScript sono in _data/traduzioni.yml (testi), lette da #traduzioni.
   - Scelta: ?lang=en|it, poi quella salvata, poi la lingua del browser (inglese se viene
     prima dell'italiano), altrimenti italiano. L'interruttore è [data-lingua] nella barra in alto.
   Gli altri script leggono window.Lingua e ascoltano l'evento "lingua" per aggiornarsi. */
(function () {
  "use strict";

  var dati = { testi: {}, parole: {} };
  try { dati = JSON.parse(document.getElementById("traduzioni").textContent) || dati; } catch (e) { /* niente */ }
  var parole = Object.keys(dati.parole || {}).sort(function (a, b) { return b.length - a.length; });

  function salvata() { try { return localStorage.getItem("lingua"); } catch (e) { return null; } }
  function salva(l) { try { localStorage.setItem("lingua", l); } catch (e) { /* niente */ } }

  function iniziale() {
    var q = null;
    try { q = new URLSearchParams(window.location.search).get("lang"); } catch (e) { /* niente */ }
    if (q === "en" || q === "it") return q;
    var s = salvata();
    if (s === "en" || s === "it") return s;
    var prefs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < prefs.length; i++) {
      var p = String(prefs[i]).toLowerCase();
      if (p.indexOf("it") === 0) return "it";
      if (p.indexOf("en") === 0) return "en";
    }
    return "it";
  }

  function traduciParole(testo) {
    var out = testo;
    parole.forEach(function (it) {
      if (out.indexOf(it) > -1) out = out.split(it).join(dati.parole[it]);
    });
    return out;
  }

  // Il primo passaggio salva l'italiano in data-it*, così si può tornare indietro.
  function applica(lingua) {
    var en = lingua === "en";
    document.documentElement.lang = lingua;

    Array.prototype.forEach.call(document.querySelectorAll("[data-en]"), function (el) {
      if (el.dataset.it === undefined) el.dataset.it = el.textContent;
      el.textContent = en && el.dataset.en ? el.dataset.en : el.dataset.it;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-en-html]"), function (el) {
      if (el.dataset.itHtml === undefined) el.dataset.itHtml = el.innerHTML;
      el.innerHTML = en ? el.dataset.enHtml : el.dataset.itHtml;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-en-parole]"), function (el) {
      if (el.dataset.it === undefined) el.dataset.it = el.textContent;
      el.textContent = en ? traduciParole(el.dataset.it) : el.dataset.it;
    });
    // attributi: data-en-aria-label → aria-label, data-en-placeholder → placeholder, ...
    Array.prototype.forEach.call(document.querySelectorAll("*"), function (el) {
      for (var i = 0; i < el.attributes.length; i++) {
        var a = el.attributes[i].name;
        if (a.indexOf("data-en-") !== 0 || a === "data-en-html" || a === "data-en-parole") continue;
        var nome = a.slice(8), salvato = "data-it-" + nome;
        if (!el.hasAttribute(salvato)) el.setAttribute(salvato, el.getAttribute(nome) || "");
        el.setAttribute(nome, en ? el.getAttribute(a) : el.getAttribute(salvato));
      }
    });

    Lingua.corrente = lingua;
    Array.prototype.forEach.call(document.querySelectorAll("[data-lingua]"), function (b) {
      b.textContent = en ? "IT" : "EN";
      b.setAttribute("aria-label", en ? "Passa all'italiano" : "Switch to English");
      b.setAttribute("lang", en ? "it" : "en");
    });
    document.dispatchEvent(new CustomEvent("lingua", { detail: lingua }));
  }

  var Lingua = window.Lingua = {
    corrente: "it",
    // t("giorni_fa", "{n} giorni fa", {n: 3}): l'inglese da _data/traduzioni.yml, se c'è
    t: function (chiave, italiano, valori) {
      var s = Lingua.corrente === "en" && dati.testi[chiave] ? dati.testi[chiave] : italiano;
      Object.keys(valori || {}).forEach(function (k) { s = s.split("{" + k + "}").join(valori[k]); });
      return s;
    },
    imposta: function (l) { salva(l); applica(l); }
  };

  Array.prototype.forEach.call(document.querySelectorAll("[data-lingua]"), function (b) {
    b.addEventListener("click", function () { Lingua.imposta(Lingua.corrente === "en" ? "it" : "en"); });
  });

  var l = iniziale();
  if (l === "en") applica("en");
  else Lingua.corrente = "it";
})();
