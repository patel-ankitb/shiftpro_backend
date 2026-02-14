import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useOAuth } from "@/hooks/use-oauth";
import { Logo } from "@/components/ui/logo";
import { apiRequest } from "@/lib/queryClient";
import { Clock, Users, Calendar, BarChart3, Shield, Zap, ArrowRight, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { navigate } from "wouter/use-browser-location";
import { usePlan } from "@/contexts/plan-context";
import Navbar from "@/components/layout/navbar";

export default function Login() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const { toast } = useToast();
  const { login } = useAuth();
  const { setPlan } = usePlan();
  const { handleGoogleLogin, isGoogleEnabled, handleMicrosoftLogin, isMicrosoftEnabled } = useOAuth();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await apiRequest("/api/auth/login", "POST", formData);
      const data = await response.json();
      const {
        user: {
          loginUserPlan,
          role,
        },
      } = data;
      if (data.success) {
        login(data.user);
        toast({
          title: "Login successful",
          description: `Welcome back, ${data.user.username}!`,
        });
        
        // Check if user was trying to start a trial
        const selectedPlan = localStorage.getItem('selectedPlan');
        if (selectedPlan) {
          localStorage.removeItem('selectedPlan');
          toast({
            title: "Continuing Trial Setup",
            description: "Redirecting you to complete your free trial...",
          });
          setLocation("/pricing");
          return;
        }
            setPlan(loginUserPlan);
            if (loginUserPlan?.isPlanAccessible ) {
              navigate("/");
            } else if (role === "super_admin") {
              navigate("/role-management");
            }else {
              navigate("/billing");
            }
      } else {
        toast({
          title: "Login failed",
          description: data.error || "Invalid credentials",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "An error occurred during login",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    { icon: Clock, title: "Smart Scheduling", description: "efficient shift scheduling" },
    { icon: Users, title: "Team Management", description: "Organize your workforce efficiently" },
    { icon: Calendar, title: "Leave Management", description: "Streamlined time-off requests" },
    { icon: BarChart3, title: "Analytics", description: "Insights into your operations" },
    { icon: Shield, title: "Compliance", description: "Australian workplace standards" },
    { icon: Zap, title: "Real-time Updates", description: "Instant notifications and sync" }
  ];

  const benefits = [
    "Reduce scheduling time by 75%",
    "Eliminate double bookings",
    "Automate payroll calculations",
    "Improve employee satisfaction"
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
      {/* Left Side - Branding & Features */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-50 to-indigo-100 relative">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-20">
          <svg width="60" height="60" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="dots" patternUnits="userSpaceOnUse" width="60" height="60">
                <circle cx="30" cy="30" r="4" fill="white" fillOpacity="0.05" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-center px-10 py-8">
            <Logo size="lg" showTagline className="mb-6" textColor="text-gray-900" />
            <h2 className="text-4xl font-bold mb-4 leading-tight text-gray-900">
              Transform Your
              <br />
              <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent ">Workforce Management</span>
            </h2>
            <p className="text-xl mb-8 leading-relaxed text-gray-800">
              Join thousands of Australian businesses using ShiftPro to streamline their scheduling and payroll operations.
            </p>

            {/* Benefits List */}
            <div className="space-y-3 mb-10">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <CheckCircle className="h-5 w-5 text-blue-500 flex-shrink-0" />
                  <span className="text-gray-800">{benefit}</span>
                </div>
              ))}
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className="bg-blue-50 p-2 rounded-lg">
                  <feature.icon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-900">{feature.title}</h4>
                  <p className=" text-xs mt-1 text-gray-700">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center bg-gray-50 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <Logo size="md" showTagline />
          </div>

          {/* Login Form */}
          <Card className="border-0 shadow-xl bg-white ">
            <CardHeader className="text-center pb-8">
              <CardTitle className="text-2xl font-bold text-gray-900">Welcome back</CardTitle>
              <CardDescription className="text-base text-gray-700">
                Sign in to your workforce scheduling account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-sm font-medium text-gray-900">Username</Label>
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={formData.username}
                    onChange={handleInputChange}
                    placeholder="Enter your username"
                    className="h-12 bg-white  border-gray-300  text-gray-900  "
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-900">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter your password"
                    className="h-12 bg-white  border-gray-300  text-gray-900 "
                  />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded "
                    />
                    <Label htmlFor="remember-me" className="text-gray-600 ">
                      Remember me
                    </Label>
                  </div>  
                    <Link href="/forgot-password">
                      <Button
                        type="button"
                        variant="link"
                        className="p-0 h-auto text-sm text-blue-600"
                      >
                        Forgot password?
                      </Button>
                    </Link>

                </div>
                <Button
                  type="submit"
                  className="w-full h-12 text-base font-medium"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>

              {/* Divider */}
              {isGoogleEnabled && (
                <>
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-200 " />
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="bg-white  px-4 text-gray-500">Or continue with</span>
                    </div>
                  </div>

                  {/* Google OAuth */}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGoogleLogin}
                      className="w-full h-12 border-2 border-gray-300 hover:text-gray-900 hover:bg-red-50 hover:border-red-300 bg-white text-gray-700 flex items-center justify-center rounded-xl shadow-sm hover:shadow-md transition-all duration-200 font-semibold gap-3"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                      <span>Continue with Google</span>
                    </Button>

                    {isMicrosoftEnabled && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleMicrosoftLogin}
                        className="w-full h-12 border-2 border-gray-300 hover:text-gray-900 hover:bg-blue-50 hover:border-blue-300 bg-white text-gray-700 flex items-center justify-center mt-3 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 font-semibold gap-3"
                      >
                        <svg className="h-5 w-5" viewBox="0 0 23 23">
                          <title>Microsoft</title>
                          <path fill="#f35325" d="M1 1h10v10H1z" />
                          <path fill="#81bc06" d="M12 1h10v10H12z" />
                          <path fill="#05a6f0" d="M1 12h10v10H1z" />
                          <path fill="#ffba08" d="M12 12h10v10H12z" />
                        </svg>
                        <span>Continue with Microsoft</span>
                      </Button>
                    )}
                </>
              )}

              {/* Sign Up Link */}
              <div className="text-center pt-4">
                <p className="text-sm text-gray-600 ">
                  Don't have an account?{" "}
                  <Link href="/signup?tab=signup">
                    <Button variant="link" className="p-0 h-auto text-sm text-blue-600 font-medium">
                      Sign up now
                    </Button>
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Footer */}
          <div className="text-center text-xs text-gray-500 ">
            <p>By signing in, you agree to our <Link href="/terms" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 ">
              Terms of Service
            </Link> and  <Link href="/privacy" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 ">
                Privacy Policy
              </Link> </p>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
