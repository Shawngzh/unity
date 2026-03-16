const STORAGE_KEYS = {
  progress: "match3_progress",
  settings: "match3_settings",
};

function readStorage(key, fallback) {
  try {
    const value = uni.getStorageSync(key);
    if (value === "" || value === null || value === undefined) {
      return fallback;
    }
    return value;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    uni.setStorageSync(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

export function loadProgress(fallback = null) {
  return readStorage(STORAGE_KEYS.progress, fallback);
}

export function saveProgress(progress) {
  return writeStorage(STORAGE_KEYS.progress, progress);
}

export function loadSettings(fallback = null) {
  return readStorage(STORAGE_KEYS.settings, fallback);
}

export function saveSettings(settings) {
  return writeStorage(STORAGE_KEYS.settings, settings);
}

export { STORAGE_KEYS };
