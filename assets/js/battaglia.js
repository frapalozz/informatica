/* La battaglia tra cani e gatti sulla pagina 404.
   Si vede se si arriva da uno dei siti in battaglia.siti (_config.yml: lo script in
   _includes/head.html porta qui e salva la pagina richiesta) oppure aprendo /battaglia/.
   Gli sprite sono quelli di Bit e Buddy: il gatto lo disegna assistente.js (window.BitSprite),
   il cane è il foglio di assistente.css. Senza assistente i gatti diventano emoji.

   Durante la partita: eventi a sorpresa (aspirapolvere, postino, topo, pallina), Bit e Buddy
   giganti che raddoppiano i punti, telecronaca, tremolio e stelline, suoni 8-bit (spenti
   finché non si accendono). Sullo sfondo una fattoria in pixel art (assets/js/paesaggio.js):
   si combatte sul prato, sotto la staccionata. A dicembre palle di neve con il cappello di Natale, ad Halloween
   i gatti volano sulle scope. Con "riduci movimento" resta una scena ferma. */
(function () {
  "use strict";

  var script = document.currentScript;
  var BASE = (script && script.getAttribute("data-base")) || "";
  var section = document.getElementById("battaglia");
  if (!section) return;

  function get(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function drop(key) { try { sessionStorage.removeItem(key); } catch (e) { /* niente */ } }

  var from = get("battaglia-da");
  var direct = /\/battaglia\/?$/.test(window.location.pathname);
  if (!from && !direct) return; // un 404 qualunque: resta quello normale

  drop("battaglia-da");

  // Il pulsante "Entra" porta alla pagina che si voleva aprire (solo indirizzi di questo sito).
  var enter = section.querySelector(".battaglia-entra");
  if (from && from.charAt(0) === "/" && from.charAt(1) !== "/" && !/^\/battaglia\/?$/.test(from)) enter.href = from;
  else enter.href = BASE + "/";

  var normal = document.getElementById("pagina-404");
  if (normal) normal.style.display = "none"; // ha "flex" di Tailwind: hidden non basta
  section.hidden = false;
  document.title = "Battaglia! | " + document.title.split(" | ").pop();
  setTimeout(function () { enter.hidden = false; }, 5000);

  var arena = section.querySelector(".battaglia-arena");
  var cronacaEl = section.querySelector(".battaglia-cronaca");
  var points = { gatto: 0, cane: 0 };
  var pointsEl = {
    gatto: section.querySelector('[data-punti="gatto"]'),
    cane: section.querySelector('[data-punti="cane"]')
  };
  var x2El = {
    gatto: section.querySelector('[data-x2="gatto"]'),
    cane: section.querySelector('[data-x2="cane"]')
  };
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var PER_TEAM = window.innerWidth < 640 ? 5 : 9;
  var W = 55, H = 45; // stessa misura di Bit su desktop
  var SOUNDS = {
    gatto: ["MIAO!", "FSSS!", "MRRAW!", "ZAMPATA!", "PFFT!"],
    cane: ["BAU!", "GRRR!", "WOOF!", "ARF!", "MORSO!"],
    any: ["SBAM!", "POW!", "PAF!", "CRASH!", "ZOT!"],
    neve: ["PLOF!", "SPLAT!", "FLUMP!", "PUF!"]
  };
  var NOMI = {
    gatto: ["Micio", "Tigre", "Romeo", "Briciola", "Nuvola", "Zorro", "Pepe", "Ombra", "Fuffi", "Mirtillo", "Polpetta"],
    cane: ["Fido", "Rocky", "Birba", "Argo", "Lampo", "Tobia", "Chicco", "Brio", "Zeus", "Biscotto", "Pongo"]
  };
  var SQUADRA = { gatto: "gatti", cane: "cani" };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  // ── Stagione: ?gatto=strega|natale la forza (come per Bit) ──
  var stagione = (function () {
    var forced = null;
    try { forced = new URLSearchParams(window.location.search).get("gatto"); } catch (e) { /* niente */ }
    if (forced === "strega" || forced === "natale") return forced;
    if (forced === "arancione" || forced === "normale") return "";
    var d = new Date(), m = d.getMonth(), g = d.getDate();
    if ((m === 9 && g >= 15) || (m === 10 && g === 1)) return "strega";
    return m === 11 && g <= 26 ? "natale" : "";
  })();
  var natale = stagione === "natale", strega = stagione === "strega";

  // ── Paesaggio (assets/js/paesaggio.js): il cielo occupa la parte alta, si combatte sul prato ──
  var ORIZZONTE = 0.3;
  if (window.BattagliaPaesaggio) window.BattagliaPaesaggio(arena, { orizzonte: ORIZZONTE, stagione: stagione });
  else ORIZZONTE = 0;
  // y minima per chi cammina: i piedi restano sotto la staccionata
  function terra(box, h) { return Math.max(0, box.height * ORIZZONTE - (h || H) * 0.45); }

  // ── Telecronaca ─────────────────────────────────────────────
  var FRASI = {
    colpo: [
      "{v} entra in scivolata su {p}! Che azione!",
      "Zampata di {v}! {p} va a terra!",
      "{v} non perdona: {p} vede le stelle!",
      "Che colpo di {v}! Il pubblico è in piedi!",
      "{p} ci prova, ma {v} è più veloce!",
      "Contropiede di {v}! Punto per i {sq}!",
      "{v} dribbla tutti e colpisce {p}!",
      "Incredibile {v}! {p} chiede il VAR!",
      "{v} va di testa! {p} non se l'aspettava!",
      "Azione da manuale di {v}!"
    ],
    neve: [
      "Palla di neve di {v}! {p} diventa un pupazzo!",
      "{v} prende la mira... centro su {p}!",
      "Bordata di neve! {p} è tutto bianco!",
      "{v} lancia da lontano: SPLAT su {p}!",
      "Che mira, {v}! {p} sparisce sotto la neve!"
    ],
    scopa: [
      "{v} piomba dal cielo sulla scopa! {p} non l'ha visto arrivare!",
      "Picchiata di {v}! {p} va a gambe all'aria!",
      "{v} vola basso e colpisce {p}! Magia nera!"
    ],
    boss: [
      "{v} GIGANTE travolge {p}! Punti doppi!",
      "{p} contro {v} gigante? Non c'era partita!",
      "{v} schiaccia {p} come una mosca!"
    ]
  };
  var lastCronaca = 0;
  function cronaca(testo, forza) {
    var now = performance.now();
    if (!forza && now - lastCronaca < 1400) return;
    lastCronaca = now;
    cronacaEl.textContent = testo;
    if (!reduced) { cronacaEl.classList.remove("battaglia-cronaca-nuova"); void cronacaEl.offsetWidth; cronacaEl.classList.add("battaglia-cronaca-nuova"); }
  }
  function frase(tipo, v, p) {
    return pick(FRASI[tipo]).replace(/\{v\}/g, v.nome).replace(/\{p\}/g, p.nome).replace(/\{sq\}/g, SQUADRA[v.team]);
  }

  // ── Suoni 8-bit (Web Audio, niente file). Spenti finché non si preme il pulsante ──
  var suoniBtn = section.querySelector(".battaglia-suoni");
  var audio = null, suoniOn = false, lastSuono = 0;
  function aggiornaBtn() {
    suoniBtn.setAttribute("aria-pressed", String(suoniOn));
    suoniBtn.textContent = suoniOn ? "Suoni: sì" : "Suoni: no";
  }
  if (suoniBtn) {
    suoniBtn.addEventListener("click", function () {
      suoniOn = !suoniOn;
      if (suoniOn && !audio) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audio = new Ctx(); else suoniOn = false;
      }
      if (audio && audio.state === "suspended") audio.resume();
      aggiornaBtn();
      if (suoniOn) suono("evento");
    });
    aggiornaBtn();
  }
  // note: [frequenza iniziale, frequenza finale, durata in s]
  var EFFETTI = {
    colpo: { tipo: "square", note: [[180, 60, 0.08]], vol: 0.06 },
    gatto: { tipo: "square", note: [[620, 900, 0.09], [900, 520, 0.14]], vol: 0.04 },
    cane: { tipo: "square", note: [[260, 170, 0.08], [0, 0, 0.04], [240, 150, 0.08]], vol: 0.05 },
    neve: { tipo: "triangle", note: [[420, 90, 0.12]], vol: 0.09 },
    boss: { tipo: "square", note: [[262, 262, 0.09], [330, 330, 0.09], [392, 392, 0.09], [523, 523, 0.2]], vol: 0.05 },
    evento: { tipo: "square", note: [[660, 660, 0.07], [880, 880, 0.1]], vol: 0.04 },
    aspirapolvere: { tipo: "sawtooth", note: [[90, 140, 0.5], [140, 90, 0.5]], vol: 0.03 }
  };
  function suono(nome) {
    if (!suoniOn || !audio) return;
    var now = audio.currentTime;
    if (nome !== "boss" && nome !== "evento" && now - lastSuono < 0.12) return;
    lastSuono = now;
    var e = EFFETTI[nome], t = now;
    e.note.forEach(function (n) {
      if (n[0]) {
        var o = audio.createOscillator(), g = audio.createGain();
        o.type = e.tipo;
        o.frequency.setValueAtTime(n[0], t);
        o.frequency.exponentialRampToValueAtTime(Math.max(1, n[1]), t + n[2]);
        g.gain.setValueAtTime(e.vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + n[2] + 0.02);
      }
      t += n[2];
    });
  }

  // ── Disegni in pixel degli ospiti a sorpresa (rivolti a destra) ──
  var COLORI = {
    o: "#141414", H: "#9ca3af", R: "#dc2626", W: "#fafafa", D: "#374151", K: "#111111", B: "#1d4ed8",
    S: "#f2c29b", e: "#111111", Y: "#facc15", N: "#8b5a2b", G: "#9ca3af", P: "#f9a8d4", t: "#f9a8d4",
    n: "#f9a8d4", F: "#d4d4d8"
  };
  var ARTE = {
    aspirapolvere: ["oo................", "oHo...............", ".oHo..............", "..oHo.............", "...oHo............", "....oHoooooo......", "....oRRRRRRRo.....", "...oRRRRRRRRRo....", "...oRRWWRRRRRo....", "...oRRRRRRRRRRoooo", "...oDDDDDDDDDDDDDo", "....oKo.....oKo...", "....ooo.....ooo..."],
    postino: ["....oooo....", "...oBBBBo...", "..oBBYBBBoo.", "...oSSSSo...", "...oSSeSo...", "...oSSSSo...", "....oSSo....", "..oBBBBBBo..", ".oBBBBBBBBo.", ".oSoBBBBoSo.", "..oBBBBBBoNo", "..oBBBBBBoNo", "..oDDDDDDooo", "..oDDooDDo..", "..oDDooDDo..", "..oDDooDDo..", ".oKKKoKKKo..", ".ooooooooo.."],
    topo: ["........oo..", ".......oPo..", "..ooooooGGo.", "toGGGGGGGeGo", "t.oGGGGGGGGn", "...oooooooo."],
    pallina: ["..ooo..", ".oRRRo.", "oRWRRRo", "oRRRRRo", "oRRRRRo", ".oRRRo.", "..ooo.."],
    neve: [".ooo.", "oWWWo", "oWWFo", "oWFFo", ".ooo."]
  };
  var PX = 3; // poco più di un pixel di Bit, così si vedono bene
  function pixelSvg(rows) {
    var r = "";
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var c = COLORI[row[x]];
        if (c) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>';
      }
    });
    var w = rows[0].length, h = rows.length;
    return '<svg viewBox="0 0 ' + w + " " + h + '" width="' + w * PX + '" height="' + h * PX +
      '" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + r + "</svg>";
  }

  // ── Combattenti ─────────────────────────────────────────────
  var catSvg = null;
  function catArt() {
    if (!catSvg && window.BitSprite) catSvg = window.BitSprite.svg();
    return catSvg || '<span class="battaglia-emoji">🐱</span>';
  }

  var fighters = [];
  var nomiUsati = { gatto: 0, cane: 0 };
  function makeFighter(team, opts) {
    opts = opts || {};
    var el = document.createElement("div");
    el.className = "bit-fighter battaglia-" + team + (opts.boss ? " battaglia-boss" : "");
    el.dataset.frame = "walk1";
    el.style.width = W + "px";
    el.style.height = H + "px";
    if (team === "cane") {
      el.style.setProperty("--bit-dog-w", (H * 90 / 57).toFixed(1) + "px");
      var cappello = natale && window.BitSprite && window.BitSprite.santaDog ? window.BitSprite.santaDog() : "";
      el.innerHTML = '<span class="bit-dog">' + cappello + "</span>";
    } else {
      el.innerHTML = catArt();
      if (strega && !opts.boss) el.dataset.skin = "witch"; // Bit gigante resta arancione
    }
    if (natale) el.dataset.natale = "";
    arena.appendChild(el);
    var box = arena.getBoundingClientRect();
    var size = opts.boss ? 2.2 : 1;
    // i gatti partono da sinistra, i cani da destra (il boss entra da fuori)
    var f = {
      el: el, team: team, boss: !!opts.boss, size: size,
      nome: opts.boss ? (team === "gatto" ? "Bit" : "Buddy") : NOMI[team][nomiUsati[team]++ % NOMI[team].length],
      x: opts.boss ? (team === "gatto" ? -W * size : box.width) :
        team === "gatto" ? rand(0, box.width * 0.3) : rand(box.width * 0.7 - W, box.width - W),
      y: opts.boss ? rand(terra(box, H * size), Math.max(terra(box, H * size), box.height - H * size)) : rand(terra(box), Math.max(terra(box), box.height - H)),
      speed: opts.boss ? 75 : rand(60, 110),
      stunned: 0, hop: 0, hopT: 0, target: null, step: rand(0, 300), cool: rand(0.5, 2)
    };
    f.dir = team === "gatto" ? 1 : -1;
    fighters.push(f);
    return f;
  }
  function removeFighter(f) {
    f.el.remove();
    fighters = fighters.filter(function (o) { return o !== f; });
    fighters.forEach(function (o) { if (o.target === f) o.target = null; });
  }

  // Il gatto arriva quando assistente.js ha disegnato lo sprite (può essere dopo questo script).
  var t0 = 0;
  function start() {
    for (var i = 0; i < PER_TEAM; i++) { makeFighter("gatto"); makeFighter("cane"); }
    if (reduced) { staticScene(); return; }
    if (natale) cronaca("Calcio d'inizio! Oggi si gioca sulla neve!", true);
    else if (strega) cronaca("Calcio d'inizio! I gatti arrivano in volo!", true);
    requestAnimationFrame(loop);
  }
  if (window.BitSprite) start();
  else {
    var started = false;
    var go = function () { if (!started) { started = true; start(); } };
    document.addEventListener("bit-sprite", go, { once: true });
    setTimeout(go, 1500); // assistente spento o lento: si combatte con le emoji
  }

  function draw(f) {
    var lift = f.hop > 0 ? Math.sin(Math.PI * (1 - f.hop)) * 28 : 0;
    if (f.vola) lift += 10 + Math.sin(f.step / 220) * 5; // i gatti sulla scopa ondeggiano
    var s = f.size !== 1 ? " scale(" + f.size + ")" : "";
    f.el.style.transform = "translate3d(" + f.x.toFixed(1) + "px," + (f.y - lift).toFixed(1) + "px,0)" + s;
    f.el.style.zIndex = String(Math.round(f.y + H * f.size));
    f.el.dataset.dir = String(f.dir);
  }

  function cloud(x, y, team, words) {
    var c = document.createElement("span");
    c.className = "battaglia-nuvola";
    c.textContent = words ? pick(words) : Math.random() < 0.5 ? pick(SOUNDS.any) : pick(SOUNDS[team]);
    c.style.left = x + "px";
    c.style.top = y + "px";
    arena.appendChild(c);
    if (!reduced) setTimeout(function () { c.remove(); }, 900);
  }

  // Impatto: stelline da cartone animato e un piccolo tremolio dell'arena.
  var tremaFino = 0;
  function impatto(x, y, forte) {
    if (reduced) return;
    var n = forte ? 7 : 4;
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.className = "battaglia-stella";
      s.textContent = i % 3 ? "✦" : "★";
      var a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3), r = rand(26, forte ? 70 : 46);
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.style.setProperty("--dx", Math.round(Math.cos(a) * r) + "px");
      s.style.setProperty("--dy", Math.round(Math.sin(a) * r) + "px");
      arena.appendChild(s);
      setTimeout(s.remove.bind(s), 650);
    }
    var now = performance.now();
    if (now > tremaFino) {
      tremaFino = now + (forte ? 450 : 260);
      arena.classList.remove("battaglia-trema", "battaglia-trema-forte");
      void arena.offsetWidth;
      arena.classList.add(forte ? "battaglia-trema-forte" : "battaglia-trema");
    }
  }

  function nearestEnemy(f) {
    var best = null, bestD = Infinity;
    fighters.forEach(function (o) {
      if (o.team === f.team || o.stunned > 0 || o.uscita) return;
      var d = Math.hypot(o.x - f.x, o.y - f.y);
      if (d < bestD) { bestD = d; best = o; }
    });
    return best;
  }

  var doppio = { gatto: 0, cane: 0 }; // fino a quando (ms) i punti di una squadra valgono doppio
  function punto(team) {
    points[team] += performance.now() < doppio[team] ? 2 : 1;
    pointsEl[team].textContent = points[team];
  }

  // Chi vince colpisce, chi perde vola via con un saltello e resta stordito un attimo.
  function colpisci(winner, loser, tipo) {
    var cx = (winner.x + loser.x) / 2 + W / 2, cy = Math.min(winner.y, loser.y);
    cloud(cx, cy, winner.team, tipo === "neve" ? SOUNDS.neve : null);
    impatto(loser.x + W * loser.size / 2, loser.y + H / 2, winner.boss);
    suono(tipo === "neve" ? "neve" : winner.boss ? "colpo" : Math.random() < 0.5 ? winner.team : "colpo");
    punto(winner.team);
    cronaca(frase(winner.boss ? "boss" : tipo === "neve" ? "neve" : winner.vola ? "scopa" : "colpo", winner, loser));
    if (loser.boss) { loser.stunned = 0.6; return; } // i giganti non cadono
    loser.stunned = rand(1.2, 2.2);
    loser.hop = 1;
    loser.kx = (loser.x < winner.x ? -1 : 1) * rand(160, 260) * (winner.boss ? 1.6 : 1);
    loser.ky = rand(-120, 120);
    loser.el.dataset.frame = "sleep";
    if (tipo !== "neve") {
      winner.el.dataset.frame = "play";
      winner.stunned = 0.35; // anche il vincitore si ferma a esultare
      winner.target = null;
    }
  }

  function clash(a, b) {
    var winner = a.boss ? a : b.boss ? b : Math.random() < 0.5 ? a : b;
    colpisci(winner, winner === a ? b : a, "mischia");
  }

  // ── Palle di neve (a dicembre si combatte a distanza) ──
  var palle = [];
  function lancia(f, t) {
    var el = document.createElement("span");
    el.className = "battaglia-oggetto battaglia-palla-neve";
    el.innerHTML = pixelSvg(ARTE.neve);
    arena.appendChild(el);
    var p = { el: el, da: f, a: t, x: f.x + (f.dir > 0 ? W * f.size : 0), y: f.y + 8, vita: 1.6 };
    palle.push(p);
    f.el.dataset.frame = "play";
    f.stunned = 0.3;
  }
  function muoviPalle(dt) {
    palle = palle.filter(function (p) {
      var t = p.a, tx = t.x + W * t.size / 2, ty = t.y + H * t.size / 3;
      var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
      p.vita -= dt;
      if (d < 18 || p.vita <= 0 || fighters.indexOf(t) < 0) {
        if (d < 18 && fighters.indexOf(t) >= 0 && t.stunned <= 0 && fighters.indexOf(p.da) >= 0) colpisci(p.da, t, "neve");
        else if (d < 18) cloud(p.x, p.y, p.da.team, SOUNDS.neve);
        p.el.remove();
        return false;
      }
      var v = 340 * dt;
      p.x += (dx / d) * Math.min(v, d);
      p.y += (dy / d) * Math.min(v, d) - Math.sin(Math.min(1, p.vita) * Math.PI) * 0.6; // un po' di parabola
      p.el.style.transform = "translate3d(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0)";
      return true;
    });
  }

  // ── Ospiti a sorpresa ───────────────────────────────────────
  // attira: la squadra che lo insegue (e smette di combattere); fuggono: scappano tutti.
  var EVENTI = [
    { tipo: "aspirapolvere", fuggono: true, velocita: 150, frase: "Attenzione, l'aspirapolvere! Tutti in fuga!", suono: "aspirapolvere" },
    { tipo: "postino", attira: "cane", velocita: 105, frase: "Arriva il postino... e i cani perdono la testa!" },
    { tipo: "topo", attira: "gatto", velocita: 125, frase: "Un topo in campo! I gatti si distraggono!" },
    { tipo: "pallina", attira: "cane", velocita: 140, frase: "Una pallina! I cani non resistono!" }
  ];
  var evento = null, prossimoEvento = 0, prossimoBoss = 0, ultimoTipo = "";
  function nuovoEvento() {
    var scelte = EVENTI.filter(function (e) { return e.tipo !== ultimoTipo; });
    var e = pick(scelte);
    ultimoTipo = e.tipo;
    var box = arena.getBoundingClientRect();
    var rows = ARTE[e.tipo], w = rows[0].length * PX, h = rows.length * PX;
    var dir = Math.random() < 0.5 ? 1 : -1;
    var el = document.createElement("span");
    el.className = "battaglia-oggetto battaglia-" + e.tipo;
    el.innerHTML = pixelSvg(rows);
    arena.appendChild(el);
    evento = {
      def: e, el: el, w: w, h: h, dir: dir, t: 0,
      x: dir > 0 ? -w : box.width, y: rand(Math.max(h, terra(box, h)), Math.max(h, terra(box, h), box.height - h)), y0: 0
    };
    evento.y0 = evento.y;
    cronaca(e.frase, true);
    suono(e.suono || "evento");
  }
  function muoviEvento(dt, box) {
    var e = evento;
    e.t += dt;
    e.x += e.dir * e.def.velocita * dt;
    if (e.def.tipo === "topo") e.y = e.y0 + Math.sin(e.t * 7) * 30;
    var salto = e.def.tipo === "pallina" ? Math.abs(Math.sin(e.t * 6)) * 40 : 0;
    e.y = Math.max(terra(box, e.h), Math.min(box.height - e.h, e.y));
    e.el.style.transform = "translate3d(" + e.x.toFixed(1) + "px," + (e.y - salto).toFixed(1) + "px,0)" + (e.dir < 0 ? " scaleX(-1)" : "");
    e.el.style.zIndex = String(Math.round(e.y + e.h));
    if (e.x < -e.w - 20 || e.x > box.width + 20) {
      e.el.remove();
      evento = null;
      prossimoEvento = performance.now() + rand(7000, 12000);
    }
  }

  // ── Bit e Buddy giganti: i punti della loro squadra valgono doppio ──
  function entraBoss() {
    var team = Math.random() < 0.5 ? "gatto" : "cane";
    if (fighters.some(function (f) { return f.boss; })) return;
    var b = makeFighter(team, { boss: true });
    b.fine = performance.now() + 9000;
    doppio[team] = b.fine;
    x2El[team].hidden = false;
    cronaca("Entra " + (team === "gatto" ? "BIT" : "BUDDY") + " GIGANTE! Punti doppi per i " + SQUADRA[team] + "!", true);
    suono("boss");
    if (!reduced) impatto(arena.clientWidth / 2, arena.clientHeight / 2, true);
  }

  var last = 0;
  function loop(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (document.hidden) { requestAnimationFrame(loop); return; }
    if (!t0) { t0 = now; prossimoEvento = now + 7000; prossimoBoss = now + 18000; }
    var box = arena.getBoundingClientRect();
    var maxX = Math.max(0, box.width - W), maxY = Math.max(0, box.height - H);

    if (!evento && now > prossimoEvento) nuovoEvento();
    if (evento) muoviEvento(dt, box);
    if (now > prossimoBoss) { entraBoss(); prossimoBoss = now + rand(40000, 55000); }
    ["gatto", "cane"].forEach(function (t) { if (now > doppio[t]) x2El[t].hidden = true; });
    muoviPalle(dt);

    fighters.slice().forEach(function (f) {
      var fw = W * f.size, fh = H * f.size;
      if (f.boss && now > f.fine && !f.uscita) { f.uscita = true; cronaca((f.team === "gatto" ? "Bit" : "Buddy") + " gigante esce tra gli applausi!", true); }
      if (f.uscita) {
        // il gigante torna da dove è venuto e sparisce
        f.dir = f.team === "gatto" ? -1 : 1;
        f.x += f.dir * f.speed * 1.5 * dt;
        f.step += dt * 1000;
        f.el.dataset.frame = Math.floor(f.step / 160) % 2 ? "walk2" : "walk1";
        draw(f);
        if (f.x < -fw - 10 || f.x > box.width + 10) removeFighter(f);
        return;
      }
      if (f.hop > 0) {
        f.hop = Math.max(0, f.hop - dt * 1.8);
        f.x += f.kx * dt;
        f.y += f.ky * dt;
      }
      f.cool -= dt;
      f.vola = strega && f.team === "gatto" && !f.boss;
      var walk = function (mx, my, speed) {
        var m = Math.hypot(mx, my) || 1;
        f.x += (mx / m) * speed * dt;
        f.y += (my / m) * speed * dt;
        if (Math.abs(mx) > 0.05) f.dir = mx > 0 ? 1 : -1;
        f.step += dt * 1000;
        f.el.dataset.frame = f.vola ? "ride" : Math.floor(f.step / 140) % 2 ? "walk2" : "walk1";
      };
      if (f.stunned > 0) {
        f.stunned -= dt;
        if (f.stunned <= 0) f.el.dataset.frame = f.vola ? "ride" : "walk1";
      } else if (evento && evento.def.fuggono && !f.boss) {
        // scappano dall'aspirapolvere: dalla parte opposta, più veloci
        var fx = f.x - evento.x, fy = f.y - evento.y;
        if (Math.abs(fx) < 260) walk(fx >= 0 ? 1 : -1, fy * 0.004, f.speed * 1.7);
        else f.el.dataset.frame = "sit";
      } else if (evento && evento.def.attira === f.team && !f.boss) {
        // inseguono il postino, il topo o la pallina
        walk(evento.x - f.x, evento.y - f.y, f.speed * 1.3);
      } else {
        if (!f.target || f.target.stunned > 0 || f.target.uscita || fighters.indexOf(f.target) < 0 || Math.random() < 0.005) f.target = nearestEnemy(f);
        var t = f.target;
        if (t) {
          var dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy) || 1;
          var reach = 34 * Math.max(f.size, t.size);
          if (natale && !f.boss && d < 190 && d > 50) {
            // a dicembre: si ferma e tira una palla di neve
            f.dir = dx > 0 ? 1 : -1;
            if (f.cool <= 0) { lancia(f, t); f.cool = rand(1.4, 2.8); }
            else f.el.dataset.frame = "sit";
          } else if (d < reach && t.stunned <= 0) clash(f, t);
          else {
            // verso il nemico, ma lontano dai compagni: così non finiscono tutti in un mucchio
            var mx = dx / d, my = dy / d;
            fighters.forEach(function (o) {
              if (o === f || o.team !== f.team) return;
              var ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy);
              if (od > 0 && od < 60) { mx += (ox / od) * (60 - od) / 30; my += (oy / od) * (60 - od) / 30; }
            });
            f.wob = (f.wob || rand(0, 6)) + dt * 2;
            my += Math.sin(f.wob) * 0.5;
            walk(mx, my, f.speed);
            if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1;
          }
        } else f.el.dataset.frame = "sit";
      }
      f.x = f.boss ? Math.max(-fw, Math.min(box.width, f.x)) : Math.max(0, Math.min(maxX, f.x));
      f.y = Math.max(f.vola ? 0 : terra(box, fh), Math.min(f.boss ? box.height - fh : maxY, f.y));
      draw(f);
    });
    requestAnimationFrame(loop);
  }

  // Con "riduci movimento": una scena ferma, coppie che si fronteggiano.
  function staticScene() {
    var box = arena.getBoundingClientRect();
    var cats = fighters.filter(function (f) { return f.team === "gatto"; });
    var dogs = fighters.filter(function (f) { return f.team === "cane"; });
    cats.forEach(function (c, i) {
      var d = dogs[i];
      var y = terra(box) + (i + 0.5) * (box.height - H - terra(box)) / cats.length;
      var x = rand(0.15, 0.55) * box.width;
      c.x = x; c.y = y; c.dir = 1; c.el.dataset.frame = strega ? "ride" : "play";
      d.x = x + 46; d.y = y; d.dir = -1; d.el.dataset.frame = "play";
      draw(c); draw(d);
      if (i % 2 === 0) cloud(x + W, y, i % 4 ? "cane" : "gatto", natale ? SOUNDS.neve : null);
    });
  }
})();
