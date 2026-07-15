import { useState, useEffect } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { Link } from 'react-router-dom';
import { Search, ChevronDown, Calendar, User, Plus, X } from 'lucide-react';
import { api } from '../lib/api';

export default function Checklists() {
  const [checklists, setChecklists] = useState<any[]>([]);
  const [selectedCl, setSelectedCl] = useState<any>(null);

  // Filters State
  const [searchQuery, setSearchQuery] = usePersistentState('cl_search', '');
  const [dateFilter, setDateFilter] = usePersistentState('cl_date', 'All Time');
  const [locationFilter, setLocationFilter] = usePersistentState('cl_location', 'All Labs/Rooms');
  const [techFilter, setTechFilter] = usePersistentState('cl_tech', 'All Technicians');
  const [statusFilter, setStatusFilter] = usePersistentState<string | null>('cl_status', null);

  // Form State
  const [monitor, setMonitor] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [keyboard, setKeyboard] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [mouse, setMouse] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [cables, setCables] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Completed' | 'Pending' | 'Failed'>('Pending');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchChecklists = async () => {
    const data = await api.getChecklistsWithDetails();
    setChecklists(data);
  };

  useEffect(() => {
    fetchChecklists();
  }, []);

  useEffect(() => {
    if (selectedCl) {
      setMonitor(selectedCl.monitor_functioning || 'NA');
      setKeyboard(selectedCl.keyboard_working || 'NA');
      setMouse(selectedCl.mouse_working || 'NA');
      setCables(selectedCl.cables_tidy || 'NA');
      setNotes(selectedCl.notes || '');
      setStatus(selectedCl.status || 'Pending');
    }
  }, [selectedCl]);

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'Completed': return 'bg-emerald-100 text-emerald-800';
      case 'Pending': return 'bg-amber-200 text-amber-800';
      case 'Failed': return 'bg-red-200 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleUpdate = async () => {
    if (!selectedCl) return;
    setIsSubmitting(true);
    const updates = {
      workstation_id: selectedCl.workstation_id,
      monitor_functioning: monitor,
      keyboard_working: keyboard,
      mouse_working: mouse,
      cables_tidy: cables,
      notes: notes,
      status: status
    };
    
    const success = await api.upsertChecklist(updates);
    setIsSubmitting(false);
    
    if (success) {
      alert('Checklist updated successfully!');
      fetchChecklists();
      setSelectedCl({ ...selectedCl, ...updates });
    } else {
      alert('Failed to update checklist.');
    }
  };

  const renderRadio = (label: string, stateValue: string, setState: (val: any) => void) => {
    const groupName = label.replace(/\s+/g, '-').toLowerCase();
    return (
      <div className="flex items-center justify-between py-1">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <div className="flex items-center gap-4">
          {['Pass', 'Fail', 'NA'].map(opt => {
            const isActive = stateValue === opt;
            return (
              <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
                <input 
                  type="radio" 
                  name={groupName}
                  value={opt}
                  checked={isActive}
                  onChange={() => setState(opt)}
                  className="w-4 h-4 cursor-pointer accent-blue-600 focus:ring-blue-500"
                />
                <span className={`text-sm font-medium ${isActive ? 'text-foreground' : 'text-gray-500'}`}>{opt}</span>
              </label>
            );
          })}
        </div>
      </div>
    );
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return dateStr;
    }
  };

  const uniqueLocations = Array.from(new Set(checklists.map(c => c.location).filter(Boolean)));
  const uniqueTechs = Array.from(new Set(checklists.map(c => c.technician_name).filter(Boolean)));

  const filteredChecklists = checklists.filter(cl => {
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const wsId = cl.asset_tag || '';
      if (!wsId.toLowerCase().includes(q) && !cl.id.toLowerCase().includes(q)) return false;
    }

    // Date filter
    if (dateFilter !== 'All Time' && (cl.date_of_check || cl.created_at)) {
      const clDate = new Date(cl.date_of_check || cl.created_at);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - clDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (dateFilter === 'Last 7 Days' && diffDays > 7) return false;
      if (dateFilter === 'Last 30 Days' && diffDays > 30) return false;
    }

    // Location filter
    if (locationFilter !== 'All Labs/Rooms' && cl.location !== locationFilter) return false;

    // Tech filter
    if (techFilter !== 'All Technicians' && cl.technician_name !== techFilter) return false;

    // Status filter
    if (statusFilter && cl.status !== statusFilter) return false;

    return true;
  });

  return (
    <div className="w-full max-w-[1500px] mx-auto space-y-6">
      {/* Header */}
      <h1 className="text-[28px] font-bold tracking-tight text-foreground">Workstation Inspection Checklists</h1>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Column (List) */}
        <div className="flex-1 bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
          {/* Filters */}
          <div className="p-4 border-b border-border bg-gray-50/50 flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-foreground">Filter by</span>
              <div className="relative w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Checklists" 
                  className="w-full pl-9 pr-8 py-1.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-red-600 rounded-md transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-foreground">Filter by</span>
              <div className="flex gap-2">
                <div className="relative">
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="pl-3 pr-8 py-1.5 rounded-lg border border-border bg-background text-sm font-medium hover:bg-muted transition-colors appearance-none cursor-pointer outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="All Time">Date</option>
                    <option value="Last 7 Days">Last 7 Days</option>
                    <option value="Last 30 Days">Last 30 Days</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                
                <div className="relative">
                  <select
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    className="pl-3 pr-8 py-1.5 rounded-lg border border-border bg-background text-sm font-medium hover:bg-muted transition-colors appearance-none cursor-pointer outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="All Labs/Rooms">Lab/Room</option>
                    {uniqueLocations.map(loc => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={techFilter}
                    onChange={(e) => setTechFilter(e.target.value)}
                    className="pl-3 pr-8 py-1.5 rounded-lg border border-border bg-background text-sm font-medium hover:bg-muted transition-colors appearance-none cursor-pointer outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="All Technicians">Technician</option>
                    {uniqueTechs.map(tech => (
                      <option key={tech} value={tech}>{tech}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-foreground">Status</span>
              <div className="flex gap-2 p-1 border border-border rounded-lg bg-background">
                <span 
                  onClick={() => setStatusFilter(statusFilter === 'Completed' ? null : 'Completed')}
                  className={`px-2 py-0.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${statusFilter === 'Completed' ? 'bg-emerald-200/60 text-emerald-800' : 'text-muted-foreground hover:bg-muted'}`}
                >
                  Completed
                </span>
                <span 
                  onClick={() => setStatusFilter(statusFilter === 'Pending' ? null : 'Pending')}
                  className={`px-2 py-0.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${statusFilter === 'Pending' ? 'bg-amber-200/60 text-amber-800' : 'text-muted-foreground hover:bg-muted'}`}
                >
                  Pending
                </span>
              </div>
            </div>

            {(searchQuery || dateFilter !== 'All Time' || locationFilter !== 'All Labs/Rooms' || techFilter !== 'All Technicians' || statusFilter) && (
              <div className="flex flex-col gap-1 ml-auto">
                <button 
                  onClick={() => {
                    setSearchQuery('');
                    setDateFilter('All Time');
                    setLocationFilter('All Labs/Rooms');
                    setTechFilter('All Technicians');
                    setStatusFilter(null);
                  }}
                  className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-sm font-medium transition-colors border border-transparent hover:border-red-100"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>

          {/* Subheader */}
          <div className="px-4 py-3 flex justify-between items-center border-b border-border bg-white">
            <h2 className="text-lg font-bold text-foreground">Pending & Completed Lists</h2>
            <Link to="/checklists/new" className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm text-sm">
              <Plus className="w-4 h-4" />
              Create New Checklist
            </Link>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-border">
                  <th className="p-3 px-4 font-bold text-sm text-foreground">Check List ID</th>
                  <th className="p-3 px-4 font-bold text-sm text-foreground">Date</th>
                  <th className="p-3 px-4 font-bold text-sm text-foreground">Workstation ID</th>
                  <th className="p-3 px-4 font-bold text-sm text-foreground">Location</th>
                  <th className="p-3 px-4 font-bold text-sm text-foreground">Technician</th>
                  <th className="p-3 px-4 font-bold text-sm text-foreground">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {filteredChecklists.map((cl) => (
                  <tr 
                    key={cl.id} 
                    onClick={() => setSelectedCl(cl)}
                    className={`cursor-pointer hover:bg-muted/30 transition-colors ${selectedCl?.id === cl.id ? 'bg-blue-50/50' : ''}`}
                  >
                    <td className="p-3 px-4 text-sm font-medium text-foreground">CL-{cl.id.substring(0, 4)}</td>
                    <td className="p-3 px-4 text-sm font-medium text-foreground">{formatDisplayDate(cl.date_of_check || cl.created_at)}</td>
                    <td className="p-3 px-4 text-sm font-medium">
                      <span className="text-blue-600 hover:underline">{cl.asset_tag}</span>
                    </td>
                    <td className="p-3 px-4 text-sm font-medium text-foreground">{cl.location}</td>
                    <td className="p-3 px-4 text-sm font-medium text-foreground">{cl.technician_name}</td>
                    <td className="p-3 px-4 text-sm">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${getStatusColor(cl.status)}`}>
                        {cl.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredChecklists.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      No checklists found matching your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (Form Panel) */}
        <div className="w-full lg:w-[480px] bg-card rounded-xl border border-border shadow-sm flex flex-col overflow-hidden shrink-0">
          {!selectedCl ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center h-full">
              <Search className="w-12 h-12 mb-4 opacity-20" />
              <p>Select a checklist from the list<br/>to view or update details.</p>
            </div>
          ) : (
            <>
              <div className="p-5 border-b border-border flex justify-between items-center bg-gray-50/50">
                <h2 className="text-xl font-bold text-foreground">Run Checklist: {selectedCl.asset_tag}</h2>
                <select 
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className={`text-xs font-bold px-2 py-1 rounded-full outline-none appearance-none cursor-pointer ${getStatusColor(status)}`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>
              
              <div className="p-5 space-y-6 flex-1 overflow-auto">
                {/* Form Fields */}
                <div className="flex gap-4">
                  <div className="flex-1 space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">Inspected By</label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input 
                        type="text" 
                        disabled
                        value={selectedCl.technician_name || 'Unknown'}
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-gray-100 text-sm font-medium text-gray-700"
                      />
                    </div>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">Date</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        disabled
                        value={formatDisplayDate(selectedCl.date_of_check || selectedCl.created_at)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-gray-100 text-sm font-medium text-gray-700"
                      />
                      <Calendar className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Hardware Check */}
                <div className="space-y-3">
                  <h3 className="font-bold text-foreground text-[15px]">Hardware Inspection:</h3>
                  <div className="space-y-1.5 bg-gray-50/50 p-4 rounded-lg border border-border">
                    {renderRadio('Monitor functioning?', monitor, setMonitor)}
                    {renderRadio('Keyboard working?', keyboard, setKeyboard)}
                    {renderRadio('Mouse working?', mouse, setMouse)}
                    {renderRadio('Cables tidy?', cables, setCables)}
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1.5 pt-2">
                  <label className="text-sm font-semibold text-foreground">Notes</label>
                  <textarea 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full h-24 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm resize-none"
                  ></textarea>
                </div>
                
                <div className="flex items-center gap-3 pt-4 border-t border-border">
                  <button 
                    onClick={handleUpdate}
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg transition-colors shadow-sm text-sm disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Checklist'}
                  </button>
                  <button 
                    onClick={() => setSelectedCl(null)}
                    className="bg-white hover:bg-gray-50 text-foreground border border-border font-medium px-4 py-2 rounded-lg transition-colors shadow-sm text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
