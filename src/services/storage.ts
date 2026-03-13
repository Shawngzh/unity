const KEY_PREFIX = "uni-match3:";

export function setLocal<T>(key: string, value: T): void {
  uni.setStorageSync(`${KEY_PREFIX}${key}`, value);
}

export function getLocal<T>(key: string, fallback: T): T {
  const value = uni.getStorageSync(`${KEY_PREFIX}${key}`);
  return value === "" || value === null || value === undefined
    ? fallback
    : (value as T);
}
