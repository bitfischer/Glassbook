// Gives the offline page the theme chosen in the app. A file of its own, so that a script policy
// which forbids inline code still runs it.
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch {
  // Storage is unavailable: the system setting decides.
}

const chosen = document.documentElement.dataset.theme;
if (chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0f1013');
}
