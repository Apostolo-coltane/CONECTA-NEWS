/* Conecta News 1.1 — Cadastro de fundador "Faça parte das conquistas"
   (decisão do Apóstolo, 29/12/2026).
   Convite OPCIONAL: não trava o uso gratuito do aplicativo.
   Nesta fase, a inscrição sai pelo e-mail do próprio usuário (mailto)
   para a caixa oficial conectanews.avi@gmail.com, com número de
   fundador; o registro fica guardado no aparelho para não pedir de
   novo. Quando o servidor/conta única existir, os fundadores serão
   importados a partir dessas inscrições, sem perder o prêmio. */
(function () {
  "use strict";

  const EMAIL_OFICIAL = "conectanews.avi@gmail.com";
  const CHAVE_REGISTRO = "conectaNewsFundador";
  const TEXTO_PREMIO =
    "60 dias de Premium em todo o ecossistema Cristo Reina MOMSOE, " +
    "incluindo o CONECTA MAIS e a CRIA IA quando forem lançados, " +
    "contados da ativação. O prêmio deve ser resgatado em até 90 dias " +
    "após o lançamento oficial do CONECTA MAIS; depois desse prazo, " +
    "ele expira (não é vitalício).";

  /* ---------- Funções puras (testáveis) ---------- */

  function gerarNumeroFundador(agora, aleatorio) {
    const d = agora instanceof Date ? agora : new Date(agora || Date.now());
    const p = n => String(n).padStart(2, "0");
    const data = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
    const hora = `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    const sorteio = typeof aleatorio === "number" ? aleatorio : Math.random();
    const sufixo = String(Math.floor(sorteio * 10000)).padStart(4, "0");
    return `CRM-FUND-${data}-${hora}-${sufixo}`;
  }

  function resolverFuncao(funcao, outraFuncao) {
    const escolhida = String(funcao || "").trim();
    if (escolhida === "Outro") return String(outraFuncao || "").trim();
    return escolhida;
  }

  function validarCadastro(dados) {
    const erros = [];
    const d = dados || {};
    if (!String(d.nome || "").trim()) erros.push("Informe seu nome.");
    const digitosWhats = String(d.whatsapp || "").replace(/\D/g, "");
    if (digitosWhats.length < 10 || digitosWhats.length > 13)
      erros.push("Informe um WhatsApp válido, com DDD.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email || "").trim()))
      erros.push("Informe um e-mail válido.");
    if (!String(d.igreja || "").trim()) erros.push("Informe sua igreja.");
    if (!resolverFuncao(d.funcao, d.outraFuncao))
      erros.push(d.funcao === "Outro"
        ? "Escreva o nome da sua função."
        : "Escolha sua função.");
    if (!d.consentimento)
      erros.push("É preciso autorizar o uso dos dados para concluir a inscrição.");
    return erros;
  }

  function formatarDataHora(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return String(iso || "");
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }).format(d);
  }

  function linhasDoRegistro(registro) {
    const d = registro.dados || {};
    return [
      `Número de fundador: ${registro.numero}`,
      `Data da inscrição: ${formatarDataHora(registro.criadoEm)}`,
      `Nome: ${d.nome || ""}`,
      `WhatsApp: ${d.whatsapp || ""}`,
      `E-mail: ${d.email || ""}`,
      `Igreja: ${d.igreja || ""}`,
      `Função: ${resolverFuncao(d.funcao, d.outraFuncao)}`,
      `Cidade/UF: ${d.cidadeUf || "(não informado)"}`
    ];
  }

  function montarEmailFundador(registro) {
    const assunto = `Inscrição de fundador Conecta News — ${registro.numero}`;
    const corpo = [
      "Olá, equipe Cristo Reina MOMSOE!",
      "",
      "Quero fazer parte das conquistas como fundador do Conecta News.",
      "",
      ...linhasDoRegistro(registro),
      "",
      `Prêmio de fundador: ${TEXTO_PREMIO}`,
      "",
      "Autorizo o uso dos meus dados para contato e registro do prêmio " +
      "de fundador, conforme o consentimento marcado no aplicativo. " +
      "Sei que posso pedir a exclusão dos meus dados quando quiser.",
      "",
      "Cristo Reina!"
    ].join("\n");
    const mailto = `mailto:${EMAIL_OFICIAL}` +
      `?subject=${encodeURIComponent(assunto)}` +
      `&body=${encodeURIComponent(corpo)}`;
    return { para: EMAIL_OFICIAL, assunto, corpo, mailto };
  }

  function montarComprovante(registro) {
    return [
      "CONECTA NEWS — Agenda Virtual Inteligente",
      "Comprovante de inscrição de fundador",
      "",
      ...linhasDoRegistro(registro),
      "",
      `Prêmio de fundador: ${TEXTO_PREMIO}`,
      "",
      `Inscrição enviada para ${EMAIL_OFICIAL}. ` +
      "Guarde este número: ele é a sua prova do prêmio de fundador."
    ].join("\n");
  }

  function lerRegistro(storage) {
    try {
      const bruto = storage.getItem(CHAVE_REGISTRO);
      const registro = bruto ? JSON.parse(bruto) : null;
      return registro && registro.numero ? registro : null;
    } catch { return null; }
  }

  function salvarRegistro(storage, registro) {
    try {
      storage.setItem(CHAVE_REGISTRO, JSON.stringify(registro));
      return storage.getItem(CHAVE_REGISTRO) !== null;
    } catch { return false; }
  }

  const api = {
    EMAIL_OFICIAL, CHAVE_REGISTRO, TEXTO_PREMIO,
    gerarNumeroFundador, resolverFuncao, validarCadastro,
    montarEmailFundador, montarComprovante, lerRegistro, salvarRegistro
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.ConectaFundador = api;

  /* ---------- Interface ---------- */
  if (typeof document === "undefined") return;

  const $ = id => document.getElementById(id);

  function registroAtual() {
    try { return lerRegistro(window.localStorage); } catch { return null; }
  }

  function atualizarConviteHome() {
    const convite = $("conviteFundador");
    if (!convite) return;
    const registro = registroAtual();
    const titulo = $("conviteFundadorTitulo");
    const texto = $("conviteFundadorTexto");
    const botao = $("btnConviteFundador");
    if (registro) {
      if (titulo) titulo.textContent = "Você já é fundador 🎉";
      if (texto) texto.textContent =
        `Sua inscrição de fundador está registrada neste aparelho: ${registro.numero}. ` +
        "Se ainda não enviou o e-mail de inscrição, toque abaixo para concluir.";
      if (botao) botao.textContent = "Ver meu registro de fundador";
    } else {
      if (titulo) titulo.textContent = "Faça parte das conquistas";
      if (texto) texto.textContent =
        "Cadastre-se como fundador e ganhe " + TEXTO_PREMIO +
        " O cadastro é opcional: o Conecta News continua gratuito para você.";
      if (botao) botao.textContent = "Quero ser fundador";
    }
  }

  function mostrarConfirmacao(registro) {
    const form = $("formFundador");
    const confirmacao = $("confirmacaoFundador");
    if (!confirmacao) return;
    if (form) form.hidden = true;
    confirmacao.hidden = false;
    const email = montarEmailFundador(registro);
    $("numeroFundador").textContent = registro.numero;
    $("dataFundador").textContent = formatarDataHora(registro.criadoEm);
    const linkEmail = $("btnEnviarEmailFundador");
    if (linkEmail) linkEmail.href = email.mailto;
    const comprovante = $("comprovanteFundador");
    if (comprovante) comprovante.value = montarComprovante(registro);
    const status = $("statusFundador");
    if (status) status.textContent = "";
  }

  function mostrarFormulario(registro) {
    const form = $("formFundador");
    const confirmacao = $("confirmacaoFundador");
    if (!form) return;
    form.hidden = false;
    if (confirmacao) confirmacao.hidden = true;
    if (registro) {
      const d = registro.dados || {};
      $("fundadorNome").value = d.nome || "";
      $("fundadorWhatsapp").value = d.whatsapp || "";
      $("fundadorEmail").value = d.email || "";
      $("fundadorIgreja").value = d.igreja || "";
      const select = $("fundadorFuncao");
      const conhecida = [...select.options].some(o => o.value === d.funcao);
      select.value = conhecida ? d.funcao : "Outro";
      $("fundadorOutraFuncao").value =
        d.outraFuncao || (conhecida ? "" : (d.funcao || ""));
      $("fundadorCidadeUf").value = d.cidadeUf || "";
      $("fundadorConsentimento").checked = true;
      atualizarOutraFuncao();
    }
  }

  function atualizarOutraFuncao() {
    const select = $("fundadorFuncao");
    const campo = $("campoOutraFuncao");
    if (select && campo) campo.hidden = select.value !== "Outro";
  }

  function prepararCadastroFundador() {
    const form = $("formFundador");
    if (!form) return;

    atualizarConviteHome();
    const existente = registroAtual();
    if (existente) mostrarConfirmacao(existente);

    $("fundadorFuncao")?.addEventListener("change", atualizarOutraFuncao);
    atualizarOutraFuncao();

    form.addEventListener("submit", evento => {
      evento.preventDefault();
      const dados = {
        nome: $("fundadorNome").value.trim(),
        whatsapp: $("fundadorWhatsapp").value.trim(),
        email: $("fundadorEmail").value.trim(),
        igreja: $("fundadorIgreja").value.trim(),
        funcao: $("fundadorFuncao").value,
        outraFuncao: $("fundadorOutraFuncao").value.trim(),
        cidadeUf: $("fundadorCidadeUf").value.trim(),
        consentimento: $("fundadorConsentimento").checked
      };
      const erros = validarCadastro(dados);
      const status = $("statusFundador");
      if (erros.length) {
        if (status) status.textContent = erros[0];
        return;
      }
      const anterior = registroAtual();
      const agora = new Date();
      const registro = {
        // Quem já se inscreveu mantém o mesmo número de fundador.
        numero: anterior?.numero || gerarNumeroFundador(agora),
        criadoEm: anterior?.criadoEm || agora.toISOString(),
        atualizadoEm: agora.toISOString(),
        dados
      };
      try { salvarRegistro(window.localStorage, registro); } catch { /* segue sem travar */ }
      atualizarConviteHome();
      mostrarConfirmacao(registro);
      // Abre o e-mail do usuário já preenchido; ele só confirma o envio.
      window.location.href = montarEmailFundador(registro).mailto;
    });

    $("btnCopiarComprovante")?.addEventListener("click", async () => {
      const comprovante = $("comprovanteFundador");
      const status = $("statusFundador");
      if (!comprovante) return;
      try {
        await navigator.clipboard.writeText(comprovante.value);
        if (status) status.textContent = "Comprovante copiado. Guarde bem o seu número de fundador.";
      } catch {
        comprovante.focus();
        comprovante.select();
        if (status) status.textContent = "Comprovante selecionado: toque em Copiar para guardar.";
      }
    });

    $("btnCorrigirFundador")?.addEventListener("click", () => {
      mostrarFormulario(registroAtual());
    });
  }

  document.addEventListener("DOMContentLoaded", prepararCadastroFundador);
})();
