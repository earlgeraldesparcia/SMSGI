import { useState, useEffect } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { Link } from 'react-router-dom';
import { api, type MaintenanceLog, type Workstation } from '../lib/api';
import { Calendar, X, Search, Plus, ChevronDown } from 'lucide-react';

export default function MaintenanceLogs() {
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [workstations, setWorkstations] = useState<Record<string, Workstation>>({});
  const [selectedLog, setSelectedLog] = useState<MaintenanceLog | null>(null);

  // Filter states
  const [statusFilter, setStatusFilter] = usePersistentState('logs_status', 'All');
  const [techFilter, setTechFilter] = usePersistentState('logs_tech', 'All');
  const [dateRange, setDateRange] = usePersistentState('logs_date', 'All Time');
  const [searchQuery, setSearchQuery] = usePersistentState('logs_search', '');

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
      case 'Resolved': return 'bg-emerald-100 text-emerald-800';
      case 'Pending Parts': return 'bg-amber-200 text-amber-800';
      case 'Ongoing': return 'bg-red-200 text-red-800';
      case 'Decommissioned': return 'bg-gray-200 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const uniqueTechs = Array.from(new Set(logs.map(l => l.technician_name).filter(Boolean)));

  const filteredLogs = logs.filter(log => {
    // Status filter
    if (statusFilter !== 'All' && log.status !== statusFilter) return false;

    // Tech filter
    if (techFilter !== 'All' && log.technician_name !== techFilter) return false;

    // Search filter
    if (searchQuery) {
      const ws = workstations[log.workstation_id];
      const wsId = ws?.asset_tag || log.workstation_id;
      const searchLower = searchQuery.toLowerCase();
      if (!wsId.toLowerCase().includes(searchLower) && !log.problem_description.toLowerCase().includes(searchLower)) {
        return false;
      }
    }

    // Date filter
    if (dateRange !== 'All Time' && log.date_of_fix) {
      const logDate = new Date(log.date_of_fix);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - logDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (dateRange === 'Last 7 Days' && diffDays > 7) return false;
      if (dateRange === 'Last 30 Days' && diffDays > 30) return false;
    }

    return true;
  });

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <h1 className="text-[28px] font-bold tracking-tight text-foreground">Detailed Maintenance History</h1>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Date Range</span>
          <div className="relative w-48">
            <select 
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full pl-9 pr-8 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-medium appearance-none cursor-pointer"
            >
              <option value="All Time">All Time</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
            </select>
            <Calendar className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Status</span>
          <div className="flex items-center gap-1.5 p-1 border border-border rounded-lg bg-background h-[42px] px-1.5">
            {['All', 'Resolved', 'Pending Parts', 'Ongoing', 'Decommissioned'].map(status => (
              <span 
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  statusFilter === status 
                    ? (status === 'All' ? 'bg-blue-100 text-blue-800 border border-blue-200' : 
                       status === 'Resolved' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                       status === 'Pending Parts' ? 'bg-amber-200 text-amber-800 border border-amber-300' :
                       status === 'Ongoing' ? 'bg-red-200 text-red-800 border border-red-300' :
                       'bg-gray-200 text-gray-800 border border-gray-300')
                    : 'text-muted-foreground hover:bg-muted border border-transparent'
                }`}
              >
                {status}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Technician</span>
          <div className="relative w-64">
            <select 
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
              className="w-full pl-3 pr-8 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-medium appearance-none cursor-pointer"
            >
              <option value="All">All Technicians</option>
              {uniqueTechs.map(tech => (
                <option key={tech} value={tech}>{tech}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-col gap-1 ml-auto">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Workstation ID/Problem" 
              className="w-full pl-9 pr-9 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm placeholder:text-muted-foreground"
            />
            {(statusFilter !== 'All' || techFilter !== 'All' || dateRange !== 'All Time' || searchQuery) && (
              <button 
                onClick={() => {
                  setStatusFilter('All');
                  setTechFilter('All');
                  setDateRange('All Time');
                  setSearchQuery('');
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-red-600 rounded-md transition-colors"
                title="Clear all filters"
              >
                <X className="w-4 h-4" />
              </button>
            )}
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
                <th className="p-4 font-bold text-sm text-foreground">Description</th>
                <th className="p-4 font-bold text-sm text-foreground">Technician</th>
                <th className="p-4 font-bold text-sm text-foreground">Date & Time</th>
                <th className="p-4 font-bold text-sm text-foreground">Action Taken</th>
                <th className="p-4 font-bold text-sm text-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {filteredLogs.map((log) => {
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
                  <tr 
                    key={log.id} 
                    onClick={() => setSelectedLog(log)}
                    className="cursor-pointer hover:bg-muted/30 transition-colors group"
                  >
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
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    No maintenance logs found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-lg overflow-hidden border border-border">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-foreground">Maintenance Log Details</h3>
                <button onClick={() => setSelectedLog(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4 text-sm">
                <div>
                  <span className="font-semibold text-muted-foreground">Log ID:</span>
                  <p className="font-medium text-foreground">ML-{selectedLog.id.substring(0, 4)}</p>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">Workstation:</span>
                  <p className="font-medium text-foreground">
                    {workstations[selectedLog.workstation_id]?.asset_tag || selectedLog.workstation_id.substring(0, 8)}
                    {workstations[selectedLog.workstation_id]?.location && ` (${workstations[selectedLog.workstation_id].location})`}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">Description:</span>
                  <p className="font-medium text-foreground whitespace-pre-wrap">{selectedLog.problem_description}</p>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">Action Taken:</span>
                  <p className="font-medium text-foreground whitespace-pre-wrap">{selectedLog.action_taken}</p>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">Technician:</span>
                  <p className="font-medium text-foreground">{selectedLog.technician_name}</p>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">Date:</span>
                  <p className="font-medium text-foreground">
                    {new Date(selectedLog.date_of_fix).toLocaleString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                      hour: 'numeric', minute: '2-digit', hour12: true
                    })}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">Status:</span>
                  <p className="mt-1">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${getStatusColor(selectedLog.status)}`}>
                      {selectedLog.status}
                    </span>
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button 
                  onClick={() => setSelectedLog(null)}
                  className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted border border-border rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
