import type { GameSaveData } from '../auth/saveGame';

// Default fallback Google Sheets Web App URL
export const DEFAULT_SHEETS_URL = 'https://script.google.com/macros/s/AKfycbwga-_2lMrdKNERMIRNZzpZ_TJnPl2v1D2JaiUuzXqb5hK_6Iyb3zPLBf0-cXyYyhE7/exec';

export interface SheetUserData {
  email: string;
  name: string;
  recoveryKey: string;
  x: number;
  y: number;
  z: number;
  health: number;
  hunger: number;
  worldSeed: number;
  zombiesKilled: number;
  diamondsCollected: number;
  saveDataJson: string; // The complete stringified GameSaveData
}

/**
 * Sync user save data to Google Sheets Web App URL
 */
export async function syncToGoogleSheets(
  email: string,
  name: string,
  recoveryKey: string,
  saveData: GameSaveData
): Promise<{ success: boolean; error?: string }> {
  const configuredUrl = localStorage.getItem('voxelcraft_sheets_url') || DEFAULT_SHEETS_URL;
  if (!configuredUrl) {
    console.log('[SheetsSync] Google Sheets Sync URL not configured. Sync skipped.');
    return { success: false, error: 'URL not configured' };
  }

  const payload: SheetUserData = {
    email,
    name,
    recoveryKey,
    x: saveData.player.x,
    y: saveData.player.y,
    z: saveData.player.z,
    health: saveData.player.health,
    hunger: saveData.player.hunger,
    worldSeed: saveData.worldSeed,
    zombiesKilled: saveData.zombiesKilled,
    diamondsCollected: saveData.diamondsCollected,
    saveDataJson: JSON.stringify(saveData)
  };

  try {
    // Send data to Google Sheets Web App using POST
    await fetch(configuredUrl, {
      method: 'POST',
      mode: 'no-cors', // Apps Script redirect support
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action: 'save', data: payload })
    });
    return { success: true };
  } catch (err: any) {
    console.error('[SheetsSync] Error syncing to sheets:', err);
    return { success: false, error: err.message || 'Unknown network error' };
  }
}

/**
 * Fetch and restore game save data from Google Sheets using Secret Recovery Key
 */
export async function restoreFromGoogleSheets(
  recoveryKey: string
): Promise<{ success: boolean; data?: GameSaveData; error?: string }> {
  const configuredUrl = localStorage.getItem('voxelcraft_sheets_url') || DEFAULT_SHEETS_URL;
  if (!configuredUrl) {
    return { success: false, error: 'Google Sheets Sync URL not configured in World Options Settings.' };
  }

  try {
    const response = await fetch(configuredUrl, {
      method: 'POST',
      body: JSON.stringify({ action: 'restore', recoveryKey })
    });
    
    if (!response.ok) {
      return { success: false, error: `HTTP ${response.status} from Sheets Web App` };
    }

    const text = await response.text();
    const result = JSON.parse(text);
    if (result.success && result.saveDataJson) {
      const data = JSON.parse(result.saveDataJson) as GameSaveData;
      return { success: true, data };
    } else {
      return { success: false, error: result.error || 'Secret Key not found in Spreadsheet rows.' };
    }
  } catch (err: any) {
    console.error('[SheetsSync] Error restoring from sheets:', err);
    return { success: false, error: 'Could not connect to sheets web app or invalid JSON returned.' };
  }
}
