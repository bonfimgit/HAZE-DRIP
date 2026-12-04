/*
  Painel > Banners (banners.html)

  Cadastra, edita e exclui os banners do topo da Home.
  - Imagem do computador: obrigatória (1200 x 960).
  - Imagem do celular: opcional (1080 x 1920).
  - "Mostrar no computador" / "Mostrar no celular": em qual tela aparece.
  Ao escolher uma imagem, o painel confere a medida e avisa se estiver
  fora do recomendado (o envio continua permitido).
  API: GET/POST /admin/banners, PUT/DELETE /admin/banners/:id
*/

const MEDIDAS_BANNER = {
  desktop: { largura: 1200, altura: 960, nome: 'computador' },
  mobile: { largura: 1080, altura: 1920, nome: 'celular' }
};

const $banner = id => document.getElementById(id);

const bannerForm = $banner('banner-form');
const bannerSalvar = $banner('banner-salvar');
const bannerCancelar = $banner('banner-cancelar');
const bannerMensagem = $banner('banner-mensagem');
const bannersLista = $banner('banners-lista');

let bannersCache = [];
let bannerEditando = null; // banner em edição (null = novo)


/* -------------------------------------------------------------
   PRÉVIAS E CONFERÊNCIA DE MEDIDA
------------------------------------------------------------- */
function mostrarPrevia(tipo, url) {
  const img = $banner(`banner-previa-${tipo}`);
  const vazio = $banner(`banner-vazio-${tipo}`);
  img.hidden = !url;
  vazio.hidden = Boolean(url);
  if (url) img.src = url;
  else img.removeAttribute('src');
}

function conferirMedida(tipo, arquivo) {

  const aviso = $banner(`banner-medida-${tipo}`);
  aviso.textContent = '';
  aviso.classList.remove('ok');

  if (!arquivo) return;

  const url = URL.createObjectURL(arquivo);
  mostrarPrevia(tipo, url);

  const teste = new Image();
  teste.onload = () => {
    const { largura, altura, nome } = MEDIDAS_BANNER[tipo];
    const proporcaoCerta = Math.abs(teste.naturalWidth / teste.naturalHeight - largura / altura) < 0.03;
    if (proporcaoCerta && teste.naturalWidth >= largura * 0.9) {
      aviso.textContent = `✓ ${teste.naturalWidth} × ${teste.naturalHeight} px: medida certa para ${nome}.`;
      aviso.classList.add('ok');
    } else {
      aviso.textContent = `Atenção: a imagem tem ${teste.naturalWidth} × ${teste.naturalHeight} px. ` +
        `O recomendado para ${nome} é ${largura} × ${altura} px; fora disso a arte pode ficar com faixas pretas.`;
    }
  };
  teste.src = url;

  atualizarAlertaMobile();
}

// Celular marcado sem imagem de celular: avisa que vai aparecer pequeno
function atualizarAlertaMobile() {

  const temArquivoMobile = $banner('banner-imagem-mobile').files.length > 0;
  const temMobileSalvo = bannerEditando?.imagem_mobile_url && !$banner('banner-remover-mobile').checked;
  const mostrarMobile = $banner('banner-mostrar-mobile').checked;

  $banner('banner-alerta-mobile').hidden = !(mostrarMobile && !temArquivoMobile && !temMobileSalvo);
}

['desktop', 'mobile'].forEach(tipo => {
  $banner(`banner-imagem-${tipo}`).addEventListener('change', evento => {
    conferirMedida(tipo, evento.target.files[0]);
  });
});

['banner-mostrar-mobile', 'banner-remover-mobile'].forEach(id => {
  $banner(id).addEventListener('change', atualizarAlertaMobile);
});


/* -------------------------------------------------------------
   FORMULÁRIO
------------------------------------------------------------- */
function mensagem(texto, sucesso = false) {
  bannerMensagem.textContent = texto;
  bannerMensagem.classList.toggle('sucesso', sucesso);
}

function limparFormulario() {

  bannerEditando = null;
  bannerForm.reset();
  $banner('banner-ordem').value = String(bannersCache.length);
  ['desktop', 'mobile'].forEach(tipo => {
    mostrarPrevia(tipo, null);
    $banner(`banner-medida-${tipo}`).textContent = '';
  });
  $banner('banner-remover-mobile-rotulo').hidden = true;
  $banner('banner-form-rotulo').textContent = 'NOVO BANNER';
  $banner('banner-form-titulo').textContent = 'Cadastrar banner';
  bannerSalvar.textContent = 'Cadastrar banner';
  bannerCancelar.hidden = true;
  atualizarAlertaMobile();
}

