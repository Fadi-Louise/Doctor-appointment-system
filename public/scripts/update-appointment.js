document.addEventListener('DOMContentLoaded', async function () {
  const id = document.getElementById('id').value;
  const response = await fetch(`/api/appointments/id/${id}`);
  if (!response.ok) return;
  const appointment = await response.json();

  document.getElementById('doctor_id').value = appointment.doctor_id;
  document.getElementById('patient_id').value = appointment.patient_id;
  const dt = appointment.appointment_datetime ? new Date(appointment.appointment_datetime) : null;
  const pad = (n) => String(n).padStart(2, '0');
  document.getElementById('appointment_datetime').value = dt
    ? `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
    : '';
  document.getElementById('status').value = appointment.status;
  document.getElementById('reason').value = appointment.reason || '';
});
