import { Link } from "wouter";
import liquidIronLogo from "@assets/liquidiron_icon_1769445576246.png";

export function Footer() {
  return (
    <footer className="border-t bg-card mt-auto">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-semibold text-lg mb-4">I Need A...</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Connecting communities with trusted services since 2025
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
                  Find Providers
                </Link>
              </li>
              <li>
                <Link href="/providers" className="text-sm text-muted-foreground hover:text-foreground">
                  For Service Providers
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="text-sm text-muted-foreground hover:text-foreground">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-sm text-muted-foreground hover:text-foreground">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-4">Contact</h3>
            <ul className="space-y-2">
              <li className="text-sm text-muted-foreground">support@trustedmatch.com</li>
              <li className="text-sm text-muted-foreground">Privacy Policy</li>
              <li className="text-sm text-muted-foreground">Terms of Service</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t flex flex-col md:flex-row items-center justify-center relative text-sm text-muted-foreground">
          <div className="md:absolute md:left-0">
            <a href="https://www.liquidiron.dev" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
              <img 
                src={liquidIronLogo} 
                alt="LiquidIron Logo" 
                style={{ height: '60px', width: 'auto' }}
                data-testid="img-liquidiron-logo"
              />
            </a>
          </div>
          <span className="text-center">© 2026 I Need A is a service of Mint Ventures, Inc. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
