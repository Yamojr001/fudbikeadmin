'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getStoredAccessToken, resolveApiUrl, tryRefreshToken } from '@/lib/api';
import { useAdminAuth } from './AdminAuthProvider';

export type RealtimeTopic =
  | 'overview'
  | 'live-map'
  | 'trips'
  | 'bikers'
  | 'incidents'
  | 'finance'
  | 'places'
  | 'gate-qr'
  | 'users';

type Listener = (topics: string[]) => void;

interface RealtimeContextValue {
  connected: boolean;
  subscribe: (listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | undefined>(undefined);

/**
 * One authenticated Socket.IO connection for the whole console. The server sends
 * `realtime:changed` with the topics that changed; screens refetch only those.
 */
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAdminAuth();
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef(new Set<Listener>());
  const wasConnectedRef = useRef(false);

  useEffect(() => {
    if (!user) return;

    const origin = new URL(resolveApiUrl('/api/v1/health')).origin;
    const socket: Socket = io(`${origin}/realtime`, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
      // Re-evaluated on every (re)connect so a renewed access token is always used
      auth: (cb) => cb({ token: getStoredAccessToken() }),
    });

    const emit = (topics: string[]) => {
      for (const listener of listenersRef.current) listener(topics);
    };

    socket.on('connect', () => {
      setConnected(true);
      // Anything that changed while we were disconnected is unknown: refetch everything
      if (wasConnectedRef.current) emit(['*']);
      wasConnectedRef.current = true;
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => {
      // Most likely an expired 15-minute access token: renew it, then socket.io retries
      void tryRefreshToken();
    });
    socket.on('realtime:changed', (payload: { topics?: string[] }) => {
      emit(payload?.topics?.length ? payload.topics : ['*']);
    });
    socket.on('catalog:updated', () => emit(['places', 'live-map']));
    socket.on('incident:sos', () => emit(['incidents', 'overview']));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      setConnected(false);
      wasConnectedRef.current = false;
    };
  }, [user]);

  const subscribe = React.useCallback((listener: Listener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  return (
    <RealtimeContext.Provider value={{ connected, subscribe }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtimeStatus(): boolean {
  return useContext(RealtimeContext)?.connected ?? false;
}

/**
 * Runs `onChange` (debounced) whenever the server reports a change to one of `topics`,
 * and again after the socket reconnects. Keep `onChange` a silent, non-flickering refetch.
 */
export function useRealtime(topics: RealtimeTopic[], onChange: () => void): void {
  const ctx = useContext(RealtimeContext);
  const onChangeRef = useRef(onChange);
  const topicsKey = topics.join(',');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!ctx) return;
    const wanted = new Set(topicsKey.split(','));
    let timer: number | null = null;

    const unsubscribe = ctx.subscribe((changed) => {
      if (!changed.includes('*') && !changed.some((t) => wanted.has(t))) return;
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        onChangeRef.current();
      }, 350);
    });

    return () => {
      unsubscribe();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [ctx, topicsKey]);
}
