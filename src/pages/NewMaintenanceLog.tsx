import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { api, type Workstation, type UserProfile, type LogStatus } from '../lib/api';

export default function NewMaintenanceLog() {
  const { id, logId } = useParams<{ id?: string, logId?: string }>();
  const navigate = useNavigate();

  const [workstations, setWorkstations] = useState<Workstation[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  const [selectedWsId, setSelectedWsId] = useState<string>(id || '');
  const [selectedTechnicians, setSelectedTechnicians] = useState<string[]>([]);
  const [problemDescription, setProblemDescription] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [logDate, setLogDate] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [status, setStatus] = useState<LogStatus>('Pending Parts');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.getWorkstations().then(data => {
      setWorkstations(data);
      if (!id && data.length > 0) setSelectedWsId(data[0].id);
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
        setSelectedTechnicians([`${matchedProfile.first_name} ${matchedProfile.last_name}`]);
      } else if (profilesData.length > 0) {
        setSelectedTechnicians([`${profilesData[0].first_name} ${profilesData[0].last_name}`]);
      }
    });
  }, [id]);

  useEffect(() => {
    if (logId) {
      api.getMaintenanceLogById(logId).then(log => {
        if (log) {
          setSelectedWsId(log.workstation_id);
          setSelectedTechnicians(log.technician_name.split(', '));
          setProblemDescription(log.problem_description || '');
          setActionTaken(log.action_taken === 'None' ? '' : (log.action_taken || ''));
          const d = new Date(log.date_of_fix || log.created_at);
          d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
          setLogDate(d.toISOString().slice(0, 16));
          
          setStatus(log.status as LogStatus);
        }
      });
    }
  }, [logId]);

  const selectedWs = workstations.find(ws => ws.id === selectedWsId);
  let parsedSpecs: any = {};
  if (selectedWs?.specifications && selectedWs.specifications !== '{}') {
    try {
      parsedSpecs = JSON.parse(selectedWs.specifications);
    } catch {
      // ignore
    }
  }
  const serialNumber = selectedWs?.serial_number || parsedSpecs.serialNumber || 'N/A';
  const location = selectedWs?.location || 'N/A';

  const handleSubmit = async () => {
    if (!selectedWsId || selectedTechnicians.length === 0 || !problemDescription || !logDate) {
      alert('Please fill out all required fields.');
      return;
    }

    setIsSubmitting(true);

    const logData = {
      workstation_id: selectedWsId,
      technician_name: selectedTechnicians.join(', '),
      date_of_fix: new Date(logDate).toISOString(),
      problem_description: problemDescription,
      action_taken: actionTaken || 'None',
      status: status
    };

    const success = logId 
      ? await api.updateMaintenanceLog(logId, logData)
      : await api.createMaintenanceLog(logData);
    setIsSubmitting(false);

    if (success) {
      navigate('/maintenance-logs');
    } else {
      alert('Failed to create maintenance log.');
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto space-y-6">
      <div className="bg-card rounded-xl border border-border shadow-sm p-8">
        <h2 className="text-xl font-bold text-foreground mb-6">
          {logId ? 'Edit Maintenance Log Entry' : 'Add New Maintenance Log Entry'}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-8">
          {/* Left Column */}
          <div className="space-y-8">
            
            {/* Workstation Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-foreground border-b border-border pb-2">Workstation Selection</h3>
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Workstation ID / Asset Tag <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select 
                    value={selectedWsId}
                    onChange={(e) => setSelectedWsId(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none"
                  >
                    {workstations.map(ws => (
                      <option key={ws.id} value={ws.id}>{ws.asset_tag}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs text-muted-foreground mb-2">Suggested selection for workstation</p>
                <div className="flex gap-4">
                  <div className="flex-1 space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">Serial Number</label>
                    <input type="text" disabled value={serialNumber} className="w-full px-3 py-2 rounded-lg border border-border bg-gray-100 text-sm text-gray-600" />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="text-sm font-semibold text-foreground">Location</label>
                    <input type="text" disabled value={location} className="w-full px-3 py-2 rounded-lg border border-border bg-gray-100 text-sm text-gray-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Team */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-foreground border-b border-border pb-2">Team</h3>
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Assigned Technician(s) <span className="text-red-500">*</span></label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {profiles.map(p => {
                    const name = `${p.first_name} ${p.last_name}`;
                    const isSelected = selectedTechnicians.includes(name);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedTechnicians(selectedTechnicians.filter(t => t !== name));
                          } else {
                            setSelectedTechnicians([...selectedTechnicians, name]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
                          isSelected 
                            ? 'bg-blue-50 text-blue-700 border-blue-200' 
                            : 'bg-background text-muted-foreground border-border hover:bg-muted'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Resolution */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-foreground border-b border-border pb-2">Resolution</h3>
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Action Taken (Optional)</label>
                <textarea 
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  className="w-full h-24 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm resize-none"
                ></textarea>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : (logId ? 'Save Changes' : 'Submit Log')}
                </button>
              <Link to="/maintenance-logs" className="bg-white hover:bg-gray-50 text-foreground border border-border font-medium px-5 py-2 rounded-lg transition-colors shadow-sm text-sm">
                Cancel
              </Link>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-8">
            
            {/* Log Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-foreground border-b border-border pb-2">Log Details</h3>
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Description <span className="text-red-500">*</span></label>
                <textarea 
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  className="w-full h-20 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm resize-none"
                ></textarea>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Log Date & Time <span className="text-red-500">*</span></label>
                <div className="flex gap-2">
                  <input 
                    type="date" 
                    value={logDate.split('T')[0]}
                    onChange={(e) => setLogDate(`${e.target.value}T${logDate.split('T')[1] || '12:00'}`)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                  />
                  <input 
                    type="time" 
                    value={logDate.split('T')[1] || ''}
                    onChange={(e) => setLogDate(`${logDate.split('T')[0]}T${e.target.value}`)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
                  />
                </div>
              </div>
            </div>

            {/* Log Status */}
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">Log Status <span className="text-red-500">*</span></label>
                <div className="relative w-full max-w-xs">
                  <select 
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none font-medium"
                  >
                    <option value="Ongoing">Ongoing</option>
                    <option value="Pending Parts">Pending Parts</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Decommissioned">Decommissioned</option>
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
