// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// What happens for the signed-in account beside its projects (v0.40.0; ACCOUNT-CONTRACT §7): at each settle, finishing
// what an earlier visit left and listing what can be moved; and the move itself, from the tick to the closed result.

import { useSyncExternalStore } from 'react';
import {
  REASON_FAILED, REASON_UNREACHABLE, REASON_UNREADABLE,
} from '../../../lib/spert-account';
import { INVITE_CLAIM_SETTLED_EVENT } from '../../../lib/invite-claim-event';
import { withMovedProject, type CloudGanttStorageService } from '../../../shared/storage/firestore-gantt-storage-service';
import { canonical } from '../../../shared/utils/canonical';
import { DEFAULT_WORK_DAYS } from '../../../shared/utils/validation';
import { addHeldToBrowser, browserReadable, readBrowserItem, readBrowserProjects, removeBrowserItem } from './browserStore';
import { holdLanded, isCounted, listCandidates, movedBefore, type Candidate } from './candidates';
import { fingerprint, type Item } from './content';
import { takeSettle, type Settle } from './controller';
import { heldFor, itemOf, readHold } from './holds';
import { KEYS, inviteWaiting, readKey, removeKey, writeKey } from './keys';
import { holdClosing, ifNotClosing, withAccountLock } from './locks';
import { accountHas, codeOf, completeMove, isUnreachable, newRecord, readAccountSettings } from './move';
import { pageData } from './pageBridge';
import {
  countMoved, dismiss, readRecord, recordsFor, removeRecord, removeSent, writeRecord, type UploadRecord,
} from './records';
import { currentSessionEnd, sessionGeneration } from './sessionEnd';
import { patchSession } from './sessionStore';
import { accountService } from './storageHolder';

/** How long a move waits for the saves already under way, and "Moving…" for the account's list to be read again. */
const MOVE_WAIT_MS = 10_000;
/** How long Close waits for the account to show a moved project before it leaves the copy here to the next visit. */
const CLOSE_WAIT_MS = 10_000;

export interface MoveResult {
  moved: string[];
  failed: { name: string; reason: string }[];
  /** Moved projects whose colour and archive the account had no room for. */
  prefsLeft: number;
}

export interface Offer {
  open: boolean;
  /** The first visit after the release: the dialog explains what changed. */
  firstVisit: boolean;
  moving: boolean;
  result: MoveResult | null;
}

export interface AccountState {
  candidates: Candidate[];
  offer: Offer;
  /** A move is writing, one finished from an earlier visit included: nothing may be imported meanwhile. */
  moveRunning: boolean;
}

const CLOSED: Offer = { open: false, firstVisit: false, moving: false, result: null };
const NONE: AccountState = { candidates: [], offer: CLOSED, moveRunning: false };

let state: AccountState = NONE;
const listeners = new Set<() => void>();
const patch = (next: Partial<AccountState>): void => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};
export const getAccountState = (): AccountState => state;
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export function useAccountState(): AccountState {
  return useSyncExternalStore(subscribe, getAccountState, getAccountState);
}

/** A project of this move whose result screen is open: its closing lock is held. */
interface Open { id: string; record: UploadRecord; release: () => void }
let open: Open[] = [];

function letGo(): void {
  open.forEach((o) => o.release());
  open = [];
}

/** The session ended: nothing of its account stays on screen, and its locks go. */
export function resetAccountState(): void {
  letGo();
  patch(NONE);
}

export const reviewCandidates = (): void => patch({ offer: { ...CLOSED, open: true } });
export const closeOffer = (): void => patch({ offer: CLOSED });

function refresh(uid: string, service: CloudGanttStorageService): void {
  const rows = service.accountRows();
  if (rows) patch({ candidates: listCandidates(uid, rows) });
}

/** "Don't show again for these": they leave the line and the count, and stay in "Review…". */
export function dismissCounted(uid: string): void {
  const ids = state.candidates.filter(isCounted).map((c) => c.id);
  dismiss(uid, ids);
  patch({ candidates: state.candidates.map((c) => (ids.indexOf(c.id) >= 0 ? { ...c, dismissed: true } : c)) });
}

// ── Finishing ──────────────────────────────────────────────────────────────

