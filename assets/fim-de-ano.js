/* Pesquisa de fim de ano: /fim-de-ano (?empresa= preenche a empresa, ?preview=1 não envia).
   As respostas vão para a aba "Fim de Ano" da planilha, pelo mesmo backend das avaliações.
   A temperatura (Quente/Morna/Fria) é calculada na planilha e não aparece para o cliente. */
(function () {
  var params = new URLSearchParams(location.search);
  var preview = params.get("preview") === "1";
  var form = document.getElementById("form");
  var $ = function (id) { return document.getElementById(id); };

  $("prev-banner").hidden = !preview;
  if (params.get("empresa")) $("empresa").value = params.get("empresa");

  // Máscara de moeda
  var meta = $("meta");
  meta.addEventListener("input", function () {
    var digitos = meta.value.replace(/\D/g, "");
    meta.value = digitos ? (parseInt(digitos, 10) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "";
  });

  // Perguntas que aparecem conforme a resposta
  function condicional(nome, boxId, quando) {
    form.querySelectorAll('[name="' + nome + '"]').forEach(function (r) {
      r.addEventListener("change", function () { $(boxId).hidden = quando.indexOf(valor(nome)) === -1; });
    });
  }
  condicional("campanha_fim_ano", "box-campanha", ["Sim"]);
  condicional("tera_recesso", "box-recesso", ["Sim"]);
  condicional("demais_dias", "box-demais", ["Expediente reduzido / escala", "Só alguns dias"]);

  function valor(nome) {
    var el = form.querySelector('[name="' + nome + '"]:checked');
    return el ? el.value : "";
  }

  // Limpa o erro assim que a pessoa mexe no campo
  form.addEventListener("input", limpar);
  form.addEventListener("change", limpar);
  function limpar(e) {
    var c = e.target.closest(".campo.com-erro");
    if (c) c.classList.remove("com-erro");
  }

  var DATAS = ["trabalha_24_12", "trabalha_25_12", "trabalha_31_12", "trabalha_01_01"];

  function validar() {
    var ok = true;
    function marcar(el, ruim) { el.classList.toggle("com-erro", ruim); if (ruim) ok = false; }

    ["nome", "empresa", "projecao", "meta"].forEach(function (id) {
      marcar($(id).closest(".campo"), !$(id).value.trim());
    });
    ["meta_realizada", "campanha_fim_ano", "tera_recesso", "demais_dias", "modelo_trabalho", "nivel_suporte"].forEach(function (n) {
      marcar(form.querySelector('[data-grupo="' + n + '"]'), !valor(n));
    });
    marcar(form.querySelector('[data-grupo="datas"]'), DATAS.some(function (n) { return !valor(n); }));

    if (valor("tera_recesso") === "Sim") {
      var ini = $("rec_ini").value, fim = $("rec_fim").value;
      marcar($("rec_ini").closest(".campo"), !ini);
      marcar($("rec_fim").closest(".campo"), !fim || (ini && fim <= ini));
    }

    if (!ok) form.querySelector(".com-erro").scrollIntoView({ behavior: "smooth", block: "center" });
    return ok;
  }

  function coletar() {
    var dados = { token: window.SELLFY.token, formulario: "fim-de-ano" };
    new FormData(form).forEach(function (v, k) {
      v = String(v).trim();
      dados[k] = dados[k] ? dados[k] + "; " + v : v;
    });
    if (dados.tera_recesso !== "Sim") { dados.recesso_inicio = ""; dados.recesso_retorno = ""; }
    if (dados.campanha_fim_ano !== "Sim") dados.campanha_descricao = "";
    if ($("box-demais").hidden) dados.demais_dias_detalhe = "";
    return dados;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validar()) return;

    var btn = $("submit");
    btn.textContent = "Enviando..."; btn.disabled = true;
    $("err-envio").classList.remove("show");

    function concluir() {
      form.hidden = true;
      $("thanks").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function falhou() {
      btn.textContent = "Enviar respostas"; btn.disabled = false;
      $("err-envio").classList.add("show");
    }

    if (preview || !window.SELLFY.endpoint) { setTimeout(concluir, 400); return; }

    var dados = coletar();
    var corpo = new URLSearchParams();
    Object.keys(dados).forEach(function (k) { corpo.append(k, dados[k]); });
    fetch(window.SELLFY.endpoint, {
      method: "POST", mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corpo
    }).then(concluir, falhou);
  });
})();
