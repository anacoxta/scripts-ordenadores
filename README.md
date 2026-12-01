# Ordenador da lista de desejos da Shein

A Shein oferece uma opção para ordenar a lista de desejos por preço, mas a ordem nem sempre considera os descontos exibidos nos cards. Costuma ficar a maior bagunça. Juro, UÓ demais. Eu, como consumidora, fico pistola por não poder fazer pechincha em paz por causa deste serviço porco da Shein kkkkk. Então este script foi criado rapidinho para carregar os produtos da wishlist e os reorganizar pelo preço mostrado, do menor para o maior (como já deveria ser, né?).

Produtos esgotados são jogados para o fim da lista. E se o preço de algum produto disponível não for reconhecido, ele fica depois dos produtos com preço e antes dos esgotados. É possível conferir no console quantos ficaram nessas situações.

## Como usar

1. Abra sua lista de desejos da Shein no navegador e entre no Modo Mobile pelo painel Inspect (Inspecionar);
   - Se quiser, aplique os filtros próprios da Shein na lista antes de continuar;
2. Abra o console do navegador;
3. Copie todo o conteúdo de `script-ordenador-shein.js`, cole no console e execute;
4. Aguarde a mensagem de conclusão;
   - As mensagens do script começam com `[ScriptShein]` para facilitar a busca no console;
5. Confira no console se a quantidade de produtos encontrada corresponde à quantidade da sua lista ou do filtro escolhido.

Mantenha a aba aberta e evite interagir com os cards durante o carregamento. Para interromper a execução, digite no console:

```js
window.__sheinWishlistSorter.stop();
```

No teste de 30/11/2026, a Shein carregou 1.800 produtos em 7 minutos e 30 segundos. O tempo pode variar conforme a lista e a conexão.

## Como funciona

O script rola a página aos poucos para carregar os cards dos produtos, que aparecem conforme a lista é percorrida. Ao encontrar a seção de recomendações “Você também pode gostar”, que fica depois do final da lista de desejos, o script para de descer e verifica se a wishlist terminou de carregar. Depois, remove a seção de recomendações da página, lê os preços dos itens da wishlist e organiza os cards em um grid.

O valor usado é o preço exibido no card, inclusive quando aparece como “Estimado”. Ele pode ser diferente do valor final no carrinho. A espera ajuda a identificar o fim da lista, mas uma resposta muito lenta ainda pode chegar depois; por isso, confira o total informado no console.

> [!WARNING]
> As alterações feitas pelo script são temporárias e acontecem apenas na versão da página aberta atualmente. Ao recarregar a página, a lista volta à organização da Shein. Além disso, mudanças na estrutura do site no futuro podem impedir o script de encontrar os produtos ou os preços.

## Configurações

No início do script, o objeto `settings` permite ajustar os intervalos entre rolagens e verificações, a quantidade de verificações no fim da lista, o limite de rolagens e o espaçamento entre cards. Se os produtos demorarem para carregar, aumente os intervalos.

## Estrutura da lista na Shein

Na versão analisada da página mobile em 30/11/2026, a Shein distribui os produtos da lista de desejos em duas colunas separadas dentro de um mesmo container, assim:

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
|  |           ...            |  |           ...            |  |
|  |                          |  |                          |  |
|  +--------------------------+  +--------------------------+  |
+--------------------------------------------------------------+
```

O script, depois de carregar a listade desejos completa, move todos os cards para a primeira coluna e a transforma em um grid responsivo. A segunda coluna, agora vazia, é eliminada visualmente da tela.
A seção de recomendações usa as mesmas classes, mas fica fora da ordenação. Como ela vai carregando mais sugestões de produtos conforme a página desce, o script para de rolar ao encontrá-la. Assim, ele não fica passeando pelas recomendações em vez de ordenar a wishlist.
