import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";

export default defineConfig({
  plugins: [vue(), vueDevTools()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three",
              test: /node_modules\/three\//,
            },
            {
              name: "gsap",
              test: /node_modules\/gsap\//,
            },
            {
              name: "vue",
              test: /node_modules\/(?:vue|@vue)\//,
            },
          ],
        },
      },
    },
  },
});
