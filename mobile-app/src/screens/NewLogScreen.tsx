import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { api, LogStatus } from '../lib/api';
import { Picker } from '@react-native-picker/picker'; // We need to install this or just use a simple list

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'NewLog'>;
  route: RouteProp<RootStackParamList, 'NewLog'>;
};

export default function NewLogScreen({ navigation, route }: Props) {
  const { workstationId } = route.params;
  const [problem, setProblem] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [status, setStatus] = useState<LogStatus>('Pending Parts');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!problem.trim()) {
      Alert.alert('Error', 'Problem description is required.');
      return;
    }

    setLoading(true);
    const success = await api.createMaintenanceLog({
      workstation_id: workstationId,
      date_of_fix: new Date().toISOString(),
      problem_description: problem,
      action_taken: actionTaken,
      status: status,
      technician_ids: [], // Minimal implementation for now
    });
    setLoading(false);

    if (success) {
      Alert.alert('Success', 'Maintenance log added successfully.');
      navigation.goBack();
    } else {
      Alert.alert('Error', 'Failed to create maintenance log.');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.label}>Problem Description *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe the issue..."
          value={problem}
          onChangeText={setProblem}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Action Taken</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="What was done to fix it? (Optional)"
          value={actionTaken}
          onChangeText={setActionTaken}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Text style={styles.label}>Status</Text>
        <View style={styles.statusContainer}>
          {['Pending Parts', 'In Progress', 'Resolved'].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.statusChip, status === s && styles.statusChipActive]}
              onPress={() => setStatus(s as LogStatus)}
            >
              <Text style={[styles.statusChipText, status === s && styles.statusChipTextActive]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity 
          style={styles.button} 
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Submit Log</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  form: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    fontSize: 16,
  },
  textArea: {
    height: 100,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 30,
  },
  statusChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  statusChipActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  statusChipText: {
    color: '#64748b',
    fontWeight: '500',
  },
  statusChipTextActive: {
    color: '#fff',
  },
  button: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
