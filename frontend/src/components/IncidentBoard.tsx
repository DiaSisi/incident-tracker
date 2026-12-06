'use client';

import { useState, FormEvent } from 'react';
import { Incident, IncidentStatus, Severity } from '@/types/incident';

const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const SEVERITY_BADGE: Record<Severity, string> = {
  LOW: 'bg-blue-100 text-blue-800',
  MEDIUM: 'bg-amber-100 text-amber-800',
  HIGH: 'bg-red-100 text-red-800',
};

interface Props {
  initialIncidents: Incident[];
}

export default function IncidentBoard({ initialIncidents }: Props) {
  const [incidents, setIncidents] = useState<Incident[]>(initialIncidents);
  const [filter, setFilter] = useState<'ALL' | IncidentStatus>('ALL');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<Severity>('MEDIUM');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const visibleIncidents =
    filter === 'ALL'
      ? incidents
      : incidents.filter((inc) => inc.status === filter);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 5) {
      setFormError('El título debe tener al menos 5 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${PUBLIC_API_URL}/api/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, severity }),
      });

      const body = await res.json();
      if (!res.ok) {
        const detailMsg = body.details?.[0]?.message || body.message;
        setFormError(detailMsg || 'Error al crear la incidencia');
        return;
      }

      setIncidents((prev) => [body.data, ...prev]);
      setTitle('');
      setDescription('');
      setSeverity('MEDIUM');
    } catch {
      setFormError('Error de red al comunicarse con el servidor.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResolve(id: string) {
    setResolvingId(id);
    try {
      const res = await fetch(`${PUBLIC_API_URL}/api/incidents/${id}/resolve`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('No se pudo resolver la incidencia');

      const { data: updated } = await res.json();
      setIncidents((prev) =>
        prev.map((inc) => (inc.id === id ? updated : inc))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-lg border bg-gray-50 p-5"
      >
        <h2 className="text-lg font-semibold text-gray-900">
          Reportar nueva incidencia
        </h2>

        {formError && (
          <div
            role="alert"
            className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Título *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Error 502 en servicio de autenticación"
              className="w-full rounded border bg-white px-3 py-2 text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Severidad
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as Severity)}
              className="w-full rounded border bg-white px-3 py-2 text-sm text-gray-900"
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Descripción (opcional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded border bg-white px-3 py-2 text-sm text-gray-900"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {submitting ? 'Guardando...' : 'Crear incidencia'}
        </button>
      </form>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            Incidencias ({visibleIncidents.length})
          </h2>
          <div className="flex gap-2 text-sm">
            {(['ALL', 'OPEN', 'RESOLVED'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`rounded px-3 py-1 ${
                  filter === tab
                    ? 'bg-black text-white'
                    : 'border bg-white text-gray-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {visibleIncidents.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No hay incidencias para el filtro seleccionado.
          </p>
        ) : (
          <ul className="space-y-3">
            {visibleIncidents.map((inc) => (
              <li
                key={inc.id}
                className="flex items-start justify-between gap-4 rounded-lg border bg-white p-4 text-gray-900"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        SEVERITY_BADGE[inc.severity]
                      }`}
                    >
                      {inc.severity}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        inc.status === 'RESOLVED'
                          ? 'text-green-700'
                          : 'text-orange-600'
                      }`}
                    >
                      ● {inc.status}
                    </span>
                  </div>
                  <h3 className="font-medium">{inc.title}</h3>
                  {inc.description && (
                    <p className="text-sm text-gray-600">{inc.description}</p>
                  )}
                </div>

                {inc.status === 'OPEN' && (
                  <button
                    onClick={() => handleResolve(inc.id)}
                    disabled={resolvingId === inc.id}
                    className="shrink-0 rounded border border-green-600 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 disabled:opacity-50"
                  >
                    {resolvingId === inc.id
                      ? 'Resolviendo...'
                      : 'Marcar RESOLVED'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}