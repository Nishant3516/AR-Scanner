import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import ARMenuViewer from './scan'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <ARMenuViewer/>
    </>
  )
}

export default App
