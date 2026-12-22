// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The cloud service sends one save at a time (v0.40.0). Until then an older save could end over a newer one: the
// account kept the first of two edits, the screen showed the second, and nothing counted as unsent. The in-memory cloud
// runs a transaction again when what it read has changed by its commit, as Firestore does. With it: what waits for the
// save in flight (a sign-out's flush, a move, an import), a page close, and a project deleted elsewhere.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The tests here do not wait what a failed transaction waits before it runs again (cloud-transaction.test.ts does).
vi.mock('../cloud-transaction-wait', () => ({ waitToRunAgain: async () => {} }));
vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('../../../lib/firebase', async () => {
  const { cloud } = await import('../../../test/account/fakeCloud');
  return { get db() { return cloud.db; }, get auth() { return cloud.auth; }, getRevokeInvite: () => null, getResendInvite: () => null };
});

import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { FirestoreGanttStorageServiceImpl } from '../firestore-gantt-storage-service';
import type { AppData } from '../../types/app';
import { hasUnsent } from '../../../test/account/unsent';

const wait = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
const A = 'ganttapp_projects/a1';
const SAVED = 260; // past the 200 ms a save waits for the next change
const coded = (code: string) => Object.assign(new Error(code), { code });

let service: FirestoreGanttStorageServiceImpl;
let messages: (string | null)[];
let page: AppData;

/** A gate on the next transaction to reach its commit: it waits until `open` is called, or `fail` with a code. */
function holdNextSave() {
  let open: () => void = () => {};
  let fail: (code: string) => void = () => {};
  const until = new Promise<void>((resolve, reject) => { open = resolve; fail = (code) => reject(coded(code)); });
  let held = false;
  const reached = new Promise<void>((resolve) => {
    cloud.ctl.beforeTransactionCommit = () => {
      if (held) return;
      held = true;
      resolve();
      return until;
    };
  });
  return { reached, open, fail };
}

const name = (id = 'a1') => cloud.data(`ganttapp_projects/${id}`)?.name;
async function rename(to: string, id = 'a1') {
  page = { ...page, projects: page.projects.map((p) => (p.id === id ? { ...p, name: to } : p)) };
  await service.saveAppData(page);
}
const close = () => window.dispatchEvent(new Event('pagehide'));

beforeEach(async () => {
  cloud.reset();
  cloud.auth.currentUser = fakeUser('ann');
  cloud.seedProject('a1', 'Alpha', 'ann', 0, [{ id: 'x1', name: 'x1' }]);
  cloud.seedProject('a2', 'Beta', 'ann', 1);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  messages = [];
  service = new FirestoreGanttStorageServiceImpl(cloud.db as never, 'ann', (m) => messages.push(m));
  page = (await service.loadAppData())!;
});
afterEach(() => {
  service.dispose();
  vi.restoreAllMocks();
});

describe('two edits, the first one slow', () => {
  it('waits for the first to be answered, then sends the second', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two');
    await wait(SAVED);
    expect(name()).toBe('Alpha'); // the second is queued, not beside the first
    expect(hasUnsent(service)).toBe(true);
    first.open();
    await wait(20);
    expect(name()).toBe('Two');
    expect(hasUnsent(service)).toBe(false);
  });

  it('never puts a failed save back over a newer one', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two');
    await wait(SAVED);
    first.fail('permission-denied');
    await wait(20);
    expect(name()).toBe('Two');
    expect(hasUnsent(service)).toBe(false);
    expect(messages[messages.length - 1]).toBeNull();
    await wait(2300); // past the first retry of a failed save
    expect(name()).toBe('Two');
  });

  it('holds the newer one for a sign-out whenever it is asked', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    const unsent = () => service.unsentChanges().projects.map((p) => p.project.name);
    expect(unsent()).toEqual(['One']);
    await rename('Two');
    expect(unsent()).toEqual(['Two']);
    await wait(SAVED);
    expect(unsent()).toEqual(['Two']);
    cloud.ctl.failCommits = 'permission-denied';
    first.open();
    await wait(20);
    expect(unsent()).toEqual(['Two']);
  });

  it('queues a failed save again when nothing newer waits, and tries it again by itself', async () => {
    cloud.ctl.failCommits = 'unavailable';
    await rename('One');
    await wait(SAVED);
    expect(service.unsentChanges().projects.map((p) => p.project.name)).toEqual(['One']);
    cloud.ctl.failCommits = null;
    await wait(2100);
    expect(name()).toBe('One');
  });
});

