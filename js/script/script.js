/* Conecta News 1.1 - núcleo.
   Ajustes 27/12/2026 (observações do Apóstolo):
   - tela inicial só com saudação e botões grandes (sem menu superior
     nem cartão de grupos — observação 27/12/2026, foto do Apóstolo);
     botão discreto "← Início" nas demais telas;
   - data/horário no lado direito do cabeçalho;
   - grupos vivem dentro dos formulários (Contatos, Agenda, Anotações);
   - persistência reforçada: sessão (já entrou + tela atual), rascunhos
     dos formulários e salvamento verificado a cada alteração. */
/* Versão exibida e enviada automaticamente no "Fale conosco".
   Ao republicar, atualizar junto com CACHE_NAME em sw.js. */
const CONECTA_NEWS_VERSAO = "1.1";
const CONECTA_NEWS_BUILD = "2026.12.31.1";
const CONECTA_DATA_KEY = "conectaNewsData";
const SESSAO_KEY = "conectaNewsSessao";
const RASCUNHOS_KEY = "conectaNewsRascunhos";
const CONFIG_PADRAO = {
  usuario: { nome: "Usuário", preferencias: { tema: "claro", notificacoes: true, idioma: "pt-BR", alarmeSom: true } },
  grupos: [
    { nome: "Profissional", cor: "#1976d2" }, { nome: "Familiar", cor: "#2e7d32" },
    { nome: "Estudo", cor: "#7b1fa2" }, { nome: "Esporte", cor: "#ef6c00" },
    { nome: "Religioso", cor: "#0f766e" }, { nome: "Lazer", cor: "#d97706" },
    { nome: "Outro", cor: "#64748b" }
  ],
  grupoSelecionado: ""
};
const CORES_GRUPOS_NOVOS = ["#c2185b", "#00838f", "#5d4037", "#3949ab", "#7cb342", "#fb8c00"];

/* ---------- Armazenamento com verificação ---------- */
let armazenamentoOK = null;
function testarArmazenamento() {
  if (armazenamentoOK !== null) return armazenamentoOK;
  try {
    const chave = "__conectaNewsTeste__";
    localStorage.setItem(chave, "1");
    armazenamentoOK = localStorage.getItem(chave) === "1";
    localStorage.removeItem(chave);
  } catch { armazenamentoOK = false; }
  const aviso = document.getElementById("avisoArmazenamento");
  if (aviso) aviso.hidden = armazenamentoOK;
  return armazenamentoOK;
}
function lerLocal(chave, padrao) {
  try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; }
  catch { return padrao; }
}
function gravarLocal(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    // Confere a gravação: se não leu de volta, avisa na tela.
    if (localStorage.getItem(chave) === null) testarArmazenamento();
    return true;
  } catch { armazenamentoOK = null; testarArmazenamento(); return false; }
}

function obterDadosLocais() { return lerLocal(CONECTA_DATA_KEY, null); }
function salvarDadosLocais(d) { return gravarLocal(CONECTA_DATA_KEY, d); }
/* Grupos: os padrões escolhidos aparecem SEMPRE, mesmo se os dados
   guardados forem de uma versão antiga (ocorrências 28/12/2026).
   O grupo antigo "Outros" (plural) vira "Outro", que é a opção de
   criar grupo com nome próprio; grupos criados pelo usuário são
   preservados e "Outro" fica por último. */
