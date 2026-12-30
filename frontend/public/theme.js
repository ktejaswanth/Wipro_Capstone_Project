// Applied before first paint so dark mode does not flash.
const saved = localStorage.getItem('stockpilot.theme');
const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.classList.toggle('dark', dark);
