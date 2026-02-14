import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useOAuth } from "@/hooks/use-oauth";
import { useToast } from "@/hooks/use-toast";
import { Calendar, Users, Clock, BarChart, Shield, Star, Menu, X, Eye, EyeOff, LucideIcon, ArrowRight, DollarSign, IdCard, Smartphone, AlertTriangle, CheckCircle, Wallet, Building } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Logo } from "@/components/ui/logo";
import { Link, useLocation } from "wouter";
import { usePlan } from "@/contexts/plan-context";
import Footer from "@/components/layout/footer";
import Navbar from "@/components/layout/navbar";
import InfoGraphic from '@/components/ui/infographic';
import { motion } from "framer-motion";
import banner from "../images/playstore.svg";
import QR from "../images/shift-pro-QR.png";

function PasswordInput({ value, onChange, placeholder, id, className = "" }: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  id: string;
  className?: string;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");

    if (tab === "signup") {
      const el = document.getElementById("getstarted");
      if (el) {
        el.scrollIntoView({ behavior: "auto" });
      }
    }

    else if (tab === "login") {
      const el = document.getElementById("getstarted");
      if (el) {
        el.scrollIntoView({ behavior: "auto" });
      }
    }
  }, []);



  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`pr-10 ${className}`}
        required
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="absolute right-2 top-1/2 -translate-y-1/2"
        onClick={() => setShow((prev) => !prev)}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </Button>
    </div>
  );
}




