import { createClient } from '@supabase/supabase-js';

// 🛑 Replace these strings with your actual keys from your Supabase Dashboard settings!
const supabaseUrl = 'https://aektsferceunnnktbvhl.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFla3RzZmVyY2V1bm5ua3RidmhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAyOTk4OTIsImV4cCI6MjA5NTg3NTg5Mn0.UCnyGJdIlaWnR9n2JUWedEaDF0QIHBwG0Yx4hYTAOi0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);