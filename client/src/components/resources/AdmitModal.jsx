import { useState } from 'react';
import { Modal } from '../shared/Modal';
import { Button } from '../shared/Button';
import { Badge } from '../shared/Badge';

const priorityVariant = { High: 'critical', Medium: 'warning', Low: 'neutral' };

// Admit someone from the waiting queue into the bed that was clicked.
export const AdmitModal = ({ isOpen, bed, queue, onClose, onAdmit }) => {
  const [patientId, setPatientId] = useState(queue[0]?.id ?? '');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onAdmit(patientId);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={bed ? `Admit to ${bed.id} · ${bed.ward}` : 'Admit'}>
      {queue.length === 0 ? (
        <p className="text-sm text-zinc-400">Nobody is waiting right now.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-zinc-400">Waiting queue, highest priority first:</p>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {queue.map((p) => (
              <label
                key={p.id}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  patientId === p.id ? 'border-amber-500/60 bg-amber-500/5' : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="patient"
                    value={p.id}
                    checked={patientId === p.id}
                    onChange={() => setPatientId(p.id)}
                    className="accent-amber-500"
                  />
                  <span>
                    <span className="block text-sm text-zinc-100">{p.name}</span>
                    <span className="block text-xs text-zinc-500">
                      {p.id} · {p.condition} · waiting {p.waitTime} min
                    </span>
                  </span>
                </span>
                <Badge variant={priorityVariant[p.priority] ?? 'neutral'}>{p.priority}</Badge>
              </label>
            ))}
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!patientId || busy}>{busy ? 'Admitting…' : 'Admit patient'}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