const GRUPOS_PADRAO_NOMES = CONFIG_PADRAO.grupos.map(g => g.nome);
function normalizarGrupos(gs) {
  const guardados = Array.isArray(gs) ? gs : [];
  const porNome = new Map();
  guardados.forEach(g => {
    const nome = String(g?.nome || "").trim();
    if (nome) porNome.set(nome.toLowerCase(), { nome, cor: g.cor });
  });
  const padroes = CONFIG_PADRAO.grupos
    .filter(g => g.nome !== "Outro")
    .map(g => ({ nome: g.nome, cor: porNome.get(g.nome.toLowerCase())?.cor || g.cor }));
  const vistos = new Set(GRUPOS_PADRAO_NOMES.map(n => n.toLowerCase()));
  vistos.add("outros");
  const personalizados = [];
  guardados.forEach(g => {
    const nome = String(g?.nome || "").trim();
    if (!nome || vistos.has(nome.toLowerCase())) return;
    vistos.add(nome.toLowerCase());
    personalizados.push({ nome, cor: g.cor || CORES_GRUPOS_NOVOS[personalizados.length % CORES_GRUPOS_NOVOS.length] });
  });
  const outro = { nome: "Outro", cor: porNome.get("outro")?.cor || porNome.get("outros")?.cor || "#64748b" };
  return [...padroes, ...personalizados, outro];
}
function ehGrupoPersonalizado(nome) {
  return !!nome && !GRUPOS_PADRAO_NOMES.some(n => n.toLowerCase() === String(nome).toLowerCase())
    && String(nome).toLowerCase() !== "outros";
}
function normalizarDados(d) {
  const grupos = normalizarGrupos(d?.grupos);
  let selecionado = d?.grupoSelecionado || "";
  if (selecionado.toLowerCase() === "outros") selecionado = "Outro";
  if (selecionado && !grupos.some(g => g.nome === selecionado)) selecionado = "";
  return {
    ...CONFIG_PADRAO, ...(d || {}),
    usuario: { ...CONFIG_PADRAO.usuario, ...(d?.usuario || {}),
      preferencias: { ...CONFIG_PADRAO.usuario.preferencias, ...(d?.usuario?.preferencias || {}) } },
    grupos,
    grupoSelecionado: selecionado
  };
}
function dadosAtuais() { return normalizarDados(obterDadosLocais() || CONFIG_PADRAO); }

/* ---------- Sessão: não voltar às boas-vindas; reabrir na tela de início ---------- */
function salvarSessao(parcial) {
  const s = { ...lerLocal(SESSAO_KEY, {}), ...parcial };
  gravarLocal(SESSAO_KEY, s);
  return s;
}
function lerSessao() { return lerLocal(SESSAO_KEY, {}); }
function entrarNoApp() {
  document.getElementById("telaBoasVindas").hidden = true;
  document.getElementById("appShell").hidden = false;
  salvarSessao({ jaEntrou: true });
}

/* ---------- Navegação (todas as seções listadas) ---------- */
function mostrarTela(id) {
  if (!document.getElementById(id)) id = "telaInicio";
  document.querySelectorAll(".tela").forEach(t => t.classList.toggle("ativa", t.id === id));
  salvarSessao({ telaAtual: id });
}

/* Três temas: claro, escuro e Espiritual (grená/dourado/creme,
   identidade Cristo Reina — pedido 30/12/2026). */
const TEMAS_CONECTA = ["claro", "escuro", "espiritual"];
function aplicarPreferencias(p = CONFIG_PADRAO.usuario.preferencias) {
  const tema = TEMAS_CONECTA.includes(p.tema) ? p.tema : "claro";
  document.body.classList.toggle("tema-escuro", tema === "escuro");
  document.body.classList.toggle("tema-espiritual", tema === "espiritual");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content",
    tema === "escuro" ? "#071625" : tema === "espiritual" ? "#5c1220" : "#0a5d9b");
}
function alternarTema() {
  const d = dadosAtuais();
  const atual = TEMAS_CONECTA.includes(d.usuario.preferencias.tema)
    ? d.usuario.preferencias.tema : "claro";
  d.usuario.preferencias.tema =
    TEMAS_CONECTA[(TEMAS_CONECTA.indexOf(atual) + 1) % TEMAS_CONECTA.length];
  salvarDadosLocais(d);
  aplicarPreferencias(d.usuario.preferencias);
  if (typeof renderizarConfig === "function") renderizarConfig();
}

