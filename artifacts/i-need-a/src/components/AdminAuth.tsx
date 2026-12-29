import { useEffect, type ReactNode } from "react";
import { ClerkProvider, Show, SignIn, SignUp, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { Redirect, Route, Switch, useLocation } from "wouter";
import { queryClient } from "@/lib/queryClient";
import Admin from "@/pages/Admin";
import logoIcon from "@assets/ineeda png_1763942831167.png";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in development, set automatically in production.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

// Clerk passes full paths, but wouter's setLocation prepends the base.
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const appearance = {
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${logoIcon}`,
  },
  variables: {
    colorPrimary: "hsl(var(--primary))",
    colorPrimaryForeground: "hsl(var(--primary-foreground))",
    colorForeground: "hsl(var(--foreground))",
    colorMutedForeground: "hsl(var(--muted-foreground))",
    colorDanger: "hsl(var(--destructive))",
    colorBackground: "hsl(var(--card))",
    colorInput: "hsl(var(--card))",
    colorInputForeground: "hsl(var(--foreground))",
    colorNeutral: "hsl(var(--foreground))",
    fontFamily: "var(--font-sans)",
    borderRadius: "var(--radius)",
  },
};

// Drops cached admin data whenever the signed-in user changes.
function ClearCacheOnUserChange() {
  const { addListener } = useClerk();

  useEffect(() => {
    let previousUserId: string | null | undefined;
    return addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (previousUserId !== undefined && previousUserId !== userId) {
        queryClient.clear();
      }
      previousUserId = userId;
    });
  }, [addListener]);

  return null;
}

function AuthPage({ children }: { children: ReactNode }) {
  return <div className="flex justify-center px-4 py-12">{children}</div>;
}

/** The only routes that load Clerk: the admin page and its sign-in screens. */
export default function AdminAuth() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={appearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      signInFallbackRedirectUrl={`${basePath}/admin`}
      signUpFallbackRedirectUrl={`${basePath}/admin`}
      localization={{
        signIn: {
          start: { title: "Admin sign in", subtitle: "Sign in to manage providers" },
        },
        signUp: {
          start: { title: "Create your account", subtitle: "Use your admin email address" },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <ClearCacheOnUserChange />
      <Switch>
        <Route path="/admin">
          <Show when="signed-in">
            <Admin />
          </Show>
          <Show when="signed-out">
            <Redirect to="/sign-in" replace />
          </Show>
        </Route>
        <Route path="/sign-in/*?">
          <AuthPage>
            <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
          </AuthPage>
        </Route>
        <Route path="/sign-up/*?">
          <AuthPage>
            <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
          </AuthPage>
        </Route>
      </Switch>
    </ClerkProvider>
  );
}
