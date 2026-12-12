import { useEffect, useState } from 'react';
import { Drawer } from '../shared/Drawer';
import { Button } from '../shared/Button';
import { Badge } from '../shared/Badge';
import { patientService } from '../../services/patientService';
import { useAuth } from '../../hooks/useAuth';

// An occupied bed: who is in it, and (for doctors and admins) transfer or discharge.
export const BedActionsDrawer = ({ isOpen, bed, freeBeds, onClose, onTransfer, onDischarge }) => {
  const { can } = useAuth();
  const [patient, setPatient] = useState(null);
  const [targetBed, setTargetBed] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!bed?.patientId) return;
    let cancelled = false;
    patientService.getById(bed.patientId)
      .then((p) => { if (!cancelled) setPatient(p); })
      .catch(console.error);
    return () => { cancelled = true; };
  }, [bed?.patientId]);

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const rows = patient && [
    ['Patient ID', patient.id],
    ['Condition', patient.condition],
    ['Priority', patient.priority],
    ['Doctor', patient.doctorId ?? 'Unassigned'],
    ['Admitted', patient.admissionDate ? new Date(patient.admissionDate).toLocaleString() : '—'],
  ];

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={bed ? `${bed.id} · ${bed.ward}` : 'Bed'}>
      {!patient ? (
        <p className="text-sm text-zinc-500">Loading patient…</p>
      ) : (
        <div className="space-y-8">
          <div className="flex items-start justify-between border-b border-zinc-800 pb-6">
            <div>
              <h2 className="text-2xl font-semibold text-zinc-100 mb-1">{patient.name}</h2>
              <p className="text-zinc-500 text-sm">{patient.age} yrs, {patient.gender}</p>
            </div>
            <Badge variant={patient.status === 'Critical' ? 'critical' : 'warning'}>{patient.status}</Badge>
          </div>

          <dl className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-zinc-500">{label}</dt>
                <dd className="text-zinc-200 text-right">{value}</dd>
              </div>
            ))}
          </dl>

          {can('bed:transfer') && (
            <section className="space-y-3">
              <h3 className="text-xs uppercase tracking-wider font-medium text-zinc-500">Transfer</h3>
              <select
                value={targetBed}
                onChange={(e) => setTargetBed(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              >
                <option value="">Choose a free bed…</option>
                {freeBeds.map((b) => (
                  <option key={b.id} value={b.id}>{b.ward} · {b.id} ({b.type})</option>
                ))}
              </select>
              <Button
                variant="secondary"
                className="w-full"
                disabled={!targetBed || busy}
                onClick={() => run(() => onTransfer(patient.id, targetBed))}
              >
                Transfer to {targetBed || '…'}
              </Button>
            </section>
          )}

          {can('bed:discharge') && (
            <Button variant="danger" className="w-full" disabled={busy} onClick={() => run(() => onDischarge(patient.id))}>
              Discharge {patient.name}
            </Button>
          )}
        </div>
      )}
    </Drawer>
  );
};
