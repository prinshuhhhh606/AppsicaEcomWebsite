import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Navbar from './Components/layout/navbar';
import Footer from './Components/layout/footer';
import AppRoutes from './routes/AppRoutes';
import { productService } from './services/productService';
import './App.css';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, search]);
  return null;
}

function Storefront() {
  const location = useLocation();
  const isVendorRoute = location.pathname.startsWith('/vendor');
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isDeliveryRoute = location.pathname.startsWith('/delivery');
  const isStandalone = isVendorRoute || isAdminRoute || isDeliveryRoute;

  useEffect(() => {
    document.documentElement.dataset.theme = 'store';
    // Warm up product cache in background for instant 0s loading
    productService.preloadAll();
  }, []);

  return (
    <div className={isAdminRoute ? 'admin-shell' : isVendorRoute ? 'vendor-shell' : isDeliveryRoute ? 'delivery-shell' : 'app-shell'}>
      {!isStandalone && <Navbar />}
      <main className={isAdminRoute ? 'admin-main' : isVendorRoute ? 'vendor-main' : isDeliveryRoute ? 'delivery-main' : 'app-main'}>
        <AppRoutes />
      </main>
      {!isStandalone && <Footer />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <NotificationProvider>
              <Storefront />
            </NotificationProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;