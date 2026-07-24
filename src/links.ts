import { defineLinks } from "./config";

export const links = defineLinks({
  launch: {
    destination: "https://example.com/product?plan=pro",
    status: 307,
    defaults: {
      utm_source: "shortlink",
      utm_medium: "redirect",
      utm_campaign: "product-launch",
    },
  },
  docs: {
    destination: "https://developers.cloudflare.com/workers/",
    status: 302,
    defaults: {
      utm_source: "auto-redirect",
      utm_medium: "shortlink",
    },
  },
});
