import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import SidewaysShell, { wantsSideways, isInnerFrame } from './components/SidewaysShell'
import './index.css'

// Where the browser won't turn sideways (Instagram and co., or a stubborn phone), the
// player can opt into the rotated iframe shell (see SidewaysShell). The page inside
// that iframe is the game itself.
const shell = wantsSideways() && !isInnerFrame();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {shell ? <SidewaysShell /> : <App />}
  </React.StrictMode>,
)
