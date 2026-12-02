import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import PasswordIcon from '@mui/icons-material/Password';
import { apiRequest } from '../../api/client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create User
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', password: '', fullName: '', phone: '' });

  // Rename User
  const [renameTarget, setRenameTarget] = useState(null);
  const [nextUsername, setNextUsername] = useState('');

  // Reset User Password
  const [passTarget, setPassTarget] = useState(null);
  const [nextPassword, setNextPassword] = useState('');

  const loadData = async () => {
    try {
      const [uRes, aRes] = await Promise.all([
        apiRequest('/api/users'),
        apiRequest('/api/users/audit-logs?limit=40'),
      ]);
      setUsers(uRes.data);
      setAuditLogs(aRes.data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/api/users', { method: 'POST', body: newUser });
      setSuccess(`Created USER account "${newUser.username}".`);
      setCreateOpen(false);
      setNewUser({ username: '', password: '', fullName: '', phone: '' });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/users/${renameTarget.id}/username`, {
        method: 'PATCH',
        body: { username: nextUsername },
      });
      setSuccess(`Changed username to "${nextUsername}".`);
      setRenameTarget(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest(`/api/users/${passTarget.id}/password`, {
        method: 'PATCH',
        body: { newPassword: nextPassword },
      });
      setSuccess(res.message);
      setPassTarget(null);
      setNextPassword('');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">User Credentials & Security Logs</h1>
          <p className="text-sm text-slate-500">
            Manage customer USER usernames and passwords, and review system audit trails
          </p>
        </div>
        <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setCreateOpen(true)}>
          Add Customer User
        </Button>
      </div>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess('')}>{success}</Alert>}

      <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <h2 className="text-base font-bold mb-3">Registered Accounts</h2>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow className="bg-slate-50 dark:bg-slate-900">
                  <TableCell>Username</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell align="right">Credential Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell className="font-bold">{u.username}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={u.role}
                        color={u.role === 'ADMIN' ? 'warning' : 'primary'}
                      />
                    </TableCell>
                    <TableCell>{u.email || '-'}</TableCell>
                    <TableCell className="text-xs">
                      {new Date(u.created_at).toLocaleDateString('en-IN')}
                    </TableCell>
                    <TableCell align="right">
                      {u.role === 'USER' ? (
                        <div className="inline-flex gap-2">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<DriveFileRenameOutlineIcon />}
                            onClick={() => {
                              setRenameTarget(u);
                              setNextUsername(u.username);
                            }}
                          >
                            Change Username
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            startIcon={<PasswordIcon />}
                            onClick={() => {
                              setPassTarget(u);
                              setNextPassword('');
                            }}
                          >
                            Change Password
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Use Account Menu &rarr; Change Password</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <h2 className="text-base font-bold mb-3">Security & Activity Audit Logs</h2>
          <TableContainer className="max-h-80">
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Actor</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Entity</TableCell>
                  <TableCell>IP</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {auditLogs.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell className="text-xs">{new Date(log.created_at).toLocaleString('en-IN')}</TableCell>
                    <TableCell className="font-semibold text-xs">{log.username || '-'}</TableCell>
                    <TableCell className="text-xs">{log.role || '-'}</TableCell>
                    <TableCell>
                      <Chip size="small" label={log.action} variant="outlined" />
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                    </TableCell>
                    <TableCell className="text-xs">{log.ip_address || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Create User Modal */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleCreateUser}>
          <DialogTitle>Create New Customer Account (USER)</DialogTitle>
          <DialogContent className="space-y-3 pt-2">
            <TextField
              fullWidth
              required
              label="Username"
              value={newUser.username}
              onChange={(e) => setNewUser((s) => ({ ...s, username: e.target.value }))}
            />
            <TextField
              fullWidth
              required
              type="password"
              label="Initial Password"
              value={newUser.password}
              onChange={(e) => setNewUser((s) => ({ ...s, password: e.target.value }))}
            />
            <TextField
              fullWidth
              label="Full Name (Optional)"
              value={newUser.fullName}
              onChange={(e) => setNewUser((s) => ({ ...s, fullName: e.target.value }))}
            />
            <TextField
              fullWidth
              label="Phone (Optional)"
              value={newUser.phone}
              onChange={(e) => setNewUser((s) => ({ ...s, phone: e.target.value }))}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create User</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Change Username Modal */}
      <Dialog open={Boolean(renameTarget)} onClose={() => setRenameTarget(null)} fullWidth maxWidth="xs">
        <form onSubmit={handleRenameSubmit}>
          <DialogTitle>Change Username for &ldquo;{renameTarget?.username}&rdquo;</DialogTitle>
          <DialogContent className="pt-2">
            <TextField
              fullWidth
              required
              label="New Username"
              value={nextUsername}
              onChange={(e) => setNextUsername(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button type="submit" variant="contained">Save Username</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={Boolean(passTarget)} onClose={() => setPassTarget(null)} fullWidth maxWidth="xs">
        <form onSubmit={handlePasswordSubmit}>
          <DialogTitle>Change Password for &ldquo;{passTarget?.username}&rdquo;</DialogTitle>
          <DialogContent className="pt-2">
            <TextField
              fullWidth
              required
              type="password"
              label="New Password (min 6 chars)"
              value={nextPassword}
              onChange={(e) => setNextPassword(e.target.value)}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPassTarget(null)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Password</Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
