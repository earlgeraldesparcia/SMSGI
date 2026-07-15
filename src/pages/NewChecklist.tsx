import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, User, Plus } from 'lucide-react';
import { api, type Workstation, type UserProfile } from '../lib/api';

export default function NewChecklist() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialWsId = searchParams.get('workstationId');
  
  const [workstations, setWorkstations] = useState<Workstation[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  const [selectedWsId, setSelectedWsId] = useState<string>('');
  const [technicianName, setTechnicianName] = useState('');
  const [checkDate, setCheckDate] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });

  const [monitor, setMonitor] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [keyboard, setKeyboard] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [mouse, setMouse] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [cables, setCables] = useState<'Pass' | 'Fail' | 'NA'>('NA');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Completed' | 'Pending' | 'Failed'>('Pending');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.getWorkstations().then(data => {
      setWorkstations(data);
      if (initialWsId && data.some(ws => ws.id === initialWsId)) {
        setSelectedWsId(initialWsId);
      } else if (data.length > 0) {
        setSelectedWsId(data[0].id);
      }
    });
    Promise.all([
      api.getAllProfiles(),
      api.getSession()
    ]).then(([profilesData, sessionData]) => {
      setProfiles(profilesData);
      
      const user = sessionData?.data?.session?.user;
      let matchedProfile = null;
      
      if (user) {
        matchedProfile = profilesData.find(p => p.id === user.id);
      }
      
      if (matchedProfile) {
        setTechnicianName(`${matchedProfile.first_name} ${matchedProfile.last_name}`);
      } else if (profilesData.length > 0) {
        setTechnicianName(`${profilesData[0].first_name} ${profilesData[0].last_name}`);
      }
    });
  }, []);

  const selectedWs = workstations.find(ws => ws.id === selectedWsId);

  const handleSubmit = async () => {
    if (!selectedWsId || !technicianName) {
      alert('Please select a workstation and a technician.');
      return;
    }

    setIsSubmitting(true);
    const updates = {
      workstation_id: selectedWsId,
      monitor_functioning: monitor,
      keyboard_working: keyboard,
      mouse_working: mouse,
      cables_tidy: cables,
      notes: notes,
      status: status,
      technician_name: technicianName,
      date_of_check: new Date(checkDate).toISOString()
    };
    
    const success = await api.upsertChecklist(updates);
    setIsSubmitting(false);
    
    if (success) {
      navigate('/checklists');
    } else {
      alert('Failed to save checklist.');
    }
  };

  const renderRadio = (label: string, stateValue: string, setState: (val: any) => void) => {
    const groupName = label.replace(/\s+/g, '-').toLowerCase();
    return (
      <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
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

  return (
    <div className="w-full max-w-[900px] mx-auto space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-foreground flex items-center gap-2">
          <Plus className="w-6 h-6" /> Create / Update Checklist
        </h1>
        <p className="text-muted-foreground mt-1">
          Perform a hardware inspection on a workstation. (1 checklist per workstation limit)
        </p>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm p-6 lg:p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
          {/* Left Column: Association */}
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-foreground border-b border-border pb-2">Checklist Details</h2>
            
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Workstation <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select 
                    value={selectedWsId}
                    onChange={(e) => setSelectedWsId(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
                  >
                    {workstations.map(ws => (
                      <option key={ws.id} value={ws.id}>{ws.asset_tag}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Location</label>
                <input type="text" disabled value={selectedWs?.location || 'N/A'} className="w-full px-3 py-2 rounded-lg border border-border bg-gray-100 text-sm text-gray-600 font-medium" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Technician <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select 
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
                  >
                    {profiles.map(p => (
                      <option key={p.id} value={`${p.first_name} ${p.last_name}`}>
                        {p.first_name} {p.last_name}
                      </option>
                    ))}
                  </select>
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Date & Time</label>
                <div className="relative">
                  <input 
                    type="datetime-local" 
                    value={checkDate}
                    onChange={(e) => setCheckDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-medium" 
                  />
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Status</label>
                <div className="relative">
                  <select 
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                    <option value="Failed">Failed</option>
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Hardware Checks */}
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-foreground border-b border-border pb-2">Hardware Inspection</h2>
            
            <div className="space-y-2 bg-gray-50/50 p-4 rounded-lg border border-border">
              {renderRadio('Monitor functioning?', monitor, setMonitor)}
              {renderRadio('Keyboard working?', keyboard, setKeyboard)}
              {renderRadio('Mouse working?', mouse, setMouse)}
              {renderRadio('Cables tidy?', cables, setCables)}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-foreground">Notes</label>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional details..."
                className="w-full h-24 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm resize-none"
              ></textarea>
            </div>
            
            <div className="flex items-center gap-3 pt-4">
              <button 
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg transition-colors shadow-sm text-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save Checklist'}
              </button>
              <Link to="/checklists" className="bg-white hover:bg-gray-50 text-foreground border border-border font-medium px-6 py-2.5 rounded-lg transition-colors shadow-sm text-sm">
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
