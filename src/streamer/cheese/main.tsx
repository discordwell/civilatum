// Big Cheese's own page (cheese.html) starts here.
import { createRoot } from 'react-dom/client'
import { Cheese } from './Cheese'

window.removeEventListener('error', lost, true)
createRoot(document.getElementById('root')!).render(<Cheese />)
