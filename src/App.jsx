import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeContextProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import SplashScreen from './components/SplashScreen';
import ProtectedRoute from './components/ProtectedRoute';
import LayoutShell from './components/LayoutShell';

import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ChangePasswordPage from './pages/ChangePasswordPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminFutureModulesPage from './pages/admin/AdminFutureModulesPage';

import UserStorefrontPage from './pages/user/UserStorefrontPage';
import ProductDetailPage from './pages/user/ProductDetailPage';
import CartPage from './pages/user/CartPage';
import CheckoutPage from './pages/user/CheckoutPage';
import UserOrdersPage from './pages/user/UserOrdersPage';

function RootRedirect() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <SplashScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin/dashboard' : '/shop'} replace />;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 650);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ThemeContextProvider>
      <AuthProvider>
        <CartProvider>
          {showSplash && <SplashScreen />}
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route
                path="/change-password"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'USER']}>
                    <LayoutShell>
                      <ChangePasswordPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />

              {/* ADMIN ROUTES */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminDashboardPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/products"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminProductsPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminCategoriesPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/inventory"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminInventoryPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminOrdersPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminReportsPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminUsersPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/roadmap"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <LayoutShell>
                      <AdminFutureModulesPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />

              {/* USER ROUTES (ADMIN strictly blocked by ProtectedRoute) */}
              <Route
                path="/shop"
                element={
                  <ProtectedRoute allowedRoles={['USER']}>
                    <LayoutShell>
                      <UserStorefrontPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/shop/product/:id"
                element={
                  <ProtectedRoute allowedRoles={['USER']}>
                    <LayoutShell>
                      <ProductDetailPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cart"
                element={
                  <ProtectedRoute allowedRoles={['USER']}>
                    <LayoutShell>
                      <CartPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute allowedRoles={['USER']}>
                    <LayoutShell>
                      <CheckoutPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders"
                element={
                  <ProtectedRoute allowedRoles={['USER']}>
                    <LayoutShell>
                      <UserOrdersPage />
                    </LayoutShell>
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ThemeContextProvider>
  );
}
