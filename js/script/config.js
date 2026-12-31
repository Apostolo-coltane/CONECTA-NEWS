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
    <div class="screen-heading config-cabecalho">
      <p class="eyebrow">Preferências</p>
      <h2>Configurações</h2>
      <p>Tudo reunido num só lugar, cada assunto na sua seção.</p>
    </div>
    <nav class="config-indice" aria-label="Seções das Configurações">
      <a href="#configTemas">🎨 Temas</a>
      <a href="#configAlarme">🔔 Alarme</a>
      <a href="#configFaleConosco">✉️ Fale conosco</a>
      <a href="#configPrivacidade">🔒 Privacidade</a>
      <a href="#configIdentidade">🙏 Identidade</a>
    </nav>

    <section class="config-secao" id="configTemas" aria-labelledby="configTemasTitulo">
      <h3 id="configTemasTitulo">🎨 Temas e idioma</h3>
      <div class="config-opcao">
        <label for="temaSelect">Tema:</label>
        <select id="temaSelect">
          <option value="claro">Claro</option>
          <option value="escuro">Escuro</option>
          <option value="espiritual">Espiritual</option>
        </select>
      </div>
      <div class="config-opcao">
        <label for="idiomaSelect">Idioma:</label>
        <select id="idiomaSelect">
          <option value="pt-BR">Português (Brasil)</option>
          <option value="en-US">English (US)</option>
        </select>
      </div>
    </section>

    <section class="config-secao" id="configAlarme" aria-labelledby="configAlarmeTitulo">
      <h3 id="configAlarmeTitulo">🔔 Alarme dos compromissos</h3>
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

      <div class="alarme-fechado" aria-labelledby="alarmeFechadoTitulo">
        <h4 id="alarmeFechadoTitulo">Alarme com o aplicativo fechado</h4>
        <p id="statusAlarmeFechado">Verificando os avisos neste aparelho…</p>
        <button type="button" class="secondary-button" id="ativarAlarmeFechado">
          🔔 Ativar avisos com o aplicativo fechado</button>
        <p class="field-hint">Como ainda não temos servidor, é possível que o
        alarme não atue conforme o esperado com o aplicativo fechado.
        Agradecemos a sua compreensão. Com o aplicativo aberto, o som alto
        toca na hora do aviso; ao reabrir, o aviso atrasado aparece com som.</p>
      </div>
    </section>

    <button type="button" class="primary-button config-salvar" id="salvarConfig">Salvar Configurações</button>

    <section class="config-secao fale-conosco" id="configFaleConosco" aria-labelledby="faleConoscoTitulo">
      <h3 id="faleConoscoTitulo">✉️ Fale conosco</h3>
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
    </section>

    <section class="config-secao" id="configPrivacidade" aria-labelledby="configPrivacidadeTitulo">
      <h3 id="configPrivacidadeTitulo">🔒 Privacidade e contagem</h3>
      <p>Seus compromissos, contatos e anotações ficam <strong>neste
      aparelho</strong> e não são compartilhados com outros usuários.</p>
      <p class="field-hint">Para sabermos se a divulgação está alcançando
      pessoas, contamos apenas <strong>totais anônimos de uso</strong>:
      quantas vezes o aplicativo foi aberto, quantos toques houve em
      "Quero ser fundador" e quantas instalações o navegador informou.
      Não enviamos seu nome, telefone, e-mail, localização nem qualquer
      conteúdo da sua agenda. Se o contador estiver fora do ar, o
      aplicativo continua funcionando normalmente.</p>
    </section>

    <section class="config-secao config-identidade" id="configIdentidade" aria-labelledby="configIdentidadeTitulo">
      <h3 id="configIdentidadeTitulo">🙏 Identidade</h3>
      <footer class="identidade-conecta">
        <strong>CONECTA NEWS</strong>
        <span>Comunicação que aproxima.<br>Organização que transforma.</span>
        <small>AGENDA VIRTUAL INTELIGENTE</small>
      </footer>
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
