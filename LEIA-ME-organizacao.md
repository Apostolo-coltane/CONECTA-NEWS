# Conecta News 1.1 — base organizada (27/12/2026)

Autorização do Apóstolo: "Pode copiar e organizar a 1.1."
Determinação dele: "quando o usuário escreva, haja expansão do local onde está escrevendo".

## O que foi feito
- Estrutura de pastas que o código espera: index.html, css/style/, js/script/, json/, assets/icons/, assets/splash/. Originais intactos em ~/workspace/user/files/.
- .bak, sw-22706526.js e icon-512.cdr guardados em _reserva/ (fora da base publicada). Documentos .MD em docs/.
- Ícones gerados da logo oficial: icon-512.jpg (logo da abertura), icon-512.png, icon-192.png, favicon.png, splash.png.
- Manifest atualizado: nome "Conecta News — Agenda Virtual Inteligente", cor #0a5d9b.
- data.json com os 7 grupos da especificação (não sobrescreve mais com os 4 antigos).
- Bug de Contatos corrigido: id próprio + criadoEm/atualizadoEm, migração automática de contatos antigos.
- Campos de escrita expansíveis (js/script/autogrow.js): todo textarea cresce com o texto até 320px, depois rolagem interna.
- Anotações e Agenda ganharam formulário próprio (antes caixinhas prompt), com campo de texto expansível, id próprio e confirmação ao excluir. Mesmas chaves de dados — nada se perde.
- Service worker cache v6 incluindo autogrow.js e icon-512.jpg.

## Testado localmente (servidor + jsdom)
Abertura, navegação, criar/editar/excluir contato certo, nota e compromisso salvos,
expansão 60px -> 180px -> teto 320px com rolagem. Todos os arquivos HTTP 200.

## Ainda não feito (próximas fases do relatório)
Calendário alinhado/navegação, alarme na agenda, grupos personalizados/filtro,
backup exportar/importar, tema Espiritual, painel Notícias do Dia.
Nada publicado no GitHub ainda.

## Ocorrências 27/12/2026 (noite) — aplicadas
- Cancelar de verdade: X e botão Cancelar viraram type=button (antes
  submetiam o formulário method=dialog e o salvamento rodava); fecham
  sem salvar, sem exigir preenchimento e apagando o rascunho. Esc idem.
- Anotações salvam minimizadas (título + data, botão Abrir).
- Grupo "Outro" com nome próprio em Contatos, Anotações e Agenda.
- Compromisso/anotação guardados pela data, data visível junto ao título.
- Calendário: compromisso recolhido só com botão Abrir; Editar/Excluir
  dentro do detalhe aberto (vale também Agenda/Anotações/Contatos).
- Cache do service worker v10. Teste jsdom: 38 verificações, todas ok.
