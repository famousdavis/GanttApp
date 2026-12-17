// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The storage the page reads and saves to (v0.40.0): the account's while someone is signed in, this browser's while
// nobody is, and neither while that is being found out. The account session chooses it (storageHolder.ts).

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { GanttStorageService, StorageMode } from '../shared/types/storage';
import { getStorage, subscribeStorage } from '../features/account/lib/storageHolder';

interface StorageContextType {
  storage: GanttStorageService;
  mode: StorageMode;
}

const StorageContext = createContext<StorageContextType | undefined>(undefined);

export function StorageProvider({ children }: { children: ReactNode }) {
  const storage = useSyncExternalStore(subscribeStorage, getStorage, getStorage);
  const value = useMemo(() => ({ storage, mode: storage.mode }), [storage]);
  return <StorageContext value={value}>{children}</StorageContext>;
}

export function useStorage(): StorageContextType {
  const ctx = useContext(StorageContext);
  if (!ctx) throw new Error('useStorage must be used within StorageProvider');
  return ctx;
}
