import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, type Workstation, type MaintenanceLog, type Checklist } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Check, X, Minus, Pencil, Save, FileText, FileSpreadsheet } from 'lucide-react';

function LogCard({ log }: { log: MaintenanceLog }) {
  const getStatusStyle = (status: string) => {
    if (status === 'Resolved') return 'bg-emerald-50 text-emerald-700';
    if (status === 'Pending Parts') return 'bg-amber-50 text-amber-700';
    return 'bg-gray-50 text-gray-700';
  };

  const formattedDate = new Date(log.date_of_fix).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });

  return (
    <Card className="rounded-xl shadow-sm border-border p-6 bg-card">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="font-bold text-lg leading-tight">{formattedDate}</h3>
          <p className="text-sm text-muted-foreground mt-0.5">{log.technician_name}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(log.status)}`}>
            {log.status}
          </span>
          <Link to={`/maintenance-logs/${log.id}/edit`} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
            <Pencil className="w-3 h-3" /> Edit Log
          </Link>
        </div>
      </div>

      <div className="mb-4">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Description</h4>
        <p className="text-foreground text-sm">{log.problem_description}</p>
      </div>

      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Action Taken</h4>
        <p className="text-foreground text-sm">{log.action_taken}</p>
      </div>
    </Card>
  );
}

function ChecklistCard({ checklist, workstationId }: { checklist: Checklist | null, workstationId: string }) {
  if (!checklist) {
    return (
      <Card className="rounded-xl shadow-sm border-border p-6 bg-card sticky top-6">
        <h3 className="font-bold text-lg mb-4">Current Hardware Status</h3>
        <div className="text-center py-8 text-muted-foreground text-sm">
          No hardware inspection on record.
          <Link to={`/checklists/new?workstationId=${workstationId}`} className="block mt-4 text-blue-600 hover:underline font-medium">
            + Create Checklist
          </Link>
        </div>
      </Card>
    );
  }

  const renderStatusIcon = (status: string) => {
    if (status === 'Pass') return <Check className="w-5 h-5 text-emerald-500 bg-emerald-50 rounded-full p-0.5" />;
    if (status === 'Fail') return <X className="w-5 h-5 text-red-500 bg-red-50 rounded-full p-0.5" />;
    return <Minus className="w-5 h-5 text-gray-400 bg-gray-50 rounded-full p-0.5" />;
  };

  const getChecklistStyle = (status: string) => {
    if (status === 'Completed') return 'bg-emerald-100 text-emerald-800';
    if (status === 'Pending') return 'bg-amber-100 text-amber-800';
    return 'bg-red-100 text-red-800';
  };

  const checkDate = new Date(checklist.date_of_check || checklist.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });

  return (
    <Card className="rounded-xl shadow-sm border-border p-6 bg-card sticky top-6">
      <div className="flex justify-between items-start mb-6 border-b border-border pb-4">
        <div>
          <h3 className="font-bold text-lg">Current Hardware Status</h3>
          <p className="text-xs text-muted-foreground mt-1">Last checked: {checkDate}</p>
          <p className="text-xs text-muted-foreground">By: {checklist.technician_name}</p>
        </div>
        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getChecklistStyle(checklist.status)}`}>
          {checklist.status}
        </span>
      </div>

      <div className="space-y-4 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">Monitor functioning?</span>
          <div className="flex items-center gap-2 text-sm font-semibold">
            {checklist.monitor_functioning} {renderStatusIcon(checklist.monitor_functioning)}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">Keyboard working?</span>
          <div className="flex items-center gap-2 text-sm font-semibold">
            {checklist.keyboard_working} {renderStatusIcon(checklist.keyboard_working)}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">Mouse working?</span>
          <div className="flex items-center gap-2 text-sm font-semibold">
            {checklist.mouse_working} {renderStatusIcon(checklist.mouse_working)}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">Cables tidy?</span>
          <div className="flex items-center gap-2 text-sm font-semibold">
            {checklist.cables_tidy} {renderStatusIcon(checklist.cables_tidy)}
          </div>
        </div>
      </div>

      {checklist.notes && (
        <div className="mt-4 pt-4 border-t border-border bg-gray-50/50 -mx-6 px-6 -mb-6 pb-6 rounded-b-xl">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Inspection Notes</h4>
          <p className="text-foreground text-sm italic">{checklist.notes}</p>
        </div>
      )}
    </Card>
  );
}

