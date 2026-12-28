/* Conecta News 1.1 - Anotações com formulário próprio e campo expansível
   (antes: caixinhas prompt). Mesma chave de dados: conectaNewsNotas. */
const notasKey="conectaNewsNotas";
function carregarNotas(){let lista;try{lista=JSON.parse(localStorage.getItem(notasKey))||[]}catch{localStorage.removeItem(notasKey);return[]}
  let mudou=false;lista.forEach(n=>{if(!n.id){n.id="n"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);mudou=true}});
  if(mudou)salvarNotas(lista);return lista}
function salvarNotas(n){localStorage.setItem(notasKey,JSON.stringify(n))}
function escaparNotaHTML(v){return String(v||"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}
function renderizarNotas(){const lista=document.getElementById("listaNotas");if(!lista)return;
  const notas=carregarNotas();
  lista.innerHTML=notas.length?notas.map(n=>`<article class="nota-card"><h3>${escaparNotaHTML(n.titulo)}</h3><p>${escaparNotaHTML(n.conteudo)}</p><span class="categoria">${escaparNotaHTML(n.categoria)}</span><div class="nota-acoes"><button type="button" data-edit-nota="${n.id}">Editar</button><button type="button" data-delete-nota="${n.id}">Excluir</button></div></article>`).join(""):"<p class='empty-state'>Nenhuma nota criada ainda.</p>";
  lista.querySelectorAll("[data-edit-nota]").forEach(b=>b.addEventListener("click",()=>abrirNota(b.dataset.editNota)));
  lista.querySelectorAll("[data-delete-nota]").forEach(b=>b.addEventListener("click",()=>excluirNota(b.dataset.deleteNota)))}
function abrirNota(id){const dialog=document.getElementById("dialogNota"),form=document.getElementById("formNota");
  form.reset();document.getElementById("notaId").value=id||"";
  document.getElementById("dialogNotaTitulo").textContent=id?"Editar anotação":"Nova anotação";
  if(id){const n=carregarNotas().find(x=>x.id===id);if(n){
    document.getElementById("notaTitulo").value=n.titulo;
    document.getElementById("notaConteudo").value=n.conteudo;
    document.getElementById("notaGrupo").value=n.categoria||"Outro"}}
  dialog.showModal();
  if(window.expandirCampo)expandirCampo(document.getElementById("notaConteudo"))}
function excluirNota(id){if(!confirm("Deseja excluir esta anotação?"))return;
  salvarNotas(carregarNotas().filter(n=>n.id!==id));renderizarNotas()}
document.addEventListener("DOMContentLoaded",()=>{
  document.getElementById("novaNota")?.addEventListener("click",()=>abrirNota());
  document.getElementById("formNota")?.addEventListener("submit",e=>{e.preventDefault();
    const notas=carregarNotas(),id=document.getElementById("notaId").value;
    const dados={titulo:document.getElementById("notaTitulo").value.trim(),
      conteudo:document.getElementById("notaConteudo").value.trim(),
      categoria:document.getElementById("notaGrupo").value};
    if(!id)notas.push({id:"n"+Date.now().toString(36)+Math.random().toString(36).slice(2,8),...dados});
    else{const i=notas.findIndex(n=>n.id===id);if(i>=0)notas[i]={...notas[i],...dados}}
    salvarNotas(notas);document.getElementById("dialogNota").close();renderizarNotas()});
  renderizarNotas()});
