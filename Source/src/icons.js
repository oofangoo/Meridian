const icons = {
  muted: '<path d="M11 4 5.6 9H2v6h3.6l5.4 5zm5.5 5.5 5 5m0-5-5 5"/>',
  volume: '<path d="M10.5 4 5.3 9H2v6h3.3l5.2 5zM15 8a5.2 5.2 0 0 1 0 8m3-11a9.2 9.2 0 0 1 0 14"/>',
  camera:
    '<path d="M9.2 4h5.6l1.8 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3.4Z"/><circle cx="12" cy="13" r="4.2"/>',
  sliders:
    '<path d="M3 6.6h10.7m4.6 0H21M3 17.4h3m4.6 0H21"/><circle cx="16" cy="6.6" r="2.3"/><circle cx="8.3" cy="17.4" r="2.3"/>',
  expand: '<path d="M9 3.5H3.5V9m17 0V3.5H15m-11.5 12V21H9m6 0h5.5v-5.5"/>',
  shrink: '<path d="M3.5 9H9V3.5m6 0V9h5.5M9 21v-5.5H3.5m17 0H15V21"/>',
  play: '<path d="M5.6 3.5Q5.6 2 7.3 3l13 8q1.45 1 0 2l-13 8q-1.7 1-1.7-.5Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M6 3h4v18H6zm8 0h4v18h-4z" fill="currentColor" stroke="none"/>',
  left: '<path d="M20 12H4m7 7-7-7 7-7"/>',
  right: '<path d="M4 12h16M13 5l7 7-7 7"/>',
  sun: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8m0-14.8-1.8 1.8M6.4 17.6l-1.8 1.8"/>',
  moon: '<path d="M21 14.8A9.3 9.3 0 0 1 9.1 3.1a9.2 9.2 0 1 0 11.9 11.7Z"/>',
  rain: '<path d="M5.5 15a4.2 4.2 0 0 1-.9-8.24A6.45 6.45 0 0 1 17 7.8h.8a4.2 4.2 0 0 1 1.3 8.2M9 13.4 7.1 18M13 15l-2.7 6.6m6.2-7.6-1.9 4.6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  reset: '<path d="M3 10a9 9 0 1 1 .9 6.1M3 4v6h6"/>',
}
export function icon(el, name) {
  el.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    '</svg>'
}
for (const el of document.querySelectorAll('[data-icon]')) icon(el, el.dataset.icon)