describe('what waits for the save in flight', () => {
  it('a sign-out\'s flush sends the queue after it, inside its bound', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two');
    const flushed = service.flush(5000);
    await wait(20);
    expect(name()).toBe('Alpha');
    first.open();
    await flushed;
    expect(name()).toBe('Two');
    expect(hasUnsent(service)).toBe(false);
  });

  it('a sign-out\'s flush sends again a save that failed while it waited', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    const flushed = service.flush(5000);
    first.fail('permission-denied'); // not one that is tried again by itself
    await flushed;
    expect(name()).toBe('One');
    expect(hasUnsent(service)).toBe(false);
  });

  it('a flush that gets no answer gives up at its bound, with the newer edit still unsent', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two');
    const started = Date.now();
    await service.flush(100);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(service.unsentChanges().projects.map((p) => p.project.name)).toEqual(['Two']);
    first.open();
  });

  it('a flush waits for a move to finish rather than call its held saves unsent', async () => {
    await service.beginMove(1000);
    await rename('During the move');
    const flushed = service.flush(5000);
    await wait(SAVED);
    expect(name()).toBe('Alpha');
    service.finishMove();
    await flushed;
    expect(name()).toBe('During the move');
  });

  it('a move: the queue goes after it, and what is queued later waits for the move', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two');
    let begun = false;
    const begin = service.beginMove(5000).then(() => { begun = true; });
    await wait(SAVED);
    expect(begun).toBe(false);
    first.open();
    await begin;
    expect(name()).toBe('Two');
    await rename('Three');
    await wait(SAVED);
    expect(name()).toBe('Two');
    service.finishMove();
    await wait(SAVED);
    expect(name()).toBe('Three');
  });

  it('a move gives up at its bound, and a later edit is still sent', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await expect(service.beginMove(50)).rejects.toMatchObject({ code: 'unavailable' });
    service.finishMove(); // the caller's finally
    first.open();
    await rename('Later');
    await wait(SAVED);
    expect(name()).toBe('Later');
  });
});

describe('a page close while a save is in flight', () => {
  it('sends the queue at once, once, beside it', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two', 'a2');
    const sent = cloud.writes.length;
    window.dispatchEvent(new Event('beforeunload'));
    close();
    await wait(10);
    expect(name('a2')).toBe('Two'); // without waiting for the first
    expect(cloud.writes.slice(sent).filter((w) => w.path === 'ganttapp_projects/a2')).toHaveLength(1);
    first.open();
  });

  it('when the page lives on, ends on the newer edit even if the older save lands last', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Two');
    close();
    await wait(10);
    expect(name()).toBe('Two');
    first.open(); // run again on a fresh read, it puts its own value back
    await wait(SAVED);
    expect(name()).toBe('Two');
    expect(hasUnsent(service)).toBe(false);
  });

  it('when the page lives on, a change undone while the first save was in flight stays undone', async () => {
    const first = holdNextSave();
    await rename('One');
    await first.reached;
    await rename('Alpha');
    close();
    await wait(10);
    first.open();
    await wait(SAVED);
    expect(name()).toBe('Alpha');
  });
});

