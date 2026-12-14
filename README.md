# examen-ad: aplicación distribuida con Docker y Asterisk

Catálogo de países (API REST + MySQL) y central telefónica IP (Asterisk), todo en contenedores Docker. La vista y el softphone MicroSIP corren en la máquina real; un segundo softphone corre en un celular.

## Arquitectura

```
Máquina real (Windows)                     Docker (red red-ad)
 Vista (index.html)  --HTTP :3000-->  backend --mysql2 "db"--> db (MySQL 8)
 MicroSIP (1001)  <--SIP 5060/udp-->  asterisk
 Celular Zoiper (2001) <--RTP 10000-10099/udp--> asterisk
```

| Puerto | Servicio | Uso |
|---|---|---|
| 3000/tcp | backend | API HTTP |
| 5060/udp | asterisk | Señalización SIP |
| 10000-10099/udp | asterisk | Audio RTP |
| 3306 | db | **No se publica** (solo red interna) |

## Estructura

```
examen-ad/
├── compose.yaml
├── .env.example
├── README.md
├── backend/    (código, migraciones, seeds y Dockerfile)
├── db/         (script de referencia del esquema)
├── asterisk/   (Dockerfile y archivos .conf)
└── frontend/   (vista que corre en el host)
```

## Requisitos

- Windows con **Docker Desktop** (motor en ejecución) y **Git**.
- **MicroSIP** instalado en la máquina real.
- Un celular con **Zoiper** (o Linphone), conectado a **la misma red Wi-Fi** que la máquina real.

## Levantar todo desde cero

### 1. Clonar y configurar

```powershell
git clone https://github.com/priscila-qui/examen-ad..git examen-ad
cd examen-ad
copy .env.example .env
```

Edita `.env` y cambia **`HOST_IP`** por la IPv4 de tu máquina en la red Wi-Fi (`ipconfig`, adaptador Wi-Fi). Si usas el hotspot del celular, es la IP que te da esa red. Si cambias de red, actualiza `HOST_IP` y reinicia Asterisk.

| Variable | Descripción |
|---|---|
| `DB_HOST` | Nombre del servicio de MySQL (`db`) |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Credenciales y base de la aplicación |
| `DB_ROOT_PASSWORD` | Contraseña de root de MySQL |
| `HOST_IP` | IP de la máquina real en la red local (la anuncia Asterisk) |
| `SIP_PASS_1001`, `SIP_PASS_2001` | Contraseñas SIP de las extensiones |

### 2. Abrir el firewall (una sola vez, PowerShell como administrador)

```powershell
New-NetFirewallRule -DisplayName "Asterisk SIP" -Direction Inbound -Protocol UDP -LocalPort 5060 -Action Allow
New-NetFirewallRule -DisplayName "Asterisk RTP" -Direction Inbound -Protocol UDP -LocalPort 10000-10099 -Action Allow
```

### 3. Levantar los contenedores

```powershell
docker compose up --build -d
docker compose ps
docker compose logs backend
```

`db` debe quedar `healthy`, y los logs del backend deben decir **"Migraciones y seed aplicados"**.

### 4. Probar la API

```powershell
curl.exe http://localhost:3000/api/salud
curl.exe http://localhost:3000/api/pais
```

### 5. Abrir la vista (corre en el host, fuera de Docker)

```powershell
start frontend\index.html
```

Si no se abre en el navegador, abre `frontend/index.html` con Chrome. La vista consume `http://localhost:3000/api`.

## Configurar los softphones

### MicroSIP (extensión 1001, máquina real)

1. Cierra MicroSIP del todo antes de levantar Docker (icono junto al reloj → Salir). **MicroSIP y Docker no pueden usar el puerto UDP 5060 a la vez.**
2. Abre MicroSIP → menú **▾** → **Ajustes** → **Puerto de origen**: `5070`. Guarda y reinicia MicroSIP.
3. Menú **▾** → **Añadir cuenta**:
   - Servidor SIP: valor de `HOST_IP`
   - Usuario: `1001`
   - Dominio: valor de `HOST_IP`
   - Contraseña: valor de `SIP_PASS_1001`
   - Transporte: UDP
4. Abajo debe aparecer **Online**.

### Zoiper en el celular (extensión 2001)

1. Wi-Fi conectada a la misma red que la máquina real.
2. Cuenta nueva (SIP manual):
   - Usuario: `2001@<HOST_IP>`
   - Contraseña: valor de `SIP_PASS_2001`
   - Usuario de autenticación: `2001`
   - Proxy saliente: vacío
   - Transporte: **SIP UDP**, puerto 5060
3. Debe aparecer como registrado.

### Comprobar el registro

```powershell
docker exec -it asterisk asterisk -rx "pjsip show endpoints"
```

Las extensiones 1001 y 2001 deben estar en `Not in use`, cada una con su contacto.

### Llamar

- MicroSIP: marca `2001`, contesta en el celular.
- Celular: marca `1001`, contesta en MicroSIP.
- Comprueba audio en ambos sentidos.

## Pruebas de tolerancia a fallos

```powershell
docker compose stop db          # la API responde 503; la vista muestra el aviso
docker compose start db         # la API se recupera sola
docker compose down             # sin -v: los datos persisten en el volumen
docker compose up -d
docker compose exec backend ping -c 2 db   # resolución de nombres interna
```

No uses `docker compose down -v` si quieres conservar los datos (`-v` borra el volumen).

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| MicroSIP dice "Solicitud expirada" | MicroSIP usa el puerto 5060. Cambia su puerto de origen a 5070 |
| Se registra pero no hay audio | `HOST_IP` incorrecta, o falta el firewall de RTP. Corrige `.env` y ejecuta `docker compose up --build -d asterisk` |
| Zoiper dice "No encontrado" | Celular en otra red, o aislamiento de clientes en el router. Usa el hotspot del celular y actualiza `HOST_IP` |
| Variables "not set" al levantar | Falta o está incompleto `.env`. Cópialo desde `.env.example` |
| Contenedor `asterisk` falla con `/bin/sh^M` | Archivos con finales de línea CRLF. Conviértelos a LF |

## Notas de seguridad

- El `.env` real **no** se sube al repositorio (`.gitignore`).
- El usuario de MySQL tiene contraseña y el puerto 3306 no se publica.
- Las contraseñas de ejemplo de `.env.example` deben cambiarse fuera del entorno de práctica.
