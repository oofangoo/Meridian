// Name, camera X/Y/Z (metres), target height (metres), vertical field of view (degrees).
export const views = [
  ['The Orrery', 2.4, 1.5, 14.45, 3.37, 51],
  ['Water Garden', -3.63, 0.71, 8.62, 2.41, 64],
  ['The Atlas', -4.45, 5.71, 4.64, 4.91, 43],
  ['West Gallery', -5.05, 3.62, -10.5, 4.48, 55],
  ['Upper Vault', 4.47, 11.3, -3.51, 3.66, 58],
]
export const labels = ['Golden hour', 'Moonlight', 'Rain']

// Public links use the view numbers on the controls. Ignore invalid fields independently.
export function initialShot(search) {
  const params = new URLSearchParams(search)
  const view = params.get('view')
  const light = params.get('light')
  return {
    current: Math.max(0, views.findIndex((_, i) => String(i + 1) === view)),
    mood: Math.max(0, ['golden-hour', 'moonlight', 'rain'].indexOf(light)),
  }
}
