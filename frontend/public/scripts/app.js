// Disables form submit buttons while a request is in flight, so people do not submit twice.
document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.dataset.noLoading !== undefined) {
    return;
  }
  form.querySelectorAll('button[type="submit"]').forEach((button) => {
    button.disabled = true;
    button.dataset.label = button.textContent;
    button.textContent = 'Please wait...';
  });
});

// Restores the buttons when the page is shown again from the back-forward cache
window.addEventListener('pageshow', () => {
  document.querySelectorAll('button[data-label]').forEach((button) => {
    button.disabled = false;
    button.textContent = button.dataset.label;
  });
});
