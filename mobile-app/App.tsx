import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActivityIndicator, View } from 'react-native';

import { supabase } from './src/lib/supabase';
import { Session } from '@supabase/supabase-js';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import WorkstationProfileScreen from './src/screens/WorkstationProfileScreen';
import NewLogScreen from './src/screens/NewLogScreen';

export type RootStackParamList = {
  Login: undefined;
  Dashboard: undefined;
  WorkstationProfile: { id: string };
  NewLog: { workstationId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#1e3a8a' },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: 'bold' },
          }}
        >
          {session && session.user ? (
            <>
              <Stack.Screen 
                name="Dashboard" 
                component={DashboardScreen} 
                options={{ title: 'SMSGI Workstations' }} 
              />
              <Stack.Screen 
                name="WorkstationProfile" 
                component={WorkstationProfileScreen} 
                options={{ title: 'Workstation Profile' }} 
              />
              <Stack.Screen 
                name="NewLog" 
                component={NewLogScreen} 
                options={{ title: 'New Maintenance Log', presentation: 'modal' }} 
              />
            </>
          ) : (
            <Stack.Screen 
              name="Login" 
              component={LoginScreen} 
              options={{ headerShown: false }} 
            />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
