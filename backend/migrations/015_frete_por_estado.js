/*
  Tabela de frete por estado (envio a partir de Passos/MG).

  Cadastra uma regra por UF no painel (Painel > Frete), com valor,
  prazo e frete grátis acima de R$ 399. Usada quando o Melhor Envio
  não estiver configurado ou não responder.

  - Estados que já têm regra por UF cadastrada não são alterados
    (vale o que a loja já colocou no painel).
  - A regra "Entrega padrão" (todo o Brasil) continua como reserva.
  - Depois do deploy, qualquer valor pode ser editado no painel.
*/

const GRATIS_ACIMA = 399.00;

// [valor em R$, prazo mínimo, prazo máximo, estados]
const REGIOES = [
  [18.00, 3, 6, ['MG']],
  [22.00, 4, 8, ['SP', 'RJ', 'ES']],
  [26.00, 5, 10, ['PR', 'SC', 'RS', 'GO', 'DF']],
  [30.00, 6, 12, ['MS', 'MT', 'BA']],
  [35.00, 7, 14, ['SE', 'AL', 'PE', 'PB', 'RN', 'CE', 'PI', 'MA', 'TO']],
  [42.00, 9, 18, ['PA', 'AM', 'AP', 'RR', 'RO', 'AC']]
];

const NOMES = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia',
  CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás',
  MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná',
  PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia',
  RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe',
  TO: 'Tocantins'
};

module.exports = {

  descricao: 'Tabela de frete por estado (uma regra por UF)',

  async up(conexao) {

    // UFs que a loja já cadastrou (por estado, sem faixa de CEP)
    const [existentes] = await conexao.query(
      'SELECT DISTINCT uf FROM frete_regras WHERE uf IS NOT NULL AND cep_inicio IS NULL'
    );
    const jaTem = new Set(existentes.map(linha => String(linha.uf).toUpperCase()));

    for (const [valor, prazoMin, prazoMax, ufs] of REGIOES) {
      for (const uf of ufs) {

        if (jaTem.has(uf)) continue;

        await conexao.query(
          `INSERT INTO frete_regras
             (nome, uf, cep_inicio, cep_fim, valor, prazo_min_dias, prazo_max_dias, gratis_acima, ativo)
           VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, TRUE)`,
          [`${NOMES[uf]} (${uf})`, uf, valor, prazoMin, prazoMax, GRATIS_ACIMA]
        );
      }
    }
  }
};
