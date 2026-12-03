/* gate.js — tela de senha + decifragem dos dados.
   Os dados ficam em dados.enc.js CRIPTOGRAFADOS (AES-256, chave derivada da senha com PBKDF2). Sem a senha não há como lê-los.
   Requer HTTPS (Vercel) ou localhost, por causa do WebCrypto. */
(function () {
  "use strict";
  var KEY = "mf_pw";
  function b64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function decifra(pw) {
    var E = window.DADOS_ENC, enc = new TextEncoder();
    var km = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
    var key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(E.s), iterations: E.it, hash: "SHA-256" }, km, { name: "AES-CBC", length: 256 }, false, ["decrypt"]);
    var buf = await crypto.subtle.decrypt({ name: "AES-CBC", iv: b64(E.i) }, key, b64(E.c));
    return JSON.parse(new TextDecoder().decode(buf));
  }
  var css = ".mf-gate{position:fixed;inset:0;z-index:999;display:grid;place-items:center;background:#FF5000;font-family:'Figtree','Helvetica Neue',Arial,sans-serif;color:#fff;padding:24px}" +
    ".mf-card{width:min(420px,100%);text-align:center}.mf-card img{height:54px;margin:0 auto 34px}" +
    ".mf-card h1{font:800 34px/1.1 'Bricolage Grotesque','Helvetica Neue',Arial,sans-serif;letter-spacing:-.03em;margin-bottom:8px}.mf-card p{opacity:.85;margin-bottom:24px}" +
    ".mf-card input{width:100%;padding:16px 18px;border-radius:14px;border:0;font:500 18px inherit;outline:0;margin-bottom:12px;color:#1B120D}" +
    ".mf-card button{width:100%;padding:16px;border-radius:14px;border:0;background:#150F0C;color:#fff;font:700 17px inherit;cursor:pointer}" +
    ".mf-err{margin-top:12px;font-weight:600;min-height:24px}@keyframes mfs{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}.mf-shake{animation:mfs .4s}";
  window.MovidaGate = {
    open: function (cb) {
      if (!(window.crypto && crypto.subtle)) { document.body.innerHTML = "<p style='font:18px sans-serif;padding:40px'>Abra este endereço por HTTPS (o link da Vercel) para ver o conteúdo.</p>"; return; }
      var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      var g = document.createElement("div"); g.className = "mf-gate";
      g.innerHTML = "<form class='mf-card' autocomplete='off'><img src='movida-logo-branco.svg' alt='Movida'><h1>Conteúdo protegido</h1><p>Digite a senha para abrir.</p>" +
        "<input type='password' placeholder='Senha' aria-label='Senha' autofocus><button type='submit'>Abrir</button><div class='mf-err' role='alert'></div></form>";
      var ok = function (D) { g.remove(); try { cb(D); } catch (e) { console.error(e); } };
      document.body.appendChild(g);
      var form = g.querySelector("form"), inp = g.querySelector("input"), err = g.querySelector(".mf-err");
      form.addEventListener("submit", async function (e) {
        e.preventDefault(); var pw = inp.value.trim(); if (!pw) return;
        try { var D = await decifra(pw); try { sessionStorage.setItem(KEY, pw); } catch (x) {} ok(D); }
        catch (x) { err.textContent = "Senha incorreta."; inp.value = ""; inp.focus(); form.classList.remove("mf-shake"); void form.offsetWidth; form.classList.add("mf-shake"); }
      });
      var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (x) {}
      if (saved) decifra(saved).then(ok).catch(function () { try { sessionStorage.removeItem(KEY); } catch (x) {} });
      setTimeout(function () { inp.focus(); }, 80);
    }
  };
})();
