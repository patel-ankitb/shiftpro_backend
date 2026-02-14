import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowLeft, Users, Target, Award, Globe, Quote, X, Menu, CheckCircle, Zap, ShieldCheck, RefreshCw, Headset, ThumbsUp, Sparkles, Building } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { useState } from "react";
import Footer from "@/components/layout/footer";
import Navbar from "@/components/layout/navbar";
import { motion } from "framer-motion";
import brochure from "../pdf/ShiftPro-Brochure.pdf";

export default function About() {
  const values = [
    {
      icon: Users,
      title: "People First",
      description: "We believe that great workforce management starts with putting people at the center of everything we do."
    },
    {
      icon: Target,
      title: "Simplicity",
      description: "Complex problems deserve simple solutions. We make workforce management intuitive and accessible."
    },
    {
      icon: Award,
      title: "Compliance",
      description: "Built specifically for Australian businesses with deep understanding of Fair Work Act requirements."
    },
    {
      icon: Globe,
      title: "Innovation",
      description: "We continuously evolve our platform with the latest technology to serve our customers better."
    }
  ];

  const team = [
    {
      name: "Sarah Mitchell",
      role: "CEO & Co-Founder",
      bio: "Former HR Director with 15+ years in workforce management. Passionate about helping businesses thrive through better employee engagement.",
      image: "SM"
    },
    {
      name: "James Chen",
      role: "CTO & Co-Founder",
      bio: "Software architect with expertise in enterprise solutions. Previously led engineering teams at major Australian fintech companies.",
      image: "JC"
    },
    {
      name: "Emma Thompson",
      role: "Head of Product",
      bio: "UX specialist focused on creating intuitive workforce management experiences. Former product lead at leading SaaS companies.",
      image: "ET"
    },
    {
      name: "Michael Rodriguez",
      role: "Head of Customer Success",
      bio: "Dedicated to ensuring every customer achieves their workforce management goals. 10+ years in customer advocacy roles.",
      image: "MR"
    }
  ];

  const stats = [
    { number: "10+", label: "Businesses Trust Us" },
    { number: "500+", label: "Employees Managed" },
    { number: "99.9%", label: "Uptime Guarantee" },
    { number: "24/7", label: "Customer Support" }
  ];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen  bg-[linear-gradient(135deg,_#ECF4FF_0%,_#E6F2FF_50%,_#F5FAFF_100%)] ">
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
        <div className="text-center mb-8 sm:pt-8">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.2 }}
          >
            <h1 className="md:text-5xl text-3xl font-bold text-gray-900 mb-8 ">
              About <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">ShiftPro</span>
            </h1>
            <p className="text-xl text-gray-600  mb-8 max-w-3xl mx-auto">
              We're on a mission to revolutionize workforce management for Australian businesses,
              making it easier than ever to schedule, track, and manage your team.
            </p>
          </motion.div>
        </div>

        {/* Stats Section */}
        <div className="grid md:grid-cols-4 gap-8 mb-10">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <div key={index} className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">{stat.number}</div>
                <div className="text-gray-600 ">{stat.label}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Our Story Section */}
      {/* <div className="bg-white  rounded-lg p-8 mb-16">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900  mb-6 text-center">
              Our Story
            </h2>
            <div className="prose prose-lg dark:prose-invert mx-auto">
              <p className="text-gray-600  mb-6">
                ShiftPro was born out of frustration with existing workforce management solutions that
                were either too complex, too expensive, or simply didn't understand the unique needs
                of Australian businesses.
              </p>
              <p className="text-gray-600  mb-6">
                Founded in 2023 by a team of HR professionals and software engineers, we set out to
                create a platform that would be intuitive enough for any business owner to use, yet
                powerful enough to handle the most complex scheduling and compliance requirements.
              </p>
              <p className="text-gray-600  mb-6">
                Today, we're proud to serve thousands of Australian businesses, from small cafes and
                retail stores to large enterprises, helping them save time, reduce costs, and create
                better working conditions for their employees.
              </p>
              <p className="text-gray-600 ">
                Our commitment remains the same: to provide world-class workforce management tools
                that are built specifically for Australian businesses, with deep understanding of
                local regulations, award rates, and business practices.
              </p>
            </div>
          </div>
        </div> */}
      <div className="bg-white  py-4 mb-4">
        <div className="container mx-auto px-4 py-8">

          <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl  ">

            <div className="mb-8 text-center"><h2 className="text-4xl font-bold text-gray-900  mb-6 text-center">Our  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Story</span>    </h2></div>
            <div className="relative bg-[linear-gradient(135deg,_#b7d1f4_0%,_#c0d6ed_50%,_#F5FAFF_100%)]  p-4 lg:p-8 rounded-2xl overflow-hidden text-center">

              {/* Background decoration */}
              <div className="top-0 right-0 absolute bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)]   opacity-20 -mt-16 -mr-16 rounded-full w-32 h-32"></div>
              <div className="bottom-0 left-0 absolute bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)] opacity-20   -mb-12 -ml-12 rounded-full w-24 h-24"></div>
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true, amount: 0.2 }}
              >
                <div className="relative">
                  <div className="flex justify-center items-center bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)]  mx-auto mb-6 rounded-full w-12 h-12">
                    <Quote className="w-6 h-6 text-white" />
                  </div>

                  <blockquote className="mb-8 font-medium text-gray-900 text-md text-left   leading-relaxed">

                    ShiftPro was born out of frustration with existing workforce management solutions that
                    were either too complex, too expensive, or simply didn't understand the unique needs
                    of Australian businesses.
                    <br></br>

                    Founded in 2023 by a team of HR professionals and software engineers, we set out to
                    create a platform that would be intuitive enough for any business owner to use, yet
                    powerful enough to handle the most complex scheduling and compliance requirements.
                    <br></br>

                    Today, we're proud to serve thousands of Australian businesses, from small cafes and
                    retail stores to large enterprises, helping them save time, reduce costs, and create
                    better working conditions for their employees.
                    <br></br>

                    Our commitment remains the same: to provide world-class workforce management tools
                    that are built specifically for Australian businesses, with deep understanding of
                    local regulations, award rates, and business practices.

                  </blockquote>


                </div>
              </motion.div>
            </div>
          </div>

        </div>
      </div>

      {/* Values Section */}
      <div className="py-12 mb-6">
        <div className="container mx-auto px-4 ">
          <h2 className="text-4xl font-bold text-gray-900  mb-8 text-center">
            Our  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Values</span>
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card key={index} className="text-center bg-white hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-2 border border-blue-200 hover:border-blue-200 overflow-hidden relative ">
                  <div className="absolute bottom-0 right-0 w-full h-2 bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)] transform origin-botttom transition-transform group-hover:scale-y-110"></div>
                  <CardHeader>
                    <div className="mx-auto mb-4 p-3 bg-blue-100  rounded-full w-fit">
                      <value.icon className="h-8 w-8 text-blue-600" />
                    </div>
                    <CardTitle className="text-xl text-gray-600">{value.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 ">{value.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Team Section */}
      {/* <div className="bg-white  rounded-lg  py-8 mb-6">
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-4xl font-bold text-gray-900  mb-8 text-center">
            Meet <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Our Team</span>
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {team.map((member, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card key={index} className="p-4 border border-blue-100 h-[215px] hover:shadow-lg transition-shadow">
                  <CardHeader className="flex-row gap-4 p-0">
                    <div className="mb-4  w-16 h-16 bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)] rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-md">{member.image}</span>
                    </div>
                    <div>
                      <CardTitle className="text-lg">{member.name}</CardTitle>
                      <CardDescription className="text-blue-600  font-medium ">
                        {member.role}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="px-2 pb-0">
                    <p className="text-sm text-gray-600 ">{member.bio}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div> */}

      <section className="bg-white  py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold text-gray-900  mb-10">
            Why{" "}
            <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">
              Choose Us
            </span>
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                icon: Building,
                title: "Built for Businesses",
                description:
                  "Tailored to local compliance, award rates, and workforce laws — we speak your language.",
              },
              {
                icon: Sparkles,
                title: "Simple Yet Powerful",
                description:
                  "Designed for ease of use, with robust features that scale as your business grows.",
              },
              {
                icon: ThumbsUp,
                title: "Trusted by Thousands",
                description:
                  "From small cafés to large enterprises, businesses across Australia rely on ShiftPro daily.",
              },
              {
                icon: Headset,
                title: "24/7 Dedicated Support",
                description:
                  "Our friendly team is always available to ensure your success with ShiftPro.",
              },
              {
                icon: RefreshCw,
                title: "Continuous Innovation",
                description:
                  "We evolve our platform constantly to keep you ahead with the latest in workforce tech.",
              },
              {
                icon: ShieldCheck,
                title: "Secure & Reliable",
                description:
                  "Enterprise-grade security and 99.9% uptime guarantee your business runs smoothly.",
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="bg-gradient-to-br h-full from-blue-50 hover:from-blue-100 to-indigo-50 hover:to-indigo-100 hover:shadow-xl p-6 rounded-2xl transition-all text-left hover:-translate-y-2 duration-300 transform group border border-blue-200 hover:border-blue-200">
                  <div className="w-12 h-12 mb-4 bg-blue-100 group-hover:bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_20%,_#0099FF_50%)] rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-300">
                    <item.icon className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors duration-300 mb-0" />
                  </div>
                  <CardHeader className="flex flex-row px-0  gap-3">
                    <CardTitle className="!mt-0 text-gray-900">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 pb-0 ">
                    <p className="text-gray-600 ">{item.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      {/* Contact CTA */}
      <div className="bg-blue-50 ">
        <div className="container mx-auto px-4 py-12">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, amount: 0.2 }}
          >
            <div className="text-center">
              <h2 className="text-4xl font-bold text-gray-900  mb-4">
                Want to  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Learn</span>  More?
              </h2>
              <p className="text-gray-600  mb-6">
                We'd love to hear from you and answer any questions about ShiftPro.
              </p>
              <div className="space-x-4">
                <Link href="/contact">
                  <Button>Contact Us</Button>
                </Link>
                {/* <Link href="/pricing">
                  <Button variant="outline" className="bg-white text-gray-600 border-gray-300 hover:bg-primary hover:border-gray-300 ">View Pricing</Button>
                </Link> */}
                <a href={brochure} target="blank">
                  <Button variant="outline" className="bg-white text-gray-600 border-gray-300 hover:bg-primary hover:border-gray-300 ">Brochure</Button>
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
