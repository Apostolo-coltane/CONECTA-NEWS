/* Conecta News 1.1 — contador anônimo de uso (aprovado 31/12/2026).
   Conta somente totais agregados no serviço público Abacus:
   aberturas do aplicativo (uma por sessão), cliques em
   "Quero ser fundador" e instalações informadas pelo navegador
   (evento appinstalled), sempre em total geral e total do dia.

   Privacidade: nenhum nome, telefone, e-mail, localização,
   identificador de pessoa ou conteúdo da agenda/contatos/anotações
   é enviado. A requisição leva apenas o namespace, o nome do evento
   e a data (AAAA-MM-DD, fuso America/Sao_Paulo). Como em qualquer
   acesso à internet, o serviço recebe o endereço IP da conexão para
   responder e aplicar seu limite de requisições; o aplicativo não
   envia cookies, referrer nem qualquer dado do usuário.

   O dono pode excluir os próprios testes abrindo o aplicativo uma
   vez com ?me=1 (fica gravado neste aparelho/navegador). Para voltar
   a contar neste aparelho, abrir uma vez com ?me=0.

   Falha do contador nunca trava o aplicativo: tudo é assíncrono,
   sem espera na interface, sem nova tentativa e com erro ignorado. */
(function () {
  "use strict";

  const SERVICO = "https://abacus.jasoncameron.dev";
  const NAMESPACE = "conecta-news-cristo-reina-momsoe";
  const CHAVE_DONO = "conectaNewsNaoContarDono";
  const CHAVE_SESSAO = "conectaNewsAberturaContada";
  const EVENTOS = {
    abertura: "aberturas",
    fundador: "cliques-fundador",
    instalacao: "instalacoes"
  };

  /* ---------- Funções puras (testáveis) ---------- */

  function dataDoDia(agora) {
    const d = agora instanceof Date ? agora : new Date(agora || Date.now());
    try {
      // en-CA produz AAAA-MM-DD; o fuso fixa o dia de Brasília para
      // o relatório diário não depender do fuso de cada aparelho.
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric", month: "2-digit", day: "2-digit"
      }).format(d);
    } catch {
      return d.toISOString().slice(0, 10);
    }
  }

  function chavesDoEvento(evento, agora) {
    const base = EVENTOS[evento];
    if (!base) return [];
    return [`${base}-total`, `${base}-${dataDoDia(agora)}`];
  }

  function urlHit(chave) {
    return `${SERVICO}/hit/${encodeURIComponent(NAMESPACE)}/${encodeURIComponent(chave)}`;
  }

  function urlGet(chave) {
    return `${SERVICO}/get/${encodeURIComponent(NAMESPACE)}/${encodeURIComponent(chave)}`;
  }

  /* Interpreta ?me=1 / ?me=0 (e ?dono=1 / ?dono=0).
     Retorna true (não contar), false (voltar a contar) ou null
     (parâmetro ausente: manter o que estiver gravado). */
  function exclusaoDoDonoNaUrl(busca) {
    try {
      const params = new URLSearchParams(String(busca || ""));
      const valor = params.has("me") ? params.get("me") : params.get("dono");
      if (valor === "1" || valor === "sim") return true;
      if (valor === "0" || valor === "nao" || valor === "não") return false;
      return null;
    } catch {
      return null;
    }
  }

  const api = {
    SERVICO, NAMESPACE, CHAVE_DONO, CHAVE_SESSAO, EVENTOS,
    dataDoDia, chavesDoEvento, urlHit, urlGet, exclusaoDoDonoNaUrl
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.ConectaContador = api;
  if (typeof document === "undefined") return;

  /* ---------- Ambiente (injetável nos testes) ---------- */
  const ambiente = (typeof window !== "undefined" && window.__CONECTA_CONTADOR_AMBIENTE__) || {};
  const buscar = ambiente.fetch || (typeof fetch !== "undefined" ? fetch : null);
  const armazenamentoLocal = ambiente.localStorage ||
    (() => { try { return window.localStorage; } catch { return null; } })();
  const armazenamentoSessao = ambiente.sessionStorage ||
    (() => { try { return window.sessionStorage; } catch { return null; } })();
  const buscaUrl = ambiente.search !== undefined
    ? ambiente.search
    : (typeof location !== "undefined" ? location.search : "");

  let aberturaContadaNaMemoria = false;

  function lerFlag(storage, chave) {
    try { return !!storage && storage.getItem(chave) === "1"; }
    catch { return false; }
  }
  function gravarFlag(storage, chave, valor) {
    try {
      if (!storage) return;
      if (valor) storage.setItem(chave, "1");
      else storage.removeItem(chave);
    } catch { /* armazenamento indisponível não trava nada */ }
  }

  /* Aplica ?me=1/?me=0 antes de qualquer contagem desta abertura. */
  const exclusaoNaUrl = exclusaoDoDonoNaUrl(buscaUrl);
  if (exclusaoNaUrl !== null) gravarFlag(armazenamentoLocal, CHAVE_DONO, exclusaoNaUrl);

  function ehTesteDoDono() {
    return exclusaoNaUrl === true || lerFlag(armazenamentoLocal, CHAVE_DONO);
  }

  function enviarHit(chave) {
    if (!buscar) return;
    try {
      const opcoes = {
        method: "GET",
        mode: "no-cors",
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        keepalive: true
      };
      // Limite de espera curto: contador lento é abandonado em
      // silêncio, nunca segura a interface nem gera nova tentativa
      // (nova tentativa poderia contar duas vezes).
      if (typeof AbortController !== "undefined" && typeof setTimeout !== "undefined") {
        const controle = new AbortController();
        opcoes.signal = controle.signal;
        setTimeout(() => { try { controle.abort(); } catch { /* segue */ } }, 4000);
      }
      const promessa = buscar(urlHit(chave), opcoes);
      if (promessa && typeof promessa.catch === "function") promessa.catch(() => {});
    } catch { /* contador fora do ar: o aplicativo segue normal */ }
  }

  function contar(evento) {
    try {
      if (ehTesteDoDono()) return false;
      const chaves = chavesDoEvento(evento);
      if (!chaves.length) return false;
      chaves.forEach(enviarHit);
      return true;
    } catch {
      return false;
    }
  }

  function contarAberturaUmaVezPorSessao() {
    if (aberturaContadaNaMemoria || lerFlag(armazenamentoSessao, CHAVE_SESSAO)) return false;
    // Marca antes de enviar: recarregar a página na mesma sessão
    // não conta de novo, mesmo se a rede falhar.
    aberturaContadaNaMemoria = true;
    gravarFlag(armazenamentoSessao, CHAVE_SESSAO, true);
    return contar("abertura");
  }

  function prepararCliqueFundador() {
    const botao = document.getElementById("btnConviteFundador");
    if (!botao || botao.dataset.contadorPreparado === "1") return;
    botao.dataset.contadorPreparado = "1";
    botao.addEventListener("click", () => {
      // Só o convite conta; quem já é fundador vê
      // "Ver meu registro de fundador" e não entra na conta.
      if (/quero ser fundador/i.test(botao.textContent || "")) contar("fundador");
    });
  }

  /* Instalação: só conta quando o navegador informa (appinstalled,
     hoje principalmente Chrome/Edge no Android e no computador).
     Instalar pela tela inicial no iPhone não gera este evento. */
  window.addEventListener("appinstalled", () => { contar("instalacao"); });

  function iniciar() {
    contarAberturaUmaVezPorSessao();
    prepararCliqueFundador();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", iniciar);
  else
    iniciar();

  api.contar = contar;
  api.contarAberturaUmaVezPorSessao = contarAberturaUmaVezPorSessao;
  api.ehTesteDoDono = ehTesteDoDono;
})();
