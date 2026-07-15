import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing Supabase environment variables. Please check your .env file.')
}

export const supabase = createClient(
  supabaseUrl || 'https://mfuagzrsntiqhkwjspfv.supabase.co',
  supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mdWFnenJzbnRpcWhrd2pzcGZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5NDcxNTAsImV4cCI6MjA5OTUyMzE1MH0.O9qShYvB7Qz34Wj3rOf84ao_rruy3Re7IKSqcwLjJV0'
)
