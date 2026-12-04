/*
  Banners da Home: cadastro no painel e lista pública para a loja.

  Formulário multipart com dois arquivos:
    imagem_desktop  (obrigatória ao criar) — 1200 x 960, horizontal
    imagem_mobile   (opcional)             — 1080 x 1920, vertical
  Campos: titulo, link, mostrar_desktop, mostrar_mobile, ordem, ativo,
          remover_mobile (edição: apaga a imagem do celular)
*/

const { Router } = require('express');

const valida = require('../../utils/validacao');
const { requisicaoInvalida } = require('../../utils/erros');
const { autenticarAdmin } = require('../../middlewares/autenticacao');
const { uploadImagem } = require('../../middlewares/upload');
const { cachePublico } = require('../../middlewares/cache');
const bannersService = require('../../services/bannersService');

const router = Router();

const ID_BANNER = 'ID do banner inválido';

const receberImagens = uploadImagem.fields([
  { name: 'imagem_desktop', maxCount: 1 },
  { name: 'imagem_mobile', maxCount: 1 }
]);


/*
  Link do banner: caminho da loja (ex.: drops.html, produto.html?id=3)
  ou endereço http(s). Impede "javascript:" e outros esquemas.
*/
function lerLink(valor) {

  const link = valida.texto(valor, 'Link do banner inválido', { max: 255, opcional: true });

  if (link && /^[a-z][a-z0-9+.-]*:/i.test(link) && !/^https?:\/\//i.test(link)) {
    throw requisicaoInvalida('Link do banner inválido');
  }

  return link || null;
}

// Checkbox de formulário: ausente = desmarcado (padrão informado)
function lerMarcado(valor, padrao) {
  if (valor === undefined || valor === '') return padrao;
  return valida.paraBoolean(valor);
}

function lerBanner(corpo) {

  const dados = corpo || {};

  const banner = {
    titulo: valida.texto(dados.titulo, 'Título inválido', { max: 120, opcional: true }) || null,
    link: lerLink(dados.link),
    mostrarDesktop: lerMarcado(dados.mostrar_desktop, true),
    mostrarMobile: lerMarcado(dados.mostrar_mobile, true),
    ordem: dados.ordem === undefined || dados.ordem === ''
      ? 0
      : valida.inteiro(dados.ordem, 'Ordem inválida', { min: 0, max: 999 }),
    ativo: lerMarcado(dados.ativo, true)
  };

  if (!banner.mostrarDesktop && !banner.mostrarMobile) {
    throw requisicaoInvalida('Marque pelo menos uma tela: computador ou celular');
  }

  return banner;
}

function arquivo(req, campo) {
  return req.files?.[campo]?.[0]?.buffer || null;
}


/* -------------------------------------------------------------
   LOJA
------------------------------------------------------------- */
router.get('/banners', cachePublico(60), async (req, res) => {
  res.json(await bannersService.listarLoja());
});


/* -------------------------------------------------------------
   PAINEL
------------------------------------------------------------- */
router.get('/admin/banners', autenticarAdmin, async (req, res) => {
  res.json(await bannersService.listarTodos());
});

router.post('/admin/banners', autenticarAdmin, receberImagens, async (req, res) => {

  const banner = await bannersService.criar(lerBanner(req.body), {
    desktop: arquivo(req, 'imagem_desktop'),
    mobile: arquivo(req, 'imagem_mobile')
  });

  res.status(201).json({ mensagem: 'Banner cadastrado com sucesso', banner });
});

router.put('/admin/banners/:id', autenticarAdmin, receberImagens, async (req, res) => {

  const banner = await bannersService.atualizar(
    valida.id(req.params.id, ID_BANNER),
    lerBanner(req.body),
    {
      desktop: arquivo(req, 'imagem_desktop'),
      mobile: arquivo(req, 'imagem_mobile'),
      removerMobile: lerMarcado(req.body?.remover_mobile, false)
    }
  );

  res.json({ mensagem: 'Banner atualizado com sucesso', banner });
});

router.delete('/admin/banners/:id', autenticarAdmin, async (req, res) => {
  await bannersService.excluir(valida.id(req.params.id, ID_BANNER));
  res.json({ mensagem: 'Banner excluído com sucesso' });
});


module.exports = router;
