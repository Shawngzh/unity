import { defineConfig, type PluginOption } from "vite";
import Uni from "@dcloudio/vite-plugin-uni";
import { fileURLToPath, URL } from "node:url";

const uni =
  (Uni as unknown as { default?: { default?: () => unknown; (): unknown } })
    .default?.default ??
  (Uni as unknown as { default?: () => unknown }).default ??
  (Uni as unknown as () => PluginOption);

export default defineConfig({
  plugins: [uni() as PluginOption],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
