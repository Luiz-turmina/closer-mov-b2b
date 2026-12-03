/* app.js — monta os slides com os dados decifrados (gate.js) e roda o palco 1920×1080. Sem dependências. */
(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var THEMES = ["t-orange", "t-ink", "t-paper"];

  /* ---------- formatação ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n0(n) { return Math.round(n).toLocaleString("pt-BR"); }
  function n1(n) { return (Math.round(n * 10) / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function nd(n) { return (Math.round(n * 10) / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 }); }
  function brl(n) { return "R$ " + n0(n); }
  function mil(n) { return "R$ " + n0(n / 1000) + " mil"; }
  function milD(n) { return "R$ " + (Math.round(n / 100) / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil"; }
  function sum(a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); }
  function title(s) { return s.replace(/\bMesmo\b/g, "mesmo"); }

  window.MovidaGate.open(function (D) { build(D); });

  function build(D) {
    var M = D.mensal, nov = D.nov, P = D.previsao, T = D.tempo, F = D.funil.maduras;
    var JO = M.filter(function (x) { return ["Jul", "Ago", "Set", "Out"].indexOf(x.m) > -1; });
    var avgVal = sum(JO, function (x) { return x.valor; }) / 4, avgVen = sum(JO, function (x) { return x.vendas; }) / 4, avgLeads = sum(JO, function (x) { return x.leads; }) / 4, avgCar = sum(JO, function (x) { return x.carros; }) / 4;
    var ticketJO = sum(JO, function (x) { return x.valor; }) / sum(JO, function (x) { return x.vendas; });
    var S = [];
    function sl(theme, name, html) { S.push('<section class="sl ' + theme + '" data-t="' + name + '">' + html + "</section>"); }
    function hd(cls, h) { return '<h2 class="hd ' + cls + '">' + h + "</h2>"; }
    function eb(t) { return '<p class="eb" data-a>' + t + "</p>"; }
    function src(t) { return '<p class="src" data-a="f">' + (t || "Fonte: Ploomes · dados até " + D.meta.corte) + "</p>"; }

    /* 1 · capa */
    sl("t-orange cover", "Capa",
      '<div class="cv-art"></div>' + eb("Movida × BLU · Locação para empresas") +
      '<h1 class="hd xl">Fechamento de <em>novembro</em> e o que vem em <em>dezembro</em></h1>' +
      '<div class="meta" data-a><span class="chip k">Dados até ' + D.meta.corte + '</span><span class="chip">' + n0(D.meta.total) + ' leads analisados</span><span class="chip">Previsão com margem de erro</span></div>');

    /* 2 · novembro em 4 números */
    var pctLeads = Math.round((nov.leads / avgLeads - 1) * 100);
    function cmp(v, avg) { var r = v / avg; return r >= 1.05 ? "up" : r >= 0.95 ? "" : "dn"; }
    var vendasOk = nov.vendas / avgVen >= 0.9;
    sl("t-ink", "Novembro em números",
      eb("Novembro") + hd("l", vendasOk ? "Recorde de leads,<br/>vendas <em>na média</em>" : "Recorde de leads,<br/><em>vendas abaixo</em> da média") +
      '<div class="kpis">' +
      '<div class="kpi" data-a><b><span data-count="' + nov.leads + '">' + nov.leads + '</span></b><span>leads novos</span><em class="up">+' + pctLeads + '% vs. média Jul–Out (' + n0(avgLeads) + ')</em></div>' +
      '<div class="kpi" data-a><b><span data-count="' + nov.vendas + '">' + nov.vendas + '</span></b><span>vendas fechadas</span><em class="' + cmp(nov.vendas, avgVen) + '">média Jul–Out: ' + nd(avgVen) + '</em></div>' +
      '<div class="kpi" data-a><b><small>R$</small><span data-count="' + Math.round(nov.valor / 1000) + '">' + Math.round(nov.valor / 1000) + '</span><small>mil</small></b><span>em mensalidades novas</span><em class="' + cmp(nov.valor, avgVal) + '">média Jul–Out: ' + mil(avgVal) + '</em></div>' +
      '<div class="kpi" data-a><b><span data-count="' + nov.carros + '">' + nov.carros + '</span></b><span>carros</span><em class="' + cmp(nov.carros, avgCar) + '">média Jul–Out: ' + n0(avgCar) + '</em></div>' +
      "</div>" + src());

    /* 3 · seis meses */
    function cols(key, fmt) {
      var mx = Math.max.apply(null, M.map(function (x) { return x[key]; })) || 1;
      return '<div class="cols">' + M.map(function (x, i) {
        var cl = (x.m === "Nov" ? " nov" : "") + (x.m === "Dez" ? " part" : "");
        return '<div class="col' + cl + '" style="--i:' + i + '"><span class="v">' + fmt(x[key]) + '</span><div class="b" style="--h:' + Math.max(1, Math.round(x[key] / mx * 330)) + 'px"></div></div>';
      }).join("") + "</div>" + '<div class="xl-l">' + M.map(function (x) { return "<span>" + x.m + (x.m === "Dez" ? "*" : "") + "</span>"; }).join("") + "</div>";
    }
    sl("t-paper", "Seis meses",
      eb("Junho a dezembro") + hd("l", "Seis meses de <em>operação</em>") +
      '<div class="charts"><div class="ch" data-a><h4>Leads novos</h4>' + cols("leads", n0) + '</div><div class="ch" data-a><h4>Vendas fechadas</h4>' + cols("vendas", n0) + '</div><div class="ch" data-a><h4>Carros vendidos</h4>' + cols("carros", n0) + "</div></div>" +
      '<p class="note" data-a>Setembro foi o pico (' + M[3].vendas + ' vendas, ' + M[3].carros + ' carros). Novembro trouxe o maior volume de leads e o fechamento deles ainda está em curso. <b>*Dezembro: parcial até ' + D.meta.corte.slice(0, 5) + ', já com a venda de ' + D.carros_dez.polyvac.carros + ' carros em assinatura.</b></p>' + src());

    /* 4 · por que novembro ficou abaixo */
    var sn = nov.safra_nov, motPf = nov.perdas_motivo;
    var topP = motPf.slice(0, 3), topPsum = sum(topP, function (x) { return x.v; });
    function seg(v, tot, cls, lab) { var p = v / tot * 100; return '<div class="' + cls + '" style="flex:0 0 ' + p.toFixed(2) + '%">' + (p > 7 ? v : "") + "</div>"; }
    sl("t-orange", "Por que ficou abaixo",
      eb("Leitura de novembro") + hd("l", "O que explica <em>novembro</em>") +
      '<div class="cards3">' +
      '<div class="cd" data-a><b>' + sn.abertos + '</b><h3>de ' + sn.leads + ' leads ainda estão abertos</h3><p>Lead novo leva tempo: a mediana até fechar é <b>' + n0(T.med) + ' dias</b> e 1 em cada 4 leva mais de <b>' + n0(T.p75) + '</b>.</p></div>' +
      '<div class="cd" data-a><b>' + milD(nov.ticket) + '</b><h3>de mensalidade média por venda</h3><p>Em Jul–Out foi de <b>' + milD(ticketJO) + '</b>. Os contratos de novembro foram menores.</p></div>' +
      '<div class="cd" data-a><b>' + nov.perdidas + '</b><h3>leads encerrados como perdidos</h3><p>' + Math.round(topPsum / nov.perdidas * 100) + '% por falta de retorno, cliente PF/RAC ou desistência.</p></div>' +
      "</div>" +
      '<div class="stk" data-a>' + seg(sn.vendas, sn.leads, "g") + seg(sn.perdidas, sn.leads, "p") + seg(sn.abertos, sn.leads, "a") + "</div>" +
      '<div class="stk-l" data-a><span><i style="background:#16A34A"></i>' + sn.vendas + ' ganhas</span><span><i style="background:#7C6B5F"></i>' + sn.perdidas + ' perdidas</span><span><i style="background:var(--acc)"></i>' + sn.abertos + ' em andamento</span><span style="margin-left:auto">Leads criados em novembro</span></div>');

    /* 5 · vendas de novembro */
    var L = nov.lista, nAj = L.filter(function (x) { return x.aj; }).length, dd = L.filter(function (x) { return x.dias != null; });
    sl("t-paper", "Vendas de novembro",
      eb("Novembro · fechamento corrigido") + hd("m", "As <em>" + L.length + " vendas</em> de novembro") +
      '<table class="tbl sm xs" data-a="f"><thead><tr><th>Dia</th><th>Empresa</th><th>Vendedor</th><th class="n">Carros</th><th class="n">Mensal</th><th>Prazo</th><th class="n">Dias até fechar</th></tr></thead><tbody>' +
      L.map(function (x, i) { return '<tr style="--i:' + i + '"><td class="dim">' + esc(x.dia) + '</td><td class="e">' + esc(x.t) + (x.aj ? " *" : "") + '</td><td>' + esc(x.v) + '</td><td class="n">' + x.carros + '</td><td class="n">' + brl(x.valor) + '</td><td class="dim">' + esc(x.prazo || "—") + '</td><td class="n">' + (x.dias == null ? "—" : n0(x.dias)) + "</td></tr>"; }).join("") +
      '<tr class="tot"><td></td><td>Total</td><td></td><td class="n">' + sum(L, function (x) { return x.carros; }) + '</td><td class="n">' + brl(nov.valor) + '</td><td></td><td class="n">' + n0(sum(dd, function (x) { return x.dias; }) / dd.length) + " (média)</td></tr></tbody></table>" +
      src("* " + nAj + " fechamentos ajustados pela BLU em " + D.meta.corte.slice(0, 5) + " (ganho ainda não lançado ou data corrigida no Ploomes). Dia 30/11 estimado onde não há data."));

    /* 6 · funil histórico */
    var fin = F[F.length - 1];
    sl("t-ink", "Funil histórico",
      eb("Funil · leads de junho a setembro") + hd("l", "De cada 100 leads, <em>" + Math.round(fin.acum) + "</em> viram venda") +
      '<div class="fun">' + F.map(function (x, i) {
        return '<div class="fr" data-a="f"><span class="l">' + esc(x.n) + '</span><div class="tr"><i style="--w:' + x.acum + '%;--i:' + i + '"></i></div><span class="r"><b>' + n0(x.v) + "</b> " + (x.conv != null ? '· <s>' + nd(x.conv) + "%</s> avançam" : "leads") + "</span></div>";
      }).join("") + "</div>" +
      '<p class="note" data-a>Base: ' + n0(D.funil_n.maduras) + ' leads de safras já maduras. O maior corte está entre proposta enviada e negociação: só <b>' + nd(F[3].conv) + '%</b> avançam. Nos leads de agosto a outubro a conversão final é <b>' + nd(D.funil.recentes[6].acum) + "%</b>.</p>");

    /* 7 · onde se perdem */
    var MO = D.motivos.slice(0, 8), mmx = MO[0].v;
    sl("t-paper", "Onde se perdem",
      eb("Perdas · todo o período") + hd("l", "Onde os leads <em>se perdem</em>") +
      '<div class="hb">' + MO.map(function (x, i) {
        return '<div class="hbr' + (/Cr[eé]dito/.test(x.n) ? " hl" : "") + '" data-a="f"><span class="l">' + esc(x.n) + '</span><div class="tr"><i style="--w:' + (x.v / mmx * 100).toFixed(1) + '%;--i:' + i + '"></i></div><span class="r">' + x.v + "<small>" + nd(x.p) + "%</small></span></div>";
      }).join("") + "</div>" +
      '<p class="note" data-a>Maior perda: <b>sem retorno do cliente</b>. A reprovação de crédito/fraude responde por <b>' + nd(D.motivos[2].p) + '%</b> (' + D.motivos[2].v + ' leads).</p>');

    /* 8 · tempo até fechar */
    var TF = T.faixas, tmx = Math.max.apply(null, TF.map(function (x) { return x.v; }));
    sl("t-ink", "Tempo até fechar",
      eb("Ciclo de venda") + '<div class="two"><div>' +
      '<div class="big" data-a="s"><span data-count="' + Math.round(T.med) + '">' + Math.round(T.med) + '</span><small>dias</small></div><p class="sub" data-a>é o tempo <b>mediano</b> até fechar. Metade das vendas sai em até ' + n0(T.med) + ' dias; 1 em cada 4 passa de <b>' + n0(T.p75) + '</b>; as mais lentas levam <b>' + n0(T.p90) + '</b>.</p></div>' +
      '<div><div class="hb" style="margin-top:0">' + TF.map(function (x, i) {
        return '<div class="hbr" style="grid-template-columns:230px 1fr 110px" data-a="f"><span class="l">' + esc(x.l) + '</span><div class="tr"><i style="--w:' + (x.v / tmx * 100).toFixed(1) + '%;--i:' + i + '"></i></div><span class="r">' + x.v + "</span></div>";
      }).join("") + '</div><p class="note" style="font-size:25px" data-a>Vendas por faixa de tempo (' + T.n + " vendas).</p></div></div>");

    /* 9 · safras */
    var C = D.coortes.filter(function (x) { return x.m !== "Dez"; }), cmx = Math.max.apply(null, C.map(function (x) { return x.leads; }));
    var jul = C[1], julVend = M[1].vendas;
    sl("t-paper", "Safras",
      eb("Safras de leads · leads criados em cada mês") + hd("l", "Cada mês de lead <em>continua rendendo</em>") +
      '<div style="margin-top:36px">' + C.map(function (x, i) {
        return '<div class="sr" data-a="f"><span class="l">' + x.m + '</span><div class="tr"><div class="bar" style="--w:' + (x.leads / cmx * 100).toFixed(1) + '%;--i:' + i + '"><i class="g" style="flex:' + x.ganhas + '"></i><i class="p" style="flex:' + x.perdidas + '"></i><i class="a" style="flex:' + x.abertos + '"></i></div></div><span class="r"><b>' + x.leads + "</b> leads · " + x.ganhas + " ganhas · " + x.perdidas + " perdidas · " + x.abertos + " abertos</span></div>";
      }).join("") + "</div>" +
      '<div class="stk-l" data-a><span><i style="background:#16A34A"></i>ganhas</span><span><i style="background:#7C6B5F"></i>perdidas</span><span><i style="background:var(--acc)"></i>em andamento</span></div>' +
      '<p class="note" data-a>Os leads de julho já geraram <b>' + jul.ganhas + ' vendas</b>, mas só ' + julVend + ' caíram em julho: a venda chega semanas depois. Os ' + C[5].abertos + ' abertos de novembro ainda vão render.</p>');

    /* 10 · perto de fechar */
    var FINAIS = ["Iminência de fechamento", "Análise de Crédito", "Pendência Comercial", "Coleta de documentos", "Negociação", "Proposta enviada"];
    var carMap = {}; D.carteira.forEach(function (c) { carMap[c.e] = c; });
    var ff = D.fase_final;
    sl("t-orange", "Perto de fechar",
      eb("Pipeline para dezembro") + hd("l", "<em>" + ff.n + " negócios</em> em fase final") +
      '<div class="sp" data-a><div><b>' + ff.n + "</b>negócios de proposta a iminência</div><div><b>~" + nd(ff.esp_dez) + "</b>vendas esperadas em dezembro</div><div><b>" + mil(ff.valor_total) + "</b>em mensalidades registradas</div><div><b>" + ff.sem_valor + "</b>sem valor preenchido</div></div>" +
      '<table class="tbl sm" data-a="f"><thead><tr><th>Etapa</th><th class="n">Negócios</th><th class="n">Chance histórica de ganhar</th><th class="n">Esperado em dez.</th><th class="n">Dias parado (mediana)</th></tr></thead><tbody>' +
      FINAIS.filter(function (e) { return carMap[e]; }).map(function (e, i) { var c = carMap[e]; return '<tr style="--i:' + i + '"><td class="e">' + esc(e) + '</td><td class="n">' + c.n + '</td><td class="n">' + n0(c.p) + '%</td><td class="n">' + n1(c.esp_dez) + '</td><td class="n dim">' + nd(c.parado) + "</td></tr>"; }).join("") + "</tbody></table>");

    /* 11 · mais quentes */
    var Q = D.quase.slice().sort(function (a, b) { return b.pdez - a.pdez; }).slice(0, 8);
    sl("t-ink", "Mais quentes",
      eb("Perto de fechar") + hd("m", "Os negócios <em>mais quentes</em> para dezembro") +
      '<table class="tbl sm" data-a="f"><thead><tr><th>Empresa</th><th>Etapa</th><th>Vendedor</th><th class="n">Carros</th><th class="n">Chance em dez.</th><th class="n">Parado</th><th>Próximo passo</th></tr></thead><tbody>' +
      Q.map(function (x, i) { return '<tr style="--i:' + i + '"><td class="e">' + esc(x.t) + '</td><td>' + esc(x.e) + '</td><td class="dim">' + esc(x.v.split(" ")[0]) + '</td><td class="n">' + (x.carros || "—") + '</td><td class="n"><span class="pill hot">' + Math.round(x.pdez) + '%</span></td><td class="n dim">' + n0(x.parado) + ' d</td><td class="w">' + esc(x.acao.replace(/ \(parado[^)]*\)/, "").replace("Fechar: confirmar", "Confirmar").replace("Aguardar o crédito e acompanhar de perto", "Acompanhar o crédito").replace("Resolver a pendência com o cliente", "Resolver a pendência")) + "</td></tr>"; }).join("") + "</tbody></table>");

    /* 12 · a trava das propostas */
    var CD = D.carros_dez, nm = CD.nomes, fn = function (k) { return nm[k].split(" ")[0]; };
    var projT = CD.projecao_time, pp = CD.propostas.pedro + CD.propostas.luan;
    function sgm(v, cls) { var p = v / projT * 100; return '<div class="' + cls + '" style="flex:0 0 ' + p.toFixed(2) + '%">' + v + "</div>"; }
    sl("t-orange", "Propostas",
      eb("Dezembro · o gargalo") + hd("l", "<em>" + pp + " propostas</em> esperando envio") +
      '<p class="sub" data-a>Na última semana de novembro perdemos o acesso para emitir propostas. Hoje dependem do time interno da Movida, e é onde estão os carros de dezembro.</p>' +
      '<div class="stk" data-a style="margin-top:30px">' + sgm(CD.garantido.luan, "g") + sgm(CD.pipe.pedro, "p") + sgm(CD.pipe.luan, "a") + "</div>" +
      '<div class="stk-l" data-a><span><i style="background:#16A34A"></i>' + CD.garantido.luan + ' garantidos (' + fn("luan") + ')</span><span><i style="background:#7C6B5F"></i>' + CD.pipe.pedro + ' carros nas propostas de ' + fn("pedro") + '</span><span><i style="background:var(--acc)"></i>' + CD.pipe.luan + ' carros nas propostas de ' + fn("luan") + '</span><span style="margin-left:auto"><b>' + projT + "</b> carros na projeção do time · meta " + CD.meta.total + "</span></div>" +
      '<div class="cards3" style="margin-top:34px">' +
      '<div class="cd" data-a><b>' + CD.propostas.pedro + '</b><h3>propostas de ' + esc(nm.pedro) + '</h3><p>Viram <b>' + CD.pipe.pedro + ' carros</b> na projeção.</p></div>' +
      '<div class="cd" data-a><b>' + CD.propostas.luan + '</b><h3>propostas de ' + esc(nm.luan) + '</h3><p>Viram <b>' + CD.pipe.luan + ' carros</b>, fora os <b>' + CD.garantido.luan + '</b> que já estão garantidos.</p></div>' +
      '<div class="cd" data-a><b>' + CD.polyvac.carros + '</b><h3>carros na venda em assinatura</h3><p>' + brl(CD.polyvac.valor) + ' por mês, assinando em ' + D.meta.corte.slice(0, 5) + ".</p></div></div>");

    /* 13 · dezembro em carros */
    var CN = CD.cen;
    function scn(c, main) {
      var exige = c.n.indexOf("histórica") > -1 ? "Taxas históricas por etapa aplicadas aos negócios em fase final, mais os " + CD.garantido.luan + " garantidos."
        : esc(fn("pedro")) + " fecha <b>" + n0(c.pedro_pct_pipe) + "%</b> dos " + CD.pipe.pedro + " carros · " + esc(fn("luan")) + " fecha <b>" + n0(c.luan_pct_pipe) + "%</b> dos " + CD.pipe.luan + " (além dos " + CD.garantido.luan + ").";
      return '<div class="sc ' + (main ? "main" : "") + '" data-a><h4>' + esc(c.n) + '</h4><b><span data-count="' + Math.round(c.total) + '">' + Math.round(c.total) + "</span><small>carros</small></b>" +
        '<p>' + exige + '</p><div class="v">' + n0(c.pct_meta) + "% da meta · " + n0(c.pct_proj) + '% da projeção</div><div class="v" style="font-weight:600;opacity:.85">≈ ' + mil(c.valor) + " /mês · " + esc(fn("pedro")) + " " + n0(c.pedro) + " + " + esc(fn("luan")) + " " + n0(c.luan) + "</div></div>";
    }
    sl("t-paper", "Dezembro",
      eb("Previsão · dezembro de 2026 · meta " + CD.meta.total + " carros") + hd("l", "Dezembro: de <em>" + Math.round(CN[0].total) + "</em> a <em>" + Math.round(CN[2].total) + "</em> carros") +
      '<div class="scn sm">' + scn(CN[0], false) + scn(CN[1], true) + scn(CN[2], false) + "</div>" +
      '<div class="scn-n" data-a><div><b>' + CD.meta.total + '</b>meta (' + CD.meta.por_vend + ' para cada)</div><div><b>' + projT + '</b>projeção do time</div><div><b>' + milD(CD.valor_carro) + '</b>mensalidade média por carro</div></div>');

    /* 13 · precisão */
    var BT = P.backtest, W = 1500, H = 460, pl = 54, pb = 50, pt = 16;
    var ymx = Math.ceil((Math.max.apply(null, BT.map(function (b) { return Math.max(b.prev, b.real); })) + 1) / 5) * 5;
    function X(i) { return pl + (W - pl - 20) * i / (BT.length - 1); }
    function Y(v) { return pt + (H - pt - pb) * (1 - v / ymx); }
    function path(k) { return BT.map(function (b, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(b[k]).toFixed(1); }).join(""); }
    var grid = ""; for (var g = 0; g <= ymx; g += 5) grid += '<line class="gl" x1="' + pl + '" x2="' + W + '" y1="' + Y(g) + '" y2="' + Y(g) + '"/><text x="' + (pl - 12) + '" y="' + (Y(g) + 7) + '" text-anchor="end">' + g + "</text>";
    var xl = BT.map(function (b, i) { return '<text x="' + X(i) + '" y="' + (H - 14) + '" text-anchor="middle">' + b.d + "</text>"; }).join("");
    var dots = BT.map(function (b, i) { return '<circle class="dt" cx="' + X(i) + '" cy="' + Y(b.real) + '" r="7"/>'; }).join("");
    sl("t-ink", "Precisão",
      eb("Base histórica · teste com dados passados") + hd("l", "Margem de erro: <em>~" + n0(P.mae) + " vendas</em> por mês") +
      '<div data-a="f" style="margin-top:20px"><svg class="lc" viewBox="0 0 ' + W + " " + H + '">' + grid + xl + '<path class="ln pv" d="' + path("prev") + '"/><path class="ln rl" d="' + path("real") + '"/>' + dots + "</svg></div>" +
      '<div class="leg" data-a><span><i style="background:var(--hl)"></i>Previsto para os 28 dias seguintes</span><span><i style="background:var(--fg)"></i>Vendas reais</span><span style="margin-left:auto;color:var(--mut)">Cada ponto = previsão feita naquela data</span></div>' +
      '<div class="sp" data-a><div><b>' + nd(P.mae) + "</b>erro médio (vendas em 28 dias)</div><div><b>" + P.dentro + " de " + P.n_bt + "</b>previsões dentro do erro médio</div><div><b>" + nd(P.mae_ingenuo) + "</b>erro de “repetir o mês passado”</div><div><b>" + P.cons.v + "–" + P.otim.v + "</b>faixa da base histórica para dezembro (vendas)</div></div>");

    /* 14 · vendedores */
    var V = D.vendedores.slice().sort(function (a, b) { return a.v < b.v ? 1 : -1; });
    function vc(x) {
      return '<div class="vcard" data-a><h3>' + esc(x.v) + '</h3><div class="vg"><div><b>' + n0(x.leads) + "</b><span>leads recebidos</span></div><div><b>" + x.ganhas + "</b><span>vendas no período</span></div><div><b>" + nd(x.taxa_fech) + "%</b><span>vendas / leads encerrados</span></div><div><b>" + n0(x.dias_med) + "</b><span>dias médios até fechar</span></div><div><b>" + x.carros + "</b><span>carros vendidos</span></div><div><b>" + x.nov + "</b><span>vendas em novembro</span></div></div></div>";
    }
    sl("t-paper", "Time comercial",
      eb("Time comercial") + hd("l", "Dois vendedores, <em>dois ritmos</em>") + '<div class="vs">' + V.map(vc).join("") + "</div>" +
      '<p class="vs-note" data-a>Leitura de ritmo, não de mérito: a carteira de cada um tem mix e idade diferentes. ' + n0(V[0].abertos + V[1].abertos) + " leads seguem abertos entre os dois.</p>" + src());

    /* 15 · o que destrava */
    var parados = D.quase.filter(function (x) { return x.parado >= 20; }).length;
    var cred = (carMap["Análise de Crédito"] || { n: 0 }).n + (carMap["Pendência Comercial"] || { n: 0 }).n;
    var nAj2 = nov.lista.filter(function (x) { return x.aj; }).length;
    sl("t-orange", "O que destrava",
      eb("Próximos passos") + hd("l", "O que <em>destrava</em> dezembro") +
      '<div class="rows">' +
      '<div class="row" style="--d:.0s" data-a="f"><span class="n">1</span><div><h3>Liberar as propostas</h3><p><b>' + pp + ' propostas</b> aguardam o envio pelo time Movida: concentram ' + (CD.pipe.pedro + CD.pipe.luan) + ' dos ' + projT + ' carros projetados.</p></div></div>' +
      '<div class="row" style="--d:.1s" data-a="f"><span class="n">2</span><div><h3>Crédito mais rápido</h3><p><b>' + cred + ' negócios</b> aguardam análise ou pendência. Reprovação de crédito já respondeu por ' + nd(D.motivos[2].p) + '% das perdas.</p></div></div>' +
      '<div class="row" style="--d:.2s" data-a="f"><span class="n">3</span><div><h3>Retomar os parados</h3><p><b>' + parados + " de " + D.quase_total.n + '</b> negócios quentes estão há 20 dias ou mais sem movimento.</p></div></div>' +
      '<div class="row" style="--d:.3s" data-a="f"><span class="n">4</span><div><h3>Ploomes em dia</h3><p><b>' + nAj2 + ' fechamentos</b> de novembro com ajuste manual e ' + ff.sem_valor + ' negócios finais sem valor. Ganho e valor no ato.</p></div></div>' +
      "</div>");

    /* 16 · fim */
    sl("t-ink", "Calculadora",
      eb("Próximo passo") + hd("xl", "Quanto lead <em>vira venda?</em>") +
      '<p class="sub" data-a>Simule o funil com as taxas históricas: leads por mês, vendas, valor e carros. Ou o inverso: quantos leads para bater uma meta.</p>' +
      '<a class="cta" data-a href="calculadora.html">Abrir a calculadora de funil</a>' +
      '<p class="links" data-a>Fonte: Ploomes · ' + n0(D.meta.total) + " leads válidos (" + D.meta.duplicados + " duplicados fora) · dados até " + D.meta.corte + "</p>");

    $("#sls").innerHTML = S.join("");
    engine();
  }

  function engine() {
    var stage = $("#stage"), slides = $$(".sl"), N = slides.length, cur = -1, lock = 0, auto = null;
    function fit() { stage.style.setProperty("--s", Math.min(innerWidth / 1920, innerHeight / 1080)); }
    addEventListener("resize", fit); fit();

    function splitNode(node, c) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w";
            var i = document.createElement("i"); i.textContent = p; i.style.setProperty("--i", c.n++);
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== "BR") splitNode(ch, c);
      });
    }
    $$(".hd").forEach(function (h) { splitNode(h, { n: 0 }); });
    slides.forEach(function (s) {
      var k = 0;
      $$("[data-a]", s).forEach(function (el) { if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", (k * 0.09).toFixed(2) + "s"); k++; });
    });

    function counters(s) {
      $$("[data-count]", s).forEach(function (el) {
        var to = +el.getAttribute("data-count");
        if (REDUCE) { el.textContent = to; return; }
        el.textContent = "0";
        setTimeout(function () {
          var t0 = performance.now();
          (function st(t) { var k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(st); })(t0);
        }, 800);
      });
    }
    function lines(s) {
      $$(".lc .ln", s).forEach(function (p) { var L = p.getTotalLength ? p.getTotalLength() : 3000; p.style.setProperty("--len", L); });
    }
    lines(stage);

    var pbar = $("#pbar"); pbar.innerHTML = slides.map(function () { return "<i></i>"; }).join(""); $("#ct").textContent = pad(N);
    function pad(n) { return n < 10 ? "0" + n : "" + n; }
    function show(i, instant) {
      i = Math.max(0, Math.min(N - 1, i)); if (i === cur || lock) return;
      var dir = i > cur ? "f" : "b", old = slides[cur], nw = slides[i];
      THEMES.forEach(function (t) { stage.classList.remove(t); });
      stage.classList.add(Array.prototype.filter.call(nw.classList, function (c) { return THEMES.indexOf(c) > -1; })[0]);
      if (old) {
        old.classList.remove("on"); old.classList.add("leave", "leave-" + dir);
        lock = 1; setTimeout(function () { old.classList.remove("leave", "leave-f", "leave-b"); lock = 0; }, instant ? 0 : 1000);
      }
      nw.classList.add("on"); if (!instant && old) { nw.classList.add("enter-" + dir); setTimeout(function () { nw.classList.remove("enter-f", "enter-b"); }, 1050); }
      cur = i;
      $("#cn").textContent = pad(i + 1);
      $$("i", pbar).forEach(function (b, k) { b.classList.toggle("on", k <= i); });
      counters(nw);
      try { history.replaceState(null, "", "#" + (i + 1)); } catch (e) {}
    }
    function next() { show(cur + 1); } function prev() { show(cur - 1); }
    function setAuto(on) {
      if (auto) { clearInterval(auto); auto = null; }
      if (on) auto = setInterval(function () { if (cur >= N - 1) { clearInterval(auto); auto = null; } else next(); }, 9000);
    }
    addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === " " || k === "Enter") { e.preventDefault(); setAuto(false); next(); }
      else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace") { e.preventDefault(); setAuto(false); prev(); }
      else if (k === "Home") show(0); else if (k === "End") show(N - 1);
      else if (k === "f" || k === "F") { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); }
      else if (k === "a" || k === "A") setAuto(!auto);
    });
    stage.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) return;
      var r = stage.getBoundingClientRect(); setAuto(false);
      if (e.clientX - r.left < r.width * 0.22) prev(); else next();
    });
    var tx = 0;
    addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) { setAuto(false); dx < 0 ? next() : prev(); } }, { passive: true });
    var hint = $("#hint"); setTimeout(function () { hint.classList.add("off"); }, 6000);
    var start = parseInt((location.hash || "").slice(1), 10);
    show(start > 0 && start <= N ? start - 1 : 0, true);
  }
})();
