/* ==========================================
   Conecta News 1.0 - calendar.js
   Calendário mensal conectado à agenda
   ========================================== */

const calendarioKey = "conectaNewsCompromissos";

function carregarCompromissosCalendario() {
  try {
    const compromissosSalvos = localStorage.getItem(calendarioKey);
    return compromissosSalvos ? JSON.parse(compromissosSalvos) : [];
  } catch (error) {
    console.warn("Compromissos inválidos para o calendário.", error);
    return [];
  }
}

function criarDataLocal(dataISO) {
  if (!dataISO) return null;
  const partes = dataISO.split("-").map(Number);
  if (partes.length !== 3 || partes.some(Number.isNaN)) return null;
  return new Date(partes[0], partes[1] - 1, partes[2]);
}

function textoSeguro(valor) {
  return typeof escaparHTML === "function" ? escaparHTML(valor) : String(valor || "");
}

function renderizarCalendarioMensal(ano = new Date().getFullYear(), mes = new Date().getMonth()) {
  const calendarioMensal = document.getElementById("calendarioMensal");
  if (!calendarioMensal) return;

  calendarioMensal.innerHTML = "";
  const compromissos = carregarCompromissosCalendario();

  const nomeMes = new Date(ano, mes).toLocaleString("pt-BR", { month: "long" });
  const header = document.createElement("h3");
  header.textContent = `${nomeMes} ${ano}`;
  calendarioMensal.appendChild(header);

  const grid = document.createElement("div");
  grid.classList.add("grid-calendario");

  // Cabeçalho dos dias da semana e espaços até o dia 1 cair no dia certo.
  ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].forEach(nome => {
    const cab = document.createElement("div");
    cab.classList.add("dia-semana-calendario");
    cab.textContent = nome;
    grid.appendChild(cab);
  });
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  for (let i = 0; i < primeiroDiaSemana; i++) {
    const vazio = document.createElement("div");
    vazio.classList.add("dia-calendario-vazio");
    grid.appendChild(vazio);
  }
  const hoje = new Date();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  for (let dia = 1; dia <= diasNoMes; dia++) {
    const diaDiv = document.createElement("button");
    diaDiv.type = "button";
    diaDiv.classList.add("dia-calendario");
    diaDiv.textContent = dia;
    if (dia === hoje.getDate() && mes === hoje.getMonth() && ano === hoje.getFullYear())
      diaDiv.classList.add("dia-hoje");

    const compromissosDia = compromissos
      .map(compromisso => ({ ...compromisso }))
      .filter(comp => {
        const dataComp = criarDataLocal(comp.data);
        return dataComp && dataComp.getDate() === dia && dataComp.getMonth() === mes && dataComp.getFullYear() === ano;
      });

    if (compromissosDia.length > 0) {
      diaDiv.classList.add("dia-com-compromisso");
      diaDiv.title = `${compromissosDia.length} compromisso(s)`;
      diaDiv.addEventListener("click", () => mostrarDetalhesDia(dia, mes, ano, compromissosDia));
    }

    grid.appendChild(diaDiv);
  }

  calendarioMensal.appendChild(grid);
}

function mostrarDetalhesDia(dia, mes, ano, compromissosDia) {
  const calendarioMensal = document.getElementById("calendarioMensal");
  if (!calendarioMensal) return;

  calendarioMensal.innerHTML = "";

  const detalhesDiv = document.createElement("div");
  detalhesDiv.classList.add("detalhes-dia");
  const dataBR = `${String(dia).padStart(2, "0")}/${String(mes + 1).padStart(2, "0")}/${ano}`;
  detalhesDiv.innerHTML = `<h4>Compromissos em ${dataBR}</h4>`;

  // Recolhido: título + data e apenas o botão Abrir (ocorrência 27/12/2026).
  // Editar/Excluir ficam dentro do detalhe aberto.
  compromissosDia
    .sort((a, b) => (a.horario || "").localeCompare(b.horario || ""))
    .forEach(comp => {
      const compDiv = document.createElement("article");
      compDiv.classList.add("compromisso-card", "recolhivel");
      compDiv.innerHTML = `
        <div class="card-resumo-linha">
          <button type="button" class="card-resumo" data-abrir-cal aria-expanded="false">
            <span class="card-nome">${textoSeguro(comp.titulo)}</span>
          </button>
          <div class="card-meta">
            <span class="categoria card-grupo">${textoSeguro(comp.categoria === "Outros" ? "Outro" : (comp.categoria || "Outro"))}</span>
            <span class="card-data">${dataBR}${comp.horario ? " · " + textoSeguro(comp.horario) : ""}</span>
            <span class="card-seta" aria-hidden="true">▾</span>
            <button type="button" class="btn-abrir" data-abrir-cal aria-expanded="false">Abrir</button>
          </div>
        </div>
        <div class="card-detalhes" hidden>
          <p><strong>Data:</strong> ${dataBR} · <strong>Horário:</strong> ${textoSeguro(comp.horario)} ·
             <strong>Grupo:</strong> ${textoSeguro(comp.categoria === "Outros" ? "Outro" : (comp.categoria || "Outro"))}</p>
          <p><strong>Alarme:</strong> ${typeof rotuloAlarme === "function" ? rotuloAlarme(comp.alarmeMinutos) : (comp.alarmeMinutos ? comp.alarmeMinutos + " minutos antes" : "sem aviso")}</p>
          ${comp.descricao ? `<p><strong>Descrição:</strong> ${textoSeguro(comp.descricao)}</p>` : ""}
          <div class="compromisso-acoes">
            <button type="button" data-editar-cal="${textoSeguro(comp.id || "")}">Editar</button>
            <button type="button" data-excluir-cal="${textoSeguro(comp.id || "")}">Excluir</button>
          </div>
        </div>`;
      compDiv.querySelectorAll("[data-abrir-cal]").forEach(b =>
        b.addEventListener("click", () => {
          if (typeof alternarAbrir === "function") alternarAbrir(b);
        }));
      compDiv.querySelector("[data-editar-cal]")?.addEventListener("click", e =>
        editarCompromissoCalendario(e.currentTarget.dataset.editarCal));
      compDiv.querySelector("[data-excluir-cal]")?.addEventListener("click", e => {
        excluirCompromissoCalendario(e.currentTarget.dataset.excluirCal);
        renderizarCalendarioMensal(ano, mes);
      });
      detalhesDiv.appendChild(compDiv);
    });

  calendarioMensal.appendChild(detalhesDiv);

  const btnVoltar = document.createElement("button");
  btnVoltar.type = "button";
  btnVoltar.classList.add("btn-voltar-inicio");
  btnVoltar.textContent = "Voltar ao calendário";
  btnVoltar.addEventListener("click", () => renderizarCalendarioMensal(ano, mes));
  calendarioMensal.appendChild(btnVoltar);
}

function editarCompromissoCalendario(id) {
  if (id && typeof abrirCompromisso === "function") abrirCompromisso(id);
}

function excluirCompromissoCalendario(id) {
  if (id && typeof excluirCompromisso === "function") excluirCompromisso(id);
}

document.addEventListener("DOMContentLoaded", () => {
  renderizarCalendarioMensal();
});
