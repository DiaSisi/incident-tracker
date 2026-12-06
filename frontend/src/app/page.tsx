import IncidentBoard from '@/components/IncidentBoard';
import { Incident } from '@/types/incident';

export const dynamic = 'force-dynamic';

async function getInitialIncidents(): Promise<Incident[]> {
  const apiUrl =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:4000';

  const res = await fetch(`${apiUrl}/api/incidents`, {
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Error al cargar incidencias: HTTP ${res.status}`);
  }

  const json = await res.json();
  return json.data;
}

export default async function HomePage() {
  let incidents: Incident[] = [];
  let loadError: string | null = null;

  try {
    incidents = await getInitialIncidents();
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : 'No se pudo conectar con la API';
  }

  return (
    <main className="mx-auto max-w-4xl p-6 font-sans">
      <header className="mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold tracking-tight">Incident Tracker</h1>
        <p className="text-sm text-gray-600">
          Gestión de incidencias técnicas en tiempo real
        </p>
      </header>

      {loadError ? (
        <div className="rounded border border-red-300 bg-red-50 p-4 text-red-700">
          {loadError}
        </div>
      ) : (
        <IncidentBoard initialIncidents={incidents} />
      )}
    </main>
  );
}