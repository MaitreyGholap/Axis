import { useState, useEffect } from 'react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { CalendarGrid } from '../components/appointments/CalendarGrid';
import { TodaysList } from '../components/appointments/TodaysList';
import { AppointmentModal } from '../components/appointments/AppointmentModal';
import { Button } from '../components/shared/Button';
import { appointmentService } from '../services/appointmentService';
import { CalendarPlus, CaretLeft, CaretRight } from '@phosphor-icons/react';

export const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    // Start of current week (Monday)
    const d = new Date();
    const day = d.getDay() || 7; 
    d.setDate(d.getDate() - day + 1);
    d.setHours(0,0,0,0);
    return d;
  });
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [modalKey, setModalKey] = useState(0); // a fresh form each time the modal opens

  const fetchAppointments = async () => {
    try {
      const data = await appointmentService.getAll();
      setAppointments(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    appointmentService.getAll().then(setAppointments).catch(console.error);
  }, []);

  const navigateWeek = (dir) => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + (dir * 7));
    setCurrentWeekStart(d);
  };

  const handleSlotClick = (date) => {
    setSelectedDate(date);
    setSelectedAppointment(null);
    setSaveError('');
    setModalKey((k) => k + 1);
    setIsModalOpen(true);
  };

  const handleAppointmentClick = (apt) => {
    setSelectedAppointment(apt);
    setSelectedDate(null);
    setSaveError('');
    setModalKey((k) => k + 1);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (data, isEdit) => {
    try {
      if (isEdit) {
        await appointmentService.update(data.id, data);
      } else {
        await appointmentService.create(data);
      }
      setIsModalOpen(false);
      fetchAppointments();
    } catch (err) {
      // e.g. DOCTOR_BUSY: the doctor already has an appointment at that time
      setSaveError(err.message);
    }
  };

  // Filter today's appointments
  const todayStr = new Date().toDateString();
  const todaysAppointments = appointments.filter(a => new Date(a.date).toDateString() === todayStr);

  return (
    <PageWrapper className="flex flex-col h-[100dvh]">
      <PageSection className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 shrink-0">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Appointments</h1>
          <p className="text-sm text-zinc-500">Manage schedules and patient bookings.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
            <button onClick={() => navigateWeek(-1)} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors"><CaretLeft size={20} /></button>
            <span className="text-sm font-medium text-zinc-200 px-2 min-w-[140px] text-center">
              {currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - 
              {new Date(currentWeekStart.getTime() + 6 * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
            <button onClick={() => navigateWeek(1)} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors"><CaretRight size={20} /></button>
          </div>
          <Button onClick={() => handleSlotClick(new Date())} className="gap-2">
            <CalendarPlus size={18} weight="bold" />
            <span>Book Appt</span>
          </Button>
        </div>
      </PageSection>

      <PageSection className="flex-1 min-h-0 flex flex-col lg:flex-row gap-6">
        <div className="flex-1 lg:w-2/3 h-full min-h-[500px]">
          <CalendarGrid 
            appointments={appointments} 
            currentWeekStart={currentWeekStart} 
            onSlotClick={handleSlotClick}
            onAppointmentClick={handleAppointmentClick}
          />
        </div>
        <div className="lg:w-1/3 w-full h-[400px] lg:h-full shrink-0">
          <TodaysList appointments={todaysAppointments} />
        </div>
      </PageSection>

      <AppointmentModal 
        key={modalKey}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        appointment={selectedAppointment}
        selectedDate={selectedDate}
        error={saveError}
      />
    </PageWrapper>
  );
};

export default AppointmentsPage;
