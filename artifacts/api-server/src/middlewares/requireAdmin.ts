import { clerkClient, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";

// Comma-separated list of the email addresses allowed to use the admin area.
// When unset, nobody is an admin.
function adminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export const requireAdmin: RequestHandler = async (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in required" });
    return;
  }

  try {
    const user = await clerkClient.users.getUser(userId);
    const allowed = adminEmails();
    const isAdmin = user.emailAddresses.some(
      (address) =>
        address.verification?.status === "verified" &&
        allowed.has(address.emailAddress.toLowerCase()),
    );
    if (!isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    next();
  } catch (error) {
    req.log.error({ err: error }, "Could not check admin access");
    res.status(500).json({ error: "Could not check admin access" });
  }
};
