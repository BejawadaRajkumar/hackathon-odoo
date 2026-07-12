import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './AuthContext';
import AuthPage from './pages/AuthPage';

// Separate Dashboard Pages
import VerificationPending from './pages/VerificationPending';
import FleetManagerDashboard from './pages/FleetManagerDashboard';
import DriverDashboard from './pages/DriverDashboard';
import SafetyOfficerDashboard from './pages/SafetyOfficerDashboard';
import FinancialAnalystDashboard from './pages/FinancialAnalystDashboard';

const ProtectedRoute = ({ children }) => {
  const { user, loading, logout } = useContext(AuthContext);

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" />;
  }

  if (user.status === 'Pending') {
    return <VerificationPending logout={logout} />;
  }
  
  if (user.status === 'Suspended') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold text-red-600 mb-4">Account Suspended</h2>
        <p className="text-gray-600 mb-6 text-center">Your account has been suspended by the Fleet Manager.</p>
        <button onClick={logout} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300">Sign Out</button>
      </div>
    );
  }

  if (user.status === 'Rejected') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold text-red-600 mb-4">Registration Rejected</h2>
        <p className="text-gray-600 mb-6 text-center">Your registration request has been rejected by the Fleet Manager.</p>
        <button onClick={logout} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300">Sign Out</button>
      </div>
    );
  }

  return React.cloneElement(children, { user, logout });
};

const RoleBasedRouter = ({ user, logout }) => {
  switch (user.role) {
    case 'Fleet Manager':
      return <FleetManagerDashboard user={user} logout={logout} />;
    case 'Driver':
      return <DriverDashboard user={user} logout={logout} />;
    case 'Safety Officer':
      return <SafetyOfficerDashboard user={user} logout={logout} />;
    case 'Financial Analyst':
      return <FinancialAnalystDashboard user={user} logout={logout} />;
    default:
      return <div>Unknown role</div>;
  }
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <RoleBasedRouter />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
