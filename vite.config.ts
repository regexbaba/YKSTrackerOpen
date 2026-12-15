import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    tailwind(),
    {
      name: "preload-session-client",
      transformIndexHtml(_, { bundle }) {
        // Fetch the configured auth client alongside the entry instead of after it.
        const client = Object.values(bundle || {}).find(
          (chunk) =>
            chunk.type === "chunk" &&
            chunk.isDynamicEntry &&
            chunk.facadeModuleId?.includes("@supabase/supabase-js/"),
        );
        return client
          ? [
              {
                tag: "link",
                attrs: {
                  rel: "modulepreload",
                  crossorigin: "",
                  href: "/" + client.fileName,
                },
                injectTo: "head",
              },
            ]
          : [];
      },
    },
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "YKSTracker",
        short_name: "YKSTracker",
        lang: "tr",
        description: "TYT ve AYT konu takibi ve günlük çalışma planı",
        display: "standalone",
        start_url: "/",
        background_color: "#050505",
        theme_color: "#e11d2e",
        icons: [192, 512].map((size) => ({
          src: "/logo" + size + ".png",
          sizes: size + "x" + size,
          type: "image/png",
        })),
      },
      workbox: {
        globIgnores: ["**/teacher.worker-*.js"],
        globPatterns: ["**/*.{js,css,woff2,html,png,svg}"],
        maximumFileSizeToCacheInBytes: 4000000,
      },
    }),
  ],
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        if (
          warning.code === "MODULE_LEVEL_DIRECTIVE" &&
          warning.id?.includes("lucide-react") &&
          warning.message.includes("use client")
        )
          return;
        warn(warning);
      },
    },
    chunkSizeWarningLimit: 1500,
  },
};
