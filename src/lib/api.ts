import { supabase } from './supabase';

export type WorkstationStatus = 'Active' | 'Down' | 'Maintenance';
export type LogStatus = 'Resolved' | 'Pending Parts' | 'Ongoing' | 'Decommissioned';

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

export interface Workstation {
  id: string;
  asset_tag: string;
  location: string;
  status: WorkstationStatus;
  
  device_type?: string;
  serial_number?: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  gpu?: string;
  os?: string;
  purchase_date?: string;
  notes?: string;

  specifications: string; // Deprecated
  created_at: string;
}

export interface Location {
  id: string;
  name: string;
  created_at: string;
}

export interface MaintenanceLog {
  id: string;
  workstation_id: string;
  technician_name: string;
  date_of_fix: string;
  problem_description: string;
  action_taken: string;
  status: LogStatus;
  created_at: string;
}

export type ChecklistStatus = 'Completed' | 'Pending' | 'Failed';
export type CheckResult = 'Pass' | 'Fail' | 'NA';

export interface Checklist {
  id: string;
  workstation_id: string;
  status: ChecklistStatus;
  monitor_functioning: CheckResult;
  keyboard_working: CheckResult;
  mouse_working: CheckResult;
  cables_tidy: CheckResult;
  notes: string;
  technician_name: string;
  date_of_check: string;
  created_at: string;
}

