/* Conecta News 1.1 - Agenda com formulário próprio e campo de descrição
   expansível. 27/12/2026: compromisso salvo fica minimizado (só o nome,
   expande ao tocar). Mesma chave: conectaNewsCompromissos. */
const compromissosKey = "conectaNewsCompromissos";
function carregarCompromissos() {
  let lista;
  try { lista = JSON.parse(localStorage.getItem(compromissosKey)) || []; }
  catch { localStorage.removeItem(compromissosKey); return []; }
  let mudou = false;
  lista.forEach(c => {
    if (!c.id) { c.id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); mudou = true; }
    if (c.categoria === "Outros") { c.categoria = "Outro"; mudou = true; }
  });
  if (mudou) salvarCompromissos(lista);
  return lista;
}
function salvarCompromissos(c) {
  if (typeof gravarLocal === "function") gravarLocal(compromissosKey, c);
  else localStorage.setItem(compromissosKey, JSON.stringify(c));
  // Espelha os alarmes para o service worker (alarme com o app fechado):
  // ele não lê o localStorage, então a agenda é copiada para o IndexedDB
  // a cada salvamento — criar, editar, excluir ou marcar como disparado.
  if (typeof sincronizarAlarmesSegundoPlano === "function")
    sincronizarAlarmesSegundoPlano(c);
}
function dataHojeISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}
function escaparHTML(v) {
  return String(v || "").replace(/[&<>'"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
}
function formatarDataBR(iso) {
  const p = String(iso || "").split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : (iso || "");
}
function renderizarCompromissos() {
  const lista = document.getElementById("listaCompromissos");
  if (!lista) return;
  const compromissos = carregarCompromissos().sort((a, b) =>
    `${a.data || "9999-99-99"} ${a.horario || ""}`.localeCompare(`${b.data || "9999-99-99"} ${b.horario || ""}`));
  lista.innerHTML = compromissos.length ? compromissos.map(c => `
    <article class="compromisso-card recolhivel">
      <div class="card-resumo-linha">
        <button type="button" class="card-resumo" data-expandir-comp="${c.id}" aria-expanded="false">
          <span class="card-nome">${escaparHTML(c.titulo)}</span>
        </button>
        <div class="card-meta">
          <span class="categoria card-grupo">${escaparHTML(c.categoria || "Outro")}</span>
          <span class="card-data">${escaparHTML(formatarDataBR(c.data || dataHojeISO()))}${c.horario ? " · " + escaparHTML(c.horario) : ""}</span>
          <span class="card-seta" aria-hidden="true">▾</span>
          <button type="button" class="btn-abrir" data-expandir-comp="${c.id}" aria-expanded="false">Abrir</button>
        </div>
      </div>
      <div class="card-detalhes" hidden>
        <p><strong>Data:</strong> ${escaparHTML(formatarDataBR(c.data || dataHojeISO()))} ·
           <strong>Horário:</strong> ${escaparHTML(c.horario)} ·
           <strong>Grupo:</strong> ${escaparHTML(c.categoria || "Outro")}</p>
        <p><strong>Alarme:</strong> ${typeof rotuloAlarme === "function" ? rotuloAlarme(c.alarmeMinutos) : (c.alarmeMinutos ? c.alarmeMinutos + " minutos antes" : "sem aviso")}</p>
        ${c.descricao ? `<p><strong>Descrição:</strong> ${escaparHTML(c.descricao)}</p>` : ""}
        <div class="compromisso-acoes">
          <button type="button" data-edit-comp="${c.id}">Editar</button>
          <button type="button" data-delete-comp="${c.id}">Excluir</button>
        </div>
      </div>
    </article>`).join("")
    : "<p class='empty-state'>Nenhum compromisso criado ainda.</p>";
  lista.querySelectorAll("[data-expandir-comp]").forEach(b =>
    b.addEventListener("click", () => {
      if (typeof alternarAbrir === "function") alternarAbrir(b);
    }));
  lista.querySelectorAll("[data-edit-comp]").forEach(b =>
    b.addEventListener("click", () => abrirCompromisso(b.dataset.editComp)));
  lista.querySelectorAll("[data-delete-comp]").forEach(b =>
    b.addEventListener("click", () => excluirCompromisso(b.dataset.deleteComp)));
}
function abrirCompromisso(id) {
  const dialog = document.getElementById("dialogCompromisso");
  const form = document.getElementById("formCompromisso");
  form.reset();
  document.getElementById("compromissoId").value = id || "";
  document.getElementById("dialogCompromissoTitulo").textContent = id ? "Editar compromisso" : "Novo compromisso";
  document.getElementById("compromissoData").value = dataHojeISO();
  document.getElementById("compromissoHorario").value = "09:00";
  document.getElementById("compromissoAlarme").value = "30";
  if (id) {
    const c = carregarCompromissos().find(x => x.id === id);
    if (c) {
      document.getElementById("compromissoTitulo").value = c.titulo;
      document.getElementById("compromissoData").value = c.data || dataHojeISO();
      document.getElementById("compromissoHorario").value = c.horario || "09:00";
      document.getElementById("compromissoDescricao").value = c.descricao || "";
      document.getElementById("compromissoAlarme").value = c.alarmeMinutos ? String(c.alarmeMinutos) : "";
      const sel = document.getElementById("compromissoGrupo");
      if (![...sel.options].some(o => o.value === c.categoria) && typeof garantirGrupo === "function")
        garantirGrupo(c.categoria);
      sel.value = c.categoria || "Outro";
    }
  } else {
    const d = typeof dadosAtuais === "function" ? dadosAtuais() : null;
    if (d?.grupoSelecionado) document.getElementById("compromissoGrupo").value = d.grupoSelecionado;
    if (typeof restaurarRascunho === "function") restaurarRascunho("compromisso");
  }
  if (typeof atualizarCampoGrupoOutro === "function") atualizarCampoGrupoOutro("compromissoGrupo");
  dialog.showModal();
  if (window.expandirCampo) expandirCampo(document.getElementById("compromissoDescricao"));
}
function excluirCompromisso(id) {
  if (!confirm("Deseja excluir este compromisso?")) return;
  salvarCompromissos(carregarCompromissos().filter(c => c.id !== id));
  renderizarCompromissos();
  if (typeof renderizarCalendarioMensal === "function") renderizarCalendarioMensal();
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("novoCompromisso")?.addEventListener("click", () => abrirCompromisso());
  document.getElementById("formCompromisso")?.addEventListener("submit", e => {
    e.preventDefault();
    if (e.submitter?.value === "cancel") return; // cancelar nunca salva
    const compromissos = carregarCompromissos();
    const id = document.getElementById("compromissoId").value;
    const dados = {
      titulo: document.getElementById("compromissoTitulo").value.trim(),
      data: document.getElementById("compromissoData").value,
      horario: document.getElementById("compromissoHorario").value,
      descricao: document.getElementById("compromissoDescricao").value.trim(),
      alarmeMinutos: Number(document.getElementById("compromissoAlarme").value) || null,
      categoria: typeof resolverGrupo === "function"
        ? resolverGrupo("compromissoGrupo", "compromissoGrupoPersonalizado")
        : document.getElementById("compromissoGrupo").value
    };
    const agora = new Date().toISOString();
    if (!id) compromissos.push({
      id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      criadoEm: agora, atualizadoEm: agora, ...dados
    });
    else {
      const i = compromissos.findIndex(c => c.id === id);
      if (i >= 0) {
        const anterior = compromissos[i];
        const mudouAlarme = anterior.data !== dados.data || anterior.horario !== dados.horario ||
          Number(anterior.alarmeMinutos || 0) !== Number(dados.alarmeMinutos || 0);
        compromissos[i] = { ...anterior, ...dados, atualizadoEm: agora,
          ...(mudouAlarme ? { alarmeDisparadoPara: null } : {}) };
      }
    }
    salvarCompromissos(compromissos);
    if (typeof prepararAlarmeCompromisso === "function") prepararAlarmeCompromisso(dados);
    if (typeof limparRascunho === "function") limparRascunho("compromisso");
    document.getElementById("dialogCompromisso").close();
    renderizarCompromissos();
    if (typeof renderizarCalendarioMensal === "function") renderizarCalendarioMensal();
  });
  renderizarCompromissos();
});
