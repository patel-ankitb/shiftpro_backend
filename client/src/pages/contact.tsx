import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Mail, Phone, MapPin, Clock, MessageSquare, Users, Headphones, X, Menu, ChevronUp, ChevronDown } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@radix-ui/react-collapsible";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { motion } from "framer-motion";
export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    phone: "",
    subject: "",
    message: "",
    inquiryType: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate form submission
    setTimeout(() => {
      toast({
        title: "Message sent!",
        description: "We'll get back to you within 24 hours.",
      });
      setForm({
        name: "",
        email: "",
        company: "",
        phone: "",
        subject: "",
        message: "",
        inquiryType: ""
      });
      setIsLoading(false);
    }, 1000);
  };

  const handleInputChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const contactMethods = [
    {
      icon: Mail,
      title: "Email Support",
      description: "General inquiries and support",
      contact: " <a href='mailto:support@shiftpro.com.au'>support@shiftpro.com.au </a>",
      response: "Response within 4 hours"
    },
    {
      icon: Phone,
      title: "Phone Support",
      description: "Urgent issues and consultation",
      contact: "<a href='tel:+61 420 861 876'>+61 420 861 876</a>",
      response: "Mon-Fri 8AM-6PM AEST"
    },
    {
      icon: MessageSquare,
      title: "Live Chat",
      description: "Quick questions and help",
      contact: "Available in-app",
      response: "Mon-Fri 9AM-5PM AEST"
    },
    {
      icon: Users,
      title: "Sales Team",
      description: "Pricing and enterprise solutions",
      contact: "<a href='mailto:sales@shiftpro.com.au'>sales@shiftpro.com.au </a>",
      response: "Response within 2 hours"
    }
  ];

  const categories = [
    {
      title: "Frequently Asked Questions",
      faqs: [
        {
          id: "setup",
          question: "How quickly can I get started?",
          answer: "You can be up and running in under 30 minutes with our quick setup wizard."
        },
        {
          id: "trial",
          question: "Do you offer training?",
          answer: "Yes, we provide comprehensive training and onboarding for all plans."
        },
        {
          id: "data-import",
          question: "Is my data secure?",
          answer: "Absolutely. We use enterprise-grade security with Australian data hosting."
        },
        {
          id: "training",
          question: "Can I integrate with my existing systems?",
          answer: "Yes, we integrate with popular payroll, HR, and accounting systems."
        }
      ]
    },
  ];

  const offices = [
    {
      city: "Treeby",
      address: "86, Torwood Avenue Treeby WA 6164",
      phone: "+61 420 861 876",
      primary: true
    }
    // {
    //   city: "Melbourne",
    //   address: "Suite 20, 456 Collins Street, Melbourne VIC 3000",
    //   phone: "(03) 8123 4567",
    //   primary: false
    // },
    // {
    //   city: "Brisbane",
    //   address: "Level 8, 789 Queen Street, Brisbane QLD 4000",
    //   phone: "(07) 8123 4567",
    //   primary: false
    // }
  ];
  const toggleItem = (id: string) => {
    setOpenItems(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };
  const filteredCategories = categories.map(category => ({
    ...category,
    faqs: category.faqs.filter(faq =>
      faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(category => category.faqs.length > 0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 ">
      {/* Header */}
      <Navbar />
      <div className="container mx-auto px-4 py-8">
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
          <div className="text-center mb-16 sm:mt-8">
            <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
              Get in <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Touch</span>
            </h1>
            <p className="text-xl text-gray-600  mb-8 max-w-2xl mx-auto">
              Have questions about ShiftPro? We're here to help. Reach out to our team
              and we'll get back to you as soon as possible.
            </p>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* Contact Form */}
          <div>
            <Card className="bg-white  border border-blue-200 shadow-sm">
              <CardHeader>
                <CardTitle className="font-semibold text-gray-900">Send us a message</CardTitle>
                <CardDescription className="text-gray-600 ">
                  Fill out the form below and we'll respond within 24 hours
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-gray-900">Full Name *</Label>
                      <Input
                        id="name"
                        type="text"
                        placeholder="Your full name"
                        value={form.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        required
                        className="bg-white  border-gray-300 text-gray-900 "
    
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-gray-900">Email Address *</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                        value={form.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        required
                        className="bg-white  border-gray-300 text-gray-900 "
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="company" className="text-gray-900">Company Name</Label>
                      <Input
                        id="company"
                        type="text"
                        placeholder="Your company"
                        value={form.company}
                        onChange={(e) => handleInputChange("company", e.target.value)}
                        className="bg-white  border-gray-300 text-gray-900 "
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-gray-900">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+61 4XX XXX XXX"
                        value={form.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        className="bg-white  border-gray-300 text-gray-900 "
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="inquiry-type" className="text-gray-900">Inquiry Type</Label>
                    <Select value={form.inquiryType} onValueChange={(value) => handleInputChange("inquiryType", value)}>
                      <SelectTrigger id="inquiry-type" className="bg-white  border-gray-300 text-gray-900 ">
                        <SelectValue placeholder="Select inquiry type" />
                      </SelectTrigger>
                      <SelectContent className="bg-white  border-gray-300 text-gray-900 ">   
                        <SelectItem value="general">General Inquiry</SelectItem>
                        <SelectItem value="sales">Sales & Pricing</SelectItem>
                        <SelectItem value="support">Technical Support</SelectItem>
                        <SelectItem value="demo">Product Demo</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                        <SelectItem value="press">Press & Media</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="subject" className="text-gray-900">Subject *</Label>
                    <Input
                      id="subject"
                      type="text"
                      placeholder="Brief subject line"
                      value={form.subject}
                      onChange={(e) => handleInputChange("subject", e.target.value)}
                      required
                      className="bg-white  border-gray-300 text-gray-900 "
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-gray-900">Message *</Label>
                    <Textarea
                      id="message"
                      placeholder="Tell us more about your inquiry..."
                      rows={6}
                      value={form.message}
                      onChange={(e) => handleInputChange("message", e.target.value)}
                      required
                      className="bg-white  border-gray-300 text-gray-900 "
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Contact Methods */}
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900  mb-6">
                Other Ways to Reach Us
              </h2>
              <div className="space-y-4">
                {contactMethods.map((method, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <Card key={index} className="group bg-white border border-blue-200 hover:border-blue-200 transition-all duration-300 shadow-none hover:shadow-lg">
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-4 ">
                          <div className="p-2 bg-blue-100  rounded-lg ">
                            <method.icon className="h-5 w-5 text-blue-600" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900  mb-1">
                              {method.title}
                            </h3>
                            <p className="text-sm text-gray-600  mb-2">
                              {method.description}
                            </p>
                            <p className="text-sm font-medium text-blue-600 mb-1" dangerouslySetInnerHTML={{ __html: method.contact }}>
                              {/* {method.contact} */}
                            </p>
                            <p className="text-xs text-gray-500 ">
                              {method.response}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Office Locations */}

          </div>
        </div>
      </div>

      <div className="bg-white  py-8 mb-4" >`x`
        <div className="container mx-auto px-4 ">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.2 }}
          >
            <h2 className="text-4xl text-center font-bold text-gray-900  mb-6">
              Our  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Offices</span>
            </h2>
            <div className="grid lg:grid-cols-2 gap-12 mb-4  max-w-4xl mx-auto">

              <div className="space-y-4">
                {offices.map((office, index) => (

                  <Card key={index} className=" h-auto md:h-[180px] group bg-transparent border border-blue-200 hover:border-blue-200 transition-all duration-300 shadow-none hover:shadow-lg" >
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div className="p-2 bg-blue-100  rounded-lg">
                          <MapPin className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-semibold text-gray-900 ">
                              {office.city}
                            </h3>
                            {office.primary && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                HQ
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600  mb-2">
                            {office.address}
                          </p>
                          <p className="text-sm   text-blue-600 font-medium">
                            <a href="tel:+61 420861876 "> {office.phone}</a>
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {/* Support Hours */}
              <Card className="group bg-transparent border border-blue-200 hover:border-blue-200 transition-all duration-300 shadow-none hover:shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className="p-2 bg-blue-100  rounded-lg">
                      <Clock className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900  mb-2">
                        Support Hours
                      </h3>
                      <div className="space-y-1 text-sm text-gray-600 ">
                        <p><strong>Monday - Friday:</strong> 8:00 AM - 6:00 PM AEST</p>
                        <p><strong>Saturday:</strong> 9:00 AM - 2:00 PM AEST</p>
                        <p><strong>Sunday:</strong> Closed</p>
                        <p className="text-xs text-blue-600 mt-2">
                          Emergency support available 24/7 for Enterprise customers
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </div>
      </div>

      {/* FAQ Preview */}

      <div className=" max-w-4xl mx-auto ">
        <div className="container mx-auto px-4 py-8">
          {filteredCategories.map((category, categoryIndex) => (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true, amount: 0.2 }}
            >
              <div key={categoryIndex}>
                <div className="text-center mb-8">
                  <h2 className="text-4xl font-bold text-gray-900  mb-4">
                    Quick  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Answers</span>
                  </h2>
                  <p className="text-gray-600 ">
                    Looking for immediate answers? Check our FAQ section.
                  </p>
                </div>
                <div className="space-y-4">
                  {category.faqs.map((faq) => (
                    <Card key={faq.id} className="group bg-white border border-blue-200 hover:border-blue-200 transition-all duration-300 shadow-none hover:shadow-lg">
                      <Collapsible
                        open={openItems.includes(faq.id)}
                        onOpenChange={() => toggleItem(faq.id)}
                      >
                        <CollapsibleTrigger asChild>
                          <CardHeader className="cursor-pointer rounded-lg hover:rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 border border-slate-100 hover:border-blue-200   p-4 ">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-md text-left group-hover:text-blue-600 text-gray-600  flex-1">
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
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
          <div className="text-center mt-8">
            <Link href="/faq">
              <Button variant="outline"  className="bg-white text-gray-600 border-gray-300 hover:bg-primary hover:border-gray-300 ">View All FAQs</Button>
            </Link>
          </div>
        </div>
      </div>
      {/* Footer */}
      <Footer />
    </div>
  );
}