const isHold = (id: string): boolean => readHold(id) !== null;

/**
 * Takes a moved project's copy out of this browser, once the server has shown the account's. With no answer, the copy
 * and its record both stay: with no record nothing would ever take the copy away, or say that it is still here.
 */
async function finishOne(uid: string, id: string, record: UploadRecord, ended: Promise<void>): Promise<void> {
  let there: boolean;
  const generation = sessionGeneration();
  try {
    there = await accountHas(record.accountId, ended, CLOSE_WAIT_MS);
  } catch (e) {
    console.error('[account] a moved project could not be checked, so its copy stays here until the next visit:', codeOf(e));
    return;
  }
  if (sessionGeneration() !== generation) return; // it ended as the answer came: nothing here is touched after that
  if (!there) {
    removeSent(uid, record.accountId); // deleted from the account since: the project here can be moved again
  } else if (isHold(id)) {
    const held = readSource({ id, kind: 'unsent' });
    if (held && fingerprint(held) === record.fp) removeKey(id);
  } else {
    const outcome = removeBrowserItem(id, record.fp);
    if (outcome === 'removed') countMoved();
    // Changed here since it was sent: it stays, a candidate again (§7.1 R1), so the finished move's tombstone must not
    // hide it. It is judged on its content: listed "May already be in your account" when the account holds its like.
    if (outcome === 'changed') removeSent(uid, record.accountId);
    if (outcome === 'refused') return; // the next settle tries again
  }
  removeRecord(uid, id);
}

function keepOne(uid: string, id: string, record: UploadRecord): void {
  const held = readHold(id);
  const kept: UploadRecord = { ...record, state: 'kept' };
  if (held) {
    const browserId = crypto.randomUUID();
    const raw = readKey(id) ?? '';
    removeKey(id); // first: the copy needs its room
    if (addHeldToBrowser(held, browserId)) {
      const copy = readBrowserItem(browserId);
      if (copy) writeRecord(uid, browserId, { ...kept, fp: fingerprint(copy) });
    } else writeKey(id, raw);
    removeRecord(uid, id);
    return;
  }
  // With no record the copy is only missing its marker; as `moved` the next settle would take it away.
  if (!writeRecord(uid, id, kept)) removeRecord(uid, id);
}

/** The result screen's Close. */
export async function closeResult(uid: string, keep: boolean): Promise<void> {
  const service = accountService();
  const ended = currentSessionEnd();
  const closing = open;
  open = [];
  patch({ offer: CLOSED }); // the dialog does not wait for the account
  await Promise.all(closing.map(async ({ id, record, release }) => {
    if (keep) keepOne(uid, id, record);
    else await finishOne(uid, id, record, ended);
    release();
  }));
  if (service && accountService() === service) refresh(uid, service);
}

// ── Moving ─────────────────────────────────────────────────────────────────

function readSource(c: Pick<Candidate, 'id' | 'kind'>): Item | null {
  if (c.kind === 'browser') return readBrowserItem(c.id);
  const held = readHold(c.id);
  return held && itemOf(held);
}

/** Its stored value is still here, and cannot be read: not one that another tab has moved or removed. */
const unreadable = (c: Candidate): boolean => (c.kind === 'browser' ? !browserReadable() : readKey(c.id) !== null);

/**
 * Another tab has moved it, or is moving it, since this page listed it: it has a record, or a finished move sent
 * exactly this. Judged under the account's lock. A copy kept by choice and edited since is new work.
 */
function movedElsewhere(uid: string, service: CloudGanttStorageService, c: Candidate, item: Item): boolean {
  const earlier = readRecord(uid, c.id);
  if (earlier) return earlier.state !== 'kept' || earlier.fp === fingerprint(item);
  const rows = service.accountRows();
  const heldAt = c.kind === 'unsent' ? Date.parse(readHold(c.id)?.at ?? '') : 0;
  return !!rows && movedBefore(uid, item, rows, heldAt);
}

const week = (days: number[] | undefined): string =>
  canonical([...(days && days.length > 0 ? days : DEFAULT_WORK_DAYS)].sort());

