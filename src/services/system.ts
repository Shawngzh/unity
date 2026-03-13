export function getSystemProfile() {
  const info = uni.getSystemInfoSync();
  return {
    platform: info.platform,
    model: info.model,
    pixelRatio: info.pixelRatio,
  };
}