/* ---------- Grupos: opções dentro dos formulários ---------- */
function aplicarGrupos(gs, selecionado) {
  preencherSelectsGrupo(gs, selecionado);
}
function preencherSelectsGrupo(gs, selecionado) {
  ["contatoGrupo", "notaGrupo", "compromissoGrupo"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const valorAtual = sel.value;
    sel.replaceChildren(...gs.map(g => {
      const o = document.createElement("option");
      o.value = g.nome;
      // Claro para o usuário: "Outro" é onde se cria grupo com nome próprio.
      o.textContent = g.nome === "Outro" ? "Outro — criar grupo com nome próprio" : g.nome;
      return o;
    }));
    // Mantém o valor em uso; senão, usa a habilitação escolhida.
    sel.value = gs.some(g => g.nome === valorAtual) ? valorAtual
      : (selecionado || gs[0]?.nome || "Outro");
  });
}
/* Grupo "Outro" em todas as áreas de salvamento: campo de nome próprio
   aparece ao escolher Outro (Contatos, Anotações e Agenda). */
const CAMPOS_GRUPO_PERSONALIZADO = {
  contatoGrupo: "campoGrupoPersonalizado",
  notaGrupo: "campoGrupoPersonalizadoNota",
  compromissoGrupo: "campoGrupoPersonalizadoCompromisso"
};
const GERENCIAR_GRUPO = {
  contatoGrupo: "gerenciarGrupoContato",
  notaGrupo: "gerenciarGrupoNota",
  compromissoGrupo: "gerenciarGrupoCompromisso"
};
function atualizarCampoGrupoOutro(selectId) {
  const sel = document.getElementById(selectId);
  const campo = document.getElementById(CAMPOS_GRUPO_PERSONALIZADO[selectId]);
  if (sel && campo) campo.hidden = sel.value !== "Outro";
  // Grupo criado pelo usuário pode ser renomeado ou excluído (28/12/2026).
  const gerenciar = document.getElementById(GERENCIAR_GRUPO[selectId]);
  if (sel && gerenciar) {
    const personalizado = ehGrupoPersonalizado(sel.value);
    gerenciar.hidden = !personalizado;
    const nomeEl = gerenciar.querySelector("[data-nome-grupo]");
    if (nomeEl) nomeEl.textContent = personalizado ? sel.value : "";
  }
}
/* Atualiza o nome do grupo em todos os itens salvos (contatos, anotações
   e compromissos). Ao excluir, os itens passam para "Outro" — nada se perde. */
