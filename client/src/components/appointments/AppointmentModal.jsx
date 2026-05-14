import { useState, useEffect } from 'react';
import { Modal } from '../shared/Modal';
import { Input } from '../shared/Input';
import { Button } from '../shared/Button';
import { patientService } from '../../services/patientService';
import { resourceService } from '../../services/resourceService';

export const AppointmentModal = ({ isOpen, onClose, onSubmit, appointment, selectedDate }) => {
  const isEdit = !!appointment;
  
  const [formData, setFormData] = useState({
    patientId: '',
    doctorId: '',
    departmentId: 'DEPT-001',
    date: selectedDate ? new Date(selectedDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
    duration: 30,
    notes: ''
  });

  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  
  // Setup data on open
  useEffect(() => {
    if (isOpen) {
      if (appointment) {
        // Format date for local datetime-local input
        const localDate = new Date(appointment.date);
        const dateStr = new Date(localDate.getTime() - (localDate.getTimezoneOffset() * 60000)).toISOString().slice(0,16);
        
        setFormData({
          ...appointment,
          date: dateStr
        });
      } else if (selectedDate) {
        const localDate = new Date(selectedDate);
        const dateStr = new Date(localDate.getTime() - (localDate.getTimezoneOffset() * 60000)).toISOString().slice(0,16);
        setFormData(prev => ({ ...prev, date: dateStr }));
      }
      
      // Load dropdown data
      Promise.all([
        resourceService.getDoctors(),
        patientService.getAll()
      ]).then(([docs, pats]) => {
        setDoctors(docs);
        setPatients(pats.slice(0, 50)); // Limit for demo
      });
    }
  }, [isOpen, appointment, selectedDate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Enrich with names for the UI
    const doc = doctors.find(d => d.id === formData.doctorId);
    const pat = patients.find(p => p.id === formData.patientId);
    
    const enrichedData = {
      ...formData,
      doctorName: doc ? doc.name : 'Unknown Doctor',
      patientName: pat ? pat.name : 'Unknown Patient',
      // Convert back to real ISO string
      date: new Date(formData.date).toISOString()
    };
    
    onSubmit(enrichedData, isEdit);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? "Edit Appointment" : "Book Appointment"}>
      <form onSubmit={handleSubmit} className="space-y-5">
        
        <div className="flex flex-col gap-1.5">
          <label className="text-sm text-zinc-300 font-medium">Patient</label>
          <select 
            required
            value={formData.patientId} 
            onChange={e => setFormData({...formData, patientId: e.target.value})}
            className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
          >
            <option value="" disabled>Select Patient</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm text-zinc-300 font-medium">Doctor</label>
          <select 
            required
            value={formData.doctorId} 
            onChange={e => {
              const doc = doctors.find(d => d.id === e.target.value);
              setFormData({...formData, doctorId: e.target.value, departmentId: doc ? doc.departmentId : formData.departmentId});
            }}
            className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
          >
            <option value="" disabled>Select Doctor</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-zinc-300 font-medium">Date & Time</label>
            <input 
              type="datetime-local" 
              required
              value={formData.date}
              onChange={e => setFormData({...formData, date: e.target.value})}
              className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-zinc-300 font-medium">Duration (mins)</label>
            <select 
              value={formData.duration} 
              onChange={e => setFormData({...formData, duration: Number(e.target.value)})}
              className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm text-zinc-300 font-medium">Notes (Optional)</label>
          <textarea 
            value={formData.notes}
            onChange={e => setFormData({...formData, notes: e.target.value})}
            className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all min-h-[80px]"
          />
        </div>

        <div className="pt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit">{isEdit ? 'Save Changes' : 'Book Appointment'}</Button>
        </div>
      </form>
    </Modal>
  );
};
