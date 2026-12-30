# Changelog — Sistema de Vendas Piaget

## 1.6.0-rc2.7.138 — 30/12/2026 (em produção)

Base: **RC2.7.137**.

### "Disponível para entregar" consistente em todo o sistema, não só no painel novo

Lucas: *"a parte de verdade mudou pouca coisa... até a informação lá continua errada, que tem um pedido que está pronto para entrega e lá está mostrando 0... a pessoa comprou 2 camisas do modelo antigo, que já está aqui, já até separei."*

A correção do RC2.7.137 só tinha sido aplicada no painel novo e dedicado ("Fardamento" na barra lateral). Mas a tela que o Lucas realmente usa para isso é a aba **Fardamento dentro de Pedidos** — a mesma que ele já tinha chamado de fraca antes — e essa tela tinha o mesmo bug, sem ter sido tocada.

**Causa raiz**: um pedido com estoque disponível fica com `statusAtendimento: reservado_estoque` (peça já separada fisicamente, só falta alguém marcar "pronto para retirada" manualmente no sistema). Esse status estava sendo tratado como "disponível" em só 1 de 5 lugares do código que fazem essa contagem — os outros 4 continuavam contando só `pronto_retirada` isolado, por isso a compra de 2 camisas que o Lucas já tinha separado aparecia como 0 em "Pronta para entrega".

- **Pedidos → aba Fardamento**: cartão renomeado de "Prontas para entrega" para **"Disponíveis para entrega"**, agora somando `reservado_estoque` + `pronto_retirada` (era aqui que mostrava 0).
- KPI geral da página Pedidos ("Prontos para entrega") corrigido da mesma forma.
- Clicar no cartão/filtro "Prontos para entrega" agora realmente traz esses pedidos na lista (antes o pedido ficava escondido em "Aguardando atendimento").
- Etiqueta de atendimento na lista de pedidos ganhou cor (verde = disponível, amarelo = em produção, azul = aguardando).
- Relatório em PDF de pedidos ajustado da mesma forma, para o filtro "Situação" bater com a tela.
- 10 casos novos testados num script Node standalone, cobrindo os 4 lugares corrigidos.

## 1.6.0-rc2.7.137 — 30/12/2026 (em produção)

Base: **RC2.7.136**.

### Painel de Fardamento: ajustes a partir do feedback do Lucas

Lucas, sobre o painel recém-lançado: *"não atualiza... quando eu abro fardamento, às vezes ele não abre o menu que eu quero, eu tenho que apertar de novo... uma mãe comprou um kit, 2 camisas do modelo antigo que tem em estoque, e não atualizou no dashboard que tem para pronta entrega... queria uns KPIs mais profissionais... até para servir como alerta, se eu já preciso fazer um novo pedido, se não, como que tá as vendas do dia."*

- **Bug real encontrado**: uma compra com estoque disponível fica com status `reservado_estoque` (a peça já está em mãos, só falta o staff marcar como "pronto para retirada" manualmente). O KPI antigo "Pronto para retirada" só contava esse segundo status, por isso o pedido da mãe não aparecia em lugar nenhum. Agora o KPI **"Disponível para entregar"** junta `reservado_estoque` + `pronto_retirada`.
- **Dados desatualizados**: o painel lia estoque/catálogo do cache de 5 minutos usado pelo resto do sistema. Agora força leitura fresca toda vez que é aberto.
- **Corrida entre páginas**: se o usuário navegasse para outra tela enquanto o painel ainda carregava, o resultado podia sobrescrever a tela errada — corrigido (só aplica se ainda estiver na tela de Fardamento).
- **Novo KPI "Vendas de fardamento hoje"**: quantidade de peças e valor total vendido no dia.
- **Alerta de estoque mínimo** virou um banner amarelo em destaque no topo (com botão direto para "Fazer pedido à fábrica"), em vez de só mais um número entre os KPIs.
- Tabela de pedidos pendentes agora diferencia visualmente: verde (disponível para entrega), amarelo (aguardando produção, dentro do prazo), vermelho (aguardando produção, 10+ dias).
- 19 casos testados num script Node standalone (13 anteriores + 6 novos para "disponível para entregar" e "vendas de hoje"). Não testado em navegador real ainda.

## 1.6.0-rc2.7.136 — 30/12/2026 (em produção)

Base: **RC2.7.135**.

### Painel dedicado de Fardamento (novo item de menu)

Lucas, depois de divulgar o link do fardamento: *"preciso que tu foque em fazer um painel para acompanhar essas fardas... um menu novo de fardas ali na esquerda... o que já foi pedido para a fábrica, como é que está o estoque, quantos pedidos a gente já teve de cada tamanho que não foram entregues ainda ou que nem foram para a fábrica... tem que ser tudo bem detalhado."*

Boa parte dessa lógica (estoque ideal, pedido à fábrica) já existia, mas só era acessível por modais escondidos dentro do Catálogo, sem nenhum item de menu dedicado.

- Novo item **"Fardamento"** na barra lateral (admin, gestão e secretaria — mesmos perfis que já viam "Fardas" e "Produtos").
- 4 indicadores no topo: peças pendentes de entrega, aguardando produção (com aviso quando há pedidos parados 10+ dias), já pedido à fábrica, e variações abaixo do estoque mínimo.
- Tabela por produto e variação (tamanho/cor): estoque físico, reservado, disponível, mínimo, pedidos de alunos ainda não entregues, quanto já está pedido à fábrica e a projeção do que falta.
- Lista de pedidos pendentes, mais antigos primeiro, com quantos dias cada um espera — clicável para mudar o status, igual já funcionava em "Fardas pendentes" do resumo.
- Pedidos à fábrica em aberto, com o mesmo botão de receber que já existia nos modais.
- Nenhuma regra de negócio nova: o painel só reaproveita (sem duplicar) as funções que já existiam em `27-fardamento-produtos.js` — algumas precisaram ser expostas para o arquivo novo poder chamá-las.
- 13 casos testados num script Node standalone (cálculo de dias de espera, filtros, somas e ordenação). Não testado em navegador real ainda.

## 1.6.0-rc2.7.135 — 30/12/2026

Base: **RC2.7.133**.

### Bloqueio de pedidos sem estoque: modelo antigo nunca encomenda, e toggle geral (server/_utils.js, handlers/fardamento-publico.js, 27-fardamento-produtos.js, 18-uniform-variants.js)

Lucas: *"os modelos antigos não podem ter novos pedidos; tem que ter a opção de bloquear pedidos para produtos sem estoque."* Hoje, em qualquer tela (link público, venda online e presencial da secretaria), um tamanho/cor sem estoque físico sempre aceitava o pedido mesmo assim, indo para "produção sob encomenda" — inclusive para a camisa legada e para qualquer produto já marcado "Modelo Antigo" no nome, que a fábrica não produz mais.

- No ponto único que valida estoque de todo pedido de fardamento (`normalizeSecretarySaleItems`, usado pelo link público, pela venda online e pela venda presencial), um produto **modelo antigo** (camisa legada ou nome contendo "Modelo Antigo") agora nunca aceita produção sob encomenda — só vende o que resta de estoque físico, e bloqueia (erro 409) assim que esse estoque acabar ou quando a quantidade pedida passa do que resta.
- Qualquer outro produto de fardamento ganhou o campo `permitirProducaoSemEstoque`, agora exposto como um toggle no editor do produto ("Aceita pedido sem estoque (produção sob encomenda)") — antes esse campo existia no banco mas nunca era lido em lugar nenhum, então a produção sob encomenda sempre acontecia de qualquer jeito. Com o toggle desligado, o mesmo bloqueio de modelo antigo passa a valer para aquele produto.
- Reforço visual: no link público (`fardamento.html`) e nas telas de venda da secretaria (online e presencial, `27-fardamento-produtos.js`, `18-uniform-variants.js`), um tamanho/cor bloqueado aparece desabilitado ("Esgotado"), e tentar confirmar mesmo assim mostra um aviso antes de chegar no servidor.
- A validação real está no servidor, não só na tela: mesmo pulando a interface, o pedido é rejeitado no backend.

### Breve explicação do modelo, visível para o responsável (27-fardamento-produtos.js, fardamento.html)

Lucas: *"carregar fotos modelo farda, breve explicação. Por exemplo, o que é a camisa infantil?"* O campo `descricao` do produto já existia no catálogo, mas estava sempre vazio e não dava para editar em lugar nenhum.

- Editor do produto (Catálogo → fardamento) ganhou um campo de texto "Breve explicação", que aparece no detalhe do produto na página pública de fardamento, abaixo do nome.

### Foto do modelo, visível para o responsável (handlers/upload-foto-fardamento.js, 27-fardamento-produtos.js, fardamento.html)

- Novo upload de foto no editor do produto (Catálogo → fardamento, admin/gestão/secretaria): sobe pelo servidor (Admin SDK do Storage, bucket já configurado no projeto, `vendaspiaget.firebasestorage.app`) — o cliente nunca escreve direto no Storage, então não foi preciso criar nem manter regras de segurança do Storage.
- A foto aparece como miniatura na grade de produtos e em tamanho maior no detalhe, na página pública de fardamento.
- Limite de 3 MB, aceita JPEG/PNG/WebP. Há um botão para remover a foto.
- **Não testado contra o Storage real** (esta sessão não tem credenciais de produção) — só revisão de código e `node --check`. Pedido que o Lucas confira o upload de verdade na prévia antes de confiar.

### Removida a opção "Vou pagar na secretaria" do link público de fardamento (fardamento.html)

Lucas notou que a tela de compra do link público tinha uma opção "Vou pagar na secretaria" que não fazia sentido: ela não chamava nenhuma API nem criava nenhum pedido — só mostrava uma mensagem estática pedindo para a família ir até a secretaria. Ou seja, a secretaria não ficava com **nenhum registro** do que a família queria comprar; para a escola, interessa que o link público só ofereça pagar online. Pagamento presencial já existe em um fluxo totalmente separado (venda da secretaria, feita pela equipe), que não tem nada a ver com este link.

- Removidos o botão "Vou pagar na secretaria", o passo `stepCompraSecretaria` e as funções `mostrarPagarSecretariaFarda`/`voltarParaCarrinho` de `fardamento.html`. A tela de compra agora só tem "Pagar agora online".
- Nenhum handler/API precisou mudar — essa opção nunca chamava o servidor.
- Verificado por grep que nenhuma referência ao fluxo removido restou no arquivo.

## 1.6.0-rc2.7.133 — 30/12/2026

Base: **RC2.7.132**.

### Disponibilidade de fardamento separada do status de pedido (fardamento.html)

Na página dos pais, antes de comprar, a tela de venda mostrava "já encomendado à fábrica" ou "sob encomenda" — linguagem de status de pedido que deveria aparecer só em "Acompanhar pedido". Na tela de venda, antes da compra, deveria mostrar só a disponibilidade da peça.

- **Tela de venda:** `variacaoBtnHtml` agora mostra apenas **"Disponível em estoque"** (quando há estoque físico) ou **"Prazo de entrega de 15 dias"** (quando não há), sem mencionar fábrica ou encomenda. Removida a computação server-side (agora morta) de `jaEncomendado` em `handlers/fardamento-publico.js` — fazia uma leitura extra em `pedidos_fabrica` a cada chamada de `listar_produtos` só para alimentar esse texto, que deixou de existir.
- **Acompanhar pedido:** já tinha "Em preparação", "Disponível para retirada" e "Entregue", mas não tinha "Enviado à fábrica" como etapa distinta — o status interno `statusAtendimento:'enviado_fabrica'` (que a secretaria já usa em "Alterar estado da farda") caía dentro de "Em preparação". Agora vira sua própria etapa, com rótulo "Enviado à fábrica" e cor própria. Os demais status internos (`reservado_estoque`, `aguardando_producao`, `em_producao`) continuam caindo em "Em preparação", exatamente como antes — sem regressão.
- Testado com script Node standalone: 9/9 casos (nova etapa "Enviado à fábrica" em Acompanhar pedido; sem regressão nos status que já caíam em "Em preparação"; texto de disponibilidade na tela de venda sem menção a fábrica ou encomenda).

## 1.6.0-rc2.7.132 — 30/12/2026

Base: **RC2.7.131**.

### Data "Gerada em" também corrigida em "Vendas"

O reteste do RC2.7.131 confirmou os 4 ajustes em "Cobranças", mas apontou que o mesmo problema da data sobrescrita pelo cancelamento ainda acontecia em "Vendas": a venda online cancelada do Armando (220622, R$ 52) aparecia com 23:33 (hora do cancelamento) em vez de 22:29 (hora da compra), tanto na linha do histórico quanto em "Detalhes da venda".

- Causa raiz: o fix do item 2 do RC2.7.131 só foi aplicado em `billingRowHtmlV162`/`openBillingDetailV162` (Cobranças) — as funções equivalentes de Vendas, `salesRowHtmlV162` e `openUnifiedSaleDetailV162`, continuavam usando `r.sortDate` diretamente, que numa cobrança avulsa sem venda resolvida é atualizado para `atualizadoEm` (sobrescrito pelo cancelamento).
- Criada função compartilhada `saleDisplayDateV1(r)` que prefere `sale.criadoEm`, depois `checkout.criadoEm`, depois `link.criadoEm`, e só por último `sortDate` — usada agora na lista e no detalhe de Vendas. Adicionada também a data "Cancelada em" (`checkout.descartadoEm`) no detalhe da venda quando a cobrança foi descartada, mesmo padrão já usado em Cobranças.
- A atualização automática de Vendas após cancelar não foi conferida neste reteste (exigiria cancelar outra cobrança) — sem evidência de problema, nenhuma mudança feita nesse ponto.
- Testado com script Node standalone: 4/4 casos (linha de cobrança descartada mostra a data de criação original; venda resolvida usa a data da própria venda; linha só com link usa a data do link; fallback para `sortDate` quando não há outro campo disponível).

## 1.6.0-rc2.7.131 — 30/12/2026

Base: **RC2.7.130**.

### 4 ajustes de acabamento no "Cancelar cobrança" (reteste do RC2.7.130)

O reteste do RC2.7.130 confirmou os 6+3 itens anteriores, mas encontrou 4 ajustes no recurso "Cancelar cobrança" (lançado no RC2.7.128). Como são todos detalhes da mesma funcionalidade, foram lançados juntos nesta release.

- **Rótulo correto para quem cancelou.** Quando a secretaria cancela uma cobrança pendente, o status interno `descartado_responsavel` é mantido (nenhuma outra tela/checagem que já depende desse valor foi alterada), mas o rótulo exibido agora olha para `descartadoPorPerfil` (já gravado pelo servidor): mostra **"Cancelada pela equipe"** quando foi a secretaria/admin/gestão, e só mostra "Descartada pelo responsável" quando foi a própria família. Corrigido também que em "Vendas" o status aparecia cru (sem tradução) — `saleStatusTextV162` agora usa `checkoutLabel` em vez de cair num `prettify` genérico.
- **"Gerada em" preservada.** A data de criação exibida (lista de Cobranças e modal de detalhe) agora vem sempre de `checkout.criadoEm`, em vez do `sortDate` (que é atualizado para a data da última movimentação, incluindo o cancelamento). Adicionado um campo separado **"Cancelada em"** mostrando `checkout.descartadoEm` quando a cobrança foi descartada.
- **Botões de "Sincronizar"/"Confirmar" escondidos após cancelar.** A detecção de cobrança cancelada no modal de detalhe (`openBillingDetailV162`) só considerava o status de uma venda já resolvida — uma cobrança descartada antes de virar venda nunca tem venda associada, então os botões "Sincronizar InfinitePay" e "Confirmar pagamento recebido" continuavam aparecendo. A detecção agora também considera `checkout.status` em `['descartado_responsavel','substituido_nova_cobranca']`.
- **"Vendas" atualiza sozinha.** Depois de cancelar uma cobrança (de qualquer tela), o cache de paginação de Vendas (`state.v221SalesPager`) é zerado, para que a próxima vez que a tela for aberta ela busque dados novos em vez de mostrar a lista antiga em cache — mesmo padrão já usado em `confirmRefundSaleV224`.
- **Pergunta sobre a InfinitePay (sem mudança de código):** cancelar pela nossa tela não chama a InfinitePay para invalidar o link — `checkoutUrlAtivo:false` é só uma flag interna. Se a família pagar o link antigo mesmo assim, o webhook da InfinitePay ainda chega e o servidor já detecta que a cobrança foi descartada e credita o valor na conta do aluno (em vez de criar pedido duplicado ou perder o pagamento) — status final `pago_descartado_creditado`.
- Testado com script Node standalone: 11/11 casos (rótulo por perfil de quem cancelou, preservação da data de criação original, detecção de cancelado sem venda resolvida, invalidação do cache de Vendas).

## 1.6.0-rc2.7.130 — 30/12/2026

Base: **RC2.7.129**.

### Item 7 do relato InfinitePay: cobrança do portal da família visível em "Vendas"

- Um pedido feito pelo responsável na página pública de fardamento ("Pagar agora online") só aparecia em **Cobranças** — não aparecia nem na tela de **Vendas** enquanto a cobrança estava pendente (não paga), mesmo sendo um compromisso real de compra que a secretaria poderia querer acompanhar.
- Causa raiz: `buildSalesRowsV162` (a função que monta as linhas da tela de Vendas) descartava qualquer cobrança pendente avulsa (`pagamentos_checkout` sem venda ou link ainda) cujo `criadoPorPerfil` não fosse um perfil da equipe (admin/gestão/secretaria). Isso escondia tanto as cobranças da página pública de fardamento quanto as da página pública do evento, ambas criadas com `criadoPorPerfil:'responsavel'`, mesmo representando dinheiro real em jogo. Verificado que essas são as únicas origens de cobranças avulsas com esse perfil no código — não há fluxo de autoatendimento trivial que geraria ruído ao remover o filtro.
- Removido esse filtro: agora toda cobrança avulsa pendente aparece em Vendas, independente de quem a criou, exatamente como já acontecia com links de venda online gerados pela secretaria. O rótulo da operação para essas cobranças do portal da família já usa "Compra pelo portal da família" (fix do item 8, RC2.7.129).
- Testado com script Node standalone: 7/7 casos, comparando o comportamento antigo e o novo (antigo: só a cobrança da secretaria aparece, a do portal da família fica escondida; novo: as duas aparecem; e uma cobrança já vinculada a uma venda ou link continua corretamente excluída da lista avulsa em ambos os casos, sem regressão).

## 1.6.0-rc2.7.129 — 30/12/2026

Base: **RC2.7.128**.

### Item 8 do relato InfinitePay: rótulo "Compra pelo portal da família"

