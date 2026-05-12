import React from 'react';
import { 
  Newspaper, 
  Users, 
  Eye, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, trend, trendValue, color }: any) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md">
    <div className="flex items-center justify-between">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className={`flex items-center text-sm font-medium ${trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>
        {trendValue}
        {trend === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
      </div>
    </div>
    <div className="mt-4">
      <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  </div>
);

const DashboardPage: React.FC = () => {
  const stats = [
    { title: 'Total Articles', value: '1,284', icon: Newspaper, trend: 'up', trendValue: '12%', color: 'bg-blue-500' },
    { title: 'Active Users', value: '8,432', icon: Users, trend: 'up', trendValue: '5.2%', color: 'bg-indigo-500' },
    { title: 'Total Views', value: '45.2k', icon: Eye, trend: 'down', trendValue: '2.4%', color: 'bg-violet-500' },
    { title: 'Engagement Rate', value: '64%', icon: TrendingUp, trend: 'up', trendValue: '8.1%', color: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
        <p className="text-slate-500 mt-1">Welcome back, here's what's happening with Satara Today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <StatCard key={i} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm min-h-[400px] flex items-center justify-center text-slate-400">
          Analytics Chart Placeholder
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm min-h-[400px] flex items-center justify-center text-slate-400">
          Recent Activity Placeholder
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
