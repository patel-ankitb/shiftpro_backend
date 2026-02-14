import Footer from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from 'wouter';
import banner from "../images/shedule-banner.png";
import {
    Calendar,
    Zap,
    Bell,
    Smartphone,
    Users,
    TrendingUp,
    RefreshCw,
    Copy,
    Share2,
    CheckCircle2,
    Clock,
    ArrowRight,
    LucideIcon,
    ShoppingBag,
    HeartPulse,
    Bed,
    Rocket
} from 'lucide-react';


interface FeatureCardProps {
    icon: LucideIcon;
    title: string;
    description: string;
}

function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
    return (
        <div className="bg-gradient-to-br from-blue-50 hover:from-blue-100 to-indigo-50 hover:to-indigo-100 hover:shadow-xl p-6 rounded-2xl transition-all hover:-translate-y-2 duration-300 transform group">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_20%,_#0099FF_50%)] 
            ">
                <Icon className="w-6 h-6 text-blue-600 group-hover:text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
            <p className="text-gray-600 leading-relaxed">{description}</p>
        </div>
    );
}

export default function FeatureScheduling() {
    return (
        <div>
            <Navbar />
            <section className="py-12 sm:py-16 bg-[linear-gradient(135deg,_#ECF4FF_0%,_#E6F2FF_50%,_#F5FAFF_100%)] ">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="grid lg:grid-cols-2 gap-12 items-center">
                            <div>
                                <div className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-4">
                                    Smart Scheduling
                                </div>
                                <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
                                    Automate Staff <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Scheduling</span> with Intelligence
                                </h1>
                                <p className="text-xl text-gray-600  mb-6 leading-relaxed">
                                    ShiftPro's intelligent scheduling engine automates staff scheduling, eliminates conflicts, and ensures optimal coverage. Real-time updates keep everyone informed and in sync.
                                </p>
                                <div >
                                    <a href='/login' className="  py-2 px-6 inline-flex items-center justify-center  bg-primary text-primary-foreground hover:bg-primary/90 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition-all font-semibold group ">
                                        <Rocket className="w-5 h-5 text white mx-2" />
                                        <h3 className="font-semibold text-white "> Get Started</h3>
                                        <ArrowRight className="h-5 w-5 text white mx-4 group-hover:translate-x-1 transition-all duration-300" />
                                    </a>
                                </div>
                            </div>

                            <div className=" bg-white rounded-2xl shadow-2xl p-6 border border-gray-200">
                                <div className=" bg-gradient-to-br from-blue-200 to-blue-300 rounded-2xl">
                                    <img src={banner} alt="employe management " className='m-auto rounded-2xl' />
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 bg-white ">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="text-center mb-16">

                            <h2 className="text-4xl font-bold text-gray-900  mb-4 text-center">
                                Powerful Scheduling <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Features</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">Everything you need for seamless workforce scheduling</p>
                        </div>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                     
                            <FeatureCard icon={Bell} title="Shift Conflict Alerts" description="Real-time notifications prevent double-booking and ensure adequate coverage at all times." />
                            
                            <FeatureCard icon={Smartphone} title="Mobile Access" description="Employees can view their clock-in and clock-out times and manage breaks." />
                            <FeatureCard icon={Copy} title="Template Scheduling" description="Save time by creating reusable schedule templates for recurring shift patterns." />
                            
                            <FeatureCard icon={Clock} title="Labor Cost Control" description="Real-time labor cost tracking helps you stay within budget while maintaining optimal staffing." />
                        </div>
                    </motion.div>

                </div>
            </section>

            {/* <section className="py-20 bg-blue-50 ">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="text-center mb-16">
                            <h2 className="text-4xl font-bold text-gray-900  mb-4 text-center">
                                How Smart <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Scheduling Works</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">Simple, powerful, and intelligent</p>
                        </div>
                        <div className="grid md:grid-cols-4 gap-8">
                            {[
                                { step: '01', title: 'Set Parameters', description: 'Define your business hours, shift requirements, and employee availability preferences' },
                                { step: '02', title: 'AI Optimization', description: 'Our algorithm creates optimal schedules balancing coverage, preferences, and labor costs' },
                                { step: '03', title: 'Review & Adjust', description: 'Review AI-generated schedules and make manual adjustments as needed' },
                                { step: '04', title: 'Publish & Notify', description: 'One-click publishing sends instant notifications to all affected employees' },
                            ].map((item) => (
                                <div key={item.step} className="relative">
                                    <div className="bg-white p-6 rounded-xl border-gray-200 h-full relative shadow  border  hover:border-blue-300 hover:shadow-lg transition-all">
                                        <div className="text-5xl font-bold text-blue-100 mb-4">{item.step}</div>
                                        <h3 className="text-xl font-semibold text-gray-900 mb-2">{item.title}</h3>
                                        <p className="text-gray-600">{item.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </section> */}
            {/* 
            <section className="py-20 bg-white ">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="grid lg:grid-cols-2 gap-12 items-center">
                            <div>
                                <h2 className="text-4xl font-bold text-gray-900  mb-4 ">
                                    Employee-Friendly <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Features</span>
                                </h2>
                                <p className="text-xl text-gray-600  mb-4">
                                    Empower your team with self-service tools that reduce administrative burden and improve satisfaction.
                                </p>
                                <div className="space-y-6">
                                    {[
                                        { title: 'Mobile App Access', description: 'View schedules, swap shifts, and request time off from any device' },
                                        { title: 'Availability Management', description: 'Employees set their availability preferences and update them anytime' },
                                        { title: 'Shift Preferences', description: 'Staff can indicate preferred shifts and the AI factors this into scheduling' },
                                        { title: 'Time-Off Requests', description: 'Submit PTO requests with instant manager notifications and approval tracking' },
                                    ].map((feature) => (
                                        <div key={feature.title} className="flex items-start gap-4">
                                            <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                                <CheckCircle2 className="w-4 h-4 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-gray-900  mb-1">{feature.title}</h3>
                                                <p className="text-gray-600 ">{feature.description}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-2xl">
                                <div className="bg-white rounded-xl p-6 shadow-lg">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                                            <Smartphone className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900">Mobile Experience</h3>
                                            <p className="text-sm text-gray-500">Available on iOS & Android</p>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        {['View upcoming shifts', 'Request shift swaps', 'Submit time off requests', 'Receive schedule notifications'].map((item) => (
                                            <div key={item} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                                                <span className="text-gray-700">{item}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section> */}

            <section className="py-20 bg-blue-50 ">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="text-center mb-16">

                            <h2 className="text-4xl font-bold text-gray-900  mb-4 text-center">
                                Boost Your  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Scheduling Efficiency</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">See the impact ShiftPro makes on your operations</p>
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <TrendingUp className="w-8 h-8 text-blue-600" />
                                </div>
                                <div className="text-4xl font-bold text-blue-600 mb-2">90%</div>
                                <p className="text-gray-600">Reduction in scheduling conflicts</p>
                            </div>
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Users className="w-8 h-8 text-green-600" />
                                </div>
                                <div className="text-4xl font-bold text-green-600 mb-2">75%</div>
                                <p className="text-gray-600">Faster schedule creation</p>
                            </div>
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Smartphone className="w-8 h-8 text-purple-600" />
                                </div>
                                <div className="text-4xl font-bold text-purple-600 mb-2">100%</div>
                                <p className="text-gray-600">Mobile accessibility for staff</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <div className=" bg-white ">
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
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
            
            <Footer />

        </div>
    );
}
