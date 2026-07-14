import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import {
  FileText,
  Star,
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Globe,
  Lock,
  Eye,
  Activity
} from 'lucide-react';
import api from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { ScanDetail } from '../types';

export const PredictionResults: React.FC = () => {
  const { scanId } = useParams<{ scanId: string }>();
  const [activeTab, setActiveTab] = useState<'xai' | 'whois' | 'ssl' | 'screenshot'>('xai');
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: scan, isLoading, error } = useQuery<ScanDetail>({
    queryKey: ['scan', scanId],
    queryFn: async () => {
      const response = await api.get(`/scans/${scanId}`);
      return response.data;
    },
  });

  const toggleFavorite = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/scans/${scanId}/favorite`);
      return response.data;
    },
    onSuccess: (updatedScan) => {
      queryClient.setQueryData(['scan', scanId], (oldData: any) => ({
        ...oldData,
        is_favorite: updatedScan.is_favorite,
      }));
      toast.success(updatedScan.is_favorite ? 'Added to favorites!' : 'Removed from favorites.');
    },
  });

  if (isLoading) {
    return (
      <div className="flex-1 p-6 space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-4 gap-4 h-12 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="flex-1 p-6 flex flex-col justify-center items-center text-center space-y-4">
        <AlertTriangle className="h-12 w-12 text-red-500 animate-bounce" />
        <h2 className="text-xl font-bold font-outfit text-slate-900 dark:text-white">Scan Record Missing</h2>
        <p className="text-slate-500 dark:text-slate-400 max-w-sm">
          We were unable to locate this threat validation file. It may have been deleted or access is restricted.
        </p>
        <Link to="/scan">
          <Button variant="primary">Return to Scanner</Button>
        </Link>
      </div>
    );
  }

  const classification = scan.prediction?.classification || 'PENDING';
  const score = Math.round(scan.risk_score * 100);

  // Status mapping UI elements
  const config = {
    LEGITIMATE: {
      color: '#10b981',
      bgLight: 'bg-emerald-500/10',
      border: 'border-emerald-500/30',
      text: 'text-emerald-600 dark:text-emerald-400',
      icon: <ShieldCheck className="h-8 w-8 text-emerald-500" />,
      badge: '🛡️ SECURE TRUST',
      desc: 'This site passes all primary security profiles and shows no signs of brand impersonation.',
    },
    SUSPICIOUS: {
      color: '#f59e0b',
      bgLight: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      text: 'text-amber-600 dark:text-amber-400',
      icon: <AlertTriangle className="h-8 w-8 text-amber-500" />,
      badge: '⚠️ CAUTION REQUIRED',
      desc: 'This URL has failed secondary certificates validation or contains structural anomalies.',
    },
    PHISHING: {
      color: '#ef4444',
      bgLight: 'bg-red-500/10',
      border: 'border-red-500/30',
      text: 'text-red-600 dark:text-red-400',
      icon: <ShieldAlert className="h-8 w-8 text-red-500 animate-pulse" />,
      badge: '🚨 HIGH-RISK DETECTED',
      desc: 'Critical lookalike domains or brand spoofing indicators identified. DO NOT input passwords.',
    },
    PENDING: {
      color: '#64748b',
      bgLight: 'bg-slate-500/10',
      border: 'border-slate-500/30',
      text: 'text-slate-600',
      icon: <Activity className="h-8 w-8 text-slate-500" />,
      badge: 'PROCESSING',
      desc: 'Diagnostic scans active in queue.',
    },
  }[classification];

  // Feature weights data compilation
  const chartData = scan.prediction
    ? Object.entries(scan.prediction.feature_importances)
        .map(([name, val]) => ({
          name: name.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
          weight: Math.round(val * 1000) / 10,
        }))
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 6)
    : [];

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto">
      {/* Upper Navigation Row */}
      <div className="flex items-center justify-between">
        <Link
          to="/history"
          className="flex items-center space-x-2 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Scan Registry</span>
        </Link>

        <div className="flex space-x-3">
          <Button
            variant="outline"
            onClick={() => toggleFavorite.mutate()}
            className="flex items-center space-x-1.5"
          >
            <Star
              className={`h-4 w-4 ${scan.is_favorite ? 'fill-yellow-500 text-yellow-500' : 'text-slate-400'}`}
            />
            <span>{scan.is_favorite ? 'Starred' : 'Star Scan'}</span>
          </Button>

          <a href={`/api/scans/${scan.id}/export/pdf`} download>
            <Button variant="secondary" className="flex items-center space-x-1.5">
              <FileText className="h-4 w-4" />
              <span>Export PDF Report</span>
            </Button>
          </a>
        </div>
      </div>

      {/* Primary Overview Threat Banner */}
      <Card className={`border-2 ${config.border} ${config.bgLight}`}>
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-md flex-shrink-0">
              {config.icon}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2.5">
                <span className={`text-xs font-black px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 shadow-sm border ${config.border} ${config.text}`}>
                  {config.badge}
                </span>
                <span className="text-xs text-slate-400 font-medium">Risk Score: {score}/100</span>
              </div>
              <h2 className="text-2xl font-bold font-outfit text-slate-900 dark:text-white">
                {scan.url}
              </h2>
              <p className="text-slate-600 dark:text-slate-300 text-sm max-w-xl">
                {scan.prediction?.explanation || config.desc}
              </p>
            </div>
          </div>

          {/* Risk Meter Visual gauge */}
          <div className="flex flex-col items-center justify-center p-4 bg-white dark:bg-slate-900/60 rounded-2xl shadow-md border border-slate-200/50 dark:border-slate-800/50 min-w-[160px]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Risk Gauge</span>
            <div className="relative flex items-center justify-center h-20 w-20">
              {/* Dynamic circular background border */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  style={{ strokeDasharray: `${score}, 100` }}
                  className="transition-all duration-1000 ease-out"
                  strokeWidth="3.5"
                  stroke={config.color}
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-black font-outfit text-slate-900 dark:text-white">{score}%</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Tab controls */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-6">
        <button
          onClick={() => setActiveTab('xai')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'xai'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>Explainability Factors</span>
        </button>

        <button
          onClick={() => setActiveTab('whois')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'whois'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>Domain Registry</span>
        </button>

        <button
          onClick={() => setActiveTab('ssl')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'ssl'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>SSL Certificate</span>
        </button>

        <button
          onClick={() => setActiveTab('screenshot')}
          className={`pb-3 text-sm font-semibold flex items-center space-x-2 border-b-2 transition-all duration-300 ${
            activeTab === 'screenshot'
              ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-white'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>Visual Preview</span>
        </button>
      </div>

      {/* Tab Panel contents */}
      <div className="mt-4">
        {activeTab === 'xai' && (
          <Card>
            <CardHeader>
              <CardTitle>Decision Vectors Significance</CardTitle>
              <CardDescription>
                Significance contribution weight computed by the Random Forest model (XAI)
              </CardDescription>
            </CardHeader>
            <CardContent className="h-96">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 50, right: 30 }}>
                    <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} unit="%" />
                    <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} width={150} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="weight" fill="#1e293b" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.weight > 12 && classification === 'PHISHING' ? '#ef4444' : '#64748b'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  Decision explanation vectors unavailable.
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'whois' && (
          <Card>
            <CardHeader>
              <CardTitle>Registrar Registration Profile</CardTitle>
              <CardDescription>Domain ownership and creation metrics retrieved from WHOIS</CardDescription>
            </CardHeader>
            <CardContent>
              {scan.domain_intelligence ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Registrar</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold">
                        {scan.domain_intelligence.registrar || 'Unknown'}
                      </span>
                    </div>

                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Domain Age</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold">
                        {scan.domain_intelligence.domain_age_days !== -1
                          ? `${scan.domain_intelligence.domain_age_days} Days`
                          : 'Unknown Age'}
                      </span>
                    </div>

                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Registry Country</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold">
                        {scan.domain_intelligence.country || 'N/A'}
                      </span>
                    </div>

                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Registry Expiry</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold">
                        {scan.domain_intelligence.expiration_date
                          ? new Date(scan.domain_intelligence.expiration_date).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                  </div>

                  {/* WHOIS context information box */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Analysis Summary</span>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {scan.domain_intelligence.domain_age_days !== -1 && scan.domain_intelligence.domain_age_days < 180 ? (
                        <span className="text-red-500 font-bold block mb-1">⚠️ Suspiciously Young Domain:</span>
                      ) : (
                        <span className="text-emerald-500 font-bold block mb-1">✓ Stable Domain Age:</span>
                      )}
                      Statistical threat profiles confirm that phishing operators reuse domains registered under 6 months old. Domains with long registry timelines are more highly correlated with authenticated, legitimate brand resources.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-slate-400">WHOIS intelligence logs missing.</div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'ssl' && (
          <Card>
            <CardHeader>
              <CardTitle>SSL Handshake Profile</CardTitle>
              <CardDescription>Cryptographic verification details for HTTPS encryption</CardDescription>
            </CardHeader>
            <CardContent>
              {scan.ssl_analysis ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Enforces HTTPS</span>
                      <span className={`text-sm font-bold ${scan.ssl_analysis.is_https ? 'text-emerald-500' : 'text-red-500'}`}>
                        {scan.ssl_analysis.is_https ? 'Yes (Secure Scheme)' : 'No (Insecure plain-text)'}
                      </span>
                    </div>

                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Certificate Issuer</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold">
                        {scan.ssl_analysis.issuer || 'N/A'}
                      </span>
                    </div>

                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Certificate Expiry</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold">
                        {scan.ssl_analysis.expiration_date
                          ? new Date(scan.ssl_analysis.expiration_date).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>

                    <div className="border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between">
                      <span className="text-slate-400 text-sm font-semibold">Cipher Suite</span>
                      <span className="text-slate-800 dark:text-slate-200 text-sm font-bold truncate max-w-xs">
                        {scan.ssl_analysis.cipher_suite || 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200/50 dark:border-slate-800/50">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Analysis Summary</span>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {scan.ssl_analysis.is_valid ? (
                        <span className="text-emerald-500 font-bold block mb-1">✓ Valid Trust Credentials:</span>
                      ) : (
                        <span className="text-red-500 font-bold block mb-1">⚠️ Missing or Expired Certificate:</span>
                      )}
                      SSL ensures transport-level data encryption. Phishing domains frequently enforce HTTPS using short-term certificates, but may fail strict naming matching checks or use self-signed configurations.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-slate-400">SSL verification data unavailable.</div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'screenshot' && (
          <Card>
            <CardHeader>
              <CardTitle>Visual Mockup Screenshot</CardTitle>
              <CardDescription>Rendered layout mockup calculated by visual scanner pipeline</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              {scan.screenshot_url ? (
                <img
                  src={scan.screenshot_url}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl shadow-lg transition-transform hover:scale-[1.01] duration-300"
                  alt="Visual website mockup"
                />
              ) : (
                <div className="py-10 text-slate-400 text-sm">Visual preview screenshot not available.</div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
export default PredictionResults;
