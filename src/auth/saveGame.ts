// ============================================================
// Game Save / Load System
// Uses Firebase Firestore to persist game state per user
// ============================================================

import { db, IS_CONFIGURED, doc, setDoc, getDoc, deleteDoc } from './firebase';
import type { User } from './firebase';
import { BlockType } from '../world/block';

export interface GameSaveData {
  version: number;
  savedAt: number; // timestamp
  player: {
    x: number;
    y: number;
    z: number;
    health: number;
    hunger: number;
    entertainment?: number;
    customization?: {
      name: string;
      gender: string;
      skinColor: number;
      shirtColor: number;
      pantsColor: number;
      eyeColor: number;
      mouthType: string;
      hairColor: number;
      hasCap: boolean;
      capType: string;
      capColor: number;
    };
    flyMode: boolean;
  };
  hotbarSlots: number[];
  activeSlotIndex: number;
  timeOfDay: number;
  modifiedBlocks: Record<string, number>; // key -> BlockType
  worldSeed: number;
  // Stats
  zombiesKilled: number;
  diamondsCollected: number;
  recoveryKey?: string;
  nameplates?: any[];
}

export const SAVE_VERSION = 1;

/**
 * Save current game state to Firestore
 */
export async function saveGame(
  user: User,
  saveData: GameSaveData
): Promise<{ success: boolean; error?: string }> {
  if (!IS_CONFIGURED || !db) {
    return { success: false, error: 'Firebase not configured. Please add your Firebase config in src/auth/firebase.ts' };
  }

  try {
    const saveRef = doc(db, 'saves', user.uid);
    await setDoc(saveRef, {
      ...saveData,
      savedAt: Date.now(),
      version: SAVE_VERSION,
      userDisplayName: user.displayName,
      userEmail: user.email,
      userPhoto: user.photoURL
    });
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unknown error saving game' };
  }
}

/**
 * Load game state from Firestore
 */
export async function loadGame(user: User): Promise<{ data: GameSaveData | null; error?: string }> {
  if (!IS_CONFIGURED || !db) {
    return { data: null, error: 'Firebase not configured' };
  }

  try {
    const saveRef = doc(db, 'saves', user.uid);
    const snap = await getDoc(saveRef);
    if (snap.exists()) {
      return { data: snap.data() as GameSaveData };
    }
    return { data: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Unknown error loading game' };
  }
}

/**
 * Delete game state from Firestore to reset progress
 */
export async function deleteGame(user: User): Promise<{ success: boolean; error?: string }> {
  if (!IS_CONFIGURED || !db) {
    return { success: false, error: 'Firebase not configured' };
  }

  try {
    const saveRef = doc(db, 'saves', user.uid);
    await deleteDoc(saveRef);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unknown error resetting progress' };
  }
}

/**
 * Collect current game state from all the live variables
 */
export function collectSaveData(
  playerPos: { x: number; y: number; z: number },
  playerHealth: number,
  playerHunger: number,
  flyMode: boolean,
  hotbarSlots: number[],
  activeSlotIndex: number,
  timeOfDay: number,
  modifiedBlocks: Map<string, BlockType>,
  worldSeed: number,
  zombiesKilled: number,
  diamondsCollected: number,
  recoveryKey: string,
  nameplates: any[],
  playerEntertainment?: number,
  playerCustomization?: any
): GameSaveData {
  // Serialize modified blocks map
  const blocksRecord: Record<string, number> = {};
  modifiedBlocks.forEach((val, key) => {
    blocksRecord[key] = val;
  });

  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    player: {
      x: Math.round(playerPos.x * 10) / 10,
      y: Math.round(playerPos.y * 10) / 10,
      z: Math.round(playerPos.z * 10) / 10,
      health: playerHealth,
      hunger: playerHunger,
      entertainment: playerEntertainment ?? 0,
      customization: playerCustomization,
      flyMode
    },
    hotbarSlots: [...hotbarSlots],
    activeSlotIndex,
    timeOfDay,
    modifiedBlocks: blocksRecord,
    worldSeed,
    zombiesKilled,
    diamondsCollected,
    recoveryKey,
    nameplates
  };
}

/**
 * Restore modified blocks map from a save
 */
export function restoreModifiedBlocks(
  record: Record<string, number>,
  targetMap: Map<string, BlockType>
): void {
  targetMap.clear();
  for (const [key, val] of Object.entries(record)) {
    targetMap.set(key, val as BlockType);
  }
}
