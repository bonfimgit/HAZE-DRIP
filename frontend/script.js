/*
  Endereço da API.
  - Em localhost/127.0.0.1: API local (npm start no backend)
  - Em produção: API publicada no Render
  Pode ser sobrescrito definindo window.HAZE_API_URL antes deste arquivo.
*/
const API_URL = window.HAZE_API_URL || (
  ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:3000'
    : 'https://haze-drip.onrender.com'
);

/*
  Escapa textos antes de inserir em innerHTML.
  Evita que nomes de produto ou dados salvos no navegador
  executem código na página (XSS).
*/
function escaparHtml(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

/*
  COR DAS VARIAÇÕES (bolinhas do filtro do catálogo e da página do
  produto). O painel cadastra a cor pelo nome ("Amarelo Manteiga",
  "Jeans", "Estampado"); aqui o nome vira a cor da bolinha.

  1. Nome exato na tabela ("verde militar").
  2. Senão, a palavra mais específica contida no nome:
     "Amarelo Manteiga" → manteiga; "Azul Escuro" → azul.
  3. Padrões: Estampado/Colorido = bolinha multicolorida;
     Jeans/Estonado = azul jeans com degradê.
  4. Nome desconhecido: cinza. Para incluir uma cor, acrescente
     aqui (sem acento, minúsculo).
  Retorna um valor para "background" (cor ou degradê).
*/
const CORES_VARIACAO = {
  preto: '#111111',
  branco: '#f5f5f5',
  'off white': '#ece6da',
  'off-white': '#ece6da',
  offwhite: '#ece6da',
  gelo: '#eef1f2',
  creme: '#f3e9d2',
  cru: '#efe6d4',
  natural: '#efe6d4',
  bege: '#d6c2a1',
  areia: '#d8c3a5',
  nude: '#e3c3a8',
  caqui: '#b5a27a',
  kaki: '#b5a27a',
  marrom: '#5b3a29',
  cafe: '#4b3022',
  chocolate: '#4a2c20',
  caramelo: '#a8652a',
  cinza: '#808080',
  'cinza claro': '#bdbdbd',
  'cinza escuro': '#4a4a4a',
  chumbo: '#3f4347',
  grafite: '#474a51',
  mescla: 'linear-gradient(135deg, #9a9a9a 0%, #c9c9c9 50%, #8a8a8a 100%)',
  prata: '#c0c0c0',
  vermelho: '#c62828',
  vinho: '#6d1a2b',
  bordo: '#6d1a2b',
  bordeaux: '#6d1a2b',
  rosa: '#f4a7c6',
  'rosa claro': '#f9cfe0',
  'rosa bebe': '#f9cfe0',
  pink: '#ec4899',
  salmao: '#f4a582',
  coral: '#f47a62',
  lilas: '#c4a5e0',
  lavanda: '#b9a7e3',
  roxo: '#6b21a8',
  azul: '#1d4ed8',
  'azul claro': '#8cc0ef',
  'azul bebe': '#a9d3f5',
  'azul royal': '#2449c7',
  royal: '#2449c7',
  'azul marinho': '#172554',
  marinho: '#172554',
  'azul escuro': '#1e2f6b',
  turquesa: '#22b8c4',
  'verde agua': '#8fd3c4',
  menta: '#a8e6cf',
  verde: '#166534',
  'verde claro': '#6abf69',
  'verde escuro': '#0f3d24',
  'verde militar': '#556b2f',
  militar: '#556b2f',
  oliva: '#6b7a2f',
  'verde musgo': '#4a5a2a',
  musgo: '#4a5a2a',
  'verde limao': '#a3d42c',
  amarelo: '#facc15',
  'amarelo claro': '#f7e08a',
  manteiga: '#f3e3a1',
  'amarelo manteiga': '#f3e3a1',
  mostarda: '#d4a017',
  dourado: '#c9a227',
  laranja: '#ea580c',
  terracota: '#c65d3b',
  ferrugem: '#a0452a',
  jeans: 'linear-gradient(135deg, #2f4f7a 0%, #6f8fb8 55%, #3b5b86 100%)',
  denim: 'linear-gradient(135deg, #2f4f7a 0%, #6f8fb8 55%, #3b5b86 100%)',
  estonado: 'linear-gradient(135deg, #4a6a94 0%, #a9bfd9 50%, #5d7da6 100%)',
  'tie dye': 'conic-gradient(#f472b6, #facc15, #34d399, #60a5fa, #a78bfa, #f472b6)',
  estampado: 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)',
  estampada: 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)',
  colorido: 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)',
  colorida: 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)',
  multicolor: 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)'
};

const COR_DESCONHECIDA = '#808080';

// Chaves mais longas primeiro: "verde militar" ganha de "verde"
const CHAVES_CORES = Object.keys(CORES_VARIACAO).sort((a, b) => b.length - a.length);

function corDaVariacao(nome) {

  const chave = String(nome || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, ' ')
    .trim();

  if (CORES_VARIACAO[chave]) return CORES_VARIACAO[chave];

  const palavras = ` ${chave.replace(/-/g, ' ')} `;
  const encontrada = CHAVES_CORES.find(c => palavras.includes(` ${c.replace(/-/g, ' ')} `));

  return encontrada ? CORES_VARIACAO[encontrada] : COR_DESCONHECIDA;
}

