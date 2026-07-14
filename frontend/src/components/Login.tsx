import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import api from '../services/api';
import { ShieldAlert } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      const response = await api.post('/auth/login', values);
      const { access_token, refresh_token } = response.data;
      await login(access_token, refresh_token);
      toast.success('Welcome back to PhishShield AI!');
      navigate('/');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Incorrect login details.');
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950/20">
      <Card className="max-w-md w-full border border-slate-200/80 dark:border-slate-800/80 shadow-2xl">
        <CardHeader className="text-center space-y-2 pb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 dark:from-slate-100 dark:to-slate-300 text-white dark:text-slate-950 shadow-md">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-black font-outfit">Access PhishShield AI</CardTitle>
          <CardDescription>Enter email and passcode to verify authorization</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="e.g. employee@company.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Account Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full mt-2" loading={isSubmitting}>
              Login Session
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            <span>New user? </span>
            <Link to="/signup" className="text-slate-700 dark:text-slate-200 font-bold hover:underline">
              Create security account
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
export default Login;
