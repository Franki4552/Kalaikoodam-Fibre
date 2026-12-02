import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  InputAdornment,
  TextField,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const email = params.get('email') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Invalid or missing reset token in link.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { token, email, newPassword },
      });
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-[#F8F9FA] dark:bg-[#0B1416]">
      <Card className="w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <Box className="bg-[#0A5D5D] text-white px-6 py-5 flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="w-12 h-12 rounded-xl border border-[#FFB703]/50" />
          <div>
            <h1 className="text-lg font-bold">Reset Admin Password</h1>
            <p className="text-xs text-teal-100">{email || 'Kalaikoodam Fibre'}</p>
          </div>
        </Box>

        <CardContent className="p-6 space-y-4">
          {error && <Alert severity="error">{error}</Alert>}
          {success ? (
            <div className="space-y-4">
              <Alert severity="success">{success}</Alert>
              <Button variant="contained" fullWidth onClick={() => navigate('/login')}>
                Go to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <TextField
                fullWidth
                label="New Password"
                type={showPass ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPass((p) => !p)} edge="end">
                        {showPass ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                fullWidth
                label="Confirm New Password"
                type={showPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <Button type="submit" variant="contained" fullWidth disabled={busy}>
                {busy ? 'Updating...' : 'Set New Password'}
              </Button>
            </form>
          )}

          <div className="text-center">
            <Link to="/login" className="text-sm text-[#0A5D5D] dark:text-[#FFB703] font-semibold hover:underline">
              Back to Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