function atualizarItensGrupo(nomeAntigo, nomeNovo) {
  [["conectaNewsContatos", "grupo"], ["conectaNewsNotas", "categoria"],
   ["conectaNewsCompromissos", "categoria"]].forEach(([chave, campo]) => {
    const lista = lerLocal(chave, []);
    if (!Array.isArray(lista)) return;
    let mudou = false;
    lista.forEach(item => {
      if (item[campo] === nomeAntigo) { item[campo] = nomeNovo; mudou = true; }
    });
    if (mudou) gravarLocal(chave, lista);
  });
  if (typeof renderizarContatos === "function") renderizarContatos();
  if (typeof renderizarNotas === "function") renderizarNotas();
  if (typeof renderizarCompromissos === "function") renderizarCompromissos();
  if (typeof renderizarCalendarioMensal === "function") renderizarCalendarioMensal();
}
function renomearGrupo(selectId) {
  const sel = document.getElementById(selectId);
  const atual = sel?.value;
  if (!ehGrupoPersonalizado(atual)) return;
  const novo = String(prompt(`Renomear o grupo "${atual}" para:`, atual) || "").trim();
  if (!novo || novo === atual) return;
  const d = dadosAtuais();
  if (novo.toLowerCase() === "outros" || d.grupos.some(g => g.nome.toLowerCase() === novo.toLowerCase())) {
    alert(`Já existe um grupo chamado "${novo}". Escolha outro nome.`);
    return;
  }
  d.grupos = d.grupos.map(g => g.nome === atual ? { ...g, nome: novo } : g);
  if (d.grupoSelecionado === atual) d.grupoSelecionado = novo;
  salvarDadosLocais(d);
  atualizarItensGrupo(atual, novo);
  aplicarGrupos(d.grupos, d.grupoSelecionado);
  if (sel) sel.value = novo;
  atualizarTodosCamposGrupoOutro();
}
function excluirGrupo(selectId) {
  const sel = document.getElementById(selectId);
  const atual = sel?.value;
  if (!ehGrupoPersonalizado(atual)) return;
  // Confirmação em duas etapas: o usuário pensa duas vezes antes de agir.
  if (!confirm(`Excluir o grupo "${atual}"?\n\nSe preferir apenas mudar o nome, cancele e use "Renomear grupo".\nOs itens deste grupo NÃO serão apagados: eles passarão para o grupo "Outro".`)) return;
  if (!confirm(`Tem certeza? O grupo "${atual}" será excluído definitivamente.`)) return;
  const d = dadosAtuais();
  d.grupos = d.grupos.filter(g => g.nome !== atual);
  if (d.grupoSelecionado === atual) d.grupoSelecionado = "Outro";
  salvarDadosLocais(d);
  atualizarItensGrupo(atual, "Outro");
  aplicarGrupos(d.grupos, d.grupoSelecionado);
  if (sel) sel.value = "Outro";
  atualizarTodosCamposGrupoOutro();
}
function atualizarTodosCamposGrupoOutro() {
  Object.keys(CAMPOS_GRUPO_PERSONALIZADO).forEach(atualizarCampoGrupoOutro);
}
/* Resolve o grupo a salvar: se Outro com nome próprio, cria/guarda o grupo. */
function resolverGrupo(selectId, inputPersonalizadoId) {
  let grupo = document.getElementById(selectId)?.value || "Outro";
  if (grupo === "Outro") {
    const proprio = document.getElementById(inputPersonalizadoId)?.value.trim();
    if (proprio) grupo = garantirGrupo(proprio);
  }
  return grupo;
}
/* Cancelar (X ou botão Cancelar) fecha SEM salvar, sem exigir
   preenchimento e apagando o rascunho — observação 27/12/2026. */
function prepararCancelarDialogs() {
  document.querySelectorAll("[data-cancelar-dialog]").forEach(b =>
    b.addEventListener("click", () => {
      const dialog = b.closest("dialog");
      const form = dialog?.querySelector("form");
      const nome = b.dataset.cancelarRascunho ||
        ({ formContato: "contato", formNota: "nota", formCompromisso: "compromisso" }[form?.id]);
      if (nome) limparRascunho(nome);
      form?.reset();
      dialog?.close();
    }));
  // Esc também cancela: apaga o rascunho do formulário fechado.
  document.querySelectorAll("dialog").forEach(dialog =>
    dialog.addEventListener("cancel", () => {
      const form = dialog.querySelector("form");
      const nome = { formContato: "contato", formNota: "nota", formCompromisso: "compromisso" }[form?.id];
      if (nome) limparRascunho(nome);
      form?.reset();
    }));
}
/* Botão Abrir / toque no resumo: expande ou recolhe o detalhe.
   Editar/Excluir vivem dentro do detalhe aberto. */
