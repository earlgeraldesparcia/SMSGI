import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, ChevronDown, Monitor } from 'lucide-react';
import { api } from '../lib/api';

export default function NewWorkstation() {
  const [assetTag, setAssetTag] = useState('');
  const [deviceType, setDeviceType] = useState('PC');
  const [customType, setCustomType] = useState('');
  const [locations, setLocations] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [isAddingLocation, setIsAddingLocation] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [initialStatus, setInitialStatus] = useState('Active');
  
  const [serialNumber, setSerialNumber] = useState('');
  const [cpu, setCpu] = useState('');
  const [ram, setRam] = useState('');
  const [storage, setStorage] = useState('');
  const [gpu, setGpu] = useState('');
  const [os, setOs] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!assetTag || !selectedLocation) {
      alert('Asset Tag and Location are required.');
      return;
    }

    setIsSubmitting(true);
    
    const finalType = deviceType === 'Others' ? customType : deviceType;
    const fullAssetTag = `${selectedLocation}-${finalType}-${assetTag}`.toUpperCase();

    const success = await api.createWorkstation({
      asset_tag: fullAssetTag,
      location: selectedLocation,
      status: initialStatus as any,
      device_type: finalType,
      serial_number: serialNumber,
      cpu: cpu,
      ram: ram,
      storage: storage,
      gpu: gpu,
      os: os,
      purchase_date: purchaseDate ? new Date(purchaseDate).toISOString() : undefined,
      notes: notes,
      specifications: '{}' // Deprecated
    });

    setIsSubmitting(false);
    if (success) {
      navigate('/workstations');
    } else {
      alert('Failed to create workstation. Please check console for errors.');
    }
  };

  useEffect(() => {
    async function loadLocations() {
      const dbLocations = await api.getLocations();
      setLocations(dbLocations);
      if (dbLocations.length > 0 && !dbLocations.includes(selectedLocation)) {
        setSelectedLocation(dbLocations[0]);
      } else if (dbLocations.length === 0) {
        setSelectedLocation('');
      }
    }
    loadLocations();
  }, []);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-foreground">Workstation Asset Management</h1>
        <p className="text-muted-foreground mt-1 text-sm">Welcome back, John! (Technician)</p>
      </div>

      <h2 className="text-2xl font-bold text-foreground">Add New Workstation Form</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Device Information */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground mb-4">Device Information</h3>
          
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Asset Tag Suffix<span className="text-red-500">*</span></label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-border bg-muted text-muted-foreground text-sm uppercase">
                {selectedLocation || '[Loc]'}-{deviceType === 'Others' ? (customType || '[Type]') : deviceType}-
              </span>
              <input 
                type="text" 
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value.toUpperCase())}
                className="flex-1 min-w-0 px-3 py-2 rounded-r-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm uppercase placeholder:normal-case"
                placeholder="e.g. 01"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Type<span className="text-red-500">*</span></label>
            <div className="relative">
              <select 
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value)}
                className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none"
              >
                <option value="PC">PC</option>
                <option value="LAPTOP">LAPTOP</option>
                <option value="Others">Others</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
            {deviceType === 'Others' && (
              <input 
                type="text" 
                placeholder="Specify custom type..."
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className="w-full px-3 py-2 mt-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Location<span className="text-red-500">*</span></label>
            {isAddingLocation ? (
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="New location name" 
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                  autoFocus
                />
                <button 
                  onClick={async () => {
                    const locName = newLocation.trim();
                    if (locName) {
                      const success = await api.addLocation(locName);
                      if (success) {
                        setLocations([...locations, locName]);
                        setSelectedLocation(locName);
                        setNewLocation('');
                        setIsAddingLocation(false);
                      }
                    }
                  }}
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  Add
                </button>
                <button 
                  onClick={() => setIsAddingLocation(false)}
                  className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="relative">
                <select 
                  value={selectedLocation}
                  onChange={(e) => {
                    if (e.target.value === '__add__') {
                      setIsAddingLocation(true);
                    } else {
                      setSelectedLocation(e.target.value);
                    }
                  }}
                  className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none"
                >
                  {locations.length === 0 && <option value="" disabled>No locations found</option>}
                  {locations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                  <option value="__add__" className="text-blue-600 font-medium">+ Add Location</option>
                </select>
                <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Serial Number</label>
            <input 
              type="text" 
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Initial Device Status</label>
            <div className="relative">
              <select 
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value)}
                className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm appearance-none"
              >
                <option value="Active">Active</option>
                <option value="Down">Down</option>
                <option value="Maintenance">Under Maintenance</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Purchase Date</label>
            <div className="relative">
              <input 
                type="text" 
                value={purchaseDate ? formatDate(purchaseDate) : ''}
                placeholder="Select date"
                readOnly
                className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
              />
              <input 
                type="date" 
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Calendar className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Specifications */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground mb-4">Specifications</h3>
          
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">CPU</label>
            <input 
              type="text" 
              value={cpu}
              onChange={(e) => setCpu(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">RAM</label>
            <input 
              type="text" 
              value={ram}
              onChange={(e) => setRam(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Storage</label>
            <input 
              type="text" 
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Graphics Card</label>
            <input 
              type="text" 
              value={gpu}
              onChange={(e) => setGpu(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">Operating System</label>
            <input 
              type="text" 
              value={os}
              onChange={(e) => setOs(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm" 
            />
          </div>
        </div>


      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
        {/* Notes & Documentation */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6 flex flex-col space-y-4">
          <h3 className="text-lg font-bold text-foreground mb-4 shrink-0">Notes & Documentation</h3>
          
          <div className="flex-1 flex flex-col space-y-1.5">
            <textarea 
              placeholder="General Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex-1 w-full p-4 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm resize-none"
            ></textarea>
          </div>
        </div>

        {/* Asset ID Preview & Actions */}
        <div className="bg-card rounded-xl border border-border shadow-sm p-6 flex flex-col space-y-6">
          <div className="w-full">
            <h3 className="text-lg font-bold text-foreground mb-6">Asset ID Preview</h3>
            
            <h2 className="text-3xl font-bold text-foreground mb-6 bg-secondary/5 px-4 py-3 rounded-lg border border-secondary/10 inline-block break-all">
              {assetTag ? `${selectedLocation || '[Loc]'}-${deviceType === 'Others' ? (customType || '[Type]') : deviceType}-${assetTag}`.toUpperCase() : 'Pending Asset ID'}
            </h2>
            
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-12">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-foreground">Device Type</span>
                  <div className="flex items-center gap-2">
                    <Monitor className="w-5 h-5 text-blue-600" />
                    <span className="text-sm font-medium">{deviceType === 'Others' ? (customType || 'Custom') : deviceType}</span>
                  </div>
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-foreground">Location</span>
                  <span className="text-sm font-medium text-muted-foreground">{selectedLocation}</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-foreground">Final Device Status</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold w-fit ${
                  initialStatus === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                  initialStatus === 'Down' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {initialStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-6 mt-auto border-t border-border">
            <button 
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg transition-colors shadow-sm text-sm text-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Workstation'}
            </button>
            <Link to="/workstations" className="flex-1 bg-white hover:bg-gray-50 text-foreground border border-border font-medium px-4 py-2.5 rounded-lg transition-colors shadow-sm text-sm text-center">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
