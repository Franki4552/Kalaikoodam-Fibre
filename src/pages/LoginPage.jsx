import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Tab,
  Tabs,
  TextField,
  Tooltip,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PersonIcon from '@mui/icons-material/Person';
import WifiIcon from '@mui/icons-material/Wifi';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { getConfiguredServerUrl, setConfiguredServerUrl } from '../api/client';

export default function LoginPage() {
  const { login, isAuthenticated, isAdmin } = useAuth();
  const { mode, toggleTheme } = useThemeMode();
  const navigate = useNavigate();

  const [role, setRole] = useState('USER');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Optional LAN Server URL modal (useful in Capacitor APK or separate client)
  const [serverDialogOpen, setServerDialogOpen] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(() => getConfiguredServerUrl());

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin/dashboard' : '/shop', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login({ username, password, role, rememberMe });
      navigate(loggedInUser.role === 'ADMIN' ? '/admin/dashboard' : '/shop', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveServerUrl = () => {
    setConfiguredServerUrl(serverUrlInput);
    setServerDialogOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-8 bg-gradient-to-br from-[#F8F9FA] via-teal-50/50 to-amber-50/40 dark:from-[#0B1416] dark:via-[#0E1E20] dark:to-[#141E22] relative">
      {/* Top right controls */}
      <div className="fixed top-4 right-4 flex items-center gap-2 safe-top">
        <Tooltip title="Configure LAN / Cloud Server URL">
          <IconButton
            onClick={() => setServerDialogOpen(true)}
            className="bg-white/90 dark:bg-slate-800/90 shadow-sm"
            size="small"
          >
            <WifiIcon fontSize="small" color="primary" />
          </IconButton>
        </Tooltip>
        <Tooltip title={mode === 'dark' ? 'Light Mode' : 'Dark Mode'}>
          <IconButton
            onClick={toggleTheme}
            className="bg-white/90 dark:bg-slate-800/90 shadow-sm"
            size="small"
          >
            {mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
      </div>

      <Card
        elevation={0}
        className="w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden bg-white dark:bg-[#111E22]"
      >
        {/* Brand Header */}
        <Box className="bg-gradient-to-r from-[#0A5D5D] to-[#064343] text-white px-6 py-6 text-center">
          <div className="flex justify-center mb-3">
            <img
              src="/logo.png"
              alt="Kalaikoodam Fibre Logo"
              className="w-16 h-16 rounded-2xl shadow-lg border-2 border-[#FFB703]/60 bg-[#0A5D5D]"
            />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Kalaikoodam <span className="text-[#FFB703]">Fibre</span>
          </h1>
          <p className="text-xs text-teal-100 mt-1">
            Ecommerce, Inventory & Sales Management Portal
          </p>
        </Box>

        <CardContent className="p-6 space-y-4">
          {/* Role Selector */}
          <div>
            <Tabs
              value={role}
              onChange={(_e, nextRole) => {
                setRole(nextRole);
                setError('');
              }}
              variant="fullWidth"
              sx={{
                bgcolor: mode === 'dark' ? 'rgba(255,255,255,0.04)' : '#F1F5F9',
                borderRadius: 2.5,
                p: 0.5,
                minHeight: 42,
                '& .MuiTabs-indicator': { display: 'none' },
                '& .MuiTab-root': {
                  minHeight: 38,
                  borderRadius: 2,
                  fontWeight: 600,
                  fontSize: '0.85rem',
                },
                '& .Mui-selected': {
                  bgcolor: '#0A5D5D',
                  color: '#FFFFFF !important',
                },
              }}
            >
              <Tab
                value="USER"
                icon={<PersonIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
                label="Customer (USER)"
              />
              <Tab
                value="ADMIN"
                icon={<AdminPanelSettingsIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
                label="Admin (ADMIN)"
              />
            </Tabs>
          </div>

          {error && <Alert severity="error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField
              fullWidth
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              autoComplete="username"
              required
            />

            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <div className="flex items-center justify-between text-sm">
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    color="primary"
                  />
                }
                label={<span className="text-xs sm:text-sm">Remember Me</span>}
              />

              <Link
                to="/forgot-password"
                className="text-xs sm:text-sm font-semibold text-[#0A5D5D] dark:text-[#FFB703] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={submitting}
              startIcon={<LockOpenIcon />}
              sx={{
                py: 1.35,
                bgcolor: '#0A5D5D',
                '&:hover': { bgcolor: '#074747' },
                fontWeight: 700,
              }}
            >
              {submitting ? 'Signing In...' : `Login as ${role}`}
            </Button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Secure Role-Based Authentication · LAN & Cloud Ready
          </div>
        </CardContent>
      </Card>

      {/* Server Connection Dialog for APK / Remote Client */}
      <Dialog open={serverDialogOpen} onClose={() => setServerDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>LAN / Cloud Server Address</DialogTitle>
        <DialogContent className="space-y-3 pt-2">
          <p className="text-xs text-slate-500">
            Leave blank when accessing directly via browser on the same host (e.g.,{' '}
            <code>http://192.168.1.10:3000</code>). For the Android APK, enter your PC&apos;s WiFi LAN URL or Cloud URL.
          </p>
          <TextField
            fullWidth
            size="small"
            label="Backend Server URL"
            placeholder="http://192.168.1.10:3000"
            value={serverUrlInput}
            onChange={(e) => setServerUrlInput(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setServerUrlInput(''); setConfiguredServerUrl(''); setServerDialogOpen(false); }}>
            Use Default
          </Button>
          <Button variant="contained" onClick={handleSaveServerUrl}>
            Save URL
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