function alternarAbrir(botao) {
  const cartao = botao.closest(".recolhivel");
  const detalhes = cartao?.querySelector(".card-detalhes");
  if (!detalhes) return;
  const abrir = detalhes.hidden;
  detalhes.hidden = !abrir;
  cartao.classList.toggle("aberto", abrir);
  cartao.querySelectorAll(".card-resumo, .btn-abrir").forEach(b => {
    b.setAttribute("aria-expanded", abrir ? "true" : "false");
    b.classList.toggle("aberto", abrir);
  });
  const btnAbrir = cartao.querySelector(".btn-abrir");
  if (btnAbrir) btnAbrir.textContent = abrir ? "Fechar" : "Abrir";
}
/* Grupo personalizado (opção "Outro"): guarda e passa a listar. */
function garantirGrupo(nome) {
  const limpo = String(nome || "").trim();
  if (!limpo) return "Outro";
  const d = dadosAtuais();
  const existente = d.grupos.find(g => g.nome.toLowerCase() === limpo.toLowerCase());
  if (existente) return existente.nome;
  const cor = CORES_GRUPOS_NOVOS[(d.grupos.length - 7 + CORES_GRUPOS_NOVOS.length) % CORES_GRUPOS_NOVOS.length];
  // "Outro" continua por último na lista.
  const semOutro = d.grupos.filter(g => g.nome !== "Outro");
  const outro = d.grupos.find(g => g.nome === "Outro") || { nome: "Outro", cor: "#64748b" };
  d.grupos = [...semOutro, { nome: limpo, cor }, outro];
  salvarDadosLocais(d);
  aplicarGrupos(d.grupos, d.grupoSelecionado);
  return limpo;
}

async function carregarConfiguracoes() {
  const local = obterDadosLocais();
  if (local) {
    const d = normalizarDados(local);
    aplicarPreferencias(d.usuario.preferencias);
    aplicarGrupos(d.grupos, d.grupoSelecionado);
    return d;
  }
  let inicial = window.__CONECTA_DATA_EMBUTIDO__ || null;
  if (!inicial) {
    try {
      const r = await fetch("json/data.json", { cache: "no-cache" });
      if (r.ok) inicial = await r.json();
    } catch { /* segue com o padrão */ }
  }
  const d = normalizarDados(inicial || CONFIG_PADRAO);
  salvarDadosLocais(d);
  aplicarPreferencias(d.usuario.preferencias);
  aplicarGrupos(d.grupos, d.grupoSelecionado);
  return d;
}

function atualizarRelogio() {
  const e = document.getElementById("dataHora");
  if (!e) return;
  const agora = new Date();
  const data = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" })
    .format(agora).replace(/\./g, "").toUpperCase();
  const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(agora);
  e.innerHTML = `<span class="data-atual">${data}</span><span class="hora-atual">${hora}</span>`;
  e.dateTime = agora.toISOString();
}

function registrarServiceWorker() {
  if ("serviceWorker" in navigator && location.protocol !== "file:")
    navigator.serviceWorker.register("./sw.js").then(r => r.update()).catch(() => {});
}

