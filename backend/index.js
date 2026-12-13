const express = require('express');
const cors = require('cors');
const Joi = require('joi');
const Knex = require('knex');
const { Model } = require('objection');
const knexConfig = require('./knexfile');
const Pais = require('./models/Pais');

const knex = Knex(knexConfig);
Model.knex(knex);

const app = express();
app.use(cors());           // permite que la vista (otro origen) llame a la API
app.use(express.json());

const esquema = Joi.object({
  nombre: Joi.string().min(2).max(100).required(),
  capital: Joi.string().min(2).max(100).required(),
  continente: Joi.string().min(2).max(50).required(),
  poblacion: Joi.number().integer().min(0).required(),
});

const validar = (req, res, next) => {
  const { error, value } = esquema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ error: 'Datos invÃ¡lidos', detalle: error.details.map((d) => d.message) });
  }
  req.body = value;
  next();
};

// Si MySQL falla dentro de una ruta, el error pasa al manejador final (503)
const seguro = (fn) => async (req, res, next) => {
  try { await fn(req, res, next); } catch (e) { next(e); }
};

app.get('/api', (req, res) => res.json({ mensaje: 'API de paÃ­ses funcionando' }));

app.get('/api/salud', async (req, res) => {
  try {
    await knex.raw('SELECT 1');
    res.json({ backend: 'ok', mysql: 'ok' });
  } catch {
    res.status(503).json({ backend: 'ok', mysql: 'sin conexiÃ³n' });
  }
});

app.get('/api/pais', seguro(async (req, res) => res.json(await Pais.query().orderBy('id'))));

app.get('/api/pais/:id', seguro(async (req, res) => {
  const p = await Pais.query().findById(req.params.id);
  if (!p) return res.status(404).json({ error: 'PaÃ­s no encontrado' });
  res.json(p);
}));

app.post('/api/pais', validar, seguro(async (req, res) =>
  res.status(201).json(await Pais.query().insertAndFetch(req.body))));

app.put('/api/pais/:id', validar, seguro(async (req, res) => {
  const p = await Pais.query().patchAndFetchById(req.params.id, req.body);
  if (!p) return res.status(404).json({ error: 'PaÃ­s no encontrado' });
  res.json(p);
}));

app.delete('/api/pais/:id', seguro(async (req, res) => {
  const n = await Pais.query().deleteById(req.params.id);
  if (!n) return res.status(404).json({ error: 'PaÃ­s no encontrado' });
  res.status(204).send();
}));

app.use((err, req, res, next) => {
   if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON invÃ¡lido' });
  const sinConexion = ['ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST', 'ENOTFOUND']
    .includes(err.code) || /connect|timeout/i.test(err.message);
  if (sinConexion) return res.status(503).json({ error: 'Base de datos no disponible, intenta mÃ¡s tarde' });
  console.error(err);
  res.status(500).json({ error: 'Error interno' });
});

async function iniciar() {
  for (let i = 1; i <= 10; i++) {
    try {
      await knex.migrate.latest();
      await knex.seed.run();
      console.log('Migraciones y seed aplicados');
      break;
    } catch (e) {
      console.log(`Intento ${i}/10: esperando a MySQL... (${e.code || e.message})`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  app.listen(3000, () => console.log('Backend en puerto 3000'));
}
iniciar();
