import { useState, useEffect } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { Link, useSearchParams } from 'react-router-dom';
import { api, type Workstation, type MaintenanceLog } from '../lib/api';
import { Search, ChevronDown, ArrowUpDown, Trash2, Plus } from 'lucide-react';

export default function Workstations() {
  const [workstations, setWorkstations] = useState<Workstation[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [user, setUser] = useState<any>(null);

  // Filter states
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [searchQuery, setSearchQuery] = usePersistentState('ws_search', initialSearch);
  const [statusFilter, setStatusFilter] = usePersistentState('ws_status', '');

  useEffect(() => {
    if (initialSearch) {
      setSearchQuery(initialSearch);
    }
  }, [initialSearch]);
  const [locationFilter, setLocationFilter] = usePersistentState('ws_location', '');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortDirection, setSortDirection] = usePersistentState<'asc' | 'desc'>('ws_sort', 'asc');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    api.getSession().then(({ data }) => setUser(data?.session?.user));
    api.getWorkstations().then(setWorkstations);
    api.getLocations().then(setLocations);
    api.getAllLogs().then(setLogs);
  }, []);

  const filteredWorkstations = workstations.filter(ws => {
    const matchesSearch = ws.asset_tag.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (ws.location || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter ? ws.status === statusFilter : true;
    const matchesLocation = locationFilter ? ws.location === locationFilter : true;
    return matchesSearch && matchesStatus && matchesLocation;
  }).sort((a, b) => {
    if (sortDirection === 'asc') {
      return a.asset_tag.localeCompare(b.asset_tag);
    } else {
      return b.asset_tag.localeCompare(a.asset_tag);
    }
  });

  const toggleSort = () => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');

  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredWorkstations.map(ws => ws.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    let successCount = 0;
    for (const id of selectedIds) {
      const success = await api.deleteWorkstation(id);
      if (success) successCount++;
    }

    if (successCount > 0) {
      setWorkstations(prev => prev.filter(ws => !selectedIds.has(ws.id)));
      setSelectedIds(new Set());
    }
    setIsDeleting(false);
    setIsDeleteModalOpen(false);
  };

  const firstName = user?.user_metadata?.first_name || 'Guest';
  const role = user?.user_metadata?.role || 'Technician';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-emerald-100 text-emerald-800';
      case 'Down': return 'bg-red-200 text-red-800';
      case 'Maintenance': return 'bg-amber-100 text-amber-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getMockType = (ws: Workstation) => {
    if (ws.device_type) return ws.device_type;
    
    // Fallback logic for old data
    if (ws.location?.includes('Lab 3A')) return 'PC';
    if (ws.location?.includes('Office')) return 'Laptop';
    if (ws.asset_tag?.includes('ADMIN')) return 'Laptop';
    if (ws.location?.includes('Room 101') && ws.asset_tag?.includes('13')) return 'OS Stata';
    return ws.location?.includes('Lab') ? 'PC' : 'Laptop';
  };

  const getSpec = (ws: Workstation, key: 'cpu' | 'ram' | 'storage') => {
    if (ws[key]) return ws[key];

    // Fallback logic for old data
    if (!ws.specifications) return '-';
    try {
      const specs = JSON.parse(ws.specifications);
      return specs[key] && specs[key].toUpperCase() !== 'NONE' && specs[key].toUpperCase() !== 'N/A' 
        ? specs[key] 
        : '-';
    } catch {
      return '-';
    }
  };

  return (
    <div className="w-full max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground">Workstation Asset Management</h1>
          <p className="text-muted-foreground mt-1 text-sm">Welcome back, {firstName}! ({role})</p>
        </div>
        <Link to="/workstation/new" className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          Add Workstation
        </Link>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="p-3 border-b border-border flex flex-wrap gap-3 items-center bg-gray-50/50">
          <div className="relative flex-1 min-w-[200px] max-w-[280px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search asset or location..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
            />
          </div>
          
          <div className="flex gap-2">
            <div className="relative">
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-medium appearance-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Down">Down</option>
                <option value="Maintenance">Maintenance</option>
              </select>
              <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select 
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-medium appearance-none cursor-pointer"
              >
                <option value="">All Locations</option>
                {locations.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            
            {(searchQuery || statusFilter || locationFilter) && (
              <button 
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('');
                  setLocationFilter('');
                  if (searchParams.has('search')) {
                    searchParams.delete('search');
                    setSearchParams(searchParams);
                  }
                }}
                className="px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 text-sm font-medium transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex gap-2 ml-auto">
            <button onClick={toggleSort} className="p-2 rounded-lg border border-border bg-background hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
              <ArrowUpDown className={`w-4 h-4 transition-transform ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
            </button>
            <button 
              onClick={() => setIsDeleteModalOpen(true)} 
              disabled={selectedIds.size === 0} 
              className={`p-2 rounded-lg border border-border bg-background transition-colors ${selectedIds.size === 0 ? 'opacity-50 cursor-not-allowed text-muted-foreground' : 'text-red-500 hover:bg-red-50 hover:border-red-200'}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-border bg-gray-50/50">
                <th className="p-4 font-semibold text-sm w-12 text-center">
                  <input 
                    type="checkbox" 
                    className="rounded border-gray-300 w-4 h-4 accent-blue-600"
                    checked={filteredWorkstations.length > 0 && selectedIds.size === filteredWorkstations.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th onClick={toggleSort} className="p-4 font-semibold text-sm cursor-pointer hover:bg-muted/50 transition-colors whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    Asset Tag <ArrowUpDown className={`w-3 h-3 text-muted-foreground transition-transform ${sortDirection === 'desc' ? 'rotate-180' : ''}`} />
                  </div>
                </th>
                <th className="p-4 font-semibold text-sm">Type</th>
                <th className="p-4 font-semibold text-sm">Location</th>
                <th className="p-4 font-semibold text-sm">CPU</th>
                <th className="p-4 font-semibold text-sm">RAM</th>
                <th className="p-4 font-semibold text-sm">Storage</th>
                <th className="p-4 font-semibold text-sm">Current Status</th>
                <th className="p-4 font-semibold text-sm whitespace-nowrap">Last Maintained Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredWorkstations.map((ws) => (
                <tr key={ws.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="p-4 text-center">
                    <input 
                      type="checkbox" 
                      className="rounded border-gray-300 w-4 h-4 accent-blue-600"
                      checked={selectedIds.has(ws.id)}
                      onChange={() => toggleSelect(ws.id)}
                    />
                  </td>
                  <td className="p-4">
                    <Link to={`/workstation/${ws.id}`} className="text-blue-600 font-medium hover:underline text-sm uppercase">
                      {ws.asset_tag}
                    </Link>
                  </td>
                  <td className="p-4 text-sm font-medium text-foreground">
                    {getMockType(ws)}
                  </td>
                  <td className="p-4 text-sm text-foreground">{ws.location}</td>
                  <td className="p-4 text-sm text-foreground whitespace-nowrap">{getSpec(ws, 'cpu')}</td>
                  <td className="p-4 text-sm text-foreground whitespace-nowrap">{getSpec(ws, 'ram')}</td>
                  <td className="p-4 text-sm text-foreground whitespace-nowrap">{getSpec(ws, 'storage')}</td>
                  <td className="p-4 text-sm">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(ws.status)}`}>
                      {ws.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm font-medium text-foreground">
                    {(() => {
                      const wsLog = logs.find(l => l.workstation_id === ws.id);
                      if (wsLog) {
                        return new Date(wsLog.date_of_fix).toLocaleDateString('en-US', {
                          month: 'short',
                          day: '2-digit',
                          year: 'numeric'
                        });
                      }
                      return '-';
                    })()}
                  </td>
                </tr>
              ))}
              {filteredWorkstations.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-muted-foreground">
                    No workstations match your filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border">
            <div className="p-6">
              <h3 className="text-lg font-bold text-foreground mb-2">Delete Workstations</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Are you sure you want to delete {selectedIds.size} workstation(s)? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted border border-border rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex items-center gap-2"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
