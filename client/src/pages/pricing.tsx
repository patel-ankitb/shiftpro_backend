import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Link, useLocation } from "wouter";
import { Check, Star, ArrowLeft, Loader2, ChevronUp, ChevronDown, CheckCircle, X, Menu } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import type { BillingPlan } from "@shared/schema";
import { usePlan } from "@/contexts/plan-context";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@radix-ui/react-collapsible";
import { Logo } from "@/components/ui/logo";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { motion } from "framer-motion";


export default function Pricing() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const [isAnnual, setIsAnnual] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
    const { refetchPlan } = usePlan();
  const [searchTerm, setSearchTerm] = useState("");
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleItem = (id: string) => {
    setOpenItems(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  // Fetch billing plans from the new Chargebee service with consolidated pricing
  const { data: billingPlans = [], isLoading: plansLoading } = useQuery<any[]>({
    queryKey: ['/api/billing/plans'],
    enabled: true,
  });

  // Get plan ID for the backend API based on billing cycle
  const getPlanId = (planName: string) => {
    const planData = billingPlans.find(p => p?.plan?.name === planName);
    if (!planData?.pricing) return null;

    const pricingOption = planData.pricing.find((p: any) =>
      isAnnual ? p.period === 'year' : p.period === 'month'
    );
    return pricingOption?.planId;
  };

  const startTrialMutation = useMutation({
    mutationFn: async ({ planName }: { planName: string }) => {
      const planId = getPlanId(planName);
      if (!planId) {
        throw new Error("Invalid plan or pricing option selected");
      }

      const response = await apiRequest("/api/billing/start-trial", "POST", {
        planId,
        billingCycle: isAnnual ? 'annual' : 'monthly'
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Free Trial Started!",
        description: "Redirecting you to dashboard...",
      });

      // Redirect to Chargebee hosted page
      refetchPlan();
      setLocation("/dashboard");
    },
    onError: (error: any) => {
      console.error("Trial start error:", error);
      const errorMessage = error?.message || error?.toString() || "Something went wrong. Please try again.";
      toast({
        title: "Error Starting Trial",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Check for stored plan after login
  useEffect(() => {
    if (user && !authLoading) {
      const selectedPlan = localStorage.getItem('selectedPlan');
      if (selectedPlan) {
        try {
          const { planName, isAnnual: storedIsAnnual } = JSON.parse(selectedPlan);
          localStorage.removeItem('selectedPlan');
          setIsAnnual(storedIsAnnual);
          toast({
            title: "Continuing Trial Setup",
            description: `Starting your ${planName} free trial...`,
          });
          startTrialMutation.mutate({ planName });
        } catch (error) {
          console.error('Error parsing stored plan:', error);
          localStorage.removeItem('selectedPlan');
        }
      }
    }
  }, [user, authLoading, startTrialMutation, toast]);

  const handleStartTrial = (planName: string) => {
    if (!user) {
      // Store the selected plan in localStorage so we can continue after login
      localStorage.setItem('selectedPlan', JSON.stringify({ planName, isAnnual }));
      toast({
        title: "Login Required",
        description: "Please log in to start your free trial.",
      });
      setLocation('/login');
      return;
    }

    setLoadingPlan(planName); // mark which button is loading
    startTrialMutation.mutate(
      { planName },
      {
        onSettled: () => {
          setLoadingPlan(null); // reset after success or error
        },
      }
    );
  };

  // Transform billing plans data for UI
  const plans = billingPlans
    .filter(planData => planData?.plan)
    .map(planData => {
      const plan = planData.plan;
      const pricing = planData.pricing || [];

      // Get the right price based on billing cycle
      const pricingOption = pricing.find((p: any) =>
        isAnnual ? p.period === 'year' : p.period === 'month'
      );

      const price = pricingOption ? pricingOption.price : 0;
      const savings = isAnnual && pricingOption?.savings ? pricingOption.savings : 0;

      const employeeText = plan.metadata?.employeeLimit === 999999 || plan.metadata?.employeeLimit >= 300
        ? "Unlimited employees"
        : `Up to ${plan.metadata?.employeeLimit || 0} employees`;

      // Generate features based on plan capabilities
      const features: string[] = [];
      const planFeatures = plan.metadata?.features || [];

      if (planFeatures.includes('easyScheduling')) features.push("Employee scheduling");
      if (planFeatures.includes('timeClocking')) features.push("Time tracking");
      if (planFeatures.includes('timesheets')) features.push("Timesheets");
      if (planFeatures.includes('mobileApp')) features.push("Mobile app access");
      if (planFeatures.includes('shiftReminders')) features.push("Shift reminders");
      if (plan.metadata?.locationLimit > 1) features.push(`${plan.metadata.locationLimit === 999999 ? 'Unlimited' : plan.metadata.locationLimit} locations`);
      if (planFeatures.includes('reportsAdvanced')) features.push("Advanced reporting");
      if (planFeatures.includes('payrollCalculation')) features.push("Payroll integration");
      if (planFeatures.includes('roleLeaveManagement')) features.push("Leave management");
      if (planFeatures.includes('integrations')) features.push("Third-party integrations");
      if (planFeatures.includes('singleSignOn')) features.push("Single sign-on");
      if (planFeatures.includes('geofencing')) features.push("Geofencing");
      if (planFeatures.includes('activityLogs')) features.push("Activity logs");
      if (plan.name === "Enterprise") features.push("Dedicated support");

      return {
        name: plan.name,
        price: price,
        originalPrice: isAnnual && pricingOption?.monthlyEquivalent ? pricingOption.monthlyEquivalent * 12 : null,
        savings: savings,
        description: plan.description,
        employees: employeeText,
        features: features,
        popular: plan.name === "Business", // Make Business plan popular
        cta: plan.name === "Free" ? "Get Started" :
          plan.name === "Enterprise" ? "Contact Sales" : "Start Free Trial",
      };
    });

  const features = [
    "14-day free trial on all plans",
    "No setup fees",
    "Cancel anytime",
    "Australian Fair Work Act compliant",
    "24/7 customer support",
    "Regular feature updates"
  ];
  const categories = [
    {
      title: "Frequently Asked Questions",
      faqs: [
        {
          id: "setup",
          question: "Can I change plans at any time?",
          answer: "Yes, you can upgrade or downgrade your plan at any time. Changes will be prorated and reflected in your next billing cycle."
        },
        {
          id: "trial",
          question: "Is there a setup fee?",
          answer: "No, there are no setup fees or hidden costs. You only pay for your chosen plan."
        },
        {
          id: "data-import",
          question: "What happens after the free trial?",
          answer: "After your 14-day free trial ends, you'll be charged for your selected plan. You can cancel anytime during the trial with no charges."
        },
        {
          id: "training",
          question: "Do you offer refunds?",
          answer: "Yes, we offer a 30-day money-back guarantee. If you're not satisfied, contact us for a full refund."
        }
      ]
    },
  ];
  const filteredCategories = categories.map(category => ({
    ...category,
    faqs: category.faqs.filter(faq =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(category => category.faqs.length > 0);

  if (authLoading || plansLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100  flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 ">
      {/* Header */}
      {!user && <Navbar />}
    
      <div className="container mx-auto px-4 py-8">
        {user && <Link href="/billing">
          <Button variant="ghost" className="mb-8">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>
        </Link>}
       

        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true, amount: 0.2 }}
        >
          <div className="text-center mb-16 sm:pt-8">
            <h1 className="md:text-5xl text-3xl font-bold text-gray-900 mb-6">
              Simple, Transparent{" "}
              <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">
                Pricing
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Choose the plan that fits your business. Start with a 14-day free trial, no credit card required.
            </p>

            {/* Billing Toggle */}
            <div className="flex items-center justify-center space-x-4 mb-12">
              <span className={`text-sm ${!isAnnual ? "text-gray-900 font-semibold" : "text-gray-500"}`}>
                Monthly
              </span>
              <Switch  checked={isAnnual} onCheckedChange={setIsAnnual} />
              <span className={`text-sm ${isAnnual ? "text-gray-900 font-semibold" : "text-gray-500"}`}>
                Annual
              </span>
              <Badge variant="secondary" className="ml-2">
                Save 20%
              </Badge>
            </div>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        <div className="flex flex-wrap justify-center gap-6 lg:gap-8 mb-16">
          {plans.map((plan, index) => (
            <motion.div
              key={index}
              initial={{
                opacity: 0,
                x: index % 2 === 0 ? -80 : 80,
              }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.7,
                ease: "easeOut",
                delay: index * 0.1,
              }}
              viewport={{ once: true, amount: 0.2 }}
              className="w-full sm:w-[80%] md:w-[70%] lg:w-[45%] xl:w-[40%] max-w-md"
            >
              <Card
                className={`relative flex flex-col w-full border bg-white text-gray-900 dark:bg-white dark:text-gray-900 dark:border-gray-200 transition-shadow ${plan.popular ? "ring-2 ring-blue-200 lg:scale-105" : ""
                  }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-blue-500 text-white px-4 py-1">
                      <Star className="h-4 w-4 mr-1" />
                      Most Popular
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <CardDescription className="text-sm mb-4 text-gray-600">
                    {plan.description}
                  </CardDescription>
                  <div className="mb-2">
                    <span className="text-4xl font-bold text-gray-900">
                      ${isAnnual ? Math.round(plan.price / 12) : plan.price}
                    </span>
                    <span className="text-gray-500">/month</span>

                    {isAnnual && plan.savings > 0 && (
                      <div className="text-sm text-green-600 mt-1">
                        Save {plan.savings}% with annual billing
                      </div>
                    )}

                    {isAnnual && (
                      <div className="text-xs text-gray-500 mt-1">
                        Billed annually (${plan.price})
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{plan.employees}</p>
                </CardHeader>

                <CardContent className="flex flex-col flex-1">
                  <ul
                    className={`space-y-3 mb-6 flex-1 ${plan.popular ? "" : "sm:min-h-[290px]"
                      }`}
                  >
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                        <span className="text-sm text-gray-700">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    className={`w-full mt-auto ${plan.popular ? "" : "border border-gray-300"
                      }`}
                    variant={plan.popular ? "default" : "none"}
                    onClick={() => {
                      if (plan.cta === "Start Free Trial") {
                        handleStartTrial(plan.name)
                      } else if (plan.cta === "Contact Sales") {
                        window.location.href =
                          "mailto:sales@shiftpro.com.au?subject=Enterprise Plan Inquiry"
                      } else if (plan.cta === "Get Started" && plan.name === "Free") {
                        setLocation("/signup")
                      }
                    }}
                    disabled={!!loadingPlan}
                  >
                    {loadingPlan === plan.name ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Starting...
                      </>
                    ) : (
                      plan.cta
                    )}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
      {/* Features List */}
      <div className=" bg-white   sm:p-8 mb-4">
        <div className="container mx-auto px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.2 }}
          >
            <h3 className="text-4xl font-bold text-gray-900  mb-6 text-center">
              What's Included In  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Every Plan</span>
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mx-auto max-w-5xl  rounded-3xl p-4 sm:p-12 shadow-xl border border-blue-100 hover:shadow-lg ">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 min-w-fit" />
                  <span className="text-gray-900 font-semibold ">{feature}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* FAQ Section */}

      <div className=" max-w-4xl mx-auto  ">
        <div className="container mx-auto px-4 py-8">
          {filteredCategories.map((category, categoryIndex) => (
            <div key={categoryIndex}>
              <h3 className="text-4xl font-bold text-gray-900  mb-6 text-center">
                Frequently Asked  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Questions</span>
              </h3>
              <div className="space-y-4">
                {category.faqs.map((faq) => (
                  <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true, amount: 0.2 }}
                  >
                    <Card key={faq.id} className="group bg-white border border-blue-200 hover:border-blue-200 transition-all duration-300 shadow-none hover:shadow-lg">
                      <Collapsible
                        open={openItems.includes(faq.id)}
                        onOpenChange={() => toggleItem(faq.id)}
                      >
                        <CollapsibleTrigger asChild>
                          <CardHeader className="cursor-pointer rounded-lg hover:rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 border border-slate-100 hover:border-blue-200   p-4 text-gray-600">

                            <div className="flex items-center justify-between">
                              <CardTitle className="text-md text-left group-hover:text-blue-600 transition-colors">
                                {faq.question}
                              </CardTitle>
                              {openItems.includes(faq.id) ? (
                                <ChevronUp className="h-5 w-5 text-gray-500 group-hover:text-blue-600" />
                              ) : (
                                <ChevronDown className="h-5 w-5 text-gray-500 group-hover:text-blue-600" />
                              )}
                            </div>
                          </CardHeader>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <CardContent className="px-4 py-3">
                            <p className="text-gray-600  leading-relaxed ">
                              {faq.answer}
                            </p>
                          </CardContent>
                        </CollapsibleContent>
                      </Collapsible>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>


      {/* Footer */}
      {!user && <Footer />}
    </div>
  );
}
