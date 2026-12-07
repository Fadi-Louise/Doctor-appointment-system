document.addEventListener('DOMContentLoaded', async function () {
  const id = document.getElementById('id').value;
  const response = await fetch(`/api/doctors/account/${id}`);
  if (!response.ok) return;
  const doctorData = await response.json();

  // The password is never returned by the API, so it is re-entered on save
  document.getElementById('firstName').value = doctorData.first_name;
  document.getElementById('lastName').value = doctorData.last_name;
  document.getElementById('email').value = doctorData.email;
  document.getElementById('phoneNumber').value = doctorData.phone_number;
  document.getElementById('dob').value = doctorData.date_of_birth;
  document.getElementById('clinic_address_id').value = doctorData.clinic_address_id;
});
