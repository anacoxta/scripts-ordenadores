# Ordenador da lista de desejos do AliExpress

Assim como a lista de desejos da Shein, a do AliExpress também tinha problemas para organizar os produtos por preço. E eu, que só queria fazer minhas pechinchas na tranquilidade, agora tenho mais um site para ordenar na força do ódio.

Este script carrega os produtos disponíveis e reorganiza os cards pelo preço principal exibido, do menor para o maior. Os itens descontinuados já ficam em uma seção separada no fim da lista e continuam lá, fora da ordenação.

Se o preço de algum produto disponível não for reconhecido, ele fica depois dos produtos com preço. O console informa quantos ficaram nessa situação.

## Como usar

1. Abra no navegador a lista de desejos do AliExpress que você quer organizar;
2. Abra o console pelo painel Inspect (Inspecionar) do navegador;
3. Copie todo o conteúdo de `script-ordenador-aliexpress.js`, cole no console e execute;
4. Aguarde a mensagem de conclusão. As mensagens do script começam com `[ScriptAE]`, para facilitar a busca no console;
5. Confira a quantidade de produtos organizados e, se possível, compare com a quantidade mostrada pelo AliExpress.

Mantenha a aba aberta e evite interagir com os cards durante o carregamento. Para interromper a execução, digite no console:

```js
window.__aliExpressSorter.stop();
```

No teste de 01/12/2026, o script processou e organizou cerca de 2.200 produtos em 2 minutos e 35 segundos com as configurações padrão. O tempo pode variar conforme a lista e a conexão. O console também mostra o tempo de execução ao final.

## Como funciona

O script rola a página aos poucos para carregar os cards. Quando encontra o início da seção “Itens descontinuados”, ele para de descer e espera para verificar se os últimos produtos disponíveis carregaram. Se não houver itens descontinuados, o script usa o fim da área de rolagem como referência. Com as configurações padrão, ele faz seis verificações sem mudanças antes de encerrar o carregamento.

Depois, lê o preço principal dos cards disponíveis e os reorganiza na própria lista. Os preços riscados e textos como “Poupe” ou “R$ XX,XX OFF após adicionado à sua Lista” não entram no cálculo.

Quando consegue identificar o total de itens e a quantidade de descontinuados informados pelo site, o script calcula quantos produtos disponíveis deveria encontrar e compara esse número com a quantidade organizada. Nas listas de desejo específicas, o total pode aparecer apenas na tela anterior; nesse caso, o console avisa que não conseguiu fazer a comparação automaticamente. Mas na lista de desejos mãe, com todos os produtos, o cálculo das quantidades é feito automaticamente.

A espera ajuda a identificar o fim do carregamento, mas uma resposta muito lenta ainda pode chegar depois. Por isso, confira a quantidade informada no console.

> [!WARNING]
> As alterações feitas pelo script são temporárias e acontecem apenas na página aberta. Ao recarregar, a lista volta à organização do AliExpress. Mudanças na estrutura do site também podem impedir o script de encontrar os produtos ou os preços.

## Configurações

No início do script, o objeto `settings` permite ajustar os intervalos entre rolagens e verificações, a quantidade de verificações no fim da lista e o limite de rolagens. Se os produtos demorarem para carregar, aumente os intervalos.

## Estrutura da lista no AliExpress

Na versão analisada da página em 01/12/2026, os cards disponíveis ficam diretamente dentro do container `.infinite-scroll-component`. A seção de itens descontinuados fica no mesmo nível desses cards, mas tem seu próprio container:

```text
.infinite-scroll-component (lista)
|
|-- container do produto disponível
|   `-- card do produto
|
|-- container do produto disponível
|   `-- card do produto
|
|-- ...
|
`-- container de itens descontinuados
    |-- título e botão "Apagar tudo"
    |-- container do produto descontinuado
    `-- ...
```

Os containers dos produtos disponíveis e descontinuados usam a mesma classe. Para não misturar os dois grupos, o script seleciona apenas os cards disponíveis que são filhos diretos da lista. A seção de descontinuados não é movimentada.