function editarBanner(id) {

  const banner = bannersCache.find(item => item.id === id);
  if (!banner) return;

  limparFormulario();
  bannerEditando = banner;

  $banner('banner-titulo').value = banner.titulo || '';
  $banner('banner-link').value = banner.link || '';
  $banner('banner-ordem').value = banner.ordem;
  $banner('banner-mostrar-desktop').checked = banner.mostrar_desktop;
  $banner('banner-mostrar-mobile').checked = banner.mostrar_mobile;
  $banner('banner-ativo').checked = banner.ativo;
  mostrarPrevia('desktop', banner.imagem_desktop_url);
  mostrarPrevia('mobile', banner.imagem_mobile_url);
  $banner('banner-remover-mobile-rotulo').hidden = !banner.imagem_mobile_url;

  $banner('banner-form-rotulo').textContent = `EDITANDO BANNER #${banner.id}`;
  $banner('banner-form-titulo').textContent = banner.titulo || 'Editar banner';
  bannerSalvar.textContent = 'Salvar alterações';
  bannerCancelar.hidden = false;
  atualizarAlertaMobile();
  mensagem('');

  bannerForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

bannerCancelar.addEventListener('click', () => {
  limparFormulario();
  mensagem('');
});

bannerForm.addEventListener('submit', async evento => {

  evento.preventDefault();
  mensagem('');

  const desktop = $banner('banner-imagem-desktop').files[0];
  const mobile = $banner('banner-imagem-mobile').files[0];

  if (!bannerEditando && !desktop) {
    mensagem('Escolha a imagem do computador (1200 × 960).');
    return;
  }

  if (!$banner('banner-mostrar-desktop').checked && !$banner('banner-mostrar-mobile').checked) {
    mensagem('Marque pelo menos uma tela: computador ou celular.');
    return;
  }

  const dados = new FormData();
  dados.append('titulo', $banner('banner-titulo').value.trim());
  dados.append('link', $banner('banner-link').value.trim());
  dados.append('ordem', $banner('banner-ordem').value || '0');
  dados.append('mostrar_desktop', $banner('banner-mostrar-desktop').checked);
  dados.append('mostrar_mobile', $banner('banner-mostrar-mobile').checked);
  dados.append('ativo', $banner('banner-ativo').checked);
  if (desktop) dados.append('imagem_desktop', desktop);
  if (mobile) dados.append('imagem_mobile', mobile);
  if (bannerEditando && !mobile && $banner('banner-remover-mobile').checked) {
    dados.append('remover_mobile', 'true');
  }

  const textoBotao = bannerSalvar.textContent;
  bannerSalvar.disabled = true;
  bannerSalvar.textContent = 'SALVANDO...';

  try {

    const resposta = await fetch(
      bannerEditando
        ? `${HAZE_API_URL}/admin/banners/${bannerEditando.id}`
        : `${HAZE_API_URL}/admin/banners`,
      {
        method: bannerEditando ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${sessionStorage.getItem(ADMIN_TOKEN_KEY)}` },
        body: dados
      }
    );

    if (resposta.status === 401) {
      sairAdmin();
      return;
    }

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(resultado.mensagem || 'Não foi possível salvar o banner.');
    }

    limparFormulario();
    mensagem(resultado.mensagem || 'Banner salvo.', true);
    await carregarBanners();

  } catch (erro) {
    mensagem(erro.message);
  } finally {
    bannerSalvar.disabled = false;
    if (bannerSalvar.textContent === 'SALVANDO...') bannerSalvar.textContent = textoBotao;
  }
});


/* -------------------------------------------------------------
   LISTA
------------------------------------------------------------- */
function telasDoBanner(banner) {
  const telas = [];
  if (banner.mostrar_desktop) telas.push('Computador');
  if (banner.mostrar_mobile) telas.push(banner.imagem_mobile_url ? 'Celular' : 'Celular (imagem do computador)');
  return telas.join(' · ');
}

function desenharLista() {

  if (bannersCache.length === 0) {
    bannersLista.innerHTML = `
      <p class="admin-upload-help">
        Nenhum banner cadastrado. Enquanto isso, a Home mostra o logo HAZE.
      </p>`;
    return;
  }

  bannersLista.innerHTML = bannersCache.map(banner => `
    <article class="admin-banner-item${banner.ativo ? '' : ' inativo'}">
      <div class="admin-banner-item-imagens">
        <img src="${escaparHtmlPainel(banner.imagem_desktop_url)}" alt="Computador" class="desktop">
        ${banner.imagem_mobile_url
          ? `<img src="${escaparHtmlPainel(banner.imagem_mobile_url)}" alt="Celular" class="mobile">`
          : '<span class="mobile sem-imagem">sem imagem de celular</span>'}
      </div>
      <div class="admin-banner-item-info">
        <strong>${escaparHtmlPainel(banner.titulo || `Banner #${banner.id}`)}</strong>
        <span>Ordem ${banner.ordem} · ${banner.ativo ? 'Ativo' : 'Inativo'}</span>
        <span>${escaparHtmlPainel(telasDoBanner(banner))}</span>
        <span>Link: ${escaparHtmlPainel(banner.link || 'catalogo.html')}</span>
      </div>
      <div class="admin-banner-item-acoes">
        <button type="button" class="admin-secondary-btn" data-editar="${banner.id}">Editar</button>
        <button type="button" class="admin-secondary-btn admin-banner-excluir" data-excluir="${banner.id}">Excluir</button>
      </div>
    </article>`).join('');
}

bannersLista.addEventListener('click', async evento => {

  const editar = evento.target.closest('[data-editar]');
  if (editar) {
    editarBanner(Number(editar.dataset.editar));
    return;
  }

  const excluir = evento.target.closest('[data-excluir]');
  if (!excluir) return;

  const id = Number(excluir.dataset.excluir);
  if (!window.confirm('Excluir este banner? As imagens também serão apagadas.')) return;

  excluir.disabled = true;

  try {
    await adminApi(`/admin/banners/${id}`, { metodo: 'DELETE' });
    if (bannerEditando?.id === id) limparFormulario();
    mensagem('Banner excluído.', true);
    await carregarBanners();
  } catch (erro) {
    mensagem(erro.message);
    excluir.disabled = false;
  }
});

async function carregarBanners() {
  try {
    bannersCache = await adminApi('/admin/banners');
    desenharLista();
    if (!bannerEditando) $banner('banner-ordem').value = String(bannersCache.length);
  } catch (erro) {
    bannersLista.innerHTML = `<p class="admin-upload-help">${escaparHtmlPainel(erro.message)}</p>`;
  }
}

limparFormulario();
carregarBanners();
