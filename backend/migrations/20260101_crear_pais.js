exports.up = (knex) =>
  knex.schema.hasTable('pais').then((existe) => {
    if (!existe) {
      return knex.schema.createTable('pais', (t) => {
        t.increments('id');
        t.string('nombre', 100).notNullable();
        t.string('capital', 100).notNullable();
        t.string('continente', 50).notNullable();
        t.integer('poblacion').unsigned().notNullable();
      });
    }
  });
exports.down = (knex) => knex.schema.dropTableIfExists('pais');