import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8000);
createApp().listen(port, () => {
  console.log(`Subscription Tracking API (scaffold) listening on http://localhost:${port}`);
  console.log("Auth stub tokens: test-token-user-1, test-token-user-2 (development only)");
});
