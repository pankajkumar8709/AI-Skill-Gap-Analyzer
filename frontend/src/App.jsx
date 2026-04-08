import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import ResumeAnalyzer from './pages/ResumeAnalyzer'
import Signup from './pages/Signup'
import SkillQuiz from './pages/SkillQuiz'
import AIInterviewer from './pages/AIInterviewer'
import LearningPath from './pages/LearningPath'

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: '12px', fontSize: '14px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' },
          error: { style: { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' } },
          success: { style: { background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' } },
        }}
      />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/analyzer" element={<ResumeAnalyzer />} />
          <Route path="/quiz" element={<SkillQuiz />} />
          <Route path="/interview" element={<AIInterviewer />} />
          <Route path="/learning-path" element={<LearningPath />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
