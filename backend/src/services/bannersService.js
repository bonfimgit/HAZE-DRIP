/*
  Banners da Home (painel → carrossel da loja).

  Imagem do computador: obrigatória (horizontal, 1200 x 960).
  Imagem do celular: opcional (vertical, 1080 x 1920). Sem ela, a loja
  mostra a do computador inteira no celular, sem cortar.
  As imagens ficam no Cloudinary (pasta haze-drip/banners); trocar ou
  excluir um banner remove do Cloudinary a imagem que saiu.
*/

const db = require('../config/db');
const { naoEncontrado, requisicaoInvalida } = require('../utils/erros');
const {
  enviarImagemCloudinary,
  removerImagemCloudinary
} = require('../middlewares/upload');
const logger = require('../utils/logger');

const PASTA = 'haze-drip/banners';
const MAX_BANNERS_LOJA = 8;

const CAMPOS = `id, titulo, imagem_desktop_url, imagem_mobile_url, link,
  mostrar_desktop, mostrar_mobile, ordem, ativo, criado_em, atualizado_em`;


function formatar(linha) {
  return {
    ...linha,
    mostrar_desktop: Boolean(linha.mostrar_desktop),
    mostrar_mobile: Boolean(linha.mostrar_mobile),
    ativo: Boolean(linha.ativo)
  };
}

// Falha ao apagar no Cloudinary não desfaz a operação: só registra
async function limparImagem(publicId) {
  try {
    await removerImagemCloudinary(publicId);
  } catch (erro) {
    logger.erro('Erro ao remover imagem de banner do Cloudinary', { erro: erro.message, publicId });
  }
}


/* -------------------------------------------------------------
   LOJA: banners ativos, na ordem, só com o necessário
------------------------------------------------------------- */
async function listarLoja() {

  const [linhas] = await db.query(
    `SELECT id, titulo, imagem_desktop_url, imagem_mobile_url, link,
            mostrar_desktop, mostrar_mobile
     FROM banners
     WHERE ativo = TRUE AND (mostrar_desktop = TRUE OR mostrar_mobile = TRUE)
     ORDER BY ordem ASC, id ASC
     LIMIT ${MAX_BANNERS_LOJA}`
  );

  return linhas.map(linha => ({
    id: linha.id,
    titulo: linha.titulo,
    imagem_desktop_url: linha.imagem_desktop_url,
    imagem_mobile_url: linha.imagem_mobile_url,
    link: linha.link,
    mostrar_desktop: Boolean(linha.mostrar_desktop),
    mostrar_mobile: Boolean(linha.mostrar_mobile)
  }));
}


/* -------------------------------------------------------------
   PAINEL
------------------------------------------------------------- */
async function listarTodos() {
  const [linhas] = await db.query(`SELECT ${CAMPOS} FROM banners ORDER BY ordem ASC, id ASC`);
  return linhas.map(formatar);
}

async function buscar(id) {

  const [linhas] = await db.execute(
    `SELECT ${CAMPOS}, imagem_desktop_public_id, imagem_mobile_public_id FROM banners WHERE id = ?`,
    [id]
  );

  if (linhas.length === 0) {
    throw naoEncontrado('Banner não encontrado');
  }

  return linhas[0];
}

function semIdsInternos(banner) {
  const { imagem_desktop_public_id: _d, imagem_mobile_public_id: _m, ...resto } = banner;
  return formatar(resto);
}


/*
  dados: { titulo, link, mostrarDesktop, mostrarMobile, ordem, ativo }
  arquivos: { desktop: Buffer|null, mobile: Buffer|null }
*/
async function criar(dados, { desktop, mobile }) {

  if (!desktop) {
    throw requisicaoInvalida('A imagem do computador é obrigatória');
  }

  const imagemDesktop = await enviarImagemCloudinary(desktop, PASTA);
  let imagemMobile = null;

  try {

    if (mobile) {
      imagemMobile = await enviarImagemCloudinary(mobile, PASTA);
    }

    const [resultado] = await db.execute(
      `INSERT INTO banners
         (titulo, imagem_desktop_url, imagem_desktop_public_id,
          imagem_mobile_url, imagem_mobile_public_id,
          link, mostrar_desktop, mostrar_mobile, ordem, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dados.titulo,
        imagemDesktop.secure_url,
        imagemDesktop.public_id,
        imagemMobile ? imagemMobile.secure_url : null,
        imagemMobile ? imagemMobile.public_id : null,
        dados.link,
        dados.mostrarDesktop,
        dados.mostrarMobile,
        dados.ordem,
        dados.ativo
      ]
    );

    return semIdsInternos(await buscar(resultado.insertId));

  } catch (erro) {
    // Não deixa imagens órfãs no Cloudinary
    await limparImagem(imagemDesktop.public_id);
    if (imagemMobile) await limparImagem(imagemMobile.public_id);
    throw erro;
  }
}


/*
  Atualiza textos e opções. Imagens só mudam se vierem novas;
  removerMobile: true apaga a imagem do celular (volta a usar a do
  computador inteira).
*/
async function atualizar(id, dados, { desktop, mobile, removerMobile = false }) {

  const atual = await buscar(id);

  const novaDesktop = desktop ? await enviarImagemCloudinary(desktop, PASTA) : null;
  let novaMobile = null;

  try {

    if (mobile) {
      novaMobile = await enviarImagemCloudinary(mobile, PASTA);
    }

    const tirarMobile = !novaMobile && removerMobile;

    await db.execute(
      `UPDATE banners SET
         titulo = ?, link = ?, mostrar_desktop = ?, mostrar_mobile = ?,
         ordem = ?, ativo = ?,
         imagem_desktop_url = ?, imagem_desktop_public_id = ?,
         imagem_mobile_url = ?, imagem_mobile_public_id = ?
       WHERE id = ?`,
      [
        dados.titulo,
        dados.link,
        dados.mostrarDesktop,
        dados.mostrarMobile,
        dados.ordem,
        dados.ativo,
        novaDesktop ? novaDesktop.secure_url : atual.imagem_desktop_url,
        novaDesktop ? novaDesktop.public_id : atual.imagem_desktop_public_id,
        novaMobile ? novaMobile.secure_url : (tirarMobile ? null : atual.imagem_mobile_url),
        novaMobile ? novaMobile.public_id : (tirarMobile ? null : atual.imagem_mobile_public_id),
        id
      ]
    );

    // Imagens substituídas ou removidas saem do Cloudinary
    if (novaDesktop) await limparImagem(atual.imagem_desktop_public_id);
    if ((novaMobile || tirarMobile) && atual.imagem_mobile_public_id) {
      await limparImagem(atual.imagem_mobile_public_id);
    }

  } catch (erro) {
    if (novaDesktop) await limparImagem(novaDesktop.public_id);
    if (novaMobile) await limparImagem(novaMobile.public_id);
    throw erro;
  }

  return semIdsInternos(await buscar(id));
}


async function excluir(id) {

  const atual = await buscar(id);

  await db.execute('DELETE FROM banners WHERE id = ?', [id]);

  await limparImagem(atual.imagem_desktop_public_id);
  await limparImagem(atual.imagem_mobile_public_id);
}


module.exports = {
  listarLoja,
  listarTodos,
  criar,
  atualizar,
  excluir
};
