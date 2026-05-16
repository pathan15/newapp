import { HISTORY_CONFIG, SETTINGS_CONFIG } from '../config';

/**
 * Translation history entry
 */
export interface HistoryEntry {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  type: 'text' | 'pdf' | 'voice';
  timestamp: number;
  duration: number; // in milliseconds
}

/**
 * User settings
 */
export interface UserSettings {
  sourceLanguage: string;
  targetLanguage: string;
  theme: 'light' | 'dark' | 'system';
  enableCache: boolean;
  enableHistory: boolean;
  enableOCR: boolean;
  enableTTS: boolean;
}

/**
 * History Manager for managing translation history
 */
export class HistoryManager {
  private storageKey: string;
  private maxItems: number;

  constructor(storageKey: string = HISTORY_CONFIG.STORAGE_KEY, maxItems: number = HISTORY_CONFIG.MAX_ITEMS) {
    this.storageKey = storageKey;
    this.maxItems = maxItems;
  }

  /**
   * Add entry to history
   */
  addEntry(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): HistoryEntry {
    const history = this.getHistory();

    const newEntry: HistoryEntry = {
      ...entry,
      id: this.generateId(),
      timestamp: Date.now(),
    };

    // Add to beginning
    history.unshift(newEntry);

    // Keep only maxItems
    const trimmed = history.slice(0, this.maxItems);

    this.saveHistory(trimmed);
    return newEntry;
  }

  /**
   * Get all history entries
   */
  getHistory(): HistoryEntry[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn('Failed to load history:', error);
      return [];
    }
  }

  /**
   * Search history by text or language pair
   */
  searchHistory(query: string, type?: 'text' | 'pdf' | 'voice'): HistoryEntry[] {
    const history = this.getHistory();
    const lowerQuery = query.toLowerCase();

    return history.filter((entry) => {
      const matchesQuery =
        entry.sourceText.toLowerCase().includes(lowerQuery) ||
        entry.translatedText.toLowerCase().includes(lowerQuery);

      const matchesType = !type || entry.type === type;

      return matchesQuery && matchesType;
    });
  }

  /**
   * Filter history by language pair
   */
  filterByLanguagePair(sourceLanguage: string, targetLanguage: string): HistoryEntry[] {
    const history = this.getHistory();
    return history.filter(
      (entry) =>
        entry.sourceLanguage === sourceLanguage && entry.targetLanguage === targetLanguage
    );
  }

  /**
   * Get history statistics
   */
  getStats(): {
    totalItems: number;
    byType: Record<string, number>;
    uniqueLanguagePairs: number;
    totalTranslationTime: number;
  } {
    const history = this.getHistory();

    const byType: Record<string, number> = {
      text: 0,
      pdf: 0,
      voice: 0,
    };

    let totalTime = 0;
    const languagePairs = new Set<string>();

    history.forEach((entry) => {
      byType[entry.type]++;
      totalTime += entry.duration;
      languagePairs.add(`${entry.sourceLanguage}_${entry.targetLanguage}`);
    });

    return {
      totalItems: history.length,
      byType,
      uniqueLanguagePairs: languagePairs.size,
      totalTranslationTime: totalTime,
    };
  }

  /**
   * Delete specific history entry
   */
  deleteEntry(id: string): boolean {
    const history = this.getHistory();
    const index = history.findIndex((entry) => entry.id === id);

    if (index > -1) {
      history.splice(index, 1);
      this.saveHistory(history);
      return true;
    }

    return false;
  }

  /**
   * Clear all history
   */
  clearHistory(): void {
    this.saveHistory([]);
  }

  /**
   * Export history as JSON
   */
  exportHistory(): string {
    const history = this.getHistory();
    return JSON.stringify(history, null, 2);
  }

  /**
   * Import history from JSON
   */
  importHistory(jsonData: string): number {
    try {
      const imported = JSON.parse(jsonData) as HistoryEntry[];

      if (!Array.isArray(imported)) {
        throw new Error('Invalid history format');
      }

      const current = this.getHistory();
      const merged = [...imported, ...current].slice(0, this.maxItems);

      this.saveHistory(merged);
      return imported.length;
    } catch (error) {
      console.error('Failed to import history:', error);
      throw new Error('Invalid history format');
    }
  }

  /**
   * Save history to localStorage
   */
  private saveHistory(history: HistoryEntry[]): void {
    if (typeof localStorage === 'undefined') return;

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(history));
    } catch (error) {
      console.warn('Failed to save history:', error);
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Settings Manager for managing user preferences
 */
export class SettingsManager {
  private storageKey: string;
  private defaults: UserSettings;

  constructor(storageKey: string = SETTINGS_CONFIG.STORAGE_KEY, defaults: UserSettings = SETTINGS_CONFIG.DEFAULTS as UserSettings) {
    this.storageKey = storageKey;
    this.defaults = defaults;
  }

  /**
   * Get settings
   */
  getSettings(): UserSettings {
    if (typeof localStorage === 'undefined') {
      return this.defaults;
    }

    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? { ...this.defaults, ...JSON.parse(stored) } : this.defaults;
    } catch (error) {
      console.warn('Failed to load settings:', error);
      return this.defaults;
    }
  }

  /**
   * Update settings
   */
  updateSettings(updates: Partial<UserSettings>): UserSettings {
    const current = this.getSettings();
    const updated = { ...current, ...updates };

    this.saveSettings(updated);
    return updated;
  }

  /**
   * Update single setting
   */
  updateSetting<K extends keyof UserSettings>(key: K, value: UserSettings[K]): UserSettings {
    const current = this.getSettings();
    current[key] = value;

    this.saveSettings(current);
    return current;
  }

  /**
   * Reset to defaults
   */
  resetToDefaults(): UserSettings {
    this.saveSettings(this.defaults);
    return this.defaults;
  }

  /**
   * Save settings to localStorage
   */
  private saveSettings(settings: UserSettings): void {
    if (typeof localStorage === 'undefined') return;

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(settings));
    } catch (error) {
      console.warn('Failed to save settings:', error);
    }
  }
}

