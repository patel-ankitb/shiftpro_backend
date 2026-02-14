import Footer from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import { Users, User, Calendar, TrendingUp, Search, FileText, LucideIcon, ChevronRight, ArrowRight, Rocket } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Link } from 'wouter';
import { motion } from "framer-motion";
import banner from "../images/employee-banner.jpg";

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

export default function FeatureEmployee() {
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
                                    Employee Database
                                </div>

                                <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
                                    Centralized  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Employee </span> Information Management
                                </h1>
                                <p className="text-xl text-gray-600  mb-6 leading-relaxed">
                                    ShiftPro's employee management system centralizes all workforce information in one
                                    secure location. Track attendance and maintain complete
                                    employee records with ease.
                                </p>

                                <div >
                                    <a href='/login' className="  py-2 px-6 inline-flex items-center justify-center bg-primary text-primary-foreground hover:bg-primary/90 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition-all font-semibold group ">
                                        <Rocket className="w-5 h-5 text white mx-2" />
                                        <h3 className="font-semibold text-white "> Get Started</h3>
                                        <ArrowRight className="h-5 w-5 text white mx-4 group-hover:translate-x-1 transition-all duration-300" />
                                    </a>
                                </div>
                            </div>

                            <div className="">
                                <div className="  rounded-2xl">
                                    <img src={banner} alt="employe management" className='m-auto rounded-2xl' />
                                </div>

                            </div>
                        </div>
                    </motion.div>
                </div>
            </section >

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
                                Complete Employee<span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> Management</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">Everything you need to manage your workforce</p>
                        </div>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <FeatureCard
                                icon={Users}
                                title="Centralized Employee Database"
                                description="Maintain comprehensive employee profiles with contact info, documents, and certifications"
                            />
                          
                            <FeatureCard
                                icon={Calendar}
                                title="Leave & Shift History"
                                description="View complete history of time off requests, shift assignments, and schedule changes"
                            />

                            <FeatureCard
                                icon={Search}
                                title="Advanced Search & Filters"
                                description="Quickly find employees by department, location, role, or any custom criteria"
                            />
                           
                        </div>
                    </motion.div>
                </div>
            </section>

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
                                Empower Your <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> Workforce</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">Better management leads to better outcomes</p>
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Users className="w-8 h-8 text-blue-600" />
                                </div>
                                <div className="text-4xl font-bold text-blue-600 mb-2">35%</div>
                                <p className="text-gray-600">Improvement in employee engagement</p>
                            </div>
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <TrendingUp className="w-8 h-8 text-green-600" />
                                </div>
                                <div className="text-4xl font-bold text-green-600 mb-2">60%</div>
                                <p className="text-gray-600">Faster HR administrative tasks</p>
                            </div>
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <FileText className="w-8 h-8 text-purple-600" />
                                </div>
                                <div className="text-4xl font-bold text-purple-600 mb-2">100%</div>
                                <p className="text-gray-600">Digital record keeping</p>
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
        </div >
    );
}

function Building2({ className }: { className?: string }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
    );
}

function MapPin({ className }: { className?: string }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    );
}

function Clock({ className }: { className?: string }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    );
}
