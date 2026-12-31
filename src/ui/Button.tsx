import type { ComponentProps, ReactNode } from 'react'

const Corners = () => (
  <>
    <i /><i /><i /><i />
  </>
)

type Look = { quiet?: boolean; children: ReactNode }

const classOf = (quiet: boolean | undefined) => (quiet ? 'button quiet' : 'button')

export const Button = ({ quiet, children, ...rest }: ComponentProps<'button'> & Look) => (
  <button type="button" className={classOf(quiet)} {...rest}>
    {children}
    <Corners />
  </button>
)

export const Anchor = ({ quiet, children, ...rest }: ComponentProps<'a'> & Look) => (
  <a className={classOf(quiet)} {...rest}>
    {children}
    <Corners />
  </a>
)
