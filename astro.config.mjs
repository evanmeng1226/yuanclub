import { defineConfig } from "astro/config";
import alpinejs from "@astrojs/alpinejs";
import tailwindcss from "@tailwindcss/vite";
import netlify from "@astrojs/netlify";

export default defineConfig({
  integrations: [
    alpinejs({
      entrypoint: "./src/scripts/main.ts",
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  output: 'server',
  adapter: netlify()
});