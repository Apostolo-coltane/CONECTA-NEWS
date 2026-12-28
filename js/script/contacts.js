/* Conecta News 1.1 - Contatos. Correção 27/12/2026: id próprio por contato;
   Editar/Excluir agem pelo id (antes: indexOf em nova leitura retornava -1). */
const CONTATOS_KEY="conectaNewsContatos";
function novoId(prefixo){return prefixo+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function carregarContatos(){let lista;try{lista=JSON.parse(localStorage.getItem(CONTATOS_KEY))||[]}catch{return[]}
  let mudou=false;lista.forEach(c=>{if(!c.id){c.id=novoId("c");mudou=true}
    if(!c.criadoEm){c.criadoEm=new Date().toISOString();mudou=true}
    if(!c.atualizadoEm){c.atualizadoEm=c.criadoEm;mudou=true}});
  if(mudou)salvarContatos(lista);return lista}
function salvarContatos(c){localStorage.setItem(CONTATOS_KEY,JSON.stringify(c))}
function textoContato(v){return String(v||"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}
function renderizarContatos(){const lista=document.getElementById("listaContatos");if(!lista)return;
  const contatos=carregarContatos().sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
  lista.innerHTML=contatos.length?contatos.map(c=>`<article class="contact-card"><div><span class="categoria">${textoContato(c.grupo)}</span><h3>${textoContato(c.nome)}</h3><p>${textoContato(c.telefone)}</p>${c.email?`<p>${textoContato(c.email)}</p>`:""}${c.endereco?`<p>${textoContato(c.endereco)}</p>`:""}</div><div class="card-actions"><a href="tel:${encodeURIComponent(c.telefone)}">Ligar</a><button type="button" data-edit="${c.id}">Editar</button><button type="button" data-delete="${c.id}" class="danger">Excluir</button></div></article>`).join(""):"<p class='empty-state'>Nenhum contato cadastrado ainda.</p>";
  lista.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>abrirContato(b.dataset.edit)));
  lista.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>excluirContato(b.dataset.delete)))}
function abrirContato(id){const dialog=document.getElementById("dialogContato"),form=document.getElementById("formContato");
  form.reset();document.getElementById("contatoIndex").value=id||"";
  document.getElementById("dialogContatoTitulo").textContent=id?"Editar contato":"Novo contato";
  if(id){const c=carregarContatos().find(x=>x.id===id);if(c){
    document.getElementById("contatoNome").value=c.nome;
    document.getElementById("contatoTelefone").value=c.telefone;
    document.getElementById("contatoEmail").value=c.email||"";
    document.getElementById("contatoSite").value=c.site||"";
    document.getElementById("contatoEndereco").value=c.endereco||"";
    document.getElementById("contatoGrupo").value=c.grupo||"Outro"}}
  dialog.showModal();
  if(window.expandirCampo)expandirCampo(document.getElementById("contatoEndereco"))}
function excluirContato(id){if(!confirm("Deseja excluir este contato?"))return;
  salvarContatos(carregarContatos().filter(c=>c.id!==id));renderizarContatos()}
document.addEventListener("DOMContentLoaded",()=>{
  document.getElementById("novoContato")?.addEventListener("click",()=>abrirContato());
  document.getElementById("formContato")?.addEventListener("submit",e=>{e.preventDefault();
    const contatos=carregarContatos(),id=document.getElementById("contatoIndex").value;
    const dados={nome:document.getElementById("contatoNome").value.trim(),
      telefone:document.getElementById("contatoTelefone").value.trim(),
      email:document.getElementById("contatoEmail").value.trim(),
      site:document.getElementById("contatoSite").value.trim(),
      endereco:document.getElementById("contatoEndereco").value.trim(),
      grupo:document.getElementById("contatoGrupo").value};
    if(!id){const agora=new Date().toISOString();
      contatos.push({id:novoId("c"),criadoEm:agora,atualizadoEm:agora,...dados})}
    else{const i=contatos.findIndex(c=>c.id===id);
      if(i>=0)contatos[i]={...contatos[i],...dados,atualizadoEm:new Date().toISOString()}}
    salvarContatos(contatos);document.getElementById("dialogContato").close();renderizarContatos()});
  renderizarContatos()});
