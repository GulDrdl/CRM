import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RoleProtectedRoute } from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import AdminDashboard from './pages/admin/Dashboard';
import AdminKpiSnapshot from './pages/admin/KpiSnapshot';
import AdminSegments from './pages/admin/Segments';
import AdminCustomers from './pages/admin/Customers';
import AdminUsers from './pages/admin/Users';
import AdminMail from './pages/admin/Mail';
import CustomerRegister from './pages/customer/Register';
import CustomerDashboard from './pages/customer/Dashboard';
import CustomerResetPassword from './pages/customer/ResetPassword';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/customer/register" element={<CustomerRegister />} />
          <Route path="/customer/login" element={<Login />} />
          <Route path="/customer/reset-password" element={<CustomerResetPassword />} />
          <Route path="/admin/dashboard" element={<RoleProtectedRoute allowedRole="admin"><AdminDashboard /></RoleProtectedRoute>} />
          <Route path="/admin/kpi-snapshot" element={<RoleProtectedRoute allowedRole="admin"><AdminKpiSnapshot /></RoleProtectedRoute>} />
          <Route path="/admin/segments" element={<RoleProtectedRoute allowedRole="admin"><AdminSegments /></RoleProtectedRoute>} />
          <Route path="/admin/customers" element={<RoleProtectedRoute allowedRole="admin"><AdminCustomers /></RoleProtectedRoute>} />
          <Route path="/admin/users" element={<RoleProtectedRoute allowedRole="admin"><AdminUsers /></RoleProtectedRoute>} />
          <Route path="/admin/mail" element={<RoleProtectedRoute allowedRole="admin"><AdminMail /></RoleProtectedRoute>} />
          <Route path="/customer/dashboard" element={<RoleProtectedRoute allowedRole="customer" redirectTo="/customer/login"><CustomerDashboard /></RoleProtectedRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;