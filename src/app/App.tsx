import { BrowserRouter } from 'react-router-dom'
import { BatchProvider } from './providers/BatchProvider'
import { AppRouter } from './router/AppRouter'

export default function App() {
  return <BrowserRouter><BatchProvider><AppRouter /></BatchProvider></BrowserRouter>
}
