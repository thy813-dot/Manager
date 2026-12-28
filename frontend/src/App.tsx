import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import { Loading } from './components/UI';
import { AuthProvider, useAuth } from './context/AuthContext';
import ChangePasswordPage from './pages/ChangePasswordPage';
import EquipmentDetailPage from './pages/EquipmentDetailPage';
import EquipmentFormPage from './pages/EquipmentFormPage';
import EquipmentListPage from './pages/EquipmentListPage';
import InspectionFormPage from './pages/InspectionFormPage';
import InspectionListPage from './pages/InspectionListPage';
import LoginPage from './pages/LoginPage';
import MaintenanceFormPage from './pages/MaintenanceFormPage';
import MaintenanceListPage from './pages/MaintenanceListPage';
import RegisterPage from './pages/RegisterPage';
import ServiceOrderFormPage from './pages/ServiceOrderFormPage';
import ServiceOrderListPage from './pages/ServiceOrderListPage';
import UsersPage from './pages/UsersPage';

function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <Loading fullPage label="Verificando sessão..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireAdmin() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Outlet /> : <Navigate to="/equipment" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Navigate to="/equipment" replace />} />
              <Route path="/account/password" element={<ChangePasswordPage />} />
              <Route path="/equipment" element={<EquipmentListPage />} />
              <Route path="/equipment/new" element={<EquipmentFormPage />} />
              <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
              <Route path="/equipment/:id/edit" element={<EquipmentFormPage />} />
              <Route path="/maintenances" element={<MaintenanceListPage />} />
              <Route path="/maintenances/new" element={<MaintenanceFormPage />} />
              <Route path="/maintenances/:id/edit" element={<MaintenanceFormPage />} />
              <Route path="/service-orders" element={<ServiceOrderListPage />} />
              <Route path="/service-orders/new" element={<ServiceOrderFormPage />} />
              <Route path="/service-orders/:id/edit" element={<ServiceOrderFormPage />} />
              <Route path="/inspections" element={<InspectionListPage />} />
              <Route path="/inspections/new" element={<InspectionFormPage />} />
              <Route path="/inspections/:id/edit" element={<InspectionFormPage />} />
              <Route element={<RequireAdmin />}>
                <Route path="/users" element={<UsersPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