// Orch's checks on choice 12: a whole `set` of a project already created drops whoever was added to it since, and its history.
describe('a page close with a new project', () => {
  const N = 'ganttapp_projects/n1';
  const add = async () => {
    page = { ...page, projects: [...page.projects, { id: 'n1', name: 'New', owner: 'ann' }] };
    await service.saveAppData(page);
  };
  /** Its owner shares it from another tab, which leaves a line in its history. */
  const share = () => {
    const was = cloud.data(N)!;
    cloud.docs.set(N, { ...was, members: { ...(was.members as object), bob: 'editor' }, _changeLog: [{ action: 'shared elsewhere' }] });
  };
  const kept = () => {
    expect(cloud.data(N)!.members).toEqual({ ann: 'owner', bob: 'editor' });
    expect((cloud.data(N)!._changeLog as { action: string }[])[0].action).toBe('shared elsewhere');
  };

  it.each([['lands first', true], ['lands last', false]])('in the queue: created once, over both events and after, when the older save %s', async (_n, olderFirst) => {
    const opens: (() => void)[] = [];
    cloud.ctl.beforeTransactionCommit = () => new Promise<void>((r) => { opens.push(r); });
    await rename('One');
    await wait(SAVED);
    await add();
    window.dispatchEvent(new Event('beforeunload'));
    close();
    await wait(10);
    expect(cloud.writes.filter((w) => w.path === N)).toHaveLength(1);
    share();
    expect(opens).toHaveLength(2);
    cloud.ctl.beforeTransactionCommit = null;
    opens[olderFirst ? 0 : 1]();
    await wait(10);
    opens[olderFirst ? 1 : 0]();
    await wait(SAVED);
    kept();
    await rename('New, renamed', 'n1');
    await wait(SAVED);
    expect(name('n1')).toBe('New, renamed');
    kept();
    expect(hasUnsent(service)).toBe(false);
  });

  it('created by the save in flight, and changed since: the close changes it, and does not create it again', async () => {
    const first = holdNextSave();
    await add();
    await first.reached; // the project is there; the rest of its save is not
    share();
    await rename('New, renamed', 'n1');
    close();
    await wait(10);
    expect(name('n1')).toBe('New, renamed');
    kept();
    first.open();
    await wait(SAVED);
    expect(name('n1')).toBe('New, renamed');
    kept();
  });
});

describe('the same, with the close\'s save landing last', () => {
  it('a change undone while the first save was in flight stays undone', async () => {
    const opens: (() => void)[] = [];
    cloud.ctl.beforeTransactionCommit = () => new Promise<void>((r) => { opens.push(r); });
    await rename('One');
    await wait(SAVED);
    await rename('Alpha');
    close();
    await wait(10);
    expect(opens).toHaveLength(2);
    cloud.ctl.beforeTransactionCommit = null;
    opens[0]();
    await wait(10);
    expect(name()).toBe('One');
    opens[1]();
    await wait(SAVED);
    expect(name()).toBe('Alpha');
    expect(hasUnsent(service)).toBe(false);
  });
});

describe('a project gone from the account', () => {
  it('evicted while its refused save was in flight, does not hold the rest of that save, or put an older edit back', async () => {
    const first = holdNextSave();
    page = { ...page, projects: page.projects.map((p) => ({ ...p, name: `${p.name} one` })) };
    await service.saveAppData(page);
    await first.reached;
    const stop = service.subscribeToProject('a2', () => {});
    await wait(5);
    cloud.docs.delete('ganttapp_projects/a2');
    cloud.refuseListeners('a2');
    first.fail('permission-denied');
    await wait(SAVED);
    expect(name()).toBe('Alpha one'); // by itself, with no further edit
    expect(cloud.data('ganttapp_projects/a2')).toBeUndefined();
    expect(hasUnsent(service)).toBe(false);
    stop();
  });

  it('deleted elsewhere and then here, is not deleted again, and every later change is saved (E7\'s third case)', async () => {
    cloud.docs.delete('ganttapp_projects/a2');
    page = { ...page, projects: page.projects.filter((p) => p.id !== 'a2') };
    await service.saveAppData(page);
    await wait(SAVED);
    expect(hasUnsent(service)).toBe(false);
    await rename('Later');
    await wait(SAVED);
    expect(name()).toBe('Later');
    expect(messages.filter((m) => m !== null)).toEqual([]);
  });

  it('deleted here alone, is deleted', async () => {
    page = { ...page, projects: page.projects.filter((p) => p.id !== 'a2') };
    await service.saveAppData(page);
    await wait(SAVED);
    expect(cloud.data('ganttapp_projects/a2')).toBeUndefined();
  });

  it('a delete that could not be judged (the account unreachable) is tried again, not dropped', async () => {
    cloud.ctl.beforeRead = (path) => { if (path === 'ganttapp_projects/a2') throw coded('unavailable'); };
    page = { ...page, projects: page.projects.filter((p) => p.id !== 'a2') };
    await service.saveAppData(page);
    await wait(SAVED);
    expect(hasUnsent(service)).toBe(true);
    cloud.ctl.beforeRead = null;
    await wait(2100);
    expect(cloud.data('ganttapp_projects/a2')).toBeUndefined();
  });
});