export default function Landing() {
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [signupForm, setSignupForm] = useState({
    workplaceName: "",
    numberOfEmployees: "",
    contactNumber: "",
    streetAddress: "",
    city: "",
    state: "",
    country: "Australia",
    postcode: "",
    industry: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    recaptchaToken: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { login } = useAuth();
  const { setPlan } = usePlan()
  const { toast } = useToast();
  const { handleGoogleLogin, isGoogleEnabled } = useOAuth();

  const [, navigate] = useLocation();
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();

      const {
        user: { loginUserPlan, role },
      } = data;
      if (data.success) {
        setPlan(loginUserPlan);
        if (loginUserPlan?.isPlanAccessible || role === "super_admin") {
          navigate("/");
        } else {
          navigate("/billing");
        }
        // Redirect to dashboard after signup
        login(data.user);
        toast({
          title: "Welcome back!",
          description: "You have successfully logged in.",
        });
      } else {
        toast({
          title: "Login failed",
          description: data.error || "Invalid credentials",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Unable to connect to server",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (signupForm.password !== signupForm.confirmPassword) {
      toast({
        title: "Password mismatch",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workplaceName: signupForm.workplaceName,
          numberOfEmployees: parseInt(signupForm.numberOfEmployees) || null,
          contactNumber: signupForm.contactNumber,
          streetAddress: signupForm.streetAddress,
          city: signupForm.city,
          state: signupForm.state,
          country: signupForm.country,
          postcode: signupForm.postcode,
          industry: signupForm.industry,
          username: signupForm.username,
          email: signupForm.email,
          password: signupForm.password,
          recaptchaToken: signupForm.recaptchaToken,
        }),
      });

      const data = await response.json();

      if (data.success) {
        navigate("/billing"); // Redirect to dashboard after signup
        login(data.user);
        toast({
          title: "Account created!",
          description: "Welcome to ShiftPro",
        });
      } else {
        toast({
          title: "Registration failed",
          description: data.error || "Unable to create account",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Unable to connect to server",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const featureCategories = [
    {
      id: "scheduling",
      name: "Scheduling",
      icon: Calendar,
      features: [
        {
          title: "Drag & Drop Scheduling",
          description: "Intuitive visual scheduler with drag-and-drop functionality",
          details: "Create schedules in minutes with our visual calendar interface. Simply drag shifts, or copy and forward them to upcoming days."
        },
        {
          title: "Shift Templates",
          description: "Pre-built templates for common shift patterns",
          details: "Save time with customizable templates for recurring schedules. Perfect for retail, hospitality, and healthcare industries."
        },
        {
          title: "Availability Management",
          description: "Track employee availability and preferences",
          details: "Employees can set their availability, and the system will automatically suggest optimal schedules."
        },
        {
          title: "Conflict Detection",
          description: "Automatic detection of scheduling conflicts",
          details: "Never double-book employees or violate break requirements with our intelligent conflict detection."
        }
      ]
    },
    {
      id: "workforce",
      name: "Workforce Management",
      icon: Users,
      features: [
        {
          title: "Employee Profiles",
          description: "Comprehensive employee information management",
          details: "Store all employee information in one place including contact details and emergency contacts."
        },
        // {
        //   title: "Skills & Certifications",
        //   description: "Track employee skills and qualifications",
        //   details: "Ensure the right people are scheduled for the right tasks with skills-based scheduling."
        // },
        // {
        //   title: "Performance Tracking",
        //   description: "Monitor employee performance and productivity",
        //   details: "Track attendance, punctuality, and performance metrics to support your team's growth."
        // },
        {
          title: "Multi-Location Support",
          description: "Manage employees across multiple locations",
          details: "Perfect for businesses with multiple stores or offices. Centralized management with location-specific controls."
        }
      ]
    },
    {
      id: "time-tracking",
      name: "Time Tracking",
      icon: Clock,
      features: [
        {
          title: "Digital Clock In/Out",
          description: "Simple and secure time tracking system",
          details: "Employees can easily clock in and out from any device using their personal PIN.."
        },
        {
          title: "Break Management",
          description: "Automatic break scheduling and tracking",
          details: "Ensure compliance with break requirements and track paid vs unpaid breaks automatically."
        },
        {
          title: "Overtime Alerts",
          description: "Real-time overtime notifications",
          details: "Get instant alerts when employees approach overtime thresholds to manage labor costs effectively."
        },
        {
          title: "Timesheet Approval",
          description: "Manager approval workflow for timesheets",
          details: "Managers can review and approve timesheets before payroll processing with dispute resolution tools."
        }
      ]
    },
    {
      id: "payroll",
      name: "Payroll & Compliance",
      icon: DollarSign,
      features: [
        {
          title: "Award Rate Calculations",
          description: "Automatic calculation of Australian award rates",
          details: "Built-in support for major Australian awards with penalty rates, casual loading, and overtime calculations."
        },
        {
          title: "Fair Work Compliance",
          description: "Ensure compliance with Australian workplace laws",
          details: "Automatic validation of minimum rest periods, maximum hours, and other Fair Work Act requirements."
        },
        {
          title: "Payroll Integration",
          description: "Seamless integration with payroll systems",
          details: "Export payroll data to leading accounting systems such as Xero and MYOB — all with a single click."
        },
        {
          title: "Tax Reporting",
          description: "Generate tax reports and documentation",
          details: "Automated generation of payroll tax reports and Single Touch Payroll (STP) compliance."
        }
      ]
    },
    {
      id: "analytics",
      name: "Analytics & Reporting",
      icon: BarChart,
      features: [
        {
          title: "Labor Cost Analytics",
          description: "Detailed analysis of labor costs and trends",
          details: "Understand your labor costs with detailed breakdowns by department, location, and time period."
        },
        {
          title: "Productivity Reports",
          description: "Measure and improve workforce productivity",
          details: "Track key metrics like sales per labor hour, attendance rates, and scheduling efficiency."
        },
        {
          title: "Custom Dashboards",
          description: "Personalized dashboards for different roles",
          details: "Role-specific dashboards showing the most relevant metrics for managers, HR, and executives."
        },

      ]
    },
    {
      id: "mobile",
      name: "Mobile & Access",
      icon: Smartphone,
      features: [
        {
          title: "Mobile App",
          description: "Full-featured mobile application",
          details: "Employees and managers can access all features on iOS and Android devices with offline capability."
        },
        {
          title: "Self-Service Portal",
          description: "Employee self-service capabilities",
          details: "Employees can view schedules, request time off, swap shifts, and update personal information."
        },
        {
          title: "Notifications",
          description: "Real-time notifications and alerts",
          details: "Get email notifications for schedule changes, shift reminders, and important updates."
        },

      ]
    }
  ];
  const features = [
    {
      icon: Calendar,
      title: "Smart Scheduling",
      description: "Create and manage employee schedules with drag-and-drop ease"
    },
    {
      icon: Users,
      title: "Employee Management",
      description: "Comprehensive employee profiles and availability tracking"
    },
    {
      icon: Clock,
      title: "Time Tracking",
      description: "Accurate clock-in/out system with break management"
    },
    {
      icon: BarChart,
      title: "Payroll & Reports",
      description: "Automated payroll calculations and detailed analytics"
    },
    {
      icon: Shield,
      title: "Compliance Ready",
      description: "Built-in Fair Work Act compliance and award rate calculations"
    },
    {
      icon: Star,
      title: "Mobile Friendly",
      description: "Access your schedule anywhere with our responsive design"
    }
  ];
  const cards = [
    {
      href: "/features/scheduling",
      content: (
        <>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
            <Calendar className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            Scheduling
          </h3>
          <p className="text-gray-600 mb-4">
            Easily plan and organize shifts, manage employee availability, and
            maintain full control of your workforce schedule.
          </p>
          <span className="text-blue-600 font-medium inline-flex items-center gap-2">
            Learn more
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </>
      ),
    },
    {
      href: "/features/timesheet",
      content: (
        <>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
            <Clock className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            Timesheets
          </h3>
          <p className="text-gray-600 mb-4">
            Track employee work hours, breaks, and overtime automatically for
            accurate payroll and billing.
          </p>
          <span className="text-blue-600 font-medium inline-flex items-center gap-2">
            Learn more
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </>
      ),
    },
    {
      href: "/features/departments",
      content: (
        <>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
            <Building className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            Departments
          </h3>
          <p className="text-gray-600 mb-4">
            Create, manage, and connect departments to specific sites. ShiftPro helps you maintain clarity across teams.
          </p>
          <span className="text-blue-600 font-medium inline-flex items-center gap-2">
            Learn more
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </>
      ),
    },
    {
      href: "/features/role-management",
      content: (
        <>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
            <Shield className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            Role Management
          </h3>
          <p className="text-gray-600 mb-4">
            Define custom access levels, permissions, and responsibilities for
            different roles in your organization.
          </p>
          <span className="text-blue-600 font-medium inline-flex items-center gap-2">
            Learn more
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </>
      ),
    },
    {
      href: "/features/employee",
      content: (
        <>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
            <IdCard className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            Employee Management
          </h3>
          <p className="text-gray-600 mb-4">
            Centralize employee data, track compliance, and simplify onboarding
            with a single unified dashboard.
          </p>
          <span className="text-blue-600 font-medium inline-flex items-center gap-2">
            Learn more
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </>
      ),
    },
    {
      href: "/features/payroll-management",
      content: (
        <>
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
            <Wallet className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            Smart Payroll Processing
          </h3>
          <p className="text-gray-600 mb-4">
            Automate complex pay structures, apply rate exceptions, and run
            payroll seamlessly with full accuracy.
          </p>
          <span className="text-blue-600 font-medium inline-flex items-center gap-2">
            Learn more
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </span>
        </>
      ),
    },
  ];

  const [tab, setTab] = useState("login");

  const handleTabChange = (value: string) => {
    setTab(value); // if you want to update state
    navigate(`/signup?tab=${value}`)
  };

  useEffect(() => {
    // Read query params
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");

    if (tabParam === "signup" || tabParam === "login") {
      setTab(tabParam);
    }
  }, []);
  return (

    <div className="min-h-screen bg-[linear-gradient(135deg,_#ECF4FF_0%,_#E6F2FF_50%,_#F5FAFF_100%)] ">
      {/* Navigation Header */}
      <Navbar />

      {/* Hero Section */}
      <div className="container mx-auto px-4 ">
        <div className="grid lg:grid-cols-2 gap-12 items-center relative z-10">
          <div className=" md:mb-16">
            <div className=" mb-6 ">
              <motion.div
                initial={{ opacity: 0, y: 40, scale: 0.9 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.8,
                  type: "spring",
                  stiffness: 80
                }}
                viewport={{ once: true, amount: 0.3 }}
              >
                <h1 className="text-5xl lg:text-6xl text-gray-900  font-bold">Welcome to Shift<span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Pro</span></h1>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true, amount: 0.2 }}
            >
              <p className="text-xl lg:text-2xl  mb-3 max-w-3xl mx-auto text-slate-600">
                The complete workforce management solution for Australian businesses.
              </p>
              <p className="text-lg text-slate-600  max-w-2xl ">
                Streamline scheduling, track time, and manage payroll with ease.
              </p>

              <div className="pt-6 flex flex-col gap-4">

                {/* Row 1 – Get Started */}
                <div>
                  <a href="#getstarted" className="inline-block">
                    <button className="px-8 py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition-all font-semibold">
                      Get Started
                    </button>
                  </a>
                </div>

                {/* Row 2 – Play Store Buttons */}
               
                <div className="flex flex-wrap gap-4">

                  <PlayStoreButton
                    href="https://play.google.com/store/apps/details?id=myselfviral.shiftproemployee"
                    appLabel="Employee App"
                    appName="ShiftPro "
                  />

                  <AppStoreButton
                    href="https://apps.apple.com/in/app/shiftpro/id6755680327"
                    appLabel="Employee App"
                    appName="ShiftPro "
                  />



                </div>

                <div className="flex flex-wrap gap-4">
                 

                  <AppStoreButton
                    href="https://apps.apple.com/in/app/shiftpro-station/id6755709249"
                    appLabel="Station App"
                    appName="ShiftPro"
                  />
                   <PlayStoreButton
                    href="https://play.google.com/store/apps/details?id=com.shiftpro.station"
                    appLabel="Station App"
                    appName="ShiftPro"
                  />

                </div>

              </div>




            </motion.div>
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="w-full max-w-lg">

              <InfoGraphic />
            </div>

          </div>
        </div>
      </div>

      <section className="py-16 bg-white ">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: 0.15 },
              },
            }}
          >
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900  mb-4 text-center">
                Complete Workforce
                <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">
                  {" "}Solution
                </span>
              </h2>
              <p className="text-xl text-gray-600">
                Everything you need to manage your team effectively
              </p>
            </div>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cards.map((card, index) => (
              <motion.a
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                href={card.href}
                className=" bg-gradient-to-br from-blue-50 hover:from-blue-100 to-indigo-50 hover:to-indigo-100  hover:shadow-xl p-6 rounded-2xl   transform group "
              >
                {card.content}
              </motion.a>
            ))}
          </div>


        </div>
      </section>

      <section className="py-12 bg-blue-50 ">
        <div className=" ">
          <div className="container mx-auto px-4 ">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true, amount: 0.2 }}
            >
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                  <h2 className="text-4xl font-bold text-gray-900  mb-4">
                    Enterprise-Grade <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Security</span>
                  </h2>
                  <p className="text-gray-600 ">
                    Your data is protected with the highest security standards
                  </p>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="text-center bg-white  p-4 rounded-lg hover:shadow-xl transition-all">
                    <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                      <Shield className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold mb-2 text-gray-600">Data Encryption</h3>
                    <p className="text-sm text-gray-600 ">256-bit SSL encryption</p>
                  </div>
                  <div className="text-center bg-white  p-4 rounded-lg hover:shadow-xl transition-all">
                    <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                      <Shield className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold mb-2 text-gray-600">Australian Hosting</h3>
                    <p className="text-sm text-gray-600 ">Data stays in Australia</p>
                  </div>
                  <div className="text-center bg-white  p-4 rounded-lg hover:shadow-xl transition-all" >
                    <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                      <CheckCircle className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold mb-2 text-gray-600">Regular Backups</h3>
                    <p className="text-sm text-gray-600 ">Automated daily backups</p>
                  </div>
                  <div className="text-center bg-white  p-4 rounded-lg hover:shadow-xl transition-all">
                    <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                      <AlertTriangle className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold mb-2 text-gray-600 ">Compliance</h3>
                    <p className="text-sm text-gray-600 ">Privacy Act compliant</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-12 bg-white ">
        <div className="bg-white  ">
          <div className="container mx-auto px-4 py-8">
            <h2 className="text-4xl font-bold text-gray-900  mb-8 text-center">
              Complete <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Feature Set</span>
            </h2>

            <Tabs defaultValue="scheduling" className="w-full">
              <TabsList className="grid w-full grid-cols-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 p-2 !h-12 bg-gray-100 rounded-lg">
                {featureCategories.map((category) => (
                  <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-2 px-4 py-2 rounded-md data-[state=active]:bg-white  data-[state=active]:text-gray-900  data-[state=active]:shadow-sm text-gray-600  hover:text-gray-900  transition-all font-medium">
                    <category.icon className="h-4 w-4 min-w-fit" />
                    <span className="hidden sm:inline ">{category.name}</span>
                  </TabsTrigger>
                ))}
              </TabsList>

              {featureCategories.map((category) => (
                <TabsContent key={category.id} value={category.id}>
                  <div className="grid md:grid-cols-2 gap-6">
                    {category.features.map((feature, index) => (

                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 50 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: index * 0.1 }}
                        viewport={{ once: true }}
                      >
                        <Card key={index} className="hover:shadow-2xl h-full hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-2 border border-slate-200 overflow-hidden relative bg-transparent">
                          <div className="absolute top-0 left-0 w-1 h-full bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)] transform origin-top transition-transform group-hover:scale-y-110"></div>
                          <CardHeader>
                            <CardTitle className="text-xl text-blue-600">{feature.title}</CardTitle>
                            <CardDescription>{feature.description}</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <p className="text-gray-600 ">{feature.details}</p>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>
      </section>

      {/* Trusted by Customers Section */}
      <div className="bg-blue-50 " id="getstarted">
        <div className="container mx-auto px-4 py-16">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            {/* Features Section */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900  mb-8">
                Everything You Need To <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Manage Your Workforce</span>
              </h2>
              <div className="grid sm:grid-cols-2 gap-6">
                {features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <div key={index} className="flex items-start space-x-3">

                      <div className="flex-shrink-0 ">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)]  transition-colors">
                          <feature.icon className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900  mb-1">
                          {feature.title}
                        </h3>
                        <p className="text-sm text-gray-600 ">
                          {feature.description}
                        </p>
                      </div>

                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Auth Section */}
            <div className="flex justify-center">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true, amount: 0.2 }}
                className="w-full max-w-md"
              >
                <Card className="w-full max-w-md bg-white  shadow-lg border border-slate-200">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Get Started</CardTitle>
                    <CardDescription className="text-gray-700">
                      Sign in to your account or create a new one
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs value={tab} onValueChange={handleTabChange} className="w-full ">
                      <TabsList className="grid w-full grid-cols-2 bg-gray-100 rounded-lg mb-6 p-1 !h-12">
                        <TabsTrigger value="login" className="flex items-center gap-2 px-4 py-2 rounded-md data-[state=active]:bg-white  data-[state=active]:text-gray-900  data-[state=active]:shadow-sm text-gray-600  hover:text-gray-900  transition-all font-medium">Login</TabsTrigger>
                        <TabsTrigger value="signup" className="flex items-center gap-2 px-4 py-2 rounded-md data-[state=active]:bg-white  data-[state=active]:text-gray-900  data-[state=active]:shadow-sm text-gray-600  hover:text-gray-900  transition-all font-medium">Sign Up</TabsTrigger>
                      </TabsList>

                      <TabsContent value="login">
                        <form onSubmit={handleLogin} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="login-username" className="text-gray-900">Username</Label>
                            <Input
                              id="login-username"
                              type="text"
                              placeholder="Enter your username"
                              value={loginForm.username}
                              onChange={(e) => setLoginForm(prev => ({ ...prev, username: e.target.value }))}
                              required
                              className="bg-white text-gray-900  border-gray-300  "
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="login-password" className="text-gray-900  ">Password</Label>
                            <PasswordInput
                              id="login-password"
                              value={loginForm.password}
                              onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                              placeholder="Enter your password"
                              className="bg-white text-gray-900  border-gray-300  "
                            />
                          </div>
                          <div className="flex justify-end">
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
                          <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? "Signing in..." : "Sign In"}
                          </Button>
                        </form>

                        {isGoogleEnabled && (
                          <>
                            <div className="relative my-4">
                              <Separator />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <span className="bg-white  px-2 text-sm text-gray-500">or</span>
                              </div>
                            </div>

                            <Button
                              type="button"
                              variant="none"
                              className="w-full py-3 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                              onClick={handleGoogleLogin}
                              disabled={isLoading}
                            >
                              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                              </svg>
                              Continue with Google
                            </Button>
                          </>
                        )}
                      </TabsContent>

                      <TabsContent value="signup">
                        <form onSubmit={handleSignup} className="space-y-4 max-h-[260px] overflow-y-auto">
                          {/* Company Information */}
                          <div className="space-y-2">
                            <Label htmlFor="workplace-name" className="text-gray-900">Company/Workplace Name *</Label>
                            <Input
                              id="workplace-name"
                              type="text"
                              placeholder="Enter your company name"
                              value={signupForm.workplaceName}
                              onChange={(e) => setSignupForm(prev => ({ ...prev, workplaceName: e.target.value }))}
                              required
                              className="bg-white text-gray-900 border-gray-300"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="number-of-employees" className="text-gray-900">Number of Employees *</Label>
                              <Select
                                value={signupForm.numberOfEmployees}
                                onValueChange={(value) => setSignupForm(prev => ({ ...prev, numberOfEmployees: value }))}

                              >
                                <SelectTrigger className="bg-white text-gray-900 border-gray-300">
                                  <SelectValue placeholder="Select range" />
                                </SelectTrigger>
                                <SelectContent className="bg-white text-gray-900 border-gray-300">
                                  <SelectItem value="1">1-5</SelectItem>
                                  <SelectItem value="2">6-15</SelectItem>
                                  <SelectItem value="3">16-50</SelectItem>
                                  <SelectItem value="4">51-100</SelectItem>
                                  <SelectItem value="5">101-500</SelectItem>
                                  <SelectItem value="6">500+</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="contact-number" className="text-gray-900">Contact Number *</Label>
                              <Input
                                id="contact-number"
                                type="tel"
                                placeholder="+61 xxx xxx xxx"
                                value={signupForm.contactNumber}
                                onChange={(e) => setSignupForm(prev => ({ ...prev, contactNumber: e.target.value }))}
                                required
                                className="bg-white text-gray-900 border-gray-300"
                              />
                            </div>
                          </div>

                          {/* Address Information */}
                          <div className="space-y-2">
                            <Label htmlFor="street-address" className="text-gray-900">Street Address *</Label>
                            <Input
                              id="street-address"
                              type="text"
                              placeholder="Enter street address"
                              value={signupForm.streetAddress}
                              onChange={(e) => setSignupForm(prev => ({ ...prev, streetAddress: e.target.value }))}
                              required
                              className="bg-white text-gray-900 border-gray-300"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="city" className="text-gray-900">City *</Label>
                              <Input
                                id="city"
                                type="text"
                                placeholder="Enter city"
                                value={signupForm.city}
                                onChange={(e) => setSignupForm(prev => ({ ...prev, city: e.target.value }))}
                                required
                                className="bg-white text-gray-900 border-gray-300"
                              />
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="state" className="text-gray-900">State *</Label>
                              <Select
                                value={signupForm.state}
                                onValueChange={(value) => setSignupForm(prev => ({ ...prev, state: value }))}
                              >
                                <SelectTrigger className="bg-white text-gray-900 border-gray-300">
                                  <SelectValue placeholder="Select state" />
                                </SelectTrigger>
                                <SelectContent className="bg-white text-gray-900">
                                  <SelectItem value="NSW">New South Wales</SelectItem>
                                  <SelectItem value="VIC">Victoria</SelectItem>
                                  <SelectItem value="QLD">Queensland</SelectItem>
                                  <SelectItem value="WA">Western Australia</SelectItem>
                                  <SelectItem value="SA">South Australia</SelectItem>
                                  <SelectItem value="TAS">Tasmania</SelectItem>
                                  <SelectItem value="ACT">Australian Capital Territory</SelectItem>
                                  <SelectItem value="NT">Northern Territory</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="country" className="text-gray-900">Country</Label>
                              <Select
                                value={signupForm.country}
                                onValueChange={(value) => setSignupForm(prev => ({ ...prev, country: value }))}
                              >
                                <SelectTrigger className="bg-white text-gray-900 border-gray-300">
                                  <SelectValue placeholder="Select country" />
                                </SelectTrigger>
                                <SelectContent className="bg-white text-gray-900 border-gray-300">
                                  <SelectItem value="Australia">Australia</SelectItem>
                                  <SelectItem value="New Zealand">New Zealand</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="postcode" className="text-gray-900">Postcode *</Label>
                              <Input
                                id="postcode"
                                type="text"
                                placeholder="Enter postcode"
                                value={signupForm.postcode}
                                onChange={(e) => setSignupForm(prev => ({ ...prev, postcode: e.target.value }))}
                                required
                                className="bg-white text-gray-900 border-gray-300"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="industry" className="text-gray-900">Industry/Service Type *</Label>
                            <Select
                              value={signupForm.industry}
                              onValueChange={(value) => setSignupForm(prev => ({ ...prev, industry: value }))}
                            >
                              <SelectTrigger className="bg-white text-gray-900 border-gray-300">
                                <SelectValue placeholder="Select industry" />
                              </SelectTrigger>
                              <SelectContent className="bg-white text-gray-900 border-gray-300">
                                <SelectItem value="retail">Retail</SelectItem>
                                <SelectItem value="hospitality">Hospitality</SelectItem>
                                <SelectItem value="healthcare">Healthcare</SelectItem>
                                <SelectItem value="manufacturing">Manufacturing</SelectItem>
                                <SelectItem value="construction">Construction</SelectItem>
                                <SelectItem value="education">Education</SelectItem>
                                <SelectItem value="finance">Finance</SelectItem>
                                <SelectItem value="technology">Technology</SelectItem>
                                <SelectItem value="transport">Transport & Logistics</SelectItem>
                                <SelectItem value="agriculture">Agriculture</SelectItem>
                                <SelectItem value="professional_services">Professional Services</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* User Account Information */}
                          <div className="space-y-2">
                            <Label htmlFor="signup-username" className="text-gray-900">Username *</Label>
                            <Input
                              id="signup-username"
                              type="text"
                              placeholder="Choose a username"
                              value={signupForm.username}
                              onChange={(e) => setSignupForm(prev => ({ ...prev, username: e.target.value }))}
                              required
                              className="bg-white text-gray-900 border-gray-300"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-email" className="text-gray-900">Email *</Label>
                            <Input
                              id="signup-email"
                              type="email"
                              placeholder="Enter your email"
                              value={signupForm.email}
                              onChange={(e) => setSignupForm(prev => ({ ...prev, email: e.target.value }))}
                              required
                              className="bg-white text-gray-900 border-gray-300"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-password" className="text-gray-900">Password *</Label>
                            <PasswordInput
                              id="signup-password"
                              value={signupForm.password}
                              onChange={(e) => setSignupForm(prev => ({ ...prev, password: e.target.value }))}
                              placeholder="Create a password"
                              className="bg-white text-gray-900 border-gray-300"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-confirm" className="text-gray-900">Confirm Password *</Label>
                            <PasswordInput
                              id="signup-confirm"
                              value={signupForm.confirmPassword}
                              onChange={(e) => setSignupForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                              placeholder="Confirm your password"
                              className="bg-white text-gray-900   border-gray-300"
                            />
                          </div>

                          {/* reCAPTCHA placeholder - would need actual implementation */}
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2 p-4 border rounded bg-gray-50 border-gray-300 text-gray-700">
                              <input
                                type="checkbox"
                                id="recaptcha"
                                className="rounded"
                                onChange={(e) => setSignupForm(prev => ({ ...prev, recaptchaToken: e.target.checked ? "verified" : "" }))}
                              />
                              <Label htmlFor="recaptcha" className="text-sm">I'm not a robot (reCAPTCHA placeholder)</Label>
                            </div>
                          </div>

                          <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? "Creating account..." : "Create Account"}
                          </Button>
                        </form>

                        {isGoogleEnabled && (
                          <>
                            <div className="relative my-4">
                              <Separator />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <span className="bg-white  px-2 text-sm text-gray-500">or</span>
                              </div>
                            </div>

                            <Button
                              type="button"
                              variant="none"
                              className="w-full py-3 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                              onClick={handleGoogleLogin}
                              disabled={isLoading}
                            >
                              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                              </svg>
                              Continue with Google
                            </Button>
                          </>
                        )}
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}



