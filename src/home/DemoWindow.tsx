import type { ReactNode } from 'react'

export function DemoWindow({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <div className="win">
      <div className="bar"><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" /><span>{title}</span>{caption && <b>{caption}</b>}</div>
      <div className="pad">{children}</div>
    </div>
  )
}
