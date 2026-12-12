import { useState } from 'react';
import { Drawer } from '../shared/Drawer';
import { Input } from '../shared/Input';
import { Button } from '../shared/Button';
import { patientService } from '../../services/patientService';

export const PatientForm = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'Male',
    contact: '',
    emergencyContact: '',
    departmentId: 'DEPT-008', // Default to OPD
    condition: '',
    priority: 'Medium'
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    try {
      await patientService.create(formData);
      onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to register patient. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Register New Patient" width="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-6 flex flex-col h-full">
        
        <div className="space-y-5 flex-1">
          <Input 
            label="Full Name" 
            name="name" 
            value={formData.name} 
            onChange={handleChange} 
            placeholder="e.g. Rahul Sharma"
            required 
          />
          
          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="Age" 
              name="age" 
              type="number" 
              value={formData.age} 
              onChange={handleChange} 
              placeholder="e.g. 45"
              required 
            />
            
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-zinc-300 font-medium">Gender</label>
              <select 
                name="gender" 
                value={formData.gender} 
                onChange={handleChange}
                className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          
          <Input 
            label="Contact Number" 
            name="contact" 
            value={formData.contact} 
            onChange={handleChange} 
            placeholder="+91 "
            required 
          />
          
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-zinc-300 font-medium">Department</label>
            <select 
              name="departmentId" 
              value={formData.departmentId} 
              onChange={handleChange}
              className="w-full bg-zinc-900 border border-zinc-700/50 text-zinc-100 text-sm rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
            >
              <option value="DEPT-001">Emergency</option>
              <option value="DEPT-008">OPD</option>
              <option value="DEPT-003">Cardiology</option>
              <option value="DEPT-005">Orthopedics</option>
            </select>
          </div>
          
          <Input 
            label="Chief Complaint / Condition" 
            name="condition" 
            value={formData.condition} 
            onChange={handleChange} 
            placeholder="e.g. High fever, chest pain"
            required 
          />
          
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-zinc-300 font-medium">Priority Triage</label>
            <div className="grid grid-cols-3 gap-2">
              {['Low', 'Medium', 'High'].map(priority => (
                <div 
                  key={priority}
                  onClick={() => setFormData(prev => ({ ...prev, priority }))}
                  className={`
                    text-center py-2 px-3 rounded-lg text-sm font-medium cursor-pointer transition-colors border
                    ${formData.priority === priority 
                      ? priority === 'High' ? 'bg-rose-500/10 border-rose-500 text-rose-500' 
                      : priority === 'Medium' ? 'bg-amber-500/10 border-amber-500 text-amber-500' 
                      : 'bg-emerald-500/10 border-emerald-500 text-emerald-500'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:bg-zinc-800'}
                  `}
                >
                  {priority}
                </div>
              ))}
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-rose-500 p-3 bg-rose-500/10 rounded-lg">{error}</p>}
        
        <div className="pt-6 border-t border-zinc-800 flex justify-end gap-3 shrink-0">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Registering...' : 'Register Patient'}
          </Button>
        </div>
        
      </form>
    </Drawer>
  );
};
