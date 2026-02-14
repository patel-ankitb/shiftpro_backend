import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import { Logo } from "@/components/ui/logo";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Users,
  Clock,
  BarChart,
  Shield,
  Smartphone,
  Settings,
  FileText,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Globe,
  Lock,
  X,
  Menu
} from "lucide-react";
import { useState } from "react";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

export default function Features() {
  const featureCategories = [
    {
      id: "scheduling",
      name: "Scheduling",
      icon: Calendar,
      features: [
        {
          title: "Drag & Drop Scheduling",
          description: "Intuitive visual scheduler with drag-and-drop functionality",
          details: "Create schedules in minutes with our visual calendar interface. Simply drag employees to time slots and watch the magic happen."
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
          details: "Store all employee information in one place including contact details, emergency contacts, and employment history."
        },
        {
          title: "Skills & Certifications",
          description: "Track employee skills and qualifications",
          details: "Ensure the right people are scheduled for the right tasks with skills-based scheduling."
        },
        {
          title: "Performance Tracking",
          description: "Monitor employee performance and productivity",
          details: "Track attendance, punctuality, and performance metrics to support your team's growth."
        },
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
          details: "Employees can clock in and out using any device with GPS verification and photo capture options."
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
          details: "Export payroll data to popular systems like Xero, MYOB, and QuickBooks with one click."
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
        {
          title: "Forecasting",
          description: "Predict staffing needs and labor costs",
          details: "Use historical data to forecast future staffing requirements and budget for labor costs."
        }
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
          details: "SMS, email, and push notifications for schedule changes, shift reminders, and important updates."
        },
        {
          title: "Offline Access",
          description: "Work without internet connection",
          details: "Critical features work offline and sync when connection is restored."
        }
      ]
    }
  ];

  const benefits = [
    {
      icon: CheckCircle,
      title: "Save Time",
      description: "Reduce scheduling time by up to 75% with automated tools"
    },
    {
      icon: DollarSign,
      title: "Cut Costs",
      description: "Optimize labor costs and reduce overstaffing by 15-20%"
    },
    {
      icon: Shield,
      title: "Stay Compliant",
      description: "Avoid costly fines with built-in compliance monitoring"
    },
    {
      icon: Users,
      title: "Happy Employees",
      description: "Improve employee satisfaction with fair scheduling"
    },
    {
      icon: Globe,
      title: "Scale Easily",
      description: "Grow from 10 to 10,000 employees on the same platform"
    },
    {
      icon: Lock,
      title: "Secure Data",
      description: "Enterprise-grade security with Australian data hosting"
    }
  ];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <Navbar />

      {/* <Link href="/">
          <Button variant="ghost" className="mb-8">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </Link> */}

      {/* Hero Section */}
      <div className="text-center mb-8 pt-8">
        <div className="container mx-auto px-4 py-8">
          <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
            Powerful <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Features</span>  for Modern Workplaces
          </h1>
          <p className="text-xl text-gray-600  mb-8 max-w-3xl mx-auto">
            Everything you need to manage your workforce efficiently, stay compliant,
            and create better experiences for your employees.
          </p>
          <Badge variant="secondary" className="text-sm px-4 py-2">
            100% Australian Compliance Built-In
          </Badge>
        </div>
      </div>

      {/* Benefits Overview */}
      <div className="container mx-auto px-4 ">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">

          {benefits.map((benefit, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <Card key={index} className="text-center h-full transition-all duration-300 transform hover:scale-105 hover:bg-[linear-gradient(135deg,_#0050b326_0%,_#0066e640_50%,_#0099ff57_100%)]">
                <CardHeader>
                  <div className="mx-auto mb-4 p-3 bg-blue-100   rounded-full w-fit">
                    <benefit.icon className="h-6 w-6 text-blue-600" />
                  </div>
                  <CardTitle className="text-lg">{benefit.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 ">{benefit.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Feature Categories */}
      <div className="bg-white  py-8">
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-4xl font-bold text-gray-900  mb-8 text-center">
            Complete <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Feature Set</span>
          </h2>

          <Tabs defaultValue="scheduling" className="w-full">
            <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 mb-8">
              {featureCategories.map((category) => (
                <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-2">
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
                      <Card key={index} className="hover:shadow-2xl h-full hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-2 border border-slate-200 overflow-hidden relative">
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

      {/* Integration Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)] text-white rounded-lg p-8 ">

          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-6">
              Seamless Integrations
            </h2>
            <p className="text-xl mb-8">
              Connect ShiftPro with your existing business tools for a complete solution.
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="mb-4 p-4 bg-white/20 rounded-lg w-fit mx-auto">
                  <FileText className="h-8 w-8" />
                </div>
                <h3 className="font-semibold mb-2">Payroll Systems</h3>
                <p className="text-sm opacity-90">Xero, MYOB, QuickBooks, and more</p>
              </div>
              <div className="text-center">
                <div className="mb-4 p-4 bg-white/20 rounded-lg w-fit mx-auto">
                  <Settings className="h-8 w-8" />
                </div>
                <h3 className="font-semibold mb-2">HR Systems</h3>
                <p className="text-sm opacity-90">BambooHR, Workday, and others</p>
              </div>
              <div className="text-center">
                <div className="mb-4 p-4 bg-white/20 rounded-lg w-fit mx-auto">
                  <Globe className="h-8 w-8" />
                </div>
                <h3 className="font-semibold mb-2">Communication</h3>
                <p className="text-sm opacity-90">Slack, Microsoft Teams, email</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Security Section */}
      <div className="bg-white   p-8 mb-16">
        <div className="container mx-auto px-4 py-8">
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
              <div className="text-center">
                <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                  <Lock className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Data Encryption</h3>
                <p className="text-sm text-gray-600 ">256-bit SSL encryption</p>
              </div>
              <div className="text-center">
                <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                  <Shield className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Australian Hosting</h3>
                <p className="text-sm text-gray-600 ">Data stays in Australia</p>
              </div>
              <div className="text-center">
                <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                  <CheckCircle className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Regular Backups</h3>
                <p className="text-sm text-gray-600 ">Automated daily backups</p>
              </div>
              <div className="text-center">
                <div className="mb-4 p-3 bg-blue-100  rounded-full w-fit mx-auto">
                  <AlertTriangle className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Compliance</h3>
                <p className="text-sm text-gray-600 ">Privacy Act compliant</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-gray-900  mb-4">
          Ready to Transform Your  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Workforce Management?</span>
        </h2>
        <p className="text-gray-600  mb-8">
          Join thousands of Australian businesses already using ShiftPro
        </p>
        <div className="space-x-4">
          <Button size="lg">Start Free Trial</Button>
          <Link href="/pricing">
            <Button variant="outline" size="lg">View Pricing</Button>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <Footer />

    </div >
  );
}