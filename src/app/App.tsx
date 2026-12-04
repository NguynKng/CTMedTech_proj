import { RouterProvider } from 'react-router-dom'
import { BatchProvider } from './providers/BatchProvider'
import { router } from './router/AppRouter'
import { ToastProvider } from '@/components/ui/Toast'

export default function App() {
  return <ToastProvider><BatchProvider><RouterProvider router={router} /></BatchProvider></ToastProvider>
}