/*
  Imagens do Cloudinary no tamanho certo e em formato automático
  (WebP/AVIF quando o navegador suporta). Outras URLs ficam iguais.
*/
function otimizarImagem(url, largura) {
  if (typeof url !== 'string' || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${largura}/`);
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

/*
  Linha "de" da promoção: preço anterior riscado + "24% OFF".
  Vazia quando o produto não está em promoção.
*/
function montarPrecoPromocional(produto) {

  if (!produto.preco_original || !produto.promocao) {
    return '';
  }

  return `
    <span class="preco-promocao">
      <span class="preco-original">${formatarMoeda(produto.preco_original)}</span>
      <span class="preco-desconto">${Number(produto.promocao.desconto_percentual)}% OFF</span>
    </span>`;
}


/*
  Card de produto usado na Home, no catálogo e em "Você também pode gostar".
*/
function criarCardProduto(produto) {

  const card = document.createElement('article');

  card.className = 'card';

  const imagem = produto.imagem_principal
    ? otimizarImagem(produto.imagem_principal, 600)
    : '../assets/haze-logo.webp';

  const nota = produto.avaliacao_total > 0
    ? `<span class="card-nota" aria-label="Nota ${produto.avaliacao_media} de 5">★ ${Number(produto.avaliacao_media).toLocaleString('pt-BR')} <small>(${Number(produto.avaliacao_total)})</small></span>`
    : '';

  const estoqueTotal = produto.estoque_total == null ? null : Number(produto.estoque_total);

  const esgotado = estoqueTotal === 0;

  card.innerHTML = `
    <a class="card-art" href="produto.html?id=${Number(produto.id)}" aria-label="${escaparHtml(produto.nome)}">
      ${/* Selo "10% OFF": só aparece quando o produto tem desconto
           (preço promocional no painel ou campanha com desconto) */ ''}
      ${produto.promocao && Number(produto.promocao.desconto_percentual) > 0
        ? `<span class="selo-promocao">${Number(produto.promocao.desconto_percentual)}% OFF</span>`
        : ''}
      ${esgotado ? '<span class="selo-esgotado">Esgotado</span>' : ''}
      <img src="${escaparHtml(imagem)}" alt="" loading="lazy" decoding="async" width="600" height="600">
    </a>
    <div class="card-info">
      <a class="card-name" href="produto.html?id=${Number(produto.id)}">${escaparHtml(produto.nome)}</a>
      ${montarPrecoPromocional(produto)}
      <span class="card-price mono">${formatarMoeda(produto.preco)}</span>
      ${estoqueTotal === 1 ? '<span class="aviso-ultima-peca">Atenção, última peça!</span>' : ''}
      ${nota}
    </div>
    ${/*
      Botão "Comprar" embaixo de cada produto. Leva à página do produto,
      onde o cliente escolhe o tamanho antes de ir para a sacola.
      Produto esgotado: botão apagado e sem link.
    */ ''}
    ${esgotado
      ? '<span class="btn btn-holo card-comprar" aria-disabled="true">Esgotado</span>'
      : `<a class="btn btn-holo card-comprar" href="produto.html?id=${Number(produto.id)}" aria-label="Comprar ${escaparHtml(produto.nome)}">Comprar</a>`}`;

  return card;
}


// Busca dos destaques da grade da Home (reaproveitada em "Tentar de novo")
let promessaDestaques = null;

function buscarDestaques() {
  if (!promessaDestaques) {
    promessaDestaques = fetch(`${API_URL}/produtos/destaques`)
      .then(resposta => {
        if (!resposta.ok) {
          throw new Error('Erro ao buscar produtos em destaque');
        }
        return resposta.json();
      })
      .catch(erro => {
        promessaDestaques = null; // permite "Tentar de novo"
        throw erro;
      });
  }
  return promessaDestaques;
}


async function carregarDestaques() {

  const grid = document.getElementById('destaques-grid');

  // Se não estiver na Home, não executa
  if (!grid) {
    return;
  }

  try {

    const produtos = await buscarDestaques();

    grid.innerHTML = '';

    if (produtos.length === 0) {
      grid.innerHTML = '<p class="estado-vazio">Nenhum produto em destaque no momento.</p>';
      return;
    }

    produtos.forEach(produto => grid.appendChild(criarCardProduto(produto)));

  } catch (erro) {

    console.error('Erro ao carregar destaques:', erro);

    grid.innerHTML = `
      <div class="estado-erro">
        <p>Não foi possível carregar os destaques.</p>
        <button type="button" class="btn js-recarregar-destaques">Tentar de novo</button>
      </div>`;

    /*
      Clique ligado aqui, e não com onclick no HTML: a política de
      segurança (CSP no netlify.toml) bloqueia JavaScript inline.
    */
    grid.querySelector('.js-recarregar-destaques')
      ?.addEventListener('click', () => carregarDestaques());
  }
}


carregarDestaques();

/* =============================================================
   CAMPANHA DA HOME
============================================================= */

async function carregarCampanhaHome() {

  const titulo =
    document.getElementById(
      'home-campanha-titulo'
    );


  /*
    Se não estamos na Home,
    não executa.
  */

  if (!titulo) {
    return;
  }


  const subtitulo =
    document.getElementById(
      'home-campanha-subtitulo'
    );


  const botao =
    document.getElementById(
      'home-campanha-botao'
    );


  let imagemCampanha = null;


  try {

    const resposta =
      await fetch(
        `${API_URL}/campanha`
      );


    /*
      Nenhuma campanha ativa:
      mantém o conteúdo padrão do HTML.
    */

    if (resposta.status === 404) {
      return;
    }


    if (!resposta.ok) {

      throw new Error(
        'Erro ao carregar campanha'
      );

    }


    const campanha =
      await resposta.json();



    if (campanha.titulo) {

      titulo.textContent =
        campanha.titulo;

    }



    if (campanha.subtitulo) {

      subtitulo.textContent =
        campanha.subtitulo;

    }



    if (campanha.texto_botao) {

      botao.textContent =
        campanha.texto_botao;

    }



    if (campanha.link_botao) {

      botao.href =
        campanha.link_botao;

    }



    if (campanha.imagem_url) {

      imagemCampanha = {
        src: campanha.imagem_url,
        alt: campanha.titulo || 'Campanha Haze Drip'
      };

    }


  } catch (erro) {

    console.error(
      'Erro ao carregar campanha da Home:',
      erro
    );

  } finally {

    montarCarrosselHome(imagemCampanha);

  }

}


/* =============================================================
   CARROSSEL DA HOME
   Slides, nesta ordem:
   1. imagem da campanha ativa (se houver);
   2. banners cadastrados no painel (Banners), cada um com imagem
      para computador e, opcionalmente, para celular;
   3. só se não houver nenhum banner: fotos dos produtos marcados
      como "Carrossel da Home" (forma antiga, mantida até a loja
      cadastrar banners).
   Sem nada disso, fica o logo HAZE do HTML.

   Nunca corta a arte no celular: banner sem imagem própria para
   celular aparece inteiro (classe .hero-slide--inteira), com fundo
   preto nas sobras. Ao girar a tela ou mudar o tamanho da janela
   entre celular e computador, os slides são montados de novo.

   Cada slide leva ao link do banner (ou ao catálogo). Troca a cada
   5 s e pausa com o mouse em cima, com foco ou com a aba oculta.
============================================================= */

const CARROSSEL_INTERVALO_MS = 5000;
const CARROSSEL_MAX_SLIDES = 8;
const CARROSSEL_MOBILE = window.matchMedia('(max-width: 860px)');

// Link do banner: só caminho da loja ou http(s) (a API já valida)
function linkSeguroBanner(link) {
  if (!link) return 'catalogo.html';
  if (/^[a-z][a-z0-9+.-]*:/i.test(link) && !/^https?:\/\//i.test(link)) return 'catalogo.html';
  return link;
}

async function montarCarrosselHome(imagemCampanha) {

  const area = document.getElementById('hero-carrossel');
  const link = document.getElementById('hero-slides');
  const pontos = document.getElementById('hero-dots');

  if (!area || !link || !pontos) {
    return;
  }

  let banners = [];
  let produtos = [];

  try {
    const resposta = await fetch(`${API_URL}/banners`);
    if (resposta.ok) banners = await resposta.json();
  } catch {
    // Sem banners: tenta os produtos do carrossel
  }

  if (banners.length === 0) {
    try {
      const resposta = await fetch(`${API_URL}/produtos/carrossel`);
      if (resposta.ok) produtos = (await resposta.json()).filter(produto => produto.imagem_principal);
    } catch {
      // Sem produtos do carrossel: segue com o que tiver
    }
  }

  // Lista de slides para a tela atual (celular ou computador)
  function slidesDaTela() {

    const celular = CARROSSEL_MOBILE.matches;
    const lista = [];

    if (imagemCampanha) {
      // Arte da campanha é horizontal: inteira no celular
      lista.push({ src: imagemCampanha.src, alt: imagemCampanha.alt, link: null, inteira: celular });
    }

    if (banners.length > 0) {
      banners
        .filter(banner => (celular ? banner.mostrar_mobile : banner.mostrar_desktop))
        .forEach(banner => {
          const usaMobile = celular && banner.imagem_mobile_url;
          lista.push({
            src: usaMobile ? banner.imagem_mobile_url : banner.imagem_desktop_url,
            alt: banner.titulo || 'Haze Drip',
            link: banner.link,
            inteira: celular && !usaMobile
          });
        });
    } else {
      produtos.forEach(produto => lista.push({
        src: produto.imagem_principal,
        alt: produto.nome,
        link: null,
        inteira: celular
      }));
    }

    return lista.slice(0, CARROSSEL_MAX_SLIDES);
  }

  const htmlOriginal = link.innerHTML; // logo HAZE (sem nenhum slide)
  const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dados = [];
  let slides = [];
  let botoes = [];
  let atual = 0;
  let timer = null;
  let pausado = false;

  function mostrar(indice) {
    if (slides.length === 0) return;
    atual = (indice + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('ativo', i === atual);
      slide.setAttribute('aria-hidden', i === atual ? 'false' : 'true');
    });
    botoes.forEach((botao, i) => {
      botao.classList.toggle('ativo', i === atual);
      botao.setAttribute('aria-current', i === atual ? 'true' : 'false');
    });
    // O toque/clique leva ao link do banner que está na tela
    link.setAttribute('href', linkSeguroBanner(dados[atual]?.link));
  }

  function parar() {
    clearInterval(timer);
    timer = null;
  }

  function iniciar() {
    parar();
    if (slides.length > 1 && !semMovimento && !pausado && !document.hidden) {
      timer = setInterval(() => mostrar(atual + 1), CARROSSEL_INTERVALO_MS);
    }
  }

  function renderizar() {

    parar();
    dados = slidesDaTela();
    atual = 0;

    if (dados.length === 0) {
      link.innerHTML = htmlOriginal;
      link.setAttribute('href', 'catalogo.html');
      slides = [];
      botoes = [];
      pontos.innerHTML = '';
      pontos.hidden = true;
      return;
    }

    const largura = CARROSSEL_MOBILE.matches ? 1080 : 1200;

    link.innerHTML = dados.map((slide, indice) => `
      <img
        class="hero-slide${slide.inteira ? ' hero-slide--inteira' : ''}${indice === 0 ? ' ativo' : ''}"
        src="${escaparHtml(otimizarImagem(slide.src, largura))}"
        alt="${escaparHtml(slide.alt)}"
        ${indice === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}
        decoding="async"
        aria-hidden="${indice === 0 ? 'false' : 'true'}"
      >`).join('');

    slides = [...link.querySelectorAll('.hero-slide')];

    if (slides.length > 1) {
      pontos.innerHTML = slides.map((_, indice) => `
        <button
          type="button"
          class="hero-dot${indice === 0 ? ' ativo' : ''}"
          aria-label="Mostrar imagem ${indice + 1} de ${slides.length}"
          aria-current="${indice === 0 ? 'true' : 'false'}"
          data-slide="${indice}"
        ></button>`).join('');
      pontos.hidden = false;
    } else {
      pontos.innerHTML = '';
      pontos.hidden = true;
    }

    botoes = [...pontos.querySelectorAll('.hero-dot')];
    mostrar(0);
    iniciar();
  }

  pontos.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-slide]');
    if (!botao) return;
    mostrar(Number(botao.dataset.slide));
    iniciar(); // reinicia a contagem depois da escolha manual
  });

  area.addEventListener('mouseenter', () => { pausado = true; parar(); });
  area.addEventListener('mouseleave', () => { pausado = false; iniciar(); });
  area.addEventListener('focusin', () => { pausado = true; parar(); });
  area.addEventListener('focusout', () => { pausado = false; iniciar(); });
  document.addEventListener('visibilitychange', iniciar);

  // Arrastar no celular
  let toqueX = null;
  area.addEventListener('touchstart', evento => { toqueX = evento.touches[0].clientX; }, { passive: true });
  area.addEventListener('touchend', evento => {
    if (toqueX === null) return;
    const delta = evento.changedTouches[0].clientX - toqueX;
    toqueX = null;
    if (Math.abs(delta) > 40) {
      mostrar(atual + (delta < 0 ? 1 : -1));
      iniciar();
    }
  });

  // Celular ⇄ computador: troca as imagens
  CARROSSEL_MOBILE.addEventListener('change', renderizar);

  renderizar();
}



carregarCampanhaHome();


/* =============================================================
   MENU MOBILE (botão ☰)
   Painel lateral com seções que abrem e fecham: Catálogo (com as
   categorias da API), Institucional e Conta. Montado aqui para
   valer em todas as páginas que têm o botão .nav-burger.
============================================================= */

const MENU_INSTITUCIONAL = [
  ['sobre.html', 'Sobre a Haze Drip'],
  ['envio.html', 'Envio e prazos'],
  ['trocas.html', 'Trocas e devoluções'],
  ['privacidade.html', 'Política de privacidade'],
  ['termos.html', 'Termos de uso'],
  ['contato.html', 'Contato']
];

function montarMenuMobile() {

  const burger = document.querySelector('.nav-burger');

  if (!burger) {
    return;
  }

  const fundo = document.createElement('div');
  fundo.className = 'menu-mobile-fundo';
  fundo.hidden = true;

  const painel = document.createElement('aside');
  painel.className = 'menu-mobile';
  painel.id = 'menu-mobile';
  painel.setAttribute('role', 'dialog');
  painel.setAttribute('aria-modal', 'true');
  painel.setAttribute('aria-label', 'Menu');
  painel.hidden = true;

  const secao = (id, titulo, itensHtml) => `
    <li class="menu-mobile-grupo">
      <button type="button" class="menu-mobile-secao" aria-expanded="false" aria-controls="${id}">
        <span>${titulo}</span>
        <span class="menu-mobile-seta" aria-hidden="true">▾</span>
      </button>
      <ul class="menu-mobile-sub" id="${id}" hidden>${itensHtml}</ul>
    </li>`;

  const item = (href, texto, extra = '') =>
    `<li><a href="${href}"${extra}>${texto}</a></li>`;

  painel.innerHTML = `
    <div class="menu-mobile-topo">
      <a href="index.html" class="menu-mobile-logo" aria-label="Haze Drip — início">
        <img src="../assets/haze-logo.webp" alt="" width="120" height="40">
      </a>
      <button type="button" class="menu-mobile-fechar" aria-label="Fechar menu">✕</button>
    </div>

    <nav class="menu-mobile-nav" aria-label="Menu principal">
      <ul>
        ${secao('menu-mobile-catalogo', 'Catálogo',
          item('catalogo.html', 'Ver tudo', ' class="menu-mobile-destaque"') +
          item('catalogo.html?promocao=1', 'Promoções') +
          item('catalogo.html?disponivel=1', 'Pronta entrega') +
          '<li class="menu-mobile-carregando" aria-live="polite">Carregando categorias…</li>')}
        ${item('drops.html', 'Drops')}
        ${secao('menu-mobile-institucional', 'Institucional',
          MENU_INSTITUCIONAL.map(([href, texto]) => item(href, texto)).join(''))}
        ${secao('menu-mobile-conta', 'Minha conta',
          item('conta.html', 'Entrar ou criar conta') +
          item('minha-conta.html', 'Meus pedidos') +
          item('sacola.html', 'Sacola'))}
      </ul>
    </nav>`;

  document.body.append(fundo, painel);

  burger.setAttribute('aria-controls', 'menu-mobile');
  burger.setAttribute('aria-expanded', 'false');

  const fechar = painel.querySelector('.menu-mobile-fechar');
  let categoriasCarregadas = false;

  function focaveis() {
    return [...painel.querySelectorAll('a[href], button')]
      .filter(el => !el.closest('[hidden]'));
  }

  function abrir() {
    fundo.hidden = false;
    painel.hidden = false;
    // Força o layout antes da classe, para a transição acontecer
    painel.getBoundingClientRect();
    fundo.classList.add('aberto');
    painel.classList.add('aberto');
    burger.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-mobile-ativo');
    fechar.focus();
  }

  function fecharMenu({ devolverFoco = true } = {}) {
    if (!painel.classList.contains('aberto')) {
      return;
    }
    fundo.classList.remove('aberto');
    painel.classList.remove('aberto');
    burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-mobile-ativo');
    setTimeout(() => {
      if (!painel.classList.contains('aberto')) {
        fundo.hidden = true;
        painel.hidden = true;
      }
    }, 300);
    if (devolverFoco) {
      burger.focus();
    }
  }

  async function carregarCategorias() {

    if (categoriasCarregadas) {
      return;
    }
    categoriasCarregadas = true;

    const aviso = painel.querySelector('.menu-mobile-carregando');

    try {
      const resposta = await fetch(`${API_URL}/categorias`);
      if (!resposta.ok) throw new Error();
      const categorias = await resposta.json();
      aviso.outerHTML = categorias.map(categoria =>
        item(`catalogo.html?categoria=${Number(categoria.id)}`, escaparHtml(categoria.nome))
      ).join('');
    } catch {
      categoriasCarregadas = false; // tenta de novo na próxima abertura
      aviso.textContent = 'Não foi possível carregar as categorias.';
    }
  }

  burger.addEventListener('click', () => {
    if (painel.classList.contains('aberto')) {
      fecharMenu();
    } else {
      abrir();
    }
  });

  fechar.addEventListener('click', () => fecharMenu());
  fundo.addEventListener('click', () => fecharMenu());

  painel.addEventListener('click', evento => {

    const botao = evento.target.closest('.menu-mobile-secao');

    if (botao) {
      const sub = document.getElementById(botao.getAttribute('aria-controls'));
      const abrirSecao = botao.getAttribute('aria-expanded') !== 'true';
      botao.setAttribute('aria-expanded', String(abrirSecao));
      sub.hidden = !abrirSecao;
      if (abrirSecao && sub.id === 'menu-mobile-catalogo') {
        carregarCategorias();
      }
      return;
    }

    // Link escolhido: fecha o painel (a página troca em seguida)
    if (evento.target.closest('a[href]')) {
      fecharMenu({ devolverFoco: false });
    }
  });

  document.addEventListener('keydown', evento => {

    if (!painel.classList.contains('aberto')) {
      return;
    }

    if (evento.key === 'Escape') {
      fecharMenu();
      return;
    }

    // Mantém o foco dentro do painel enquanto ele está aberto
    if (evento.key === 'Tab') {
      const lista = focaveis();
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }
  });

  // Voltou para tela larga com o menu aberto: fecha
  window.matchMedia('(min-width: 861px)').addEventListener('change', evento => {
    if (evento.matches) {
      fecharMenu({ devolverFoco: false });
    }
  });
}

montarMenuMobile();


/* =============================================================
   2d) CATÁLOGO — FAVORITAR PRODUTO (coração)
   -------------------------------------------------------------
   Alterna a classe "active" no botão de coração de cada card.
   -----------------------------------------------------------
   PENDENTE (Etapa "Área do cliente" - backend): hoje o favorito
   não é salvo em lugar nenhum — some ao recarregar a página.
   Quando existir login de usuário, isso deve virar uma chamada
   à API pra guardar a lista de favoritos no banco de dados.
============================================================= */
document.querySelectorAll('.card-fav').forEach(fav => {
  fav.addEventListener('click', (e) => {
    e.preventDefault(); // evita que o clique "vaze" pro link do card, se houver um por cima
    fav.classList.toggle('active');
  });
});


/* =============================================================
   3) PÁGINA DE PRODUTO — SELETOR DE TAMANHO
   -------------------------------------------------------------
   Ao clicar num botão de tamanho (P/M/G/GG), remove o destaque
   dos outros botões do mesmo grupo e destaca só o clicado.
   Tamanhos com o atributo "disabled" (sem estoque) não recebem
   o clique, por isso o :not(:disabled) no seletor.
============================================================= */
document.querySelectorAll('.size-btn:not(:disabled)').forEach(btn => {
  btn.addEventListener('click', () => {
    btn.parentElement.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});
/* Botão de favorito ao lado do "Adicionar ao carrinho" na página de produto */
document.querySelectorAll('.wishlist-btn').forEach(btn => {
  btn.addEventListener('click', () => btn.classList.toggle('active'));
});


/* =============================================================
   4) PÁGINA DE PRODUTO — SELETOR DE COR (SWATCH)
   -------------------------------------------------------------
   Mesma lógica do seletor de tamanho, mas pra bolinhas de cor.
============================================================= */
document.querySelectorAll('.swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    sw.parentElement.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
  });
});


/* =============================================================
   5) PÁGINA DE PRODUTO — MINIATURAS DA GALERIA
   -------------------------------------------------------------
   Ao clicar numa miniatura, copia o SVG/imagem de dentro dela
   pra área principal da galeria (.product-gallery) e marca a
   miniatura clicada como ativa (borda de destaque via CSS).
============================================================= */
document.querySelectorAll('.product-thumbs > div').forEach(t => {
  t.addEventListener('click', () => {
    document.querySelectorAll('.product-thumbs > div').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    const svgHTML = t.querySelector('svg').outerHTML;
    const gallery = document.querySelector('.product-gallery');
    gallery.innerHTML = svgHTML;
  });
});


/* =============================================================
   6) PÁGINA DE PRODUTO — CONTADOR DE QUANTIDADE
   -------------------------------------------------------------
   Botões "−" e "+" ao lado do número de unidades. Trava o
   mínimo em 1 e o máximo em 9 (ajuste esses números aqui se
   precisar de outro limite).
============================================================= */
const qtyEl = document.querySelector('.qty span');
if(qtyEl){
  let qty = 1;
  document.querySelector('.qty .minus').addEventListener('click', () => {
    qty = Math.max(1, qty - 1);
    qtyEl.textContent = qty;
  });
  document.querySelector('.qty .plus-qty').addEventListener('click', () => {
    qty = Math.min(9, qty + 1);
    qtyEl.textContent = qty;
  });
}


/* =============================================================
   7) PÁGINA DE PRODUTO — ADICIONAR AO CARRINHO
   -------------------------------------------------------------
   Por enquanto isso é só uma simulação visual: troca o texto do
   botão pra "ADICIONADO ✓" por 1.6s e soma +1 no número do
   ícone de carrinho no menu (.js-cart-count).
   -----------------------------------------------------------
   PENDENTE (Etapa 8/9 - backend): trocar este bloco por uma
   chamada real, por exemplo:
     fetch('/api/carrinho', { method:'POST', body: JSON.stringify({...}) })
   e atualizar o contador com a resposta do servidor, não só
   somando localmente.
============================================================= */
const addBtn = document.querySelector('.js-add-cart');


/*
  Tamanho obrigatório.
  O botão fica bloqueado (aria-disabled) até o cliente escolher o
  tamanho. Diferente de "disabled", ele ainda recebe o clique: assim
  dá para mostrar a borda vermelha e o aviso em vez de não acontecer
  nada.
*/
function bloquearAdicionarSemTamanho(botao) {
  botao.disabled = false;
  botao.setAttribute('aria-disabled', 'true');
  delete botao.dataset.variacaoId;
}

function liberarAdicionar(botao) {
  botao.disabled = false;
  botao.setAttribute('aria-disabled', 'false');
  esconderAvisoTamanho();
}

function avisarTamanhoObrigatorio() {

  const aviso = document.getElementById('aviso-tamanho');
  const tamanhos = document.getElementById('produto-tamanhos');

  addBtn.classList.remove('erro-tamanho');
  tamanhos?.classList.remove('erro-tamanho');

  // Reinicia a animação mesmo em cliques seguidos
  void addBtn.offsetWidth;

  addBtn.classList.add('erro-tamanho');
  tamanhos?.classList.add('erro-tamanho');

  if (aviso) {
    aviso.hidden = false;
  }

  // Leva o foco ao primeiro tamanho disponível (teclado e leitores de tela)
  tamanhos?.querySelector('.size-btn:not(:disabled)')?.focus({ preventScroll: true });
}

function esconderAvisoTamanho() {
  addBtn?.classList.remove('erro-tamanho');
  document.getElementById('produto-tamanhos')?.classList.remove('erro-tamanho');
  const aviso = document.getElementById('aviso-tamanho');
  if (aviso) {
    aviso.hidden = true;
  }
}


if (addBtn) {

  addBtn.addEventListener('click', () => {

    const variacaoId = Number(
      addBtn.dataset.variacaoId
    );

    if (!variacaoId || addBtn.getAttribute('aria-disabled') === 'true') {
      avisarTamanhoObrigatorio();
      return;
    }


    const produtoId = Number(
      new URLSearchParams(
        window.location.search
      ).get('id')
    );


    const nome = document.getElementById(
      'produto-nome'
    ).textContent;


    const preco = Number(
      document.getElementById('produto-preco').dataset.preco
    );


    const quantidade = Number(
      document.querySelector('.qty span').textContent
    );


    const estoque = Number(
      addBtn.dataset.estoque
    );


    if (quantidade > estoque) {

      alert(
        `Existem apenas ${estoque} unidade(s) disponíveis.`
      );

      return;
    }


    const imagem =
      document.querySelector(
        '#produto-galeria img'
      )?.src || '';


    const item = {

      produtoId: produtoId,

      variacaoId: variacaoId,

      nome: nome,

      preco: preco,

      cor: addBtn.dataset.cor,

      tamanho: addBtn.dataset.tamanho,

      quantidade: quantidade,

      imagem: imagem,

      estoque: estoque
    };


    const carrinho = JSON.parse(
      localStorage.getItem('hazeCarrinho')
    ) || [];


    const existente = carrinho.find(
      produto =>
        produto.variacaoId === variacaoId
    );


    if (existente) {

      const novaQuantidade =
        existente.quantidade + quantidade;


      if (novaQuantidade > estoque) {

        alert(
          `Você já possui unidades deste produto no carrinho. Estoque máximo: ${estoque}.`
        );

        return;
      }


      existente.quantidade =
        novaQuantidade;

    } else {

      carrinho.push(item);
    }


    salvarCarrinho(carrinho);


    atualizarContadorCarrinho();


    const textoOriginal =
      addBtn.textContent;

    addBtn.textContent =
      'ADICIONADO ✓';

    setTimeout(() => {

      addBtn.textContent =
        textoOriginal;

    }, 1600);

  });
}

/*
  Grava a sacola no navegador e avisa a sincronização com a conta
  do cliente (cliente.js), quando houver login.
*/
function salvarCarrinho(carrinho) {

  localStorage.setItem(
    'hazeCarrinho',
    JSON.stringify(carrinho)
  );

  window.HazeCliente?.carrinhoAlterado?.();
}

//contador
function atualizarContadorCarrinho() {

  const carrinho = JSON.parse(
    localStorage.getItem('hazeCarrinho')
  ) || [];


  const quantidadeTotal =
    carrinho.reduce(
      (total, item) =>
        total + Number(item.quantidade),
      0
    );


  document
    .querySelectorAll('.js-cart-count')
    .forEach(contador => {

      contador.textContent =
        quantidadeTotal;

    });
}


atualizarContadorCarrinho();


/* =============================================================
   8) ACORDEÃO (Descrição / Detalhes / Guia de medidas...)
   -------------------------------------------------------------
   Cada item começa fechado (ou aberto, se já tiver a classe
   "open" no HTML). Clicar no cabeçalho alterna aberto/fechado.
   O CSS controla a altura/animação via max-height.
============================================================= */
document.querySelectorAll('.accordion-head').forEach(head => {
  head.addEventListener('click', () => {
    head.parentElement.classList.toggle('open');
  });
});


/* =============================================================
   10) NEWSLETTER — ENVIO DO FORMULÁRIO
   -------------------------------------------------------------
   e.preventDefault() evita que a página recarregue ao enviar o
   formulário (comportamento padrão do HTML). Por enquanto só
   mostra "FEITO ✓" no botão e limpa o campo de e-mail.
   -----------------------------------------------------------
   PENDENTE (Etapa 8 - backend): enviar o e-mail digitado pra
   uma rota da API (ex: POST /api/newsletter) que salva no banco.
============================================================= */
const newsForm = document.querySelector('.js-newsletter');
if(newsForm){
  newsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = newsForm.querySelector('button');
    const original = btn.textContent;
    btn.textContent = 'FEITO ✓';
    newsForm.querySelector('input').value = '';
    setTimeout(() => btn.textContent = original, 1800);
  });
}

/*=========pagina galeria de imagens =========
  Foto grande + miniaturas. No computador, passar o mouse amplia a
  foto no ponto do cursor. Clicar/tocar abre a foto em tela cheia
  (abrirZoomProduto) para ver os detalhes da peça.
============================================== */
function montarGaleriaProduto(imagens, nomeProduto) {

    const galeria = document.getElementById('produto-galeria');
    const miniaturas = document.getElementById('produto-miniaturas');

    if (!galeria || !miniaturas) return;

    galeria.innerHTML = '';
    miniaturas.innerHTML = '';

    if (!imagens || imagens.length === 0) {

        const fallback = document.createElement('img');

        fallback.src = '../assets/haze-logo.webp';
        fallback.alt = nomeProduto;

        galeria.appendChild(fallback);

        return;
    }


    const imagensOrdenadas = [...imagens].sort((a, b) => {

        if (Number(a.principal) !== Number(b.principal)) {
            return Number(b.principal) - Number(a.principal);
        }

        return Number(a.ordem || 0) - Number(b.ordem || 0);
    });

    let indiceAtual = 0;


    function mostrarImagem(indice) {

        indiceAtual = (indice + imagensOrdenadas.length) % imagensOrdenadas.length;

        galeria.querySelector('img')?.remove();

        const foto = document.createElement('img');

        foto.src = otimizarImagem(imagensOrdenadas[indiceAtual].url, 1200);
        foto.decoding = 'async';
        foto.alt = `${nomeProduto} - imagem ${indiceAtual + 1}`;
        foto.draggable = false;

        galeria.prepend(foto);

        miniaturas.querySelectorAll('.product-thumb').forEach((botao, i) => {
            botao.classList.toggle('active', i === indiceAtual);
            botao.setAttribute('aria-current', i === indiceAtual ? 'true' : 'false');
        });
    }


    // Botão "ampliar" sobre a foto (atalho de teclado e dica visual)
    const ampliar = document.createElement('button');

    ampliar.type = 'button';
    ampliar.className = 'product-zoom-btn';
    ampliar.setAttribute('aria-label', 'Ampliar foto');
    ampliar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.2-4.2M11 8v6M8 11h6"/></svg>';

    galeria.appendChild(ampliar);
    galeria.classList.add('zoomavel');

    ampliar.addEventListener('click', evento => {
        evento.stopPropagation();
        abrirZoomProduto(imagensOrdenadas, indiceAtual, nomeProduto, mostrarImagem);
    });


    // Lupa ao passar o mouse (só em telas com mouse)
    const comMouse = window.matchMedia('(hover: hover) and (pointer: fine)');

    galeria.addEventListener('mousemove', evento => {

        if (!comMouse.matches) return;

        const foto = galeria.querySelector('img');
        const area = galeria.getBoundingClientRect();

        foto.style.transformOrigin =
            `${((evento.clientX - area.left) / area.width) * 100}% ${((evento.clientY - area.top) / area.height) * 100}%`;

        galeria.classList.add('lupa');
    });

    galeria.addEventListener('mouseleave', () => {
        galeria.classList.remove('lupa');
    });


    // Toque: arrastar para o lado troca a foto; toque simples abre o zoom
    let inicioToque = null;

    galeria.addEventListener('pointerdown', evento => {
        inicioToque = { x: evento.clientX, y: evento.clientY };
    });

    galeria.addEventListener('pointerup', evento => {

        if (!inicioToque) return;

        const dx = evento.clientX - inicioToque.x;
        const dy = evento.clientY - inicioToque.y;

        inicioToque = null;

        if (evento.target.closest('.product-zoom-btn')) return;

        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && imagensOrdenadas.length > 1) {
            mostrarImagem(indiceAtual + (dx < 0 ? 1 : -1));
            return;
        }

        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
            abrirZoomProduto(imagensOrdenadas, indiceAtual, nomeProduto, mostrarImagem);
        }
    });

    galeria.addEventListener('pointercancel', () => {
        inicioToque = null;
    });


    imagensOrdenadas.forEach((imagem, index) => {

        const botao = document.createElement('button');

        botao.type = 'button';
        botao.className = 'product-thumb';
        botao.setAttribute('aria-label', `Ver imagem ${index + 1}`);

        const foto = document.createElement('img');

        foto.src = otimizarImagem(imagem.url, 200);
        foto.loading = 'lazy';
        foto.alt = '';

        botao.appendChild(foto);

        botao.addEventListener('click', () => mostrarImagem(index));

        miniaturas.appendChild(botao);
    });


    mostrarImagem(0);
}


/*
  Visualizador em tela cheia com zoom.
  - Clique/toque duplo: amplia no ponto (2,5x) ou volta ao normal
  - Mouse: com a foto ampliada, mover o mouse percorre a peça; rodinha amplia
  - Celular: pinça para ampliar, arrastar para mover, deslizar para trocar
  - Teclado: setas trocam a foto, + e - ampliam, Esc fecha
  "aoTrocar" mantém a foto da página igual à última vista.
*/
function abrirZoomProduto(imagens, indiceInicial, nomeProduto, aoTrocar) {

    const ESCALA_CLIQUE = 2.5;
    const ESCALA_MAX = 5;

    const focoAnterior = document.activeElement;

    const modal = document.createElement('div');

    modal.className = 'zoom-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', `Fotos de ${nomeProduto}`);

    modal.innerHTML = `
      <div class="zoom-topo">
        <span class="zoom-contador" aria-live="polite"></span>
        <div class="zoom-acoes">
          <button type="button" class="zoom-botao" data-acao="menos" aria-label="Diminuir zoom">−</button>
          <button type="button" class="zoom-botao" data-acao="mais" aria-label="Aumentar zoom">+</button>
          <button type="button" class="zoom-botao zoom-fechar" data-acao="fechar" aria-label="Fechar">✕</button>
        </div>
      </div>
      <div class="zoom-palco">
        <img class="zoom-img" alt="" draggable="false">
      </div>
      <button type="button" class="zoom-seta zoom-anterior" data-acao="anterior" aria-label="Foto anterior">‹</button>
      <button type="button" class="zoom-seta zoom-proxima" data-acao="proxima" aria-label="Próxima foto">›</button>
      <div class="zoom-miniaturas"></div>
      <p class="zoom-dica">Clique ou toque duas vezes na foto para ampliar</p>`;

    const palco = modal.querySelector('.zoom-palco');
    const foto = modal.querySelector('.zoom-img');
    const contador = modal.querySelector('.zoom-contador');
    const tiraMiniaturas = modal.querySelector('.zoom-miniaturas');

    let indice = indiceInicial;
    let escala = 1;
    let x = 0;
    let y = 0;

    if (imagens.length < 2) {
        modal.classList.add('zoom-unica');
    }

    tiraMiniaturas.innerHTML = imagens.map((imagem, i) => `
      <button type="button" class="zoom-miniatura" data-indice="${i}" aria-label="Ver imagem ${i + 1}">
        <img src="${escaparHtml(otimizarImagem(imagem.url, 160))}" alt="" loading="lazy">
      </button>`).join('');


    function aplicar(animar = true) {

        // Não deixa a foto sair da tela
        const largura = palco.clientWidth;
        const altura = palco.clientHeight;
        const limiteX = (largura * (escala - 1)) / 2;
        const limiteY = (altura * (escala - 1)) / 2;

        x = Math.max(-limiteX, Math.min(limiteX, x));
        y = Math.max(-limiteY, Math.min(limiteY, y));

        foto.style.transition = animar ? 'transform .25s ease' : 'none';
        foto.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
        modal.classList.toggle('ampliado', escala > 1);
    }


    // Ponto da tela relativo ao centro do palco
    function pontoNoPalco(clienteX, clienteY) {
        const area = palco.getBoundingClientRect();
        return {
            dx: clienteX - (area.left + area.width / 2),
            dy: clienteY - (area.top + area.height / 2)
        };
    }


    // Amplia mantendo o ponto (dx, dy) parado sob o dedo/cursor
    function ampliarEm(novaEscala, dx = 0, dy = 0, animar = true) {

        novaEscala = Math.max(1, Math.min(ESCALA_MAX, novaEscala));

        const px = (dx - x) / escala;
        const py = (dy - y) / escala;

        escala = novaEscala;
        x = escala === 1 ? 0 : dx - escala * px;
        y = escala === 1 ? 0 : dy - escala * py;

        aplicar(animar);
    }


    function mostrar(novoIndice) {

        indice = (novoIndice + imagens.length) % imagens.length;

        escala = 1;
        x = 0;
        y = 0;
        aplicar(false);

        foto.src = otimizarImagem(imagens[indice].url, 2000);
        foto.alt = `${nomeProduto} - imagem ${indice + 1}`;
        contador.textContent = `${indice + 1} / ${imagens.length}`;

        tiraMiniaturas.querySelectorAll('.zoom-miniatura').forEach((botao, i) => {
            botao.classList.toggle('ativa', i === indice);
        });

        tiraMiniaturas.children[indice]?.scrollIntoView({ block: 'nearest', inline: 'center' });

        if (aoTrocar) aoTrocar(indice);
    }


    function fechar() {
        modal.remove();
        document.body.classList.remove('zoom-aberto');
        document.removeEventListener('keydown', teclado);
        window.removeEventListener('resize', aoRedimensionar);
        focoAnterior?.focus?.();
    }


    function teclado(evento) {

        if (evento.key === 'Escape') fechar();
        else if (evento.key === 'ArrowRight') mostrar(indice + 1);
        else if (evento.key === 'ArrowLeft') mostrar(indice - 1);
        else if (evento.key === '+' || evento.key === '=') ampliarEm(escala + 1);
        else if (evento.key === '-') ampliarEm(escala - 1);
        else if (evento.key === 'Tab') {

            // Mantém o foco dentro do visualizador
            const focaveis = [...modal.querySelectorAll('button')].filter(b => b.offsetParent !== null);
            const primeiro = focaveis[0];
            const ultimo = focaveis[focaveis.length - 1];

            if (evento.shiftKey && document.activeElement === primeiro) {
                evento.preventDefault();
                ultimo.focus();
            } else if (!evento.shiftKey && document.activeElement === ultimo) {
                evento.preventDefault();
                primeiro.focus();
            }
        }
    }


    modal.addEventListener('click', evento => {

        const botao = evento.target.closest('button');

        if (!botao) return;

        const acao = botao.dataset.acao;

        if (acao === 'fechar') fechar();
        else if (acao === 'anterior') mostrar(indice - 1);
        else if (acao === 'proxima') mostrar(indice + 1);
        else if (acao === 'mais') ampliarEm(escala + 1);
        else if (acao === 'menos') ampliarEm(escala - 1);
        else if (botao.dataset.indice != null) mostrar(Number(botao.dataset.indice));
    });


    /* ---------- Mouse ---------- */

    palco.addEventListener('wheel', evento => {
        evento.preventDefault();
        const { dx, dy } = pontoNoPalco(evento.clientX, evento.clientY);
        ampliarEm(escala * (evento.deltaY < 0 ? 1.25 : 0.8), dx, dy, false);
    }, { passive: false });


    /* ---------- Ponteiros (mouse e toque) ---------- */

    const ponteiros = new Map();
    let gesto = null;
    let ultimoToque = 0;

    palco.addEventListener('pointerdown', evento => {

        palco.setPointerCapture(evento.pointerId);
        ponteiros.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

        if (ponteiros.size === 2) {

            const [a, b] = [...ponteiros.values()];

            gesto = {
                tipo: 'pinca',
                distancia: Math.hypot(a.x - b.x, a.y - b.y),
                escala
            };

        } else if (ponteiros.size === 1) {

            gesto = {
                tipo: 'arrasto',
                inicioX: evento.clientX,
                inicioY: evento.clientY,
                x,
                y,
                moveu: false
            };
        }
    });

    palco.addEventListener('pointermove', evento => {

        // Mouse com a foto ampliada: a foto acompanha o cursor
        if (evento.pointerType === 'mouse' && ponteiros.size === 0) {

            if (escala > 1) {
                const { dx, dy } = pontoNoPalco(evento.clientX, evento.clientY);
                x = -dx * (escala - 1);
                y = -dy * (escala - 1);
                aplicar(false);
            }

            return;
        }

        if (!ponteiros.has(evento.pointerId)) return;

        ponteiros.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

        if (gesto?.tipo === 'pinca' && ponteiros.size === 2) {

            const [a, b] = [...ponteiros.values()];
            const { dx, dy } = pontoNoPalco((a.x + b.x) / 2, (a.y + b.y) / 2);

            ampliarEm(gesto.escala * (Math.hypot(a.x - b.x, a.y - b.y) / gesto.distancia), dx, dy, false);

        } else if (gesto?.tipo === 'arrasto') {

            const deslocX = evento.clientX - gesto.inicioX;
            const deslocY = evento.clientY - gesto.inicioY;

            if (Math.abs(deslocX) > 6 || Math.abs(deslocY) > 6) gesto.moveu = true;

            if (escala > 1) {
                x = gesto.x + deslocX;
                y = gesto.y + deslocY;
                aplicar(false);
            } else if (evento.pointerType !== 'mouse') {
                // Prévia do deslizar para trocar de foto
                foto.style.transition = 'none';
                foto.style.transform = `translateX(${deslocX}px)`;
            }
        }
    });

    function soltar(evento) {

        if (!ponteiros.has(evento.pointerId)) return;

        ponteiros.delete(evento.pointerId);

        if (gesto?.tipo === 'pinca') {
            // Terminou a pinça: o dedo que sobrou não vira clique
            gesto = ponteiros.size ? { tipo: 'fim' } : null;
            if (escala < 1.05) ampliarEm(1);
            return;
        }

        if (gesto?.tipo !== 'arrasto' || evento.type === 'pointercancel') {
            gesto = null;
            aplicar();
            return;
        }

        const deslocX = evento.clientX - gesto.inicioX;
        const { moveu } = gesto;

        gesto = null;

        // Deslizou com a foto no tamanho normal: troca a foto
        if (escala === 1 && evento.pointerType !== 'mouse' && Math.abs(deslocX) > 60 && imagens.length > 1) {
            mostrar(indice + (deslocX < 0 ? 1 : -1));
            return;
        }

        if (moveu) {
            aplicar();
            return;
        }

        const { dx, dy } = pontoNoPalco(evento.clientX, evento.clientY);

        if (evento.pointerType === 'mouse') {
            // Clique: amplia no ponto ou volta ao normal
            ampliarEm(escala > 1 ? 1 : ESCALA_CLIQUE, dx, dy);
            if (escala > 1) {
                x = -dx * (escala - 1);
                y = -dy * (escala - 1);
                aplicar();
            }
            return;
        }

        // Toque duplo: amplia no ponto ou volta ao normal
        const agora = Date.now();

        if (agora - ultimoToque < 300) {
            ultimoToque = 0;
            ampliarEm(escala > 1 ? 1 : ESCALA_CLIQUE, dx, dy);
        } else {
            ultimoToque = agora;
            aplicar();
        }
    }

    palco.addEventListener('pointerup', soltar);
    palco.addEventListener('pointercancel', soltar);


    const aoRedimensionar = () => aplicar(false);

    window.addEventListener('resize', aoRedimensionar);


    document.body.appendChild(modal);
    document.body.classList.add('zoom-aberto');
    document.addEventListener('keydown', teclado);

    mostrar(indice);

    modal.querySelector('.zoom-fechar').focus();
}

async function carregarVariacoesProduto(produtoId) {

  const coresEl = document.getElementById('produto-cores');
  const tamanhosEl = document.getElementById('produto-tamanhos');
  const estoqueEl = document.getElementById('produto-estoque');
  const adicionarBtn = document.querySelector('.js-add-cart');

  if (!coresEl || !tamanhosEl || !estoqueEl) return;

  try {

    const resposta = await fetch(
      `${API_URL}/produtos/${produtoId}/variacoes`
    );

    if (!resposta.ok) {
      throw new Error('Erro ao carregar variações');
    }

    const variacoes = await resposta.json();

    coresEl.innerHTML = '';
    tamanhosEl.innerHTML = '';

    if (variacoes.length === 0) {
      estoqueEl.textContent = 'Produto indisponível';
      if (adicionarBtn) adicionarBtn.disabled = true;
      return;
    }

    const cores = [...new Set(
      variacoes.map(variacao => variacao.cor)
    )];

// Cor da bolinha: tabela única CORES_VARIACAO (topo deste arquivo)
const obterCorCss = corDaVariacao;

const nomeCorSelecionada = document.createElement('span');

nomeCorSelecionada.className = 'produto-cor-atual';
nomeCorSelecionada.textContent = cores[0];


const listaCores = document.createElement('div');

listaCores.className = 'swatches';


coresEl.appendChild(nomeCorSelecionada);
coresEl.appendChild(listaCores);


cores.forEach((cor, index) => {

  const botaoCor = document.createElement('button');

  botaoCor.type = 'button';
  botaoCor.className = 'swatch';

  // background (e não backgroundColor): aceita degradê (Jeans, Estampado)
  botaoCor.style.background =
    obterCorCss(cor);

  botaoCor.title = cor;

  botaoCor.setAttribute(
    'aria-label',
    `Selecionar cor ${cor}`
  );


  if (index === 0) {
    botaoCor.classList.add('active');
  }


  botaoCor.addEventListener('click', () => {

    listaCores
      .querySelectorAll('.swatch')
      .forEach(btn => {
        btn.classList.remove('active');
      });


    botaoCor.classList.add('active');

    nomeCorSelecionada.textContent = cor;

    montarTamanhos(cor);
  });


  listaCores.appendChild(botaoCor);
});
    


    /*
      Grade fixa de tamanhos: P, M, G, GG e G1 aparecem sempre, nesta
      ordem, em todos os produtos de vestuário, não importa a ordem em
      que o administrador cadastrou.
      - Tamanho cadastrado e com estoque: botão disponível.
      - Tamanho sem cadastro ou com estoque zerado: botão desabilitado,
        com um "X" no canto (volta sozinho quando o estoque é abastecido).
      - Tamanhos fora da grade (ex.: XG, 38) aparecem depois de G1.
      - Produto sem nenhum tamanho da grade (ex.: boné "U") mostra só
        os tamanhos dele, para não exibir P a G1 riscados à toa.
    */
    const TAMANHOS_FIXOS = ['P', 'M', 'G', 'GG', 'G1'];

    const normalizarTamanho = tamanho =>
      String(tamanho || '').trim().toUpperCase();

    function gradeDeTamanhos(variacoesDaCor) {

      const porTamanho = new Map(
        variacoesDaCor.map(v => [normalizarTamanho(v.tamanho), v])
      );

      const temGradeFixa = TAMANHOS_FIXOS.some(t => porTamanho.has(t));

      const extras = [...porTamanho.keys()]
        .filter(t => !TAMANHOS_FIXOS.includes(t))
        .map(t => ({ tamanho: porTamanho.get(t).tamanho, variacao: porTamanho.get(t) }));

      if (!temGradeFixa) return extras;

      return [
        ...TAMANHOS_FIXOS.map(t => ({ tamanho: t, variacao: porTamanho.get(t) || null })),
        ...extras
      ];
    }

    function montarTamanhos(corSelecionada) {

      tamanhosEl.innerHTML = '';

      const variacoesDaCor = variacoes.filter(
        variacao => variacao.cor === corSelecionada
      );

      gradeDeTamanhos(variacoesDaCor).forEach(({ tamanho, variacao }) => {

        const botaoTamanho = document.createElement('button');

        botaoTamanho.type = 'button';
        botaoTamanho.className = 'size-btn';
        botaoTamanho.textContent = tamanho;

        // Sem cadastro ou sem estoque: desabilitado, com o "X" (CSS .size-btn--esgotado)
        if (!variacao || Number(variacao.estoque) <= 0) {
          botaoTamanho.disabled = true;
          botaoTamanho.classList.add('size-btn--esgotado');
          botaoTamanho.setAttribute('aria-label', `Tamanho ${tamanho} esgotado`);
          botaoTamanho.title = 'Esgotado';
          tamanhosEl.appendChild(botaoTamanho);
          return;
        }

        botaoTamanho.addEventListener('click', () => {

          tamanhosEl
            .querySelectorAll('.size-btn')
            .forEach(btn => btn.classList.remove('active'));

          botaoTamanho.classList.add('active');

          estoqueEl.textContent =
            `${variacao.estoque} unidade(s) disponível(is)`;

          if (adicionarBtn) {
            liberarAdicionar(adicionarBtn);

            adicionarBtn.dataset.variacaoId = variacao.id;
            adicionarBtn.dataset.cor = variacao.cor;
            adicionarBtn.dataset.tamanho = variacao.tamanho;
            adicionarBtn.dataset.estoque = variacao.estoque;
          }
        });

        tamanhosEl.appendChild(botaoTamanho);
      });

      estoqueEl.textContent = 'Selecione um tamanho';

      if (adicionarBtn) {
        bloquearAdicionarSemTamanho(adicionarBtn);
      }
    }


    montarTamanhos(cores[0]);

  } catch (erro) {

    console.error(
      'Erro ao carregar variações:',
      erro
    );

    estoqueEl.textContent =
      'Não foi possível verificar o estoque';
  }
}

/* =============================================================
   PÁGINA DE PRODUTO — CARREGAR DADOS
============================================================= */
async function carregarProduto() {

  const nomeEl = document.getElementById('produto-nome');

  /*
   Se produto-nome não existe, significa que estamos
   na Home ou no Catálogo. Então a função para aqui.
  */
  if (!nomeEl) {
    return;
  }


  /*
   Pega os parâmetros da URL.

   Exemplo:
   produto.html?id=3

   produtoId receberá 3.
  */
  const parametros = new URLSearchParams(
    window.location.search
  );

  const produtoId = Number(
    parametros.get('id')
  );


  /*
   Validação do ID.
  */
  if (!Number.isInteger(produtoId) || produtoId <= 0) {

    nomeEl.textContent = 'Produto não encontrado';

    document.getElementById(
      'produto-descricao'
    ).textContent =
      'Nenhum produto foi selecionado.';

    return;
  }


  try {

    /*
     Busca o produto no backend.
    */
    const resposta = await fetch(
      `${API_URL}/produtos/${produtoId}`
    );


    /*
     Se o servidor responder 404, 500 etc.
    */
    if (!resposta.ok) {
      throw new Error(
        'Não foi possível carregar o produto'
      );
    }


    /*
     Converte a resposta para objeto JavaScript.
    */
    const produto = await resposta.json();


    /* =========================================
       NOME
    ========================================== */

    document.getElementById(
      'produto-nome'
    ).textContent = produto.nome;


    /* =========================================
       CATEGORIA
    ========================================== */

    document.getElementById(
      'produto-categoria'
    ).textContent =
      produto.categoria_nome || 'HAZE DRIP';


    /* =========================================
       DESCRIÇÃO
    ========================================== */

    const descricao =
      produto.descricao ||
      'Produto Haze Drip.';


    document.getElementById(
      'produto-descricao'
    ).textContent = descricao;


    document.getElementById(
      'produto-descricao-completa'
    ).textContent = descricao;


    /* =========================================
       PREÇO
    ========================================== */

    const preco = Number(produto.preco);

    const precoEl =
      document.getElementById('produto-preco');

    // Preço efetivo guardado no elemento (usado ao adicionar à sacola)
    precoEl.dataset.preco = preco;

    precoEl.innerHTML =
      montarPrecoPromocional(produto) +
      `<span class="preco-atual">${formatarMoeda(preco)}</span>`;


    /* =========================================
       ÚLTIMA PEÇA
    ========================================== */

    document.getElementById(
      'produto-ultima-peca'
    ).hidden = Number(produto.estoque_total) !== 1;


    /* =========================================
       PARCELAMENTO
    ========================================== */

    const valorParcela = preco / 6;


    document.getElementById(
      'produto-parcelamento'
    ).textContent =
      `6x de ${
        valorParcela.toLocaleString(
          'pt-BR',
          {
            style: 'currency',
            currency: 'BRL'
          }
        )
      } sem juros`;


    /* =========================================
       BREADCRUMB
    ========================================== */

    document.getElementById(
      'produto-breadcrumb'
    ).textContent = produto.nome;


    /* =========================================
       TÍTULO DA ABA DO NAVEGADOR
    ========================================== */

    document.title =
      `${produto.nome} — Haze Drip`;


    /* galeria de imagens */
    montarGaleriaProduto(produto.imagens || [],produto.nome);

    await carregarVariacoesProduto(produtoId);

    console.log(
      'Produto carregado:',
      produto
    );

  } catch (erro) {

    console.error(
      'Erro ao carregar produto:',
      erro
    );


    nomeEl.textContent =
      'Produto não encontrado';


    document.getElementById(
      'produto-descricao'
    ).textContent =
      'Não foi possível carregar este produto.';

  }

}


/*
Executa quando a página abre.
*/
carregarProduto();
function carregarSacola() {

  const container =
    document.getElementById('sacola-itens');

  if (!container) {
    return;
  }


  const carrinho = JSON.parse(
    localStorage.getItem('hazeCarrinho')
  ) || [];


  const subtotalEl =
    document.getElementById('sacola-subtotal');

  const totalEl =
    document.getElementById('sacola-total');


  if (carrinho.length === 0) {

    container.innerHTML = `
      <div class="sacola-vazia">

        <h2>Sua sacola está vazia</h2>

        <p>
          Explore os drops da Haze e encontre sua próxima peça.
        </p>

        <a
          href="catalogo.html"
          class="btn"
        >
          Ver catálogo
        </a>

      </div>
    `;

    subtotalEl.textContent = 'R$ 0,00';
    totalEl.textContent = 'R$ 0,00';

    document.dispatchEvent(new Event('sacola:atualizada'));

    return;
  }


  container.innerHTML = '';


  let total = 0;

  let temIndisponivel = false;


  carrinho.forEach((item, index) => {

    // Item marcado pela API como esgotado/inativo não entra no total
    const disponivel = item.disponivel !== false;

    if (!disponivel) {
      temIndisponivel = true;
    }

    const subtotal = disponivel
      ? Number(item.preco) * Number(item.quantidade)
      : 0;


    total += subtotal;


    const artigo =
      document.createElement('article');


    artigo.className = disponivel
      ? 'sacola-item'
      : 'sacola-item sacola-item-indisponivel';


    artigo.innerHTML = `

      <div class="sacola-item-imagem">

        <img
          src="${escaparHtml(item.imagem || '../assets/haze-logo.webp')}"
          alt="${escaparHtml(item.nome)}"
        >

      </div>


      <div class="sacola-item-info">

        <h3>
          ${escaparHtml(item.nome)}
        </h3>

        <p>
          Cor: ${escaparHtml(item.cor)}
        </p>

        <p>
          Tamanho: ${escaparHtml(item.tamanho)}
        </p>

        ${
          item.aviso
            ? `<p class="sacola-aviso">${escaparHtml(item.aviso)}</p>`
            : ''
        }

        <p class="sacola-estoque">
  ${
    Number(item.estoque) === 1
      ? 'Última unidade disponível'
      : `${Number(item.estoque)} unidades disponíveis`
  }
</p>

        <div class="sacola-quantidade">

  <button
    type="button"
    class="sacola-menos"
    aria-label="Diminuir quantidade"
  >
    −
  </button>

  <span>
    ${Number(item.quantidade)}
  </span>

  <button
  type="button"
  class="sacola-mais"
  aria-label="Aumentar quantidade"
  ${
    Number(item.quantidade) >= Number(item.estoque)
      ? 'disabled'
      : ''
  }
>
  +
</button>

</div>

<button
  type="button"
  class="sacola-remover"
>
  Remover
</button>

      </div>


      <div class="sacola-item-preco">

        <strong>
          ${
            subtotal.toLocaleString(
              'pt-BR',
              {
                style: 'currency',
                currency: 'BRL'
              }
            )
          }
        </strong>

        <small>
          ${
            Number(item.preco)
              .toLocaleString(
                'pt-BR',
                {
                  style: 'currency',
                  currency: 'BRL'
                }
              )
          }
          cada
        </small>

      </div>

    `;
    const botaoMenos =
  artigo.querySelector('.sacola-menos');

const botaoMais =
  artigo.querySelector('.sacola-mais');

const botaoRemover =
  artigo.querySelector('.sacola-remover');


botaoMenos.addEventListener('click', () => {

  if (item.quantidade > 1) {

    carrinho[index].quantidade--;

    salvarCarrinho(carrinho);

    atualizarContadorCarrinho();
    carregarSacola();
  }

});


botaoMais.addEventListener('click', () => {

  const estoqueMaximo =
    Number(item.estoque || 99);


  if (item.quantidade >= estoqueMaximo) {
    return;
  }


  carrinho[index].quantidade++;


  salvarCarrinho(carrinho);


  atualizarContadorCarrinho();
  carregarSacola();

});


botaoRemover.addEventListener('click', () => {

  carrinho.splice(index, 1);


  salvarCarrinho(carrinho);


  atualizarContadorCarrinho();
  carregarSacola();

});


    container.appendChild(artigo);

  });


  const totalFormatado =
    total.toLocaleString(
      'pt-BR',
      {
        style: 'currency',
        currency: 'BRL'
      }
    );


  subtotalEl.textContent =
    totalFormatado;

  totalEl.textContent =
    totalFormatado;


  // Não deixa seguir para o checkout com item esgotado/indisponível
  const finalizar =
    document.querySelector('.sacola-finalizar');

  if (finalizar) {

    finalizar.classList.toggle('desativado', temIndisponivel);

    finalizar.setAttribute('aria-disabled', temIndisponivel ? 'true' : 'false');

    finalizar.onclick = temIndisponivel
      ? evento => {
          evento.preventDefault();
          alert('Remova os itens indisponíveis da sacola para continuar.');
        }
      : null;
  }

  // Avisa o "Calcular frete" (sacola-frete.js) para refazer a cotação
  document.dispatchEvent(new Event('sacola:atualizada'));
}


carregarSacola();

/*
  Checkout e confirmação do pedido ficam em checkout.js
  e pedido-confirmado.js (carregados só nessas páginas).
*/