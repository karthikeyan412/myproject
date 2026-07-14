import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { ShieldCheck, ShieldAlert, BarChart3, AlertCircle, RefreshCcw } from 'lucide-react';
import api from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { AnalyticsSummary, Scan } from '../types';
import { Link } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const { data: analytics, isLoading: analyticsLoading, refetch: refetchAnalytics } = useQuery<AnalyticsSummary>({
    queryKey: ['analytics'],
    queryFn: async () => {
      const response = await api.get('/analytics');
      return response.data;
    },
  });

  const { data: recentScans, isLoading: scansLoading, refetch: refetchScans } = useQuery<Scan[]>({
    queryKey: ['recent-scans'],
    queryFn: async () => {
      const response = await api.get('/scans?limit=5');
      return response.data;
    },
  });

  const handleRefresh = () => {
    refetchAnalytics();
    refetchScans();
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 },
  };

  if (analyticsLoading || scansLoading) {
    return (
      <div className="flex-1 p-6 space-y-6 animate-pulse">
        <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Scans',
      value: analytics?.total_scans ?? 0,
      description: 'Historical scan volume analyzed',
      icon: <BarChart3 className="h-6 w-6 text-slate-500" />,
      style: 'text-slate-900 dark:text-white',
    },
    {
      title: 'Phishing Identified',
      value: analytics?.phishing_count ?? 0,
      description: 'Critical cyber threat vectors isolated',
      icon: <ShieldAlert className="h-6 w-6 text-red-500" />,
      style: 'text-red-600 dark:text-red-400',
    },
    {
      title: 'Suspicious Domains',
      value: analytics?.suspicious_count ?? 0,
      description: 'Under investigation/potential risk',
      icon: <AlertCircle className="h-6 w-6 text-amber-500" />,
      style: 'text-amber-600 dark:text-amber-400',
    },
    {
      title: 'Detection Accuracy',
      value: `${analytics?.accuracy_rate ?? 99.4}%`,
      description: 'Random Forest model confidence',
      icon: <ShieldCheck className="h-6 w-6 text-emerald-500" />,
      style: 'text-emerald-600 dark:text-emerald-400',
    },
  ];

  // Pie chart data compilation
  const pieData = [
    { name: 'Legitimate', value: analytics?.legitimate_count ?? 0, color: '#10b981' },
    { name: 'Suspicious', value: analytics?.suspicious_count ?? 0, color: '#f59e0b' },
    { name: 'Phishing', value: analytics?.phishing_count ?? 0, color: '#ef4444' },
  ];

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto">
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-outfit text-slate-900 dark:text-white">Security Cockpit</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Real-time explainable threat matrix feedback.</p>
        </div>
        <button
          onClick={handleRefresh}
          className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <RefreshCcw className="h-4 w-4" />
          <span>Sync Diagnostics</span>
        </button>
      </div>

      {/* Grid containing counter stats */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {statCards.map((card, i) => (
          <motion.div key={i} variants={itemVariants}>
            <Card hoverEffect>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.title}
                </span>
                {card.icon}
              </div>
              <div className="mt-4 flex flex-col">
                <span className={`text-3xl font-bold font-outfit ${card.style}`}>
                  {card.value}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  {card.description}
                </span>
              </div>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Visual Chart Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Threat Detections Trend</CardTitle>
            <CardDescription>7-day rolling timeline of analyzed domains</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.trends || []}>
                <defs>
                  <linearGradient id="colorLegit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPhish" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" className="dark:hidden" />
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" className="hidden dark:block" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Area type="monotone" dataKey="legitimate" stroke="#10b981" fillOpacity={1} fill="url(#colorLegit)" strokeWidth={2} name="Legitimate" />
                <Area type="monotone" dataKey="phishing" stroke="#ef4444" fillOpacity={1} fill="url(#colorPhish)" strokeWidth={2} name="Phishing" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Breakdown Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Threat Profile Breakdown</CardTitle>
            <CardDescription>Percentual threat category distributions</CardDescription>
          </CardHeader>
          <CardContent className="h-80 flex flex-col justify-between">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Custom Legends */}
            <div className="flex items-center justify-around text-xs font-semibold px-4 pb-2">
              {pieData.map((d, i) => (
                <div key={i} className="flex items-center space-x-1.5">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-slate-600 dark:text-slate-400">{d.name} ({d.value})</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Scans list */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Network Scans</CardTitle>
          <CardDescription>Latest profiles calculated by the Explainable AI pipeline</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                  <th className="pb-3">URL</th>
                  <th className="pb-3">Threat level</th>
                  <th className="pb-3">Risk Rating</th>
                  <th className="pb-3">Timestamp</th>
                  <th className="pb-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {recentScans && recentScans.length > 0 ? (
                  recentScans.map((scan) => {
                    const statusColors = {
                      LEGITIMATE: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                      SUSPICIOUS: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                      PHISHING: 'bg-red-500/10 text-red-600 dark:text-red-400',
                      PENDING: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
                      PROCESSING: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                      FAILED: 'bg-slate-700/10 text-slate-400 dark:text-slate-300',
                    };

                    const label = scan.status === 'COMPLETED'
                      ? (scan.risk_score > 0.7 ? 'PHISHING' : (scan.risk_score > 0.35 ? 'SUSPICIOUS' : 'LEGITIMATE'))
                      : scan.status;

                    return (
                      <tr key={scan.id} className="text-slate-800 dark:text-slate-200 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                        <td className="py-3.5 font-medium max-w-xs truncate">{scan.url}</td>
                        <td className="py-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColors[label]}`}>
                            {label}
                          </span>
                        </td>
                        <td className="py-3.5 font-bold">{intToRisk(scan.risk_score)}/100</td>
                        <td className="py-3.5 text-slate-400">{new Date(scan.created_at).toLocaleDateString()}</td>
                        <td className="py-3.5 text-right">
                          <Link
                            to={`/scan/${scan.id}`}
                            className="text-xs font-semibold px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                          >
                            Review Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No URL scans processed under this account.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const intToRisk = (score: number) => Math.round(score * 100);

export default Dashboard;
