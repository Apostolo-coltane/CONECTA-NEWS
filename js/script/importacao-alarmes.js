/* Conecta News 1.1 - Importação da agenda telefônica e alarme de
   compromissos (29/12/2026).
   Importação: Contact Picker API (o usuário escolhe os contatos no
   aparelho) com alternativa de arquivo .vcf. Nada sai do aparelho:
   os contatos importados ficam só no armazenamento local do app.
   Alarme: tempos conforme a especificação (mínimo 1 minuto, máximo
   3 horas antes). Verificação periódica com o app aberto; notificação
   do navegador quando permitida e aviso visível dentro do app sempre.
   Limite honesto de PWA: com o app totalmente fechado, o navegador
   pode não avisar — isso está escrito na interface. */

/* ---------- Funções puras (testáveis) ---------- */
function normalizarTelefoneImportacao(v) {
  let d = String(v || "").replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  return d;
}
function normalizarNomeImportacao(v) {
  return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s+/g, " ").trim();
}
/* Separa importáveis de duplicados/sem dados, comparando telefone e
   nome com os existentes e dentro do próprio lote. */
function separarImportacaoContatos(candidatos, existentes) {
  const telefones = new Set((existentes || []).map(c => normalizarTelefoneImportacao(c.telefone)).filter(Boolean));
  const nomes = new Set((existentes || []).map(c => normalizarNomeImportacao(c.nome)).filter(Boolean));
  const importar = [], duplicados = [], semDados = [];
  (candidatos || []).forEach(c => {
    const nome = String(c?.nome || "").trim();
    const telefone = String(c?.telefone || "").trim();
    if (!nome || !telefone) { semDados.push(c); return; }
    const tel = normalizarTelefoneImportacao(telefone);
    const nom = normalizarNomeImportacao(nome);
    if ((tel && telefones.has(tel)) || nomes.has(nom)) { duplicados.push(c); return; }
    if (tel) telefones.add(tel);
    nomes.add(nom);
    importar.push({ nome, telefone, email: String(c.email || "").trim(),
      site: String(c.site || "").trim(), endereco: String(c.endereco || "").trim() });
  });
  return { importar, duplicados, semDados };
}
function decodificarValorVCF(v) {
  let s = String(v || "");
  if (/=\?[^?]+\?[QB]\?/i.test(s)) return s; // encoded-word raro: mantém
  if (/=[0-9A-Fa-f]{2}/.test(s)) {
    try {
      const bytes = [];
      for (let i = 0; i < s.length; i++) {
        if (s[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
          bytes.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2;
        } else bytes.push(s.charCodeAt(i) & 0xff);
      }
      s = new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    } catch { /* mantém o original */ }
  }
  return s.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
}
/* Lê cartões vCard (.vcf): FN/N, TEL, EMAIL, URL, ADR. */
function analisarVCF(texto) {
  const linhas = String(texto || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n")
    .replace(/\n[ \t]/g, "").split("\n");
  const contatos = [];
  let atual = null;
  linhas.forEach(linha => {
    const i = linha.indexOf(":");
    if (i < 0) return;
    const chave = linha.slice(0, i).split(";")[0].trim().toUpperCase();
    const valor = linha.slice(i + 1).trim();
    if (chave === "BEGIN" && valor.toUpperCase() === "VCARD") { atual = {}; return; }
    if (chave === "END" && valor.toUpperCase() === "VCARD") {
      if (atual) contatos.push(atual);
      atual = null; return;
    }
    if (!atual) return;
    if (chave === "FN" && !atual.nome) atual.nome = decodificarValorVCF(valor);
    else if (chave === "N" && !atual.nome) {
      const p = valor.split(";").map(decodificarValorVCF);
      atual.nome = [p[1], p[0]].filter(Boolean).join(" ").trim();
    }
    else if (chave === "TEL" && !atual.telefone)
      atual.telefone = decodificarValorVCF(valor.replace(/^tel:/i, ""));
    else if (chave === "EMAIL" && !atual.email) atual.email = decodificarValorVCF(valor);
    else if (chave === "URL" && !atual.site) atual.site = decodificarValorVCF(valor);
    else if (chave === "ADR" && !atual.endereco)
      atual.endereco = valor.split(";").map(decodificarValorVCF).filter(Boolean).join(", ");
  });
  return contatos;
}
function rotuloAlarme(minutos) {
  const m = Number(minutos);
  if (!m || Number.isNaN(m)) return "sem aviso";
  if (m === 1) return "1 minuto antes";
  if (m < 60) return `${m} minutos antes`;
  if (m === 60) return "1 hora antes";
  return `${m / 60} horas antes`;
}
function instanteCompromisso(c) {
  if (!c?.data || !c?.horario) return null;
  const [a, mes, d] = String(c.data).split("-").map(Number);
  const [h, min] = String(c.horario).split(":").map(Number);
  if ([a, mes, d, h, min].some(Number.isNaN)) return null;
  return new Date(a, mes - 1, d, h, min);
}
function instanteAlarme(c) {
  const inicio = instanteCompromisso(c);
  const m = Number(c?.alarmeMinutos);
  if (!inicio || !m) return null;
  return new Date(inicio.getTime() - m * 60000);
}
/* Dispara quando chega a hora do aviso e ainda faz sentido avisar:
   até 60 minutos depois do início (app reaberto atrasado, ex.: estava
   fechado na hora do aviso — ocorrência 30/12/2026). Depois disso,
   não assusta o usuário com aviso velho. */
function deveDispararAlarme(c, agora = new Date()) {
  const aviso = instanteAlarme(c);
  const inicio = instanteCompromisso(c);
  if (!aviso || !inicio) return false;
  if (c.alarmeDisparadoPara === aviso.toISOString()) return false;
  return agora >= aviso && agora <= new Date(inicio.getTime() + 60 * 60000);
}
/* Próximo instante de aviso ainda por vir (para agendar a verificação
   na hora exata, sem depender só do intervalo periódico). */
function proximoInstanteAlarme(lista, agora = new Date()) {
  let proximo = null;
  (lista || []).forEach(c => {
    const aviso = instanteAlarme(c);
    if (!aviso || aviso <= agora) return;
    if (c.alarmeDisparadoPara === aviso.toISOString()) return;
    if (!proximo || aviso < proximo) proximo = aviso;
  });
  return proximo;
}
if (typeof globalThis !== "undefined") {
  globalThis.ConectaImportacaoAlarmes = {
    normalizarTelefoneImportacao, normalizarNomeImportacao,
    separarImportacaoContatos, analisarVCF, rotuloAlarme,
    instanteCompromisso, instanteAlarme, deveDispararAlarme,
    proximoInstanteAlarme
  };
}

/* ---------- Importação de contatos ---------- */
function pickerContatosSuportado() {
  return typeof navigator !== "undefined" && "contacts" in navigator &&
    typeof window !== "undefined" && "ContactsManager" in window;
}
function statusImportacao(msg) {
  const el = typeof document !== "undefined" && document.getElementById("statusImportacaoContatos");
  if (el) el.textContent = msg;
}
function gravarImportados(candidatos, origem) {
  if (typeof carregarContatos !== "function") return;
  const existentes = carregarContatos();
  const { importar, duplicados, semDados } = separarImportacaoContatos(candidatos, existentes);
  const agora = new Date().toISOString();
  importar.forEach(c => existentes.push({
    id: typeof novoId === "function" ? novoId("c") : "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    criadoEm: agora, atualizadoEm: agora, grupo: "Outro", ...c
  }));
  if (importar.length) salvarContatos(existentes);
  if (typeof renderizarContatos === "function") renderizarContatos();
  const partes = [`${importar.length} contato(s) importado(s) ${origem}, no grupo Outro (edite para mudar de grupo).`];
  if (duplicados.length) partes.push(`${duplicados.length} já existia(m) e não foi(ram) duplicado(s).`);
  if (semDados.length) partes.push(`${semDados.length} sem nome ou telefone foi(ram) ignorado(s).`);
  partes.push("Nada saiu do seu aparelho.");
  statusImportacao(partes.join(" "));
}
async function importarDoAparelho() {
  if (!pickerContatosSuportado()) {
    statusImportacao("Este aparelho/navegador não permite importar direto da agenda telefônica. " +
      "Use o botão \"Importar arquivo .vcf\": exporte os contatos no aplicativo de contatos do celular e escolha o arquivo aqui. Nada sai do seu aparelho.");
    return;
  }
  try {
    let props = ["name", "tel", "email", "address"];
    if (typeof navigator.contacts.getProperties === "function") {
      const suportadas = await navigator.contacts.getProperties();
      props = props.filter(p => suportadas.includes(p));
    }
    const escolhidos = await navigator.contacts.select(props, { multiple: true });
    if (!escolhidos?.length) { statusImportacao("Nenhum contato escolhido. Nada foi importado."); return; }
    const candidatos = escolhidos.map(c => ({
      nome: c.name?.[0] || "",
      telefone: c.tel?.[0] || "",
      email: c.email?.[0] || "",
      endereco: c.address?.[0]
        ? [...(c.address[0].addressLine || []), c.address[0].city, c.address[0].region,
           c.address[0].postalCode, c.address[0].country].filter(Boolean).join(", ")
        : ""
    }));
    gravarImportados(candidatos, "da agenda do aparelho");
  } catch (e) {
    if (e?.name === "AbortError") statusImportacao("Importação cancelada. Nada foi importado.");
    else statusImportacao("Não foi possível abrir a agenda do aparelho. Tente o arquivo .vcf. Nada saiu do seu aparelho.");
  }
}
async function importarArquivoVCF(arquivo) {
  if (!arquivo) return;
  try {
    const texto = await arquivo.text();
    const candidatos = analisarVCF(texto);
    if (!candidatos.length) {
      statusImportacao("Nenhum contato encontrado nesse arquivo. Confira se é um arquivo .vcf exportado da agenda.");
      return;
    }
    gravarImportados(candidatos, "do arquivo .vcf");
  } catch {
    statusImportacao("Não foi possível ler esse arquivo. Tente exportar os contatos de novo em .vcf.");
  }
}

/* ---------- Alarme de compromissos ---------- */
/* Som do alarme (ocorrência 30/12/2026: "o alarme não tocou").
   Causa provável: antes não havia som nenhum — só faixa visual,
   vibração curta e notificação (que depende de permissão); com o app
   fechado/minimizado o navegador congela a verificação de PWA.
   Agora há um alerta sonoro padrão, gerado no aparelho (sem arquivo),
   em volume alto, repetindo até o usuário tocar em "Entendi"
   (com trava de segurança de 5 minutos). O navegador só libera áudio
   depois de um toque do usuário: por isso o som é "destravado" em
   qualquer toque na tela e ao salvar compromisso com alarme. */
let contextoAudioAlarme = null;
let alarmeTocando = false;
let alarmeSomPendente = false;
let timerRepeticaoAlarme = null;
let timerParadaAlarme = null;
function somAlarmeAtivado() {
  try {
    if (typeof dadosAtuais === "function")
      return dadosAtuais().usuario.preferencias.alarmeSom !== false;
  } catch { /* segue ligado */ }
  return true;
}
function obterContextoAudio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!contextoAudioAlarme) contextoAudioAlarme = new AC();
  return contextoAudioAlarme;
}
function desbloquearAudioAlarme() {
  const ctx = obterContextoAudio();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  if (alarmeSomPendente && ctx.state === "running") iniciarSomAlarme();
}
/* Um ciclo do alerta: dois tons altos e claros (880 Hz e 1318 Hz),
   com compressor para não distorcer no volume máximo do aparelho. */
