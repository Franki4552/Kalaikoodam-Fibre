import React, { useState } from 'react';
import {
  AppBar,
  Badge,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import CategoryIcon from '@mui/icons-material/Category';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import HistoryIcon from '@mui/icons-material/History';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import KeyIcon from '@mui/icons-material/Key';
import LogoutIcon from '@mui/icons-material/Logout';
import { useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';

const ADMIN_NAV = [
  { label: 'Seller Dashboard', path: '/admin/dashboard', icon: <DashboardIcon /> },
  { label: 'Products', path: '/admin/products', icon: <Inventory2Icon /> },
  { label: 'Categories', path: '/admin/categories', icon: <CategoryIcon /> },
  { label: 'Stock & Inventory', path: '/admin/inventory', icon: <WarehouseIcon /> },
  { label: 'Sales & Orders', path: '/admin/orders', icon: <ReceiptLongIcon /> },
  { label: 'Reports & Export', path: '/admin/reports', icon: <AssessmentIcon /> },
  { label: 'User Credentials', path: '/admin/users', icon: <ManageAccountsIcon /> },
  { label: 'Cloud & Future ERP', path: '/admin/roadmap', icon: <RocketLaunchIcon /> },
];

const USER_NAV = [
  { label: 'Browse Products', path: '/shop', icon: <StorefrontIcon /> },
  { label: 'Shopping Cart', path: '/cart', icon: <ShoppingCartIcon /> },
  { label: 'My Orders & Invoices', path: '/orders', icon: <HistoryIcon /> },
];

export default function LayoutShell({ children }) {
  const { user, isAdmin, isUser, logout } = useAuth();
  const { mode, toggleTheme } = useThemeMode();
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState(null);

  const navItems = isAdmin ? ADMIN_NAV : USER_NAV;

  const handleNavigate = (path) => {
    navigate(path);
    setMobileDrawerOpen(false);
  };

  const handleLogout = async () => {
    setAccountAnchor(null);
    await logout();
    navigate('/login');
  };

  const drawerContent = (
    <Box className="h-full flex flex-col bg-white dark:bg-[#101C1F]">
      <Box className="px-4 py-4 bg-[#0A5D5D] text-white">
        <BrandLogo
          size={38}
          lightText
          subtitle={isAdmin ? 'Admin Seller Console' : 'Customer Storefront'}
        />
      </Box>
      <List className="flex-1 px-2 py-3 space-y-1">
        {navItems.map((item) => {
          const active =
            location.pathname === item.path ||
            (item.path === '/shop' && location.pathname.startsWith('/shop/'));
          return (
            <ListItemButton
              key={item.path}
              selected={active}
              onClick={() => handleNavigate(item.path)}
              sx={{
                borderRadius: 2.5,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'rgba(10, 93, 93, 0.14)',
                  color: mode === 'dark' ? '#FFB703' : '#0A5D5D',
                  fontWeight: 700,
                  '& .MuiListItemIcon-root': {
                    color: mode === 'dark' ? '#FFB703' : '#0A5D5D',
                  },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                {item.path === '/cart' ? (
                  <Badge badgeContent={cart.summary.totalQuantity} color="warning">
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 700 : 500 }}
              />
            </ListItemButton>
          );
        })}
      </List>
      <Divider />
      <Box className="p-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="font-semibold text-slate-700 dark:text-slate-200">
          Signed in as {user?.username}
        </div>
        <div>Role: {user?.role}</div>
      </Box>
    </Box>
  );

  return (
    <Box className="min-h-screen flex flex-col bg-[#F8F9FA] dark:bg-[#0B1416]">
      <AppBar
        position="sticky"
        elevation={1}
        sx={{
          bgcolor: '#0A5D5D',
          borderBottom: '2px solid rgba(255, 183, 3, 0.35)',
        }}
        className="safe-top"
      >
        <Toolbar className="flex justify-between gap-2 px-3 sm:px-5">
          <div className="flex items-center gap-2">
            {(!isDesktop || isAdmin) && (
              <IconButton
                color="inherit"
                edge="start"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation menu"
                sx={{ display: isDesktop && isAdmin ? 'none' : 'inline-flex' }}
              >
                <MenuIcon />
              </IconButton>
            )}
            <button
              type="button"
              onClick={() => handleNavigate(isAdmin ? '/admin/dashboard' : '/shop')}
              className="text-left focus:outline-none"
            >
              <BrandLogo
                size={36}
                lightText
                subtitle={isAdmin ? 'Admin Seller Hub' : 'Official Store'}
              />
            </button>
          </div>

          {/* Desktop Quick Nav for USER storefront */}
          {isDesktop && isUser && (
            <div className="flex items-center gap-1">
              {USER_NAV.map((item) => {
                const active =
                  location.pathname === item.path ||
                  (item.path === '/shop' && location.pathname.startsWith('/shop/'));
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavigate(item.path)}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#FFB703] text-slate-900 font-semibold shadow-sm'
                        : 'text-white/90 hover:bg-white/10'
                    }`}
                  >
                    {item.path === '/cart' ? (
                      <Badge badgeContent={cart.summary.totalQuantity} color="warning">
                        <ShoppingCartIcon fontSize="small" />
                      </Badge>
                    ) : null}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-1 sm:gap-2">
            <Chip
              size="small"
              label={user?.role}
              sx={{
                bgcolor: isAdmin ? '#FFB703' : 'rgba(255,255,255,0.16)',
                color: isAdmin ? '#0F172A' : '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.7rem',
              }}
              className="hidden sm:inline-flex"
            />

            {isUser && !isDesktop && (
              <IconButton color="inherit" onClick={() => handleNavigate('/cart')} aria-label="Cart">
                <Badge badgeContent={cart.summary.totalQuantity} color="warning">
                  <ShoppingCartIcon />
                </Badge>
              </IconButton>
            )}

            <Tooltip title={mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
              <IconButton color="inherit" onClick={toggleTheme} aria-label="Toggle theme">
                {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
              </IconButton>
            </Tooltip>

            <Tooltip title="Account & Security">
              <IconButton
                color="inherit"
                onClick={(e) => setAccountAnchor(e.currentTarget)}
                aria-label="Account menu"
              >
                <AccountCircleIcon />
              </IconButton>
            </Tooltip>
          </div>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={accountAnchor}
        open={Boolean(accountAnchor)}
        onClose={() => setAccountAnchor(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box className="px-4 py-2">
          <div className="font-bold text-sm">{user?.username}</div>
          <div className="text-xs text-slate-500">{user?.role} Account</div>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAccountAnchor(null);
            navigate('/change-password');
          }}
        >
          <ListItemIcon>
            <KeyIcon fontSize="small" />
          </ListItemIcon>
          Change Password
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" color="error" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>

      <div className="flex flex-1">
        {/* Permanent Desktop Sidebar for Admin */}
        {isDesktop && isAdmin && (
          <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101C1F]">
            {drawerContent}
          </aside>
        )}

        {/* Mobile / Tablet Drawer */}
        <Drawer
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          PaperProps={{ sx: { width: 272 } }}
        >
          {drawerContent}
        </Drawer>

        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6 pb-20 md:pb-8">{children}</main>
      </div>

      {/* Mobile Bottom Nav Bar for Customer Storefront */}
      {!isDesktop && isUser && (
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-[#101C1F] border-t border-slate-200 dark:border-slate-800 flex justify-around py-1.5 safe-bottom shadow-lg">
          {USER_NAV.map((item) => {
            const active =
              location.pathname === item.path ||
              (item.path === '/shop' && location.pathname.startsWith('/shop/'));
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavigate(item.path)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
                  active ? 'text-[#0A5D5D] dark:text-[#FFB703] font-bold' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.path === '/cart' ? (
                  <Badge badgeContent={cart.summary.totalQuantity} color="warning">
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
                <span>{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </nav>
      )}
    </Box>
  );
}
