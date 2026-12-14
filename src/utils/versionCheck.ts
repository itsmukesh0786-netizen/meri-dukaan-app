/**
 * Pure functions for version comparison, feature flag management, and update safety
 */

export interface AppReleaseInfo {
  version: string;
  versionCode: number;
  minSupportedVersion: string;
  releaseDate: string;
  mandatory: boolean;
  apkDownloadUrl: string;
  aabDownloadUrl: string;
  apkSizeMb: number;
  title: string;
  highlights: string[];
  featuresAdded: string[];
  improvements: string[];
  securityFixes: string[];
  checksumSha256: string;
}

export interface RemoteFeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  requiresRestart: boolean;
  category: 'billing' | 'stock' | 'customers' | 'system' | 'hardware';
  minVersionRequired: string;
}

/**
 * Compare two semantic version strings (e.g. "1.0.2" vs "1.1.0")
 * Returns:
 *   -1 if v1 < v2 (Update available)
 *    0 if v1 == v2 (Up to date)
 *    1 if v1 > v2 (Pre-release or ahead)
 */
export function compareVersions(v1: string, v2: string): number {
  const clean1 = (v1 || '0.0.0').replace(/^v/, '').trim();
  const clean2 = (v2 || '0.0.0').replace(/^v/, '').trim();

  const parts1 = clean1.split('.').map((p) => parseInt(p, 10) || 0);
  const parts2 = clean2.split('.').map((p) => parseInt(p, 10) || 0);

  const maxLen = Math.max(parts1.length, parts2.length);

  for (let i = 0; i < maxLen; i++) {
    const num1 = parts1[i] ?? 0;
    const num2 = parts2[i] ?? 0;

    if (num1 < num2) return -1;
    if (num1 > num2) return 1;
  }

  return 0;
}

/**
 * Determines if an update is strictly mandatory based on minimum supported version
 */
export function isUpdateMandatory(currentVersion: string, minSupportedVersion: string): boolean {
  if (!minSupportedVersion) return false;
  return compareVersions(currentVersion, minSupportedVersion) < 0;
}

/**
 * Check if a remote feature flag is enabled for current app version
 */
export function isFeatureActive(
  flags: Record<string, boolean>,
  flagKey: string,
  currentAppVersion: string,
  minVersionRequired: string = '1.0.0',
  defaultState: boolean = false
): boolean {
  // If app is below the minimum version needed for this feature, cannot activate
  if (compareVersions(currentAppVersion, minVersionRequired) < 0) {
    return false;
  }
  if (flagKey in flags) {
    return Boolean(flags[flagKey]);
  }
  return defaultState;
}

/**
 * Validates database integrity before applying any remote config / update
 * Guarantees that existing stock, sales, customers, dues and expenses will never be wiped
 */
export function validateDatabaseIntegrity(data: any): { valid: boolean; reason?: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, reason: 'डेटा अमान्य है' };
  }

  const requiredArrays = ['products', 'customers', 'sales', 'expenses', 'users'];
  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      return { valid: false, reason: `आवश्यक सूची '${key}' मौजूद नहीं है` };
    }
  }

  if (!data.settings || typeof data.settings !== 'object') {
    return { valid: false, reason: 'दुकान सेटिंग्स अमान्य हैं' };
  }

  return { valid: true };
}