function tocarCicloAlarme(ctx) {
  const compressor = ctx.createDynamicsCompressor();
  compressor.connect(ctx.destination);
  [[880, 0], [1318, 0.42], [880, 0.84]].forEach(([freq, atraso]) => {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    const t = ctx.currentTime + atraso;
    osc.type = "sine";
    osc.frequency.value = freq;
    ganho.gain.setValueAtTime(0.0001, t);
    ganho.gain.exponentialRampToValueAtTime(0.95, t + 0.03);
    ganho.gain.setValueAtTime(0.95, t + 0.3);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(ganho).connect(compressor);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}
function iniciarSomAlarme(opcoes = {}) {
  if (alarmeTocando) return true;
  if (!somAlarmeAtivado() && !opcoes.forcar) return false;
  const ctx = obterContextoAudio();
  if (!ctx) return false;
  if (ctx.state !== "running") {
    // Sem toque do usuário ainda nesta abertura, o navegador segura o
    // áudio: fica pendente e toca no primeiro toque na tela.
    alarmeSomPendente = true;
    ctx.resume().then(() => { if (alarmeSomPendente) iniciarSomAlarme(opcoes); }).catch(() => {});
    return false;
  }
  alarmeSomPendente = false;
  alarmeTocando = true;
  const ciclo = () => {
    tocarCicloAlarme(ctx);
    if (typeof navigator !== "undefined" && navigator.vibrate)
      navigator.vibrate([300, 120, 300]);
  };
  ciclo();
  timerRepeticaoAlarme = setInterval(ciclo, 1600);
  // Trava de segurança: para sozinho após 5 minutos (ou no teste, antes).
  timerParadaAlarme = setTimeout(pararSomAlarme, opcoes.duracaoMaxMs || 5 * 60000);
  return true;
}
function pararSomAlarme() {
  alarmeTocando = false;
  alarmeSomPendente = false;
  if (timerRepeticaoAlarme) clearInterval(timerRepeticaoAlarme);
  if (timerParadaAlarme) clearTimeout(timerParadaAlarme);
  timerRepeticaoAlarme = timerParadaAlarme = null;
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(0);
}
/* Botão "Testar som do alarme" nas Configurações: 3 ciclos e para. */
function testarSomAlarme() {
  pararSomAlarme();
  desbloquearAudioAlarme();
  return iniciarSomAlarme({ forcar: true, duracaoMaxMs: 4800 });
}
function mostrarAvisoNoApp(titulo, texto) {
  const caixa = typeof document !== "undefined" && document.getElementById("avisoAlarme");
  if (!caixa) return;
  caixa.hidden = false;
  const lista = caixa.querySelector("[data-avisos-alarme]");
  if (lista) {
    const item = document.createElement("p");
    item.innerHTML = "";
    const forte = document.createElement("strong");
    forte.textContent = titulo;
    item.append(forte, document.createTextNode(" " + texto));
    lista.appendChild(item);
  }
}
async function notificarNavegador(titulo, texto, tag) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    const opcoes = { body: texto, tag, icon: "assets/icons/icon-192.png",
      badge: "assets/icons/icon-192.png", requireInteraction: true,
      renotify: true, silent: false, vibrate: [300, 120, 300, 120, 300] };
    if (reg?.showNotification) {
      await reg.showNotification(titulo, opcoes);
    } else {
      new Notification(titulo, opcoes);
    }
    return true;
  } catch { return false; }
}
/* Chamado ao salvar compromisso COM alarme: é o momento certo de pedir
   a permissão (nunca ao abrir o app). */
