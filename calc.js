/* calc.js — calculadora de funil com as taxas históricas (dados decifrados pelo gate.js). */
(function () {
  "use strict";
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n, d) { return n.toLocaleString("pt-BR", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function brl(n) { return "R$ " + fmt(Math.round(n)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(el, def) { var v = parseFloat(String(el.value).replace(",", ".")); return isFinite(v) ? v : def; }

  window.MovidaGate.open(function (D) { document.body.classList.add("ok"); $("#app").hidden = false; init(D); });

  function init(D) {
    var C = D.calc, M = D.mensal;
    var stages = C.funil.map(function (x) { return x.n; });
    var NT = stages.length - 1;
    var profiles = {
      maduras: { nome: "Leads de jun–set", sub: "safras maduras, " + fmt(D.funil_n.maduras) + " leads", rates: C.funil.slice(1).map(function (x) { return x.conv; }) },
      recentes: { nome: "Leads de ago–out", sub: "safras recentes, " + fmt(D.funil_n.recentes) + " leads", rates: C.funil_recente.slice(1).map(function (x) { return x.conv; }) },
      custom: { nome: "Personalizado", sub: "você ajusta cada etapa", rates: null }
    };
    var lm = C.leads_mes, last = lm[lm.length - 1];
    var avgJO = Math.round((M[1].leads + M[2].leads + M[3].leads + M[4].leads) / 4);
    var avg6 = Math.round(lm.reduce(function (s, x) { return s + x.v; }, 0) / lm.length);
    var st = { mode: "fwd", leads: avgJO, meta: 11, prof: "maduras", rates: profiles.maduras.rates.slice(), ticket: C.ticket, carros: C.carros };

    $("#h-leads").textContent = fmt(D.meta.total);
    $("#h-per").textContent = "junho a dezembro de 2026";

    /* ---- distribuição do tempo até fechar (por mês de 30 dias) ---- */
    var cv = C.curva, knots = [[0, 0]], acc = 0, edges = [14, 30, 60, 120];
    cv.forEach(function (x, i) { acc += x.v / 100; knots.push([edges[i], acc]); });
    function invCdf(q) { for (var i = 1; i < knots.length; i++) { if (q <= knots[i][1]) { var a = knots[i - 1], b = knots[i]; return a[0] + (b[0] - a[0]) * (q - a[1]) / Math.max(1e-9, b[1] - a[1]); } } return knots[knots.length - 1][0]; }
    var share = [0, 0, 0, 0, 0, 0], NA = 60, NQ = 400;
    for (var ia = 0; ia < NA; ia++) for (var iq = 0; iq < NQ; iq++) {
      var a = (ia + 0.5) / NA * 30, T = invCdf((iq + 0.5) / NQ), k = Math.floor((a + T) / 30);
      share[Math.min(k, share.length - 1)] += 1 / (NA * NQ);
    }

    /* ---- elementos ---- */
    var inLeads = $("#in-leads"), rgLeads = $("#rg-leads"), inMeta = $("#in-meta"), rgMeta = $("#rg-meta"), inT = $("#in-ticket"), inC = $("#in-carros");

    function chips(id, arr, cb) {
      $(id).innerHTML = arr.map(function (c, i) { return '<button type="button" class="chip" data-i="' + i + '">' + esc(c[0]) + "</button>"; }).join("");
      $(id).onclick = function (e) { var b = e.target.closest(".chip"); if (b) cb(arr[+b.getAttribute("data-i")][1]); };
    }
    chips("#chips", [["Novembro · " + last.v, last.v], ["Média jul–out · " + avgJO, avgJO], ["Média 6 meses · " + avg6, avg6], ["Dobro de nov. · " + last.v * 2, last.v * 2]], function (v) { st.leads = v; render(); });
    chips("#chips-meta", [["Ritmo atual · " + D.previsao.cons.v, D.previsao.cons.v], ["Previsão dez. · " + D.previsao.prov.v, D.previsao.prov.v], ["Pico (set.) · " + M[3].vendas, M[3].vendas], ["20 / mês", 20]], function (v) { st.meta = v; render(); });

    $("#seg").innerHTML = ["maduras", "recentes", "custom"].map(function (k) {
      var p = profiles[k], tot = p.rates ? p.rates.reduce(function (a, r) { return a * r / 100; }, 1) * 100 : null;
      return '<button type="button" data-k="' + k + '"><div><b>' + esc(p.nome) + "</b><small>" + esc(p.sub) + "</small></div>" + (tot != null ? "<span>" + fmt(tot, 1) + "%</span>" : "") + "</button>";
    }).join("");
    $("#seg").onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return; var k = b.getAttribute("data-k");
      st.prof = k; if (profiles[k].rates) st.rates = profiles[k].rates.slice(); render();
    };
    $("#rates").innerHTML = st.rates.map(function (r, i) {
      return '<div class="rt"><label for="rg-r' + i + '">' + esc(stages[i]) + " → <b>" + esc(stages[i + 1]) + '</b></label><div class="pc"><input id="in-r' + i + '" type="number" min="0" max="100" step="0.1" inputmode="decimal" aria-label="Taxa ' + esc(stages[i + 1]) + '" /><i>%</i></div><input id="rg-r' + i + '" type="range" min="0" max="100" step="0.5" aria-label="' + esc(stages[i + 1]) + '" /></div>';
    }).join("");
    function setRate(i, v) { st.rates[i] = clamp(v, 0, 100); st.prof = "custom"; render(); }
    st.rates.forEach(function (r, i) {
      $("#in-r" + i).addEventListener("input", function () { setRate(i, num(this, 0)); });
      $("#rg-r" + i).addEventListener("input", function () { setRate(i, +this.value); });
    });
    inLeads.addEventListener("input", function () { st.leads = clamp(num(this, 0), 0, 5000); render(true); });
    rgLeads.addEventListener("input", function () { st.leads = +this.value; render(); });
    inMeta.addEventListener("input", function () { st.meta = clamp(num(this, 1), 1, 1000); render(true); });
    rgMeta.addEventListener("input", function () { st.meta = +this.value; render(); });
    inT.addEventListener("input", function () { st.ticket = Math.max(0, num(this, 0)); render(true); });
    inC.addEventListener("input", function () { st.carros = Math.max(1, num(this, 1)); render(true); });
    function setMode(m) {
      st.mode = m; $("#tab-fwd").classList.toggle("on", m === "fwd"); $("#tab-rev").classList.toggle("on", m === "rev");
      $("#tab-fwd").setAttribute("aria-selected", m === "fwd"); $("#tab-rev").setAttribute("aria-selected", m === "rev");
      $("#g-fwd").hidden = m !== "fwd"; $("#g-rev").hidden = m !== "rev"; $("#c-ramp").hidden = m !== "fwd"; render();
    }
    $("#tab-fwd").onclick = function () { setMode("fwd"); }; $("#tab-rev").onclick = function () { setMode("rev"); };

    function prod(rates) { return rates.reduce(function (a, r) { return a * r / 100; }, 1); }
    function paint(r) { r.style.setProperty("--p", ((r.value - r.min) / (r.max - r.min) * 100) + "%"); }

    function render(keepFocusInput) {
      var conv = prod(st.rates), leads, sales;
      if (st.mode === "fwd") { leads = st.leads; sales = leads * conv; }
      else { sales = st.meta; leads = conv > 0 ? sales / conv : 0; }
      var valor = sales * st.ticket, carros = sales * st.carros;

      /* entradas */
      if (!keepFocusInput) { inLeads.value = st.leads; inMeta.value = st.meta; inT.value = Math.round(st.ticket); inC.value = String(st.carros).replace(".", ","); }
      rgLeads.max = Math.max(500, st.leads); rgLeads.value = st.leads; rgMeta.max = Math.max(60, st.meta); rgMeta.value = st.meta; paint(rgLeads); paint(rgMeta);
      st.rates.forEach(function (r, i) { var ii = $("#in-r" + i), rg = $("#rg-r" + i); if (document.activeElement !== ii) ii.value = fmt(r, 1).replace(",", "."); rg.value = r; paint(rg); });
      Array.prototype.forEach.call(document.querySelectorAll("#seg button"), function (b) { b.classList.toggle("on", b.getAttribute("data-k") === st.prof); });
      Array.prototype.forEach.call(document.querySelectorAll("#chips .chip"), function (b) { b.classList.toggle("on", false); });

      /* kpis */
      var k = [];
      if (st.mode === "fwd") {
        k.push([fmt(sales, 1), "vendas", "por mês", "faixa típica " + fmt(Math.max(0, sales - 1.28 * Math.sqrt(sales)), 0) + " a " + fmt(sales + 1.28 * Math.sqrt(sales), 0) + " (só acaso)"]);
      } else {
        k.push([fmt(leads, 0), "leads", "por mês", "≈ " + fmt(leads / 4.33, 0) + " por semana · " + fmt(leads / 21, 1) + " por dia útil"]);
      }
      k.push([valor >= 10000 ? "R$ " + fmt(valor / 1000, 1) : brl(valor), valor >= 10000 ? "mil" : "", "mensalidade nova por mês", fmt(st.ticket, 0) ? "ticket " + brl(st.ticket) : ""]);
      k.push([fmt(carros, 1), "carros", "por mês", fmt(st.carros, 1) + " por venda"]);
      k.push([fmt(conv * 100, 1) + "%", "", "dos leads viram venda", "1 venda a cada " + (conv > 0 ? fmt(1 / conv, 0) : "—") + " leads"]);
      $("#kpis").innerHTML = k.map(function (x) { return '<div class="kp"><b>' + x[0] + (x[1] ? "<small>" + x[1] + "</small>" : "") + "</b><span>" + x[2] + "</span><em>" + esc(x[3]) + "</em></div>"; }).join("");

      /* funil */
      var cnt = [leads]; for (var i = 0; i < NT; i++) cnt.push(cnt[i] * st.rates[i] / 100);
      $("#f-sub").textContent = st.mode === "fwd" ? "com " + fmt(leads) + " leads por mês" : "para " + fmt(st.meta) + " vendas por mês";
      $("#funnel").innerHTML = cnt.map(function (c, i) {
        var w = leads > 0 ? c / leads * 100 : 0;
        return '<div class="fr"><span class="l">' + esc(stages[i]) + '</span><div class="tr"><i style="width:' + clamp(w, 0.6, 100).toFixed(1) + '%"></i></div><span class="r"><b>' + (c >= 10 ? fmt(c, 0) : fmt(c, 1)) + "</b>" + (i ? " · " + fmt(st.rates[i - 1], 1) + "%" : "") + "</span></div>";
      }).join("");

      /* rampa (só no modo "quanto vou vender") */
      if (st.mode === "fwd") {
        var months = 12, ms = [], cum = 0;
        for (var m = 0; m < months; m++) { var f = 0; for (var o = 0; o <= m && o < share.length; o++) f += share[o]; ms.push(leads * conv * f); }
        var mx = Math.max.apply(null, ms.concat([0.01]));
        var tot12 = ms.reduce(function (a, b) { return a + b; }, 0);
        $("#ramp").innerHTML = '<div class="ramp">' + ms.map(function (v, i) { return '<div class="rc' + (i >= 3 ? " full" : "") + '"><span>' + (v >= 10 ? fmt(v, 0) : fmt(v, 1)) + '</span><i style="height:' + Math.max(2, v / mx * 150).toFixed(0) + 'px"></i></div>'; }).join("") + '</div><div class="rl">' + ms.map(function (v, i) { return "<span>M" + (i + 1) + "</span>"; }).join("") + "</div>";
        var cs = 0, mEst = share.length; for (var q = 0; q < share.length; q++) { cs += share[q]; if (cs >= 0.95) { mEst = q + 1; break; } }
        $("#ramp-note").textContent = "No 1º mês só ~" + fmt(share[0] * 100, 0) + "% das vendas “maduras” aparecem; o ritmo estabiliza em ~" + mEst + " meses. Em 12 meses: " + fmt(tot12, 0) + " vendas e " + fmt(tot12 * st.carros, 0) + " carros; no fim, a carteira nova somaria ~" + brl(tot12 * st.ticket) + " por mês, se nenhum contrato terminar.";
      }

      /* sensibilidade */
      var base = prod(st.rates), rows = st.rates.map(function (r, i) {
        var nr = st.rates.slice(); nr[i] = Math.min(100, r + 5);
        return { i: i, d: leads * (prod(nr) - base), cap: r >= 100 };
      });
      var mxd = Math.max.apply(null, rows.map(function (x) { return x.d; }).concat([0.0001])), best = rows.reduce(function (a, b) { return b.d > a.d ? b : a; }, rows[0]);
      $("#sens").innerHTML = rows.map(function (x) {
        return '<div class="sr' + (x === best ? " top1" : "") + '"><span class="l">' + esc(stages[x.i]) + " → " + esc(stages[x.i + 1]) + "<small>hoje " + fmt(st.rates[x.i], 1) + "% → " + fmt(Math.min(100, st.rates[x.i] + 5), 1) + '%</small></span><div class="tr"><i style="width:' + (x.d / mxd * 100).toFixed(1) + '%"></i></div><span class="r">+' + fmt(x.d, 2) + " /mês</span></div>";
      }).join("");

      $("#foot").textContent = "Base histórica: " + fmt(D.meta.total) + " leads (jun–dez/2026, " + D.meta.duplicados + " duplicados fora). As taxas mostram o que aconteceu; o futuro pode mudar. A “faixa típica” considera só a variação do acaso, e a conversão real também oscila de mês a mês. Dados até " + D.meta.corte + ".";
    }
    render();
  }
})();
