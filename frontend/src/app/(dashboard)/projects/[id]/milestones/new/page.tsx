'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

const schema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(5).max(2000),
  amount: z.coerce.number().positive(),
  currency: z.enum(['XLM', 'USDC']),
  verificationType: z.enum(['client_approval', 'dao_vote', 'automatic', 'multi_party']),
  deadline: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function NewMilestonePage() {
  const { id: projectId } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { currency: 'XLM', verificationType: 'client_approval' },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => api.post('/milestones', { ...data, projectId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['milestones', projectId] });
      router.push(`/projects/${projectId}`);
    },
  });

  return (
    <div className="p-8 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">New milestone</h1>
      <p className="text-gray-500 text-sm mb-8">Define a deliverable and its payment amount</p>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-5">
        <Field label="Title" error={errors.title?.message}>
          <input {...register('title')} className={inp} placeholder="e.g. Design mockups" />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <textarea {...register('description')} rows={3} className={inp} placeholder="What will be delivered?" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount" error={errors.amount?.message}>
            <input {...register('amount')} type="number" step="0.0000001" className={inp} />
          </Field>
          <Field label="Currency">
            <select {...register('currency')} className={inp}>
              <option value="XLM">XLM</option>
              <option value="USDC">USDC</option>
            </select>
          </Field>
        </div>
        <Field label="Verification type">
          <select {...register('verificationType')} className={inp}>
            <option value="client_approval">Client approval</option>
            <option value="dao_vote">DAO vote</option>
            <option value="automatic">Automatic</option>
            <option value="multi_party">Multi-party</option>
          </select>
        </Field>
        <Field label="Deadline (optional)">
          <input {...register('deadline')} type="date" className={inp} />
        </Field>

        {mutation.isError && <p className="text-red-500 text-sm">Failed to create milestone.</p>}

        <button type="submit" disabled={mutation.isPending}
          className="w-full bg-brand-500 hover:bg-brand-600 text-white py-3 rounded-xl font-medium transition disabled:opacity-50">
          {mutation.isPending ? 'Creating…' : 'Create milestone'}
        </button>
      </form>
    </div>
  );
}

const inp = 'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}
