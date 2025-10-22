import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { Menu, X } from "lucide-react";
import { useState } from "react";

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">T</span>
              </div>
              <span className="font-bold text-xl">TrustedMatch</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md" data-testid="link-for-users">
              For Users
            </Link>
            <Link href="/providers" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md" data-testid="link-for-providers">
              For Providers
            </Link>
            <Link href="/how-it-works" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md" data-testid="link-how-it-works">
              How It Works
            </Link>
            <ThemeToggle />
            <Button asChild data-testid="button-register-provider">
              <Link href="/register">Register as Provider</Link>
            </Button>
          </nav>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden py-4 border-t flex flex-col gap-2">
            <Link href="/" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md">
              For Users
            </Link>
            <Link href="/providers" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md">
              For Providers
            </Link>
            <Link href="/how-it-works" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md">
              How It Works
            </Link>
            <Button asChild className="mt-2">
              <Link href="/register">Register as Provider</Link>
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
}
