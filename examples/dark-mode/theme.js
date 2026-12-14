document.querySelectorAll('[data-theme-set]').forEach((button) => {
  button.addEventListener('click', () => {
    const theme = button.getAttribute('data-theme-set');
    if (theme) document.documentElement.setAttribute('data-theme', theme);
  });
});
