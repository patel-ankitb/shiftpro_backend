import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { CheckCircle, ArrowRight, Home } from "lucide-react";

export default function BillingSuccess() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Scroll to top when page loads
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="text-center shadow-lg">
          <CardHeader className="pb-4">
            <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-2xl text-green-700 dark:text-green-300">
              Payment Successful!
            </CardTitle>
            <CardDescription className="text-lg">
              Your subscription has been activated successfully
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p className="mb-2">
                Thank you for choosing ShiftPro! Your free trial has started and your payment method has been set up.
              </p>
              <p>
                You can now access all features and start managing your workforce scheduling.
              </p>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                What's Next?
              </h4>
              <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                <li>• Set up your workplace and departments</li>
                <li>• Add your employees to the system</li>
                <li>• Create your first schedule</li>
                <li>• Explore time tracking features</li>
              </ul>
            </div>

            <div className="space-y-3">
              <Link href="/dashboard">
                <Button className="w-full" size="lg">
                  <Home className="w-4 h-4 mr-2" />
                  Go to Dashboard
                </Button>
              </Link>
              
              <Link href="/billing">
                <Button variant="outline" className="w-full">
                  <ArrowRight className="w-4 h-4 mr-2" />
                  View Billing Details
                </Button>
              </Link>
            </div>

            <div className="text-xs text-gray-500 pt-4 border-t">
              <p>
                Need help getting started? 
                <Link href="/contact" className="text-primary hover:underline ml-1">
                  Contact our support team
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}