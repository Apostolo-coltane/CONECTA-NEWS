/* Conecta News 1.1 - Agenda com formulário próprio e campo de descrição
   expansível (antes: caixinhas prompt). Mesma chave: conectaNewsCompromissos. */
const compromissosKey="conectaNewsCompromissos";
function carregarCompromissos(){let lista;try{lista=JSON.parse(localStorage.getItem(compromissosKey))||[]}catch{localStorage.removeItem(compromissosKey);return[]}
  let mudou=false;lista.forEach(c=>{if(!c.id){c.id="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);mudou=true}});
  if(mudou)salvarCompromissos(lista);return lista}
function salvarCompromissos(c){localStorage.setItem(compromissosKey,JSON.stringify(c))}
function dataHojeISO(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function escaparHTML(v){return String(v||"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}
function renderizarCompromissos(){const lista=document.getElementById("listaCompromissos");if(!lista)return;
  const compromissos=carregarCompromissos().sort((a,b)=>`${a.data||"9999-99-99"} ${a.horario||""}`.localeCompare(`${b.data||"9999-99-99"} ${b.horario||""}`));
  lista.innerHTML=compromissos.length?compromissos.map(c=>`<article class="compromisso-card"><h3>${escaparHTML(c.titulo)}</h3><p><strong>Data:</strong> ${escaparHTML(c.data||dataHojeISO())} · <strong>Horário:</strong> ${escaparHTML(c.horario)}</p>${c.descricao?`<p>${escaparHTML(c.descricao)}</p>`:""}<span class="categoria">${escaparHTML(c.categoria)}</span><div class="compromisso-acoes"><button type="button" data-edit-comp="${c.id}">Editar</button><button type="button" data-delete-comp="${c.id}">Excluir</button></div></article>`).join(""):"<p class='empty-state'>Nenhum compromisso criado ainda.</p>";
  lista.querySelectorAll("[data-edit-comp]").forEach(b=>b.addEventListener("click",()=>abrirCompromisso(b.dataset.editComp)));
  lista.querySelectorAll("[data-delete-comp]").forEach(b=>b.addEventListener("click",()=>excluirCompromisso(b.dataset.deleteComp)))}
function abrirCompromisso(id){const dialog=document.getElementById("dialogCompromisso"),form=document.getElementById("formCompromisso");
  form.reset();document.getElementById("compromissoId").value=id||"";
  document.getElementById("dialogCompromissoTitulo").textContent=id?"Editar compromisso":"Novo compromisso";
  document.getElementById("compromissoData").value=dataHojeISO();
  document.getElementById("compromissoHorario").value="09:00";
  if(id){const c=carregarCompromissos().find(x=>x.id===id);if(c){
    document.getElementById("compromissoTitulo").value=c.titulo;
    document.getElementById("compromissoData").value=c.data||dataHojeISO();
    document.getElementById("compromissoHorario").value=c.horario||"09:00";
    document.getElementById("compromissoDescricao").value=c.descricao||"";
    document.getElementById("compromissoGrupo").value=c.categoria||"Outro"}}
  dialog.showModal();
  if(window.expandirCampo)expandirCampo(document.getElementById("compromissoDescricao"))}
function excluirCompromisso(id){if(!confirm("Deseja excluir este compromisso?"))return;
  salvarCompromissos(carregarCompromissos().filter(c=>c.id!==id));renderizarCompromissos();
  if(typeof renderizarCalendarioMensal==="function")renderizarCalendarioMensal()}
document.addEventListener("DOMContentLoaded",()=>{
  document.getElementById("novoCompromisso")?.addEventListener("click",()=>abrirCompromisso());
  document.getElementById("formCompromisso")?.addEventListener("submit",e=>{e.preventDefault();
    const compromissos=carregarCompromissos(),id=document.getElementById("compromissoId").value;
    const dados={titulo:document.getElementById("compromissoTitulo").value.trim(),
      data:document.getElementById("compromissoData").value,
      horario:document.getElementById("compromissoHorario").value,
      descricao:document.getElementById("compromissoDescricao").value.trim(),
      categoria:document.getElementById("compromissoGrupo").value};
    if(!id)compromissos.push({id:"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,8),...dados});
    else{const i=compromissos.findIndex(c=>c.id===id);if(i>=0)compromissos[i]={...compromissos[i],...dados}}
    salvarCompromissos(compromissos);document.getElementById("dialogCompromisso").close();
    renderizarCompromissos();
    if(typeof renderizarCalendarioMensal==="function")renderizarCalendarioMensal()});
  renderizarCompromissos()});