/**
 * Data Manager for managing all user data
 */
export class DataManager {
  private historyManager: HistoryManager;
  private settingsManager: SettingsManager;

  constructor(historyManager: HistoryManager, settingsManager: SettingsManager) {
    this.historyManager = historyManager;
    this.settingsManager = settingsManager;
  }

  /**
   * Export all user data
   */
  exportData(): string {
    const data = {
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      history: this.historyManager.getHistory(),
      settings: this.settingsManager.getSettings(),
    };

    return JSON.stringify(data, null, 2);
  }

  /**
   * Import user data
   */
  importData(jsonData: string): { historyImported: number; settingsImported: boolean } {
    try {
      const data = JSON.parse(jsonData);

      let historyImported = 0;
      let settingsImported = false;

      if (data.history && Array.isArray(data.history)) {
        historyImported = this.historyManager.importHistory(JSON.stringify(data.history));
      }

      if (data.settings && typeof data.settings === 'object') {
        this.settingsManager.updateSettings(data.settings);
        settingsImported = true;
      }

      return { historyImported, settingsImported };
    } catch (error) {
      console.error('Failed to import data:', error);
      throw new Error('Invalid data format');
    }
  }

  /**
   * Get storage usage estimate
   */
  getStorageUsage(): {
    history: string;
    settings: string;
    total: string;
  } {
    let historySize = 0;
    let settingsSize = 0;

    if (typeof localStorage !== 'undefined') {
      const historyData = localStorage.getItem(HISTORY_CONFIG.STORAGE_KEY);
      const settingsData = localStorage.getItem(SETTINGS_CONFIG.STORAGE_KEY);

      historySize = historyData ? historyData.length : 0;
      settingsSize = settingsData ? settingsData.length : 0;
    }

    return {
      history: this.formatBytes(historySize),
      settings: this.formatBytes(settingsSize),
      total: this.formatBytes(historySize + settingsSize),
    };
  }

  /**
   * Clear all user data
   */
  clearAllData(): void {
    if (typeof localStorage === 'undefined') return;

    localStorage.removeItem(HISTORY_CONFIG.STORAGE_KEY);
    localStorage.removeItem(SETTINGS_CONFIG.STORAGE_KEY);
  }

  /**
   * Format bytes to human-readable format
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

/**
 * Create and export singleton instances
 */
export const historyManager = new HistoryManager();
export const settingsManager = new SettingsManager();
export const dataManager = new DataManager(historyManager, settingsManager);

// Export types
export type { HistoryEntry, UserSettings };
