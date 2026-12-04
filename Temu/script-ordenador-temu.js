/* #### SCRIPT ORDENADOR DA TEMU #### */
// Organiza temporariamente a lista de desejos da Temu pelo preço exibido.
//
// 1. Abra sua lista de desejos da Temu no navegador.
// 2. Copie este arquivo inteiro e cole no console do navegador.
// 3. Aguarde a conclusão e confira se a quantidade carregada bate com a lista.
//
// Observações:
// - Para interromper: window.__temuSorter.stop()
// - Recarregar a página desfaz a organização feita pelo script.
// - Referência de tempo: no teste de 04/12/2026, o script processou e
// organizou 130 produtos em 21 segundos com os settings padrão (50).

(async () => {
  // Ajuste os intervalos se os produtos demorarem para carregar. As verificações
  // no fim dão tempo para o site trazer os últimos cards antes da ordenação.
  const settings = {
    waitBetweenScrollsMs: 200,
    waitAtBottomMs: 2000,
    stableBottomChecks: 6,
    maxScrollSteps: 15000,
  };

  // Guarda o estado na página para evitar duas execuções ao mesmo tempo e
  // permitir a interrupção pelo console.
  const stateKey = '__temuSorter';
  if (window[stateKey]?.running) {
    console.warn(
      '[ScriptTemu] O ordenador já está em execução. Para interromper: window.__temuSorter.stop()',
    );
    return;
  }

  const state = {
    running: true,
    stopRequested: false,
    // Pede a interrupção; o script para depois da espera ou rolagem atual.
    stop() {
      this.stopRequested = true;
      console.warn(
        '[ScriptTemu] Interrupção solicitada. Aguarde o script parar.',
      );
    },
  };
  window[stateKey] = state;
  const startTime = performance.now();

  // Espera sem travar o navegador, enquanto a Temu carrega os produtos.
  const sleep = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));

  // Os produtos disponíveis são filhos diretos do container flex. Buscar
  // apenas esses filhos evita misturar os cards de outras partes da página.
  const getCards = (container) =>
    Array.from(container.children).filter((element) =>
      element.matches('._2HtH14qz._2_8SADWR'),
    );

  // Se houver mais de um container possível, paramos para não organizar uma
  // lista errada. Também precisamos de pelo menos um card para reconhecê-la.
  const findWishlistContainer = () => {
    const candidates = Array.from(
      document.querySelectorAll('.yD3dDCPG'),
    ).filter((container) => getCards(container).length > 0);
    if (candidates.length !== 1) {
      throw new Error(
        `Esperava encontrar uma lista de desejos, mas encontrei ${candidates.length}.`,
      );
    }
    return candidates[0];
  };

  // O aria-label já contém o preço completo em reais. Ler esse atributo evita
  // confundir o preço atual com PVR, preço riscado ou quantidade de vendidos.
  // Convertê-lo para centavos inteiros facilita a comparação sem imprecisões
  // decimais. Se o formato não for reconhecido, o card fica sem preço válido.
  const getPriceInCents = (card) => {
    const label =
      card.querySelector('span._1CPgesKt')?.getAttribute('aria-label') ?? '';
    const match = label
      .replace(/\s/g, '')
      .match(/^R\$((?:\d{1,3}(?:\.\d{3})+|\d+)),(\d{2})$/);
    if (!match) return null;
    const cents = Number(match[1].replace(/\./g, '')) * 100 + Number(match[2]);
    return Number.isSafeInteger(cents) ? cents : null;
  };

  try {
    const container = findWishlistContainer();
    const seenCards = new Set();
    let largestCardCount = 0;
    let stableChecks = 0;
    let reachedStableBoundary = false;

    // Se a página retirar ou substituir cards durante a rolagem, não dá para
    // garantir que todos serão ordenados. Nesse caso, paramos antes de mover
    // qualquer produto. Também verificamos se o container continua na página.
    const recordAndCheckCards = () => {
      if (!container.isConnected)
        throw new Error(
          'A lista mudou durante o carregamento. Nenhum card foi reorganizado.',
        );
      const cards = getCards(container);
      const currentCards = new Set(cards);
      for (const card of seenCards) {
        if (!currentCards.has(card))
          throw new Error(
            'A Temu removeu ou substituiu cards durante a rolagem. Nenhum card foi reorganizado.',
          );
      }
      cards.forEach((card) => seenCards.add(card));
      return cards.length;
    };

    // A seção de indisponíveis fica depois da lista. Conferimos também o texto
    // do título para não confundir outro elemento com a mesma classe.
    const getUnavailableTitle = () =>
      Array.from(document.querySelectorAll('._3awcr1uV .WlhVl385')).find(
        (element) =>
          /^Itens indisponíveis\s*\(/i.test(
            element.getAttribute('aria-label') ?? element.textContent.trim(),
          ),
      );

    console.info(
      '[ScriptTemu] Carregando a lista. Mantenha a aba aberta e evite interagir com os cards.',
    );
    console.info('[ScriptTemu] Para interromper: window.__temuSorter.stop()');

    // Volta ao topo e desce aos poucos para acionar o carregamento dos cards.
    window.scrollTo(0, 0);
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
          `[ScriptTemu] Produtos encontrados até agora: ${countBefore}`,
        );
      }

      const scrollElement =
        document.scrollingElement || document.documentElement;
      const atBottom =
        window.scrollY >=
        Math.max(0, scrollElement.scrollHeight - window.innerHeight) - 3;
      const unavailableTitle = getUnavailableTitle();
      const reachedUnavailable = Boolean(
        unavailableTitle &&
        unavailableTitle.getClientRects().length &&
        unavailableTitle.getBoundingClientRect().top <= window.innerHeight,
      );

      if (reachedUnavailable || atBottom) {
        // Ao chegar aos indisponíveis, não precisamos percorrer seus cards.
        // Se não houver essa seção, usamos o fim da página como referência.
        // Novos produtos podem empurrar o título para baixo; nesse caso,
        // continuamos rolando até alcançá-lo novamente.
        const heightBefore = scrollElement.scrollHeight;
        await sleep(settings.waitAtBottomMs);
        const countAfter = recordAndCheckCards();
        const currentTitle = getUnavailableTitle();
        const titleStillVisible = Boolean(
          currentTitle &&
          currentTitle.getClientRects().length &&
          currentTitle.getBoundingClientRect().top <= window.innerHeight,
        );
        const changed =
          countAfter !== countBefore ||
          (reachedUnavailable && !titleStillVisible) ||
          (!reachedUnavailable && scrollElement.scrollHeight !== heightBefore);
        stableChecks = changed ? 0 : stableChecks + 1;
        const boundary = reachedUnavailable
          ? 'início dos indisponíveis'
          : 'fim da página';
        console.info(
          `[ScriptTemu] Verificando ${boundary}: ${stableChecks}/${settings.stableBottomChecks}; ${countAfter} produtos.`,
        );
        if (stableChecks >= settings.stableBottomChecks) {
          reachedStableBoundary = true;
          break;
        }
      } else {
        stableChecks = 0;
        window.scrollBy(
          0,
          Math.max(200, Math.floor(window.innerHeight * 0.75)),
        );
        await sleep(settings.waitBetweenScrollsMs);
      }
    }

    if (state.stopRequested)
      throw new Error(
        'Execução interrompida a pedido. Nenhum card foi reorganizado.',
      );
    if (!reachedStableBoundary)
      throw new Error(
        'O limite de rolagens foi atingido antes de confirmar o fim. Nenhum card foi reorganizado.',
      );

    // Reúne os preços sem alterar a página. Os cards sem preço reconhecido
    // ficam no fim; em caso de empate, mantemos a ordem original da lista.
    const cards = getCards(container);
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

    // Marca as posições antes de mover os próprios cards, mantendo os demais
    // elementos do container e a seção de indisponíveis em seus lugares.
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
    console.info(
      `[ScriptTemu] ORDENAÇÃO CONCLUÍDA! ${entries.length} produtos organizados; ${missingPriceCount} sem preço reconhecido.`,
    );
    if (missingPriceCount)
      console.warn(
        '[ScriptTemu] Produtos sem preço reconhecido ficaram no fim da lista. Confira os cards.',
      );
    console.info(
      '[ScriptTemu] Confira se a quantidade organizada corresponde à sua lista. Recarregue a página para voltar à ordem original.',
    );
    window.scrollTo(0, 0);
  } catch (error) {
    console.error('[ScriptTemu] Ordenador:', error.message, error);
  } finally {
    // Libera uma nova execução e mostra o tempo decorrido, inclusive quando
    // o script é interrompido ou encontra um erro.
    state.running = false;
    const elapsedSeconds =
      Math.round((performance.now() - startTime) / 10) / 100;
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = (elapsedSeconds % 60).toFixed(2);
    console.info(
      `[ScriptTemu] Tempo de execução: ${hours}h ${minutes}min ${seconds}s.`,
    );
  }
})();
