'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Project } from '@stellar-milestones/shared';

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get<{ data: Project[]; total: number }>('/projects').then(r => r.data),
  });

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Track your projects and milestones</p>
        </div>
        <Link href="/projects/new" className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
          + New project
        </Link>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : data?.data?.length ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`}
              className="border rounded-xl p-5 hover:border-brand-500 hover:shadow-sm transition group">
              <div className="flex items-start justify-between mb-3">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColor(project.status)}`}>
                  {project.status}
                </span>
                <span className="text-xs text-gray-400">{project.currency}</span>
              </div>
              <h3 className="font-semibold mb-1 group-hover:text-brand-600 transition line-clamp-1">{project.title}</h3>
              <p className="text-sm text-gray-500 line-clamp-2">{project.description}</p>
              <div className="mt-4 text-sm font-semibold text-gray-700">
                {project.totalBudget.toLocaleString()} {project.currency}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 border-2 border-dashed rounded-2xl">
          <div className="text-4xl mb-3">🚀</div>
          <h3 className="font-semibold mb-2">No projects yet</h3>
          <p className="text-gray-500 text-sm mb-4">Create your first milestone-based project</p>
          <Link href="/projects/new" className="bg-brand-500 text-white px-5 py-2 rounded-lg text-sm font-medium">
            Create project
          </Link>
        </div>
      )}
    </div>
  );
}

function statusColor(status: string): string {
  const map: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-600',
    open: 'bg-blue-50 text-blue-600',
    in_progress: 'bg-yellow-50 text-yellow-700',
    completed: 'bg-green-50 text-green-700',
    cancelled: 'bg-red-50 text-red-600',
    disputed: 'bg-orange-50 text-orange-700',
  };
  return map[status] ?? 'bg-gray-100 text-gray-600';
}
