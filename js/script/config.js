/* ==========================================
   Conecta News 1.0 - config.js
   Módulo de configurações
   ========================================== */

function carregarConfigLocal() {
  return typeof obterDadosLocais === "function" ? obterDadosLocais() : null;
}

function salvarConfigLocal(dados) {
  if (typeof salvarDadosLocais === "function") {
    salvarDadosLocais(dados);
  } else {
    localStorage.setItem("conectaNewsData", JSON.stringify(dados));
  }
}

function renderizarConfig() {
  const telaConfig = document.getElementById("telaConfig");
  if (!telaConfig) return;

  const dados = typeof normalizarDados === "function"
    ? normalizarDados(carregarConfigLocal() || CONFIG_PADRAO)
    : carregarConfigLocal();

  telaConfig.innerHTML = `
    <button type="button" class="btn-voltar-inicio" data-target="telaInicio">← Início</button>
    <h2>Configurações</h2>
    <div class="config-opcao">
      <label for="temaSelect">Tema:</label>
      <select id="temaSelect">
        <option value="claro">Claro</option>
        <option value="escuro">Escuro</option>
        <option value="espiritual">Espiritual</option>
      </select>
    </div>
    <div class="config-opcao">
      <label for="alarmeSomCheck">Alerta sonoro padrão do alarme (som alto, repete até tocar em Entendi):</label>
      <input type="checkbox" id="alarmeSomCheck">
    </div>
    <div class="config-opcao">
      <span>Ouvir o som do alarme agora:</span>
      <button type="button" class="secondary-button" id="testarSomAlarme">🔔 Testar som do alarme</button>
    </div>
    <div class="config-opcao">
      <label for="notifCheck">Notificações:</label>
      <input type="checkbox" id="notifCheck">
    </div>
    <div class="config-opcao">
      <label for="idiomaSelect">Idioma:</label>
      <select id="idiomaSelect">
        <option value="pt-BR">Português (Brasil)</option>
        <option value="en-US">English (US)</option>
      </select>
    </div>
    <button type="button" class="primary-button" id="salvarConfig">Salvar Configurações</button>

    <section class="fale-conosco" aria-labelledby="faleConoscoTitulo">
      <h3 id="faleConoscoTitulo">Fale conosco</h3>
      <p>Conte para a equipe do Conecta News: um problema, uma sugestão,
      um elogio ou outro assunto. Quem usa e é ouvido ajuda o aplicativo
      a melhorar.</p>
      <div class="fale-conosco-acoes">
        <a class="secondary-button" data-fale-conosco="problema" href="#">🐞 Relatar um problema</a>
        <a class="secondary-button" data-fale-conosco="sugestao" href="#">💡 Enviar uma sugestão</a>
        <a class="secondary-button" data-fale-conosco="elogio" href="#">🙏 Fazer um elogio</a>
        <a class="secondary-button" data-fale-conosco="outro" href="#">✉️ Outro assunto</a>
      </div>
      <p class="field-hint">Ao tocar numa opção, abrimos o <strong>seu</strong>
      aplicativo de e-mail já preenchido para conectanews.avi@gmail.com,
      com a versão do Conecta News. <strong>Toque em enviar no seu e-mail
      para concluir</strong> — sem esse toque, nada é enviado. A resposta
      volta direto para o seu e-mail.</p>
      <footer class="identidade-conecta">
        <strong>CONECTA NEWS</strong>
        <span>Comunicação que aproxima.<br>Organização que transforma.</span>
        <small>AGENDA VIRTUAL INTELIGENTE</small>
      </footer>
    </section>

    <section class="alarme-fechado" aria-labelledby="alarmeFechadoTitulo">
      <h3 id="alarmeFechadoTitulo">Alarme com o aplicativo fechado</h3>
      <p id="statusAlarmeFechado">Verificando o que este aparelho permite…</p>
      <button type="button" class="secondary-button" id="ativarAlarmeFechado">
        🔔 Ativar avisos com o aplicativo fechado</button>
      <p class="field-hint">Sem servidor, nenhum navegador promete tocar o
      alarme na hora exata com o aplicativo totalmente fechado. Fazemos o
      máximo que o aparelho permite; com o aplicativo aberto, o som alto
      toca na hora, e ao reabrir o aviso atrasado aparece com som.</p>
    </section>
  `;

  const preferencias = dados.usuario.preferencias;
  document.getElementById("temaSelect").value =
    ["claro", "escuro", "espiritual"].includes(preferencias.tema) ? preferencias.tema : "claro";
  document.getElementById("alarmeSomCheck").checked = preferencias.alarmeSom !== false;
  document.getElementById("testarSomAlarme").addEventListener("click", () => {
    if (typeof testarSomAlarme === "function") testarSomAlarme();
  });
  preencherLinksFaleConosco();
  if (typeof atualizarStatusAlarmeFechado === "function") atualizarStatusAlarmeFechado();
  document.getElementById("ativarAlarmeFechado")?.addEventListener("click", async () => {
    if (typeof ativarAlarmeFechado === "function") await ativarAlarmeFechado();
    if (typeof atualizarStatusAlarmeFechado === "function") atualizarStatusAlarmeFechado();
  });
  document.getElementById("notifCheck").checked = Boolean(preferencias.notificacoes);
  document.getElementById("idiomaSelect").value = preferencias.idioma;

  document.getElementById("salvarConfig").addEventListener("click", () => {
    const dadosAtualizados = typeof normalizarDados === "function"
      ? normalizarDados(carregarConfigLocal() || CONFIG_PADRAO)
      : dados;

    dadosAtualizados.usuario.preferencias.tema = document.getElementById("temaSelect").value;
    dadosAtualizados.usuario.preferencias.notificacoes = document.getElementById("notifCheck").checked;
    dadosAtualizados.usuario.preferencias.alarmeSom = document.getElementById("alarmeSomCheck").checked;
    dadosAtualizados.usuario.preferencias.idioma = document.getElementById("idiomaSelect").value;

    salvarConfigLocal(dadosAtualizados);

    if (typeof aplicarPreferencias === "function") {
      aplicarPreferencias(dadosAtualizados.usuario.preferencias);
    }

    alert("Configurações salvas com sucesso!");
  });
}

