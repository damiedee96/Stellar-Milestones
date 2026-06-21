'use client';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Project, Milestone } from '@stellar-milestones/shared';
import { MilestoneCard } from '@/components/milestones/MilestoneCard';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.get<{ data: Project }>(`/projects/${id}`).then(r => r.data.data),
  });

  const { data: milestones, isLoading: loadingMilestones } = useQuery({
    queryKey: ['milestones', id],
    queryFn: () => api.get<{ data: Milestone[] }>(`/milestones/project/${id}`).then(r => r.data.data),
    enabled: !!id,
  });

  if (loadingProject) return <div className="p-8 text-gray-400">Loading…</div>;
  if (!project) return <div className="p-8 text-red-500">Project not found</div>;

  const paid = milestones?.filter(m => m.status === 'paid').reduce((s, m) => s + m.amount, 0) ?? 0;
  const progress = project.totalBudget > 0 ? (paid / project.totalBudget) * 100 : 0;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link href="/dashboard" className="text-sm text-gray-400 hover:text-gray-600 mb-2 inline-block">← Dashboard</Link>
          <h1 className="text-2xl font-bold">{project.title}</h1>
          <p className="text-gray-500 text-sm mt-1">{project.description}</p>
        </div>
        <span className="text-sm font-semibold bg-brand-50 text-brand-600 px-3 py-1 rounded-full">
          {project.status}
        </span>
      </div>

      {/* Budget progress */}
      <div className="bg-gray-50 rounded-xl p-5 mb-8">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-500">Budget released</span>
          <span className="font-semibold">{paid.toLocaleString()} / {project.totalBudget.toLocaleString()} {project.currency}</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-2 bg-brand-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Milestones */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Milestones</h2>
        <Link href={`/projects/${id}/milestones/new`}
          className="text-sm bg-brand-500 hover:bg-brand-600 text-white px-3 py-1.5 rounded-lg transition">
          + Add milestone
        </Link>
      </div>

      {loadingMilestones ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-xl" />)}</div>
      ) : milestones?.length ? (
        <div className="space-y-3">
          {milestones.map(m => <MilestoneCard key={m.id} milestone={m} projectId={id} />)}
        </div>
      ) : (
        <div className="text-center py-12 border-2 border-dashed rounded-xl">
          <p className="text-gray-500 text-sm">No milestones yet</p>
          <Link href={`/projects/${id}/milestones/new`} className="text-brand-500 text-sm font-medium mt-1 inline-block">
            Add the first milestone →
          </Link>
        </div>
      )}
    </div>
  );
}
