import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Activity,
  History,
  BrainCircuit,
  ShieldAlert,
  Server,
  Database,
  Cpu
} from 'lucide-react';
import api from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { User, AuditLog, SystemHealth } from '../types';

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'logs' | 'health' | 'ml'>('users');
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const response = await api.get('/admin/users');
      return response.data;
    },
    enabled: activeTab === 'users',
  });

  const { data: logs, isLoading: logsLoading } = useQuery<AuditLog[]>({
    queryKey: ['admin-logs'],
    queryFn: async () => {
      const response = await api.get('/admin/logs');
      return response.data;
    },
    enabled: activeTab === 'logs',
  });

  const { data: health, isLoading: healthLoading, refetch: refetchHealth } = useQuery<SystemHealth>({
    queryKey: ['admin-health'],
    queryFn: async () => {
      const response = await api.get('/admin/health');
      return response.data;
    },
    enabled: activeTab === 'health',
  });

  const toggleUserStatus = useMutation({
    mutationFn: async (userId: string) => {
      const response = await api.patch(`/admin/users/${userId}/toggle-status`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['admin-users'], (oldUsers: any) =>
        oldUsers?.map((u: any) => (u.id === data.id ? data : u))
      );
      toast.success(`User profile status updated successfully.`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to update user status.');
    },
  });

  const retrainModel = useMutation({
    mutationFn: async () => {
      const response = await api.post('/admin/model/train');
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(`Random Forest model retrained! Validation Accuracy: ${(data.accuracy * 100).toFixed(2)}%`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Retraining pipeline failed.');
    },
  });

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto">
      <div>
        <h1 className="text-3xl font-bold font-outfit text-slate-900 dark:text-white">SecOps Admin Portal</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">System administration and machine learning retraining panels.</p>
      </div>

      {/* Tab controls */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-6">
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'users'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Users Registry</span>
        </button>

        <button
          onClick={() => setActiveTab('logs')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'logs'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Audit Logs</span>
        </button>

        <button
          onClick={() => setActiveTab('health')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'health'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>System Health</span>
        </button>

        <button
          onClick={() => setActiveTab('ml')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'ml'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <BrainCircuit className="h-4 w-4" />
          <span>Machine Learning</span>
        </button>
      </div>

      {/* Tab panel contents */}
      <div className="mt-4">
        {activeTab === 'users' && (
          <Card>
            <CardHeader>
              <CardTitle>System Accounts</CardTitle>
              <CardDescription>Manage user registration profiles and active boundary rights</CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="py-10 text-center animate-pulse text-slate-400">Loading user registry...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                        <th className="pb-3">Name</th>
                        <th className="pb-3">Email Address</th>
                        <th className="pb-3">Verification</th>
                        <th className="pb-3">Role</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {users?.map((u) => (
                        <tr key={u.id} className="text-slate-800 dark:text-slate-200">
                          <td className="py-3 font-semibold">{u.full_name}</td>
                          <td className="py-3 font-mono">{u.email}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              u.is_verified ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-400'
                            }`}>
                              {u.is_verified ? 'Verified' : 'Pending'}
                            </span>
                          </td>
                          <td className="py-3 font-semibold">{u.is_admin ? 'Admin' : 'SecOps User'}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              u.is_active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                            }`}>
                              {u.is_active ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <Button
                              variant={u.is_active ? 'destructive' : 'primary'}
                              size="sm"
                              onClick={() => toggleUserStatus.mutate(u.id)}
                            >
                              {u.is_active ? 'Suspend' : 'Activate'}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'logs' && (
          <Card>
            <CardHeader>
              <CardTitle>System Audit Logs</CardTitle>
              <CardDescription>Security telemetry records monitoring admin and client actions</CardDescription>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="py-10 text-center animate-pulse text-slate-400">Loading audit registry...</div>
              ) : (
                <div className="overflow-x-auto h-96 overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold sticky top-0 bg-white dark:bg-slate-900 z-10">
                        <th className="pb-3">Timestamp</th>
                        <th className="pb-3">Security Action</th>
                        <th className="pb-3">Target Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {logs?.map((log) => (
                        <tr key={log.id} className="text-slate-700 dark:text-slate-300">
                          <td className="py-2.5 font-mono text-xs text-slate-400">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="py-2.5">
                            <span className="px-2 py-0.5 roundedbg-slate-100 dark:bg-slate-800 font-mono text-xs font-semibold">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-2.5 text-xs font-semibold">{log.details || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'health' && (
          <Card>
            <CardHeader>
              <CardTitle>Hardware & Services Diagnostic</CardTitle>
              <CardDescription>System metrics and container pipeline connections status</CardDescription>
            </CardHeader>
            <CardContent>
              {healthLoading ? (
                <div className="py-10 text-center animate-pulse text-slate-400">Querying hardware status...</div>
              ) : (
                <div className="space-y-6">
                  {/* Status Indicator Bar */}
                  <div className={`p-4 rounded-xl flex items-center justify-between border ${
                    health?.status === 'HEALTHY' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}>
                    <span className="text-sm font-semibold">System Diagnostics Status</span>
                    <span className="text-sm font-bold font-outfit uppercase tracking-wider">{health?.status}</span>
                  </div>

                  {/* Connectivities Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl flex items-center justify-between border border-slate-200/50 dark:border-slate-800/50">
                      <div className="flex items-center space-x-2.5">
                        <Database className="h-5 w-5 text-slate-400" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">PostgreSQL</span>
                      </div>
                      <span className={`h-2.5 w-2.5 rounded-full ${health?.db_connected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl flex items-center justify-between border border-slate-200/50 dark:border-slate-800/50">
                      <div className="flex items-center space-x-2.5">
                        <Server className="h-5 w-5 text-slate-400" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Redis Cache</span>
                      </div>
                      <span className={`h-2.5 w-2.5 rounded-full ${health?.redis_connected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl flex items-center justify-between border border-slate-200/50 dark:border-slate-800/50">
                      <div className="flex items-center space-x-2.5">
                        <Cpu className="h-5 w-5 text-slate-400" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Celery Workers</span>
                      </div>
                      <span className={`h-2.5 w-2.5 rounded-full ${health?.celery_active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    </div>
                  </div>

                  {/* Resource Gauges */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-400">
                        <span>CPU Utilization</span>
                        <span>{health?.cpu_percent}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-800 dark:bg-slate-200 rounded-full" style={{ width: `${health?.cpu_percent}%` }} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-400">
                        <span>RAM Utilization</span>
                        <span>{health?.memory_percent}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-800 dark:bg-slate-200 rounded-full" style={{ width: `${health?.memory_percent}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'ml' && (
          <Card>
            <CardHeader>
              <CardTitle>Machine Learning Operations (MLOps)</CardTitle>
              <CardDescription>Configure and trigger retraining pipelines for the Random Forest phishing classifier</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                <h4 className="font-bold text-indigo-500 text-sm flex items-center space-x-1.5">
                  <BrainCircuit className="h-4.5 w-4.5" />
                  <span>Random Forest Threat Model</span>
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  The model extracts 14 features from target URLs, querying domain ages from WHOIS registry timelines and resolving cryptographic SSL validation checks to compute risk probabilities.
                </p>
              </div>

              <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                <div className="space-y-0.5">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Re-Fit Classifier Boundary</span>
                  <span className="text-xs text-slate-400 block">Re-synthesizes core feature sets and evaluates validation F1 markers</span>
                </div>
                <Button
                  variant="primary"
                  loading={retrainModel.isPending}
                  onClick={() => retrainModel.mutate()}
                >
                  Train Model
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
export default AdminPanel;
