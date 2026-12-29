---
name: Workflow configuration visibility
description: Payment configuration inventory can differ from what the managed app receives.
---

Do not conclude that payment credentials are unavailable solely because the environment inventory reports their names absent.

**Why:** During the workspace migration, the inventory reported both Stripe keys absent, but the managed frontend initialized Stripe and the API passed its missing-configuration guard. No credential values were inspected.

**How to apply:** Check the running application's non-sensitive behavior before requesting replacement credentials. Never print or inspect credential values to resolve the discrepancy.
