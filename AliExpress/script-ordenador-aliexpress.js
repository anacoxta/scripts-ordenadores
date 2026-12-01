/* #### SCRIPT ORDENADOR DO ALIEXPRESS #### */
// Organiza temporariamente os produtos disponíveis da lista de desejos pelo
// preço principal exibido no card, do menor para o maior.
//
// 1. Abra a lista de desejos que você quer organizar no navegador.
// 2. Copie este arquivo inteiro, cole no console e execute.
// 3. Aguarde a conclusão e confira se a quantidade carregada bate com a lista.
//
// Observações:
// - Para interromper, digite no console: window.__aliExpressSorter.stop()
// - Recarregar a página desfaz a organização feita pelo script.
// - Referência de tempo: no teste de 01/12/2026, o script processou e
// organizou 2.200 produtos em 2 minutos e 35 segundos com os settings padrão.

(async () => {
  // Ajuste os tempos se a página demorar para carregar. A verificação do fim
  // precisa de várias esperas porque o carregamento pode não ser imediato.
  const settings = {
    waitBetweenScrollsMs: 100,
    waitAtBottomMs: 2000,
    stableBottomChecks: 6,
    maxScrollSteps: 15000,
  };

  // Guarda o estado na página para impedir duas execuções ao mesmo tempo e
  // permitir que o carregamento seja interrompido pelo console.
  const stateKey = '__aliExpressSorter';
  if (window[stateKey]?.running) {
    console.warn(
      '[ScriptAE] O ordenador já está em execução. Para interromper: window.__aliExpressSorter.stop()',
    );
    return;
  }

  const state = {
    running: true,
    stopRequested: false,
    // Pede a interrupção; a espera ou rolagem atual termina antes de parar.
    stop() {
      this.stopRequested = true;
      console.warn(
        '[ScriptAE] Interrupção solicitada. Aguarde o script parar.',
      );
    },
  };
  window[stateKey] = state;
  const startTime = performance.now();

  // Espera sem travar o navegador, dando tempo para o site carregar os cards.
  const sleep = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));

  // O container dos descontinuados é irmão dos cards disponíveis. Como os
  // cards dos dois grupos têm a mesma classe, olhamos apenas os filhos diretos
  // da lista: os cards dentro da seção de descontinuados ficam explicitamente
  // de fora, junto com o título e o botão "Apagar tudo" dessa seção.
  const getAvailableCards = (container) =>
    Array.from(container.children).filter(
      (child) =>
        child.matches('.editItemWrap--editItemWrap--3Fs-vdQ') &&
        child.querySelector('.productCardV2--productCard--12RSh8J'),
    );

  // O preço principal é formado por vários spans. Juntar os caracteres dentro
  // de formatPriceInfo evita misturar o preço riscado e textos de desconto.
  // A comparação usa centavos inteiros. Se o formato não for reconhecido,
  // retornamos null para deixar o card depois dos produtos com preço válido.
  const getPriceInCents = (card) => {
    const priceElement = card.querySelector(
      '.price--formatPriceInfo--uXjRuY_ .es--wrap--1Hlfkoj',
    );
    const priceText = priceElement?.textContent?.replace(/\s/g, '') ?? '';
    const match = priceText.match(/^R\$((?:\d{1,3}(?:\.\d{3})+|\d+)),(\d{2})$/);
    if (!match) return null;
    const cents = Number(match[1].replace(/\./g, '')) * 100 + Number(match[2]);
    return Number.isSafeInteger(cents) ? cents : null;
  };

  // A página pode ter outros componentes de rolagem. Só aceitamos uma lista
  // com cards disponíveis diretamente dentro dela; se houver mais de uma,
  // paramos para não ordenar a lista errada.
  const findWishlistContainer = () => {
    const candidates = Array.from(
      document.querySelectorAll('.infinite-scroll-component'),
    ).filter((element) => getAvailableCards(element).length > 0);
    if (candidates.length !== 1) {
      throw new Error(
        `Esperava uma lista de desejos, mas encontrei ${candidates.length}.`,
      );
    }
    return candidates[0];
  };

  // Encontra o elemento que realmente rola: pode ser a própria lista, um dos
  // pais dela ou o documento. A lista do exemplo tem overflow, mas isso não
  // garante que ela tenha altura limitada e seja a responsável pela rolagem.
  const findScrollElement = (container) => {
    let element = container;
    while (
      element &&
      element !== document.body &&
      element !== document.documentElement
    ) {
      const overflowY = getComputedStyle(element).overflowY;
      if (
        /^(auto|scroll)$/.test(overflowY) &&
        element.scrollHeight > element.clientHeight + 1
      )
        return element;
      element = element.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  };

  try {
    const container = findWishlistContainer();
    const scrollElement = findScrollElement(container);
    const isDocumentScroll =
      scrollElement === document.scrollingElement ||
      scrollElement === document.documentElement;
    const seenCards = new Set();
    let largestCardCount = 0;
    let stableChecks = 0;
    let reachedStableBottom = false;

    // Se o site remover ou substituir cards enquanto a lista carrega, não dá
    // para garantir que todos serão ordenados. Nesse caso, paramos antes de
    // mudar a página. O mesmo vale se o próprio container for substituído.
    const recordAndCheckCards = () => {
      if (!container.isConnected)
        throw new Error(
          'A lista mudou durante o carregamento. Nenhum card foi reorganizado.',
        );
      const cards = getAvailableCards(container);
      const currentCards = new Set(cards);
      for (const card of seenCards) {
        if (!currentCards.has(card))
          throw new Error(
            'O AliExpress removeu ou substituiu cards durante a rolagem. Nenhum card foi reorganizado.',
          );
      }
      cards.forEach((card) => seenCards.add(card));
      return cards.length;
    };

    console.info(
      '[ScriptAE] Carregando a lista. Mantenha a aba aberta e evite interagir com os cards.',
    );
    console.info(
      '[ScriptAE] Para interromper: window.__aliExpressSorter.stop()',
    );

    // Começa do topo e desce aos poucos para acionar o carregamento dos itens.
    if (isDocumentScroll) window.scrollTo(0, 0);
    else scrollElement.scrollTop = 0;
    await sleep(settings.waitBetweenScrollsMs);

    for (let step = 0; step < settings.maxScrollSteps; step++) {
      if (state.stopRequested)
        throw new Error(
          'Execução interrompida a pedido. Nenhum card foi reorganizado.',
        );
      const countBefore = recordAndCheckCards();
      if (countBefore > largestCardCount) {
        largestCardCount = countBefore;
        console.info(
          `[ScriptAE] Produtos disponíveis encontrados: ${countBefore}`,
        );
      }

      // Recalcula o fim a cada volta, pois a página cresce ao carregar itens.
      const viewportHeight = isDocumentScroll
        ? window.innerHeight
        : scrollElement.clientHeight;
      const scrollTop = isDocumentScroll
        ? window.scrollY
        : scrollElement.scrollTop;
      const atBottom =
        scrollTop >=
        Math.max(0, scrollElement.scrollHeight - viewportHeight) - 3;

      // Os descontinuados ficam em um container próprio ao fim dos cards
      // disponíveis. Quando o cabeçalho aparece, paramos antes de percorrer
      // essa seção, que não participa da ordenação.
      const discontinuedHeader = Array.from(container.children)
        .map((child) =>
          child.querySelector('[class*="invalidContainer--invalidHeader--"]'),
        )
        .find(Boolean);
      const viewportBottom = isDocumentScroll
        ? window.innerHeight
        : Math.min(
            window.innerHeight,
            scrollElement.getBoundingClientRect().bottom,
          );
      const reachedDiscontinued =
        discontinuedHeader &&
        discontinuedHeader.getBoundingClientRect().top <= viewportBottom;

      if (reachedDiscontinued || atBottom) {
        // Espera algumas vezes para dar tempo aos últimos produtos disponíveis.
        // Se novos cards empurrarem o cabeçalho para baixo, a rolagem continua
        // até encontrá-lo de novo. Uma conexão lenta pode precisar de tempos
        // maiores; confira o total de produtos disponíveis ao final.
        const heightBefore = scrollElement.scrollHeight;
        await sleep(settings.waitAtBottomMs);
        const countAfter = recordAndCheckCards();
        // Se o cabeçalho sumiu ou saiu da área visível, voltamos a descer.
        // A altura dos descontinuados não importa quando o cabeçalho está
        // visível; sem esse cabeçalho, acompanhamos a altura da página.
        const headerStillVisible =
          discontinuedHeader &&
          discontinuedHeader.isConnected &&
          discontinuedHeader.getBoundingClientRect().top <= viewportBottom;
        const changed =
          countAfter !== countBefore ||
          (reachedDiscontinued && !headerStillVisible) ||
          (!reachedDiscontinued && scrollElement.scrollHeight !== heightBefore);
        stableChecks = changed ? 0 : stableChecks + 1;
        console.info(
          `[ScriptAE] Verificando ${reachedDiscontinued ? 'início dos descontinuados' : 'fim da lista'}: ${stableChecks}/${settings.stableBottomChecks}; ${countAfter} produtos disponíveis.`,
        );
        if (stableChecks >= settings.stableBottomChecks) {
          reachedStableBottom = true;
          break;
        }
      } else {
        stableChecks = 0;
        const distance = Math.max(200, Math.floor(viewportHeight * 0.75));
        if (isDocumentScroll) window.scrollBy(0, distance);
        else scrollElement.scrollTop += distance;
        await sleep(settings.waitBetweenScrollsMs);
      }
    }

    if (state.stopRequested)
      throw new Error(
        'Execução interrompida a pedido. Nenhum card foi reorganizado.',
      );
    if (!reachedStableBottom)
      throw new Error(
        'O limite de rolagens foi atingido antes de confirmar o fim. Nenhum card foi reorganizado.',
      );

    // Reúne os cards disponíveis e seus preços. Cards sem preço reconhecido
    // ficam no fim do grupo de disponíveis; em caso de empate, mantemos a
    // ordem original em que os cards apareceram na lista.
    const cards = getAvailableCards(container);
    const entries = cards.map((card, originalIndex) => ({
      card,
      originalIndex,
      priceInCents: getPriceInCents(card),
    }));
    entries.sort((first, second) => {
      if (first.priceInCents === null && second.priceInCents !== null) return 1;
      if (first.priceInCents !== null && second.priceInCents === null)
        return -1;
      if (
        first.priceInCents !== null &&
        second.priceInCents !== null &&
        first.priceInCents !== second.priceInCents
      ) {
        return first.priceInCents - second.priceInCents;
      }
      return first.originalIndex - second.originalIndex;
    });

    // Marca as posições dos cards disponíveis antes de movê-los. Os cards
    // originais são recolocados nessas posições, em ordem de preço. Outros
    // elementos, inclusive a seção de descontinuados, não são movimentados.
    const placeholders = cards.map((card) => {
      const placeholder = document.createComment('posição do card ordenado');
      container.insertBefore(placeholder, card);
      return placeholder;
    });
    placeholders.forEach((placeholder, index) =>
      placeholder.replaceWith(entries[index].card),
    );

    const missingPriceCount = entries.filter(
      (entry) => entry.priceInCents === null,
    ).length;
    // Lê os títulos pelas classes identificadas na página. Cada título tem
    // uma contagem entre parênteses; vírgulas, pontos e espaços no número são
    // tratados como separadores de milhar. Se houver valores diferentes ou
    // nenhum valor reconhecido, não escolhemos um número por conta própria.
    const readDisplayedCount = (root, selector, labelPattern) => {
      const values = new Set();
      for (const element of root.querySelectorAll(selector)) {
        if (!element.getClientRects().length) continue;
        const text = element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        const match = text.match(labelPattern);
        if (!match) continue;
        const count = Number(match[1].replace(/[.,\s]/g, ''));
        if (Number.isSafeInteger(count)) values.add(count);
      }
      return values.size === 1 ? [...values][0] : null;
    };

    // O total fica na aba "Todos os itens"; os descontinuados ficam dentro
    // da lista atual. Se um dos títulos não aparecer, o valor fica indefinido.
    const totalCount = readDisplayedCount(
      document,
      '.customTabs--tabItemContent--180ASwF',
      /^Todos os itens\s*\(\s*([\d.,\s]+)\s*\)$/i,
    );
    const discontinuedCount = readDisplayedCount(
      container,
      '.invalidContainer--invalidTitle--1RH8HcA',
      /^Itens descontinuados\s*\(\s*([\d.,\s]+)\s*\)$/i,
    );
    const availableCount =
      totalCount !== null &&
      discontinuedCount !== null &&
      totalCount >= discontinuedCount
        ? totalCount - discontinuedCount
        : null;
    const formatCount = (count) =>
      count === null ? 'não identificado' : count.toLocaleString('pt-BR');
    console.info(
      `[ScriptAE] Itens declarados pelo site: DESCONTINUADOS ${formatCount(discontinuedCount)}, DISPONÍVEIS ${formatCount(availableCount)}, TOTAL ${formatCount(totalCount)}.`,
    );
    console.info(
      `[ScriptAE] ORDENAÇÃO CONCLUÍDA! ${entries.length} produtos organizados; ${missingPriceCount} sem preço reconhecido.`,
    );
    if (availableCount === null) {
      console.warn(
        '[ScriptAE] Não foi possível calcular os disponíveis a partir dos totais exibidos. Confira a quantidade na página.',
      );
    } else if (availableCount !== entries.length) {
      console.warn(
        `[ScriptAE] A quantidade organizada (${entries.length}) difere dos disponíveis declarados pelo site (${availableCount}). Confira se todos os produtos carregaram.`,
      );
    } else {
      console.info(
        '[ScriptAE] A quantidade organizada coincide com o total de disponíveis calculado.',
      );
    }
    if (missingPriceCount)
      console.warn(
        '[ScriptAE] Produtos sem preço reconhecido ficaram no fim dos disponíveis. Confira os cards.',
      );
    console.info(
      '[ScriptAE] Os itens descontinuados ficaram fora da ordenação. Confira o total e recarregue a página para voltar à ordem original.',
    );
    if (isDocumentScroll) window.scrollTo(0, 0);
    else scrollElement.scrollTop = 0;
  } catch (error) {
    console.error('[ScriptAE] Ordenador:', error.message, error);
  } finally {
    // Libera outra execução e informa o tempo total, inclusive em caso de erro
    // ou interrupção. Os segundos têm duas casas para facilitar os testes.
    state.running = false;
    const elapsedSeconds =
      Math.round((performance.now() - startTime) / 10) / 100;
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = (elapsedSeconds % 60).toFixed(2);
    console.info(
      `[ScriptAE] Tempo de execução: ${hours}h ${minutes}min ${seconds}s.`,
    );
  }
})();
