import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://mfuagzrsntiqhkwjspfv.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mdWFnenJzbnRpcWhrd2pzcGZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5NDcxNTAsImV4cCI6MjA5OTUyMzE1MH0.O9qShYvB7Qz34Wj3rOf84ao_rruy3Re7IKSqcwLjJV0';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function createAdmin() {
  const { data, error } = await supabase.auth.signUp({
    email: 'earlgeraldesparcia@gmail.com',
    password: 'P@ssw0rdSUPERADMIN',
    options: {
      data: {
        first_name: 'Earl',
        last_name: 'Esparcia',
        role: 'Superadmin'
      }
    }
  });

  if (error) {
    console.error('Error creating user:', error.message);
  } else {
    console.log('User created successfully:', data.user?.id);
  }
}

createAdmin();
