import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { usePlan } from "@/contexts/plan-context";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function OAuthSuccess() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { setPlan } = usePlan();
  const { toast } = useToast();

  useEffect(() => {
    const handleOAuthCallback = () => {
      try {
        // Get user data from URL parameter
        const params = new URLSearchParams(window.location.search);
        const userDataParam = params.get("user");

        if (!userDataParam) {
          toast({
            title: "Authentication Error",
            description: "No user data received from Google",
            variant: "destructive",
          });
          setLocation("/login");
          return;
        }

        // Decode and parse user data
        const userData = JSON.parse(decodeURIComponent(userDataParam));

        // Log the user in using the auth context
        login(userData);

        // Set the plan if available
        if (userData.loginUserPlan) {
          setPlan(userData.loginUserPlan);
        }

        // Show success message
        toast({
          title: "Welcome!",
          description: `Successfully signed in with Google as ${userData.email}`,
        });

        // Redirect based on user's plan and role
        if (userData.loginUserPlan?.isPlanAccessible || userData.role === "super_admin") {
          setLocation("/");
        } else {
          setLocation("/billing");
        }
      } catch (error) {
        console.error("OAuth callback error:", error);
        toast({
          title: "Authentication Error",
          description: "Failed to process Google sign-in",
          variant: "destructive",
        });
        setLocation("/login");
      }
    };

    handleOAuthCallback();
  }, [login, setPlan, setLocation, toast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Completing sign-in...
        </h2>
        <p className="text-gray-600">
          Please wait while we set up your account
        </p>
      </div>
    </div>
  );
}
