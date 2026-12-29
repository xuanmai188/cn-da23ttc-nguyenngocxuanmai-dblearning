import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AccountLockedModal from './components/AccountLockedModal';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import AdminRoute from './components/AdminRoute';
import AdminLayout from './components/AdminLayout';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import ContentManagement from './pages/admin/ContentManagement';
import OnboardingStats from './pages/admin/OnboardingStats';
import Statistics from './pages/admin/Statistics';
import Reports from './pages/admin/Reports';
import CommunityModeration from './pages/admin/CommunityModeration';
import AdminSettings from './pages/admin/AdminSettings';
import RecommendationFilters from './pages/admin/RecommendationFilters';

import Home from './pages/Home';
import Login from './pages/Login';
import Settings from './pages/Settings';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import LearningPath from './pages/LearningPath';
import StudyPlan from './pages/StudyPlan';
import Achievements from './pages/Achievements';
import Community from './pages/Community';
import Topics from './pages/Topics';
import TopicDetail from './pages/TopicDetail';
import LearningItem from './pages/LearningItem';
import Flashcard from './pages/Flashcard';
import Quiz from './pages/Quiz';

function App() {
  return (
    <AuthProvider>
      <AccountLockedModal />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        
        {/* Admin Login Route */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
        
        {/* Admin Protected Routes */}
        <Route path="/admin/dashboard" element={<AdminRoute><AdminLayout><AdminDashboard /></AdminLayout></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminLayout><UserManagement /></AdminLayout></AdminRoute>} />
        <Route path="/admin/content" element={<AdminRoute><AdminLayout><ContentManagement /></AdminLayout></AdminRoute>} />
        <Route path="/admin/recommendations" element={<AdminRoute><AdminLayout><RecommendationFilters /></AdminLayout></AdminRoute>} />
        <Route path="/admin/onboarding" element={<AdminRoute><AdminLayout><OnboardingStats /></AdminLayout></AdminRoute>} />
        <Route path="/admin/survey-stats" element={<Navigate to="/admin/onboarding" replace />} />
        <Route path="/admin/statistics" element={<AdminRoute><AdminLayout><Statistics /></AdminLayout></AdminRoute>} />
        <Route path="/admin/reports" element={<AdminRoute><AdminLayout><Reports /></AdminLayout></AdminRoute>} />
        <Route path="/admin/moderation" element={<AdminRoute><AdminLayout><CommunityModeration /></AdminLayout></AdminRoute>} />
        <Route path="/admin/settings" element={<AdminRoute><AdminLayout><AdminSettings /></AdminLayout></AdminRoute>} />

        {/* Public Landing Page */}
        <Route path="/" element={<Home />} />
        
        {/* Student Protected Routes */}
        
        <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Layout><Settings /></Layout></ProtectedRoute>} />
        <Route path="/my-path" element={<ProtectedRoute><Layout><LearningPath /></Layout></ProtectedRoute>} />
        <Route path="/study-plan" element={<ProtectedRoute><Layout><StudyPlan /></Layout></ProtectedRoute>} />
        <Route path="/achievements" element={<ProtectedRoute><Layout><Achievements /></Layout></ProtectedRoute>} />
        <Route path="/community" element={<ProtectedRoute><Layout><Community /></Layout></ProtectedRoute>} />
        <Route path="/learning-path" element={<Navigate to="/my-path" replace />} />
        <Route path="/topics" element={<ProtectedRoute><Layout><Topics /></Layout></ProtectedRoute>} />
        <Route path="/topics/:topicId" element={<ProtectedRoute><Layout><TopicDetail /></Layout></ProtectedRoute>} />
        <Route path="/learning/:itemId" element={<ProtectedRoute><Layout><LearningItem /></Layout></ProtectedRoute>} />
        
        {/* Full screen routes (no Layout) */}
        <Route path="/flashcard/:itemId" element={<ProtectedRoute><Flashcard /></ProtectedRoute>} />
        <Route path="/quiz/:itemId" element={<ProtectedRoute><Quiz /></ProtectedRoute>} />
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;