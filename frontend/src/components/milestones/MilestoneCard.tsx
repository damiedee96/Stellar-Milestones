'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Milestone } from '@stellar-milestones/shared';
import { api } from '@/lib/api';
import { clsx } from 'clsx';

interface Props {
  milestone: Milestone;
  projectId: string;
}

const statusColor: Record<string, string> = {
  pending:      'bg-gray-100 text-gray-600',
  in_progress:  'bg-blue-50 text-blue-600',
  submitted:    'bg-yellow-50 text-yellow-700',
  under_review: 'bg-orange-50 text-orange-700',
  approved:     'bg-green-50 text-green-700',
  rejected:     'bg-red-50 text-red-600',
  paid:         'bg-emerald-50 text-emerald-700',
  disputed:     'bg-purple-50 text-purple-700',
};

export function MilestoneCard({ milestone, projectId }: Props) {
  const qc = useQueryClient();

  const approve = useMutation({
    mutationFn: () => api.post(`/milestones/${milestone.id}/approve`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['milestones', projectId] }),
  });

  const reject = useMutation({
    mutationFn: () => api.post(`/milestones/${milestone.id}/reject`, { reason: 'Does not meet requirements' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['milestones', projectId] }),
  });

  return (
    <div className="border rounded-xl p-5 bg-white hover:shadow-sm transition">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-gray-400 font-mono">#{milestone.orderIndex + 1}</span>
            <h3 className="font-semibold text-sm truncate">{milestone.title}</h3>
          </div>
          <p className="text-xs text-gray-500 line-clamp-2">{milestone.description}</p>

          {milestone.deliverables.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {milestone.deliverables.map((d, i) => (
                <span key={i} className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">{d.title}</span>
              ))}
            </div>
          )}
        </div>

        <div className="text-right shrink-0">
          <div className="font-semibold text-sm">{milestone.amount.toLocaleString()} {milestone.currency}</div>
          <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full mt-1 inline-block', statusColor[milestone.status])}>
            {milestone.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      {milestone.status === 'submitted' && (
        <div className="mt-4 flex gap-2">
          <button onClick={() => approve.mutate()}
            disabled={approve.isPending}
            className="flex-1 bg-green-500 hover:bg-green-600 text-white text-xs py-1.5 rounded-lg transition disabled:opacity-50">
            ✓ Approve
          </button>
          <button onClick={() => reject.mutate()}
            disabled={reject.isPending}
            className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 text-xs py-1.5 rounded-lg transition disabled:opacity-50">
            ✗ Reject
          </button>
        </div>
      )}

      {milestone.paymentTransactionHash && (
        <a href={`https://stellar.expert/explorer/testnet/tx/${milestone.paymentTransactionHash}`}
          target="_blank" rel="noopener noreferrer"
          className="mt-2 text-xs text-brand-500 hover:underline inline-block">
          View on Stellar Explorer →
        </a>
      )}
    </div>
  );
}
