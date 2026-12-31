import { MORALEJA } from '../project'

const LINKEDIN =
  'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z'
const X = 'M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z'

const Mark = ({ path }: { path: string }) => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} fill="currentColor" />
  </svg>
)

export const Moraleja = ({ label }: { label: string }) => (
  <p className="moraleja">
    <a href={MORALEJA.linkedin} target="_blank" rel="noopener">
      <span>{label}</span>
      <img src="/moraleja.svg" alt="Moraleja" width="120" height="34" />
      <Mark path={LINKEDIN} />
    </a>
    <a href={MORALEJA.x} target="_blank" rel="noopener" aria-label="Moraleja, X">
      <Mark path={X} />
    </a>
  </p>
)
