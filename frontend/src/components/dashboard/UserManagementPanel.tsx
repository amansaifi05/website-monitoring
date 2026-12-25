import { useEffect, useState } from 'react';
import { Plus, Trash2, Mail, Copy, Check, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listUsers, inviteUser, deleteUser } from '@/services/websiteApi';
import type { User, UserRole } from '@/types/monitor';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function UserManagementPanel() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Invite form states
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('EMPLOYEE');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [inviteDeliveryError, setInviteDeliveryError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Delete states
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteError(null);
    try {
      const response = await inviteUser({ email: inviteEmail, role: inviteRole });
      setGeneratedLink(response.invite_link);
      setInviteDeliveryError(response.email_sent ? null : response.email_error || 'The invitation was created, but the email was not delivered.');
      setInviteEmail('');
      setInviteRole('EMPLOYEE');
      fetchUsers();
    } catch (err: any) {
      setInviteError(err.message || 'Failed to send invitation.');
    } finally {
      setInviting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteUser(deleteId);
      setDeleteId(null);
      fetchUsers();
    } catch (err: any) {
      alert(err.message || 'Failed to delete user.');
    } finally {
      setDeleting(false);
    }
  };

  const copyToClipboard = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="liquid-glass rounded-md p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">User Administration</h2>
          <p className="mt-1 text-sm text-muted-foreground">Manage organizational access, roles, and pending invitations.</p>
        </div>
        <Button onClick={() => { setGeneratedLink(null); setInviteError(null); setInviteDeliveryError(null); setInviteOpen(true); }} className="sm:self-start">
          <Plus className="size-4 mr-2" />
          Invite User
        </Button>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-md border border-border/50 bg-card/20">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="border-b border-border/70 text-xs uppercase text-muted-foreground bg-card/30">
            <tr>
              <th className="px-4 py-3">Email Address</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created At</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <tr key={index} className="border-b border-border/30 last:border-0">
                  <td className="px-4 py-4" colSpan={5}>
                    <div className="h-5 animate-pulse rounded-md bg-muted/50" />
                  </td>
                </tr>
              ))
            ) : users.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-muted-foreground" colSpan={5}>
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="border-b border-border/30 last:border-0 hover:bg-card/10">
                  <td className="px-4 py-4 font-medium">{u.email}</td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border border-border/70 bg-card/50">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold border ${
                        u.status === 'ACTIVE'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : u.status === 'INVITED'
                            ? 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400'
                            : 'bg-zinc-500/10 border-zinc-500/20 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <span className={`size-1.5 rounded-full ${u.status === 'ACTIVE' ? 'bg-emerald-500' : u.status === 'INVITED' ? 'bg-blue-500' : 'bg-zinc-500'}`} />
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-muted-foreground text-xs">
                    {new Date(u.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Button
                      disabled={loading}
                      onClick={() => setDeleteId(u.id)}
                      size="icon-sm"
                      variant="ghost"
                      type="button"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="liquid-glass max-w-md">
          {generatedLink ? (
            <div className="relative z-10 space-y-4">
              <DialogHeader>
                <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="size-6" />
                </div>
                <DialogTitle className="text-center">{inviteDeliveryError ? 'Invitation Created' : 'Invitation Sent!'}</DialogTitle>
              </DialogHeader>
              {inviteDeliveryError ? (
                <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  {inviteDeliveryError}
                </p>
              ) : (
                <p className="text-sm text-center text-muted-foreground">
                  The invitation email has been sent. The link below is available as a backup.
                </p>
              )}
              <div className="relative flex items-center bg-black/40 border border-border/70 rounded-lg p-2 gap-2 mt-2">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  className="flex-1 bg-transparent text-xs text-white outline-none pl-2 select-all"
                />
                <Button onClick={copyToClipboard} size="icon-sm" className="shrink-0 bg-primary">
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                </Button>
              </div>
              <DialogFooter className="sm:justify-center pt-2">
                <Button onClick={() => setInviteOpen(false)} className="w-full">
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleInviteSubmit} className="relative z-10 space-y-4">
              <DialogHeader>
                <DialogTitle>Invite New User</DialogTitle>
              </DialogHeader>

              {inviteError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                  {inviteError}
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      required
                      placeholder="user@company.com"
                      className="pl-10"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">Role Permission</Label>
                  <Select
                    onValueChange={(val) => setInviteRole(val as any)}
                    value={inviteRole}
                  >
                    <SelectTrigger id="role" className="w-full">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="MANAGER">Manager</SelectItem>
                      <SelectItem value="EMPLOYEE">Employee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button onClick={() => setInviteOpen(false)} type="button" variant="outline">
                  Cancel
                </Button>
                <Button disabled={inviting} type="submit">
                  {inviting ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                  Send Invite
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="liquid-glass">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User Account</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this user? They will lose access to the portal immediately. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
              onClick={handleDeleteConfirm}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
