import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import { requireAdmin } from "./middlewares/requireAdmin";
import router from "./routes";
import { logger } from "./lib/logger";
import { registerRoutes } from "./routes/routes";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Must be mounted before the body parsers: the proxy streams raw bytes.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
app.use(cors());
// Stripe signs the exact bytes, so this route must be read before the JSON parser.
app.use("/api/stripe-webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Everything under /api/admin requires a signed-in admin. Keep this above the
// route registrations. Sign-in is only checked here so public routes are unaffected.
app.use(
  "/api/admin",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  requireAdmin,
);

app.use("/api", router);
await registerRoutes(app);

export default app;
