import type { ReactNode } from 'react'

interface PageHeadingProps {
  title: string
  description: string
  action?: ReactNode
}

export function PageHeading({ title, description, action }: PageHeadingProps) {
  return (
    <section className="page-heading" aria-labelledby="page-title">
      <div>
        <p className="eyebrow">PAINEL ADMINISTRATIVO</p>
        <h1 id="page-title">{title}</h1>
        <p className="welcome-copy">{description}</p>
      </div>
      {action}
    </section>
  )
}
