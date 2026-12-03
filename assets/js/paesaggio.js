/* Il paesaggio in pixel art dietro la battaglia (pagina 404, assets/js/battaglia.js).
   Una fattoria in stile Stardew Valley: cielo, colline, pini, casetta, staccionata,
   sentiero, laghetto, orto, fiori e nuvole che passano.
   Disegnato in SVG a "pixel" da 4px e ridisegnato quando cambia la misura dell'arena.
   I colori sono in battaglia.css (variabili --pz-*): di notte con il tema scuro,
   con la neve a dicembre e con le zucche ad Halloween.

   Uso: window.BattagliaPaesaggio(arena, { orizzonte: 0.3, stagione: "natale" | "strega" | "" }) */
(function () {
  "use strict";

  var P = 4; // misura di un pixel

  // Numeri casuali "fissi": lo stesso paesaggio a ogni ridisegno.
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function disegna(cols, rows, hz, stagione) {
    var out = [];
    var r = rng(20261203);
    function px(x, y, w, h, c) {
      if (w <= 0 || h <= 0) return;
      out.push('<rect x="' + x * P + '" y="' + y * P + '" width="' + w * P + '" height="' + h * P + '" class="' + c + '"/>');
    }
    // una figura da righe di testo: ogni lettera è un colore, "." è vuoto
    function sprite(x, y, righe, colori, sc) {
      sc = sc || 1;
      righe.forEach(function (riga, j) {
        var i = 0;
        while (i < riga.length) {
          var ch = riga.charAt(i), k = i;
          while (k < riga.length && riga.charAt(k) === ch) k++;
          if (ch !== "." && colori[ch]) px(x + i * sc, y + j * sc, (k - i) * sc, sc, colori[ch]);
          i = k;
        }
      });
    }

    // ── Cielo a fasce ──
    var fasce = ["pz-cielo1", "pz-cielo2", "pz-cielo3", "pz-cielo4"];
    var alto = Math.ceil(hz / fasce.length);
    fasce.forEach(function (c, i) { px(0, i * alto, cols, alto + 1, c); });

    // stelle (si vedono solo di notte)
    for (var s = 0; s < cols / 6; s++) px(Math.floor(r() * cols), Math.floor(r() * hz * 0.7), 1, 1, r() < 0.3 ? "pz-stella pz-stella-luce" : "pz-stella");

    // sole (di giorno) e luna (di notte), con i loro aloni
    var sx = Math.round(cols * 0.84), sy = Math.max(5, Math.round(hz * 0.32));
    for (var dy = -6; dy <= 6; dy++) {
      var half = Math.round(Math.sqrt(36 - dy * dy));
      px(sx - half, sy + dy, half * 2 + 1, 1, "pz-alone");
    }
    for (dy = -4; dy <= 4; dy++) {
      half = Math.round(Math.sqrt(16.5 - dy * dy));
      px(sx - half, sy + dy, half * 2 + 1, 1, "pz-sole");
    }
    px(sx + 1, sy - 2, 2, 2, "pz-luna-ombra");
    px(sx - 2, sy + 1, 1, 1, "pz-luna-ombra");

    // ── Montagne lontane e colline ──
    var i, h;
    for (i = 0; i < cols; i++) {
      h = Math.round(hz * 0.38 + Math.sin(i / 23) * hz * 0.14 + Math.sin(i / 9 + 1) * hz * 0.05);
      px(i, hz - h, 1, h, "pz-monti");
      if (stagione === "natale") px(i, hz - h, 1, 2, "pz-neve");
      else if (h > hz * 0.48) px(i, hz - h, 1, 1, "pz-monti-cima");
    }
    for (i = 0; i < cols; i++) {
      h = Math.round(hz * 0.2 + Math.sin(i / 15 + 2) * hz * 0.07 + Math.sin(i / 6) * hz * 0.025);
      px(i, hz - h, 1, h, "pz-colline");
    }

    // ── Pini sul limite del bosco ──
    function pino(x, base, alt) {
      var w;
      for (var j = 0; j < alt; j++) {
        w = 1 + Math.floor((j % Math.ceil(alt / 3)) * 0.9 + j / 3);
        px(x - w, base - alt + j, w * 2 + 1, 1, "pz-pino");
        if (stagione === "natale" && j % Math.ceil(alt / 3) === 0) px(x - w, base - alt + j, w * 2 + 1, 1, "pz-neve");
        else px(x + 1, base - alt + j, w, 1, "pz-pino-ombra");
      }
      px(x, base, 1, 2, "pz-tronco");
    }
    var x = 2;
    while (x < cols) {
      var alt = 7 + Math.floor(r() * 7);
      if (x < cols * 0.08 || x > cols * 0.3) pino(x, hz - 1, alt);
      x += 4 + Math.floor(r() * 6);
    }

    // ── Prato ──
    px(0, hz, cols, rows - hz, "pz-prato");
    px(0, hz, cols, 2, "pz-prato-scuro");

    // ── Casetta della fattoria ──
    var hx = Math.max(14, Math.round(cols * 0.12)), hy = hz;
    var porta = hx; // il sentiero parte dalla porta
    var tetto = stagione === "natale" ? "n" : "t";
    sprite(hx - 13, hy - 22, [
      "..........cc..............",
      "..........cc..............",
      ".......ttttcctttt.........",
      "......tttttttttttt........",
      ".....tttttttttttttt.......",
      "....tttttttttttttttt......",
      "...tttttttttttttttttt.....",
      "..tttttttttttttttttttt....",
      ".tttttttttttttttttttttt...",
      "TTTTTTTTTTTTTTTTTTTTTTTT..",
      ".mmmmmmmmmmmmmmmmmmmmmm...",
      ".mmMMmmmmmmmmmmmmmmMMmm...",
      ".mmbbbbmmmmmddddmmbbbbm...",
      ".mmbffbmmmmmddddmmbffbm...",
      ".mmbffbmmmmmddddmmbffbm...",
      ".mmbbbbmmmmmddddmmbbbbm...",
      ".mmmmmmmmmmmddkdmmmmmmm...",
      ".mmMMmmmmmmmddddmmmmMMm...",
      ".mmmmmmmmmmmddddmmmmmmm...",
      ".mmmmmmmmmmmddddmmmmmmm...",
      ".ooooooooooooooooooooooo..",
    ], {
      c: "pz-camino", t: tetto === "n" ? "pz-neve" : "pz-tetto", T: tetto === "n" ? "pz-neve-ombra" : "pz-tetto-ombra",
      m: "pz-muro", M: "pz-muro-ombra", b: "pz-cornice", f: "pz-finestra",
      d: "pz-porta", k: "pz-maniglia", o: "pz-muro-ombra"
    });

    // ── Staccionata lungo l'orizzonte (aperta sul sentiero) ──
    var fy = hz + 2;
    var pathTop = porta;
    for (i = Math.round(cols * 0.22); i < cols; i++) {
      if (Math.abs(i - pathTop) < 4) continue;
      if (i % 6 === 0) { px(i, fy - 1, 1, 5, "pz-legno"); px(i, fy - 1, 1, 1, stagione === "natale" ? "pz-neve" : "pz-legno-chiaro"); }
      else { px(i, fy, 1, 1, "pz-legno-chiaro"); px(i, fy + 2, 1, 1, "pz-legno"); }
    }

    // ── Laghetto a destra ──
    var lx = Math.round(cols * 0.8), ly = Math.round(hz + (rows - hz) * 0.32), lr = Math.max(8, Math.round(cols * 0.07));
    var lh = Math.max(4, Math.round(lr * 0.38));
    for (dy = -lh; dy <= lh; dy++) {
      half = Math.round(lr * Math.sqrt(1 - (dy * dy) / (lh * lh + 0.5)));
      px(lx - half - 1, ly + dy, half * 2 + 3, 1, "pz-riva");
    }
    for (dy = -lh + 1; dy <= lh - 1; dy++) {
      half = Math.round((lr - 1) * Math.sqrt(1 - (dy * dy) / (lh * lh)));
      px(lx - half, ly + dy, half * 2 + 1, 1, "pz-acqua");
    }
    for (i = 0; i < 4; i++) px(lx - lr + 3 + Math.floor(r() * (lr * 2 - 8)), ly - lh + 2 + Math.floor(r() * (lh * 2 - 3)), 3, 1, "pz-acqua-luce");
    if (stagione !== "natale") {
      // ninfea e canne
      sprite(lx - 4, ly - 1, [".gg.", "gggg", ".gg."], { g: "pz-ninfea" });
      px(lx + 1, ly - 1, 1, 1, "pz-fiore-rosa");
      for (i = 0; i < 3; i++) { px(lx + lr - 1 + i * 2, ly - lh - 3 + i, 1, 4, "pz-canna"); px(lx + lr - 1 + i * 2, ly - lh - 4 + i, 1, 2, "pz-canna-cima"); }
    }

    // ── Orto (zolle arate con germogli) o zucche ad Halloween ──
    var ox = Math.round(cols * 0.5), oy = Math.round(hz + (rows - hz) * 0.12);
    for (i = 0; i < 4; i++) {
      px(ox, oy + i * 3, 16, 2, "pz-terra");
      px(ox, oy + i * 3 + 1, 16, 1, "pz-terra-scura");
      for (var k = 1; k < 16; k += 3) {
        if (stagione === "strega" && (k + i) % 2 === 0) sprite(ox + k - 1, oy + i * 3 - 2, [".v.", "zzz", "zZz"], { v: "pz-germoglio", z: "pz-zucca", Z: "pz-zucca-ombra" });
        else if (stagione !== "natale") { px(ox + k, oy + i * 3 - 1, 1, 1, "pz-germoglio"); px(ox + k - 1, oy + i * 3 - 2, 1, 1, "pz-germoglio"); px(ox + k + 1, oy + i * 3 - 2, 1, 1, "pz-germoglio"); }
        else px(ox + k - 1, oy + i * 3 - 1, 3, 1, "pz-neve");
      }
    }

    // ── Ciuffi d'erba, fiori e sassi sparsi ──
    var quanti = Math.round(cols * (rows - hz) / 90);
    for (i = 0; i < quanti; i++) {
      x = Math.floor(r() * cols);
      y = hz + 4 + Math.floor(r() * (rows - hz - 5));
      var tipo = r();
      if (Math.abs(x - lx) < lr + 3 && Math.abs(y - ly) < lh + 3) continue;
      if (x > ox - 2 && x < ox + 18 && y > oy - 3 && y < oy + 12) continue;
      if (tipo < 0.6) { px(x, y, 1, 1, "pz-ciuffo"); px(x + 2, y, 1, 1, "pz-ciuffo"); px(x + 1, y + 1, 1, 1, "pz-ciuffo"); px(x, y + 1, 1, 1, "pz-ciuffo"); px(x + 2, y + 1, 1, 1, "pz-ciuffo"); }
      else if (tipo < 0.88) { px(x, y + 1, 1, 1, "pz-gambo"); px(x, y, 1, 1, ["pz-fiore-giallo", "pz-fiore-rosa", "pz-fiore-blu", "pz-fiore-bianco"][Math.floor(r() * 4)]); }
      else { px(x, y, 2, 1, "pz-sasso"); px(x, y + 1, 2, 1, "pz-sasso-ombra"); }
    }

    // sentiero che scende verso lo spettatore, si allarga con la prospettiva
    var cx = porta;
    for (var y = hz + 1; y < rows; y++) {
      var t = (y - hz) / (rows - hz);
      cx = porta + Math.sin(t * 3.2) * cols * 0.08 + t * cols * 0.2;
      var w2 = Math.round(2 + t * 9);
      px(Math.round(cx - w2), y, w2 * 2, 1, "pz-sentiero");
      if (y % 4 === 0) px(Math.round(cx - w2), y, 1, 1, "pz-sentiero-bordo");
      if (y % 5 === 2) px(Math.round(cx + w2 - 1), y, 1, 1, "pz-sentiero-bordo");
      if (r() < 0.25) px(Math.round(cx - w2 + 2 + r() * (w2 * 2 - 4)), y, 1, 1, "pz-sassolino");
    }

    // ── Alberi grandi in primo piano ai lati ──
    function albero(x0, base, sc) {
      var chioma = stagione === "natale" ? { a: "pz-neve", A: "pz-chioma", B: "pz-chioma-ombra" } : { a: "pz-chioma-luce", A: "pz-chioma", B: "pz-chioma-ombra" };
      sprite(x0, base - 15 * sc, [
        "....aaaaa....",
        "..aaaaAAAAa..",
        ".aaAAAAAAAAA.",
        "aaAAAAAAAAABB",
        "aAAAAAAAAABBB",
        "AAAAAAAAAABBB",
        "AAAAAAAAABBBB",
        ".AAAAAAABBBB.",
        "..ABBBBBBBB..",
        "....BBBBB....",
        ".....rrR.....",
        ".....rrR.....",
        ".....rrR.....",
        ".....rrR.....",
        "....rrrRR....",
      ], Object.assign({ r: "pz-tronco", R: "pz-tronco-ombra" }, chioma), sc);
    }
    albero(-8, rows - 2, 2);
    albero(cols - 18, rows - 4, 2);
    albero(Math.round(cols * 0.36), Math.round(hz + 8), 1);

    return out.join("");
  }

  function nuvola(scala) {
    var righe = ["....bbbb......", "..bbbbbbbb.bb.", ".bbbbbbbbbbbbb", "ssssssssssssss"];
    var s = "";
    righe.forEach(function (riga, j) {
      for (var i = 0; i < riga.length; i++) {
        var c = riga.charAt(i);
        if (c !== ".") s += '<rect x="' + i * scala + '" y="' + j * scala + '" width="' + scala + '" height="' + scala + '" class="' + (c === "s" ? "pz-nuvola-ombra" : "pz-nuvola") + '"/>';
      }
    });
    return '<svg width="' + 14 * scala + '" height="' + 4 * scala + '" shape-rendering="crispEdges" aria-hidden="true">' + s + "</svg>";
  }

  window.BattagliaPaesaggio = function (arena, opts) {
    opts = opts || {};
    var orizzonte = opts.orizzonte || 0.3;
    var stagione = opts.stagione || "";
    var wrap = document.createElement("div");
    wrap.className = "battaglia-paesaggio";
    if (stagione) wrap.dataset.stagione = stagione;
    arena.insertBefore(wrap, arena.firstChild);
    arena.classList.add("battaglia-arena-paesaggio");

    var ultimo = "";
    function ridisegna() {
      var w = arena.clientWidth, h = arena.clientHeight;
      var cols = Math.ceil(w / P), rows = Math.ceil(h / P);
      var key = cols + "x" + rows;
      if (key === ultimo) return;
      ultimo = key;
      var hz = Math.round(rows * orizzonte);
      var nuvole = "";
      [[0.12, 3, 0], [0.04, 4, -14], [0.2, 3, -28], [0.08, 2, -40]].forEach(function (n, i) {
        nuvole += '<span class="battaglia-nuvola-cielo" style="top:' + Math.round(n[0] * h) + "px;animation-delay:" + n[2] + "s;animation-duration:" + (50 + i * 9) + 's">' + nuvola(n[1]) + "</span>";
      });
      wrap.innerHTML =
        '<svg class="battaglia-paesaggio-svg" width="' + cols * P + '" height="' + rows * P + '" shape-rendering="crispEdges" aria-hidden="true">' +
        disegna(cols, rows, hz, stagione) + "</svg>" + nuvole +
        (stagione === "natale" ? '<span class="battaglia-fiocchi"></span>' : "");
    }
    ridisegna();
    if (window.ResizeObserver) new ResizeObserver(ridisegna).observe(arena);
    else window.addEventListener("resize", ridisegna);
  };
})();
