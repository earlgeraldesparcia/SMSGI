import { useState, useEffect } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { Calendar, ChevronDown, Monitor, Clock, Settings2, ClipboardCheck, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { api } from '../lib/api';

export default function Reports() {
  const [totalWorkstations, setTotalWorkstations] = useState(0);
  const [avgTimeResolve, setAvgTimeResolve] = useState('0 days');
  const [topIssueCat, setTopIssueCat] = useState('None');
  const [completedChecks, setCompletedChecks] = useState(0);

  const [issueData, setIssueData] = useState<{name: string, value: number}[]>([]);
  const [fleetData, setFleetData] = useState<{name: string, value: number, color: string}[]>([]);
  const [volumeData, setVolumeData] = useState<{name: string, value: number}[]>([]);
  const [topRooms, setTopRooms] = useState<any[]>([]);

  // Raw data
  const [allWorkstations, setAllWorkstations] = useState<any[]>([]);
  const [allLogs, setAllLogs] = useState<any[]>([]);
  const [allChecklists, setAllChecklists] = useState<any[]>([]);

  // Filter options
  const [locations, setLocations] = useState<string[]>([]);
  const [technicians, setTechnicians] = useState<string[]>([]);

  // Filter states
  const [dateRange, setDateRange] = usePersistentState('reports_date', 'Last 30 Days');
  const [locationFilter, setLocationFilter] = usePersistentState('reports_location', 'All Labs');
  const [techFilter, setTechFilter] = usePersistentState('reports_tech', 'All Technicians');

  const computeDashboardData = (workstations: any[], logs: any[], checklists: any[]) => {
    const filteredWorkstations = workstations.filter(ws => 
      locationFilter === 'All Labs' || ws.location === locationFilter
    );

    const filteredLogs = logs.filter(log => {
      if (dateRange !== 'All Time' && log.created_at) {
        const logDate = new Date(log.created_at);
        const now = new Date();
        const diffDays = (now.getTime() - logDate.getTime()) / (1000 * 3600 * 24);
        if (dateRange === 'Last 7 Days' && diffDays > 7) return false;
        if (dateRange === 'Last 30 Days' && diffDays > 30) return false;
      }
      if (techFilter !== 'All Technicians' && log.technician_name !== techFilter) return false;
      if (locationFilter !== 'All Labs') {
        const ws = workstations.find(w => w.id === log.workstation_id);
        if (ws?.location !== locationFilter) return false;
      }
      return true;
    });

    const filteredChecklists = checklists.filter(cl => {
      if (dateRange !== 'All Time' && (cl.date_of_check || cl.created_at)) {
        const clDate = new Date(cl.date_of_check || cl.created_at);
        const now = new Date();
        const diffDays = (now.getTime() - clDate.getTime()) / (1000 * 3600 * 24);
        if (dateRange === 'Last 7 Days' && diffDays > 7) return false;
        if (dateRange === 'Last 30 Days' && diffDays > 30) return false;
      }
      if (techFilter !== 'All Technicians' && cl.technician_name !== techFilter) return false;
      if (locationFilter !== 'All Labs') {
        const ws = workstations.find(w => w.id === cl.workstation_id);
        if (ws?.location !== locationFilter) return false;
      }
      return true;
    });

    setTotalWorkstations(filteredWorkstations.length);

    let active = 0, maintenance = 0, down = 0;
    filteredWorkstations.forEach(ws => {
      if (ws.status === 'Active') active++;
      else if (ws.status === 'Maintenance') maintenance++;
      else if (ws.status === 'Down') down++;
    });
    const total = filteredWorkstations.length || 1;
    setFleetData([
      { name: 'Active', value: Math.round((active/total)*100), color: '#22c55e' },
      { name: 'Maintenance', value: Math.round((maintenance/total)*100), color: '#eab308' },
      { name: 'Down', value: Math.round((down/total)*100), color: '#ef4444' },
    ]);

    setCompletedChecks(filteredChecklists.filter(c => c.status === 'Completed').length);

    const issueCounts: Record<string, number> = {};
    filteredLogs.forEach(log => {
      if (log.problem_description) {
        issueCounts[log.problem_description] = (issueCounts[log.problem_description] || 0) + 1;
      }
    });
    const sortedIssues = Object.entries(issueCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));
    
    setIssueData(sortedIssues);
    setTopIssueCat(sortedIssues.length > 0 ? sortedIssues[0].name : 'None');

    let totalDays = 0;
    let resolvedCount = 0;
    filteredLogs.forEach(log => {
      if (log.status === 'Resolved' && log.date_of_fix) {
        const dFix = new Date(log.date_of_fix).getTime();
        const dCreate = new Date(log.created_at).getTime();
        const diffDays = (dFix - dCreate) / (1000 * 3600 * 24);
        if (diffDays >= 0) {
          totalDays += diffDays;
          resolvedCount++;
        }
      }
    });
    if (resolvedCount > 0) {
      setAvgTimeResolve((totalDays / resolvedCount).toFixed(1) + ' days');
    } else {
      setAvgTimeResolve('0 days');
    }

    const now = new Date();
    const volumeMap: Record<number, number> = {};
    for(let i=0; i<30; i++) volumeMap[i] = 0;
    
    filteredLogs.forEach(log => {
      const d = new Date(log.created_at);
      const diffTime = Math.abs(now.getTime() - d.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays <= 30 && diffDays > 0) {
        volumeMap[30 - diffDays]++;
      }
    });
    const vData = [];
    for(let i=0; i<30; i++) {
      vData.push({ name: `${i+1}`, value: volumeMap[i] });
    }
    setVolumeData(vData);

    const roomCounts: Record<string, { activeLogs: number, totalDaysOpen: number }> = {};
    const wsMap = new Map(filteredWorkstations.map(w => [w.id, w]));
    
    filteredLogs.forEach(log => {
      if (log.status !== 'Resolved') {
        const ws = wsMap.get(log.workstation_id);
        if (ws) {
          const loc = ws.location;
          if (!roomCounts[loc]) roomCounts[loc] = { activeLogs: 0, totalDaysOpen: 0 };
          roomCounts[loc].activeLogs++;
          
          const diffTime = Math.abs(now.getTime() - new Date(log.created_at).getTime());
          roomCounts[loc].totalDaysOpen += diffTime / (1000 * 60 * 60 * 24);
        }
      }
    });

    const topR = Object.entries(roomCounts)
      .sort((a, b) => b[1].activeLogs - a[1].activeLogs)
      .slice(0, 5)
      .map(([location, data]) => {
        const avgDays = (data.totalDaysOpen / data.activeLogs).toFixed(1);
        let status = 'badged-green';
        if (Number(avgDays) > 3) status = 'badged-red';
        else if (Number(avgDays) > 1.5) status = 'badged-yellow';
        return {
          location,
          logs: data.activeLogs,
          days: avgDays,
          status
        };
      });
    setTopRooms(topR);
  };

  useEffect(() => {
    async function fetchInitialData() {
      const workstations = await api.getWorkstations();
      const logs = await api.getRecentLogs(1000);
      const checklists = await api.getAllChecklists();
      
      const uniqueLocs = Array.from(new Set(workstations.map(w => w.location).filter(Boolean)));
      setLocations(uniqueLocs);
      
      const profiles = await api.getAllProfiles();
      const uniqueTechs = profiles.map(p => `${p.first_name} ${p.last_name}`);
      setTechnicians(uniqueTechs);

      setAllWorkstations(workstations);
      setAllLogs(logs);
      setAllChecklists(checklists);
      
      computeDashboardData(workstations, logs, checklists);
    }

    fetchInitialData();
  }, []); // Run once on mount

  const handleRunReport = () => {
    computeDashboardData(allWorkstations, allLogs, allChecklists);
  };

  const getFilteredLogs = () => {
    return allLogs.filter(log => {
      if (dateRange !== 'All Time' && log.created_at) {
        const logDate = new Date(log.created_at);
        const now = new Date();
        const diffDays = (now.getTime() - logDate.getTime()) / (1000 * 3600 * 24);
        if (dateRange === 'Last 7 Days' && diffDays > 7) return false;
        if (dateRange === 'Last 30 Days' && diffDays > 30) return false;
      }
      if (techFilter !== 'All Technicians' && log.technician_name !== techFilter) return false;
      if (locationFilter !== 'All Labs') {
        const ws = allWorkstations.find(w => w.id === log.workstation_id);
        if (ws?.location !== locationFilter) return false;
      }
      return true;
    });
  };

  const handleExportPDF = () => {
    import('jspdf').then(jsPDFModule => {
      const jsPDF = jsPDFModule.default;
      import('jspdf-autotable').then(autoTableModule => {
        const autoTable = autoTableModule.default;
        const doc = new jsPDF();
        
        doc.text('Maintenance Logs Report', 14, 15);
        doc.setFontSize(10);
        doc.text(`Date Range: ${dateRange} | Location: ${locationFilter} | Tech: ${techFilter}`, 14, 22);

        const logs = getFilteredLogs();
        const tableData = logs.map(log => [
          new Date(log.created_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
          allWorkstations.find(w => w.id === log.workstation_id)?.asset_tag || log.workstation_id.slice(0,8),
          log.problem_description || 'N/A',
          log.status,
          log.technician_name || 'N/A'
        ]);

        autoTable(doc, {
          startY: 30,
          head: [['Date', 'Workstation', 'Problem', 'Status', 'Technician']],
          body: tableData,
        });

        doc.save('maintenance_report.pdf');
      });
    });
  };

  const handleExportExcel = () => {
    import('xlsx').then(XLSX => {
      const logs = getFilteredLogs();
      const exportData = logs.map(log => ({
        Date: new Date(log.created_at).toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        'Workstation Asset': allWorkstations.find(w => w.id === log.workstation_id)?.asset_tag || log.workstation_id,
        Problem: log.problem_description || 'N/A',
        'Action Taken': log.action_taken || 'N/A',
        Status: log.status,
        Technician: log.technician_name || 'N/A'
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance Logs");
      XLSX.writeFile(workbook, "maintenance_report.xlsx");
    });
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-[28px] font-bold tracking-tight text-foreground">IT Reports & Analytics</h1>
        <div className="flex gap-2">
          <button onClick={handleExportPDF} className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 font-medium rounded-lg transition-colors border border-red-200">
            <FileText className="w-4 h-4" />
            Export PDF
          </button>
          <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 font-medium rounded-lg transition-colors border border-green-200">
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Date Range</span>
          <div className="relative w-56">
            <select 
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full pl-10 pr-10 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
            >
              <option value="All Time">All Time</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
            </select>
            <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Location</span>
          <div className="relative w-64">
            <select 
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full pl-4 pr-10 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
            >
              <option value="All Labs">All Labs</option>
              {locations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-foreground">Filter by Technician</span>
          <div className="relative w-72">
            <select 
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
              className="w-full pl-4 pr-10 py-2 h-[42px] rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
            >
              <option value="All Technicians">All Technicians</option>
              {technicians.map(tech => <option key={tech} value={tech}>{tech}</option>)}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5 ml-auto">
          <button 
            onClick={handleRunReport}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 h-[42px] rounded-lg transition-colors shadow-sm text-sm"
          >
            Run Report
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">Total Workstations</p>
            <h3 className="text-3xl font-bold text-foreground">{totalWorkstations.toLocaleString()}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Monitor className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">Avg. Time to Resolve</p>
            <h3 className="text-3xl font-bold text-foreground">{avgTimeResolve}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center text-red-500">
            <Clock className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">Top Issue Category</p>
            <h3 className="text-xl font-bold text-foreground mt-2 truncate w-[160px]">{topIssueCat}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
            <Settings2 className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">Completed Checks</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-bold text-foreground">{completedChecks}</h3>
              <span className="text-sm text-muted-foreground font-medium">this month</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
            <ClipboardCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6 flex flex-col">
          {/* Bar Chart */}
          <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex-1 flex flex-col">
            <h2 className="text-lg font-bold text-foreground mb-6">Issue Breakdown by Category</h2>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={issueData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#4b5563' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#4b5563' }} />
                  <Tooltip 
                    cursor={{ fill: '#f3f4f6' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={50}>
                    <LabelList dataKey="value" position="top" fill="#4b5563" fontSize={12} fontWeight={500} offset={10} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div className="bg-card rounded-xl border border-border shadow-sm p-0 flex-1">
            <div className="p-5 border-b border-border">
              <h2 className="text-lg font-bold text-foreground">Top 5 Rooms with Active Issues</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-border">
                    <th className="p-4 py-3 font-semibold text-sm text-foreground">Location</th>
                    <th className="p-4 py-3 font-semibold text-sm text-foreground text-center">Active Logs</th>
                    <th className="p-4 py-3 font-semibold text-sm text-foreground text-center">Avg. Days Open</th>
                    <th className="p-4 py-3 font-semibold text-sm text-foreground">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {topRooms.map((room, i) => (
                    <tr key={i} className="hover:bg-muted/30 transition-colors">
                      <td className="p-4 py-3 text-sm font-medium text-foreground">{room.location}</td>
                      <td className="p-4 py-3 text-sm font-medium text-foreground text-center">{room.logs}</td>
                      <td className="p-4 py-3 text-sm font-medium text-foreground text-center">{room.days}</td>
                      <td className="p-4 py-3 text-sm">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                          room.status === 'badged-green' ? 'bg-emerald-100 text-emerald-800' :
                          room.status === 'badged-yellow' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {room.status === 'badged-green' ? 'Healthy' : room.status === 'badged-yellow' ? 'Warning' : 'Critical'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6 flex flex-col">
          {/* Donut Chart */}
          <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex-1 flex flex-col">
            <h2 className="text-lg font-bold text-foreground mb-2">Fleet Health Overview</h2>
            <div className="flex-1 flex items-center justify-center min-h-[220px]">
              <div className="h-[200px] w-[200px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={fleetData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      stroke="none"
                    >
                      {fleetData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="ml-8 space-y-3">
                {fleetData.map((entry, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                    <span className="text-sm font-semibold text-foreground">{entry.name} {entry.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Area Chart */}
          <div className="bg-card rounded-xl border border-border shadow-sm p-5 flex-1 flex flex-col">
            <h2 className="text-lg font-bold text-foreground mb-6">Maintenance Volume Over Time (Last 30 Days)</h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" hide />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#4b5563' }} ticks={[0, 50, 100, 150, 200]} domain={[0, 200]} />
                  <Tooltip 
                    cursor={{ stroke: '#9ca3af', strokeWidth: 1, strokeDasharray: '3 3' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
