document.addEventListener('DOMContentLoaded', async function () {
  const id = document.getElementById('id').value;
  const response = await fetch(`/api/patients/id/${id}`);
  const patientData = await response.json();

  // Pre-fill the form fields with the retrieved patient data
  document.getElementById('firstName').value = patientData.first_name;
  document.getElementById('lastName').value = patientData.last_name;
  document.getElementById('email').value = patientData.email;
  document.getElementById('phoneNumber').value = patientData.phone_number;
  document.getElementById('dob').value = patientData.date_of_birth;
  document.getElementById('addressId').value = patientData.address_id;
});
