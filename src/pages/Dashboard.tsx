import { useEffect, useState } from 'react';
import { api, type Workstation, type MaintenanceLog } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Monitor, CheckCircle2, Wrench, XCircle, Settings } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [workstations, setWorkstations] = useState<Workstation[]>([]);
  const [recentLogs, setRecentLogs] = useState<MaintenanceLog[]>([]);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    api.getSession().then(({ data }) => setUser(data?.session?.user));
    api.getWorkstations().then(setWorkstations);
    api.getRecentLogs(10).then(setRecentLogs);
  }, []);

  const activeCount = workstations.filter(w => w.status === 'Active').length;
  const downCount = workstations.filter(w => w.status === 'Down').length;
  const maintenanceCount = workstations.filter(w => w.status === 'Maintenance').length;

  const totalCount = workstations.length;
  
  // Pie chart data
  const data = totalCount > 0 ? [
    { name: 'Active', value: activeCount },
    { name: 'Maintenance', value: maintenanceCount },
    { name: 'Down', value: downCount },
  ] : [
    { name: 'Empty', value: 1 }
  ];
  const COLORS = totalCount > 0 ? ['#22c55e', '#eab308', '#ef4444'] : ['#e5e7eb'];

  const firstName = user?.user_metadata?.first_name || 'Guest';
  const role = user?.user_metadata?.role || 'Technician';

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-foreground">Dashboard Overview</h1>
        <p className="text-muted-foreground mt-0.5 text-sm">Welcome back, {firstName}! ({role})</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="rounded-2xl border-border shadow-sm p-5 flex flex-col justify-between h-32 relative">
          <div className="text-sm font-semibold text-foreground">Total Workstations</div>
          <div className="text-4xl font-bold">{totalCount}</div>
          <div className="absolute top-5 right-5 w-10 h-10 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
            <Monitor className="w-5 h-5" />
          </div>
        </Card>
        <Card className="rounded-2xl border-border shadow-sm p-5 flex flex-col justify-between h-32 relative">
          <div className="text-sm font-semibold text-foreground">Active Devices</div>
          <div className="text-4xl font-bold">{activeCount}</div>
          <div className="text-xs font-semibold text-emerald-500 text-right w-full"></div>
          <div className="absolute top-5 right-5 w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </Card>
        <Card className="rounded-2xl border-border shadow-sm p-5 flex flex-col justify-between h-32 relative">
          <div className="text-sm font-semibold text-foreground">Under Maintenance</div>
          <div className="text-4xl font-bold">{maintenanceCount}</div>
          <div className="text-xs font-semibold text-amber-500 text-right w-full"></div>
          <div className="absolute top-5 right-5 w-10 h-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
        </Card>
        <Card className="rounded-2xl border-border shadow-sm p-5 flex flex-col justify-between h-32 relative">
          <div className="text-sm font-semibold text-foreground">Down</div>
          <div className="text-4xl font-bold">{downCount}</div>
          <div className="text-xs font-semibold text-red-500 text-right w-full"></div>
          <div className="absolute top-5 right-5 w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-2xl border-border shadow-sm bg-card overflow-hidden">
            <div className="p-5 border-b border-border flex justify-between items-center">
              <h2 className="font-bold text-lg">Recent Maintenance Activity</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Workstation ID</th>
                    <th className="px-5 py-3 font-semibold">Problem</th>
                    <th className="px-5 py-3 font-semibold">Technician</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.length > 0 ? recentLogs.map((log) => (
                    <tr key={log.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="px-5 py-4 font-medium">
                        <Link to={`/workstation/${log.workstation_id}`} className="hover:underline text-blue-600">
                          {workstations.find(w => w.id === log.workstation_id)?.asset_tag || log.workstation_id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="px-5 py-4">{log.problem_description}</td>
                      <td className="px-5 py-4">{log.technician_name}</td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div>{new Date(log.date_of_fix).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                        <div className="text-muted-foreground text-xs mt-0.5">{new Date(log.date_of_fix).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '')}</div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-md text-[11px] font-bold ${log.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                        No recent maintenance activity found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">

          {/* Workstation Status Breakdown */}
          <Card className="rounded-2xl border-border shadow-sm bg-card p-5">
            <h2 className="font-bold text-lg mb-2">Workstation Status Breakdown</h2>
            <div className="h-48 w-full flex justify-center items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={0}
                    outerRadius={60}
                    dataKey="value"
                    stroke="none"
                  >
                    {data.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-between items-center px-4 mt-2">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div> {totalCount ? ((activeCount / totalCount) * 100).toFixed(1) : '0.0'}%
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Active</div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
                  <div className="w-2 h-2 rounded-full bg-amber-500"></div> {totalCount ? ((maintenanceCount / totalCount) * 100).toFixed(1) : '0.0'}%
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Maintenance</div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1.5 text-sm font-bold">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div> {totalCount ? ((downCount / totalCount) * 100).toFixed(1) : '0.0'}%
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Down</div>
              </div>
            </div>
          </Card>

          {/* Recent Logs Feed */}
          <Card className="rounded-2xl border-border shadow-sm bg-card p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-lg">Recent Logs Feed</h2>
              <Link to="/maintenance-logs">
                <Button variant="outline" className="h-7 text-xs px-3 rounded-md shadow-none font-semibold">View All</Button>
              </Link>
            </div>
            <div className="space-y-4">
              {recentLogs.length > 0 ? recentLogs.slice(0, 4).map(log => {
                const ws = workstations.find(w => w.id === log.workstation_id);
                return (
                  <div key={log.id} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded bg-blue-50 text-blue-500 flex items-center justify-center shrink-0 mt-0.5">
                      <Settings className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-sm font-medium leading-tight truncate">
                        {ws?.asset_tag || log.workstation_id.slice(0, 8)}: <span className="font-normal text-muted-foreground">{log.problem_description || log.action_taken || 'Maintenance Task'}</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(log.date_of_fix || log.created_at).toLocaleString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
                        })}
                      </p>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-sm text-muted-foreground text-center py-4">No recent logs</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