/* ---------- Fale conosco (aprovado 30/12/2026) ----------
   Canal de escuta nas Configurações: problema, sugestão, elogio ou
   outro assunto. Abre o e-mail da própria pessoa (mailto) já
   endereçado e guiado; a resposta volta direto para ela e nada fica
   guardado no aparelho. Aviso honesto na tela: o envio só acontece
   quando a pessoa toca em enviar no aplicativo de e-mail dela. */
const FALE_CONOSCO_EMAIL = "conectanews.avi@gmail.com";
const FALE_CONOSCO_TIPOS = {
  problema: { rotulo: "Relatar um problema", assunto: "Problema",
    guia: ["O que aconteceu:", "Em qual tela do aplicativo:", "O que você esperava que acontecesse:"] },
  sugestao: { rotulo: "Enviar uma sugestão", assunto: "Sugestão",
    guia: ["Minha sugestão é:", "Isso ajudaria porque:"] },
  elogio: { rotulo: "Fazer um elogio", assunto: "Elogio",
    guia: ["Quero elogiar:", "O que mais gostei:"] },
  outro: { rotulo: "Outro assunto", assunto: "Outro",
    guia: ["Meu assunto é:"] }
};
function versaoConectaNews() {
  const v = typeof CONECTA_NEWS_VERSAO !== "undefined" ? CONECTA_NEWS_VERSAO : "1.1";
  const b = typeof CONECTA_NEWS_BUILD !== "undefined" ? CONECTA_NEWS_BUILD : "";
  return b ? `Conecta News ${v} (build ${b})` : `Conecta News ${v}`;
}
function montarEmailFaleConosco(tipo, opcoes = {}) {
  const t = FALE_CONOSCO_TIPOS[tipo] || FALE_CONOSCO_TIPOS.outro;
  const assunto = `Conecta News — ${t.assunto}`;
  const linhas = [
    "Olá, equipe do Conecta News!",
    "",
    ...t.guia.flatMap(pergunta => [pergunta, ""]),
    "—",
    `Aplicativo: ${opcoes.versao || versaoConectaNews()}`,
    `Aparelho/navegador: ${opcoes.aparelho || ""}`,
    "(Você pode apagar ou mudar qualquer linha antes de enviar.)"
  ];
  const corpo = linhas.join("\n");
  return {
    para: FALE_CONOSCO_EMAIL, assunto, corpo,
    href: `mailto:${FALE_CONOSCO_EMAIL}?subject=${encodeURIComponent(assunto)}` +
      `&body=${encodeURIComponent(corpo)}`
  };
}
if (typeof globalThis !== "undefined") {
  globalThis.ConectaFaleConosco = { FALE_CONOSCO_EMAIL, FALE_CONOSCO_TIPOS,
    versaoConectaNews, montarEmailFaleConosco };
}
function preencherLinksFaleConosco() {
  const aparelho = typeof navigator !== "undefined" ? navigator.userAgent : "";
  document.querySelectorAll("[data-fale-conosco]").forEach(a => {
    a.href = montarEmailFaleConosco(a.dataset.faleConosco, { aparelho }).href;
  });
}