// You can put this component in the same file (above your JSX) or in a separate file
const PlayStoreButton = ({
  href,
  appLabel,   // e.g. "Employee App"
  appName,    // e.g. "ShiftPro Employee"
}: {
  href: string
  appLabel: string
  appName: string
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex"
  >
    <button
      className="flex w-[200px] items-center gap-2 rounded-xl border border-slate-200 bg-gray-900 px-4 py-2 shadow-sm 
                 hover:shadow-lg hover:-translate-y-0.5 transition-all"
      type="button"
    >
      {/* Play Store SVG Icon */}

      <svg xmlns="http://www.w3.org/2000/svg" height="20px" width="20px" version="1.1" id="Layer_1" viewBox="0 0 511.999 511.999" >
        <g>
          <path style={{ fill: "#32BBFF" }} d="M382.369,175.623C322.891,142.356,227.427,88.937,79.355,6.028   C69.372-0.565,57.886-1.429,47.962,1.93l254.05,254.05L382.369,175.623z" />
          <path style={{ fill: "#32BBFF" }} d="M47.962,1.93c-1.86,0.63-3.67,1.39-5.401,2.308C31.602,10.166,23.549,21.573,23.549,36v439.96   c0,14.427,8.052,25.834,19.012,31.761c1.728,0.917,3.537,1.68,5.395,2.314L302.012,255.98L47.962,1.93z" />
          <path style={{ fill: "#32BBFF" }} d="M302.012,255.98L47.956,510.035c9.927,3.384,21.413,2.586,31.399-4.103   c143.598-80.41,237.986-133.196,298.152-166.746c1.675-0.941,3.316-1.861,4.938-2.772L302.012,255.98z" />
        </g>
        <path style={{ fill: "#2C9FD9" }} d="M23.549,255.98v219.98c0,14.427,8.052,25.834,19.012,31.761c1.728,0.917,3.537,1.68,5.395,2.314  L302.012,255.98H23.549z" />
        <path style={{ fill: "#29CC5E" }} d="M79.355,6.028C67.5-1.8,53.52-1.577,42.561,4.239l255.595,255.596l84.212-84.212  C322.891,142.356,227.427,88.937,79.355,6.028z" />
        <path style={{ fill: "#D93F21" }} d="M298.158,252.126L42.561,507.721c10.96,5.815,24.939,6.151,36.794-1.789  c143.598-80.41,237.986-133.196,298.152-166.746c1.675-0.941,3.316-1.861,4.938-2.772L298.158,252.126z" />
        <path style={{ fill: "#FFD500" }} d="M488.45,255.98c0-12.19-6.151-24.492-18.342-31.314c0,0-22.799-12.721-92.682-51.809l-83.123,83.123  l83.204,83.205c69.116-38.807,92.6-51.892,92.6-51.892C482.299,280.472,488.45,268.17,488.45,255.98z" />
        <path style={{ fill: "#FFAA00" }} d="M470.108,287.294c12.191-6.822,18.342-19.124,18.342-31.314H294.303l83.204,83.205  C446.624,300.379,470.108,287.294,470.108,287.294z" />
      </svg>


      {/* Text block */}
      <div className="flex flex-col items-start">
        <span className="text-[10px] tracking-wide text-slate-200">
          Download
        </span>
        <span className="text-xs font-semibold leading-tight text-slate-200">
          {appName} • {appLabel}
        </span>
      </div>
    </button>
  </a>
);

const AppStoreButton = ({
  href,
  appLabel,   // e.g. "Employee App"
  appName,    // e.g. "ShiftPro Employee"
}: {
  href: string
  appLabel: string
  appName: string
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex"
  >
    <button
      className="flex w-[200px]  items-center gap-2 rounded-xl border border-slate-200 bg-gray-900 px-4 py-2 shadow-sm 
                 hover:shadow-lg hover:-translate-y-0.5 transition-all w-50"
      type="button"
    >
      {/* App Store Logo (SVG) */}
      <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" viewBox="0 0 305 305" fill="white">
        <path d="M255.1,165.3c-0.4-40.6,33.2-60.1,34.7-60.9c-18.9-27.6-48.3-31.4-58.7-31.8c-25-2.5-48.8,14.7-61.5,14.7
          c-12.6,0-32.3-14.3-53.1-13.9c-27.3,0.4-52.4,16.1-66.5,40.7c-28.4,49.3-7.2,121.7,20.4,161.5c13.6,19.7,29.7,41.8,50.8,41
          c20.4-0.8,28.1-13.2,52.7-13.2c24.5,0,31.5,13.2,52.9,12.7c21.9-0.4,35.8-20.1,49.4-39.9c15.6-22.8,22-45.3,22.3-46.5
          C299.6,229.6,255.6,216,255.1,165.3z"/>
        <path d="M206.2,46.8c11.3-13.7,18.9-32.7,16.8-51.8c-16.3,0.7-36,10.9-47.7,24.6C164.6,33,156.3,52.5,158.9,71
          C177.3,72.4,194.9,60.5,206.2,46.8z"/>
      </svg>

      {/* Text */}
      <div className="flex flex-col items-start">
        <span className="text-[10px] tracking-wide text-slate-200">Download</span>
        <span className="text-xs font-semibold leading-tight text-slate-200">
          {appName} • {appLabel}
        </span>
      </div>
    </button>
  </a>
);