describe('what an eviction says', () => {
  const evictions: { projectId: string; lost: boolean }[] = [];
  const listen = (e: Event) => { evictions.push((e as CustomEvent).detail); };
  beforeEach(() => { evictions.length = 0; window.addEventListener('ganttapp:project-revoked', listen); });
  afterEach(() => window.removeEventListener('ganttapp:project-revoked', listen));
  const refuse = async (id: string) => {
    service.subscribeToProject(id, () => {});
    await wait(5);
    cloud.refuseListeners(id);
  };

  it('says so when it takes an unsent change with it', async () => {
    await rename('Changed here', 'a2');
    await refuse('a2');
    expect(evictions).toEqual([{ projectId: 'a2', lost: true }]);
  });

  it('says nothing is lost when that project had no unsent change', async () => {
    await rename('Another project');
    await refuse('a2');
    expect(evictions).toEqual([{ projectId: 'a2', lost: false }]);
  });

  it('does nothing when the refusal came because the person changed or signed out', async () => {
    service.subscribeToProject('a2', () => {});
    await rename('Changed here', 'a2');
    await wait(5);
    cloud.auth.currentUser = null;
    cloud.refuseListeners('a2');
    expect(evictions).toEqual([]);
    expect(messages).toEqual([]);
    expect(service.unsentChanges().projects.map((p) => p.project.name)).toEqual(['Changed here']); // still there to hold
  });
});

describe('a snapshot not yet saved', () => {
  const snapshot = { id: 's1', projectId: 'a1', name: 'Snap', timestamp: '2026-01-01T00:00:00.000Z', releases: [] };

  it('counts as unsent, as something no hold can keep, until it is answered', async () => {
    let open: () => void = () => {};
    cloud.ctl.beforeWrite = () => new Promise<void>((r) => { open = r; });
    const saved = service.addSnapshot(snapshot);
    await wait(5);
    expect(hasUnsent(service)).toBe(true);
    expect(service.unsentChanges()).toEqual({ projects: [], other: true });
    let done = false;
    const flushed = service.flush(5000).then(() => { done = true; });
    await wait(20);
    expect(done).toBe(false); // a sign-out gives it its 5 s too
    open();
    await flushed;
    await saved;
    expect(service.unsentChanges()).toEqual({ projects: [], other: false });
    expect(cloud.data(`${A}/snapshots/s1`)).toBeDefined();
  });

  it('is rejected when the session ends, and never hangs', async () => {
    cloud.ctl.beforeWrite = () => new Promise<void>(() => {});
    const saved = service.addSnapshot(snapshot);
    const outcome = expect(saved).rejects.toMatchObject({ name: 'SessionEndedError' });
    await wait(5);
    service.dispose();
    await outcome;
  });
});

describe('an import under way', () => {
  it('holds a move back until it ends, and lets its own saves go', async () => {
    const end = service.beginImport()!;
    let begun = false;
    const begin = service.beginMove(5000).then(() => { begun = true; });
    await rename('Imported');
    await wait(SAVED);
    expect(begun).toBe(false);
    expect(name()).toBe('Imported');
    end();
    await begin;
    await rename('Held by the move');
    await wait(SAVED);
    expect(name()).toBe('Imported');
    service.finishMove();
  });

  it('cannot start while a move runs, and can once it has ended', async () => {
    await service.beginMove(1000);
    expect(service.beginImport()).toBeNull();
    service.finishMove();
    expect(service.beginImport()).not.toBeNull();
  });

  it('keeps a reload waiting until it ends', async () => {
    const end = service.beginImport()!;
    let settled = false;
    void service.whenSettled().then(() => { settled = true; });
    await wait(10);
    expect(settled).toBe(false);
    end();
    end(); // said twice, it counts once
    await wait(0);
    expect(settled).toBe(true);
  });
});