- Um pedido feito pelo responsável na página pública de fardamento ("Pagar agora online") aparecia em Cobranças, Vendas e telas de detalhe com a operação **"Venda Online Secretaria"** — o mesmo rótulo usado quando a própria secretaria gera um link de venda online para a família pagar. Isso confundia quem de fato iniciou a compra.
- Causa raiz: o tipo de operação interno `venda_online_secretaria` é compartilhado pelos dois fluxos (venda online gerada pela secretaria e autoatendimento da página pública de fardamento), mas o checkout já guarda quem criou a cobrança (`criadoPorPerfil:'responsavel'` e `criadoPorId:'fardamento_publico'` para o autoatendimento) — essa informação simplesmente não era usada para escolher o rótulo exibido.
- `operationTitle` agora aceita um segundo parâmetro opcional com o checkout/venda/link de origem: quando a operação é `venda_online_secretaria` e o registro indica origem do portal da família, o rótulo exibido passa a ser **"Compra pelo portal da família"** em vez de "Venda Online Secretaria". Nenhum dado armazenado foi alterado — apenas o texto exibido — e a chamada sem o segundo parâmetro continua funcionando normalmente (mantém o rótulo genérico). Atualizados todos os pontos de exibição com contexto de checkout disponível: detalhe de cobrança, lista de cobranças, lista de vendas, cartões de pagamento da conta do aluno e o modal de "Confirmar pagamento recebido".
- Testado com script Node standalone: 6/6 casos (cobrança do portal da família mostra o novo rótulo; venda online gerada pela secretaria mantém o rótulo genérico; chamada sem contexto mantém compatibilidade; outro tipo de operação não é afetado; contexto `undefined` não gera erro; detecção funciona mesmo só com `criadoPorId` presente).

## 1.6.0-rc2.7.128 — 30/12/2026

Base: **RC2.7.127**.

### Item 9 do relato InfinitePay: cancelar cobrança pendente em "Cobranças > Detalhar"

- Em "Cobranças", ao abrir "Detalhar" de uma cobrança pendente (ainda não paga), só apareciam "Sincronizar InfinitePay" e "Confirmar pagamento recebido" — não havia nenhuma forma de cancelar a cobrança e invalidar o link, mesmo quando o responsável nunca pagou. Isso deixava uma cobrança de teste ou abandonada (ex.: "Pagar agora online" da página pública de fardamento) pendente para sempre, sem opção de encerrá-la pela tela.
- A tela de "Vendas" já tinha esse recurso pronto (`canDiscardPendingChargeV1`/`cancelPendingAccountChargeV1`, que chama `/api/gerenciar-venda-online` com `acao:'cancelar_cobranca'`, válido para qualquer tipo de cobrança pendente) — só não estava ligado em "Cobranças > Detalhar". Adicionado o botão "Cancelar cobrança" em `openBillingDetailV162`, reaproveitando exatamente essa mesma lógica. Também corrigido `cancelPendingAccountChargeV1` para atualizar a tela certa (Cobranças ou Vendas, conforme a tela em que foi acionado) depois de cancelar, em vez de sempre forçar a tela de Vendas.
- Testado com script Node standalone: 6/6 casos (cobrança pendente sem venda resolvida pode cancelar; venda já resolvida não mostra o botão; perfil não-staff não mostra; cobrança já cancelada não mostra de novo; sem objeto de checkout não mostra; status "preparando_link" também pode cancelar).

## 1.6.0-rc2.7.127 — 30/12/2026

Base: **RC2.7.126**.

### Item 6 (último) do novo reteste: indicador de carregamento na busca por matrícula

- A busca por matrícula pode levar cerca de 6 segundos, e o único indicador de carregamento era a troca do texto do botão ("Consultar" → "Consultando...", "Buscar" → "Buscando..."), fácil de não perceber, especialmente no celular.
- Durante a busca, o botão passa a mostrar um spinner girando (CSS puro) ao lado do texto de carregamento — usado tanto pelo botão "Consultar" da aba "Acompanhar pedido" quanto pelo botão "Buscar" da aba "Comprar". Ao terminar, o spinner é removido e o botão volta ao texto original.

## 1.6.0-rc2.7.126 — 30/12/2026

Base: **RC2.7.125**.

### Item 5 do novo reteste: espaçamento do "Valor total"

- O bloco `.valor-box` não tinha nenhum CSS próprio: o rótulo "Valor total" e o valor em si ficavam colados um no outro, e não havia distância visual até o campo "Seu nome" logo abaixo.
- Novo CSS para `.valor-box`: vira um cartão com fundo, borda e padding próprios, com `display:flex` e `justify-content:space-between` separando claramente o rótulo do valor, e margem (14px antes, 24px depois) dando distância tanto do carrinho acima quanto do campo "Seu nome" abaixo.

## 1.6.0-rc2.7.125 — 30/12/2026

Base: **RC2.7.124**.

### Item 4 do novo reteste: "Para qual aluno" em linha própria no celular

- No celular, o campo "Para qual aluno" ficava na mesma linha que "Qtd." e "Adicionar", dividindo o espaço disponível com eles — isso cortava o nome do aluno selecionado no `<select>`.
- Em telas de até 560px, o bloco de ações do produto (`.produto-actions`) passa a quebrar linha: "Para qual aluno" ocupa 100% da largura e fica sozinho na primeira linha; "Qtd." e "Adicionar" continuam juntos na linha seguinte.

## 1.6.0-rc2.7.124 — 30/12/2026

Base: **RC2.7.123**.

### Item 3 do novo reteste: colunas de tamanho no celular

- No celular (largura até 560px), os botões de tamanho apareciam um por linha, ocupando a tela toda — o texto do preço mais o aviso "sob encomenda"/"já encomendado à fábrica" deixava cada botão largo demais para o `flex-wrap` encaixar mais de um por linha.
- Em telas de até 560px, o grid de botões de tamanho passa a usar CSS grid (`repeat(auto-fit, minmax(100px, 1fr))`) em vez de `flex-wrap`: 2 colunas em telas bem estreitas (ex. iPhone SE, 320px) e 3 colunas em telas padrão ou maiores (ex. 375px, 414px, 430px), sem depender do tamanho do texto dentro de cada botão.

## 1.6.0-rc2.7.123 — 30/12/2026

Base: **RC2.7.122**.

### Item 2 do novo reteste: aviso e atalho ao adicionar ao carrinho

- Depois de clicar em "Adicionar" na página dos pais, não havia nenhum aviso de que a peça entrou no carrinho, e o carrinho fica mais abaixo na página (depois de todos os produtos) — no celular isso exigia rolar bastante para conferir.
- Novo toast fixo no topo da tela ("Adicionado ao carrinho ✓") aparece por cerca de 2,2 segundos toda vez que uma peça é adicionada, e some sozinho.
- Novo resumo fixo logo no topo da tela de compra mostra a contagem de peças e o total atual do carrinho (ex. "3 peças · R$ 200,00 · Ver carrinho →"), visível assim que há algo no carrinho. Clicar nele rola a página até o carrinho de verdade.

## 1.6.0-rc2.7.122 — 30/12/2026

Base: **RC2.7.121**.

### Correção urgente: botões de cor quebrados na página pública

- Apontado pelo reteste da página dos pais (`fardamento.html`) na RC2.7.121: os botões de cor (Branco/Azul) não funcionavam em nenhum produto com mais de uma cor (Sport Básica, Polo Signature, Camisa Infantil, Regata Infantil). Clicar na segunda cor não fazia nada — a primeira cor disponível continuava sempre selecionada.
- Causa: `corChipsHtml` (introduzida na RC2.7.117) montava o `onclick` com `JSON.stringify(c)`, que envolve o valor em aspas duplas — mas o atributo `onclick` já estava entre aspas duplas, cortando o HTML no meio (`onclick="selecionarCorProduto("`) e gerando `SyntaxError: Unexpected end of input` no navegador ao clicar.
- Correção: `corChipsHtml` agora monta o `onclick` com aspas simples para o valor da cor, escapando barra invertida e aspas simples do próprio valor, sem quebrar o atributo HTML.

## 1.6.0-rc2.7.121 — 30/12/2026

Base: **RC2.7.120**.

### Continuação do item 3: Revisão da venda online mostra quantidade × preço unitário

- Apontado pelo reteste ao vivo do usuário na RC2.7.120: a Revisão da venda online já lista nome, tipo, tamanho, cor e o total de cada peça, mas faltava a quantidade × preço unitário na linha (ex. "2 × R$ 79,00" na Polo Signature) — só aparecia o total da linha.
- Correção em `saleItemsReviewV163` (mesma função usada pela Revisão da venda online e pela Confirmação da venda presencial): agora mostra quantidade × preço unitário no início da linha de cada peça, igual ao formato que o "Detalhar" da venda presencial já usa ("1 × R$ 52,00").
- Programação de lanche fica de fora dessa mudança: sua quantidade não é uma relação simples de preço unitário × quantidade (o total soma várias entregas) e já mostra "N entrega(s)".

## 1.6.0-rc2.7.120 — 30/12/2026

Base: **RC2.7.119**.

### Ajuste pendente 3 do reteste de 29/12: revisão da venda online sem as peças

- Confirmado pelo reteste ao vivo do usuário na RC2.7.119: a tela de Revisão da venda online (passo 3 do assistente) ainda não listava as peças do carrinho, mostrando só os totais financeiros.
- A venda online e a presencial passam pelo mesmo assistente unificado, mas só o passo final (rotulado "Confirmação" na presencial e "Link" na online) listava as peças. No passo rotulado "Revisão" da venda online, essa listagem não acontecia.
- Correção mínima: o passo "Revisão" da venda online agora também lista cada peça (nome, tamanho, cor, quantidade e preço), usando a mesma função e o mesmo formato já usados pela Confirmação da venda presencial. O passo "Pagamento" da venda presencial não foi alterado.

## 1.6.0-rc2.7.119 — 29/12/2026

Base: **RC2.7.118**.

### Ajuste pendente 5 do reteste de 29/12: aviso de peça já encomendada

- Uma variação sem estoque mostrava "sem estoque · produção" na secretaria, ou "sob encomenda" na página pública, mesmo quando já havia pedido à fábrica pendente ou parcial cobrindo exatamente aquele produto, tamanho e cor.
- Nova correlação por produto + tamanho + cor contra os pedidos à fábrica em aberto (pendente ou parcial, com saldo restante). Quando bate, mostra "já encomendado à fábrica" em vez do aviso genérico.
- Cobre os três pontos de renderização: a camisa legada (portal dos pais e venda presencial/online), os produtos novos (venda presencial/online) e a página pública de fardamento (sem login).
- Sem previsão de chegada: o pedido à fábrica não guarda essa data hoje, então o aviso fica só com o texto, sem inventar uma data que o sistema ainda não tem.

## 1.6.0-rc2.7.118 — 29/12/2026

Base: **RC2.7.117**.

### Ajuste pendente 4 do reteste de 29/12: ordem da lista de produtos

- A melhoria de "modelos novos primeiro" da rodada anterior só mandava para o fim da lista o item legado único (`item_farda_camisa_padrao`), pelo id. Modelos novos com id próprio que a secretaria marcou como "Modelo Antigo" no nome (Short e Short-saia) ficavam fora dessa regra e continuavam misturados com os modelos novos.
- Nova função compartilhada considera "modelo antigo" tanto o item legado por id quanto qualquer item cujo nome contenha as palavras "Modelo Antigo" (sem distinção de acento ou maiúscula/minúscula). Aplicada nos dois lugares que já faziam esse tipo de ordenação: a grade de produtos da secretaria e a página pública de fardamento (sem login).
- Modelos novos continuam na frente, ordenados entre si como antes; todos os modelos antigos (incluindo os que têm id próprio) vão para o fim juntos, também ordenados entre si.

## 1.6.0-rc2.7.117 — 29/12/2026

Base: **RC2.7.116**.

### Ajuste pendente 2 do reteste de 29/12: página pública de fardamento - escolher cor antes do tamanho

- A página pública de fardamento (`fardamento.html`, sem login) já agrupava as variações em blocos etários (Infantil/Juvenil, Adulto, Baby Look), mas dentro de cada bloco misturava cor e tamanho no mesmo botão — até 26 botões soltos para um produto com 13 tamanhos e 2 cores, como a Camisa Sport Básica.
- Quando o produto tem mais de uma cor real (ex. Branco/Azul), a tela de detalhe agora mostra primeiro os botões de cor — igual ao padrão já usado na venda da secretaria — e só depois a grade de tamanhos agrupada por faixa etária, filtrada para a cor escolhida. Trocar de cor reconstrói a grade de tamanhos mantendo o agrupamento etário.
- Produtos com só 1 cor real (incluindo a camisa legada, que não tem cor real nenhuma — só o pseudo-campo gênero) continuam sem o passo extra, exatamente como antes.
- Vale para qualquer item de fardamento com mais de uma cor, não só a Sport Básica (ex. Polo Signature).

## 1.6.0-rc2.7.116 — 29/12/2026

Base: **RC2.7.115**.

### Ajuste pendente 1 do reteste de 29/12: Pedidos > Fardamento não atualiza após estorno

- A página Pedidos mantém um cache em memória das páginas já carregadas de `pedidos`/`pedidos_farda`/`pedidos_operacionais`. Navegar para outra tela e voltar reusava esse cache sem buscar de novo, a menos que o usuário clicasse em "Atualizar".
- As funções que processam cancelamento/estorno de uma venda já invalidavam o cache da página Vendas, mas nunca o da página Pedidos — por isso o pedido continuava aparecendo como pago/aguardando até atualizar manualmente, mesmo com o dado já correto no Firestore.
- Correção: as mesmas duas funções agora também invalidam o cache da página Pedidos. Na próxima vez que a página for aberta, ela busca os dados atualizados do zero.

## 1.6.0-rc2.7.115 — 29/12/2026

Base: **RC2.7.114**.

### Melhoria 7 (última) de interface do relatório de 29/12: separar "em produção" de "peças em pedidos à fábrica"

- O indicador "Em produção" da página Pedidos misturava dois conceitos diferentes sob o mesmo número: pedidos de alunos ainda não entregues (sem nenhum vínculo estrutural com um pedido à fábrica de verdade) e a quantidade de peças ainda não recebidas nos pedidos à fábrica reais (reposição de estoque independente, decidida pela secretaria). Confirmado lendo o código de criação e recebimento de pedidos à fábrica: o vínculo entre as duas coleções é só por chave de estoque (produto + tamanho + cor), nunca por pedido individual.
- Também descoberto que o card "Em produção" da grade base de indicadores é sobrescrito em tempo de execução pelo bloco de indicadores específicos por categoria — esse é o único lugar realmente visível hoje; só ele foi alterado.
- A categoria Fardamento na página Pedidos agora mostra dois cartões separados: "Aguardando produção" (pedidos de alunos, renomeado do antigo "Em produção") e "Peças em pedidos à fábrica" (novo — soma das peças ainda não recebidas entre os pedidos à fábrica em aberto).
- O novo cartão abre direto o modal de pedidos à fábrica em aberto já existente, em vez de tentar filtrar a lista de pedidos dos alunos, porque são dados de coleções diferentes.

## 1.6.0-rc2.7.114 — 29/12/2026

Base: **RC2.7.113**.

### Melhoria 6 de interface do relatório de 29/12: destacar peças pela turma do aluno

- Não existia campo de turma associado a um produto de fardamento, mas já existia exatamente esse padrão para itens do tipo evento (turmas elegíveis, com checkboxes tirados dos próprios alunos cadastrados). Reaproveitado o mesmo padrão para fardamento em vez de inventar um mecanismo novo.
- Editor do catálogo: produtos de fardamento agora mostram os mesmos checkboxes de turma. Nenhuma marcada = destacada para todas as turmas (igual ao evento).
- Grade de produtos da venda: quando o aluno da operação tem turma cadastrada e o produto de fardamento tem turmas configuradas que incluem a turma do aluno, o botão do produto ganha uma borda verde e um selo "Turma X". É só destaque visual — não bloqueia nem esconde nenhum produto; qualquer aluno continua podendo comprar qualquer peça.
- Escopo: só fardamento. Eventos continuam com seu próprio comportamento de turmas elegíveis inalterado (lá, restringe quem pode comprar — aqui, só destaca).

## 1.6.0-rc2.7.113 — 29/12/2026

Base: **RC2.7.112**.

### Melhoria 5 de interface do relatório de 29/12: avisar "já encomendado" quando houver pedido à fábrica pendente

