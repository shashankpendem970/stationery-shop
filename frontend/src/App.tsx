import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

// Layouts
import { StoreLayout } from './components/store/StoreLayout';
import { CustomerDashboardLayout } from './components/account/CustomerDashboardLayout';
import { AdminLayout } from './components/admin/AdminLayout';

// Customer Storefront Pages
import { HomePage } from './pages/store/HomePage';
import { ServicesPage } from './pages/store/ServicesPage';
import { OnlineServicesPage } from './pages/store/OnlineServicesPage';
import { ProductDetailPage } from './pages/store/ProductDetailPage';
import { CartPage } from './pages/store/CartPage';
import { CheckoutPage } from './pages/store/CheckoutPage';
import { LoginPage } from './pages/store/LoginPage';
import { RegisterPage } from './pages/store/RegisterPage';
import { OrdersPage } from './pages/store/OrdersPage';

// Customer Dashboard Pages (/account)
import { CustomerProfilePage } from './pages/account/CustomerProfilePage';
import { CustomerOrdersPage } from './pages/account/CustomerOrdersPage';
import { CustomerAddressesPage } from './pages/account/CustomerAddressesPage';
import { CustomerSettingsPage } from './pages/account/CustomerSettingsPage';
import { AboutPage } from './pages/store/AboutPage';
import { ContactPage } from './pages/store/ContactPage';
import { PricingPage } from './pages/store/PricingPage';
import { DisclaimerPage } from './pages/store/DisclaimerPage';
import { PrivacyPolicyPage } from './pages/store/PrivacyPolicyPage';
import { TermsAndConditionsPage } from './pages/store/TermsAndConditionsPage';
import { RefundCancellationPolicyPage } from './pages/store/RefundCancellationPolicyPage';

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminServicesPage } from './pages/admin/AdminServicesPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminPrintingOrdersPage } from './pages/admin/AdminPrintingOrdersPage';
import { AdminBillingPage } from './pages/admin/AdminBillingPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

// 404 Page
import { EmptyState } from './components/common/StateView';

const NotFoundPage: React.FC = () => (
  <div className="min-h-[70vh] flex items-center justify-center p-6">
    <EmptyState
      title="404: Page Not Found"
      description="The stationery aisle or administrative section you navigated to does not exist."
      actionText="Return to Storefront"
      onAction={() => {
        window.location.href = '/';
      }}
    />
  </div>
);

/**
 * Handles legacy /services URLs cleanly without breaking the independent
 * /services?category=stamps-seals route.
 */
const LegacyServicesRouteResolver: React.FC = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const category = params.get('category');
  const query = params.get('q');

  if (category === 'stamps-seals') {
    return <ServicesPage />;
  }

  if (category === 'printing-services' || category === 'binding-services') {
    const next = new URLSearchParams();
    next.set('category', category);
    if (query) next.set('q', query);
    return <Navigate to={`/printing-binding?${next.toString()}`} replace />;
  }

  if (query) {
    const qLower = query.toLowerCase();
    if (/\b(stamp|stamps|seal|seals|rubber|self-inking|flash)\b/.test(qLower)) {
      return (
        <Navigate
          to={`/services?category=stamps-seals&q=${encodeURIComponent(query)}`}
          replace
        />
      );
    }
    if (
      /\b(online|government|govt|passport|pan|epfo|pf|uan|job|application|kyc)\b/.test(
        qLower
      )
    ) {
      return <Navigate to={`/online-services?q=${encodeURIComponent(query)}`} replace />;
    }
    return <Navigate to={`/printing-binding?q=${encodeURIComponent(query)}`} replace />;
  }

  return <Navigate to="/online-services" replace />;
};

const RequireAdminRole: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <>{children}</>;
};

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              
              {/* Customer Storefront Routes */}
              <Route element={<StoreLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/printing-binding" element={<ServicesPage />} />
                <Route path="/online-services" element={<OnlineServicesPage />} />
                <Route path="/services" element={<LegacyServicesRouteResolver />} />
                <Route
                  path="/printing-services"
                  element={<Navigate to="/printing-binding?category=printing-services" replace />}
                />
                <Route
                  path="/binding-services"
                  element={<Navigate to="/printing-binding?category=binding-services" replace />}
                />
                <Route
                  path="/stamps-seals"
                  element={<Navigate to="/services?category=stamps-seals" replace />}
                />
                <Route path="/product/:id" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/disclaimer" element={<DisclaimerPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} />
                <Route path="/refund-cancellation-policy" element={<RefundCancellationPolicyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Customer Dashboard Routes (/account) */}
              <Route path="/account" element={<CustomerDashboardLayout />}>
                <Route index element={<CustomerProfilePage />} />
                <Route path="orders" element={<CustomerOrdersPage />} />
                <Route path="addresses" element={<CustomerAddressesPage />} />
                <Route path="settings" element={<CustomerSettingsPage />} />
                <Route path="*" element={<Navigate to="/account" replace />} />
              </Route>

              {/* Admin Dual-Auth Login */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Admin Store Management Routes */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route
                  path="products"
                  element={
                    <RequireAdminRole>
                      <AdminProductsPage />
                    </RequireAdminRole>
                  }
                />
                <Route
                  path="services"
                  element={
                    <RequireAdminRole>
                      <AdminServicesPage />
                    </RequireAdminRole>
                  }
                />
                <Route
                  path="inventory"
                  element={
                    <RequireAdminRole>
                      <AdminInventoryPage />
                    </RequireAdminRole>
                  }
                />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="printing-orders" element={<AdminPrintingOrdersPage />} />
                <Route path="pos" element={<AdminBillingPage />} />
                <Route path="billing" element={<Navigate to="/admin/pos" replace />} />
                <Route
                  path="customers"
                  element={
                    <RequireAdminRole>
                      <AdminCustomersPage />
                    </RequireAdminRole>
                  }
                />
                <Route
                  path="staff"
                  element={
                    <RequireAdminRole>
                      <AdminStaffPage />
                    </RequireAdminRole>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <RequireAdminRole>
                      <AdminReportsPage />
                    </RequireAdminRole>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <RequireAdminRole>
                      <AdminSettingsPage />
                    </RequireAdminRole>
                  }
                />
                <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
              </Route>

            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
