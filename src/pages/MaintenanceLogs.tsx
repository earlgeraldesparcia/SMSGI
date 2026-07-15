import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, type MaintenanceLog, type Workstation } from '../lib/api';
import { Calendar, Pencil, X, Search, Plus, ChevronDown } from 'lucide-react';

export default function MaintenanceLogs() {
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [workstations, setWorkstations] = useState<Record<string, Workstation>>({});

  useEffect(() => {
    Promise.all([
      api.getRecentLogs(100),
      api.getWorkstations()
    ]).then(([fetchedLogs, fetchedWorkstations]) => {
      setLogs(fetchedLogs);
      const wsMap: Record<string, Workstation> = {};
      fetchedWorkstations.forEach(ws => {
        wsMap[ws.id] = ws;
      });
      setWorkstations(wsMap);
    });
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved': return 'bg-emerald-100 text-emerald-800';
      case 'Pending Parts': return 'bg-amber-200 text-amber-800';
      case 'Open': return 'bg-red-200 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };



  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <h1 className="text-[28px] font-bold tracking-tight text-foreground">Detailed Maintenance History</h1>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Date Range</span>
          <div className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg bg-background w-[220px]">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span className="flex-1 text-foreground font-medium">Oct 15 - Oct 22</span>
            <button className="text-blue-600 hover:text-blue-700 bg-blue-50 p-1 rounded">
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Status</span>
          <div className="flex items-center gap-1.5 p-1 border border-border rounded-lg bg-background h-[42px] px-1.5">
            <span className="px-3 py-1 bg-blue-100/50 text-blue-700 border border-blue-200 rounded-md font-medium cursor-pointer transition-colors">All</span>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-md font-medium cursor-pointer transition-colors">Resolved</span>
            <span className="px-3 py-1 bg-amber-200 text-amber-800 rounded-md font-medium cursor-pointer transition-colors">Pending Parts</span>
            <span className="px-3 py-1 bg-red-200 text-red-800 rounded-md font-medium cursor-pointer transition-colors">Open</span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Technician</span>
          <div className="flex items-center gap-1.5 px-2 py-1.5 border border-border rounded-lg bg-background w-[320px] h-[42px]">
            <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-md text-foreground font-medium text-xs">
              John Doe <X className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-pointer ml-1" />
            </span>
            <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-md text-foreground font-medium text-xs">
              Jane Smith <X className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-pointer ml-1" />
            </span>
            <span className="text-muted-foreground ml-1">et...</span>
            <ChevronDown className="w-4 h-4 ml-auto text-muted-foreground" />
          </div>
        </div>

        <div className="flex flex-col gap-1 ml-auto">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Workstation ID/Problem" 
              className="w-full pl-9 pr-4 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col mt-4">
        <div className="p-4 flex justify-between items-center border-b border-border bg-background">
          <h2 className="text-lg font-bold text-foreground">Maintenance Logs</h2>
          <Link to="/maintenance-logs/new" className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors shadow-sm text-sm">
            <Plus className="w-4 h-4" />
            Add New Log
          </Link>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="bg-gray-50/80 border-b border-border">
                <th className="p-4 font-bold text-sm text-foreground">Log ID</th>
                <th className="p-4 font-bold text-sm text-foreground">Workstation ID</th>
                <th className="p-4 font-bold text-sm text-foreground">Location</th>
                <th className="p-4 font-bold text-sm text-foreground">Problem Description</th>
                <th className="p-4 font-bold text-sm text-foreground">Technician</th>
                <th className="p-4 font-bold text-sm text-foreground">Date & Time</th>
                <th className="p-4 font-bold text-sm text-foreground">Action Taken</th>
                <th className="p-4 font-bold text-sm text-foreground">Status</th>
                <th className="p-4 font-bold text-sm text-foreground">Checklist Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {logs.map((log) => {
                const ws = workstations[log.workstation_id];
                const displayWsId = ws?.asset_tag || log.workstation_id.substring(0, 8);
                const displayLocation = ws?.location || '-';
                
                let displayDate = '-';
                if (log.date_of_fix) {
                  try {
                    displayDate = new Date(log.date_of_fix).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    });
                  } catch (e) {
                    displayDate = log.date_of_fix;
                  }
                }

                return (
                  <tr key={log.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="p-4 text-sm font-medium text-foreground">
                      ML-{log.id.substring(0, 4)}
                    </td>
                    <td className="p-4 text-sm text-foreground font-medium">
                      {displayWsId}
                    </td>
                    <td className="p-4 text-sm text-foreground font-medium">{displayLocation}</td>
                    <td className="p-4 text-sm text-foreground font-medium">{log.problem_description}</td>
                    <td className="p-4 text-sm text-foreground font-medium">{log.technician_name}</td>
                    <td className="p-4 text-sm text-foreground font-medium">{displayDate}</td>
                    <td className="p-4 text-sm text-foreground font-medium">{log.action_taken}</td>
                    <td className="p-4 text-sm">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${getStatusColor(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm">
                      <Link to={`/workstation/${log.workstation_id}`} className="text-blue-600 font-bold hover:underline">
                        View Checklist Report
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-muted-foreground">
                    No maintenance logs found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
