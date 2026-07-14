import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ShieldCheck, ShieldAlert, Sparkles, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { Button } from './ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { useToast } from './ui/Toast';

const schema = z.object({
  url: z.string().min(1, 'Target URL is required').refine((val) => {
    // Simple URL regex validator supporting domains and subdomains
    const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/;
    return pattern.test(val);
  }, {
    message: 'Please enter a valid URL domain (e.g. secure.domain.com)',
  }),
});

type FormValues = z.infer<typeof schema>;

export const ScanForm: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const navigate = useNavigate();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    setLoading(true);
    setProgressMsg('Registering threat scan request...');
    
    try {
      const response = await api.post('/scans', { url: values.url });
      const scanId = response.data.id;

      // Start simulated scanning timeline while polling
      const steps = [
        'Querying domain WHOIS registrar logs...',
        'Validating SSL cryptographic key chain integrity...',
        'Extracting structural entropy and lookalike keywords...',
        'Running Random Forest threat classification...',
        'Rendering layout visual mockup screenshot...',
        'Saving diagnostic parameters...'
      ];

      let stepIndex = 0;
      const interval = setInterval(() => {
        if (stepIndex < steps.length) {
          setProgressMsg(steps[stepIndex]);
          stepIndex++;
        }
      }, 900);

      // Poll backend for scan completion
      const poll = setInterval(async () => {
        try {
          const detailRes = await api.get(`/scans/${scanId}`);
          const scan = detailRes.data;
          
          if (scan.status === 'COMPLETED') {
            clearInterval(poll);
            clearInterval(interval);
            setLoading(false);
            toast.success('Domain threat analysis completed successfully!');
            navigate(`/scan/${scanId}`);
          } else if (scan.status === 'FAILED') {
            clearInterval(poll);
            clearInterval(interval);
            setLoading(false);
            toast.error('Threat analysis pipeline failed. Please retry.');
          }
        } catch (pollErr) {
          clearInterval(poll);
          clearInterval(interval);
          setLoading(false);
          toast.error('Error connecting to scanning diagnostics gateway.');
        }
      }, 1000);

    } catch (err: any) {
      setLoading(false);
      const errMsg = err.response?.data?.detail || 'Failed to dispatch scan request.';
      toast.error(errMsg);
    }
  };

  return (
    <div className="flex-1 p-6 flex flex-col justify-center items-center overflow-y-auto">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 dark:from-slate-100 dark:to-slate-300 text-white dark:text-slate-950 shadow-lg">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-4xl font-extrabold font-outfit text-slate-900 dark:text-white tracking-tight">
            Threat Detection Portal
          </h1>
          <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Input a URL to run explainable threat scoring, SSL inspections, and domain age analysis.
          </p>
        </div>

        <Card className="border border-slate-200/80 dark:border-slate-800/80">
          <CardContent className="pt-6">
            {!loading ? (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="flex flex-col space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    URL Domain to Analyze
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="e.g. update-banking-secure.com/login"
                      className={`flex-1 px-4 py-3 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-slate-100/10 focus:border-slate-800 dark:focus:border-slate-400 transition-all duration-300 ${
                        errors.url ? 'border-red-500' : ''
                      }`}
                      {...register('url')}
                    />
                    <Button variant="primary" type="submit" size="lg">
                      Run Scan
                    </Button>
                  </div>
                  {errors.url && (
                    <span className="text-xs text-red-500 font-semibold mt-1">
                      {errors.url.message}
                    </span>
                  )}
                </div>
                <div className="pt-2 flex items-center space-x-2.5 text-xs text-slate-400 dark:text-slate-500">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>
                    Our machine learning pipeline checks 14 structural domain metrics instantly.
                  </span>
                </div>
              </form>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 space-y-6">
                {/* Visual Radar loader */}
                <div className="relative flex items-center justify-center">
                  <div className="absolute h-16 w-16 rounded-full border-4 border-slate-900/10 dark:border-slate-100/10 animate-ping" />
                  <div className="relative h-12 w-12 rounded-full border-4 border-t-slate-900 border-slate-900/20 dark:border-t-slate-100 dark:border-slate-100/20 animate-spin" />
                </div>
                <div className="text-center space-y-1">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-200">Analyzing Target Boundaries</h3>
                  <p className="text-xs text-slate-400 animate-pulse">{progressMsg}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
export default ScanForm;
