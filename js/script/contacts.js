/* Conecta News 1.1 - Contatos.
   Correções: id próprio (Editar/Excluir acertam o contato clicado);
   27/12/2026: contato salvo fica recolhido (só o nome, expande ao tocar)
   e grupo "Outro" permite salvar grupo com definição própria. */
const CONTATOS_KEY = "conectaNewsContatos";
function novoId(prefixo) { return prefixo + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function carregarContatos() {
  let lista;
  try { lista = JSON.parse(localStorage.getItem(CONTATOS_KEY)) || []; } catch { return []; }
  let mudou = false;
  lista.forEach(c => {
    if (!c.id) { c.id = novoId("c"); mudou = true; }
    if (!c.criadoEm) { c.criadoEm = new Date().toISOString(); mudou = true; }
    if (!c.atualizadoEm) { c.atualizadoEm = c.criadoEm; mudou = true; }
    if (c.grupo === "Outros") { c.grupo = "Outro"; mudou = true; }
  });
  if (mudou) salvarContatos(lista);
  return lista;
}
function salvarContatos(c) {
  if (typeof gravarLocal === "function") gravarLocal(CONTATOS_KEY, c);
  else localStorage.setItem(CONTATOS_KEY, JSON.stringify(c));
}
function textoContato(v) {
  return String(v || "").replace(/[&<>'"]/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
}
function alternarDetalhes(botao) {
  const detalhes = botao.closest(".recolhivel")?.querySelector(".card-detalhes");
  if (!detalhes) return;
  const abrir = detalhes.hidden;
  detalhes.hidden = !abrir;
  botao.setAttribute("aria-expanded", abrir ? "true" : "false");
  botao.classList.toggle("aberto", abrir);
}
function renderizarContatos() {
  const lista = document.getElementById("listaContatos");
  if (!lista) return;
  const contatos = carregarContatos().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  lista.innerHTML = contatos.length ? contatos.map(c => `
    <article class="contact-card recolhivel">
      <div class="card-resumo-linha">
        <button type="button" class="card-resumo" data-expandir="${c.id}" aria-expanded="false">
          <span class="card-nome">${textoContato(c.nome)}</span>
        </button>
        <div class="card-meta">
          <span class="categoria card-grupo">${textoContato(c.grupo || "Outro")}</span>
          <span class="card-seta" aria-hidden="true">▾</span>
          <button type="button" class="btn-abrir" data-expandir="${c.id}" aria-expanded="false">Abrir</button>
        </div>
      </div>
      <div class="card-detalhes" hidden>
        <p><strong>Grupo:</strong> ${textoContato(c.grupo || "Outro")}</p>
        <p><strong>Telefone:</strong> ${textoContato(c.telefone)}</p>
        ${c.email ? `<p><strong>E-mail:</strong> ${textoContato(c.email)}</p>` : ""}
        ${c.site ? `<p><strong>Site:</strong> ${textoContato(c.site)}</p>` : ""}
        ${c.endereco ? `<p><strong>Endereço:</strong> ${textoContato(c.endereco)}</p>` : ""}
        <div class="card-actions">
          <a href="tel:${encodeURIComponent(c.telefone)}">Ligar</a>
          <button type="button" data-edit="${c.id}">Editar</button>
          <button type="button" data-delete="${c.id}" class="danger">Excluir</button>
        </div>
      </div>
    </article>`).join("")
    : "<p class='empty-state'>Nenhum contato cadastrado ainda.</p>";
  lista.querySelectorAll("[data-expandir]").forEach(b =>
    b.addEventListener("click", () => {
      if (typeof alternarAbrir === "function") alternarAbrir(b);
      else alternarDetalhes(b);
    }));
  lista.querySelectorAll("[data-edit]").forEach(b =>
    b.addEventListener("click", () => abrirContato(b.dataset.edit)));
  lista.querySelectorAll("[data-delete]").forEach(b =>
    b.addEventListener("click", () => excluirContato(b.dataset.delete)));
}
function atualizarCampoGrupoPersonalizado() {
  if (typeof atualizarCampoGrupoOutro === "function") { atualizarCampoGrupoOutro("contatoGrupo"); return; }
  const sel = document.getElementById("contatoGrupo");
  const campo = document.getElementById("campoGrupoPersonalizado");
  if (sel && campo) campo.hidden = sel.value !== "Outro";
}
function abrirContato(id) {
  const dialog = document.getElementById("dialogContato");
  const form = document.getElementById("formContato");
  form.reset();
  document.getElementById("contatoIndex").value = id || "";
  document.getElementById("dialogContatoTitulo").textContent = id ? "Editar contato" : "Novo contato";
  if (id) {
    const c = carregarContatos().find(x => x.id === id);
    if (c) {
      document.getElementById("contatoNome").value = c.nome;
      document.getElementById("contatoTelefone").value = c.telefone;
      document.getElementById("contatoEmail").value = c.email || "";
      document.getElementById("contatoSite").value = c.site || "";
      document.getElementById("contatoEndereco").value = c.endereco || "";
      const sel = document.getElementById("contatoGrupo");
      if (![...sel.options].some(o => o.value === c.grupo) && typeof garantirGrupo === "function")
        garantirGrupo(c.grupo);
      sel.value = c.grupo || "Outro";
    }
  } else {
    const d = typeof dadosAtuais === "function" ? dadosAtuais() : null;
    if (d?.grupoSelecionado) document.getElementById("contatoGrupo").value = d.grupoSelecionado;
    if (typeof restaurarRascunho === "function") restaurarRascunho("contato");
  }
  atualizarCampoGrupoPersonalizado();
  dialog.showModal();
  if (window.expandirCampo) expandirCampo(document.getElementById("contatoEndereco"));
}
function excluirContato(id) {
  if (!confirm("Deseja excluir este contato?")) return;
  salvarContatos(carregarContatos().filter(c => c.id !== id));
  renderizarContatos();
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("novoContato")?.addEventListener("click", () => abrirContato());
  document.getElementById("contatoGrupo")?.addEventListener("change", atualizarCampoGrupoPersonalizado);
  document.getElementById("formContato")?.addEventListener("submit", e => {
    e.preventDefault();
    if (e.submitter?.value === "cancel") return; // cancelar nunca salva
    const contatos = carregarContatos();
    const id = document.getElementById("contatoIndex").value;
    const grupo = typeof resolverGrupo === "function"
      ? resolverGrupo("contatoGrupo", "contatoGrupoPersonalizado")
      : document.getElementById("contatoGrupo").value;
    const dados = {
      nome: document.getElementById("contatoNome").value.trim(),
      telefone: document.getElementById("contatoTelefone").value.trim(),
      email: document.getElementById("contatoEmail").value.trim(),
      site: document.getElementById("contatoSite").value.trim(),
      endereco: document.getElementById("contatoEndereco").value.trim(),
      grupo
    };
    if (!id) {
      const agora = new Date().toISOString();
      contatos.push({ id: novoId("c"), criadoEm: agora, atualizadoEm: agora, ...dados });
    } else {
      const i = contatos.findIndex(c => c.id === id);
      if (i >= 0) contatos[i] = { ...contatos[i], ...dados, atualizadoEm: new Date().toISOString() };
    }
    salvarContatos(contatos);
    if (typeof limparRascunho === "function") limparRascunho("contato");
    document.getElementById("dialogContato").close();
    renderizarContatos();
  });
  renderizarContatos();
});
