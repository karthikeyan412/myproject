import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  Trash2,
  Star,
  FileText,
  Download,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import api from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { Scan } from '../types';

export const History: React.FC = () => {
  const [search, setSearch] = useState('');
  const [classification, setClassification] = useState('');
  const [favsOnly, setFavsOnly] = useState(false);
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: scans, isLoading, refetch } = useQuery<Scan[]>({
    queryKey: ['scans', search, classification, favsOnly],
    queryFn: async () => {
      const response = await api.get('/scans', {
        params: {
          search: search || undefined,
          classification: classification || undefined,
          favorites_only: favsOnly,
        },
      });
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (scanId: string) => {
      await api.delete(`/scans/${scanId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] });
      toast.success('Scan file deleted successfully.');
    },
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: async (scanId: string) => {
      const response = await api.post(`/scans/${scanId}/favorite`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex-1 p-6 space-y-6 animate-pulse">
        <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-14 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto">
      {/* Title block */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-outfit text-slate-900 dark:text-white">Scan Registry</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Review safety profiles of all analyzed domain targets.</p>
        </div>
        
        {/* CSV export link */}
        <a href="/api/scans/export/csv" download>
          <Button variant="secondary" className="flex items-center space-x-1.5">
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        </a>
      </div>

      {/* Filter and search control bar */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search scans by URL..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm placeholder-slate-400 focus:outline-none focus:border-slate-800 dark:focus:border-slate-400 transition-colors"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Filter className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            <select
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              className="pl-9 pr-6 py-2 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:outline-none focus:border-slate-800 dark:focus:border-slate-400 transition-colors appearance-none"
            >
              <option value="">All Categories</option>
              <option value="LEGITIMATE">Legitimate</option>
              <option value="SUSPICIOUS">Suspicious</option>
              <option value="PHISHING">Phishing</option>
            </select>
          </div>

          <button
            onClick={() => setFavsOnly(!favsOnly)}
            className={`px-4 py-2 border rounded-xl text-sm font-semibold flex items-center space-x-1.5 transition-all duration-300 ${
              favsOnly
                ? 'bg-yellow-50 border-yellow-200 text-yellow-600 dark:bg-yellow-950/30 dark:border-yellow-800 dark:text-yellow-400'
                : 'bg-transparent border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Star className={`h-4 w-4 ${favsOnly ? 'fill-yellow-500 text-yellow-500' : ''}`} />
            <span>Starred Only</span>
          </button>
        </div>
      </Card>

      {/* Grid container representing history */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold bg-slate-50/30 dark:bg-slate-900/30">
                  <th className="p-4">URL Target</th>
                  <th className="p-4">Threat Level</th>
                  <th className="p-4">Risk Rating</th>
                  <th className="p-4">Scan Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {scans && scans.length > 0 ? (
                  scans.map((scan) => {
                    const statusColors = {
                      LEGITIMATE: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                      SUSPICIOUS: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                      PHISHING: 'bg-red-500/10 text-red-600 dark:text-red-400',
                      PENDING: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
                      PROCESSING: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                      FAILED: 'bg-slate-700/10 text-slate-400 dark:text-slate-300',
                    };

                    const classificationLabel = scan.status === 'COMPLETED'
                      ? (scan.risk_score > 0.7 ? 'PHISHING' : (scan.risk_score > 0.35 ? 'SUSPICIOUS' : 'LEGITIMATE'))
                      : scan.status;

                    return (
                      <tr key={scan.id} className="text-slate-800 dark:text-slate-200 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                        <td className="p-4 font-medium max-w-sm truncate">{scan.url}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusColors[classificationLabel]}`}>
                            {classificationLabel}
                          </span>
                        </td>
                        <td className="p-4 font-bold">{Math.round(scan.risk_score * 100)}/100</td>
                        <td className="p-4 text-slate-400">{new Date(scan.created_at).toLocaleDateString()}</td>
                        <td className="p-4 text-right flex items-center justify-end space-x-2">
                          <button
                            onClick={() => toggleFavoriteMutation.mutate(scan.id)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-400"
                          >
                            <Star className={`h-4.5 w-4.5 ${scan.is_favorite ? 'fill-yellow-500 text-yellow-500' : ''}`} />
                          </button>
                          
                          <Link
                            to={`/scan/${scan.id}`}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 hover:text-slate-900 dark:hover:text-white"
                          >
                            <ExternalLink className="h-4.5 w-4.5" />
                          </Link>

                          <button
                            onClick={() => deleteMutation.mutate(scan.id)}
                            className="p-1.5 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 rounded-lg transition-colors text-slate-400"
                          >
                            <Trash2 className="h-4.5 w-4.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 flex flex-col items-center justify-center space-y-2">
                      <AlertCircle className="h-8 w-8 text-slate-300" />
                      <span>No matching scans found in registry.</span>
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
export default History;
