/* Conecta News 1.1 - expansão automática dos campos de escrita
   Determinação do Apóstolo (27/12/2026): quando o usuário escreve,
   o local onde está escrevendo se expande conforme o texto cresce. */
(function () {
  var ALTURA_MAXIMA = 320; // px; depois disso, rolagem interna

  function expandir(campo) {
    campo.style.height = "auto";
    var necessaria = campo.scrollHeight;
    campo.style.height = Math.min(necessaria, ALTURA_MAXIMA) + "px";
    campo.style.overflowY = necessaria > ALTURA_MAXIMA ? "auto" : "hidden";
  }

  function preparar(campo) {
    if (campo.dataset.autogrow) return;
    campo.dataset.autogrow = "1";
    campo.classList.add("campo-expansivel");
    campo.addEventListener("input", function () { expandir(campo); });
    expandir(campo);
  }

  function prepararTodos(raiz) {
    (raiz || document).querySelectorAll("textarea").forEach(preparar);
  }

  // Expõe para os formulários chamarem ao abrir/preencher um campo
  window.expandirCampo = function (campo) {
    if (!campo) return;
    preparar(campo);
    expandir(campo);
  };
  window.prepararCamposExpansiveis = prepararTodos;

  document.addEventListener("DOMContentLoaded", function () {
    prepararTodos(document);
    // Campos criados depois (diálogos, listas) também entram
    new MutationObserver(function () { prepararTodos(document); })
      .observe(document.body, { childList: true, subtree: true });
  });
})();