/** This browser's work week, for a project with none of its own that would otherwise change to the account's. */
function carriedWeek(c: Candidate, item: Item, accountDays: number[] | undefined): number[] | undefined {
  if (c.kind === 'unsent' || item.project.workDays?.length) return undefined;
  const here = readBrowserProjects().globalWorkDays;
  return week(here) === week(accountDays) ? undefined : [...(here?.length ? here : DEFAULT_WORK_DAYS)];
}

/** Writes one project and shows it on the page. The page must hold it before any save runs: see endMove. */
async function moveOne(
  uid: string, service: CloudGanttStorageService, id: string, record: UploadRecord, item: Item | null,
  ended: Promise<void>, create: boolean,
): Promise<{ record: UploadRecord; prefLeft: boolean }> {
  const { moved, prefLeft } = await completeMove(uid, id, record, item?.snapshots ?? [], ended, create);
  service.endMove(moved);
  pageData()?.updateData((latest) => withMovedProject(latest, moved));
  return { record: { ...(readRecord(uid, id) ?? record), phase: 3, state: 'moved' }, prefLeft };
}

async function moveTickedOne(
  uid: string, service: CloudGanttStorageService, c: Candidate, accountDays: number[] | undefined,
  ended: Promise<void>, result: MoveResult,
): Promise<'next' | 'unreachable'> {
  const fail = (reason: string): 'next' => {
    result.failed.push({ name: c.name, reason });
    return 'next';
  };
  const item = readSource(c);
  if (!item && unreadable(c)) return fail(REASON_UNREADABLE);
  if (!item || movedElsewhere(uid, service, c, item)) return 'next'; // left out of the count
  const record = newRecord(item, service.takeNextOrder(), carriedWeek(c, item, accountDays));
  if (!writeRecord(uid, c.id, record)) return fail(REASON_FAILED);
  try {
    const done = await moveOne(uid, service, c.id, record, item, ended, true);
    const release = await holdClosing(uid, c.id); // before `moved`, so no other tab finds it free
    writeRecord(uid, c.id, done.record);
    open.push({ id: c.id, record: done.record, release });
    result.moved.push(c.name);
    if (done.prefLeft) result.prefsLeft += 1;
    return 'next';
  } catch (e) {
    console.error('[account] a project was not moved:', codeOf(e));
    fail(isUnreachable(e) ? REASON_UNREACHABLE : REASON_FAILED);
    return isUnreachable(e) ? 'unreachable' : 'next';
  }
}

/**
 * Runs `step` with every save of the page held, so none is sent from a page that does not show the moved project yet.
 * A reload under way ends first, and no import or reload starts meanwhile.
 */
async function whileMoving<T>(service: CloudGanttStorageService, step: () => Promise<T>): Promise<T> {
  patch({ moveRunning: true });
  try {
    await pageData()?.whenNotReading();
    await service.beginMove(MOVE_WAIT_MS);
    return await step();
  } finally {
    service.finishMove();
    patch({ moveRunning: false });
  }
}

/** Moves the ticked projects, one at a time. Every save of the page waits until the last one is written. */
export async function moveTicked(uid: string, ids: string[]): Promise<void> {
  const service = accountService();
  if (!service || state.offer.moving) return;
  const ticked = state.candidates.filter((c) => ids.indexOf(c.id) >= 0);
  const ended = currentSessionEnd();
  const result: MoveResult = { moved: [], failed: [], prefsLeft: 0 };
  patch({ offer: { ...state.offer, moving: true } });
  let reachable = true;
  await withAccountLock(uid, async () => {
    let next = 0;
    try {
      await whileMoving(service, async () => {
        const settings = await readAccountSettings(uid, ended);
        for (; next < ticked.length && reachable; next++) {
          reachable = (await moveTickedOne(uid, service, ticked[next], settings?.globalWorkDays, ended, result)) === 'next';
        }
      });
    } catch (e) {
      console.error('[account] the move could not start:', codeOf(e));
      reachable = false;
    }
    ticked.slice(next).forEach((c) => result.failed.push({ name: c.name, reason: REASON_UNREACHABLE }));
  });
  if (result.moved.length > 0) {
    const reloaded = pageData()?.requestReload();
    if (reachable) await Promise.race([reloaded, ended, new Promise((r) => { setTimeout(r, MOVE_WAIT_MS); })]);
  }
  if (accountService() !== service) return letGo();
  refresh(uid, service);
  // Everything ticked had been moved in another tab: there is no result to show, only the list as it is now.
  const nothing = result.moved.length + result.failed.length === 0;
  if (nothing && state.candidates.length === 0) return closeOffer();
  patch({ offer: { ...state.offer, moving: false, result: nothing ? null : result } });
}

