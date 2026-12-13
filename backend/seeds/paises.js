exports.seed = async (knex) => {
  const [{ total }] = await knex('pais').count({ total: '*' });
  if (Number(total) > 0) return;
  await knex('pais').insert([
    { nombre: 'Ecuador', capital: 'Quito', continente: 'América', poblacion: 18000000 },
    { nombre: 'Perú', capital: 'Lima', continente: 'América', poblacion: 34000000 },
    { nombre: 'Colombia', capital: 'Bogotá', continente: 'América', poblacion: 52000000 },
    { nombre: 'España', capital: 'Madrid', continente: 'Europa', poblacion: 48000000 },
    { nombre: 'Francia', capital: 'París', continente: 'Europa', poblacion: 68000000 },
    { nombre: 'Italia', capital: 'Roma', continente: 'Europa', poblacion: 59000000 },
    { nombre: 'Japón', capital: 'Tokio', continente: 'Asia', poblacion: 125000000 },
    { nombre: 'India', capital: 'Nueva Delhi', continente: 'Asia', poblacion: 1400000000 },
    { nombre: 'Egipto', capital: 'El Cairo', continente: 'África', poblacion: 110000000 },
    { nombre: 'Australia', capital: 'Canberra', continente: 'Oceanía', poblacion: 26000000 },
  ]);
};