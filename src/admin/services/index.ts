/**
 * The one place that decides where admin data comes from: the Supabase database when the
 * VITE_SUPABASE_* settings are present, otherwise the localStorage sample data.
 */
import type { AdminApi } from './api';
import { mockAdapter } from './mock/adapter';
import { createSupabaseAdapter } from './supabase/adapter';
import { supabase } from '../../lib/supabase';

export const adminApi: AdminApi = supabase ? createSupabaseAdapter(supabase) : mockAdapter;
export type { AdminApi } from './api';
export * from './types';
