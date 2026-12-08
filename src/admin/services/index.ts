/**
 * The one place that decides where admin data comes from.
 * Today: the localStorage mock (sample data). Later: set VITE_ADMIN_DATA=remote and add a
 * backend adapter (e.g. services/supabase/adapter.ts) that implements AdminApi.
 */
import type { AdminApi } from './api';
import { mockAdapter } from './mock/adapter';

export const adminApi: AdminApi = mockAdapter;
export type { AdminApi } from './api';
export * from './types';
