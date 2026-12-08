# Ordenadores de listas de desejos

Eu só queria organizar minhas listas de desejos nas lojinhas chinesas, do produto mais barato ao mais caro, para fazer minhas pechinchas em paz. Mas as possibilidades de ordenação dos sites não colaborou, então fiz estes scripts para colocar os produtos em ordem crescente pelo valor.

## Scripts

- [Shein](Shein/README.md): carrega a lista de desejos e organiza os produtos disponíveis por preço. Os esgotados ficam no fim e os itens sugeridos pelo site são ignorados.
- [AliExpress](AliExpress/README.md): carrega e organiza os produtos disponíveis por preço. Os itens descontinuados ficam na seção separada do próprio site.

Cada pasta tem um README com as instruções de uso, as configurações e os detalhes da estrutura da lista.

## Como usar

Abra a lista de desejos no navegador, copie o script correspondente e execute-o no console do painel Inspect (Inspecionar). Para a Shein, acesse a versão mobile em [m.shein.com/br/](https://m.shein.com/br/) antes de executar o script. Confira os passos completos no README de cada ordenador.

Os scripts usam os preços mostrados nos cards, que podem ser diferentes dos valores finais no carrinho. Confira também a quantidade de produtos carregados no console.

> [!WARNING]
> A ordenação é temporária e altera apenas a página aberta. Ao recarregar, a lista volta à ordem do site. Mudanças na estrutura das páginas podem exigir ajustes nos scripts.
