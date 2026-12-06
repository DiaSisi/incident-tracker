import { z } from 'zod';

export const SeveritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const StatusSchema = z.enum(['OPEN', 'RESOLVED']);

export const CreateIncidentSchema = z.object({
  title: z
    .string({ required_error: 'El título es obligatorio' })
    .trim()
    .min(5, 'El título debe tener al menos 5 caracteres'),
  description: z.string().trim().max(500).optional().default(''),
  severity: SeveritySchema,
});

export type Severity = z.infer<typeof SeveritySchema>;
export type IncidentStatus = z.infer<typeof StatusSchema>;

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: IncidentStatus;
  createdAt: string;
  resolvedAt: string | null;
}