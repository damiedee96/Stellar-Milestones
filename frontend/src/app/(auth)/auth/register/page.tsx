'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

const schema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9]+$/),
  displayName: z.string().min(1).max(100),
  password: z.string().min(8).regex(/^(?=.*[A-Za-z])(?=.*\d)/,
    'Password must contain at least one letter and one number'),
  role: z.enum(['freelancer', 'client', 'dao_member']),
});
type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, isLoading } = useAuth();
  const { register, handleSubmit, formState: { errors }, setError } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'freelancer' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      await registerUser(data);
      router.push('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      setError('root', { message });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border p-8">
        <h1 className="text-2xl font-bold mb-1">Create an account</h1>
        <p className="text-gray-500 text-sm mb-6">Join Stellar Milestones</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {[
            { name: 'email' as const, label: 'Email', type: 'email' },
            { name: 'username' as const, label: 'Username', type: 'text' },
            { name: 'displayName' as const, label: 'Display name', type: 'text' },
            { name: 'password' as const, label: 'Password', type: 'password' },
          ].map(({ name, label, type }) => (
            <div key={name}>
              <label className="block text-sm font-medium mb-1">{label}</label>
              <input {...register(name)} type={type} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
              {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]?.message}</p>}
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1">I am a…</label>
            <select {...register('role')} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
              <option value="freelancer">Freelancer / Contractor</option>
              <option value="client">Client / Organization</option>
              <option value="dao_member">DAO Member</option>
            </select>
          </div>
          {errors.root && <p className="text-red-500 text-sm">{errors.root.message}</p>}
          <button type="submit" disabled={isLoading} className="w-full bg-brand-500 hover:bg-brand-600 text-white py-2.5 rounded-lg font-medium transition disabled:opacity-50">
            {isLoading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account? <Link href="/auth/login" className="text-brand-500 font-medium">Log in</Link>
        </p>
      </div>
    </div>
  );
}