export const api = {
  // --- AUTHENTICATION & PROFILES ---
  
  signIn: async (email: string, password: string) => {
    return await supabase.auth.signInWithPassword({ email, password });
  },

  signOut: async () => {
    return await supabase.auth.signOut();
  },

  resetPassword: async (email: string) => {
    return await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
  },

  getSession: async () => {
    return await supabase.auth.getSession();
  },

  getProfile: async (userId: string): Promise<UserProfile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    return data as UserProfile;
  },

  getAllProfiles: async (): Promise<UserProfile[]> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching profiles:', error);
      return [];
    }
    return data as UserProfile[];
  },

  // Note: Only superadmins can create profiles without them logging in directly.
  // Standard auth.signUp will auto-generate the profile via the SQL trigger.
  signUpTechnician: async (email: string, password: string, firstName: string, lastName: string, role: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          role: role
        }
      }
    });
    return { data, error };
  },

  // --- WORKSTATIONS & LOGS ---

  getWorkstations: async (): Promise<Workstation[]> => {
    const { data, error } = await supabase
      .from('workstations')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching workstations:', error);
      return [];
    }
    return data as Workstation[];
  },

  createWorkstation: async (workstation: Omit<Workstation, 'id' | 'created_at'>): Promise<boolean> => {
    const { error } = await supabase
      .from('workstations')
      .insert([workstation]);
    
    if (error) {
      console.error('Error creating workstation:', error);
      return false;
    }
    return true;
  },

  updateWorkstation: async (id: string, updates: Partial<Workstation>): Promise<boolean> => {
    const { error } = await supabase
      .from('workstations')
      .update(updates)
      .eq('id', id);
    
    if (error) {
      console.error('Error updating workstation:', error);
      return false;
    }
    return true;
  },

  deleteWorkstation: async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('workstations')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Error deleting workstation:', error);
      return false;
    }
    return true;
  },

  getLocations: async (): Promise<string[]> => {
    const { data, error } = await supabase
      .from('locations')
      .select('name')
      .order('name', { ascending: true });
    
    if (error) {
      console.error('Error fetching locations:', error);
      return [];
    }
    return data.map(l => l.name);
  },

  addLocation: async (name: string): Promise<boolean> => {
    const { error } = await supabase
      .from('locations')
      .insert([{ name }]);
    
    if (error) {
      console.error('Error adding location:', error);
      return false;
    }
    return true;
  },

  getWorkstationById: async (id: string): Promise<Workstation | undefined> => {
    const { data, error } = await supabase
      .from('workstations')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error(`Error fetching workstation ${id}:`, error);
      return undefined;
    }
    return data as Workstation;
  },

  getLogsByWorkstation: async (wsId: string): Promise<MaintenanceLog[]> => {
    const { data, error } = await supabase
      .from('maintenance_logs')
      .select('*')
      .eq('workstation_id', wsId)
      .order('date_of_fix', { ascending: false });
    
    if (error) {
      console.error(`Error fetching logs for ${wsId}:`, error);
      return [];
    }
    return data as MaintenanceLog[];
  },

  getChecklistByWorkstation: async (wsId: string): Promise<Checklist | undefined> => {
    const { data, error } = await supabase
      .from('checklists')
      .select('*')
      .eq('workstation_id', wsId)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      console.error(`Error fetching checklist for workstation ${wsId}:`, error);
    }
    return data as Checklist || undefined;
  },

  createMaintenanceLog: async (
    log: Omit<MaintenanceLog, 'id' | 'created_at'>
  ): Promise<boolean> => {
    // Insert log
    const { data: logData, error: logError } = await supabase
      .from('maintenance_logs')
      .insert([log])
      .select()
      .single();
      
    if (logError || !logData) {
      console.error('Error inserting log:', logError);
      return false;
    }

    // Checklists are now independent of logs (1 per workstation)
    // We ignore the checklistData passed here.

    // Update workstation status based on the log (optional logic based on how the app should work)
    // For now we don't auto-update workstation status, but it could be added here.

    return true;
  },

  getMaintenanceLogById: async (id: string): Promise<MaintenanceLog | undefined> => {
    const { data, error } = await supabase
      .from('maintenance_logs')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error(`Error fetching log ${id}:`, error);
      return undefined;
    }
    return data as MaintenanceLog;
  },

  updateMaintenanceLog: async (id: string, updates: Partial<MaintenanceLog>): Promise<boolean> => {
    const { error } = await supabase
      .from('maintenance_logs')
      .update(updates)
      .eq('id', id);
    
    if (error) {
      console.error('Error updating log:', error);
      return false;
    }
    return true;
  },

  getRecentLogs: async (limit: number = 10): Promise<MaintenanceLog[]> => {
    const { data, error } = await supabase
      .from('maintenance_logs')
      .select('*')
      .order('date_of_fix', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching recent logs:', error);
      return [];
    }
    return data as MaintenanceLog[];
  },

  getAllLogs: async (): Promise<MaintenanceLog[]> => {
    const { data, error } = await supabase
      .from('maintenance_logs')
      .select('*')
      .order('date_of_fix', { ascending: false });

    if (error) {
      console.error('Error fetching all logs:', error);
      return [];
    }
    return data as MaintenanceLog[];
  },

  getAllChecklists: async (): Promise<Checklist[]> => {
    const { data, error } = await supabase
      .from('checklists')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all checklists:', error);
      return [];
    }
    return data as Checklist[];
  },

  updateChecklist: async (id: string, updates: Partial<Checklist>): Promise<boolean> => {
    const { error } = await supabase
      .from('checklists')
      .update(updates)
      .eq('id', id);
    if (error) {
      console.error('Error updating checklist:', error);
      return false;
    }
    return true;
  },

  upsertChecklist: async (checklist: Partial<Checklist> & { workstation_id: string }): Promise<boolean> => {
    // Upsert using workstation_id as the unique constraint
    const { error } = await supabase
      .from('checklists')
      .upsert(checklist, { onConflict: 'workstation_id' });
    if (error) {
      console.error('Error upserting checklist:', error);
      return false;
    }
    return true;
  },

  getChecklistsWithDetails: async (): Promise<any[]> => {
    const [checklists, workstations] = await Promise.all([
      api.getAllChecklists(),
      api.getWorkstations()
    ]);

    const wsMap = new Map(workstations.map(w => [w.id, w]));

    return checklists.map(cl => {
      const ws = wsMap.get(cl.workstation_id);
      return {
        ...cl,
        location: ws?.location || 'Unknown',
        asset_tag: ws?.asset_tag || 'Unknown'
      };
    });
  }
};
