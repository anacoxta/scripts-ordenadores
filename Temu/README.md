# Ordenador da lista de desejos da Temu

Depois da Shein e do AliExpress, chegou a vez da Temu entrar para a coleção de sites que me impedem de fazer pechincha tranquilinha. Este script carrega os produtos da lista de desejos da Temu e os organiza pelo preço exibido nos cards, do menor para o maior (porque a Temu aparentemente não acha que seria útil oferecer esta opção).

Os itens indisponíveis ficam em uma seção separada, depois dos produtos disponíveis, e não entram na ordenação. Se o preço de algum produto não for reconhecido, ele fica no fim dos disponíveis. O console informa quantos ficaram nessa situação.

## Como usar

1. Abra sua lista de desejos da Temu no navegador;
2. Abra o console pelo painel Inspect (Inspecionar) do navegador;
3. Copie todo o conteúdo de `script-ordenador-temu.js`, cole no console e execute;
4. Aguarde a mensagem de conclusão. As mensagens do script começam com `[ScriptTemu]`, para facilitar a busca no console;
5. Confira se a quantidade de produtos organizados corresponde à quantidade da sua lista.

Mantenha a aba aberta e evite interagir com os cards durante o carregamento. Para interromper a execução, digite no console:

```js
window.__temuSorter.stop();
```

No teste de 04/12/2026, o script organizou 130 produtos em 21 segundos, com o intervalo entre rolagens ajustado para 200 ms. O tempo pode variar conforme a lista, a conexão e as configurações. O console também mostra o tempo de execução ao final.

## Como funciona

O script rola a página aos poucos para carregar os cards. Ao encontrar a seção “Itens indisponíveis”, ele para de descer e espera para verificar se os últimos produtos disponíveis carregaram. Se essa seção não aparecer, usa o fim da página como referência. Com as configurações padrão, são feitas seis verificações sem mudanças antes de encerrar o carregamento.

Depois, o script lê o preço principal no `aria-label` de cada card e reorganiza os produtos na própria lista. PVR, preços riscados e informações de quantidade vendida não entram no cálculo.

A espera ajuda a identificar o fim do carregamento, mas uma resposta muito lenta ainda pode chegar depois. Por isso, confira a quantidade informada no console.

> [!WARNING]
> As alterações feitas pelo script são temporárias e acontecem apenas na página aberta. Ao recarregar, a lista volta à organização da Temu. Mudanças na estrutura do site também podem impedir o script de encontrar os produtos ou os preços.

## Configurações

No início do script, o objeto `settings` permite ajustar os intervalos entre rolagens e verificações, a quantidade de verificações no fim da lista e o limite de rolagens. Se os produtos demorarem para carregar, aumente os intervalos.

## Estrutura da lista na Temu

Na versão analisada em 04/12/2026, os cards disponíveis ficam dentro de um container flex. A seção de itens indisponíveis aparece depois desse container:

```text
.yD3dDCPG (container dos produtos disponíveis)
|
|-- ._2HtH14qz._2_8SADWR (card de produto)
|   `-- span._1CPgesKt (preço no aria-label)
|
|-- ._2HtH14qz._2_8SADWR (card de produto)
|   `-- span._1CPgesKt (preço no aria-label)
|
`-- ...

._3awcr1uV (seção de itens indisponíveis)
`-- .WlhVl385 (título e quantidade)
```

O script organiza apenas os cards que são filhos diretos do container dos produtos disponíveis. A seção de indisponíveis permanece fora da ordenação.
