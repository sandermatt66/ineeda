import { Switch, Route, Router as WouterRouter } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import Home from "@/pages/Home";
import Register from "@/pages/Register";
import RegistrationSuccess from "@/pages/RegistrationSuccess";
import Activate from "@/pages/Activate";
import SearchResults from "@/pages/SearchResults";
import HowItWorksPage from "@/pages/HowItWorksPage";
import ProvidersPage from "@/pages/ProvidersPage";
import AdminAuth from "@/components/AdminAuth";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/register" component={Register} />
      <Route path="/registration-success" component={RegistrationSuccess} />
      <Route path="/activate" component={Activate} />
      <Route path="/search" component={SearchResults} />
      <Route path="/how-it-works" component={HowItWorksPage} />
      <Route path="/providers" component={ProvidersPage} />
      <Route path="/admin" component={AdminAuth} />
      <Route path="/sign-in/*?" component={AdminAuth} />
      <Route path="/sign-up/*?" component={AdminAuth} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-1">
              <Router />
            </main>
            <Footer />
          </div>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
