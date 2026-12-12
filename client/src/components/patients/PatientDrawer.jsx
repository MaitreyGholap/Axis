import { useState } from 'react';
import { Drawer } from '../shared/Drawer';
import { Badge } from '../shared/Badge';
import { Button } from '../shared/Button';
import { Heartbeat, Thermometer, Drop, ChartLineUp } from '@phosphor-icons/react';
import { useAuth } from '../../hooks/useAuth';
import { patientService } from '../../services/patientService';

const selectClass = 'w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500/50';
const VITALS = [
  ['heartRate', 'Heart rate (BPM)', 'number'],
  ['bp', 'Blood pressure (mmHg)', 'text'],
  ['temp', 'Temperature (°F)', 'text'],
  ['spO2', 'SpO2 (%)', 'number'],
];

// Doctors and admins can update an inpatient's status, priority and vitals.
const PatientEditor = ({ patient, onUpdated }) => {
  const inBed = patient.status === 'Admitted' || patient.status === 'Critical';
  const [form, setForm] = useState({
    status: patient.status,
    priority: patient.priority,
    vitals: { heartRate: '', bp: '', temp: '', spO2: '', ...patient.vitals },
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const v = form.vitals;
      const updated = await patientService.update(patient.id, {
        ...(inBed && { status: form.status }),
        priority: form.priority,
        ...(inBed && {
          vitals: { heartRate: Number(v.heartRate), bp: String(v.bp), temp: String(v.temp), spO2: Number(v.spO2) },
        }),
      });
      onUpdated?.(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-4 text-sm">
      <div className="grid grid-cols-2 gap-3">
        {inBed && (
          <label className="space-y-1.5">
            <span className="text-zinc-500">Status</span>
            <select className={selectClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Admitted</option>
              <option>Critical</option>
            </select>
          </label>
        )}
        <label className="space-y-1.5">
          <span className="text-zinc-500">Priority</span>
          <select className={selectClass} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </label>
        {inBed && VITALS.map(([key, label, type]) => (
          <label key={key} className="space-y-1.5">
            <span className="text-zinc-500">{label}</span>
            <input
              required
              type={type}
              className={selectClass}
              value={form.vitals[key]}
              onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, [key]: e.target.value } })}
            />
          </label>
        ))}
      </div>
      {error && <p role="alert" className="text-rose-400">{error}</p>}
      <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
    </form>
  );
};

export const PatientDrawer = ({ isOpen, onClose, patient, onUpdated }) => {
  const { can } = useAuth();
  if (!patient) return null;

  const getStatusBadge = (status) => {
    switch(status) {
      case 'Critical': return 'critical';
      case 'Admitted': return 'warning';
      case 'Discharged': return 'success';
      default: return 'neutral';
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Patient Details" width="max-w-md">
      <div className="flex items-start justify-between mb-8 border-b border-zinc-800 pb-6">
        <div>
          <h2 className="text-2xl font-semibold text-zinc-100 mb-1">{patient.name}</h2>
          <p className="text-zinc-500 text-sm">
            <span className="font-mono">{patient.id}</span> • {patient.age} yrs, {patient.gender}
          </p>
        </div>
        <Badge variant={getStatusBadge(patient.status)}>{patient.status}</Badge>
      </div>

      <div className="space-y-8">
        {/* Core Info */}
        <section>
          <h3 className="text-xs uppercase tracking-wider font-medium text-zinc-500 mb-4">Medical Overview</h3>
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-500">Condition</span>
              <span className="text-zinc-200 font-medium">{patient.condition}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Priority</span>
              <span className={`${patient.priority === 'High' ? 'text-rose-500' : 'text-zinc-200'} font-medium`}>
                {patient.priority}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Assigned Doctor</span>
              <span className="text-amber-500">{patient.doctorId || 'Unassigned'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Location</span>
              <span className="text-zinc-200">{patient.bedId || 'Waiting Room'}</span>
            </div>
          </div>
        </section>

        {can('patient:edit') && patient.status !== 'Discharged' && (
          <section>
            <h3 className="text-xs uppercase tracking-wider font-medium text-zinc-500 mb-4">Update</h3>
            <PatientEditor patient={patient} onUpdated={onUpdated} />
          </section>
        )}

        {/* Vitals */}
        {patient.vitals && (
          <section>
            <h3 className="text-xs uppercase tracking-wider font-medium text-zinc-500 mb-4">Current Vitals</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <Heartbeat size={24} className="text-rose-500 mb-2" />
                <span className="text-2xl font-mono text-zinc-100">{patient.vitals.heartRate}</span>
                <span className="text-xs text-zinc-500">BPM</span>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <ChartLineUp size={24} className="text-amber-500 mb-2" />
                <span className="text-2xl font-mono text-zinc-100">{patient.vitals.bp}</span>
                <span className="text-xs text-zinc-500">mmHg</span>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <Thermometer size={24} className="text-emerald-500 mb-2" />
                <span className="text-2xl font-mono text-zinc-100">{patient.vitals.temp}</span>
                <span className="text-xs text-zinc-500">°F</span>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                <Drop size={24} className="text-blue-500 mb-2" />
                <span className="text-2xl font-mono text-zinc-100">{patient.vitals.spO2}%</span>
                <span className="text-xs text-zinc-500">SpO2</span>
              </div>
            </div>
          </section>
        )}

        {/* Timeline */}
        <section>
          <h3 className="text-xs uppercase tracking-wider font-medium text-zinc-500 mb-4">Recent Timeline</h3>
          <div className="border-l-2 border-zinc-800 ml-3 pl-4 space-y-6 relative">
            {patient.admissionDate && (
              <div className="relative">
                <div className="absolute -left-[23px] w-3 h-3 bg-zinc-900 border-2 border-amber-500 rounded-full" />
                <p className="text-sm font-medium text-zinc-200">Patient Admitted</p>
                <p className="text-xs text-zinc-500 mt-1">{new Date(patient.admissionDate).toLocaleString()}</p>
              </div>
            )}
            <div className="relative">
              <div className="absolute -left-[23px] w-3 h-3 bg-zinc-900 border-2 border-zinc-700 rounded-full" />
              <p className="text-sm font-medium text-zinc-200">Patient Registered</p>
              <p className="text-xs text-zinc-500 mt-1">{new Date(patient.arrivalDate).toLocaleString()}</p>
            </div>
          </div>
        </section>
      </div>
    </Drawer>
  );
};
