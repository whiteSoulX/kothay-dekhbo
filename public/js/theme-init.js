// Applies the saved theme before the page paints, so dark mode doesn't flash.
try {
  const theme = JSON.parse(localStorage.getItem('kd-theme'));
  if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
} catch {
  /* storage blocked */
}
