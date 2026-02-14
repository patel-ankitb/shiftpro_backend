import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { ArrowLeft, Search, ChevronDown, ChevronUp, X, Menu } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { motion } from "framer-motion";

export default function FAQ() {
  const [searchTerm, setSearchTerm] = useState("");
  const [openItems, setOpenItems] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setOpenItems(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  const categories = [
    {
      title: "Getting Started",
      faqs: [
        {
          id: "setup",
          question: "How long does it take to set up ShiftPro?",
          answer: "Most businesses can get up and running with ShiftPro in under 30 minutes. Our setup wizard guides you through importing employees, creating locations, and setting up your first schedule. For larger organizations, we offer dedicated onboarding support to ensure a smooth transition."
        },
        {
          id: "trial",
          question: "What's included in the free trial?",
          answer: "Our 14-day free trial includes full access to all features in your chosen plan. You can add up to 10 employees, create schedules, track time, and explore all functionality. No credit card is required to start, and you can upgrade or cancel at any time."
        },
        {
          id: "data-import",
          question: "Can I import my existing employee data?",
          answer: "Yes! We support importing employee data from CSV files, Excel spreadsheets, and direct integration with popular HR systems like BambooHR and Deputy. Our support team can help you migrate your data during the onboarding process."
        },
        {
          id: "training",
          question: "Do you provide training for new users?",
          answer: "Absolutely. We offer comprehensive training including live webinars, video tutorials, and one-on-one sessions for Enterprise customers. Our knowledge base contains step-by-step guides for all features, and our support team is always available to help."
        }
      ]
    },
    {
      title: "Features & Functionality",
      faqs: [
        {
          id: "mobile-app",
          question: "Is there a mobile app?",
          answer: "Yes, ShiftPro is fully optimized for mobile devices and works seamlessly on any smartphone or tablet browser. We're also developing native iOS and Android apps, which will be available in Q2 2025."
        },
        {
          id: "offline-access",
          question: "Can I use ShiftPro offline?",
          answer: "Key features like viewing schedules and clocking in/out work offline. Data automatically syncs when you reconnect to the internet. This ensures your team can always access their schedules, even with poor connectivity."
        },
        {
          id: "integrations",
          question: "What systems does ShiftPro integrate with?",
          answer: "ShiftPro integrates with popular payroll systems (Xero, MYOB, QuickBooks), HR platforms (BambooHR, Workday), and communication tools (Slack, Microsoft Teams). We also offer API access for custom integrations."
        },
        {
          id: "custom-reports",
          question: "Can I create custom reports?",
          answer: "Yes, Professional and Enterprise plans include custom report builders. You can create reports on labor costs, attendance, productivity, and more. Reports can be scheduled to run automatically and exported to Excel or PDF."
        }
      ]
    },
    {
      title: "Pricing & Billing",
      faqs: [
        {
          id: "pricing-structure",
          question: "How does your pricing work?",
          answer: "We charge per employee per month, with different tiers based on features. The Starter plan is $35/month for up to 10 employees, Professional is $95/month for up to 50 employees, and Enterprise is $179/month for unlimited employees. Annual plans save 20%."
        },
        {
          id: "change-plans",
          question: "Can I change my plan anytime?",
          answer: "Yes, you can upgrade or downgrade your plan at any time. Changes are prorated and reflected in your next billing cycle. If you downgrade, you'll retain access to premium features until the end of your current billing period."
        },
        {
          id: "refund-policy",
          question: "What's your refund policy?",
          answer: "We offer a 30-day money-back guarantee. If you're not satisfied with ShiftPro, contact us within 30 days of your first payment for a full refund. Free trial users are never charged without explicit consent."
        },
        {
          id: "enterprise-pricing",
          question: "Do you offer enterprise discounts?",
          answer: "Yes, we provide custom pricing for organizations with 100+ employees. Enterprise customers receive volume discounts, dedicated support, custom integrations, and flexible payment terms. Contact our sales team for a personalized quote."
        }
      ]
    },
    {
      title: "Compliance & Security",
      faqs: [
        {
          id: "fair-work-compliance",
          question: "Is ShiftPro compliant with Australian workplace laws?",
          answer: "Absolutely. ShiftPro is built specifically for Australian businesses and includes built-in Fair Work Act compliance. We automatically calculate penalty rates, overtime, casual loading, and ensure minimum rest periods are maintained."
        },
        {
          id: "data-security",
          question: "How secure is my data?",
          answer: "Your data is protected with enterprise-grade security including 256-bit SSL encryption, regular security audits, and compliance with Australian Privacy Act requirements. All data is hosted in Australian data centers and backed up daily."
        },
        {
          id: "privacy-policy",
          question: "What data do you collect and how is it used?",
          answer: "We only collect data necessary to provide our service effectively. This includes employee information, scheduling data, and time tracking records. We never sell your data to third parties. Read our full Privacy Policy for detailed information."
        },
        {
          id: "award-rates",
          question: "Which awards does ShiftPro support?",
          answer: "We support major Australian awards including General Retail Industry Award, Hospitality Industry Award, and many others. Our system automatically calculates appropriate rates based on employee classification, day of week, and hours worked."
        }
      ]
    },
    {
      title: "Support & Technical",
      faqs: [
        {
          id: "support-hours",
          question: "When is support available?",
          answer: "Our support team is available Monday-Friday 8AM-6PM AEST, and Saturday 9AM-2PM AEST. Enterprise customers have access to priority support and after-hours emergency assistance. We typically respond to inquiries within 4 hours."
        },
        {
          id: "system-requirements",
          question: "What are the system requirements?",
          answer: "ShiftPro works on any device with a modern web browser (Chrome, Firefox, Safari, Edge). No software installation is required. For optimal performance, we recommend using the latest browser versions and a stable internet connection."
        },
        {
          id: "data-backup",
          question: "How often is my data backed up?",
          answer: "Your data is automatically backed up multiple times daily to secure Australian data centers. We maintain 90 days of backup history and can restore your data quickly if needed. You can also export your data at any time."
        },
        {
          id: "uptime-guarantee",
          question: "What's your uptime guarantee?",
          answer: "We maintain 99.9% uptime backed by our Service Level Agreement. If we fall below this threshold, eligible customers receive service credits. We use redundant systems and continuous monitoring to ensure maximum availability."
        }
      ]
    }
  ];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const filteredCategories = categories.map(category => ({
    ...category,
    faqs: category.faqs.filter(faq =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(category => category.faqs.length > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 ">
      {/* Header */}
      <Navbar />
      <div className="container mx-auto px-4 py-8 sm:mt-6">
        {/* <Link href="/">
          <Button variant="ghost" className="mb-8">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </Link> */}


        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true, amount: 0.2 }}
        >
          <div className="text-center mb-12">
            <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
              Frequently Asked <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Questions</span>
            </h1>
            <p className="text-xl text-gray-600  mb-8 max-w-2xl mx-auto">
              Find answers to common questions about ShiftPro. Can't find what you're looking for?
              Our support team is here to help.
            </p>

            {/* Search */}
            <div className="max-w-md mx-auto relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search FAQs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white border-blue-200 hover:border-blue-200 "
              />
            </div>
          </div>
        </motion.div>

        {/* FAQ Categories */}
        <div className="max-w-4xl mx-auto space-y-8">
          {filteredCategories.map((category, categoryIndex) => (
            <div key={categoryIndex}>
              <h2 className="text-2xl font-bold text-gray-900  mb-6">
                {category.title }
              </h2>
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
                            <p className="text-gray-600  leading-relaxed">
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

        {/* No Results */}
        {searchTerm && filteredCategories.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600  mb-4">
              No FAQs found matching "{searchTerm}"
            </p>
            <Button variant="outline" onClick={() => setSearchTerm("")}>
              Clear Search
            </Button>
          </div>
        )}
      </div>
      {/* Contact CTA */}
      <div className="bg-white  rounded-lg p-8 mt-16 text-center">
        <div className="container mx-auto px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.2 }}
          >
            <h2 className="text-4xl font-bold text-gray-900  mb-4">
              Still  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">need help?</span>
            </h2>
            <p className="text-gray-600  mb-6">
              Can't find the answer you're looking for? Our support team is ready to help.
            </p>
            <div className=" flex gap-2 flex-wrap align-items-start justify-center">
              <Link href="/contact">
                <Button>Contact Support</Button>
              </Link>
              <a href="mailto: support@shiftpro.com.au">
                <Button variant="outline"  className="bg-white text-gray-600 border-gray-300 hover:bg-primary hover:border-gray-300 ms-0 " >

                  Email us at support@shiftpro.com.au
                </Button>
              </a>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
