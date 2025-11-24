import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import logoIcon from "@assets/ineeda png_1763942831167.png";

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b" style={{ backgroundColor: '#688c7e' }}>
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <img src={logoIcon} alt="I Need A" className="h-8 w-8 object-contain" />
              <span className="font-bold text-xl text-white">I Need A...</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md text-white" data-testid="link-for-users">
              For Users
            </Link>
            <Link href="/providers" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md text-white" data-testid="link-for-providers">
              For Providers
            </Link>
            <Link href="/how-it-works" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md text-white" data-testid="link-how-it-works">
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
            <Link href="/" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md text-white">
              For Users
            </Link>
            <Link href="/providers" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md text-white">
              For Providers
            </Link>
            <Link href="/how-it-works" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md text-white">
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
