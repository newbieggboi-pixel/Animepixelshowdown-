// Phase 5: CloudSaveService — Strictly Cloud-Only Supabase Persistence (Zero LocalStorage Save Fallback)
// Handles initial session hydration, debounced auto-save after state mutations, immediate critical flushes,
// and real-time save status broadcasting for HUD feedback.

import { normalizeProfile, type PlayerProfile } from '../game/data';
import type { CloudSaveStatus } from '../game/rpg/types';
import {
  fetchCloudSave,
  isSupabaseConfigured,
  uploadCloudSave,
  type CloudPlayerSession,
} from './supabase';

type StatusListener = (status: CloudSaveStatus, lastSyncedAt: number | null) => void;

class CloudSaveServiceImpl {
  private status: CloudSaveStatus = 'signed_out';
  private lastSyncedAt: number | null = null;
  private listeners = new Set<StatusListener>();
  private debounceTimer: number | null = null;
  private pendingWrite: {
    userId: string;
    username: string;
    profile: PlayerProfile;
  } | null = null;
  private inFlightPromise: Promise<{ ok: boolean; error?: string }> | null = null;

  getStatus(): { status: CloudSaveStatus; lastSyncedAt: number | null } {
    return { status: this.status, lastSyncedAt: this.lastSyncedAt };
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.lastSyncedAt);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(next: CloudSaveStatus, syncedAt?: number | null): void {
    this.status = next;
    if (syncedAt !== undefined) {
      this.lastSyncedAt = syncedAt;
    }
    for (const cb of this.listeners) {
      cb(this.status, this.lastSyncedAt);
    }
  }

  markSignedOut(): void {
    this.cancelPending();
    this.setStatus('signed_out', null);
  }

  markLoading(): void {
    this.setStatus('loading');
  }

  cancelPending(): void {
    if (this.debounceTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingWrite = null;
  }

  async load(userId: string): Promise<{
    profile: PlayerProfile | null;
    username: string | null;
    error?: string;
  }> {
    if (!isSupabaseConfigured) {
      this.setStatus('error');
      return { profile: null, username: null, error: 'Supabase is not configured' };
    }
    this.setStatus('loading');
    const res = await fetchCloudSave(userId);
    if (res.error) {
      this.setStatus('error');
      return res;
    }
    if (res.profile) {
      this.setStatus('saved', Date.now());
      return {
        profile: normalizeProfile(res.profile),
        username: res.username,
      };
    }
    this.setStatus('saved', Date.now());
    return res;
  }

  async saveNow(
    session: CloudPlayerSession | null,
    profile: PlayerProfile
  ): Promise<{ ok: boolean; error?: string }> {
    if (!session || !isSupabaseConfigured) {
      this.setStatus(session ? 'error' : 'signed_out');
      return { ok: false, error: session ? 'Supabase is not configured' : 'Not signed in' };
    }

    this.cancelPending();
    this.setStatus('saving');

    const stamped: PlayerProfile = {
      ...profile,
      lastSavedTimestamp: Date.now(),
    };

    const run = async (): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await uploadCloudSave(session.id, session.username, stamped);
        if (res.ok) {
          this.setStatus('saved', Date.now());
        } else {
          this.setStatus('error');
        }
        return res;
      } finally {
        this.inFlightPromise = null;
      }
    };

    const promise = run();
    this.inFlightPromise = promise;
    return promise;
  }

  scheduleSave(
    session: CloudPlayerSession | null,
    profile: PlayerProfile,
    delayMs: number = 1500
  ): void {
    if (!session || !isSupabaseConfigured || typeof window === 'undefined') return;

    this.pendingWrite = {
      userId: session.id,
      username: session.username,
      profile,
    };
    this.setStatus('saving');

    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      const queued = this.pendingWrite;
      this.pendingWrite = null;
      if (!queued) return;
      void this.saveNow(
        { id: queued.userId, username: queued.username },
        queued.profile
      );
    }, delayMs);
  }

  async flushPending(): Promise<void> {
    if (this.debounceTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    const queued = this.pendingWrite;
    this.pendingWrite = null;
    if (queued) {
      await this.saveNow(
        { id: queued.userId, username: queued.username },
        queued.profile
      );
      return;
    }
    if (this.inFlightPromise) {
      await this.inFlightPromise;
    }
  }
}

export const CloudSaveService = new CloudSaveServiceImpl();
