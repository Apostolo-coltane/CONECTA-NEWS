/* ==========================================
   Conecta News 1.1 - Service Worker
   Instalação PWA, cache offline e atualização
   ========================================== */

const CACHE_NAME = "conecta-news-cache-v20";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./json/data.json",
  "./css/style/style.css",
  "./js/script/autogrow.js",
  "./js/script/script.js",
  "./js/script/config.js",
  "./js/script/contacts.js",
  "./js/script/notes.js",
  "./js/script/agenda.js",
  "./js/script/calendar.js",
  "./js/script/importacao-alarmes.js",
  "./js/script/contador-anonimo.js",
  "./js/script/cadastro-fundador.js",
  "./assets/icons/icon-512.jpg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/favicon.png",
  "./assets/icons/logo-emblema.png",
  "./assets/splash/splash.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(
        APP_SHELL.map(url => cache.add(url).catch(error => {
          console.warn("Não foi possível adicionar ao cache:", url, error);
        }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const requestURL = new URL(event.request.url);
  if (requestURL.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", responseClone));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) return cachedResponse;

      return fetch(event.request).then(response => {
        if (!response || response.status !== 200) return response;

        const responseClone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        return response;
      });
    })
  );
});

/* ---------- Alarme com o aplicativo fechado (30/12/2026) ----------
   O service worker não lê o localStorage: a página espelha a agenda
   de alarmes no IndexedDB a cada salvamento. Ao acordar — Periodic
   Background Sync (Chromium, app instalado; o navegador decide o
   ritmo, em geral 12h ou mais), Background Sync (conexão voltou) ou
   mensagem da página — ele confere os compromissos guardados e
   notifica os vencidos dentro da janela de 60 min após o início,
   sem repetir o mesmo aviso. Sem servidor, não há garantia de
   hora exata com o app fechado; o caminho completo (Web Push) está
   documentado em docs/05_-_ALARME_FECHADO_E_PUSH_FUTURO.MD, e o
   manipulador de "push" abaixo já fica pronto para esse dia. */
const ALARME_DB_NOME = "conecta-news-alarme";
const ALARME_DB_STORE = "alarmes";
function abrirBancoAlarmesSW() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(ALARME_DB_NOME, 1);
    pedido.onupgradeneeded = () => {
      if (!pedido.result.objectStoreNames.contains(ALARME_DB_STORE))
        pedido.result.createObjectStore(ALARME_DB_STORE, { keyPath: "id" });
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}
function transacaoAlarmesSW(db, modo, operacao) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ALARME_DB_STORE, modo);
    const pedido = operacao(tx.objectStore(ALARME_DB_STORE));
    tx.oncomplete = () => resolve(pedido?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
function deveNotificarSW(entrada, agora = new Date()) {
  if (!entrada?.avisoISO || !entrada?.inicioISO) return false;
  if (entrada.disparadoPara === entrada.avisoISO) return false;
  if (entrada.notificadoPara === entrada.avisoISO) return false;
  const limite = new Date(new Date(entrada.inicioISO).getTime() + 60 * 60000);
  return agora >= new Date(entrada.avisoISO) && agora <= limite;
}
async function verificarAlarmesSW(agora = new Date()) {
  let db;
  try {
    db = await abrirBancoAlarmesSW();
    const entradas = await transacaoAlarmesSW(db, "readonly", s => s.getAll()) || [];
    let notificadas = 0;
    for (const e of entradas) {
      if (!deveNotificarSW(e, agora)) continue;
      const comecou = agora >= new Date(e.inicioISO);
      await self.registration.showNotification(`⏰ ${e.titulo}`, {
        body: comecou ? `Compromisso era às ${e.horario}.`
          : `Compromisso começa às ${e.horario}.`,
        tag: e.tag || ("conecta-alarme-" + e.id),
        icon: "assets/icons/icon-192.png", badge: "assets/icons/icon-192.png",
        requireInteraction: true, renotify: true, silent: false,
        vibrate: [300, 120, 300, 120, 300], data: { url: "./index.html" }
      });
      e.notificadoPara = e.avisoISO;
      await transacaoAlarmesSW(db, "readwrite", s => s.put(e));
      notificadas++;
    }
    return notificadas;
  } catch { return 0; }
  finally { db?.close?.(); }
}
async function gravarAlarmesSW(entradas) {
  let db;
  try {
    db = await abrirBancoAlarmesSW();
    const anteriores = await transacaoAlarmesSW(db, "readonly", s => s.getAll()) || [];
    const notificados = new Map(anteriores
      .filter(e => e.notificadoPara).map(e => [e.id + "|" + e.avisoISO, e.notificadoPara]));
    const completas = (entradas || []).map(e => ({
      ...e, notificadoPara: e.notificadoPara ||
        notificados.get(e.id + "|" + e.avisoISO) || null
    }));
    await transacaoAlarmesSW(db, "readwrite", s => {
      s.clear(); completas.forEach(e => s.put(e));
    });
  } catch { /* sem IndexedDB, o aviso fica para a reabertura */ }
  finally { db?.close?.(); }
}
self.addEventListener("periodicsync", event => {
  if (event.tag === "conecta-alarme-periodico")
    event.waitUntil(verificarAlarmesSW());
});
self.addEventListener("sync", event => {
  if (event.tag === "conecta-alarme-verificar")
    event.waitUntil(verificarAlarmesSW());
});
self.addEventListener("message", event => {
  if (event.data?.tipo === "sincronizar-alarmes")
    event.waitUntil(gravarAlarmesSW(event.data.alarmes).then(() => verificarAlarmesSW()));
});
/* Toque na notificação: abre/traz o aplicativo; ao abrir, a página
   confere os alarmes e o som alto toca (aviso atrasado). */
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url || "./index.html", self.location.href).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientes => {
      const aberta = clientes.find(c => c.url.startsWith(self.registration.scope));
      if (aberta) return aberta.focus();
      return self.clients.openWindow(destino);
    })
  );
});
/* Pronto para o futuro servidor de Web Push: quando existir backend
   com chaves VAPID e assinatura do usuário, a mensagem empurrada na
   hora do aviso cai aqui e vira notificação mesmo com o app fechado. */
self.addEventListener("push", event => {
  let dados = {};
  try { dados = event.data?.json() || {}; }
  catch { dados = { corpo: event.data?.text() || "" }; }
  event.waitUntil(self.registration.showNotification(
    dados.titulo || "⏰ Conecta News", {
      body: dados.corpo || "Você tem um compromisso.",
      tag: dados.tag || "conecta-alarme-push",
      icon: "assets/icons/icon-192.png", badge: "assets/icons/icon-192.png",
      requireInteraction: true, silent: false,
      vibrate: [300, 120, 300, 120, 300],
      data: { url: dados.url || "./index.html" }
    }));
});
