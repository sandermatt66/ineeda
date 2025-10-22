import { RegistrationForm } from "@/components/RegistrationForm";

export default function Register() {
  return (
    <div className="py-20 bg-background min-h-screen">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Register as a Service Provider
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Join our network of verified professionals and connect with customers in your area
          </p>
        </div>
        <RegistrationForm />
      </div>
    </div>
  );
}
