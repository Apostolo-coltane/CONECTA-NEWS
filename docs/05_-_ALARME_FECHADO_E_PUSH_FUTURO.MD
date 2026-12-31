# Alarme com o aplicativo fechado — o que existe e o caminho futuro

Registro de 30/12/2026, a partir da pergunta do Apóstolo: "Existe a
possibilidade de fazer o aplicativo fechado tocar o alarme do
compromisso? Se houver pode implementar."

## Resposta curta

Sem servidor, nenhum navegador promete tocar o alarme na hora exata
com o aplicativo totalmente fechado. Implementamos o máximo que o
aparelho permite, com a interface dizendo a verdade em cada aparelho
(Configurações → "Alarme com o aplicativo fechado").

## O que foi implementado (sem servidor)

1. **Som alto com o aplicativo aberto** — alerta sonoro padrão,
   repetindo até tocar em "Entendi" (já existia).
2. **Aviso atrasado ao reabrir** — janela de 60 minutos após o
   início; o aviso aparece e o som toca (já existia).
3. **Espelho no IndexedDB** — o service worker não lê o
   localStorage; a agenda de alarmes é copiada para o IndexedDB a
   cada salvamento (criar, editar, excluir, disparar).
4. **Periodic Background Sync** — em Chromium com o aplicativo
   instalado, o navegador pode acordar o service worker de tempos
   em tempos (em geral a cada 12 horas ou mais; ele decide conforme
   o uso) para conferir compromissos vencidos e notificar. Não é
   relógio: não acorda na hora do aviso.
5. **Background Sync (uma vez)** — confere quando a conexão volta.
6. **Notification Triggers** (`showTrigger`/`TimestampTrigger`) —
   agendaria a notificação para a hora exata no próprio aparelho,
   mas o Chrome encerrou o desenvolvimento e nunca lançou; só
   existe atrás de flag experimental. O código detecta suporte e,
   se um aparelho suportar, agenda e cancela agendamentos velhos.
7. **Toque na notificação** abre/traz o aplicativo, que confere os
   alarmes e toca o som.

## Limites por aparelho

- **Android/Chrome instalado**: itens 1–5 e 7; hora exata fechado,
  não.
- **iPhone/Safari**: sem Periodic Sync e sem Triggers; valem o som
  com o aplicativo aberto, a notificação permitida com ele em uso
  e o aviso atrasado ao reabrir.
- **Firefox**: sem Periodic Sync; idem acima.
- Notificação exige permissão da pessoa; som de notificação é o do
  sistema, não o alerta alto do aplicativo (que só toca aberto).

## Caminho futuro completo: servidor + Web Push

Para o aviso chegar na hora com o aplicativo fechado, o desenho é:

1. Backend do ecossistema (Portal CRM/servidor) com chaves **VAPID**
   e tabela de assinaturas de push por usuário/aparelho.
2. No aplicativo, após consentimento claro, `pushManager.subscribe`
   e envio da assinatura ao servidor (LGPD: finalidade, retenção e
   exclusão documentadas; compromisso é dado pessoal).
3. Ao salvar compromisso com alarme, o aplicativo envia ao servidor
   apenas o necessário (instante do aviso e texto da notificação),
   ou o servidor lê da conta sincronizada — decisão de privacidade
   do Apóstolo.
4. Um agendador no servidor acorda na hora do aviso e empurra a
   mensagem; o service worker já tem o manipulador de `push`
   pronto e mostra a notificação.
5. iPhone: push só com o aplicativo instalado na tela inicial
   (iOS 16.4+) e ativação por gesto da pessoa.
6. Custos e operação: servidor sempre ligado, monitoramento de
   assinaturas vencidas e fila de reenvio.

Nada disso foi implementado agora: exige backend, consentimento e
decisão do Apóstolo sobre quais dados saem do aparelho.