async function prepararAlarmeCompromisso(dados) {
  if (!Number(dados?.alarmeMinutos)) return;
  // Salvar é um gesto do usuário: destrava o áudio já, para o som
  // poder tocar na hora do aviso com o app aberto.
  desbloquearAudioAlarme();
  agendarProximaVerificacaoAlarme();
  if (typeof Notification === "undefined") {
    mostrarAvisoNoApp("⏰ Aviso dentro do app:",
      "este navegador não tem notificações; o aviso do compromisso aparecerá aqui dentro, com o app aberto.");
    return;
  }
  if (Notification.permission === "default") {
    try { await Notification.requestPermission(); } catch { /* segue no aviso interno */ }
  }
  if (Notification.permission === "denied") {
    mostrarAvisoNoApp("⏰ Notificações desligadas:",
      "o aviso do compromisso aparecerá aqui dentro do app. Para receber também fora dele, permita as notificações nas configurações do navegador/aplicativo.");
  }
  verificarAlarmes();
}
function verificarAlarmes(agora = new Date()) {
  if (typeof carregarCompromissos !== "function") return 0;
  const lista = carregarCompromissos();
  let disparados = 0, mudou = false;
  lista.forEach(c => {
    if (!deveDispararAlarme(c, agora)) return;
    const aviso = instanteAlarme(c);
    c.alarmeDisparadoPara = aviso.toISOString();
    mudou = true; disparados++;
    const quando = agora < instanteCompromisso(c)
      ? `começa às ${c.horario} (${rotuloAlarme(c.alarmeMinutos)}).`
      : `era às ${c.horario}.`;
    const titulo = `⏰ ${c.titulo}`;
    const texto = `Compromisso ${quando}`;
    mostrarAvisoNoApp(titulo, texto);
    notificarNavegador(titulo, texto, "conecta-alarme-" + c.id);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([300, 120, 300]);
  });
  if (mudou && typeof salvarCompromissos === "function") salvarCompromissos(lista);
  if (disparados) iniciarSomAlarme();
  agendarProximaVerificacaoAlarme();
  return disparados;
}
/* Agenda a verificação para a hora exata do próximo aviso (com o app
   aberto), em vez de depender só do intervalo periódico. */
