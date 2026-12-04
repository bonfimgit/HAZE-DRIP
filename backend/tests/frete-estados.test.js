/*
  Migração 015: tabela de frete por estado.
*/

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { prepararAmbiente, finalizarAmbiente, db } = require('./ajuda');
const migracao = require('../migrations/015_frete_por_estado');

let api;

before(async () => {
  ({ api } = await prepararAmbiente()); // banco sem regras por estado
});

after(async () => {
  await finalizarAmbiente(api);
});


test('cadastra uma regra por estado e não mexe no que a loja já cadastrou', async () => {

  // A loja já tinha uma regra própria para SP
  await db.query(
    `INSERT INTO frete_regras (nome, uf, valor, prazo_min_dias, prazo_max_dias, gratis_acima)
     VALUES ('SP da loja', 'SP', 19.90, 2, 4, NULL)`
  );

  const conexao = await db.getConnection();
  try {
    await migracao.up(conexao);
    await migracao.up(conexao); // rodar de novo não duplica
  } finally {
    conexao.release();
  }

  const [regras] = await db.query(
    'SELECT uf, nome, valor, prazo_min_dias, prazo_max_dias, gratis_acima FROM frete_regras WHERE uf IS NOT NULL'
  );

  assert.equal(regras.length, 27);
  assert.equal(new Set(regras.map(r => r.uf)).size, 27);

  const de = uf => regras.find(r => r.uf === uf);
  assert.equal(Number(de('MG').valor), 18);
  assert.equal(Number(de('MG').gratis_acima), 399);
  assert.equal(Number(de('AM').valor), 42);
  assert.equal(de('AM').prazo_max_dias, 18);

  // SP da loja mantido
  assert.equal(de('SP').nome, 'SP da loja');
  assert.equal(Number(de('SP').valor), 19.9);

  // Regra padrão continua como reserva
  const [padrao] = await db.query('SELECT * FROM frete_regras WHERE uf IS NULL AND cep_inicio IS NULL');
  assert.equal(padrao.length, 1);
});


test('cotação usa o valor do estado do CEP', async () => {

  const resposta = await api.get('/admin/frete/simular?cep=37900000&valor=100', {
    token: (await api.post('/admin/login', { email: 'gerente@teste.com', senha: 'SenhaForte123' })).dados.token
  });

  assert.equal(resposta.status, 200);
  assert.equal(Number(resposta.dados.valor), 18);
  assert.match(resposta.dados.descricao, /Minas Gerais/);
});
