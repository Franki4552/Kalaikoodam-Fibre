import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  InputAdornment,
  Step,
  StepLabel,
  Stepper,
  TextField,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('francis641402@gmail.com');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      setInfo(res.data.message);
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetWithOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { email, otp, newPassword },
      });
      setInfo(res.message);
      setStep(2);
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
            <h1 className="text-lg font-bold">Admin Password Recovery</h1>
            <p className="text-xs text-teal-100">Kalaikoodam Fibre · OTP & Reset Link</p>
          </div>
        </Box>

        <CardContent className="p-6 space-y-4">
          <Stepper activeStep={step} alternativeLabel>
            <Step><StepLabel>Request OTP</StepLabel></Step>
            <Step><StepLabel>Verify & Reset</StepLabel></Step>
            <Step><StepLabel>Completed</StepLabel></Step>
          </Stepper>

          {error && <Alert severity="error">{error}</Alert>}
          {info && <Alert severity="info">{info}</Alert>}

          {step === 0 && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <TextField
                fullWidth
                type="email"
                label="Admin Recovery Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                helperText="An OTP code and Password Reset Link will be sent to the registered Admin email."
              />
              <Button type="submit" variant="contained" fullWidth disabled={busy}>
                {busy ? 'Sending OTP & Reset Link...' : 'Send OTP & Reset Link'}
              </Button>
            </form>
          )}

          {step === 1 && (
            <form onSubmit={handleResetWithOtp} className="space-y-4">
              <TextField
                fullWidth
                label="6-Digit Verification OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                required
              />
              <TextField
                fullWidth
                label="New Admin Password"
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
              <div className="flex gap-2">
                <Button variant="outlined" onClick={() => setStep(0)} fullWidth>
                  Resend OTP
                </Button>
                <Button type="submit" variant="contained" disabled={busy} fullWidth>
                  {busy ? 'Resetting...' : 'Reset Password'}
                </Button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-3 text-center">
              <Alert severity="success">Admin password reset completed!</Alert>
              <Button variant="contained" fullWidth onClick={() => navigate('/login')}>
                Return to Login
              </Button>
            </div>
          )}

          <div className="pt-2 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0A5D5D] dark:text-[#FFB703] hover:underline"
            >
              <ArrowBackIcon fontSize="small" />
              Back to Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
