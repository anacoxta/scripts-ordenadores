/* #### SCRIPT ORDENADOR DA SHEIN #### */
// Organiza temporariamente a lista de desejos da Shein pelo preço exibido.

/* ############ INSTRUÇÕES ########### */
// 1. Acesse https://m.shein.com/br/ no navegador e abra sua lista de desejos.
// 2. Se quiser, aplique os filtros da lista antes de executar o script.
// 3. Copie este arquivo inteiro e cole no console do navegador.
//
// Observações:
// - Para cancelar o script, digite no console: window.__sheinWishlistSorter.stop()
// - Recarregar a página desfaz a organização feita pelo script.
// - Referência de tempo: no teste de 30/11/2026, o script processou e
// organizou 1.800 produtos em 3 minutos e 52 segundos com os settings padrão.

(async () => {
  // Ajuste aqui o intervalo entre as rolagens, a espera no fim da lista e o
  // espaçamento entre os cards. Se a Shein estiver demorando para carregar,
  // aumentar os tempos dá mais oportunidade para os produtos aparecerem.
  const settings = {
    waitBetweenScrollsMs: 10,
    waitAtBottomMs: 2000,
    stableBottomChecks: 6,
    maxScrollSteps: 15000,
    gridGap: '6px',
  };
  // Guarda o estado da execução na página. Assim, o script consegue impedir
  // duas execuções ao mesmo tempo e receber um pedido de interrupção.
  const stateKey = '__sheinWishlistSorter';
  if (window[stateKey]?.running) {
    console.warn(
      '[ScriptShein] O ordenador já está em execução. Para interromper, digite: window.__sheinWishlistSorter.stop()',
    );
    return;
  }

  const state = {
    running: true,
    stopRequested: false,
    // Pede a interrupção. A execução para depois da espera ou rolagem atual.
    stop() {
      this.stopRequested = true;
      console.warn(
        '[ScriptShein] Interrupção solicitada. Aguarde o script parar.',
      );
    },
  };
  window[stateKey] = state;
  // Marca o início da execução para calcular o tempo total ao terminar.
  const startTime = performance.now();
  // Espera pelo tempo informado sem travar o navegador. Nesse intervalo, a
  // Shein pode carregar mais produtos.
  const sleep = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));
  // Pega somente as colunas que são filhas diretas do container da lista.
  const getColumns = (container) =>
    Array.from(container.children).filter((element) =>
      element.classList.contains('waterfall-column'),
    );
  // Pega os cards que estão diretamente nas colunas. Os elementos originais
  // são mantidos, junto com seus botões e demais conteúdos.
  const getCards = (container) =>
    getColumns(container).flatMap((column) =>
      Array.from(column.children).filter((element) =>
        element.classList.contains('waterfall-item'),
      ),
    );
  // Lê o preço completo no elemento de acessibilidade do preço final, por
  // exemplo, "R$1.234,56". Em seguida, converte o valor para centavos inteiros,
  // para comparar os preços sem as imprecisões dos números decimais.
  // Se o texto não estiver no formato esperado, retorna null.
  const getPriceInCents = (card) => {
    const priceElement = card.querySelector(
      '.bs-product-card__final-price .bs-product-card__offscreen',
    );
    const priceText = priceElement?.textContent?.trim() ?? '';
    const match = priceText.match(/R\$\s*([\d.]+),(\d{2})(?!\d)/);
    if (!match) return null;

    const reais = Number(match[1].replace(/\./g, ''));
    const cents = Number(match[2]);
    const totalCents = reais * 100 + cents;
    return Number.isSafeInteger(totalCents) ? totalCents : null;
  };
  // Procura uma lista com pelo menos uma coluna e um card. As recomendações
  // usam as mesmas classes, então containers dentro de section.recommend-flow
  // ficam de fora. Se houver mais de uma lista possível, o script para para
  // não correr o risco de organizar a lista errada.
  const findWishlistContainer = () => {
    const candidates = Array.from(
      document.querySelectorAll('.waterfall'),
    ).filter(
      (container) =>
        !container.closest('section.recommend-flow') &&
        getColumns(container).length > 0 &&
        getCards(container).length > 0,
    );
    if (candidates.length !== 1) {
      throw new Error(
        `[ScriptShein] Esperava encontrar uma lista de produtos com colunas, mas encontrei ${candidates.length}.`,
      );
    }
    return candidates[0];
  };

  try {
    const container = findWishlistContainer();

    // Ajusta o espaço acima da lista para evitar que o filtro deixe um vão
    // grande na página. A regra usa !important para prevalecer sobre o estilo
    // da Shein e continua funcionando se o elemento for recriado na página.
    const filterStyleId = 'shein-wishlist-filter-spacing';
    let filterStyle = document.getElementById(filterStyleId);
    if (!filterStyle) {
      filterStyle = document.createElement('style');
      filterStyle.id = filterStyleId;
      document.head.appendChild(filterStyle);
    }
    filterStyle.textContent = `
      .wish-products__filter {
        padding-top: calc(44px + var(--wish-tab-height, 11.7vw) + 90px) !important;
      }
    `;
    const initialColumns = getColumns(container);
    const seenCards = new Set();
    let largestCardCount = 0;
    let bottomChecksWithoutChange = 0;
    let reachedStableBottom = false;
    // Guarda os elementos encontrados durante a rolagem e confere se eles
    // continuam na lista. Se a Shein remover ou substituir um card, o script
    // para antes de reorganizar: não dá para garantir que a lista está completa.
    const recordAndCheckCards = () => {
      if (
        !container.isConnected ||
        getColumns(container).some(
          (column, index) => column !== initialColumns[index],
        ) ||
        getColumns(container).length !== initialColumns.length
      ) {
        throw new Error(
          '[ScriptShein] A estrutura da lista mudou durante o carregamento. Nenhum card foi reorganizado.',
        );
      }
      const cards = getCards(container);
      const currentCards = new Set(cards);
      for (const card of seenCards) {
        if (!currentCards.has(card)) {
          throw new Error(
            '[ScriptShein] A Shein removeu ou substituiu cards durante a rolagem. Não é possível garantir a lista completa; nenhum card foi reorganizado.',
          );
        }
      }
      cards.forEach((card) => seenCards.add(card));
      return cards.length;
    };

    console.info(
      '[ScriptShein] Carregando a lista. Mantenha esta aba aberta e evite interagir com os cards.',
    );
    console.info(
      '[ScriptShein] Para interromper: window.__sheinWishlistSorter.stop()',
    );
    // Volta ao topo e desce aos poucos. Isso permite que os pontos que acionam
    // o carregamento passem pela área visível da tela.
    window.scrollTo(0, 0);
    await sleep(settings.waitBetweenScrollsMs);

    for (let step = 0; step < settings.maxScrollSteps; step++) {
      if (state.stopRequested)
        throw new Error(
          '[ScriptShein] Execução interrompida a pedido. Nenhum card foi reorganizado.',
        );

      const cardCountBefore = recordAndCheckCards();
      if (cardCountBefore > largestCardCount) {
        largestCardCount = cardCountBefore;
        console.info(
          `[ScriptShein] Produtos encontrados até agora: ${largestCardCount}`,
        );
      }
      // A altura da página pode mudar a cada carregamento, então a posição
      // do fim precisa ser calculada de novo a cada passagem pelo laço.
      const scrollElement =
        document.scrollingElement || document.documentElement;
      const scrollBottom = Math.max(
        0,
        scrollElement.scrollHeight - window.innerHeight,
      );
      const isAtBottom = window.scrollY >= scrollBottom - 3;
      // As recomendações podem carregar sem parar. Quando o início dessa
      // seção aparece na tela, paramos de descer para verificar a wishlist.
      const recommendationSection = document.querySelector(
        'section.recommend-flow',
      );
      const reachedRecommendations =
        recommendationSection &&
        recommendationSection.getBoundingClientRect().top <=
          window.innerHeight &&
        recommendationSection.getBoundingClientRect().bottom > 0;

      if (reachedRecommendations || isAtBottom) {
        // Espera algumas vezes no início das recomendações ou no fim da página.
        // Se chegarem mais produtos, as recomendações podem sair da tela; nesse
        // caso, a rolagem continua até alcançá-las de novo. Uma resposta mais
        // lenta que o tempo total de espera ainda pode ficar de fora.
        const heightBefore = scrollElement.scrollHeight;
        await sleep(settings.waitAtBottomMs);
        const cardCountAfter = recordAndCheckCards();
        // Nas recomendações, importa se a wishlist ganhou cards: o tamanho
        // da seção de sugestões pode mudar por conta própria. Sem essa seção,
        // a altura da página também ajuda a perceber novos carregamentos.
        const changed =
          cardCountAfter !== cardCountBefore ||
          (!reachedRecommendations &&
            scrollElement.scrollHeight !== heightBefore);
        bottomChecksWithoutChange = changed ? 0 : bottomChecksWithoutChange + 1;
        const boundaryName = reachedRecommendations
          ? 'início das recomendações'
          : 'fim da página';
        console.info(
          `[ScriptShein] Verificando ${boundaryName}: ${bottomChecksWithoutChange}/${settings.stableBottomChecks}; ${cardCountAfter} produtos.`,
        );
        if (bottomChecksWithoutChange >= settings.stableBottomChecks) {
          reachedStableBottom = true;
          break;
        }
      } else {
        bottomChecksWithoutChange = 0;
        // Desce menos que uma tela por vez, deixando uma sobreposição entre
        // as posições para ajudar a acionar o carregamento dos produtos.
        window.scrollBy(
          0,
          Math.max(200, Math.floor(window.innerHeight * 0.75)),
        );
        await sleep(settings.waitBetweenScrollsMs);
      }
    }

    if (state.stopRequested)
      throw new Error(
        '[ScriptShein] Execução interrompida a pedido. Nenhum card foi reorganizado.',
      );
    if (!reachedStableBottom)
      throw new Error(
        '[ScriptShein] O limite de rolagens foi atingido antes de confirmar o fim. Nenhum card foi reorganizado.',
      );
    // Remove as recomendações depois da rolagem, inclusive se a seção tiver
    // aparecido durante o carregamento. Ela volta ao recarregar a página.
    const recommendationSections = Array.from(
      document.querySelectorAll('section.recommend-flow'),
    );
    recommendationSections.forEach((section) => section.remove());
    console.info(
      `[ScriptShein] Seções de recomendações removidas: ${recommendationSections.length}.`,
    );
    // Reúne as informações de cada card antes de mudar a lista. O índice serve
    // de desempate quando dois produtos têm o mesmo preço.
    const cards = getCards(container);
    const entries = cards.map((card, originalIndex) => ({
      card,
      originalIndex,
      soldOut: Boolean(card.querySelector('.bs-product-card--soldout')),
      priceInCents: getPriceInCents(card),
    }));
    // Primeiro vêm os disponíveis com preço, do menor para o maior. Depois,
    // os disponíveis sem preço reconhecido e, por último, os esgotados. Esses
    // dois últimos grupos mantêm a ordem em que foram encontrados nas colunas.
    const getGroup = (entry) =>
      entry.soldOut ? 2 : entry.priceInCents === null ? 1 : 0;
    entries.sort((first, second) => {
      const groupDifference = getGroup(first) - getGroup(second);
      if (groupDifference !== 0) return groupDifference;
      if (getGroup(first) === 0 && first.priceInCents !== second.priceInCents) {
        return first.priceInCents - second.priceInCents;
      }
      return first.originalIndex - second.originalIndex;
    });
    // Move os próprios cards para a primeira coluna, sem criar cópias. O
    // fragmento reúne os elementos antes de colocá-los de volta na página.
    const [leftColumn, ...otherColumns] = initialColumns;
    const fragment = document.createDocumentFragment();
    entries.forEach((entry) => fragment.appendChild(entry.card));
    leftColumn.appendChild(fragment);
    // Ajustes de estilo e responsividade para que seja possível mexer
    // no tamanho da janela e otimizar a visualização dos produtos.
    leftColumn.style.setProperty('display', 'grid', 'important');
    leftColumn.style.setProperty(
      'grid-template-columns',
      'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
      'important',
    );
    leftColumn.style.setProperty('align-items', 'start', 'important');
    leftColumn.style.setProperty('gap', settings.gridGap, 'important');
    leftColumn.style.setProperty('flex', '1 1 100%', 'important');
    leftColumn.style.setProperty('width', '100%', 'important');
    leftColumn.style.setProperty('min-width', '0', 'important');
    // As outras colunas ficam vazias depois da movimentação dos cards.
    otherColumns.forEach((column) =>
      column.style.setProperty('display', 'none', 'important'),
    );
    // Mostra o total de cards, esgotados e produtos sem preço reconhecido.
    // Confira o total com o da wishlist para verificar se tudo foi carregado.
    const soldOutCount = entries.filter((entry) => entry.soldOut).length;
    const missingPriceCount = entries.filter(
      (entry) => !entry.soldOut && entry.priceInCents === null,
    ).length;
    console.info(
      `[ScriptShein] Ordenação concluída: ${entries.length} produtos, ${soldOutCount} esgotados e ${missingPriceCount} disponíveis sem preço reconhecido.`,
    );
    if (missingPriceCount)
      console.warn(
        '[ScriptShein] Produtos sem preço reconhecido ficaram antes dos esgotados. Confira se a Shein mudou o formato do preço.',
      );
    console.info(
      '[ScriptShein] Confira se o total corresponde à lista. Recarregue a página para voltar à organização original.',
    );
    window.scrollTo(0, 0);
  } catch (error) {
    // Mostra o motivo da interrupção no console.
    console.error('[ScriptShein] Ordenador da Shein:', error.message, error);
  } finally {
    // Permite uma nova execução, inclusive depois de um erro ou interrupção.
    state.running = false;
    // Converte o tempo decorrido em horas, minutos e segundos para facilitar
    // a leitura. Os segundos incluem duas casas decimais para os testes rápidos.
    const elapsedSeconds =
      Math.round((performance.now() - startTime) / 10) / 100;
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = (elapsedSeconds % 60).toFixed(2);
    console.info(
      `[ScriptShein] Tempo de execução: ${hours}h ${minutes}min ${seconds}s.`,
    );
  }
})();
