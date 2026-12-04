/*
  Banners da Home: cadastro no painel (imagem do computador e do
  celular) e lista pública da loja.
*/

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const {
  prepararAmbiente,
  finalizarAmbiente,
  imagensRemovidas
} = require('./ajuda');

let api;
let token;

before(async () => {
  ({ api, tokenAdmin: token } = await prepararAmbiente());
});

after(async () => {
  await finalizarAmbiente(api);
});


function imagem() {
  return new Blob([Buffer.from('fake')], { type: 'image/png' });
}

// Monta o formulário como o painel envia (multipart)
function formBanner(campos = {}, { desktop = true, mobile = false } = {}) {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(campos)) {
    form.append(chave, String(valor));
  }
  if (desktop) form.append('imagem_desktop', imagem(), 'desktop.png');
  if (mobile) form.append('imagem_mobile', imagem(), 'mobile.png');
  return form;
}

async function criar(campos, imagens) {
  return api.enviar('POST', '/admin/banners', formBanner(campos, imagens), { token });
}


test('cria banner com imagem do computador e do celular e mostra na loja', async () => {

  const resposta = await criar(
    { titulo: 'Drop dezembro', link: 'drops.html', ordem: 1 },
    { desktop: true, mobile: true }
  );

  assert.equal(resposta.status, 201);
  const { banner } = resposta.dados;
  assert.match(banner.imagem_desktop_url, /^https:\/\/cdn\.teste\/haze-drip\/banners\//);
  assert.match(banner.imagem_mobile_url, /^https:\/\/cdn\.teste\/haze-drip\/banners\//);
  assert.equal(banner.mostrar_desktop, true);
  assert.equal(banner.mostrar_mobile, true);
  assert.equal(banner.ativo, true);
  assert.equal(banner.imagem_desktop_public_id, undefined); // dado interno não sai

  const loja = await api.get('/banners');
  assert.equal(loja.status, 200);
  const doBanner = loja.dados.find(b => b.id === banner.id);
  assert.equal(doBanner.link, 'drops.html');
  assert.equal(doBanner.imagem_desktop_public_id, undefined);
});


test('imagem do computador é obrigatória; do celular é opcional', async () => {

  const semDesktop = await criar({ titulo: 'Sem imagem' }, { desktop: false, mobile: true });
  assert.equal(semDesktop.status, 400);
  assert.match(semDesktop.dados.mensagem, /computador/);

  const soDesktop = await criar({ titulo: 'Só computador' });
  assert.equal(soDesktop.status, 201);
  assert.equal(soDesktop.dados.banner.imagem_mobile_url, null);
});


test('precisa marcar pelo menos uma tela; link perigoso é recusado', async () => {

  const nenhuma = await criar({ mostrar_desktop: 'false', mostrar_mobile: 'false' });
  assert.equal(nenhuma.status, 400);
  assert.match(nenhuma.dados.mensagem, /pelo menos uma tela/);

  const linkRuim = await criar({ link: 'javascript:alert(1)' });
  assert.equal(linkRuim.status, 400);
});


test('loja recebe só os ativos, na ordem, com as telas marcadas', async () => {

  const lista = await api.get('/admin/banners', { token });
  for (const banner of lista.dados) {
    await api.delete(`/admin/banners/${banner.id}`, { token });
  }

  const segundo = (await criar({ titulo: 'B', ordem: 2, mostrar_desktop: 'false' })).dados.banner;
  const primeiro = (await criar({ titulo: 'A', ordem: 1 })).dados.banner;
  await criar({ titulo: 'Inativo', ordem: 0, ativo: 'false' });

  const loja = await api.get('/banners');
  assert.deepEqual(loja.dados.map(b => b.titulo), ['A', 'B']);
  assert.equal(loja.dados[1].mostrar_desktop, false);
  assert.equal(loja.dados[1].mostrar_mobile, true);

  // Painel vê todos, inclusive o inativo
  const painel = await api.get('/admin/banners', { token });
  assert.equal(painel.dados.length, 3);

  assert.ok(primeiro.id && segundo.id);
});


test('editar troca imagens, remove a do celular e apaga as antigas do Cloudinary', async () => {

  const { banner } = (await criar({ titulo: 'Editar' }, { desktop: true, mobile: true })).dados;
  const desktopAntiga = banner.imagem_desktop_url;

  // Só textos: imagens continuam
  let resposta = await api.enviar('PUT', `/admin/banners/${banner.id}`,
    formBanner({ titulo: 'Editado', link: 'catalogo.html', ordem: 5 }, { desktop: false }), { token });
  assert.equal(resposta.status, 200);
  assert.equal(resposta.dados.banner.titulo, 'Editado');
  assert.equal(resposta.dados.banner.imagem_desktop_url, desktopAntiga);
  assert.ok(resposta.dados.banner.imagem_mobile_url);

  // Nova imagem do computador: a antiga sai do Cloudinary
  const removidasAntes = imagensRemovidas.length;
  resposta = await api.enviar('PUT', `/admin/banners/${banner.id}`,
    formBanner({ titulo: 'Editado' }, { desktop: true }), { token });
  assert.notEqual(resposta.dados.banner.imagem_desktop_url, desktopAntiga);
  assert.equal(imagensRemovidas.length, removidasAntes + 1);

  // Remover a imagem do celular
  resposta = await api.enviar('PUT', `/admin/banners/${banner.id}`,
    formBanner({ titulo: 'Editado', remover_mobile: 'true' }, { desktop: false }), { token });
  assert.equal(resposta.dados.banner.imagem_mobile_url, null);
  assert.equal(imagensRemovidas.length, removidasAntes + 2);
});


test('excluir remove o banner e as imagens; sem login é recusado', async () => {

  const { banner } = (await criar({ titulo: 'Excluir' }, { desktop: true, mobile: true })).dados;

  assert.equal((await api.get('/admin/banners')).status, 401);
  assert.equal((await api.delete(`/admin/banners/${banner.id}`)).status, 401);

  const removidasAntes = imagensRemovidas.length;
  const resposta = await api.delete(`/admin/banners/${banner.id}`, { token });
  assert.equal(resposta.status, 200);
  assert.equal(imagensRemovidas.length, removidasAntes + 2);

  assert.equal((await api.delete(`/admin/banners/${banner.id}`, { token })).status, 404);
});