- Descoberta durante a investigação: o fluxo de venda online antigo (V158) está morto — confirmado lendo a página "Vendas" realmente em uso, cujos dois botões ("Venda presencial" e "Venda online") chamam a mesma função para os dois canais. Isso quer dizer que a correção do seletor de produto feita na melhoria 4 (PR #69) nesse fluxo antigo também não tinha efeito prático — não causa problema, mas fica registrado aqui para não repetir essa suposição.
- Como os dois canais passam pelo mesmo seletor de produtos e pela mesma tela de escolha de tamanho/cor, o aviso precisou ser adicionado em um único lugar e já cobre os dois.
- Novo aviso (não bloqueante) no modal de escolha de tamanho/cor da farda: consulta os pedidos do aluno para aquele produto e mostra um alerta com tamanho, cor e status de qualquer pedido ainda pendente (aguardando produção, reservado em estoque ou pronto para retirada). Pedidos já entregues ou cancelados não contam.
- Escopo: só produtos novos de fardamento, igual ao resto deste arquivo — a camisa legada não entra no aviso.
- O aviso é só informativo; não impede a secretaria de adicionar o item mesmo assim (pode ser um segundo filho, ou reposição intencional).

## 1.6.0-rc2.7.112 — 29/12/2026

Base: **RC2.7.111**.

### Melhoria 4 de interface do relatório de 29/12: lista de produtos com os modelos novos primeiro

- Antes o modelo legado ("Camisa de farda") aparecia misturado por ordem alfabética entre os modelos novos, e às vezes até primeiro, só porque o nome começa com "C".
- A identificação do legado é estrutural, pelo id fixo (`item_farda_camisa_padrao`) — não existe campo "legado" no documento do catálogo. É o mesmo padrão já usado em outros arquivos do projeto.
- Ajustado o critério de desempate na grade de produtos da venda presencial e online unificada: o campo "ordem" configurado manualmente pela secretaria continua tendo prioridade máxima; só o desempate alfabético final agora põe o legado por último. Itens que não são fardamento não são afetados.
- Ajustada a ordem do seletor de produto no fluxo de venda online gerada pela secretaria, que antes listava o legado como primeira opção (e selecionada por padrão); agora os modelos novos vêm primeiro.
- Ajustada a ordem da lista de produtos da página pública de fardamento, que não tinha nenhuma ordenação e seguia a ordem arbitrária de leitura do Firestore; agora o legado sempre vai por último.
- Nenhuma mudança de dados — só ordem de exibição.

## 1.6.0-rc2.7.111 — 29/12/2026

Base: **RC2.7.110**.

### Melhoria 3 de interface do relatório de 29/12: mostrar tamanho e cor em todo lugar onde a peça aparece

- Antes só o nome do produto aparecia (ex. "Camisa Sport Básica R$ 52,00"), sem dar para conferir tamanho e cor antes de confirmar a venda ou gerar o link — o tamanho só aparecia depois, em "Detalhar".
- Investigação: mapeados todos os lugares onde um item de venda aparece na secretaria. O fluxo atualmente em uso é o unificado (venda presencial e online); fluxos mais antigos têm seus próprios renderizadores de vendas, mas estão todos sombreados (nunca executados) — confirmado lendo a cadeia completa de atribuições — e por isso não foram tocados.
- Adicionado o tamanho/cor da farda: no carrinho sendo montado, na revisão (antes de confirmar ou gerar o link, em ambos os canais) e na prévia do card do histórico de vendas — que antes mostrava só os nomes dos itens separados por "+". A tela de "Detalhar" já mostrava tamanho e modelo desde a correção 1.6 (RC2.7.108); isso não mudou.
- Nenhuma mudança na lógica de confirmação do item ou nos dados gravados — só a exibição.

## 1.6.0-rc2.7.110 — 29/12/2026

Base: **RC2.7.109**.

### Melhoria 2 de interface do relatório de 29/12: agrupar os tamanhos em blocos

- A grade de tamanhos dentro de cada cor (já separada pela melhoria 1) agora é subdividida em até três blocos com título: **Infantil / Juvenil** (tamanhos numéricos tipo idade, ex. 4, 8 anos), **Adulto** (P/M/G/GG/EXGG sem Baby Look) e **Baby Look** (tamanhos com "Baby Look" no próprio texto, usado pelos produtos novos). Blocos vazios não aparecem; se só sobrar um bloco, a grade continua lisa, sem título, como antes.
- A Camisa Modelo antigo não guarda "Baby Look" no tamanho — guarda no campo cor (feminino/masculino). O classificador cobre os dois esquemas, então o mesmo agrupamento funciona tanto para ela quanto para os produtos novos.
- Aplicado nos dois seletores da secretaria (venda presencial e venda online) e na página pública de fardamento, que lista tanto a camisa legada quanto produtos novos habilitados para compra pelos pais.
- Efeito colateral corrigido de graça: desde a correção 1.6 (RC2.7.108), "M Baby Look" aparecia todo maiúsculo ("M BABY LOOK") na normalização de exibição do tamanho. Agora preserva a capitalização correta ("M Baby Look"), sem alterar o comportamento já existente para idades e EXGG.

## 1.6.0-rc2.7.109 — 29/12/2026

Base: **RC2.7.108**.

### Melhoria 1 de interface do relatório de 29/12: escolha em etapas peça > cor > tamanho

- O seletor de tamanho dos produtos novos de fardamento mostrava todas as combinações de tamanho × cor como botões soltos na mesma grade — a Camisa Sport Básica (13 tamanhos × 2 cores) abria 26 botões e a Polo Signature 14, dificultando encontrar o tamanho certo.
- Agora, quando o produto tem mais de uma cor, aparecem chips de cor no topo (ex.: Branco | Azul) e, embaixo, só a grade de tamanhos daquela cor. Clicar num chip troca só a grade, sem fechar o modal nem perder a quantidade já digitada.
- Produtos sem cor ou com uma cor só continuam mostrando a grade de tamanhos direto, sem chips — nenhuma mudança de comportamento para eles.
- Aplicado nos dois lugares que usam esse seletor: venda presencial e venda online gerada pela secretaria. A lógica de confirmação do item (o que é gravado no carrinho) não mudou — só a forma de escolher o tamanho.

## 1.6.0-rc2.7.108 — 29/12/2026

Base: **RC2.7.107**.

### Correção 1.6 do teste de 29/12: detalhes de exibição

- **R$ com ponto em vez de vírgula**: em algumas telas (saldo do aluno, linhas da revisão da venda), valores apareciam como "R$ 52.00" em vez de "R$ 52,00", mesmo o cabeçalho mostrando certo. A causa não é um erro de digitação no código: `toLocaleString('pt-BR')` depende dos dados de localidade do navegador, que em alguns celulares vêm incompletos e fazem o separador decimal cair para ponto. A formatação de moeda (`fmt`/`brl`) agora é calculada na mão, sem depender do navegador, garantindo "R$ 1.234,56" sempre.
- **"Infinity disponível(is)"**: aparecia no seletor de Cantina e produtos do fluxo guiado antigo para produtos sem controle de estoque. Esse caminho já ficou inacessível desde a correção 1.1 (RC2.7.103); mesmo assim, corrigida por segurança a função compartilhada de status de estoque, que agora mostra "Sem controle de estoque" em vez do número.
- **Nomes de tamanho inconsistentes** ("4 Anos"/"8 anos"/"04 ANOS"/"4", "XGG" vs "EXGG"): por decisão combinada, padronizada só a **exibição** (nunca os dados salvos ou as chaves de estoque, que pedidos existentes já referenciam). Uma função única de normalização agora é usada em todo lugar que mostra o tamanho ao usuário: lista e detalhe de pedidos, pedidos dos pais, relatório de pedidos em PDF, catálogo de fardamento e página pública.
- **Pedido antigo lançado manualmente sem tamanho** (ex.: lançamentos retroativos da secretaria): aparecia para os pais como "Não informado · 2 un." sem contexto. Por decisão combinada, só o texto mudou — agora mostra "Tamanho não registrado (pedido lançado manualmente)". O formulário de lançamento da secretaria não foi alterado.

## 1.6.0-rc2.7.107 — 29/12/2026

Base: **RC2.7.106**.

### Correção 1.5 do teste de 29/12: carrinho da venda presencial ficava guardado

- O carrinho da venda presencial continuava guardado mesmo depois de fechar a janela no X: montar um carrinho, fechar e abrir "Venda presencial" de novo trazia de volta a peça e o valor da venda abandonada.
- Por decisão combinada: fechar a janela no X agora sempre descarta o carrinho, e abrir "Venda presencial" pelo botão do canal sempre começa do zero — em vez de perguntar "Continuar a venda anterior?".
- A recuperação de rascunho já existente (banner "Venda presencial em andamento" na tela Vendas) não foi removida — continua servindo como rede de segurança para um crash real do navegador, mas deixou de ser acionada automaticamente e em silêncio ao clicar no botão do canal.

## 1.6.0-rc2.7.106 — 29/12/2026

Base: **RC2.7.105**.

### Correção 1.4 do teste de 29/12: "Marcar entregue" aparecia em pedido sem peça

- O botão rápido "Marcar entregue" em Pedidos > Fardamento aparecia mesmo num pedido "Aguardando produção" com 0 unidade reservada — sem peça física separada para aquele pedido, ainda não é correto marcar como entregue. Agora só aparece quando o pedido já tem estoque reservado, nos dois lugares que o mostram (lista de Pedidos e o cartão de pedidos na conta do aluno).
- Fechada a mesma brecha no "Detalhar" → "Atualizar atendimento" → "Alterar estado": selecionar "Entregue" manualmente num pedido sem reserva agora é recusado com uma mensagem clara. Antes disso, o sistema marcava entregue sem nunca ter de fato baixado o físico, criando um descompasso silencioso entre o status gravado e o estoque real.
- Pedidos que chegam a ter estoque reservado (pela promoção automática quando um pedido à fábrica é recebido) continuam podendo ser marcados entregue normalmente, baixando físico, reserva e gravando o movimento — sem mudança nessa parte.

## 1.6.0-rc2.7.105 — 29/12/2026

Base: **RC2.7.104**.

### Correção 1.3 do teste de 29/12: página dos pais escondia os tamanhos adultos da Camisa Modelo antigo

- Na página pública de fardamento (aba Comprar), a Camisa Modelo antigo só mostrava os tamanhos infantis (4, 6, 8, 10, 12, 14). Os tamanhos adultos (P, M, G, GG, EXGG) e os grupos Adulto Feminino (Baby Look) e Adulto Masculino não apareciam, mesmo com estoque configurado.
- A causa estava em `handlers/fardamento-publico.js`: a função que monta as variações de cada produto só lia o campo de tamanhos infantis, nunca o de tamanhos adultos. Isso só afetava a camisa legada, já que é a única que usa esse campo separado — produtos novos usam só tamanho × cor.
- Como efeito colateral corrigido de graça: a lista de produtos já calculava a faixa de preço (ex.: "R$ 42,00 a R$ 47,00") quando as variações tinham preços diferentes, mas nunca mostrava porque as variações adultas mais caras nunca entravam na conta. Agora aparece certo, sem nenhuma mudança nessa parte.

## 1.6.0-rc2.7.104 — 29/12/2026

Base: **RC2.7.103**.

### Correção 1.2 do teste de 29/12: pedido de farda gravava a cor como "Masculino"

- Em **Pedidos > Fardamento**, a lista e o "Detalhar" mostravam "Masculino" para qualquer variação de produto novo que não fosse literalmente "feminino" — por exemplo, "M Baby Look · Azul" aparecia como "M Baby Look · Masculino". O campo em si sempre esteve certo (venda, Detalhar e página dos pais já mostravam "azul" certo); só o rótulo dessa tela aplicava a lógica antiga de gênero da camisa legada a qualquer produto.
- Agora só aplica "Masculino"/"Feminino / Baby Look" nos pedidos da camisa legada; para os produtos novos, mostra a cor como está gravada.

## 1.6.0-rc2.7.103 — 29/12/2026

Base: **RC2.7.102**.

### Correção 1.1 do teste de 29/12: "+ Iniciar venda" abria o fluxo antigo

- O botão **"+ Iniciar venda"** da Visão geral abria o assistente antigo da secretaria, que só lista a camisa de farda legada — as 10 peças novas de fardamento não apareciam. Agora ele abre a mesma "Nova venda presencial" que o botão da tela Vendas já usa corretamente, com as 11 peças certas.
- O código do assistente antigo não foi removido nesta rodada; só ficou sem nenhum botão que o chame (já estava com um caminho morto antes mesmo desta correção).

## 1.6.0-rc2.7.102 — 29/12/2026

Base: **RC2.7.101**.

### Alerta de estoque ideal agora é um modal ao entrar no sistema

- O alerta "peça mais N à fábrica" (RC2.7.101), que até aqui só aparecia dentro do editor de cada produto, agora também aparece sozinho, num modal, assim que você entra no sistema (login ou reabrir com sessão já ativa) — se houver alguma variação de fardamento abaixo do ideal.
- Fechar no X normal não grava nada: o aviso volta a aparecer na próxima entrada. Ele só some de vez quando você faz um pedido à fábrica suficiente (a projeção se recalcula sozinha) ou quando clica "Não avisar mais" naquela linha específica — e volta a avisar se a falta piorar depois disso.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.101.

## 1.6.0-rc2.7.101 — 29/12/2026

Base: **RC2.7.100**.

### Alerta de estoque ideal no fardamento

- Cada variação de cada produto de fardamento (legado "Camisa de farda" incluso) agora avisa quantas unidades a mais pedir à fábrica para fechar a conta do estoque ideal. Exemplo: 5 fardas já compradas (ainda não entregues), 5 no estoque físico, 3 já pedidas à fábrica (ainda não recebidas) — depois de entregar as 5 e receber as 3, o estoque projetado fica em 3; se o mínimo configurado for 5, o aviso mostra "peça mais 2 à fábrica".
- Esse cálculo considera o que já está a caminho (pedidos à fábrica em aberto), para não sugerir pedir de novo algo que já foi pedido. Substitui o aviso simples da RC2.7.96, que só olhava o disponível no momento contra o mínimo.
- Continua sendo só um aviso informativo — nenhum pedido é criado automaticamente. A decisão de pedir continua sendo sua, em "+ Novo pedido à fábrica".

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.100.

## 1.6.0-rc2.7.100 — 29/12/2026

Base: **RC2.7.99**.

### Catálogo: um só botão para pedido à fábrica

- O cabeçalho do Catálogo mostrava dois botões lado a lado — "Pedidos à fábrica" (lista dos pedidos em aberto) e "+ Pedido à fábrica" (criar um novo) — dando a impressão de duas funções iguais.
- Consolidado em um só: "Pedidos à fábrica" continua no cabeçalho e abre a lista; dentro dela, um botão "+ Novo pedido à fábrica" abre o formulário de criação. Depois de criar, a lista reaparece já com o pedido novo.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.99.

## 1.6.0-rc2.7.99 — 29/12/2026

Base: **RC2.7.98**.

### Sem pagamento confirmado, sem obrigação de entrega

- Conferido: nenhum dos fluxos de criação de pedido de farda (Meu Piaget, secretaria online, secretaria presencial) reserva estoque físico antes do pagamento ser confirmado — isso já era assim. Um pedido antigo relatado pelo usuário, ainda "aguardando pagamento" mas com 1 unidade reservada, era dado anterior a essa regra.
- Faltava um jeito de liberar essa reserva presa sem marcar o pedido como entregue. Corrigido: em "Alterar estado" (usada também em "Detalhar" → "Atualizar atendimento"), escolher qualquer estado que não seja "Reservado em estoque" nem "Pronto para retirada" — inclusive "Aguardando pagamento" de novo — libera a unidade reservada na hora, sem mexer no pagamento.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.98.

## 1.6.0-rc2.7.98 — 29/12/2026

Base: **RC2.7.97**.

### Corrigido: estoque não zerava mesmo sem reserva real

- Mesmo depois da RC2.7.97 corrigir "Marcar entregue" para dali em diante, quem já tinha entregas antigas feitas antes da correção continuava preso: a quantidade reservada guardada no estoque já estava desatualizada e a tela de editar preço/estoque ainda confiava cegamente nela.
- Agora o editor de preço e estoque (produto legado "Camisa de farda" e os novos, igualmente) recalcula a reserva de verdade a partir dos pedidos de farda que realmente ainda estão com estoque reservado e não foram entregues nem cancelados — toda vez que abre e toda vez que salva. Reserva presa sem pedido real por trás se autocorrige sozinha, sem precisar do botão "Zerar".
- Se existir mesmo um pedido pendente para aquela variação, o bloqueio continua valendo — e a mensagem agora mostra quantas unidades reais estão reservadas, em vez de um número genérico.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.97.

## 1.6.0-rc2.7.97 — 29/12/2026

Base: **RC2.7.96**.

### Corrigido: "Marcar entregue" não liberava a reserva de estoque da farda

- O botão "Marcar entregue" (tela de Pedidos e detalhe do aluno) só trocava o status do pedido — nunca baixava o estoque reservado nem o físico daquela variação. Com o tempo isso deixava a quantidade reservada presa, mesmo com todos os pedidos daquele tamanho já entregues, bloqueando qualquer tentativa de editar o estoque físico no Catálogo ("estoque físico não pode ser menor que o reservado").
- Corrigido: "Marcar entregue" agora libera a reserva e baixa o físico, igual ao que "Alterar estado" → Entregue já fazia corretamente. Vale para o produto legado e para os novos.
- Isso não conserta sozinho números que já ficaram presos por causa do bug antigo. Para isso, use o botão **"Zerar"**, já existente dentro do editor de cada produto de fardamento em Catálogo — ele arquiva os pedidos antigos e zera físico/reservado daquele produto de uma vez, para recomeçar o controle do zero.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.96.

## 1.6.0-rc2.7.96 — 29/12/2026

Base: **RC2.7.95**.

### Pedido à fábrica agora é uma reposição de estoque independente

- Até aqui, o pedido à fábrica era sempre amarrado ao que os alunos já tinham comprado: um contador interno crescia sozinho a cada venda sem estoque, e havia também uma tela em Pedidos onde era preciso selecionar pedidos específicos de alunos para montar um lote enviado à fábrica. Os dois mecanismos saem de cena.
- Agora: cada variação (tamanho/cor) de cada produto de fardamento — legado "Camisa de farda" incluso — tem um campo **"Estoque mínimo"** no editor do produto, em Catálogo. Quando o disponível cai nesse mínimo ou abaixo, a linha mostra um aviso. A decisão de pedir mais é sua, feita quando quiser.
- Novo **"+ Pedido à fábrica"** em Catálogo: monta uma lista livre de produto + variação + quantidade, podendo misturar vários produtos diferentes no mesmo pedido. Novo **"Pedidos à fábrica"** lista os pedidos em aberto e permite receber cada linha (inclusive parcialmente, em mais de uma entrega). Ao receber, o estoque físico sobe na hora e pedidos de alunos que estavam aguardando produção para aquela variação são reservados automaticamente, por ordem de chegada.
- A tela de Pedidos (Fardas) perdeu o botão antigo e o cartão de lotes; um aviso agora aponta para o Catálogo. De passagem, corrigidos dois botões que já estavam quebrados ali desde a RC2.7.94.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.95.

## 1.6.0-rc2.7.95 — 29/12/2026

Base: **RC2.7.94**.

### Produto legado de fardamento agora pode ser renomeado

- O produto "Camisa de farda" (o cadastro original, único, de antes desta rodada de fardamento com vários produtos) não tinha nenhum campo para mudar o nome — ficava fixo em todo lugar do sistema. Agora o editor desse produto, no Catálogo, tem um campo "Nome do produto": dá para renomear (por exemplo, para "Camisa modelo antigo") em vez de apagar o cadastro e perder o histórico de pedidos e estoque.
- O novo nome passa a valer em todos os lugares que antes mostravam o texto fixo: título do editor, venda presencial, link de venda online gerado pela secretaria, portal do responsável e o nome salvo em cada pedido novo. Pedidos já feitos mantêm o nome que tinham na hora da compra.
- Nenhuma mudança de preço, estoque ou checkout — só o rótulo passou a ser editável.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.94.

## 1.6.0-rc2.7.94 — 28/12/2026

Base: **RC2.7.93**.

### Fardamento com vários produtos (camisa, regata, short, casaco, calça...), cada um com tamanhos e cores próprios

- Até aqui, fardamento era um produto único e fixo ("Camisa de farda"), configurado num lugar separado da tela de Pedidos. Agora, fardamento funciona pelo **Catálogo**, igual a "evento": cada produto novo (ex: "Camisa regata") é cadastrado com nome, lista de tamanhos e, se precisar, lista de cores — e cada combinação de tamanho × cor vira uma variação com preço, estoque e fila de produção próprios. O produto legado "Camisa de farda" continua funcionando exatamente como antes, sem nenhuma mudança de comportamento.
- **Os três jeitos de vender passam a funcionar para qualquer produto novo, e sempre em acordo entre si** (mesmo motor de cálculo de preço/estoque no servidor para os três):
  - Venda presencial na secretaria (escolhe o produto no catálogo, depois tamanho/cor);
  - Link de venda online que a secretaria gera e envia (agora pergunta qual produto antes de perguntar tamanho/cor);
  - Página pública por matrícula (`fardamento.html`), sem precisar entrar no Meu Piaget — o responsável digita a matrícula, escolhe os produtos/tamanhos/cores e paga online. Mesmo mecanismo de segurança já usado e testado na página pública do evento (token de curta duração assinado pelo servidor, que só autoriza cobrar os próprios filhos daquela família).
- O botão **"Zerar fardas"** saiu da tela de Pedidos e agora mora dentro do editor de cada produto, no Catálogo — e passou a zerar só aquele produto (pedidos e estoque), nunca mais todos de uma vez. Isso evita que zerar um produto novo apague sem querer o histórico de outro.
- Corrigidos de passagem dois pontos que ficariam arriscados assim que mais de um produto de farda existisse: (1) o servidor tinha uma regra que descartava a cor de qualquer tamanho que não fosse um dos tamanhos adultos fixos do produto legado (P/M/G/GG/XGG), o que apagaria a separação por cor dos produtos novos; (2) "Receber produção" do produto legado combinava pedidos pendentes só por tamanho e modelo, sem checar o produto — agora também confere o produto, para não misturar produção de produtos diferentes que coincidam no rótulo do tamanho.
- **Fica para depois, combinado com a escola**: a compra de fardamento pelo Meu Piaget logado (tela do responsável já autenticado) continua mostrando só o produto legado. A compra sem login pela página pública já cobre os produtos novos; estender a tela logada é um próximo passo, se precisar.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.93.

## 1.6.0-rc2.7.93 — 23/12/2026

Base: **RC2.7.92**.

### Correção urgente: site ficava em loop de atualização infinita (ninguém conseguia entrar)

- A RC2.7.92 quebrou o login de todo mundo. O sistema tem um verificador automático de versão que, a cada carregamento de página, compara o `version.json` publicado com um número de versão guardado dentro do próprio `11-bootstrap.js`; se forem diferentes, ele recarrega a página sozinho para buscar a versão nova. A RC2.7.92 atualizou o `version.json` e os arquivos HTML, mas esqueceu de atualizar esse número guardado dentro dos arquivos `.js` — então toda vez que a página recarregava, ela buscava a versão errada de novo, via o mesmo arquivo desatualizado, detectava a diferença de novo e recarregava de novo. Loop infinito: a tela nunca terminava de carregar.
- Corrigido atualizando o número de versão em todos os arquivos `.js` do pacote (antes só os arquivos `.json` e `.html` eram conferidos nesse passo). Nenhuma mudança de lógica — só a numeração de versão interna, que ficou fora de sincronia.
- Adicionado ao processo de release: conferir se sobrou alguma versão antiga referenciada dentro dos arquivos `.js`, principalmente quando o pacote é feito copiando uma versão anterior em vez de gerar tudo do zero.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.92.

## 1.6.0-rc2.7.92 — 23/12/2026

Base: **RC2.7.91**.

### Correção importante: a tela de Fardas estava presa numa função que nunca era chamada

- As duas atualizações anteriores (RC2.7.90 — lotes de produção, RC2.7.91 — botão "Zerar fardas") editaram a função `renderFardas()`, mas essa função é **sobrescrita** por uma versão mais nova do sistema que unificou "Fardas" dentro da tela **Pedidos** (filtro "Fardamento"). Resultado: nenhum dos botões novos aparecia de verdade — a tela que o usuário via era sempre a antiga, sem as mudanças.
- Corrigido levando os botões e a lista de lotes para o lugar certo: agora, dentro de **Pedidos → Fardamento**, aparecem "Fazer pedido à fábrica", "Zerar fardas (começar do zero)" e os lotes em aberto com "Recebi da fábrica".
- De quebra, encontrei e corrigi dois problemas reais que só apareceriam quando alguém usasse "Zerar fardas" de verdade: a lista de Pedidos (a de verdade, que todo mundo usa) não escondia os pedidos arquivados — ou seja, zerar não ia esconder nada na tela principal. E marcar um pedido de farda como "entregue" direto da lista de Pedidos pulava para o perfil do aluno sem querer, em vez de só atualizar a lista — agora atualiza a lista quando acionado dali.
- Também adicionado: botão "Marcar entregue" direto nas linhas de fardamento dentro da lista de Pedidos (já existia no perfil do aluno; agora existe nos dois lugares).
- Nenhuma mudança na lógica de dados (lotes, status, arquivamento) — ela já estava certa, só não estava ligada na tela certa.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.91.

## 1.6.0-rc2.7.91 — 23/12/2026

Base: **RC2.7.90**.

### Novo: "Zerar fardas" para recomeçar o controle do zero

- O modelo antigo de farda não foi tratado como "pedido" no sentido novo (produção/reserva/entrega) — vai ser vendido como saldão direto na secretaria, fora do sistema. Pra começar o controle novo (lotes, "aguardando entrega" etc.) do zero, a tela de Fardas ganhou o botão **"Zerar fardas (começar do zero)"**.
- O que ele faz: **arquiva** todos os pedidos de farda atuais (somem das listas e dos lotes novos, mas continuam guardados no sistema — nada é apagado, inclusive pedidos já pagos/entregues, que são registro financeiro) e **zera as quantidades** de estoque/produção de todas as variações de farda já cadastradas (os modelos e tamanhos continuam cadastrados, só os números voltam a 0). Pode rodar de novo sem problema — só arquiva o que ainda não tinha sido arquivado.
- A ideia de deixar a página de cadastro de produto/tamanho/preço mais simples ainda não foi feita — aguardando a lista de produtos que serão cadastrados, pra entender se o preço precisa ser por tamanho (hoje é só um preço infantil + um preço adulto por modelo) antes de desenhar a tela certa.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.90.

## 1.6.0-rc2.7.90 — 23/12/2026

Base: **RC2.7.89**.

### Novo: lotes de produção de fardamento + consulta pública por matrícula

- **Marcar entregue direto no perfil do aluno**: o pedido de farda já aparecia na aba "Pedidos" do perfil do aluno, mas só dava pra "Detalhar" — agora tem um botão "Marcar entregue" ali mesmo, sem precisar ir na tela separada de Fardas.
- **Lotes de produção**: na tela de Fardas, novo botão "Fazer pedido à fábrica" — você seleciona os pedidos que estão "aguardando produção" (já vêm marcados, do mais antigo pro mais novo) e confirma. Eles viram "Em produção" juntos, como um lote só. Quando a fábrica entrega, um clique em "Recebi da fábrica" no lote inteiro já marca todos os pedidos daquele lote como "Disponível para retirada" de uma vez. O que ainda não entrou em nenhum lote continua "aguardando produção" normalmente. Isso não mexe em nada do controle de estoque físico que já existia — pedido que já tem farda pronta em estoque continua indo direto pra "reservado" sem passar por lote nenhum.
- **Página pública de consulta** (`fardamento.html`): o responsável digita a matrícula e vê os pedidos de farda de todos os filhos vinculados àquela família, com status simplificado — "Aguardando pagamento", "Em preparação" (cobre reservado/aguardando produção/em produção, sem expor a mecânica interna de lote pro pai), "Disponível para retirada" e "Entregue". Pedidos cancelados não aparecem. Mesmo padrão de segurança já usado na confirmação pública de eventos (limite de tentativas, só mostra nome/turma/status, nada de saldo ou dado sensível).

### Preservado
- **10 funções serverless**; nenhuma função nova (a consulta pública entra como uma ação a mais dentro do dispatcher já existente).
- Firestore Rules byte a byte iguais à RC2.7.89 (a regra coringa para a equipe já cobre a nova coleção `lotes_producao_farda`).

## 1.6.0-rc2.7.89 — 07/12/2026

Base: **RC2.7.88**.

### Correção urgente: botão "Cancelar lançamento" dava erro "accountNet is not defined"

- Ao clicar em "Cancelar lançamento" (novo na RC2.7.88), aparecia "Atenção — accountNet is not defined" e nada era cancelado. Causa: a função nova usava um cálculo de saldo que só existe em outro arquivo do sistema — cada arquivo roda isolado, então uma função de um arquivo não enxerga a de outro a menos que seja exportada de propósito. Essa função específica não era.
- Corrigido: troquei pelo mesmo cálculo de saldo que o próprio lançamento manual já usa internamente (não depende de outro arquivo). Conferi também todas as outras funções novas adicionadas nos últimos lançamentos pra garantir que nenhuma tem o mesmo problema.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.88.

## 1.6.0-rc2.7.88 — 07/12/2026

Base: **RC2.7.87**.

### Nova opção: cancelar lançamento manual retroativo

- Descoberto o verdadeiro motivo do saldo de -R$100: não era a cobrança InfinitePay da RC2.7.87, e sim um **lançamento manual** ("Lançar pendência anterior"), usado pra registrar uma venda real que ficou de fora do sistema na hora. Diferente da cobrança online, esse tipo de lançamento desconta o saldo do aluno **na hora**, direto — e, até agora, não existia **nenhuma** forma de cancelar ou corrigir, em lugar nenhum do sistema, uma vez registrado.
- Corrigido: agora aparece um botão **"Cancelar lançamento"** direto na tela de "Detalhes da movimentação" (a mesma tela de "Movimentos recentes" onde o saldo errado foi encontrado). Cancelar devolve o valor certinho ao saldo do aluno (um estorno, preservando o lançamento original para auditoria) e marca o pedido vinculado como cancelado também.
- Proteção: um lançamento que já foi pago de verdade (quitado pelo responsável) não pode ser cancelado por aqui — nesse caso a mensagem explica que o pagamento já foi recebido.
- Fluxo recomendado pra corrigir um valor errado: cancelar o lançamento errado por aqui, e depois usar "Lançar pendência anterior" de novo com o valor certo.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.87.

## 1.6.0-rc2.7.87 — 07/12/2026

Base: **RC2.7.86**.

### Nova opção: cancelar cobrança pendente de conta sem venda vinculada

- Uma cobrança InfinitePay gerada manualmente pela secretaria para regularizar o saldo do aluno (ex.: "Gerar link InfinitePay"), enquanto ainda não paga, não tinha **nenhuma** opção de cancelar/editar — nem na lista de vendas, nem no "Detalhes da venda". Isso porque esse tipo de cobrança não gera uma venda de verdade (só um link de pagamento), e o botão "Cancelar / Estornar" só aparecia quando havia uma venda.
- Importante: enquanto não paga, essa cobrança **não afeta o saldo do aluno** — o saldo só muda quando o pagamento é de fato confirmado. Então, se o aluno está com saldo negativo e essa cobrança ainda está "aguardando pagamento", a causa do saldo negativo está em outro lugar (movimentações já realizadas), não nessa cobrança — vale conferir em "Abrir conta do aluno" → "Movimentos recentes".
- Corrigido: agora aparece um botão **"Cancelar cobrança"** tanto na lista de vendas quanto no "Detalhes da venda", para esse tipo de cobrança pendente sem venda vinculada. Cancelar não mexe no saldo do aluno (porque nada tinha sido aplicado ainda).

### Correção: cancelamento/renovação de link de cobrança não descartava a cobrança de verdade

- Ao investigar o item acima, encontrei um bug separado já existente: quando a secretaria cancelava ou renovava um link de pagamento (tela de cobranças online), o sistema tentava descartar a cobrança original internamente, mas passava os parâmetros errados para essa função — o descarte sempre falhava silenciosamente (sem aparecer erro nenhum). O link em si era marcado como cancelado normalmente, mas a cobrança (`pagamentos_checkout`) vinculada nunca era descartada de verdade.
- Corrigido: agora o descarte funciona corretamente nos dois fluxos, e fica registrado quem (qual membro da equipe) cancelou, em vez de atribuir sempre a "Responsável".

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.86.

## 1.6.0-rc2.7.86 — 27/11/2026

Base: **RC2.7.85**.

### Correção: cancelamento de venda em dinheiro travava inteiro quando o caixa já tinha fechado

- Quando uma venda em dinheiro precisava ser cancelada (baixa dada por engano, por exemplo) e o caixa daquele dia já tinha sido fechado, o sistema recusava o cancelamento **por completo** com a mensagem "o caixa já foi fechado" — mesmo a parte que não tinha nada a ver com dinheiro físico (corrigir o saldo do aluno, o status da venda, a liberação de estoque) ficava travada. A venda continuava aparecendo como paga, sem jeito de corrigir.
- Corrigido: agora o cancelamento sempre corrige tudo na hora — saldo do aluno, status da venda, estoque e pedidos vinculados. Só o ajuste do dinheiro físico, quando o caixa daquela venda já estava fechado, fica pendente e é **aplicado automaticamente** na próxima vez que a mesma pessoa que fechou aquele caixa abrir (ou assumir) um novo caixa — com uma mensagem clara explicando qual venda cancelada gerou o ajuste e o valor. Assim, o caixa seguinte dessa pessoa já nasce com o saldo esperado corrigido, e a diferença se resolve sozinha na contagem de fechamento, sem gerar uma divergência de surpresa.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.85 (a regra `match /{document=**} { allow read, write: if staffActive(); }` já cobre a nova coleção `ajustes_caixa_pendentes` para a equipe autenticada).

## 1.6.0-rc2.7.85 — 27/11/2026

Base: **RC2.7.84**.

### Melhoria: mais filtros no Painel do evento

- Novo filtro "Ingresso": Todos / Pendentes de entrega / Já entregues, do lado do filtro de turma já existente. Combina com busca por nome e turma ao mesmo tempo.
- Novo indicador "Pendentes de entrega" ao lado de "Confirmados" e "Total arrecadado" — mostra sempre o total geral de quem ainda não retirou o ingresso, independente do filtro aplicado na tabela.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.84.

## 1.6.0-rc2.7.84 — 27/11/2026

Base: **RC2.7.83**.

### Correção: login da equipe mostrava "Não foi possível validar o acesso" sem dizer o motivo real

- Logo depois do estouro de cota do Firestore na exportação financeira (RC2.7.83), a secretaria não conseguiu mais entrar no sistema: tela de login mostrando "Não foi possível validar o acesso", com erro 500 no console. Investiguei e confirmei que essa mensagem genérica só aparece quando o erro que chega no servidor **não é** uma rejeição de acesso de verdade (login/senha errados ou perfil sem permissão sempre vêm com uma mensagem específica) — ou seja, é sempre um erro inesperado por trás, e nesse caso, batendo logo depois do estouro de cota, é consistente com o Firestore ainda recusando leituras (inclusive a própria consulta do perfil da equipe no login).
- Corrigido: quando o erro por trás é um estouro de cota do Firestore, a mensagem agora é clara — "O banco de dados atingiu o limite de leituras do dia. Aguarde alguns minutos e tente novamente." — em vez de dar a entender que o acesso ou a senha da pessoa é que está errado. Não muda em nada os outros casos (senha errada, acesso desativado, etc.), só deixa esse caso específico honesto sobre a causa.
- Importante: isso **não desbloqueia** a cota em si — se o projeto estiver no plano gratuito (Spark) e a cota diária já tiver estourado hoje, ainda é preciso esperar renovar ou migrar pro plano pago (Blaze) pra remover esse teto fixo. A correção da RC2.7.83 já reduz bastante o consumo daqui pra frente.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.83.

## 1.6.0-rc2.7.83 — 27/11/2026

Base: **RC2.7.82**.

### Correção: "RESOURCE_EXHAUSTED: Quota exceeded" ao exportar o financeiro

- Encontrada a causa: a exportação financeira recalculava a composição de regularizações de saldo consultando a coleção inteira de movimentações do aluno **do zero, a cada venda ou pagamento** que tivesse regularização embutida no período — mesmo quando era o mesmo aluno várias vezes seguidas na mesma exportação. Num período com mais movimento (ou depois de algumas tentativas seguidas), isso multiplicava bem mais leituras no Firestore do que o necessário, até estourar a cota.
- Corrigido: agora essa consulta é feita **uma única vez por aluno, por exportação** (e reaproveitada mesmo entre chamadas simultâneas) — o cálculo de cada composição continua correto e específico pra cada venda/pagamento, só a leitura do Firestore é que deixa de se repetir à toa. O mesmo ganho vale pro relatório de categorias da secretaria, que tinha o mesmo padrão.
- Importante: se o projeto estiver no plano gratuito (Spark) do Firebase e a cota diária já tiver sido consumida por igual **hoje**, essa correção reduz bastante o consumo daqui pra frente, mas não desbloqueia uma cota que já estourou no dia — nesse caso, é esperar a cota renovar ou considerar o plano pago (Blaze), que não tem esse teto fixo diário.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.82.

## 1.6.0-rc2.7.82 — 26/11/2026

Base: **RC2.7.81**.

### Correção: seletor "Tipo de ingresso" parecia não responder

- Testei bastante o fluxo de escolher "Ingresso extra (convidado)" e, em navegador automatizado, o preço e a seleção sempre atualizavam certinho — não consegui reproduzir exatamente o "não muda nada" com certeza absoluta. Mas encontrei um padrão arriscado no código: o próprio seletor se auto-reconstruía (o elemento era destruído e recriado) de dentro do seu próprio evento de troca. Isso é uma causa conhecida de comportamento inconsistente em alguns navegadores/tablets, principalmente Safari no iOS.
- Corrigido para nunca mais recriar o seletor: agora só o valor do campo "Valor" e a seção de participantes são atualizados diretamente, sem mexer no `<select>` em si. Se o problema persistir mesmo depois desta correção, preciso saber qual aparelho/navegador a secretaria está usando, pra investigar mais a fundo.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.81.

## 1.6.0-rc2.7.81 — 25/11/2026

Base: **RC2.7.80**.

### Correção: turma em branco no Painel do evento

- Encontrada a causa do "tracinho" no lugar da turma: o Painel lia a turma do nível da venda, que só reflete o titular da compra. Um irmão (ou participante) coberto pela mesma venda, mas de turma diferente, aparecia com a turma errada ou em branco — e vendas feitas por link/checkout nem gravam esse campo no nível da venda, então ficavam sempre em branco. Corrigido pra ler a turma do próprio item, que já é gravada certinha pra cada aluno.

### Novo: busca e filtro no Painel do evento

- Campo de busca por nome (inclui os participantes extras, não só o titular) e um filtro por turma, pra encontrar rápido o aluno que está entregando o ingresso na hora. O filtro também se mantém depois de marcar/desmarcar um ingresso como entregue.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.80.

## 1.6.0-rc2.7.80 — 25/11/2026

Base: **RC2.7.79**.

### Novo: controle de ingresso, ingresso extra e irmãos de famílias diferentes

- **Ingresso físico**: no cadastro do evento, nova opção "Este evento tem ingresso físico". Eventos marcados ganham, no Painel do evento, um botão **"Marcar entregue"** (e "Desfazer") por confirmação — separado de "confirmado" (pagou), já que o ingresso costuma ser entregue depois, na secretaria ou na entrada do evento.
- **Ingresso extra (convidado)**: eventos com ingresso físico também podem ter um **preço de ingresso extra** configurado. Na venda normal da secretaria, ao adicionar o evento ao carrinho, agora dá pra escolher "Aluno (participante regular)" ou "Ingresso extra (convidado)" — o extra usa o preço configurado, separado da tabela por tamanho de família.
- **Irmãos em famílias cadastradas separadamente**: ao configurar um ingresso normal de um evento com tabela de preço por família, a secretaria agora pode **adicionar participantes de qualquer família** (buscando por nome ou matrícula) para dividir o desconto por tamanho de família juntos — sem precisar unificar o cadastro financeiro de ninguém. A cobrança continua indo inteira para a conta do titular escolhido; os demais só ganham o registro de confirmação do evento. A restrição de turma do evento vale também para esses participantes extras.
- O Painel do evento agora mostra os participantes extras de cada confirmação e um total de "pessoas" (titulares + participantes), além do total de confirmações.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.79.

## 1.6.0-rc2.7.79 — 06/11/2026

Base: **RC2.7.78**.

### Correção: pedido de redefinição de senha não notificava a equipe

- Encontrada a causa: quando o responsável pedia "esqueci minha senha" pelo Meu Piaget, o sistema registrava o pedido normalmente, mas só gravava no histórico de auditoria — nunca criava a notificação que aparece no sininho da equipe. A lógica para mostrar essa notificação (com o botão "Gerar link") já existia no sistema, mas só rodava quando era a própria equipe que fazia uma ação pelo navegador; como o pedido do responsável acontece inteiramente no servidor, esse caminho nunca era executado.
- Corrigido: o pedido do responsável agora também cria a notificação direto no servidor, com o mesmo título, mensagem e botão "Gerar link" de sempre.

### Novo: atalho de um clique pra enviar o link de redefinição

- Na "Conta familiar" de qualquer aluno, no menu **Ações ▾**, tem um novo botão **"Enviar link de redefinição de senha"** que já abre a tela de acesso e gera o link pronto pra copiar — sem precisar passar pela notificação primeiro. (O caminho antigo, "Acesso Meu Piaget" → "Gerar link de redefinição", continua funcionando igual.)

### Avaliado, não implementado nesta versão
- A ideia de mandar o link automaticamente por e-mail pro responsável (quando tiver e-mail cadastrado) foi considerada, mas o sistema hoje não tem nenhuma integração de envio de e-mail configurada — isso exigiria escolher e configurar um provedor (com credenciais), então fica como uma frente separada pra decidir com calma.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.78.

## 1.6.0-rc2.7.78 — 05/11/2026

Base: **RC2.7.77**.

### Correção: Painel do evento agora mostra o histórico retroativo

- O Painel do evento (botão "Painel" no item do catálogo) exigia que a janela de vendas (início/fim) estivesse configurada e só mostrava confirmações dentro dela. Um evento que nunca teve essa janela preenchida dava erro pedindo para configurar antes. E mesmo com a janela configurada, uma venda feita antes dela ser preenchida, ou de um evento já encerrado há tempos, ficava de fora sem aparecer no painel.
- Agora o painel mostra o **histórico completo de vendas daquele item**, desde a data em que ele foi criado no catálogo até hoje — sem precisar configurar nada e sem deixar nenhuma venda antiga de fora. Funciona automaticamente pra eventos novos, antigos, já encerrados, ou que nunca tiveram janela de vendas definida.
- A janela de início/fim continua controlando só quando **novas** vendas são permitidas (isso não mudou).

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.77.

## 1.6.0-rc2.7.77 — 04/11/2026

Base: **RC2.7.76**.

### Novo: regularização de saldo opcional na venda da secretaria

- Até agora, qualquer venda para um aluno com saldo em aberto forçava automaticamente a cobrança junto da dívida antiga. Agora a secretaria pode decidir: no passo de revisão da venda (presencial ou ao gerar link para o responsável), quando o aluno tem saldo negativo, aparece a opção **"Cobrar junto a regularização do saldo em aberto"**, marcada por padrão (preserva o comportamento de sempre). Desmarcando, a venda nova é cobrada sozinha e a dívida antiga fica como estava, disponível para ser regularizada depois.
- O link enviado **diretamente ao responsável** (pela página do Meu Piaget ou pela confirmação pública de evento) continua **sempre forçando** a regularização, sem exceção — essa opção só existe nos dois fluxos que passam pela secretaria: venda presencial e link gerado pela secretaria.
- Segurança: a escolha da secretaria não pode ser forjada pelo responsável. Numa venda presencial ou na geração do link, só é aceita porque esses dois endpoints exigem login de equipe. No momento em que o responsável paga um link já gerado, a escolha é lida do próprio link salvo no banco (não de algo que o navegador do responsável envie) e só vale se o link ainda estiver válido (não vencido, não já pago/cancelado) e for realmente do aluno que está sendo cobrado — fechando qualquer brecha de reaproveitar um link antigo ou de outra família.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.76.

## 1.6.0-rc2.7.76 — 04/11/2026

Base: **RC2.7.75**.

### Correção importante: exclusão de turma por ano letivo podia falhar silenciosamente

- A divisão da checklist de turmas por ano letivo (RC2.7.74) se mostrou perigosa na prática: como nem todo aluno tem o campo "ano letivo" preenchido, a mesma turma podia aparecer em mais de uma linha na checklist sem a secretaria perceber. Resultado real: um evento configurado para excluir o Infantil 5 (marcando todas as outras turmas) ainda deixava um aluno do Infantil 5 completar a compra pela secretaria, porque havia uma segunda linha "Infantil 5" escondida (de um aluno com ano letivo diferente) que continuou marcada.
- **Revertido**: a checklist e a validação voltam a comparar turma só pelo nome, como era na RC2.7.73 — sem dividir por ano letivo. Isso fecha a brecha.
- **Autocorreção**: qualquer evento configurado durante a janela da RC2.7.74/75 pode ter ficado com um resíduo técnico da divisão por ano. Ao reabrir o editor desse evento, a turma em questão aparece **marcada** (sinalizando que ainda está parcialmente liberada) — basta desmarcar e salvar de novo para limpar o resíduo. **Eventos com restrição de turma configurada nesse período (ex: Projeto Literário 26) precisam ser reabertos e salvos uma vez** para garantir que a exclusão valha de verdade.

### Correção: link do evento feio ao compartilhar

- O título da página de confirmação de evento (e da página de pagamento) estava mostrando o número da versão do sistema (ex: "...Escola Piaget V1.6.0-rc2.7.75"), o que aparecia feio ao colar o link no WhatsApp. Removido.
- Adicionadas tags de pré-visualização (Open Graph) com título, descrição e o símbolo da escola, para o link aparecer com um cartão de prévia decente ao ser compartilhado.
- O link público gerado na tela "Painel" do evento estava usando o domínio que a secretaria tinha aberto no navegador no momento (podendo ser o endereço de pré-visualização da Vercel) em vez do domínio oficial. Agora sempre usa **meupiaget.com.br**.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.75.

## 1.6.0-rc2.7.75 — 04/11/2026

Base: **RC2.7.74**.

### Correção: venda da secretaria podia usar dados desatualizados do catálogo por até 1 minuto

- Encontrada a causa de a venda presencial (e o link gerado pela secretaria) ainda permitir vender um evento para uma turma que acabou de ser desmarcada como participante, mesmo a página pública de confirmação já bloqueando corretamente: havia um cache interno do catálogo que guardava os itens por até 60 segundos e podia ser reaproveitado entre requisições diferentes. Assim que a secretaria salvava uma restrição de turma (ou qualquer outra alteração do item: preço, canal, ativo/inativo), uma venda feita nos segundos seguintes podia ainda enxergar a versão antiga do item.
- Esse cache foi removido. Agora toda venda (presencial, link da secretaria, página pública) sempre lê a versão mais recente do catálogo salva no Firestore, sem nenhuma janela de atraso.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.74.

## 1.6.0-rc2.7.74 — 04/11/2026

Base: **RC2.7.73**.

### Correção: turmas homônimas de anos letivos diferentes

- Na checklist de turmas participantes do evento (criada na RC2.7.73), duas turmas com o mesmo nome mas de anos letivos diferentes (ex: o "4º ano" deste ano e o "4º ano" já matriculado para o ano letivo seguinte) apareciam como uma única entrada duplicada, porque a lista só olhava o nome da turma. Agora a checklist mostra cada uma separada, com o ano letivo ao lado (ex: "4º ano (2026)" e "4º ano (2027)"), permitindo direcionar um evento só para a turma de um ano letivo específico quando for o caso.
- Eventos já cadastrados **não mudam**: a marcação de turma salva antes desta versão continua valendo pra qualquer ano letivo com aquele nome, exatamente como funcionava na RC2.7.73. A distinção por ano letivo só se aplica a partir de uma nova marcação feita na checklist atualizada.
- No cadastro rápido de "Novo aluno", o campo de turma agora sugere (autocompletar) os nomes de turma já existentes, para reduzir o risco de alguém digitar um nome de turma ligeiramente diferente do padrão — que foi a causa provável da duplicidade notada.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.73.
- Nenhum evento existente perde ou ganha turmas participantes nesta atualização.

## 1.6.0-rc2.7.73 — 04/11/2026

Base: **RC2.7.72**.

### Novo: evento direcionado por turma

- No cadastro do evento no catálogo, agora dá para marcar **quais turmas participam** (ex: a Formatura do ABC só para o Infantil 5, ou um evento geral do qual só o Infantil 5 não participa). Nenhuma turma marcada = evento aberto para a escola toda, como sempre foi — eventos já existentes não mudam.
- A regra vale nos **três caminhos** igual: na página pública, o aluno de turma não participante aparece com a marcação "Turma não participa" e não pode ser selecionado; mesmo que alguém tente contornar isso, o servidor também recusa. Na venda presencial ou no link gerado pela secretaria, vender esse evento para um aluno fora das turmas participantes agora é bloqueado com uma mensagem clara.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.72.
- Eventos sem turmas marcadas continuam funcionando exatamente como antes.

## 1.6.0-rc2.7.72 — 04/11/2026

Base: **RC2.7.71**.

### Correção: desconto de família ainda não aparecia na venda da secretaria

- Achado o motivo real: mesmo com a correção do servidor na RC2.7.71, **a tela de venda da secretaria calculava o total do carrinho somando cada linha pelo preço cheio** — sem nenhuma noção da tabela de família. Ou seja, a secretaria via (e podia até cobrar em dinheiro) o valor errado, enquanto o servidor aplicava o desconto por baixo dos panos. Corrigido: o carrinho agora calcula o total com a mesma regra de família do servidor, mostrando o valor certo **antes** de confirmar a venda.

### Correção: "É a família de" ainda mostrava o nome errado

- A correção da RC2.7.71 tinha mudado o texto errado — ajustou a descrição do checkout da InfinitePay, mas não o texto que aparece **na própria página**, logo depois de digitar a matrícula ("É a família de [nome]?"). Agora sim: mostra o nome do **aluno** da matrícula digitada.

### Correção: telefone pré-preenchido aparecia com "+55"

- O número pré-preenchido mostrava o formato bruto salvo (ex: `+5511999999999`). Agora aparece formatado para leitura humana (`(11) 99999-9999`) no campo — o que é enviado para a InfinitePay continua no formato correto, isso foi só a exibição.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.71.
- As correções de preço só afetam itens de catálogo do tipo evento com tabela de família configurada.

## 1.6.0-rc2.7.71 — 04/11/2026

Base: **RC2.7.70**.

### Correção: desconto de família não aparecia na venda pela secretaria

- Quando a secretaria vende um evento presencialmente (ou gera cobrança) para **mais de um irmão**, o desconto por tamanho de família agora é aplicado **automaticamente**, igual já acontecia na página pública. Antes, cada aluno era cobrado pelo preço avulso cheio.
- A causa raiz tinha duas partes: (1) o motor de preços do sistema calcula cada aluno separadamente, sem saber quantos irmãos estão comprando o mesmo evento juntos — corrigido agrupando por evento depois de calcular, e aplicando a faixa certa da tabela quando existir; (2) deixar o evento sempre com "preço editável" (RC2.7.67) fazia a venda **travar** se ninguém digitasse um valor manual — corrigido para usar o preço sugerido do catálogo quando nenhum valor é informado.

### Ajustes na página pública do evento, a pedido

- **Dados do comprador pré-preenchidos**: se a família já tem dados salvos de uma compra anterior, nome/e-mail/telefone já vêm preenchidos (editável), igual às outras telas de pagamento do sistema.
- **Descrição do checkout InfinitePay**: passa a mostrar "Família de [nome do aluno]" em vez de "Família de [nome do responsável]".
- **Aba "Informações do evento"**: não mostra mais o rótulo "Valores" nem a lista de descontos por quantidade — só o valor padrão (de 1 pessoa).
- **Descrição do evento** agora aceita **HTML de verdade** (negrito, título, centralizado, emojis, etc.) em vez de texto puro — cole o HTML pronto no campo "Descrição" do evento no catálogo.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.70.
- As correções de preço só afetam itens de catálogo do tipo evento com tabela de família configurada — nenhum outro fluxo de venda muda.

## 1.6.0-rc2.7.70 — 04/11/2026

Base: **RC2.7.69**.

### Melhoria: identidade visual e abas de informação na página pública do evento

- A página pública (`evento.html`) agora mostra o **símbolo e o nome "Escola Piaget"** no topo, seguindo o mesmo padrão visual já usado no sistema da equipe e no Meu Piaget.
- A página ganhou duas abas simples: **"Confirmação do evento"** (o fluxo de sempre — matrícula, seleção dos alunos, pagamento) e **"Informações do evento"** (nova — mostra a descrição cadastrada do evento e a lista de valores: 1 pessoa, 2 pessoas, etc., quando configurados).
- Nenhuma mudança no servidor: os dados exibidos na nova aba (descrição, preços) já eram enviados pela API desde a RC2.7.67, só não apareciam na tela.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.69.
- O fluxo de confirmação/pagamento não mudou — continua sendo a aba padrão ao abrir o link.

## 1.6.0-rc2.7.69 — 03/11/2026

Base: **RC2.7.68**.

### Novo: cadastro rápido de aluno novo (para registrar venda em dinheiro antes da base oficial atualizar)

- Botão **"+ Novo aluno"** na tela "Alunos e contas" (admin/gestão/secretaria). Cadastra o aluno de verdade na hora — nome, matrícula, turma, turno, ano letivo — com o que já se sabe hoje, sem precisar esperar a base oficial (ActiveSoft) sincronizar.
- Matrícula duplicada é bloqueada na hora, com aviso claro.
- Dados do responsável são opcionais nesse cadastro rápido. Se o CPF for informado, o sistema procura um responsável já existente com esse CPF e **reaproveita** (agrupando irmãos na mesma família corretamente) em vez de criar um duplicado; só cria um responsável novo quando nenhum bate.
- Depois de cadastrado, o aluno já aparece na busca normal e a **venda em dinheiro (ou qualquer outra) é a venda presencial de sempre** — nenhum fluxo de venda novo foi criado. Quando a base oficial trouxer os dados completos depois, o mesmo cadastro é só atualizado (nunca duplicado), e o histórico de vendas já registrado continua ligado ao mesmo aluno.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.68.
- Nenhum fluxo de venda, checkout ou catálogo foi alterado.

## 1.6.0-rc2.7.68 — 03/11/2026

Base: **RC2.7.67**.

### Correção: trocar o "Tipo operacional" no editor de item do catálogo não fazia nada

- Bug **anterior à funcionalidade de eventos** (já existia na RC2.7.65 e antes, não foi introduzido agora): no editor "Novo item"/"Editar item", trocar o campo **Tipo operacional** (ex: de "Serviço" para "Evento", "Fardamento" ou "Combo") não atualizava a tela — ficava tudo igual, sem nenhum aviso de erro visível. A causa: o campo chamava uma função interna do sistema a partir de um atributo `onchange` do HTML, que roda fora do alcance dessa função, gerando um erro silencioso no console do navegador que travava a atualização da tela antes dela acontecer.
- Corrigido expondo essa função corretamente. Confirmado (simulando o clique num navegador automatizado) que agora, ao trocar o tipo para **Evento**, aparecem os campos de data, vagas e a tabela de preço por família; e que o mesmo problema também afetava trocar para **Fardamento** e **Combo**, também corrigido.

### Preservado
- **10 funções serverless**; nenhuma função nova.
- Firestore Rules byte a byte iguais à RC2.7.67.
- Nenhum outro comportamento do catálogo, vendas ou checkout foi alterado — é uma correção de uma linha.

## 1.6.0-rc2.7.67 — 03/11/2026

Base: **RC2.7.66**.

### Novo: confirmação pública de eventos (com desconto de família) e painel para a secretaria

- Nova página pública **`evento.html`** — o responsável confirma a participação do(s) filho(s) em um evento da escola e paga, **sem precisar logar no Meu Piaget**. Identificação é só pela **matrícula** (difícil de adivinhar, ao contrário de nome/turma); o servidor devolve apenas nome e turma dos irmãos vinculados àquela matrícula — nada de CPF, saldo ou outro dado sensível — e gera um **token assinado, de uso único e curta duração**, que autoriza cobrar exatamente aqueles alunos naquele evento. Isso evita que alguém gere cobrança para um aluno que não é da sua família.
- **Não existe "inscrição" como estado próprio**: confirmado = existe uma venda real do item do evento para aquele aluno. Os três caminhos de pagamento — a página pública, uma venda presencial na secretaria, ou um link direcionado que a secretaria envie — alimentam exatamente o mesmo painel, sem nenhum registro paralelo para manter sincronizado. Escolher "vou pagar na secretaria" na página é só informativo: nada é gravado até existir, de fato, uma venda.
- **Desconto de família**: tabela de preço por quantidade de pessoas (1 a 5 ou mais), configurável por evento no cadastro do catálogo. Faixa não configurada = preço avulso multiplicado pela quantidade, sem desconto inventado. O valor da família é dividido entre os alunos selecionados no checkout, preservando o detalhamento por aluno na exportação financeira.
- **Painel do evento** (novo botão "Painel" no card do item, para admin/gestão/secretaria): total de confirmados, total arrecadado e a lista com nome, turma, valor e canal — além do link público para divulgar. A leitura é limitada à janela de vendas do próprio evento (não é um raio-x da escola inteira), então o evento precisa ter início e fim de vendas configurados.
- O carrinho familiar do Meu Piaget, que antes só aceitava programação de lanche, passou a aceitar também **itens de catálogo do tipo evento** — qualquer outro tipo (produto, fardamento, serviço) continua bloqueado nesse canal, exatamente como antes.

### Preservado
- **10 funções serverless**; os dois novos endpoints entraram como ações dentro do roteador já existente `api/operacoes.js`, não como funções novas.
- Firestore Rules byte a byte iguais à RC2.7.66 — a nova coleção de tokens de confirmação é só de servidor (Admin SDK), como outras já existentes (`ativacoes_meu_piaget`, `seguranca_rate_limit`).
- Nenhum fluxo existente de venda, checkout, catálogo ou exportação financeira foi alterado.

## 1.6.0-rc2.7.66 — 29/10/2026

Base: **RC2.7.65**.

### Correção: conta familiar, adquirente real, valores do pagamento e itens históricos (Exportar Financeiro)

- **Nunca mais confia no campo armazenado para decidir se uma pendência foi paga.** `lancamentos_manuais` sempre nasce `a_receber` (ou `cancelada`) na exportação; só vira `concluida` quando esta exportação encontra, de fato, pagamento(s) alocado(s) cobrindo o valor. Isso corrige vendas sem pagamento que apareciam como `concluida`.
- A simulação de quitação (FIFO) agora trata **"Adicionar crédito" presencial igual a "Regularizar débito"** — a secretaria usa as duas ações para quitar uma pendência específica na prática, e as duas agora tentam primeiro consumir pendência em aberto antes de virar crédito avulso. Uma pendência **cancelada** também deixou de poder "consumir" um pagamento posterior por engano.
- **Crédito em conta nunca é mais venda.** O valor de um pagamento que sobra sem nenhuma pendência para explicar (ou que nunca teve pendência) agora vira um registro em `movimentacoes_conta.csv`/`financeiro.json` (`tipo: "credito"`, ligado ao `pagamento_id` real) — "Crédito via link InfinitePay" e "Crédito adicionado" deixaram de existir como venda sintética.
- **Pagamentos deixam de ser duplicados por venda.** `pagamentos.csv` agora tem uma linha por evento de pagamento real; quando um pagamento quita mais de uma pendência, a ligação vira uma linha em `alocacoes.csv` (`pagamento_id, venda_id, valor_alocado`) por venda quitada, em vez de duplicar o pagamento.
- **Adquirente real corrigido.** Um link InfinitePay gerado mas nunca confirmado (abandonado) deixou de poder aparecer como o pagamento de uma venda/pendência — corrige o caso de uma mensalidade paga presencialmente na Rede que saía exportada como InfinitePay.
- **Valores do pagamento separados**: `valor_venda` (valor da venda aplicado), `valor_cobrado_cliente` (total cobrado, incluindo parcelamento), `acrescimo_financeiro` (acréscimo de parcelamento pago pelo cliente — nunca tratado como receita do produto), `taxa_provedor` (sempre `null`: o sistema não captura o que o adquirente retém) e `valor_liquido_recebido`.
- **Itens históricos de cantina** sem item de catálogo agora também resolvem `produto_id` pelo `produtoId` legado quando há correspondência objetiva no catálogo atual; sem essa correspondência, `categoria` e `produto_id` saem `null` — o padrão fixo "Lanche / Cantina" para qualquer item sem correspondência foi removido por ser uma suposição, não um dado real.
- `estornos.csv` continua sempre no ZIP (cabeçalho mesmo vazio); `movimentacoes_conta.csv` é novo e também sempre sai, mesmo vazio.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.65.
- Adquirente continua saindo como `"Rede"` para pagamentos via Rede/Laranjinha.

## 1.6.0-rc2.7.65 — 29/10/2026

Base: **RC2.7.64**.

### Correção: pendências "a receber" e alocação de pagamento contra venda original (Exportar Financeiro)

- **Pendência lançada na conta do aluno ("Lançar pendência anterior") agora exporta como a própria venda**, com `status_venda = "a_receber"` enquanto não for paga, `"concluida"` quando for quitada, `"cancelada"` se o lançamento foi cancelado. Antes, isso não existia como venda na exportação.
- **Pagamento que quita uma pendência (link InfinitePay via "Gerar cobrança", ou regularização presencial) agora é alocado contra a venda original** — não cria mais uma venda sintética ("Crédito via link InfinitePay"). Quando um único pagamento quita mais de uma pendência, ele vira várias linhas em `pagamentos.csv` (uma por venda), todas com o mesmo `transacao_id`/`referencia_provedor`, cada uma com o valor realmente aplicado àquela venda.
- Data da venda (quando a pendência realmente aconteceu) e data do pagamento (quando foi de fato pago, possivelmente dias ou meses depois) continuam preservadas separadamente — uma pendência antiga, fora do período exportado, aparece no arquivo quando um pagamento do período a quitar.
- Crédito presencial puro (sem nenhuma pendência em aberto) continua virando sua própria venda "Crédito adicionado", como antes — é uma decisão explícita do operador de só adicionar saldo, não quitar uma dívida específica.
- Categoria e valores de item de vendas antigas ganharam mais uma camada de aproveitamento do que já está gravado (campo `categoria` em texto livre, `valorCentavos` genérico) antes de sair `null` — histórico sem nenhum dado confiável continua `null`, nunca inventado.
- `estornos.csv` agora sempre sai no ZIP, mesmo sem nenhum estorno no período (só o cabeçalho).
- Validação não aponta mais "pagamento não bate" para venda `a_receber` — só venda `concluida` precisa fechar o valor em pagamentos.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.64.
- Adquirente continua saindo como `"Rede"` para pagamentos via Rede/Laranjinha.

## 1.6.0-rc2.7.64 — 28/10/2026

Base: **RC2.7.63**.

### Novo: Exportar Financeiro — fonte estruturada para a Base Mestre externa

- Novo botão **"Exportar Financeiro"** em Cobranças e saldos (Gestão/Admin), ao lado de "Relatório por categoria". Escolhe data inicial, data final e, opcionalmente, status e meio de pagamento, e baixa um `financeiro_AAAA-MM-DD_AAAA-MM-DD.zip` com `financeiro.json` (canônico), `vendas.csv`, `itens.csv`, `pagamentos.csv` e `estornos.csv` (quando há estornos no período).
- O Sistema de Vendas **registra o fato comercial** (o que foi vendido, para quem, quando, por quanto, por qual meio, em qual evento) — não decide DRE, grupo contábil ou classificação administrativa/operacional/pedagógica. Essa decisão fica para a Base Mestre externa.
- Cobre as quatro formas pelas quais dinheiro entra hoje no sistema: venda da secretaria (presencial ou link), crédito/regularização lançado direto na conta, e pedido de lanche/fardamento comprado direto pela família sem passar pela secretaria — todas viram "venda" no export, sem duplicar.
- Nenhum dado é inventado: quando o histórico não tem a informação (desconto, taxa de pagamento via link, NSU/código de autorização de pagamentos antigos, bandeira do cartão, data de liquidação), o campo sai `null` — nunca `0` nem `"Outros"`.
- A exportação valida, por venda: soma dos itens = valor líquido da venda; soma dos pagamentos = valor pago. Divergências não bloqueiam a exportação — entram como aviso no próprio `financeiro.json`.

### Preservado
- **10 funções serverless**; a exportação entrou como uma nova ação dentro do roteador já existente `api/operacoes.js`, não como função nova.
- Firestore Rules byte a byte iguais à RC2.7.63 — a exportação só lê dados, sempre pelo servidor (Admin SDK).
- Nenhum fluxo de venda, checkout ou pagamento existente foi alterado.

## 1.6.0-rc2.7.63 — 28/10/2026

Base: **RC2.7.62**.

### Reforma: Pagamentos e Movimentações viram um extrato único na conta familiar

- **Causa do "ainda tá errado"**: a aba Pagamentos da conta familiar (tela da equipe) buscava em `vendas_online_links` e `pagamentos_checkout` — ou seja, **links gerados e tentativas de checkout**, não dinheiro que de fato entrou. Isso misturava link vencido, tentativa com erro e pagamento nunca concluído junto com pagamentos reais, como se fosse um histórico de recebimentos. O rastro completo de todo dinheiro recebido de verdade — tanto confirmado pela InfinitePay quanto registrado presencialmente pela secretaria (com a composição exata: dinheiro, pix, cartão, taxa de maquininha, NSU) — já vive nos próprios documentos de `movimentos_conta` desde o lançamento original; a aba só não olhava pro lugar certo.
- **A aba Pagamentos foi removida.** Movimentações passa a ser o extrato único da conta familiar.
- Cada linha do extrato agora mostra, sem precisar clicar em "Detalhar": **quanto foi a transação** (já existia), **o que foi pago** (nome dos itens, quando é uma compra) e **como se deu** (InfinitePay, dinheiro, pix, cartão, saldo da conta — mesma tradução já usada no extrato da família no Meu Piaget, agora também na tela da equipe). "Detalhar" continua disponível para o comprovante e a composição completa quando o pagamento foi mesclado entre várias formas.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.62.
- Nenhuma mudança na "Pagamentos pendentes" (links ainda não pagos) — continua no lugar de sempre, separada do extrato de dinheiro já recebido.

## 1.6.0-rc2.7.62 — 28/10/2026

Base: **RC2.7.61**.

### Novo: pagadores salvos por família (conclui o item C do pedido de melhoria do checkout)

- **Lista de pagadores por família, não por aluno** (conforme confirmado): cada vez que um pagamento é feito — lanche, fardamento, crédito, regularização, venda da secretaria — o comprador é automaticamente adicionado (ou tem o contador de uso atualizado) na lista de pagadores da família, identificado pelo telefone. Não exige nenhuma ação extra da família ou da secretaria; a lista vai se formando sozinha a partir dos pagamentos reais, como pedido.
- **No link de venda online (`pagamento.html`)**: antes de preencher os dados do comprador, a família agora vê "Quem vai efetuar o pagamento?" com os pagadores já salvos daquela família (nome + telefone) para escolher — e uma opção "+ Outro pagador" para cadastrar alguém novo. Quando o comprador padrão já salvo bate com um dos pagadores da lista (pelo telefone), ele já vem pré-selecionado.
- **Gestão da lista pela secretaria**: novo botão "Pagadores salvos" no menu Ações da conta familiar, ao lado de "Editar comprador padrão". Abre a lista completa de pagadores da família, com quantas vezes cada um pagou e quando foi a última vez, e permite **editar** ou **remover** qualquer registro (conforme confirmado: secretaria/gestão podem editar e remover).
- Nova subcoleção `pagadores_familia/{responsavelId}/pagadores`, acessada só pelo servidor (Admin SDK) — nenhuma mudança no `firestore.rules` foi necessária.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.61.

## 1.6.0-rc2.7.61 — 27/10/2026

Base: **RC2.7.60**.

### Melhoria: discriminação do que está sendo cobrado no link de venda online (`pagamento.html`)

- A RC2.7.58 já tinha corrigido a discriminação **dentro do link da InfinitePay** (o checkout em si lista a compra e a regularização como itens separados). Mas a tela **antes** disso — `pagamento.html`, "Confira a cobrança", que a família vê primeiro ao abrir o link da secretaria — continuava mostrando só "Valor da compra" e "Pagamento estimado" como dois números diferentes, sem explicar por que eles não batem. Era exatamente o ponto do pedido original: "ele não mostra o que ele acrescentou".
- Agora, quando o link embute saldo em aberto (o pagamento estimado é maior que a compra), aparece uma linha **"Regularização de saldo em aberto"** com a diferença. Quando usa crédito da conta (o pagamento estimado é menor), aparece **"Crédito utilizado"**. Operações puras de crédito/regularização (sem compra junto) continuam com o rótulo único que já tinham, sem mudança.
- Calculado só com os dois totais que a API já retornava — nenhuma mudança no servidor foi necessária.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.60.

## 1.6.0-rc2.7.60 — 27/10/2026

Base: **RC2.7.59**.

### Correção: telefone pré-preenchido, mas travado como inválido, no link de venda online (`pagamento.html`)

- **Este é o bug de telefone que o Lucas relatou originalmente** — só que ele vive numa página diferente das que eu tinha corrigido até aqui. `pagamento.html` é a tela aberta pela família quando a secretaria gera um **link de venda online** (lanche, fardamento, crédito, regularização) e manda pra família — separada do fluxo de "conta familiar" (`openAccountPaymentV141`/`checkoutBuyerStepV157`) que foi corrigido na RC2.7.58/59.
- **Causa raiz**: essa página busca o comprador salvo (`dados_pagamento_responsavel`) e preenche o campo de telefone **direto com o valor salvo no formato canônico `+55DDDNÚMERO`** (12-13 dígitos). Só que a validação própria dessa página (`buyerIssues`) só aceita telefone no formato local — DDD + número, 10 ou 11 dígitos, sem o `+55`. Resultado: toda família que já tinha um comprador salvo via o campo de telefone **pré-preenchido, mas marcado em vermelho como inválido** ("Informe um telefone com DDD"), e precisava apagar e redigitar o número do zero pra conseguir continuar — mesmo o dado já estando certo.
- Corrigido retirando o "+55" do valor antes de mostrar no resumo e no campo editável (mesma lógica de desambiguação por tamanho total já usada em `12-portal-finalization.js`), então agora o campo aparece pré-preenchido no formato que a validação espera e passa direto, sem precisar reditar nada.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.59.

## 1.6.0-rc2.7.59 — 27/10/2026

Base: **RC2.7.58**.

### Correção crítica: loop infinito de "atualização disponível" (tela piscando, URL mudando sozinha)

- **Causa raiz**: todo release bump precisa atualizar duas coisas em paralelo — o `version.json` publicado (que o navegador consulta para saber se há versão nova) e a constante `APP_VERSION_CLEAN`, embutida dentro do próprio `11-bootstrap.js` que é servido dentro da pasta daquele release (é com ela que o navegador compara o que já está rodando). Na RC2.7.58 eu atualizei o `version.json` para `1.6.0-rc2.7.58`, mas esqueci de atualizar a constante dentro dos arquivos JS da própria pasta `releases/1.6.0-rc2.7.58/js/`, que continuaram declarando `1.6.0-rc2.7.57`.
- Resultado: toda vez que a tela carregava, o sistema comparava `1.6.0-rc2.7.58` (do `version.json`) com `1.6.0-rc2.7.57` (hardcoded no próprio bootstrap que acabou de carregar) — viam como diferentes, concluíam que havia uma versão nova disponível e chamavam `location.replace(...)` para recarregar a página com um novo parâmetro `_atualizado` na URL. Só que a página recarregada era a mesma versão quebrada, com a mesma constante desatualizada — então o ciclo se repetia infinitamente. Isso é exatamente o loop relatado: a tela fica carregando, a URL muda sozinha várias vezes (o parâmetro `_atualizado` muda a cada volta) e a tela pisca a cada recarregamento.
- Corrigido atualizando `APP_VERSION_CLEAN` e todas as demais constantes de versão por módulo dentro da pasta do release para `1.6.0-rc2.7.59`, e **adicionado um item de verificação ao processo de release** para nunca mais deixar esse valor desalinhado do `version.json`.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.58.
- Nenhuma mudança funcional além da correção do loop — o conteúdo da RC2.7.58 (comprador, telefone, discriminação do checkout) permanece igual.

## 1.6.0-rc2.7.58 — 27/10/2026

Base: **RC2.7.57**.

### Melhoria: experiência do link de pagamento (comprador, telefone, discriminação do checkout)

- **Modal de pagamento da conta familiar com campos mortos removidos**: `openAccountPaymentV141` (a versão que realmente carrega na tela, em `21-family-shared-experience.js`) tinha campos de nome/telefone/e-mail do comprador e um checkbox "Salvar dados" que pareciam funcionar, mas o botão de confirmação de verdade nunca lia esses campos — quem preenchia ali preenchia em vão. Os dados do comprador já são tratados depois, numa etapa dedicada (`checkoutBuyerStepV157`), que é a que realmente salva e pré-preenche. Removidos os campos mortos; o botão "Gerar pagamento InfinitePay" virou "Continuar" (igual à versão sem family-awareness), e recebeu de volta o `id="v157AccountContinue"` que tinha se perdido nessa versão — sem ele, o botão não mostrava o estado de carregando/desabilitado durante a geração do link.
- **Corrigido um bug real de normalização de telefone**: `normalizePhone` (servidor) decidia se um número já tinha o "+55" olhando só se ele começava com "55" — só que DDD 55 é uma área real (região de Santa Maria/RS), então um número local de 11 dígitos começando em 55 virava um número truncado e errado. Agora a decisão é pelo tamanho total do número (12 ou 13 dígitos = já tem código do país; 10 ou 11 = não tem), não pelo prefixo.
- A edição administrativa do comprador padrão da família (`editar_comprador_padrao`) salvava o telefone exatamente como digitado, sem normalizar — agora usa a mesma `normalizePhone` corrigida, mantendo o mesmo formato canônico em todo lugar que grava `dados_pagamento_responsavel`.
- **Checkout agora discrimina o que está sendo cobrado**: quando um link de pagamento (lanche, fardamento ou venda do catálogo pela secretaria) embute também um saldo em aberto antigo, o link gerado na InfinitePay deixava de informar: o pai via só um valor total, sem saber que uma parte era uma dívida antiga. Agora o link lista dois itens separados — a compra atual e a "Regularização de saldo em aberto" — em vez de um valor único sem explicação.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.57.

## 1.6.0-rc2.7.57 — 27/10/2026

Base: **RC2.7.56**.

### Melhoria: abas do perfil da família com mais detalhe (B4-B7)

- **Lanches**: a aba juntava só a programação de lanche (`ocorrencias_entrega`) e nunca mostrava o consumo avulso da cantina — era exatamente o ponto cego que escondia o risco de duplicidade que investigamos na auditoria da família do João Pedro. Agora os dois aparecem juntos, em ordem cronológica, com data **e hora**, o item e o valor — não só a data, como antes.
- **Pedidos**: ganhou um botão "Detalhar" (reaproveitando a tela de detalhe que já existia, agora também funcionando para pedidos operacionais — mensalidade, evento, negociação —, que antes não tinham suporte).
- **Movimentações**: reorganizada em blocos por dia, estilo extrato bancário — cada bloco mostra as transações daquele dia com o impacto de cada uma no saldo, e fecha com o "Saldo do dia" (o saldo da conta ao final daquele dia).
- **Pagamentos**: quando o pagamento tem uma movimentação correspondente (mesmo NSU), o "Detalhar" agora reaproveita o mesmo detalhamento completo de Movimentações (itens comprados + composição da forma de pagamento), em vez de mostrar só o valor total.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.56.

## 1.6.0-rc2.7.56 — 27/10/2026

Base: **RC2.7.55**.

### Princípio: categoria sempre vem do catálogo; crédito e regularização são mecanismo, não produto

- **Crédito adicionado deixou de contar como categoria de venda** no Relatório por categoria. Ele é uma forma de entrada de saldo, não um produto do catálogo — continua contando normalmente em "Por forma de pagamento" (onde o dinheiro realmente entrou e bate com o extrato do banco), mas não soma mais como se "Crédito" fosse algo vendido. O valor excluído aparece como um aviso separado no relatório ("Crédito adicionado sem produto vinculado no período"), para não desaparecer da visão geral.
- **Regularização de saldo já seguia esse princípio** desde a RC2.7.51 (sempre decomposta nas categorias reais do catálogo que causaram o saldo) — nenhuma mudança necessária aí.
- **"Lançar pendência anterior" agora exige escolher um item real do catálogo**, em vez de descrição livre + um dropdown genérico de tipo (Cantina/Fardamento/Mensalidade/Evento/Serviço/Negociação/Outro). Isso garante que todo lançamento retroativo — usado quando um lançamento da cantina é esquecido e precisa ser registrado depois — carregue a categoria real do catálogo, exatamente como uma venda ao vivo. O relatório passa a enxergar os dois de forma idêntica, sem nenhum tratamento especial para lançamento manual.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.55.

## 1.6.0-rc2.7.55 — 27/10/2026

Base: **RC2.7.54**.

### Correção: "Lançar pendência anterior" sumiu depois da reforma de ações (regressão da RC2.7.54)

- **Causa raiz**: a RC2.7.54 reorganizou os botões de ação da conta familiar para dentro de um menu "Ações", removendo a classe CSS `.v162-student-actions` do HTML. Só que o botão "Lançar pendência anterior" — usado quando um lançamento da cantina é esquecido e precisa ser registrado depois — não vivia nessa tela: ele era **injetado por um observador de mutações do DOM** que procurava essa classe específica. Quando a classe sumiu, o observador parou de encontrar onde injetar, e o botão desapareceu silenciosamente — sem erro, sem aviso.
- Corrigido colocando o botão diretamente no menu "Ações" (junto com "Gerar cobrança", "Registrar pagamento" etc.), em vez de depender de um observador externo adivinhar onde encaixá-lo. Esse botão abre o lançamento retroativo já com categoria (Lanche/Cantina, Fardamento, Mensalidade, Evento, Serviço, Negociação, Outro), fica como "aguardando pagamento" e pode gerar link de cobrança depois pela tela de Cobranças.
- O mesmo observador também reescrevia a aba Movimentações de forma assíncrona (consolidando compra+pagamento numa segunda passada, depois da primeira renderização já ter aparecido crua) — um forte candidato para o bug de "a tela mostra um formato, depois mostra outro" relatado na auditoria da família do João Pedro. Essa consolidação agora é feita direto na primeira renderização da aba, sem segunda passada.

### Melhoria: Agenda da cantina reorganizada por aluno, com o aviso de duplicidade sempre visível

- A lista anterior mostrava um card por lançamento, com colunas apertadas e o valor num texto pequeno e apagado — difícil de ler rapidamente.
- Agora a agenda agrupa tudo por aluno: um card por aluno no dia, com cada item e seu valor, mais o total do dia para aquele aluno.
- O aviso de consumo em duplicidade (RC2.7.53) deixou de depender só da confirmação ao clicar — agora, quando um aluno tem programação de lanche **e** consumo avulso no mesmo dia, isso aparece como um aviso visível direto no card, sem precisar clicar em nada.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.54.

## 1.6.0-rc2.7.54 — 27/10/2026

Base: **RC2.7.53**.

### Correção: duas telas diferentes para a conta do aluno (causa do "abre de um jeito, abre de outro")

- **Causa raiz confirmada**: o sistema tinha **duas implementações inteiras e concorrentes** da tela de conta do aluno — uma mais antiga (V162, cartões simples) e uma mais nova (V172, "Conta familiar", que junta compra+pagamento numa linha, mostra regularização embutida e tem o botão "Emitir PDF"). A maioria dos botões do sistema já apontava para a versão nova, mas um ponto específico — `openSystemEntityV165('aluno', id)`, usado sempre que você clica no **nome de um aluno** em qualquer lugar do sistema (inclusive nos próprios cartõezinhos de nome dentro da tela nova) — ainda chamava a versão antiga, pelo nome fixo. Agora esse ponto aponta para a mesma função que todo o resto do sistema já usa, então não existe mais "a outra tela" para cair.
- A implementação antiga (V162) não foi apagada nesta versão — ficou órfã (nada mais a chama), mas o código continua no repositório. A remoção definitiva fica para uma limpeza futura, depois de confirmar que nada mais depende dela.

### Correção: "Detalhar" de uma movimentação tirava você do perfil da família

- Antes, abrir o detalhe de uma movimentação de dentro da conta familiar e depois fechar aquele detalhe fechava a tela inteira — porque é tecnicamente a mesma janela reaproveitada, sem nenhuma forma de "voltar". Agora o botão de fechar (×), quando você abre um detalhe de dentro da conta familiar, vira "voltar para a conta familiar" em vez de fechar tudo.
- **Importante**: a tela da conta da família continua sendo uma janela flutuante (modal), não uma tela fixa dentro do menu como foi pedido — essa é uma mudança maior, de arquitetura de navegação, que fica para uma etapa seguinte. O que foi resolvido agora é especificamente a perda de contexto ao fechar um detalhe.

### Melhoria: ações da conta familiar agrupadas

- Os botões "Gerar cobrança", "Registrar pagamento", "Bloquear conta", "Editar responsável" etc. estavam todos soltos, lado a lado, poluindo a tela. Agora ficam agrupados sob um único botão "Ações ▾".

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.53.

## 1.6.0-rc2.7.53 — 27/10/2026

Base: **RC2.7.52**.

### Melhoria: alerta cruzado entre consumo avulso e programação de lanche

- **Causa raiz**: "Consumo na cantina" (venda avulsa no balcão) e "Programação de lanche" (pedido agendado, confirmado na Agenda da cantina) são dois sistemas que nunca se falam. Isso abre espaço para o mesmo lanche real ser registrado duas vezes — ex.: o aluno já consumiu algo avulso de manhã, e mais tarde o operador vê o nome dele pendente na Agenda e marca "Entregue" pensando que já serviu, quando na real pode ser a mesma refeição sendo contada de novo.
- Agora, antes de marcar uma entrega programada como Entregue/Ausente/Não entregue, o sistema verifica se o aluno já tem consumo avulso lançado no mesmo dia e, se tiver, mostra um aviso com o que já foi consumido (itens e valor) antes de deixar confirmar. O mesmo vale no sentido inverso: ao lançar um consumo avulso na cantina, se o aluno já tem uma entrega programada pendente ou entregue no dia, o operador é avisado antes de finalizar.
- O aviso **não bloqueia** a operação — é uma confirmação explícita, porque às vezes são mesmo dois itens diferentes no mesmo dia. O objetivo é dar ao operador a informação que falta para decidir, não travar o atendimento.
- Esse alerta, por si só, já ataca a causa da contagem duplicada de estoque de salgados (um salgado físico sendo descontado duas vezes do "disponíveis hoje" por ter sido lançado nos dois sistemas) — ao evitar o lançamento duplicado na origem, não é mais necessário reconciliar os números depois.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.52.

## 1.6.0-rc2.7.52 — 27/10/2026

Base: **RC2.7.51**.

### Melhoria: Gestão/Admin ganham acesso à Agenda da cantina

- A permissão técnica já existia, mas não havia botão no menu de Gestão/Admin para a página "Agenda da cantina" (entregar, marcar ausência, estornar). Agora ela aparece no menu desses dois perfis, junto de "Cantina".

### Melhoria: correção direta de entrega já finalizada, sem fila de aprovação

- **Antes**: quando uma entrega programada já tinha recebido uma situação final (Entregue/Ausente/Não entregue) e precisava ser corrigida, o único caminho era "Solicitar correção" — que apenas gravava um pedido numa coleção (`solicitacoes_correcao_pedido`) que **nenhuma tela do sistema jamais exibia**. Na prática, a correção nunca acontecia.
- **Agora**: qualquer perfil que já acesse a Agenda da cantina (inclusive o próprio operador da cantina, mesmo quando é ele quem cometeu o erro) pode corrigir a entrega na hora, trocando a situação final para outra (ex.: de "Entregue" para "Não entregue", ou vice-versa). A justificativa é **obrigatória** (mínimo de detalhe exigido) e fica gravada tanto no próprio registro da entrega quanto na Auditoria, com quem corrigiu, quando e o motivo.
- A correção recalcula o efeito financeiro e de estoque pela diferença entre a situação antiga e a nova (ex.: se estava "Entregue" — sem efeito financeiro — e vira "Não entregue", credita o valor de volta e libera o salgado reservado; se for o caminho inverso, estorna o crédito e reserva o salgado de novo), em vez de assumir sempre que não havia nenhum efeito anterior.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.51 — o acesso de equipe já é liberado por `staffActive()`, então nenhuma regra precisou mudar para habilitar a correção direta.

## 1.6.0-rc2.7.51 — 09/10/2026

Base: **RC2.7.50**.

### Melhoria: o Relatório por categoria agora mostra o que compõe cada "Regularização de saldo"

- **Pedido**: uma "Regularização de saldo" pode ter origens bem diferentes — uma mensalidade atrasada, um consumo na cantina, um passeio não pago — e o relatório só mostrava o valor regularizado numa categoria genérica, sem dizer o que, de fato, estava sendo quitado.
- A conta do aluno é um saldo corrente único (não existe uma "fatura" por compra), então o sistema não tinha, em lugar nenhum, a informação de "o que gerou esse saldo negativo". A partir de agora, toda vez que uma regularização aparece no relatório (seja feita na secretaria, seja embutida automaticamente numa venda online — RC2.7.50), o sistema reconstrói a origem andando pelo extrato do aluno: soma as compras e consumos mais recentes (mensalidade, cantina, passeio, farda, etc.) até explicar o valor regularizado, parando exatamente no ponto em que a conta esteve zerada da última vez — para nunca misturar com um ciclo de dívida antigo já quitado.
- Resultado: em vez de uma linha única "Regularização de saldo", o relatório agora mostra as categorias reais por trás dela (ex.: "Mensalidade R$ 30,00" + "Lanche / Cantina R$ 6,00"). Quando o histórico não é suficiente para explicar todo o valor (conta muito antiga, por exemplo), o restante aparece como "Regularização de saldo (origem não identificada no histórico)" — para o total nunca deixar de bater.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.50.

## 1.6.0-rc2.7.50 — 09/10/2026

Base: **RC2.7.49**.

### Correção: regularização de saldo paga junto com uma venda online da secretaria sumia do Relatório por categoria

- **Causa raiz**: quando a família (ou a secretaria em nome dela) paga uma venda pelo **link de pagamento online** (checkout da secretaria) e o aluno já tinha um saldo devedor em aberto, o sistema cobra os dois valores juntos num único link da InfinitePay — soma o preço do item (ex.: Passeio) com a dívida em aberto. Só que, ao salvar a venda, o campo "itens" grava apenas o produto comprado; o valor da regularização embutida nunca virava um item nem entrava no total da venda salva. Resultado: o relatório mostrava só o passeio (ex.: R$ 36,00) e a regularização paga junto — que já tinha saído de fato da InfinitePay — ficava invisível. Esse era exatamente o caso do José Otávio: o valor mostrado batia com o item, mas não com o que realmente foi cobrado no pagamento.
- O relatório agora reconstrói esse valor embutido a partir dos totais que a venda já guarda (valor recebido pela InfinitePay, valor bruto dos itens e valor de saldo usado) e o exibe como uma linha própria — **"Regularização de saldo (quitada junto com esta compra)"**, categoria **"Regularização de saldo"** — somada ao valor total do lançamento.
- Corrigido também um problema relacionado: vendas feitas por esse checkout online, quando pagas via InfinitePay, apareciam no relatório rotuladas como **"Saldo da conta"** na forma de pagamento (porque essas vendas não guardam a lista detalhada de pagamentos que as vendas presenciais guardam). Agora a parte paga pela InfinitePay aparece como tal, e só o valor efetivamente descontado do saldo do aluno aparece como "Saldo da conta".

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.49.

## 1.6.0-rc2.7.49 — 09/10/2026

Base: **RC2.7.48**.

### Correção: regularização de saldo e crédito manual não apareciam no Relatório por categoria

- **Causa raiz**: quando a secretaria registra uma "Regularização de saldo" ou um "Crédito adicionado" avulso (sem estar vinculado à compra de um item específico — ex.: a mãe quita uma dívida em aberto, sem comprar nada novo naquele lançamento), o sistema **não cria um documento de venda** para essa operação — só o lançamento financeiro na conta do aluno. Como o Relatório por categoria só lia a coleção de vendas, esses lançamentos simplesmente não apareciam — exatamente o caso relatado: a mãe pagou o passeio (apareceu) e regularizou o saldo da conta separadamente (não apareceu).
- O relatório agora também lê esses lançamentos financeiros sem venda vinculada e os inclui como categorias próprias — **"Regularização de saldo"** e **"Crédito adicionado"** — com a forma de pagamento completa (incluindo mesclado).

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.48.

## 1.6.0-rc2.7.48 — 09/10/2026

Base: **RC2.7.47**.

### Correção: faltava detalhamento em vários lugares e forma de pagamento mesclada não aparecia

- **Caixa da Secretaria**: os movimentos de "Venda em dinheiro" não mostravam nem o nome do aluno nem o que foi vendido — só o valor. Agora cada venda mostra o aluno e um resumo dos itens direto na tabela, além de um botão **"Detalhar"** para ver a composição completa.
- Corrigido um link quebrado: na tela de Gestão (Caixa integrado), o botão **"Venda"** de cada movimento não abria nada, porque usava um formato de identificador que não batia com o esperado. Agora abre corretamente os detalhes da venda.
- A função que abre os detalhes de uma venda agora funciona a partir de qualquer ID de venda, não só das que já estavam carregadas na tela de Vendas — então "Detalhar" passa a funcionar de forma confiável em qualquer lugar do sistema que mostre uma venda.
- **Extrato do aluno** (detalhe de uma movimentação): quando o pagamento foi mesclado (ex.: parte dinheiro, parte Pix), agora mostra a composição completa — antes só aparecia uma forma de pagamento genérica.
- **Relatório por categoria**: além do total por categoria, agora mostra também um quadro **"Por forma de pagamento"** (Dinheiro, Pix · InfinitePay, Cartão, Saldo da conta, etc.) com total de cada uma. O CSV detalhado também ganhou uma coluna com a composição do pagamento de cada venda (ex.: "Dinheiro R$ 60,00 + Pix · InfinitePay R$ 40,00") em vez de só "pagamento combinado".
- Corrigido rótulo que faltava para regularização manual de saldo na secretaria (antes aparecia sem tradução no extrato).

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.47.

## 1.6.0-rc2.7.47 — 06/10/2026

Base: **RC2.7.46**.

### Melhoria: categorias do Relatório por categoria agora seguem o catálogo da escola

- A RC2.7.46 agrupava tudo em 6 categorias fixas (Lanche, Farda, Mensalidade, **Passeio/Evento** — tudo junto —, Negociação, Outros). Isso misturava passeio, gincana e qualquer outro tipo de evento numa única linha.
- O relatório agora resolve a categoria de cada item pela **árvore de categorias do próprio catálogo** (a mesma usada em Catálogo de vendas). Resultado: cada categoria específica que a escola já cadastrou — por exemplo, uma "Gincana" e um "Passeio" criados como categorias diferentes dentro de Eventos — aparece **separada** no relatório, com o nome exato que está cadastrado.
- Produtos/Combos da Cantina continuam consolidados como **"Lanche / Cantina"** (nomes genéricos demais para servirem de categoria própria). Mensalidade, Negociação e Farda continuam com rótulos claros quando não há uma categoria mais específica cadastrada.
- Se quiser separar algo que hoje aparece junto (ex.: criar uma categoria "Gincana" específica dentro de Eventos), é só cadastrar essa categoria em **Catálogo de vendas** e usá-la nos itens — o relatório reflete automaticamente, sem precisar de nova alteração no sistema.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.46.

## 1.6.0-rc2.7.46 — 06/10/2026

Base: **RC2.7.45**.

### Novidade: Relatório de vendas por categoria (escrituração/conferência externa)

- Em **Cobranças e saldos**, novo botão **"Relatório por categoria"**.
- Escolhendo um período (data inicial e final), o sistema consolida todas as vendas confirmadas (já excluindo canceladas) em: **Lanche / Cantina**, **Farda**, **Mensalidade**, **Passeio / Evento**, **Negociação** e **Outros** — com total de lançamentos e valor por categoria.
- Vendas com carrinho misto (ex.: lanche + farda na mesma compra) são divididas item a item, não jogadas inteiras em uma única categoria.
- Botão **"Baixar lista detalhada (CSV)"** exporta cada item de cada venda (data, aluno, categoria, valor, forma de pagamento, canal, ID da venda) — pensado para conferência linha a linha contra extratos externos (ex.: relatório de movimentações da InfinitePay) antes de lançar em outro sistema de contabilidade/escrituração.
- Acesso restrito a Gestão, Secretaria e Admin.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada (ação nova dentro do handler já existente de `resumo-operacional`).
- Firestore Rules byte a byte iguais à RC2.7.45.

## 1.6.0-rc2.7.45 — 28/09/2026

Base: **RC2.7.44**.

### Correção: botão "Cancelar / Estornar" não aparecia para consumo de Cantina

- **Causa raiz**: o consumo lançado em "Lançar na conta do aluno" (Cantina) grava dois documentos — o movimento financeiro (`movimentos_conta`, o que aparece na aba Movimentações) e a venda (`vendas`, usada pelo fluxo de cancelamento). O movimento financeiro **nunca gravava o ID da venda vinculada** (`vendaId`). A tela de detalhe da movimentação usa esse campo para carregar a venda e decidir se mostra o botão "Cancelar / Estornar" — como o campo sempre vinha vazio, o botão adicionado na RC2.7.44 nunca aparecia para esse tipo de consumo, mesmo depois da correção anterior liberar o cancelamento no backend.
- **Correção**:
  - O consumo de Cantina agora grava `vendaId` corretamente no movimento financeiro, então novos lançamentos já saem prontos para cancelamento direto pela tela de Movimentações.
  - Para lançamentos **antigos** (já registrados antes desta correção, como o consumo indevido do dia 23/09), a tela de detalhe agora busca a venda correspondente automaticamente por aluno + data + valor quando o vínculo direto não existe, então o botão "Cancelar / Estornar" passa a aparecer também para eles.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.44.

## 1.6.0-rc2.7.44 — 28/09/2026

Base: **RC2.7.43**.

### Correção: não era possível estornar uma cobrança indevida da Cantina

- **Causa raiz**: o fluxo "Cancelar / Estornar" de uma venda (usado para corrigir vendas lançadas por engano ou duplicadas) só reconhecia vendas de origem `secretaria`/`secretaria_presencial`. Uma cobrança feita pela Cantina em "Lançar na conta do aluno" (ex.: um lanche cobrado por engano quando o aluno já tinha uma programação de lanche pagando o mesmo consumo) fica registrada com origem `cantina` e era **rejeitada** por esse fluxo com o erro "Esta venda não foi registrada como venda presencial da Secretaria...". Não havia nenhuma outra forma de reverter esse tipo de lançamento no sistema.
- O botão de confirmação também exigia declarar "nenhum item foi entregue", o que não fazia sentido para um consumo de cantina genuinamente entregue (o aluno comeu o lanche) — o problema nunca foi a entrega, foi a cobrança duplicada.
- **Correção**:
  - O cancelamento/estorno agora também aceita vendas de origem `cantina`, revertendo corretamente o débito na conta do aluno (e o estoque de salgado, se aplicável), sem mexer no caixa (esse tipo de consumo nunca movimenta caixa).
  - Para consumo de Cantina, a confirmação exigida passou a ser "Cobrança indevida ou duplicada" — mais honesta com o que realmente aconteceu — em vez de "nenhum item foi entregue".
  - O modo de reembolso (para dinheiro/Pix/cartão devolvido ao pagador) foi bloqueado para consumo de Cantina, já que esse tipo de venda é sempre pago com saldo da conta, nunca com pagamento externo.
  - A tela de **detalhe de uma movimentação** (extrato do aluno) agora mostra diretamente o botão **"Cancelar / Estornar"** quando a movimentação está ligada a uma venda cancelável — antes só existia esse botão na lista de Vendas, obrigando a Gestão/Secretaria a localizar a venda separadamente por ID.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.43.
- Nenhuma mudança de comportamento para o fluxo já existente de vendas da Secretaria.

## 1.6.0-rc2.7.43 — 17/09/2026

Base: **RC2.7.42**.

### Correção: botão de desbloqueio não aparecia para conta bloqueada pelo fechamento semanal

- **Causa raiz**: a tela que abre hoje ao clicar em um aluno (perfil / "Conta familiar") tem um botão único de bloquear/desbloquear conta. Ele só verificava a flag de bloqueio **manual** (`bloqueioManual`) para decidir o texto do botão e a ação — ignorando os outros dois motivos de bloqueio existentes no sistema: bloqueio automático do **fechamento semanal** (`bloqueioSaldoSemanal`) e bloqueio por **limite** (`bloqueadoPorLimite`). Resultado: uma conta bloqueada pelo fechamento semanal mostrava o selo "Conta bloqueada" no topo da tela, mas o botão logo abaixo continuava dizendo "Bloquear conta" (como se estivesse liberada) — sem nenhuma forma de desbloquear por ali.
- O botão agora usa a mesma verificação já usada no selo (`familyAccountBlockedV174`, que considera os três motivos de bloqueio). Com isso, sempre que a conta estiver bloqueada por qualquer motivo, o botão mostra **"Desbloquear conta"** e, ao clicar, remove os três bloqueios de uma vez (reaproveitando a função `toggleManualBlock` já existente desde a RC2.7.33).
- Essa é a tela alcançada tanto ao clicar diretamente no aluno quanto pelo botão "Ver conta" em **Cobranças**, então a correção cobre os dois caminhos.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.42.

## 1.6.0-rc2.7.42 — 14/09/2026

Base: **RC2.7.41**.

### Correção: venda em dinheiro duplicada no caixa sem duplicar no aluno

- **Causa raiz identificada**: em uma venda paga **100% em dinheiro** (sem usar saldo do aluno e sem gerar dívida), o saldo do aluno antes e depois da operação é matematicamente igual (o pagamento em dinheiro cobre exatamente o valor da compra). A trava de segurança existente no backend (`registerInPersonOperation`) só bloqueia uma segunda tentativa comparando o saldo do aluno antes/depois — e como esse saldo não muda nesse tipo de venda, uma segunda tentativa (duplo clique, nova tentativa após timeout de rede, ou reabertura do rascunho de venda salvo) passava pela trava sem ser barrada. O caixa em dinheiro (`movimentos_caixa`/`saldoEsperadoAtualCentavos`) é incrementado a cada chamada, então duplicava; a conta do aluno não mostrava duplicidade porque, mesmo duplicada, cada lançamento individual tinha efeito líquido zero no saldo dele.
- **Correção**: `registerInPersonOperation` agora aceita uma chave de idempotência (`operationId`) opcional enviada pelo front-end. Antes de aplicar qualquer efeito financeiro, a transação verifica se aquela operação já foi registrada; se já foi, a chamada é tratada como duplicata e nenhum novo lançamento é criado (nem venda, nem movimento de caixa, nem auditoria/notificação repetida).
- A tela **Vendas da secretaria** (venda presencial/online) agora gera um `operationId` estável por venda, inclusive quando o rascunho salvo automaticamente é retomado após um problema de conexão — evitando duplicar a mesma venda mesmo em reenvios manuais.
- O botão **Confirmar recebimento** de "Registrar pagamento presencial" (Caixa → conta do aluno) não tinha proteção contra duplo clique; agora desabilita durante o envio, como já acontece nas demais telas de operação financeira, e também usa a nova chave de idempotência.
- **Como corrigir uma venda que já foi duplicada antes desta correção**: abra a venda duplicada em **Vendas** → clique na venda → **Cancelar / Estornar** → **Pagamento não foi recebido / venda lançada por engano** → motivo **"Registro duplicado"**. Esse fluxo já existia no sistema e desfaz corretamente o efeito no caixa em dinheiro daquela venda específica, preservando a venda original.

### Preservado
- **10 funções serverless**; nenhuma função nova foi criada.
- Firestore Rules byte a byte iguais à RC2.7.41.
- Nenhuma mudança de comportamento para quem não envia `operationId` (compatibilidade retroativa total).

## 1.6.0-rc2.7.41 — 11/08/2026

Base: **RC2.7.40**.

### Hotfix: erro `Cannot read properties of null (reading 'id')` ao fechar pedido de lanche
- Causa: no fluxo de programar lanche para mais de um aluno numa mesma venda (`captureSaleSnackV172`/`captureParentSnackV172`), o aluno de destino não era encontrado e a função tentava montar o item do carrinho mesmo assim, quebrando ao ler `student.id` de um valor nulo.
- Corrigido com uma validação explícita, que agora mostra uma mensagem clara ("Não foi possível identificar o aluno desta programação...") em vez do erro técnico cru.
- Também reforçada a proteção contra duplo clique no botão "Adicionar ao carrinho"/"Revisar pedido" desse fluxo — não tinha nenhuma trava nas três camadas de função que esse botão atravessa, mesma categoria do bug já corrigido no caixa (RC2.7.38).

## 1.6.0-rc2.7.40 — 11/08/2026

Base: **RC2.7.39**.

### Hotfix: cancelar movimento não refletia direito no saldo nem na tela de gestão
- Causa raiz: `cashEffectV164` (tela da secretaria) e `v165CashEffect` (Auditoria do caixa, usada pela gestão) **recalculam** o efeito de cada movimento a partir do tipo/valor toda vez que a tela é montada — nenhuma delas sabia que um movimento podia estar marcado como cancelado. Resultado: mesmo com o campo de saldo já ajustado na hora do cancelamento (RC2.7.38), qualquer nova consulta — inclusive a própria tela da secretaria depois de atualizar — recontava o movimento cancelado como se estivesse ativo, e a tela de gestão nunca teve nenhuma noção de cancelamento.
- As duas funções agora retornam efeito zero para um movimento cancelado, então o saldo esperado, entradas, saídas, sangrias e despesas ficam corretos em qualquer tela que consultar os movimentos, de forma consistente.
- A tabela de auditoria da gestão agora também mostra visualmente quando um movimento foi cancelado (selo "Cancelado", valor original riscado, e quem/quando cancelou) — antes ela não distinguia em nada um movimento cancelado de um ativo.

## 1.6.0-rc2.7.39 — 11/08/2026

Base: **RC2.7.38**.

### Hotfix urgente: "Caixa da Secretaria" não abria (`safeJs is not defined`)
- Regressão introduzida na RC2.7.38: o botão "Cancelar" adicionado à lista de movimentos usava uma função (`safeJs`) que existe em outros arquivos do sistema, mas não nesse — cada arquivo só enxerga suas próprias funções internas, então a tela inteira quebrava ao tentar montar a lista de movimentos.
- Corrigido usando o mesmo padrão que o próprio arquivo já usa em outros botões (inserir o ID do Firestore direto, sem função de escape — são IDs gerados pelo sistema, sempre seguros).

## 1.6.0-rc2.7.38 — 11/08/2026

Base: **RC2.7.37**.

### Hotfix: sangria/movimento de caixa duplicado ao clicar duas vezes
- Diagnóstico: **foi falha do sistema, não erro da secretária.** O botão "Confirmar saída"/"Confirmar entrada" não tinha nenhuma proteção contra clique duplo — cada clique disparava um lançamento novo e independente. Se o clique parecesse não ter respondido (rede lenta, etc.) e a pessoa clicasse de novo, o sistema registrava dois movimentos idênticos sem nenhum aviso.
- Corrigido: o botão agora desabilita e mostra "Registrando..." assim que clicado, e só volta a ficar disponível se der erro.

### Melhoria: cancelar um lançamento manual de caixa antes de fechar
- Adicionada a opção **"Cancelar"** em cada entrada/saída manual (sangria, despesa, entrada manual) na tela "Caixa da Secretaria", disponível enquanto o caixa está aberto e você é o responsável atual.
- Cancelar ajusta o saldo esperado do caixa na hora e marca o lançamento como "Cancelado" na lista — o registro não é apagado (fica visível e sinalizado, preservando a auditoria), e o valor deixa de contar no saldo. Movimentos gerados pelo próprio sistema (vendas, abertura de caixa, estornos) não aparecem com essa opção, só os lançamentos manuais.

## 1.6.0-rc2.7.37 — 11/08/2026

Base: **RC2.7.36**.

### Hotfix: vendas lançadas pela cantina na conta do aluno apareciam sem o nome
- `registerAccountConsumption` (tela "Lançar na conta do aluno", usada pelo operador da cantina em Atendimento) gravava a venda e o movimento financeiro só com o `alunoId` — sem o nome, turma ou matrícula do aluno. A lista de Vendas usa o nome como referência principal e só cai pro ID interno quando não acha nada; sem o nome gravado e sem a lista de alunos carregada, ela mostrava algo como "aluno_250603" no lugar do nome. O nome que aparecia embaixo (ex: "Ruan de Jesus Silva") era o **operador da cantina**, não o aluno.
- Corrigido: a venda e o movimento agora gravam nome, turma e matrícula do aluno, do mesmo jeito que os outros fluxos de venda já fazem.
- Reforço geral: `ensureStaffCommerceV221` (usada antes de abrir Vendas, Produtos, Configurações e Atendimento) agora também garante que a lista de alunos está carregada, então mesmo vendas antigas sem o nome gravado direto no registro vão exibir o nome certo pelo cadastro do aluno, em vez de cair no ID.

## 1.6.0-rc2.7.36 — 11/08/2026

Base: **RC2.7.35**.

### Hotfix: perfil do aluno sem nome ao abrir pela Auditoria do caixa
- Ao abrir "Auditoria do caixa" → "Períodos de responsabilidade" → clicar em "Aluno" numa movimentação, o perfil que abria mostrava o ID interno do aluno no lugar do nome, e turma/matrícula em branco — porque essa tela nunca garantia que a lista de alunos (`state.students`) estivesse carregada antes de tentar montar o perfil.
- `openStudentDetailsV162` (o perfil correto/único usado em todo o sistema — não existe um "perfil diferente", era esse mesmo, só sem os dados do aluno carregados) agora garante que a lista de alunos está carregada antes de montar a tela, não importa de qual tela você chegou até ele.
- A tela de auditoria de caixa também passa a carregar essa lista antes de montar a tabela de movimentações, então os links "Aluno" já mostram o nome certo, não um rótulo genérico.

## 1.6.0-rc2.7.35 — 11/08/2026

Base: **RC2.7.34**.

### Hotfix: tela de Pedidos não sincronizava as baixas da cantina para secretaria/gestão
- `loadUnifiedOrdersV166` (tela "Pedidos" usada por secretaria/gestão) só busca dados novos do Firestore na primeira vez que é aberta na sessão. Depois disso, nenhuma ação — nem mesmo a própria secretaria mudando o status de um pedido — forçava uma nova busca; a tela só redesenhava o que já estava em memória. Resultado: quando a cantina dava baixa numa entrega, quem já tinha essa tela carregada só via a atualização recarregando a página inteira.
- Adicionado um botão **"Atualizar"** no topo da tela de Pedidos.
- As ações que mudam o status de um pedido (secretaria atualizando fardamento/serviço, cantina confirmando ou não uma entrega) agora forçam a lista a buscar dado novo em vez de só redesenhar o estado antigo.

## 1.6.0-rc2.7.34 — 11/08/2026

Base: **RC2.7.33**.

### Hotfix: lista de Cobranças/contas bloqueadas incompleta e sem opção de Relatório
- `loadAllFinancialAccountsV221` (usada pela tela de Cobranças ao filtrar "Contas bloqueadas" ou "Saldo em aberto") só consultava a coleção `contas_responsaveis` (contas de família já consolidada). Alunos cuja conta ainda está em `contas_alunos` — sem responsável financeiro vinculado — ficavam completamente de fora da lista, não importa o quanto estivessem bloqueados ou negativos. A função agora busca as duas coleções e junta o resultado.
- Adicionado o botão **"Relatório"** direto nas linhas da lista de Cobranças (contas com saldo em aberto/bloqueadas), do mesmo jeito que já existe dentro da tela "Ver conta" — antes era preciso abrir a conta do aluno individualmente pra chegar até essa opção.

## 1.6.0-rc2.7.33 — 11/08/2026

Base: **RC2.7.32**.

### Hotfix: "Remover bloqueio" não desbloqueava de verdade
- Uma conta pode ficar bloqueada por três motivos independentes: bloqueio manual da secretaria, limite de fiado estourado numa compra, ou bloqueio do fechamento semanal. O botão existente só desligava o bloqueio manual — se o motivo fosse um dos outros dois, a conta continuava bloqueada mesmo depois de clicar em "Remover bloqueio".
- O botão na tela de conta do aluno agora mostra "Desbloquear conta" sempre que há qualquer tipo de bloqueio ativo, e ao clicar limpa os três motivos de uma vez — pensado justamente para o caso de uma negociação/decisão interna liberar o aluno independente da causa original do bloqueio.

## 1.6.0-rc2.7.32 — 11/08/2026

Base: **RC2.7.31**.

### Melhoria: link de pagamento junto com o Relatório de valores em aberto
- Investigado o relato de que o PDF "não emite" para alunos com conta bloqueada: o PDF sempre foi gerado normalmente (sem erro), mas o link dentro dele apontava só para a página inicial genérica do Meu Piaget — sem nenhum link de pagamento de verdade.
- O único lugar que já reunia PDF + link de regularização lado a lado era o painel de Fechamento semanal, que só cobre contas que passaram por aquele fechamento — uma conta bloqueada no meio da semana por estourar o limite numa compra não aparecia lá até o próximo fechamento.
- Adicionado o botão **"Gerar link de pagamento"** na tela de Relatório (`generateReport`, disponível para qualquer aluno com saldo em aberto, bloqueado ou não), reaproveitando a mesma função que já gera o link no painel semanal (`openAccountPaymentV141`). O link não foi embutido dentro do PDF em si — ele expira em 24h e o PDF pode ficar salvo/impresso por mais tempo que isso; o botão gera um link novo, sempre válido, no momento em que é clicado.

## 1.6.0-rc2.7.31 — 11/08/2026

Base: **RC2.7.30**.

### Hotfix: autorização de consumo da secretaria não chegava na cantina
- A tela "Autorização de consumo" (usada pela secretaria/gestão para liberar um aluno a consumir sem saldo, até um limite) só gravava os campos `consumoCreditoAutorizado`/`limiteConsumoCentavos` no cadastro do aluno.
- A checagem real feita no caixa da cantina (`registerAccountConsumption`) e o resumo de conta em qualquer tela (`getAccount`) sempre leram `autorizadoSemSaldo`/`limiteFiadoCentavos` da conta financeira — um documento e campos completamente diferentes, nunca atualizados por essa tela.
- Resultado: a secretaria autorizava, via o toast de sucesso parecia ter funcionado, mas a cantina continuava vendo a conta bloqueada (ou com o limite antigo).
- `/api/gestao-familias` (`configurar_consumo_aluno`) agora espelha a autorização/limite na conta financeira do aluno na mesma chamada, exatamente como a permissão dada pelo próprio responsável no Meu Piaget já fazia. Continua respeitando a regra existente: se o responsável já assumiu o controle da autorização pelo Meu Piaget, a escola não pode mais sobrescrevê-la.

## 1.6.0-rc2.7.30 — 11/08/2026

Base: **RC2.7.29**.

### Hotfix: perfil cantina sem produtos no Atendimento
- A otimização de leitura que decide quais páginas pré-carregam o catálogo de produtos antes de renderizar (`STAFF_COMMERCE_PAGES`, introduzida na RC2.7.25) incluía `vendas`, `produtos` e `config`, mas não `atendimento` — a tela principal do perfil cantina. Resultado: o catálogo nunca era carregado para esse perfil, deixando "Venda rápida em dinheiro" e "Lançar na conta do aluno" sem nenhum produto pra selecionar.
- `atendimento` foi adicionado à lista de páginas que pré-carregam o catálogo.

## 1.6.0-rc2.7.29 — 11/08/2026

Base: **RC2.7.28**.

### Hotfix: histórico de Vendas da secretaria "travando"/mostrando poucos registros
- Trocar de aba no histórico de vendas (Todas/Presenciais/Online/Pendentes/Concluídas/Canceladas) descartava toda a paginação já carregada e buscava só os 50 registros mais recentes de cada fonte (vendas, links online, checkouts) de novo — inclusive ao voltar para "Todas". Agora a troca de aba é só um filtro em cima do que já foi carregado, sem nova consulta ao Firestore.
- Ao finalizar uma venda nova, a tela às vezes não buscava dado novo e só redesenhava o que já estava em memória. Agora a confirmação de uma venda força a atualização real da lista.
- Reduz de forma relevante o volume de leituras do Firestore nessa tela, já que trocar de aba deixou de custar uma nova consulta.

### Hotfix: fechar/cancelar "Nova venda" caía numa página de vendas errada
- O botão de fechar (X) e o de cancelar do assistente de nova venda chamavam uma versão antiga da tela de vendas (sem abas/filtro), diferente da que é exibida normalmente. Agora usam a mesma função da tela atual, preservando a aba em que o usuário estava — igual já acontecia ao concluir uma venda com sucesso.

### Hotfix: lançamento manual/retroativo não fechava como pago
- Quando uma pendência manual/retroativa era paga (link de regularização de saldo), o saldo da família era creditado corretamente, mas o lançamento e o pedido de origem continuavam marcados como "aguardando pagamento" para sempre.
- Ao confirmar um pagamento de entrada de conta (`entrada_conta_aluno`, InfinitePay ou reconciliação manual), o servidor agora busca as pendências manuais em aberto daquele aluno e quita as mais antigas primeiro, até o valor pago se esgotar, marcando `lançamentos_manuais`, o pedido de origem (`pedidos_operacionais`/`pedidos_farda`) e o movimento de conta correspondentes como `pago` na mesma transação do crédito de saldo.
- Consulta limitada e pontual (só no momento da confirmação do pagamento), sem impacto relevante no volume de leituras do Firestore.

## 1.6.0-rc2.7.28 — 11/08/2026

Base: **RC2.7.27**.

### Hotfix: venda presencial de fardamento
- Corrigido `ReferenceError: nome is not defined` em `addUniformStockRequirement()`.
- O requisito de estoque da farda agora grava corretamente `nome: name`.
- Incluído teste de execução da normalização de uma venda presencial de camisa, com preço e estoque de variação simulados.

### Hotfix: Cancelar / Estornar
- Corrigido `ReferenceError: detalhes is not defined` no envio do cancelamento pelo frontend.
- O campo visual `details` agora é enviado ao backend como `detalhes: details`.
- Preservado o fluxo da RC2.7.26 para corrigir, durante o cancelamento, entrega marcada como `entregue` por engano.

### Meu Piaget: leitura familiar segura pelo backend
- Criada uma camada de dados do portal dentro da função física já existente `/api/familias`, via `?modulo=dados`.
- A sessão familiar HttpOnly é validada no servidor; o servidor deriva novamente o responsável e os alunos vinculados e não confia em IDs enviados pelo navegador para definir propriedade dos dados.
- Movimentações/histórico, pedidos, pagamentos pendentes, avisos da página inicial, programação de lanches e notificações passam a usar a camada familiar segura onde havia consultas diretas suscetíveis a `Missing or insufficient permissions`.
- Abrir notificação, marcar uma notificação como lida e marcar todas como lidas também passam pelo backend no Meu Piaget.
- Acesso da equipe continua usando os caminhos já existentes; a mudança é específica ao modo responsável.
- Nenhuma Firestore Rule foi ampliada para contornar o erro.

### Infraestrutura preservada
- 10 funções físicas em `/api` — abaixo do limite de 12 observado no Vercel Hobby.
- `firestore.rules` byte a byte igual à RC2.7.27.
- Marco Zero não alterado.
- Núcleo de checkout/InfinitePay e webhook não alterados.
- Consolidação de endpoints da RC2.7.25 preservada.