// ── At a settle ────────────────────────────────────────────────────────────

/** A move an earlier visit did not finish. True: the account now holds one more project. */
async function resume(
  uid: string, service: CloudGanttStorageService, id: string, record: UploadRecord, ended: Promise<void>,
): Promise<boolean> {
  const item = isHold(id) ? readSource({ id, kind: 'unsent' }) : readBrowserItem(id);
  // If nothing of it reached the account, start again only with what the person chose.
  const unchanged = !!item && fingerprint(item) === record.fp;
  try {
    await whileMoving(service, async () => {
      const done = await moveOne(uid, service, id, record, item, ended, unchanged);
      writeRecord(uid, id, done.record);
      await finishOne(uid, id, done.record, ended);
    });
    return true;
  } catch (e) {
    console.error('[account] an unfinished move was not completed:', codeOf(e));
    return false;
  }
}

async function finishEarlierMoves(uid: string, service: CloudGanttStorageService, ended: Promise<void>): Promise<void> {
  let added = false;
  const records = recordsFor(uid);
  for (let i = 0; i < records.length; i++) {
    const { id, record } = records[i];
    if (record.state === 'pending') added = (await resume(uid, service, id, record, ended)) || added;
    else if (record.state === 'moved') await ifNotClosing(uid, id, () => finishOne(uid, id, record, ended));
    else if (!readBrowserItem(id)) removeRecord(uid, id);
  }
  if (added) void pageData()?.requestReload();
}

function dropLandedHolds(uid: string, service: CloudGanttStorageService): void {
  const rows = service.accountRows();
  if (rows) heldFor(uid).forEach(({ key, held }) => { if (holdLanded(held, rows)) removeKey(key); });
}

/** The invitation's answer shows first. The banner takes the token when it comes, or after its own 30 s. */
function afterInvitation(ended: Promise<void>): Promise<void> {
  return new Promise((resolve) => {
    const names = ['spert:models-changed', INVITE_CLAIM_SETTLED_EVENT];
    const done = () => {
      names.forEach((name) => window.removeEventListener(name, done));
      resolve();
    };
    names.forEach((name) => window.addEventListener(name, done));
    void ended.then(done);
  });
}

/** Whether the offer opens by itself: for this person's own work, never for what others left here. */
function offerFor(settle: Settle | null): Offer | null {
  const counted = state.candidates.filter(isCounted);
  const oldMode = readKey(KEYS.oldMode);
  if (settle && !settle.invited) removeKey(KEYS.oldMode); // the first settle uses it up, whether or not the offer opens
  if (!settle || counted.length === 0) return null;
  if (settle.restored && !settle.invited && oldMode === 'local-signed-in') return { ...CLOSED, open: true, firstVisit: true };
  const own = counted.some((c) => c.kind === 'unsent' || settle.touched.has(c.id));
  return settle.interactive && own ? { ...CLOSED, open: true } : null;
}

/** Once per session, when the account's first load has been applied. */
export async function runAccountPhase(uid: string): Promise<void> {
  const service = accountService();
  const settle = takeSettle(uid);
  if (!service) return;
  const ended = currentSessionEnd();
  await withAccountLock(uid, async () => {
    if (accountService() !== service) return;
    await finishEarlierMoves(uid, service, ended);
    if (accountService() === service) dropLandedHolds(uid, service);
  });
  if (accountService() !== service) return;
  refresh(uid, service);
  if (settle?.invited && inviteWaiting()) await afterInvitation(ended);
  const offer = accountService() === service ? offerFor(settle) : null;
  if (!offer || state.offer.open) return;
  patchSession({ dialogOpen: false }); // the Account dialog stays open after a sign-in, unless the offer opens
  patch({ offer });
}
