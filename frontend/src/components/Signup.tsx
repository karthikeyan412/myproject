import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import api from '../services/api';
import { ShieldCheck } from 'lucide-react';

const signupSchema = z.object({
  full_name: z.string().min(2, 'Name must contain at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must contain at least 6 characters'),
});

type SignupForm = z.infer<typeof signupSchema>;

export const Signup: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupForm) => {
    try {
      await api.post('/auth/signup', values);
      toast.success('Registration successful! Please check email verification log.');
      navigate('/login');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'An error occurred during registration.');
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950/20">
      <Card className="max-w-md w-full border border-slate-200/80 dark:border-slate-800/80 shadow-2xl">
        <CardHeader className="text-center space-y-2 pb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 dark:from-slate-100 dark:to-slate-300 text-white dark:text-slate-950 shadow-md">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-black font-outfit">Join PhishShield AI</CardTitle>
          <CardDescription>Establish security intelligence access keys</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              placeholder="e.g. John Doe"
              error={errors.full_name?.message}
              {...register('full_name')}
            />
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
              Create Security Profile
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            <span>Already possess credentials? </span>
            <Link to="/login" className="text-slate-700 dark:text-slate-200 font-bold hover:underline">
              Access login panel
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
export default Signup;
