import { RouterProvider } from 'react-router-dom'
import { BatchProvider } from './providers/BatchProvider'
import { router } from './router/AppRouter'

export default function App() {
  return <BatchProvider><RouterProvider router={router} /></BatchProvider>
}
