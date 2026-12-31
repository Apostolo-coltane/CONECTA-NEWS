# Contador anônimo de acessos e cliques — Conecta News

Aprovado pelo Apóstolo em 31/12/2026. Objetivo: saber se a divulgação
está alcançando pessoas (aberturas, cliques em "Quero ser fundador" e
instalações informadas pelo navegador), contando **apenas totais
agregados**, sem nome, telefone, e-mail, localização, identificador de
pessoa ou conteúdo da agenda/contatos/anotações.

## Serviço escolhido: Abacus

- Endereço: `https://abacus.jasoncameron.dev`
- Documentação: `https://abacus.jsn.cam`
- Gratuito, sem cadastro, sem chave de API e sem cookies.
- Contadores identificados por **namespace + chave**, criados na
  primeira contagem (`/hit`) e lidos sem alterar (`/get`).
- CORS liberado e SSL; limite de 30 requisições por IP a cada
  10 segundos (o aplicativo faz no máximo 2 por evento).
- Chaves expiram após 6 meses sem acesso; cada acesso renova o prazo.

Por que não o CountAPI (`countapi.mileshilliard.com`): também é
gratuito e sem cadastro, mas usa uma chave única global e expõe um
endpoint público `/set` — qualquer pessoa que conheça a chave pode
zerar ou alterar o total. No Abacus, alterar/apagar exige chave de
administrador (criada só pelo endpoint `/create`, que não usamos), e o
namespace separa as nossas chaves das de outros projetos.

## O que é contado

Namespace: `conecta-news-cristo-reina-momsoe`

| Evento | Total geral | Total do dia |
| --- | --- | --- |
| Abertura do aplicativo (1 por sessão) | `aberturas-total` | `aberturas-AAAA-MM-DD` |
| Clique em "Quero ser fundador" | `cliques-fundador-total` | `cliques-fundador-AAAA-MM-DD` |
| Instalação informada pelo navegador | `instalacoes-total` | `instalacoes-AAAA-MM-DD` |

- A data diária usa o fuso **America/Sao_Paulo**.
- Abertura conta uma vez por sessão do navegador (recarregar a mesma
  aba não conta de novo; fechar e reabrir conta).
- Clique de quem já é fundador ("Ver meu registro de fundador") não
  conta.
- Instalação só conta no evento `appinstalled` (principalmente
  Chrome/Edge no Android e no computador). Instalar pela tela inicial
  no iPhone não gera esse evento e, portanto, não é contado.
- A requisição leva apenas namespace, nome do evento e data. Sem
  cookies, sem referrer e sem nenhum dado do usuário. Como em
  qualquer acesso à internet, o serviço recebe o endereço IP da
  conexão para responder e aplicar o limite de requisições.
- Falha do contador nunca trava o aplicativo: envio assíncrono, sem
  espera na interface, sem nova tentativa e com erro ignorado.

## Como Mimo lê os números

Ler **sempre** com `/get` (nunca com `/hit`, que incrementa):

```
https://abacus.jasoncameron.dev/get/conecta-news-cristo-reina-momsoe/aberturas-total
https://abacus.jasoncameron.dev/get/conecta-news-cristo-reina-momsoe/aberturas-2026-12-31
https://abacus.jasoncameron.dev/get/conecta-news-cristo-reina-momsoe/cliques-fundador-total
https://abacus.jasoncameron.dev/get/conecta-news-cristo-reina-momsoe/cliques-fundador-2026-12-31
https://abacus.jasoncameron.dev/get/conecta-news-cristo-reina-momsoe/instalacoes-total
https://abacus.jasoncameron.dev/get/conecta-news-cristo-reina-momsoe/instalacoes-2026-12-31
```

Resposta: `{"value": N}`. HTTP 404 significa chave ainda não criada,
ou seja, **zero** naquele evento/dia. Erro de rede, 429 (limite de
requisições) ou 5xx significa "não foi possível medir agora", não zero.
Ao ler muitos dias de uma vez, espaçar as leituras para respeitar o
limite de 30 requisições por IP a cada 10 segundos.

## Não contar os testes do dono

Abrir o aplicativo **uma vez** com `?me=1` no fim do endereço:

```
https://apostolo-coltane.github.io/CONECTA-NEWS/?me=1
```

Fica gravado naquele aparelho/navegador e os eventos deixam de ser
contados ali. Repetir em cada aparelho/navegador de teste. Para voltar
a contar naquele aparelho, abrir uma vez com `?me=0`.

## Limitações (leitura honesta dos números)

- São **totais de eventos**, não pessoas: a mesma pessoa abrindo em
  dias ou aparelhos diferentes conta mais de uma vez. Não há como
  saber visitantes únicos sem identificar pessoas — e não queremos.
- Clique no link de divulgação não é medido aqui; medimos a abertura
  do aplicativo. Quem clica e não abre (sem internet, desistiu) não
  aparece. Instalação no iPhone também não aparece (ver acima).
- As chaves são públicas para quem ler o código: qualquer pessoa que
  conheça namespace e chave pode ler os totais e, em tese, inflar a
  contagem chamando `/hit`. É um termômetro de divulgação, não uma
  auditoria. Quando houver servidor próprio, migrar a contagem para
  ele e aposentar estas chaves.
- Serviço gratuito de terceiros pode sair do ar; nesse caso o
  aplicativo segue normal e só a contagem pausa.
- Redes compartilhadas (mesmo IP para muita gente) podem esbarrar no
  limite de requisições e subcontar em momentos de pico.
