import React from 'react'
import { ClientDashboard } from './components/ClientDashboard'

function App() {
  return (
    <ClientDashboard 
      onLogout={() => console.log('Logout clicado')}
      onGoToAlertsDetails={() => console.log('Navegar para Alertas')}
      onGoToEnergy={() => console.log('Navegar para Energia')}
      onGoToMyParks={() => console.log('Navegar para Parques')}
      onGoToAssociatedTurbines={() => console.log('Navegar para Turbinas')}
    />
  )
}

export default App