let timerProximoAlarme = null;
function agendarProximaVerificacaoAlarme() {
  if (typeof carregarCompromissos !== "function" || typeof setTimeout === "undefined") return;
  if (timerProximoAlarme) clearTimeout(timerProximoAlarme);
  const proximo = proximoInstanteAlarme(carregarCompromissos());
  if (!proximo) return;
  const espera = Math.min(proximo.getTime() - Date.now(), 2147483647);
  timerProximoAlarme = setTimeout(() => verificarAlarmes(), Math.max(espera, 0));
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("importarContatosAparelho")
      ?.addEventListener("click", importarDoAparelho);
    const arquivo = document.getElementById("arquivoVCF");
    document.getElementById("importarContatosVCF")
      ?.addEventListener("click", () => arquivo?.click());
    arquivo?.addEventListener("change", () => {
      importarArquivoVCF(arquivo.files?.[0]);
      arquivo.value = "";
    });
    if (!pickerContatosSuportado()) {
      const dica = document.getElementById("dicaImportacaoContatos");
      if (dica) dica.textContent =
        "Neste aparelho/navegador a importação direta da agenda não está disponível; " +
        "use o arquivo .vcf exportado do aplicativo de contatos. Você escolhe o que importar e nada sai do seu aparelho.";
    }
    document.getElementById("fecharAvisoAlarme")?.addEventListener("click", () => {
      pararSomAlarme();
      const caixa = document.getElementById("avisoAlarme");
      if (caixa) {
        caixa.hidden = true;
        const lista = caixa.querySelector("[data-avisos-alarme]");
        if (lista) lista.innerHTML = "";
      }
    });
    // O navegador só libera o som após um toque: qualquer toque na
    // tela destrava o áudio para o alarme poder tocar depois.
    document.addEventListener("pointerdown", desbloquearAudioAlarme);
    document.addEventListener("keydown", desbloquearAudioAlarme);
    // Verificação periódica com o app aberto/instalado e ao voltar a ele,
    // mais a verificação agendada para a hora exata do próximo aviso.
    verificarAlarmes();
    setInterval(() => verificarAlarmes(), 10000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) verificarAlarmes(); });
    window.addEventListener("focus", () => verificarAlarmes());
  });
}
