import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Home,
  ShoppingBag,
  Heart,
  Package,
  User,
  LogOut,
  Settings,
  Store,
  Truck,
  Laptop,
  Shirt,
  Tag,
  Sparkles,
  Sparkle,
  Home as HomeIcon,
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContextValue';
import './MobileMenu.css';

const NAV = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/products', icon: ShoppingBag, label: 'Shop' },
  { to: '/products?filter=deals', icon: Tag, label: 'Deals' },
  { to: '/products?filter=new', icon: Sparkles, label: 'New Arrivals' },
  { to: '/products?filter=brands', icon: Store, label: 'Brands' },
  { to: '/products?filter=inspiration', icon: Sparkle, label: 'Inspiration' },
  { to: '/track-order', icon: Truck, label: 'Track Order', highlight: true },
  { to: '/category/electronics', icon: Laptop, label: 'Electronics' },
  { to: '/category/fashion', icon: Shirt, label: 'Fashion' },
  { to: '/category/home', icon: HomeIcon, label: 'Home & Living' },
  { to: '/category/beauty', icon: Sparkle, label: 'Beauty & Wellness' },
  { to: '/my-orders', icon: Package, label: 'My Orders' },
  { to: '/wishlist', icon: Heart, label: 'Wishlist' },
  { to: '/account/profile', icon: User, label: 'Profile' },
];

const MobileMenu = ({ onClose }) => {
  const { user, isAuthenticated, isAdmin, isVendor, isDelivery, logout } = useContext(AuthContext);
  const isVendorApproved = Boolean(isVendor && (user?.role === 'admin' || user?.vendorStatus === 'approved'));
  const isDeliveryApproved = Boolean(isDelivery && (user?.role === 'admin' || user?.deliveryStatus === 'approved'));
  const navigate = useNavigate();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const handleLogout = () => {
    logout();
    onClose();
    navigate('/');
  };

  const handleItemClick = (to) => {
    onClose();
    if ((to === '/my-orders' || to === '/account/profile') && !isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(to)}`);
    } else {
      navigate(to);
    }
  };

  return (
    <div className="mobile-menu-overlay animate-fadeIn" onClick={onClose}>
      <div className="mobile-menu animate-slideRight" onClick={(e) => e.stopPropagation()}>
        <div className="mobile-menu-header">
          <div className="logo-icon">S</div>
          <span className="mobile-logo-text">StunnerYsl</span>
          <button className="mobile-close" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        {isAuthenticated && (
          <div className="mobile-user-info">
            <div className="mobile-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
            <div>
              <p className="mobile-user-name">{user?.name}</p>
              <p className="mobile-user-email">{user?.email}</p>
            </div>
          </div>
        )}

        <nav className="mobile-nav">
          {NAV.map(({ to, icon, label, highlight }) => (
            <button
              key={to}
              type="button"
              className={`mobile-nav-item ${highlight ? 'orders-highlight' : ''}`}
              style={{
                background: 'transparent',
                border: 'none',
                width: '100%',
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
              onClick={() => handleItemClick(to)}
            >
              {React.createElement(icon, { size: 20 })}
              <span>{label}</span>
            </button>
          ))}

          {isAdmin && (
            <button
              type="button"
              className="mobile-nav-item admin"
              style={{
                background: 'transparent',
                border: 'none',
                width: '100%',
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
              onClick={() => {
                onClose();
                navigate('/admin/dashboard');
              }}
            >
              <Settings size={20} />
              <span>Admin Panel</span>
            </button>
          )}

          <button
            type="button"
            className="mobile-nav-item"
            style={{
              background: 'rgba(6, 59, 44, 0.06)',
              border: 'none',
              width: '100%',
              textAlign: 'left',
              cursor: 'pointer',
              fontFamily: 'inherit',
              color: '#063b2c',
              fontWeight: 600,
            }}
            onClick={() => {
              onClose();
              if (isVendorApproved) {
                navigate('/vendor/dashboard');
              } else {
                navigate('/vendor/login');
              }
            }}
          >
            <Store size={20} />
            <span>{isVendorApproved ? 'Seller Central' : 'Become a Seller'}</span>
          </button>

          <button
            type="button"
            className="mobile-nav-item"
            style={{
              background: 'rgba(2, 132, 199, 0.08)',
              border: 'none',
              width: '100%',
              textAlign: 'left',
              cursor: 'pointer',
              fontFamily: 'inherit',
              color: '#0369a1',
              fontWeight: 600,
            }}
            onClick={() => {
              onClose();
              if (isDeliveryApproved) {
                navigate('/delivery/dashboard');
              } else {
                navigate('/delivery/login');
              }
            }}
          >
            <Truck size={20} />
            <span>{isDeliveryApproved ? 'Delivery Dashboard' : 'Delivery Partner'}</span>
          </button>
        </nav>

        <div className="mobile-menu-footer">
          {isAuthenticated ? (
            <button className="btn btn-danger btn-full" onClick={handleLogout}>
              <LogOut size={18} /> Logout
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
              >
                Login / Sign Up
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => {
                  onClose();
                  navigate('/register');
                }}
              >
                Register
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