export default function WorkstationDetails() {
  const { id } = useParams<{ id: string }>();
  const [workstation, setWorkstation] = useState<Workstation | null>(null);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [checklist, setChecklist] = useState<Checklist | null>(null);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [locations, setLocations] = useState<string[]>([]);
  const [editForm, setEditForm] = useState({
    asset_tag: '',
    location: '',
    status: '',
    cpu: '',
    ram: '',
    os: '',
    serial: ''
  });

  useEffect(() => {
    if (id) {
      api.getWorkstationById(id).then(ws => {
        if (ws) {
          setWorkstation(ws);
          
          let specs: any = {};
          if (ws.specifications && ws.specifications !== '{}') {
            try {
              specs = JSON.parse(ws.specifications);
            } catch (e) {
              // fallback
            }
          }

          setEditForm({
            asset_tag: ws.asset_tag,
            location: ws.location,
            status: ws.status,
            cpu: ws.cpu || specs.cpu || '',
            ram: ws.ram || specs.ram || '',
            os: ws.os || specs.os || '',
            serial: ws.serial_number || specs.serialNumber || ''
          });
        }
      });
      api.getLogsByWorkstation(id).then(setLogs);
      api.getChecklistByWorkstation(id).then(c => setChecklist(c || null));
      api.getLocations().then(setLocations);
    }
  }, [id]);

  const handleSave = async () => {
    if (!id || !workstation) return;
    setIsSaving(true);
    
    const updates: Partial<Workstation> = {
      asset_tag: editForm.asset_tag,
      location: editForm.location,
      status: editForm.status as any,
      cpu: editForm.cpu,
      ram: editForm.ram,
      os: editForm.os,
      serial_number: editForm.serial,
      specifications: '{}' // Deprecated
    };

    const success = await api.updateWorkstation(id, updates);
    setIsSaving(false);
    
    if (success) {
      setWorkstation({ ...workstation, ...updates });
      setIsEditing(false);
    } else {
      alert('Failed to update workstation.');
    }
  };

  const handleExportPDF = () => {
    if (!workstation) return;
    import('jspdf').then(jsPDFModule => {
      const jsPDF = jsPDFModule.default;
      import('jspdf-autotable').then(autoTableModule => {
        const autoTable = autoTableModule.default;
        const doc = new jsPDF();
        
        doc.text(`Maintenance Report: ${workstation.asset_tag}`, 14, 15);
        doc.setFontSize(10);
        doc.text(`Location: ${workstation.location} | Device: ${workstation.device_type}`, 14, 22);

        const tableData = logs.map(log => [
          new Date(log.date_of_fix || log.created_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
          log.problem_description || 'N/A',
          log.action_taken || 'N/A',
          log.status,
          log.technician_name || 'N/A'
        ]);

        autoTable(doc, {
          startY: 30,
          head: [['Date', 'Problem', 'Action Taken', 'Status', 'Technician']],
          body: tableData,
        });

        doc.save(`${workstation.asset_tag}_report.pdf`);
      });
    });
  };

  const handleExportExcel = () => {
    if (!workstation) return;
    import('xlsx').then(XLSX => {
      const exportData = logs.map(log => ({
        Date: new Date(log.date_of_fix || log.created_at).toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        Problem: log.problem_description || 'N/A',
        'Action Taken': log.action_taken || 'N/A',
        Status: log.status,
        Technician: log.technician_name || 'N/A'
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance Logs");
      XLSX.writeFile(workbook, `${workstation.asset_tag}_report.xlsx`);
    });
  };

  if (!workstation) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Down': return 'bg-red-50 text-red-700 border-red-200';
      case 'Maintenance': return 'bg-blue-50 text-blue-700 border-blue-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  let specs: any = {};
  if (workstation.specifications && workstation.specifications !== '{}') {
    try {
      specs = JSON.parse(workstation.specifications);
    } catch (e) {
      // fallback
    }
  }

  const cpu = workstation.cpu || specs.cpu || 'Unknown';
  const ram = workstation.ram || specs.ram || 'Unknown';
  const os = workstation.os || specs.os || 'Unknown';
  const serial = workstation.serial_number || specs.serialNumber || 'Unknown';
  const addedDate = workstation.purchase_date 
    ? new Date(workstation.purchase_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : (specs.purchaseDate ? new Date(specs.purchaseDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : new Date(workstation.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));

  return (
    <div className="max-w-[1200px] mx-auto pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">Workstation Profile</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Full maintenance and hardware record</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={handleExportPDF} className="flex items-center gap-1.5 px-3 h-9 bg-red-50 text-red-600 hover:bg-red-100 font-medium rounded-xl transition-colors border border-red-200 text-sm shadow-sm">
            <FileText className="w-4 h-4" />
            PDF
          </button>
          <button onClick={handleExportExcel} className="flex items-center gap-1.5 px-3 h-9 bg-green-50 text-green-700 hover:bg-green-100 font-medium rounded-xl transition-colors border border-green-200 text-sm shadow-sm">
            <FileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
          {!isEditing && (
            <Button 
              onClick={() => setIsEditing(true)}
              variant="outline" 
              className="rounded-xl px-4 h-9 font-medium bg-transparent text-foreground hover:bg-muted shadow-none"
            >
              <Pencil className="w-4 h-4 mr-2" /> Edit Profile
            </Button>
          )}
          <Link to={`/checklists/new?workstationId=${workstation.id}`}>
            <Button variant="outline" className="rounded-xl px-4 h-9 font-medium bg-transparent text-foreground hover:bg-muted shadow-none">
              Update Checklist
            </Button>
          </Link>
          <Link to={`/workstation/${workstation.id}/log/new`}>
            <Button className="rounded-xl px-4 h-9 font-medium shadow-none bg-blue-600 hover:bg-blue-700 text-white">
              + Log a fix
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (Workstation Details & Logs) */}
        <div className="lg:col-span-8">
          <Card className="rounded-xl shadow-sm border-border p-6 mb-8 bg-card relative overflow-visible">
            {isEditing ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Asset Tag</label>
                    <input 
                      type="text" 
                      value={editForm.asset_tag}
                      onChange={e => setEditForm({...editForm, asset_tag: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Status</label>
                    <select 
                      value={editForm.status}
                      onChange={e => setEditForm({...editForm, status: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="Down">Down</option>
                      <option value="Maintenance">Maintenance</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Location</label>
                    <select 
                      value={editForm.location}
                      onChange={e => setEditForm({...editForm, location: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm bg-white"
                    >
                      {locations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Serial Number</label>
                    <input 
                      type="text" 
                      value={editForm.serial}
                      onChange={e => setEditForm({...editForm, serial: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">CPU</label>
                    <input 
                      type="text" 
                      value={editForm.cpu}
                      onChange={e => setEditForm({...editForm, cpu: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">RAM</label>
                    <input 
                      type="text" 
                      value={editForm.ram}
                      onChange={e => setEditForm({...editForm, ram: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">OS</label>
                    <input 
                      type="text" 
                      value={editForm.os}
                      onChange={e => setEditForm({...editForm, os: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4 justify-end border-t border-border/50">
                  <Button variant="outline" onClick={() => setIsEditing(false)} className="rounded-lg shadow-none">Cancel</Button>
                  <Button onClick={handleSave} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-none">
                    <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2">{workstation.asset_tag}</h2>
                    <p className="text-muted-foreground text-sm">
                      {workstation.location} {serial !== 'Unknown' && `· Serial ${serial}`}
                    </p>
                  </div>
                  <div className={`inline-flex px-3 py-1 rounded-full border text-xs font-semibold ${getStatusStyle(workstation.status)}`}>
                    {workstation.status}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4 mt-8 pt-6 border-t border-border/50">
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">CPU</div>
                    <div className="text-sm font-medium">{cpu}</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">RAM</div>
                    <div className="text-sm font-medium">{ram}</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">OS</div>
                    <div className="text-sm font-medium">{os}</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Added</div>
                    <div className="text-sm font-medium">{addedDate}</div>
                  </div>
                </div>
              </>
            )}
          </Card>

          <div className="relative mb-8 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-dashed border-border" />
            </div>
            <div className="absolute left-0 w-3 h-3 rounded-full border border-border bg-background -ml-1.5" />
            <div className="absolute right-0 w-3 h-3 rounded-full border border-border bg-background -mr-1.5" />
          </div>

          <h3 className="text-lg font-bold mb-4">Maintenance History</h3>
          {logs.length === 0 ? (
            <Card className="border-dashed bg-transparent shadow-none">
              <div className="p-12 text-center text-muted-foreground text-sm">
                No maintenance logs found for this workstation.
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {logs.sort((a, b) => new Date(b.date_of_fix).getTime() - new Date(a.date_of_fix).getTime()).map(log => (
                <LogCard key={log.id} log={log} />
              ))}
            </div>
          )}
        </div>

        {/* Right Column (Checklist) */}
        <div className="lg:col-span-4">
          <ChecklistCard checklist={checklist} workstationId={workstation.id} />
        </div>
      </div>
    </div>
  );
}
