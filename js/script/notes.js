/* Conecta News 1.1 - Anotações com formulário próprio e campo expansível.
   27/12/2026 (ocorrências do Apóstolo): ao salvar, minimiza mostrando só
   título + data, com botão Abrir (Editar/Excluir dentro do detalhe);
   grupo "Outro" com nome próprio, como nas demais áreas.
   Mesma chave de dados: conectaNewsNotas. */
const notasKey = "conectaNewsNotas";
function carregarNotas() {
  let lista;
  try { lista = JSON.parse(localStorage.getItem(notasKey)) || []; }
  catch { localStorage.removeItem(notasKey); return []; }
  let mudou = false;
  lista.forEach(n => {
    if (!n.id) { n.id = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); mudou = true; }
    if (!n.criadoEm) { n.criadoEm = n.data || new Date().toISOString(); mudou = true; }
    if (!n.data) { n.data = String(n.criadoEm).slice(0, 10); mudou = true; }
    if (n.categoria === "Outros") { n.categoria = "Outro"; mudou = true; }
  });
  if (mudou) salvarNotas(lista);
  return lista;
}
function salvarNotas(n) {
  if (typeof gravarLocal === "function") gravarLocal(notasKey, n);
  else localStorage.setItem(notasKey, JSON.stringify(n));
}
function escaparNotaHTML(v) {
  return String(v || "").replace(/[&<>'"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
}
function formatarDataNota(n) {
  const iso = n.data || String(n.criadoEm || "").slice(0, 10);
  const p = iso.split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : "";
}
function renderizarNotas() {
  const lista = document.getElementById("listaNotas");
  if (!lista) return;
  // Guardadas pela data: mais recentes primeiro.
  const notas = carregarNotas().sort((a, b) =>
    String(b.criadoEm || b.data || "").localeCompare(String(a.criadoEm || a.data || "")));
  lista.innerHTML = notas.length ? notas.map(n => `
    <article class="nota-card recolhivel">
      <div class="card-resumo-linha">
        <button type="button" class="card-resumo" data-expandir-nota="${n.id}" aria-expanded="false">
          <span class="card-nome">${escaparNotaHTML(n.titulo)}</span>
        </button>
        <div class="card-meta">
          <span class="categoria card-grupo">${escaparNotaHTML(n.categoria || "Outro")}</span>
          <span class="card-data">${escaparNotaHTML(formatarDataNota(n))}</span>
          <span class="card-seta" aria-hidden="true">▾</span>
          <button type="button" class="btn-abrir" data-expandir-nota="${n.id}" aria-expanded="false">Abrir</button>
        </div>
      </div>
      <div class="card-detalhes" hidden>
        <p><strong>Grupo:</strong> ${escaparNotaHTML(n.categoria || "Outro")} ·
           <strong>Data:</strong> ${escaparNotaHTML(formatarDataNota(n))}</p>
        <p>${escaparNotaHTML(n.conteudo)}</p>
        <div class="nota-acoes">
          <button type="button" data-edit-nota="${n.id}">Editar</button>
          <button type="button" data-delete-nota="${n.id}">Excluir</button>
        </div>
      </div>
    </article>`).join("")
    : "<p class='empty-state'>Nenhuma nota criada ainda.</p>";
  lista.querySelectorAll("[data-expandir-nota]").forEach(b =>
    b.addEventListener("click", () => {
      if (typeof alternarAbrir === "function") alternarAbrir(b);
    }));
  lista.querySelectorAll("[data-edit-nota]").forEach(b =>
    b.addEventListener("click", () => abrirNota(b.dataset.editNota)));
  lista.querySelectorAll("[data-delete-nota]").forEach(b =>
    b.addEventListener("click", () => excluirNota(b.dataset.deleteNota)));
}
function abrirNota(id) {
  const dialog = document.getElementById("dialogNota"), form = document.getElementById("formNota");
  form.reset();
  document.getElementById("notaId").value = id || "";
  document.getElementById("dialogNotaTitulo").textContent = id ? "Editar anotação" : "Nova anotação";
  if (id) {
    const n = carregarNotas().find(x => x.id === id);
    if (n) {
      document.getElementById("notaTitulo").value = n.titulo;
      document.getElementById("notaConteudo").value = n.conteudo;
      const sel = document.getElementById("notaGrupo");
      if (![...sel.options].some(o => o.value === n.categoria) && typeof garantirGrupo === "function")
        garantirGrupo(n.categoria);
      sel.value = n.categoria || "Outro";
    }
  } else {
    const d = typeof dadosAtuais === "function" ? dadosAtuais() : null;
    if (d?.grupoSelecionado) document.getElementById("notaGrupo").value = d.grupoSelecionado;
    if (typeof restaurarRascunho === "function") restaurarRascunho("nota");
  }
  if (typeof atualizarCampoGrupoOutro === "function") atualizarCampoGrupoOutro("notaGrupo");
  dialog.showModal();
  if (window.expandirCampo) expandirCampo(document.getElementById("notaConteudo"));
}
function excluirNota(id) {
  if (!confirm("Deseja excluir esta anotação?")) return;
  salvarNotas(carregarNotas().filter(n => n.id !== id));
  renderizarNotas();
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("novaNota")?.addEventListener("click", () => abrirNota());
  document.getElementById("formNota")?.addEventListener("submit", e => {
    e.preventDefault();
    if (e.submitter?.value === "cancel") return; // cancelar nunca salva
    const notas = carregarNotas(), id = document.getElementById("notaId").value;
    const agora = new Date().toISOString();
    const dados = {
      titulo: document.getElementById("notaTitulo").value.trim(),
      conteudo: document.getElementById("notaConteudo").value.trim(),
      categoria: typeof resolverGrupo === "function"
        ? resolverGrupo("notaGrupo", "notaGrupoPersonalizado")
        : document.getElementById("notaGrupo").value
    };
    if (!id) notas.push({
      id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      criadoEm: agora, atualizadoEm: agora, data: agora.slice(0, 10), ...dados
    });
    else {
      const i = notas.findIndex(n => n.id === id);
      if (i >= 0) notas[i] = { ...notas[i], ...dados, atualizadoEm: agora };
    }
    salvarNotas(notas);
    if (typeof limparRascunho === "function") limparRascunho("nota");
    document.getElementById("dialogNota").close();
    renderizarNotas();
  });
  renderizarNotas();
});
