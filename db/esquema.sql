-- Referencia del esquema. En la aplicación, el esquema lo crea la migración
-- de Knex (backend/migrations/20260101_crear_pais.js) al iniciar el backend.
CREATE TABLE IF NOT EXISTS pais (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  capital VARCHAR(100) NOT NULL,
  continente VARCHAR(50) NOT NULL,
  poblacion INT UNSIGNED NOT NULL
);
