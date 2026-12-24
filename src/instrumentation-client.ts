// Vercel BotID: an invisible browser check attached to quote-form submissions.
// /api/quote reads the verdict with checkBotId(). Skipped in local dev.
import { initBotId } from "botid/client/core";

initBotId({
  protect: [{ path: "/api/quote", method: "POST" }],
});
