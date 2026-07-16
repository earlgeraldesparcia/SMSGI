import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { api, Workstation, MaintenanceLog } from '../lib/api';
import { Settings, FileText, Plus, AlertCircle, CheckCircle2 } from 'lucide-react-native';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'WorkstationProfile'>;
  route: RouteProp<RootStackParamList, 'WorkstationProfile'>;
};

export default function WorkstationProfileScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const [workstation, setWorkstation] = useState<Workstation | null>(null);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ws, fetchedLogs] = await Promise.all([
          api.getWorkstationById(id),
          api.getLogsByWorkstation(id)
        ]);
        if (ws) setWorkstation(ws);
        if (fetchedLogs) setLogs(fetchedLogs);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    
    // Refresh when screen comes into focus
    const unsubscribe = navigation.addListener('focus', fetchData);
    fetchData();
    
    return unsubscribe;
  }, [id, navigation]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Online': return '#16a34a';
      case 'Offline': return '#dc2626';
      case 'Maintenance': return '#eab308';
      case 'Decommissioned': return '#64748b';
      default: return '#64748b';
    }
  };

  const getLogStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved': return '#16a34a';
      case 'In Progress': return '#3b82f6';
      case 'Pending Parts': return '#f59e0b';
      default: return '#64748b';
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!workstation) {
    return (
      <View style={styles.center}>
        <Text>Workstation not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header Profile */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.assetTitle}>{workstation.asset_tag}</Text>
          <View style={[styles.badge, { backgroundColor: getStatusColor(workstation.status) + '20' }]}>
            <Text style={[styles.badgeText, { color: getStatusColor(workstation.status) }]}>
              {workstation.status}
            </Text>
          </View>
        </View>
        <Text style={styles.subtitle}>📍 {workstation.location}</Text>
      </View>

      {/* Details Card */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Settings size={20} color="#1e3a8a" />
          <Text style={styles.sectionTitle}>System Specifications</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Device Type</Text>
          <Text style={styles.detailValue}>{workstation.device_type || 'N/A'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>OS</Text>
          <Text style={styles.detailValue}>{workstation.os || 'N/A'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>CPU</Text>
          <Text style={styles.detailValue}>{workstation.cpu || 'N/A'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>RAM</Text>
          <Text style={styles.detailValue}>{workstation.ram || 'N/A'}</Text>
        </View>
      </View>

      {/* Logs Section */}
      <View style={styles.logsHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <FileText size={20} color="#1e3a8a" />
          <Text style={styles.sectionTitle}>Maintenance Logs</Text>
        </View>
        
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => navigation.navigate('NewLog', { workstationId: workstation.id })}
        >
          <Plus size={16} color="#fff" />
          <Text style={styles.addButtonText}>Add Log</Text>
        </TouchableOpacity>
      </View>

      {logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No maintenance logs found.</Text>
        </View>
      ) : (
        logs.map((log) => (
          <View key={log.id} style={styles.logCard}>
            <View style={styles.logHeader}>
              <Text style={styles.logDate}>
                {new Date(log.created_at).toLocaleDateString()}
              </Text>
              <View style={[styles.logBadge, { backgroundColor: getLogStatusColor(log.status) + '20' }]}>
                <Text style={[styles.logBadgeText, { color: getLogStatusColor(log.status) }]}>
                  {log.status}
                </Text>
              </View>
            </View>
            <Text style={styles.logProblem} numberOfLines={2}>
              {log.problem_description}
            </Text>
            {log.action_taken && (
              <Text style={styles.logAction} numberOfLines={2}>
                <Text style={{fontWeight: 'bold'}}>Fix: </Text>{log.action_taken}
              </Text>
            )}
          </View>
        ))
      )}
      
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    marginBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  assetTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detailLabel: {
    color: '#64748b',
    fontSize: 15,
  },
  detailValue: {
    fontWeight: '500',
    color: '#334155',
    fontSize: 15,
  },
  logsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyCard: {
    marginHorizontal: 16,
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748b',
  },
  logCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logDate: {
    fontWeight: '600',
    color: '#475569',
    fontSize: 14,
  },
  logBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  logBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  logProblem: {
    color: '#0f172a',
    fontSize: 15,
    marginBottom: 4,
  },
  logAction: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 4,
  }
});
