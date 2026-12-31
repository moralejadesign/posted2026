const PATHS = {
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z',
  sound: 'M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5zM14.6 8.6l1.2-1.4a6.2 6.2 0 0 1 0 9.6l-1.2-1.4a4.4 4.4 0 0 0 0-6.8zM17.4 5.4 18.6 4a10.4 10.4 0 0 1 0 16l-1.2-1.4a8.6 8.6 0 0 0 0-13.2z',
  mute: 'M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5zM15 9.9l1.3-1.3 2.2 2.2 2.2-2.2L22 9.9l-2.2 2.1L22 14.1l-1.3 1.3-2.2-2.2-2.2 2.2-1.3-1.3 2.2-2.1z',
  check: 'M4.5 12.4 6 10.9l4 4L18 6.8l1.5 1.5L10 18z',
} as const

export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
    <path d={PATHS[name]} />
  </svg>
)
