# Incident Tracker

Aplicación web para registrar y hacer seguimiento de incidencias técnicas. El proyecto está dividido en dos partes: una API REST hecha con Node.js, Express y TypeScript, y una interfaz en Next.js (App Router). Todo está dockerizado para poder levantarlo con un solo comando.

## Qué incluye el proyecto

- **`backend/`**: API en Express + TypeScript. Usa Zod para validar los datos de entrada y tiene un middleware global para capturar errores y devolver respuestas limpias. Por ahora las incidencias se guardan en memoria (`src/store.ts`) con una incidencia de ejemplo precargada para poder probarlo rápido.
- **`frontend/`**: App en Next.js con Tailwind CSS. La página principal (`page.tsx`) es un Server Component que trae la lista inicial desde el backend, y el tablero (`IncidentBoard.tsx`) es un Client Component que maneja el formulario, los filtros y el botón para resolver incidencias sin recargar la página.
- **`docker-compose.yml`**: Levanta ambos servicios conectados en una red interna (`incident-net`) y espera a que el backend pase el `/health` antes de arrancar el frontend.

## Cómo correrlo

### Con Docker

Con Docker Desktop abierto, ejecuta esto desde la raíz del proyecto:

```bash
docker compose up --build
```

Cuando termine de compilar, queda disponible en:
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000`
- Healthcheck: `http://localhost:4000/health`

Para apagarlo:

```bash
docker compose down
```

### En local (sin Docker)

Necesitas dos terminales abiertas (con Node 22 instalado):

```bash
# Terminal 1 - Backend
cd backend
npm install
npm run dev
```

```bash
# Terminal 2 - Frontend
cd frontend
npm install
npm run dev
```

## Endpoints disponibles

- `GET /health` — Devuelve `{ status: "ok", uptime }` para verificar que la API está arriba.
- `GET /api/incidents` — Lista todas las incidencias. Acepta `?status=OPEN` o `?status=RESOLVED`.
- `POST /api/incidents` — Crea una incidencia nueva. Valida que `title` tenga al menos 5 caracteres y que `severity` sea `LOW`, `MEDIUM` o `HIGH` (si no cumple, responde `400`).
- `PATCH /api/incidents/:id/resolve` — Cambia el estado de una incidencia a `RESOLVED`.

---

## Cómo llevaría esto a producción en AWS

En producción no subiría el `docker-compose.yml` a un servidor, sino que pasaría cada pieza a servicios gestionados de AWS dentro de una nube privada virtual (VPC) en dos Zonas de Disponibilidad (Multi-AZ):

```text
Internet (HTTPS :443)
   │
   ▼
Route 53 ──▶ AWS WAF ──▶ Application Load Balancer (Subredes públicas)
                           ├── /*      ──▶ Frontend Next.js (:3000)
                           └── /api/*  ──▶ Backend Express  (:4000)
                                              │
                [Subredes privadas - ECS Fargate + Service Connect]
                                              │
                                              ▼ (Puerto 5432 / TLS)
                [Subredes aisladas] ──▶ Amazon RDS PostgreSQL (Multi-AZ)
```

### Contenedores
Subiría las imágenes Docker a **Amazon ECR** y correría el frontend y el backend como servicios separados en **Amazon ECS con AWS Fargate**. Elegiría Fargate para no tener que mantener servidores EC2 ni parches de sistema operativo, y poder escalar cada servicio por separado según la carga. El balanceador (**ALB**) usaría el endpoint `GET /health` para comprobar que las instancias del backend estén sanas, y para la comunicación interna entre Next.js y Express usaría **ECS Service Connect**.

### Base de datos
Cambiaría el almacenamiento en memoria de `store.ts` por **Amazon RDS for PostgreSQL** en modo Multi-AZ. Así tendría backups automáticos, recuperación ante fallos si se cae una zona y los datos persistidos de verdad.

### Secretos y variables
No dejaría credenciales ni en el código ni en variables normales. Las contraseñas de la base de datos y claves sensibles irían en **AWS Secrets Manager** (con rotación automática para RDS) y se inyectarían al iniciar el contenedor usando un rol IAM (*Task Execution Role*) con permiso solo para leer las credenciales. Las variables que no son confidenciales (`PORT`, `NODE_ENV`) las pondría en **SSM Parameter Store**.

### Red y seguridad
Dividiría la VPC en tres niveles de subredes:
1. **Públicas**: solo para el ALB (con certificado HTTPS de **ACM** y **AWS WAF** delante) y el NAT Gateway.
2. **Privadas de aplicación**: donde viven los contenedores de Fargate sin IP pública.
3. **Privadas aisladas**: exclusivamente para RDS, sin acceso ni salida a Internet.

El tráfico entre capas quedaría restringido por **Security Groups**:
- El ALB solo acepta puerto `443` desde Internet.
- El frontend solo acepta puerto `3000` si viene del ALB.
- El backend solo acepta puerto `4000` si viene del ALB o del frontend.
- RDS solo acepta puerto `5432` si viene del backend.
