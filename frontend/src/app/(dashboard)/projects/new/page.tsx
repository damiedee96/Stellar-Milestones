'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';

const schema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  totalBudget: z.coerce.number().positive(),
  currency: z.enum(['XLM', 'USDC']),
  visibility: z.enum(['public', 'private', 'invite_only']),
  deadline: z.string().optional(),
  tags: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function NewProjectPage() {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { currency: 'XLM', visibility: 'private' },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => api.post('/projects', {
      ...data,
      tags: data.tags?.split(',').map(t => t.trim()).filter(Boolean) ?? [],
    }),
    onSuccess: (res) => router.push(`/projects/${res.data.data.id}`),
  });

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">New project</h1>
      <p className="text-gray-500 text-sm mb-8">Define your project details and budget</p>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
        <Field label="Project title" error={errors.title?.message}>
          <input {...register('title')} className={input} placeholder="e.g. Website redesign" />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <textarea {...register('description')} rows={4} className={input} placeholder="Describe the scope, deliverables, and goals…" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Total budget" error={errors.totalBudget?.message}>
            <input {...register('totalBudget')} type="number" step="0.0000001" className={input} />
          </Field>
          <Field label="Currency">
            <select {...register('currency')} className={input}>
              <option value="XLM">XLM</option>
              <option value="USDC">USDC</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Visibility">
            <select {...register('visibility')} className={input}>
              <option value="private">Private</option>
              <option value="public">Public</option>
              <option value="invite_only">Invite only</option>
            </select>
          </Field>
          <Field label="Deadline (optional)">
            <input {...register('deadline')} type="date" className={input} />
          </Field>
        </div>
        <Field label="Tags (comma-separated, optional)">
          <input {...register('tags')} className={input} placeholder="web3, design, backend" />
        </Field>

        {mutation.isError && (
          <p className="text-red-500 text-sm">Failed to create project. Please try again.</p>
        )}

        <button type="submit" disabled={mutation.isPending}
          className="w-full bg-brand-500 hover:bg-brand-600 text-white py-3 rounded-xl font-medium transition disabled:opacity-50">
          {mutation.isPending ? 'Creating…' : 'Create project'}
        </button>
      </form>
    </div>
  );
}

const input = 'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}
