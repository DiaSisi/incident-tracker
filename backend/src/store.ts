import crypto from 'crypto';
import { Incident, IncidentStatus, Severity } from './types';

class IncidentStore {
  private incidents: Incident[] = [
    {
      id: crypto.randomUUID(),
      title: 'Latencia elevada en gateway de pagos',
      description: 'Timeouts intermitentes > 3s en la región us-east-1.',
      severity: 'HIGH',
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    },
  ];

  findAll(status?: IncidentStatus): Incident[] {
    if (!status) return [...this.incidents];
    return this.incidents.filter((inc) => inc.status === status);
  }

  create(data: { title: string; description: string; severity: Severity }): Incident {
    const incident: Incident = {
      id: crypto.randomUUID(),
      title: data.title,
      description: data.description,
      severity: data.severity,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    this.incidents.unshift(incident);
    return incident;
  }

  resolve(id: string): Incident | null {
    const incident = this.incidents.find((inc) => inc.id === id);
    if (!incident) return null;

    incident.status = 'RESOLVED';
    incident.resolvedAt = new Date().toISOString();
    return incident;
  }
}

export const incidentStore = new IncidentStore();