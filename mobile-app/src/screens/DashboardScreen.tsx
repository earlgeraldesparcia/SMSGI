import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl, TextInput } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { api, Workstation } from '../lib/api';
import { Monitor, AlertCircle, CheckCircle2, Search, ArrowUpDown } from 'lucide-react-native';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;
};

export default function DashboardScreen({ navigation }: Props) {
  const [workstations, setWorkstations] = useState<Workstation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Statuses');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [sortAscending, setSortAscending] = useState(true);

  const fetchWorkstations = async () => {
    try {
      const data = await api.getWorkstations();
      setWorkstations(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWorkstations();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchWorkstations();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Online': return '#16a34a';
      case 'Offline': return '#dc2626';
      case 'Maintenance': return '#eab308';
      case 'Decommissioned': return '#64748b';
      default: return '#64748b';
    }
  };

  const renderItem = ({ item }: { item: Workstation }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => navigation.navigate('WorkstationProfile', { id: item.id })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.deviceInfo}>
          <Monitor color="#64748b" size={24} />
          <Text style={styles.assetTag}>{item.asset_tag}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          {item.status === 'Online' ? (
            <CheckCircle2 color={getStatusColor(item.status)} size={14} />
          ) : (
            <AlertCircle color={getStatusColor(item.status)} size={14} />
          )}
          <Text style={[styles.badgeText, { color: getStatusColor(item.status) }]}>
            {item.status}
          </Text>
        </View>
      </View>
      
      <View style={styles.cardBody}>
        <Text style={styles.infoText}>📍 {item.location}</Text>
        {item.device_type && <Text style={styles.infoText}>💻 {item.device_type}</Text>}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const uniqueLocations = Array.from(new Set(workstations.map(w => w.location).filter(Boolean)));

  const sortedAndFilteredWorkstations = workstations
    .filter((ws) => {
      const matchesSearch = 
        ws.asset_tag.toLowerCase().includes(searchQuery.toLowerCase()) || 
        ws.location.toLowerCase().includes(searchQuery.toLowerCase());
        
      const matchesStatus = selectedStatus === 'All Statuses' || ws.status === selectedStatus;
      const matchesLocation = selectedLocation === 'All Locations' || ws.location === selectedLocation;
      
      return matchesSearch && matchesStatus && matchesLocation;
    })
    .sort((a, b) => {
      const compare = a.asset_tag.localeCompare(b.asset_tag);
      return sortAscending ? compare : -compare;
    });

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedStatus('All Statuses');
    setSelectedLocation('All Locations');
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <View style={styles.searchRow}>
          <TouchableOpacity 
            onPress={() => setSortAscending(!sortAscending)}
            style={styles.sortButton}
          >
            <ArrowUpDown color="#64748b" size={20} />
          </TouchableOpacity>
          
          <Search color="#64748b" size={20} style={{ marginLeft: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search asset or location..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        
        <View style={styles.pickersRow}>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedStatus}
              onValueChange={(itemValue) => setSelectedStatus(itemValue)}
              style={styles.picker}
            >
              <Picker.Item label="All Statuses" value="All Statuses" style={{ fontSize: 14 }} />
              <Picker.Item label="Online" value="Online" style={{ fontSize: 14 }} />
              <Picker.Item label="Offline" value="Offline" style={{ fontSize: 14 }} />
              <Picker.Item label="Maintenance" value="Maintenance" style={{ fontSize: 14 }} />
              <Picker.Item label="Decommissioned" value="Decommissioned" style={{ fontSize: 14 }} />
            </Picker>
          </View>
          
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedLocation}
              onValueChange={(itemValue) => setSelectedLocation(itemValue)}
              style={styles.picker}
            >
              <Picker.Item label="All Locations" value="All Locations" style={{ fontSize: 14 }} />
              {uniqueLocations.map(loc => (
                <Picker.Item key={loc} label={loc} value={loc} style={{ fontSize: 14 }} />
              ))}
            </Picker>
          </View>
          
          <TouchableOpacity onPress={clearFilters} style={styles.clearButton}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={sortedAndFilteredWorkstations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No workstations found.</Text>
        }
      />
    </View>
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
  filterContainer: {
    backgroundColor: '#fff',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  sortButton: {
    padding: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 6,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 16,
    color: '#0f172a',
  },
  pickersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerWrapper: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    height: 54,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  picker: {
    height: 54,
  },
  clearButton: {
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  clearText: {
    color: '#ef4444',
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  assetTag: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
    marginLeft: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  cardBody: {
    gap: 4,
  },
  infoText: {
    color: '#64748b',
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 40,
    fontSize: 16,
  },
});
