import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import ExperimentLauncher from './pages/ExperimentLauncher'
import Experiment from './pages/Experiment'
import SavedExperiments from './pages/SavedExperiments'
import OutputsInterfaceSelect from './pages/OutputsInterfaceSelect'
import OutputsViewer from './pages/OutputsViewer'
import InterfaceViewer from './pages/InterfaceViewer'
import HistoryInterfaceSelect from './pages/HistoryInterfaceSelect'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/launch" replace />} />
        <Route path="/launch" element={<ExperimentLauncher />} />
        <Route path="/session/:sessionId" element={<Experiment />} />
        <Route path="/interface/:sessionId" element={<InterfaceViewer />} />
        <Route path="/history/select" element={<HistoryInterfaceSelect />} />
        <Route path="/outputs" element={<SavedExperiments />} />
        <Route path="/outputs/select" element={<OutputsInterfaceSelect />} />
        <Route path="/outputs/view" element={<OutputsViewer />} />
        <Route path="*" element={<Navigate to="/launch" replace />} />
      </Routes>
    </Router>
  )
}

export default App

