import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { CreateIncidentSchema, StatusSchema } from './types';
import { incidentStore } from './store';
import { AppError, errorHandler } from './middleware/errorHandler';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Healthcheck
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
  });
});

// GET /api/incidents?status=OPEN|RESOLVED
app.get('/api/incidents', (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawStatus = req.query.status;
    if (rawStatus !== undefined) {
      const parsedStatus = StatusSchema.safeParse(rawStatus);
      if (!parsedStatus.success) {
        throw new AppError(400, 'El parámetro status debe ser OPEN o RESOLVED');
      }
      return res.json({ data: incidentStore.findAll(parsedStatus.data) });
    }
    return res.json({ data: incidentStore.findAll() });
  } catch (err) {
    return next(err);
  }
});

// POST /api/incidents
app.post('/api/incidents', (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = CreateIncidentSchema.parse(req.body);
    const created = incidentStore.create(payload);
    return res.status(201).json({ data: created });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/incidents/:id/resolve
app.patch('/api/incidents/:id/resolve', (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const updated = incidentStore.resolve(id);
    if (!updated) {
      throw new AppError(404, `Incidencia ${id} no encontrada`);
    }
    return res.json({ data: updated });
  } catch (err) {
    return next(err);
  }
});

// 404 para rutas inexistentes
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, 'Ruta no encontrada'));
});

// Middleware global de errores
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Incident Tracker API escuchando en http://0.0.0.0:${PORT}`);
});