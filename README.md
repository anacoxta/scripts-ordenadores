# Ordenador da lista de desejos da Shein

A Shein oferece uma opção para ordenar a lista de desejos por preço, mas a ordem nem sempre considera os descontos exibidos nos cards. Este script carrega os produtos da lista e os reorganiza pelo preço mostrado, do menor para o maior.

Produtos esgotados ficam no fim. Se o preço de algum produto disponível não for reconhecido, ele fica depois dos produtos com preço e antes dos esgotados; o console avisa quantos ficaram nessa situação.

## Como usar

1. Abra sua lista de desejos da Shein no navegador e entre no Modo Mobile pelo painel Inspect (Inspecionar). Se quiser, aplique os filtros da lista antes de continuar.
2. Abra o console do navegador.
3. Copie todo o conteúdo de `script-ordenador-shein.js`, cole no console e execute.
4. Aguarde a mensagem de conclusão. As mensagens do script começam com `[ScriptShein]`, para facilitar a busca no console.
5. Confira se a quantidade de produtos encontrada corresponde à quantidade da sua lista ou do filtro escolhido.

Mantenha a aba aberta e evite interagir com os cards durante o carregamento. Para interromper a execução, digite no console:

```js
window.__sheinWishlistSorter.stop();
```

No teste de 30/11/2026, a Shein carregou 1.800 produtos em 7 minutos e 30 segundos. O tempo pode variar conforme a lista e a conexão.

## Como funciona

O script rola a página aos poucos para carregar os cards. Ao encontrar a seção de recomendações “Você também pode gostar”, que fica depois do final da lista de desejos, ele para de descer e espera para verificar se a wishlist terminou de carregar. Depois, remove a seção de recomendações da página, lê os preços e organiza os cards em um grid.

O valor usado é o preço exibido no card, inclusive quando aparece como “Estimado”. Ele pode ser diferente do valor final no carrinho. A espera ajuda a identificar o fim da lista, mas uma resposta muito lenta ainda pode chegar depois; por isso, confira o total informado no console.

As alterações são temporárias e acontecem na página aberta. Recarregue a página para voltar à organização da Shein e recuperar as recomendações. Mudanças na estrutura do site podem impedir o script de encontrar os cards ou os preços.

## Estrutura da lista na Shein

Na versão analisada da página mobile em 30/11/2026, a Shein distribui os cards em duas colunas separadas dentro de um mesmo container:

```text
+--------------------------------------------------------------+
|                  container (.waterfall)                      |
|  +--------------------------+  +--------------------------+  |
|  |      coluna esquerda     |  |      coluna direita      |  |
|  |    (.waterfall-column)   |  |    (.waterfall-column)   |  |
|  |                          |  |                          |  |
|  |  +-------------------+   |  |  +-------------------+   |  |
|  |  |  card do produto  |   |  |  |  card do produto  |   |  |
|  |  | (.waterfall-item) |   |  |  | (.waterfall-item) |   |  |
|  |  +-------------------+   |  |  +-------------------+   |  |
|  |  +-------------------+   |  |  +-------------------+   |  |
|  |  |  card do produto  |   |  |  |  card do produto  |   |  |
|  |  | (.waterfall-item) |   |  |  | (.waterfall-item) |   |  |
|  |  +-------------------+   |  |  +-------------------+   |  |
|  |                          |  |                          |  |
|  |        ...etc...         |  |        ...etc...         |  |
```

Depois de carregar a lista, o script move os cards para a primeira coluna e a transforma em um grid. A segunda coluna fica escondida. A seção de recomendações usa as mesmas classes mas é excluída da ordenação.

## Configurações

No início do script, o objeto `settings` permite ajustar os intervalos entre rolagens e verificações, a quantidade de verificações no fim da lista, o limite de rolagens e o espaçamento entre cards. Se os produtos demorarem para carregar, aumente os intervalos.
