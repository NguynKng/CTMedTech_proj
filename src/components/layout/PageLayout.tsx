import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'

export function PageLayout({ children }: { children?: ReactNode }) {
  return <><Header />{children ?? <Outlet />}</>
}