/* ---------- Rascunhos: formulário em andamento sobrevive a girar/minimizar ---------- */
const FORMULARIOS_RASCUNHO = {
  contato: ["contatoIndex", "contatoNome", "contatoTelefone", "contatoEmail", "contatoSite",
            "contatoEndereco", "contatoGrupo", "contatoGrupoPersonalizado"],
  nota: ["notaId", "notaTitulo", "notaConteudo", "notaGrupo", "notaGrupoPersonalizado"],
  compromisso: ["compromissoId", "compromissoTitulo", "compromissoData", "compromissoHorario",
                "compromissoDescricao", "compromissoAlarme", "compromissoGrupo", "compromissoGrupoPersonalizado"]
};
function salvarRascunho(nome) {
  const ids = FORMULARIOS_RASCUNHO[nome];
  if (!ids) return;
  // Só grava rascunho com o formulário aberto (evita lixo de eventos internos).
  const dialog = document.querySelector(`#form${nome[0].toUpperCase() + nome.slice(1)}`)?.closest("dialog");
  if (dialog && !dialog.open) return;
  const valores = {};
  ids.forEach(id => { const el = document.getElementById(id); if (el) valores[id] = el.value; });
  const temConteudo = ids.some(id => id !== ids[0] && String(valores[id] || "").trim());
  const todos = lerLocal(RASCUNHOS_KEY, {});
  if (temConteudo) todos[nome] = valores; else delete todos[nome];
  gravarLocal(RASCUNHOS_KEY, todos);
}
function restaurarRascunho(nome) {
  const valores = lerLocal(RASCUNHOS_KEY, {})[nome];
  if (!valores) return false;
  (FORMULARIOS_RASCUNHO[nome] || []).forEach(id => {
    const el = document.getElementById(id);
    if (el && valores[id] !== undefined) el.value = valores[id];
  });
  return true;
}
function limparRascunho(nome) {
  const todos = lerLocal(RASCUNHOS_KEY, {});
  delete todos[nome];
  gravarLocal(RASCUNHOS_KEY, todos);
}
function prepararRascunhos() {
  Object.entries(FORMULARIOS_RASCUNHO).forEach(([nome, ids]) => {
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", () => salvarRascunho(nome));
      if (el) el.addEventListener("change", () => salvarRascunho(nome));
    });
  });
  document.querySelectorAll("[data-cancelar-rascunho]").forEach(b =>
    b.addEventListener("click", () => limparRascunho(b.dataset.cancelarRascunho)));
  // Ao minimizar/trocar de app, grava o que estiver em andamento.
  const gravarTudo = () => Object.keys(FORMULARIOS_RASCUNHO).forEach(salvarRascunho);
  document.addEventListener("visibilitychange", () => { if (document.hidden) gravarTudo(); });
  window.addEventListener("pagehide", gravarTudo);
  window.addEventListener("beforeunload", gravarTudo);
}

document.addEventListener("DOMContentLoaded", () => {
  testarArmazenamento();
  document.getElementById("btnIniciar")?.addEventListener("click", () => {
    entrarNoApp();
    mostrarTela("telaInicio");
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-target]");
    if (b) mostrarTela(b.dataset.target);
  });
  document.getElementById("btnToggleTemaInicio")?.addEventListener("click", alternarTema);
  prepararRascunhos();
  prepararCancelarDialogs();
  Object.keys(CAMPOS_GRUPO_PERSONALIZADO).forEach(id =>
    document.getElementById(id)?.addEventListener("change", () => atualizarCampoGrupoOutro(id)));
  document.querySelectorAll("[data-renomear-grupo]").forEach(b =>
    b.addEventListener("click", () => renomearGrupo(b.dataset.renomearGrupo)));
  document.querySelectorAll("[data-excluir-grupo]").forEach(b =>
    b.addEventListener("click", () => excluirGrupo(b.dataset.excluirGrupo)));
  // Opções de grupo disponíveis desde a abertura, sem esperar a rede.
  const dadosIniciais = dadosAtuais();
  aplicarGrupos(dadosIniciais.grupos, dadosIniciais.grupoSelecionado);
  atualizarTodosCamposGrupoOutro();

  // Quem já entrou não volta às boas-vindas. Ao fechar e reabrir o
  // aplicativo, ele acorda na tela de início (decisão 30/12/2026);
  // os rascunhos dos formulários continuam guardados e voltam ao
  // abrir o formulário. Só minimizar e voltar, sem fechar, mantém
  // a tela em uso, como nos outros aplicativos.
  const sessao = lerSessao();
  if (sessao.jaEntrou) {
    document.getElementById("telaBoasVindas").hidden = true;
    document.getElementById("appShell").hidden = false;
  }
  mostrarTela("telaInicio");
  aplicarPreferencias(dadosIniciais.usuario.preferencias);
  // Restauração do cache de navegação (voltar ao app) também acorda
  // na tela de início, sem perder rascunhos.
  window.addEventListener("pageshow", e => {
    if (e.persisted && lerSessao().jaEntrou) mostrarTela("telaInicio");
  });
  atualizarRelogio();
  setInterval(atualizarRelogio, 30000);
  carregarConfiguracoes().then(() => {
    if (typeof renderizarConfig === "function") renderizarConfig();
  });
  registrarServiceWorker();
});
