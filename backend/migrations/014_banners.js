/*
  Banners da Home cadastrados pelo painel.

  Cada banner tem uma imagem para computador (obrigatória, horizontal,
  1200 x 960) e outra para celular (opcional, vertical, 1080 x 1920).
  mostrar_desktop / mostrar_mobile escolhem em qual tela ele aparece.
  Sem imagem de celular, o celular mostra a imagem do computador
  inteira (sem cortar), com fundo preto nas sobras.
*/
module.exports = {

  descricao: 'Banners da Home com imagem para computador e para celular',

  async up(conexao) {

    await conexao.query(`
      CREATE TABLE IF NOT EXISTS banners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(120) NULL,
        imagem_desktop_url VARCHAR(500) NOT NULL,
        imagem_desktop_public_id VARCHAR(255) NULL,
        imagem_mobile_url VARCHAR(500) NULL,
        imagem_mobile_public_id VARCHAR(255) NULL,
        link VARCHAR(255) NULL,
        mostrar_desktop BOOLEAN NOT NULL DEFAULT TRUE,
        mostrar_mobile BOOLEAN NOT NULL DEFAULT TRUE,
        ordem INT NOT NULL DEFAULT 0,
        ativo BOOLEAN NOT NULL DEFAULT TRUE,
        criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY idx_banners_ativo_ordem (ativo, ordem)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci /*T![auto_id_cache] AUTO_ID_CACHE=1 */
    `);
  }
};
