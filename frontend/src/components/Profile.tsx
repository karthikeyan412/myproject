import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import api from '../services/api';
import { User, Shield, Bell, Key } from 'lucide-react';

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must contain at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
});

const passwordSchema = z.object({
  old_password: z.string().min(1, 'Old password is required'),
  new_password: z.string().min(6, 'New password must contain at least 6 characters'),
});

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export const Profile: React.FC = () => {
  const { user, refetchUser } = useAuth();
  const toast = useToast();

  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profErrors, isSubmitting: profSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      email: user?.email || '',
    },
  });

  const {
    register: regPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passErrors, isSubmitting: passSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onUpdateProfile = async (values: ProfileForm) => {
    try {
      await api.patch('/auth/me', values);
      await refetchUser();
      toast.success('Profile details updated successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update profile.');
    }
  };

  const onChangePassword = async (values: PasswordForm) => {
    try {
      await api.post('/auth/change-password', values);
      resetPassword();
      toast.success('Account password updated successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Incorrect password verification.');
    }
  };

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto">
      <div>
        <h1 className="text-3xl font-bold font-outfit text-slate-900 dark:text-white">Account Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Configure security preferences and profile profiles.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center space-x-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <User className="h-5 w-5 text-slate-500" />
              <div>
                <CardTitle>Profile Details</CardTitle>
                <CardDescription>Update your personal information</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    placeholder="e.g. John Doe"
                    error={profErrors.full_name?.message}
                    {...regProfile('full_name')}
                  />
                  <Input
                    label="Email Address"
                    placeholder="e.g. john@company.com"
                    error={profErrors.email?.message}
                    {...regProfile('email')}
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" loading={profSubmitting}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Password Card */}
          <Card>
            <CardHeader className="flex flex-row items-center space-x-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Key className="h-5 w-5 text-slate-500" />
              <div>
                <CardTitle>Update Password</CardTitle>
                <CardDescription>Configure strong cryptographic login credentials</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handlePasswordSubmit(onChangePassword)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    type="password"
                    label="Current Password"
                    placeholder="••••••••"
                    error={passErrors.old_password?.message}
                    {...regPassword('old_password')}
                  />
                  <Input
                    type="password"
                    label="New Secure Password"
                    placeholder="••••••••"
                    error={passErrors.new_password?.message}
                    {...regPassword('new_password')}
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <Button type="submit" loading={passSubmitting}>
                    Update Password
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Notifications and Badges card */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center space-x-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Bell className="h-5 w-5 text-slate-500" />
              <div>
                <CardTitle>Notifications Settings</CardTitle>
                <CardDescription>Manage real-time security alerts</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="email_alerts"
                  defaultChecked
                  className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 focus:ring-slate-900/50"
                />
                <label htmlFor="email_alerts" className="flex flex-col text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Email Threat Alerts</span>
                  <span className="text-xs text-slate-400">Receive warnings immediately when Phishing is identified.</span>
                </label>
              </div>

              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="weekly_reports"
                  defaultChecked
                  className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 focus:ring-slate-900/50"
                />
                <label htmlFor="weekly_reports" className="flex flex-col text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Weekly Security Summary</span>
                  <span className="text-xs text-slate-400">Receive weekly PDF aggregate scan profiles.</span>
                </label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center space-x-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Shield className="h-5 w-5 text-slate-500" />
              <div>
                <CardTitle>API Access Token</CardTitle>
                <CardDescription>Connect browser extensions to scanner</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <span className="text-xs text-slate-400 block">
                Your browser extension authentication key is generated dynamically from your session token.
              </span>
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl font-mono text-xs text-slate-600 dark:text-slate-400 select-all border border-slate-200/50 dark:border-slate-800/50 break-all">
                {localStorage.getItem('access_token')?.slice(0, 40)}...
              </div>
              <Button variant="outline" className="w-full text-xs" onClick={() => toast.info('API token copied to clipboard!')}>
                Copy Extension Credentials
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default Profile;
