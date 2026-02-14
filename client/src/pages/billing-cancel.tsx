import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { XCircle, RefreshCw, ArrowLeft, Mail } from "lucide-react";

export default function BillingCancel() {
  useEffect(() => {
    // Scroll to top when page loads
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-950 dark:to-orange-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="text-center shadow-lg">
          <CardHeader className="pb-4">
            <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mb-4">
              <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <CardTitle className="text-2xl text-red-700 dark:text-red-300">
              Payment Cancelled
            </CardTitle>
            <CardDescription className="text-lg">
              Your subscription setup was not completed
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <p className="mb-2">
                No worries! Your payment has not been processed and no charges have been made to your account.
              </p>
              <p>
                You can still try our free trial or contact us if you need help.
              </p>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                What happens now?
              </h4>
              <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                <li>• No charges have been made</li>
                <li>• You can try again at any time</li>
                <li>• Your account remains unchanged</li>
                <li>• Free trial is still available</li>
              </ul>
            </div>

            <div className="space-y-3">
              <Link href="/pricing">
                <Button className="w-full" size="lg">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
              </Link>
              
              <Link href="/">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </div>

            <div className="text-xs text-gray-500 pt-4 border-t space-y-2">
              <p>
                Having trouble with payment setup?
              </p>
              <Link href="/contact">
                <Button variant="ghost" size="sm" className="text-xs">
                  <Mail className="w-3 h-3 mr-1" />
                  Contact Support
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}