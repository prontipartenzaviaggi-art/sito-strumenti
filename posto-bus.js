/* Pronti Partenza Viaggi — piantina posti bus.
   Caricato da Google Tag Manager (GTM-KPS549XS) su tutte le pagine.
   1) Sulle pagine dei viaggi (/dettaglio/...) si ricorda l'ultimo viaggio guardato (nome + data),
      nel browser per 3 ore (localStorage, vale anche tra schede diverse), così la piantina può precompilare il viaggio.
   2) Sulla pagina /posto-bus cerca il paragrafo segnaposto che inizia con "Non vedi la piantina?"
      e lo sostituisce con la piantina cliccabile, passandole il viaggio.
   Si può anche linkare /posto-bus?viaggio=Nome%20del%20viaggio per forzare il viaggio. */
(function () {
  if (window.__ppvPiantina) return;
  window.__ppvPiantina = true;
  var ORIGINE = "https://prontipartenzaviaggi-art.github.io";
  var SRC = ORIGINE + "/sito-strumenti/piantina-bus.html";
  var SEGNAPOSTO = "Non vedi la piantina?";
  var CHIAVE = "ppvUltimoViaggio";
  var MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  var frame = null;

  function dataDaSoluzione() {
    var m = location.search.match(/solution=[^&]*?-(20\d{2})(\d{2})(\d{2})-/);
    if (!m) return "";
    var g = parseInt(m[3], 10), me = parseInt(m[2], 10) - 1;
    return (me >= 0 && me < 12) ? g + " " + MESI[me] + " " + m[1] : "";
  }

  function ricorda() {
    if (location.pathname.indexOf("/dettaglio/") !== 0) return;
    if (/\/dettaglio\/vacanze\//.test(location.pathname)) return; // villaggi e pacchetti con volo: niente bus
    var nome = (document.title || "").split("|")[0].trim();
    if (!nome || /pronti partenza/i.test(nome)) return;
    var d = dataDaSoluzione();
    try { localStorage.setItem(CHIAVE, JSON.stringify({ v: nome + (d ? ", " + d : ""), t: Date.now() })); } catch (e) {}
  }

  function viaggioDaPassare() {
    var q = new URLSearchParams(location.search).get("viaggio");
    if (q) return q;
    try {
      var s = JSON.parse(localStorage.getItem(CHIAVE) || "null");
      if (s && s.v && Date.now() - s.t < 3 * 3600 * 1000) return s.v;
    } catch (e) {}
    return "";
  }

  function monta() {
    if (!/^\/posto-bus\/?$/.test(location.pathname)) return;
    if (frame && document.body.contains(frame)) return;
    var nodi = document.querySelectorAll("p");
    for (var i = 0; i < nodi.length; i++) {
      var el = nodi[i];
      if (el.textContent.trim().indexOf(SEGNAPOSTO) === 0) {
        var v = viaggioDaPassare();
        frame = document.createElement("iframe");
        // "agg" cambia ogni 10 minuti: il browser non usa mai una piantina vecchia dalla cache
        frame.src = SRC + "?agg=" + Math.floor(Date.now() / 600000) + (v ? "&viaggio=" + encodeURIComponent(v) : "");
        frame.title = "Scegli il tuo posto in bus";
        frame.loading = "lazy";
        frame.style.cssText = "display:block;width:100%;border:0;height:900px;";
        el.replaceWith(frame);
        return;
      }
    }
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGINE || !frame || !e.data || !e.data.ppvAltezza) return;
    frame.style.height = Math.ceil(e.data.ppvAltezza) + "px";
  });

  var attesa = null;
  function controlla() { ricorda(); monta(); }
  new MutationObserver(function () {
    if (attesa) return;
    attesa = setTimeout(function () { attesa = null; controlla(); }, 300);
  }).observe(document.documentElement, { childList: true, subtree: true });
  controlla();
})();

/* Pulsante "Attiva l'audio" sui video YouTube in testa alle schede (villaggi e viaggi).
   Il sito li fa partire in muto e senza comandi: al clic il video riparte dall'inizio
   con l'audio e con i comandi di YouTube.
   Sulle schede in COPERTINA il video non parte da solo: si vede la copertina con il play di YouTube,
   così chi lo preme sente l'audio e la visualizzazione può contare sul canale. */
(function () {
  if (window.__ppvAudioVideo) return;
  window.__ppvAudioVideo = true;
  var COPERTINA = /\/(47711|47714|47715)\/?$/; // Otium, Bagamoyo, Itaca Nausicaa

  function video(radice, trovati) {
    var nodi = radice.querySelectorAll("*");
    for (var i = 0; i < nodi.length; i++) {
      var n = nodi[i];
      if (n.shadowRoot) video(n.shadowRoot, trovati);
      if (n.tagName === "IFRAME" && /youtube(-nocookie)?\.com\/embed\//.test(n.src) && /[?&]mute=1/.test(n.src)) trovati.push(n);
    }
    return trovati;
  }

  function copertina(f) {
    var u = new URL(f.src);
    u.searchParams.set("mute", "0");
    u.searchParams.set("controls", "1");
    u.searchParams.set("autoplay", "0");
    u.searchParams.set("fs", "1");
    u.searchParams.delete("loop");
    u.searchParams.delete("playlist");
    f.allowFullscreen = true;
    f.src = u.toString();
  }

  function aggiungi(f) {
    var box = f.parentElement;
    if (!box || box.querySelector(".ppv-audio")) return;
    if (getComputedStyle(box).position === "static") box.style.position = "relative";
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ppv-audio";
    b.textContent = "🔊 Attiva l'audio";
    b.style.cssText = "position:absolute;top:16px;right:16px;z-index:5;padding:12px 20px;border:0;border-radius:999px;" +
      "background:#234b96;color:#fff;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);";
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var u = new URL(f.src);
      u.searchParams.set("mute", "0");
      u.searchParams.set("controls", "1");
      u.searchParams.set("autoplay", "1");
      if (!/autoplay/.test(f.allow)) f.allow = (f.allow ? f.allow + "; " : "") + "autoplay; encrypted-media; fullscreen";
      f.allowFullscreen = true;
      f.src = u.toString();
      b.remove();
    });
    box.appendChild(b);
  }

  // Le schede sono dentro uno shadow DOM che il MutationObserver non vede: controllo periodico leggero.
  setInterval(function () {
    if (document.hidden || location.pathname.indexOf("/dettaglio/") !== 0) return;
    var d = document.querySelectorAll("oto-detail");
    for (var i = 0; i < d.length; i++) if (d[i].shadowRoot) video(d[i].shadowRoot, []).forEach(COPERTINA.test(location.pathname) ? copertina : aggiungi);
  }, 1500);
})();
