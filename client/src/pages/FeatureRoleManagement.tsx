import { Shield, Lock, Users, Building2, CheckCircle, Settings, LucideIcon, Rocket, ArrowRight } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Link } from 'wouter';
import { motion } from "framer-motion";
import Footer from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import banner from "../images/Feature_banner.png"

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
export default function FeatureRoleManagement() {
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
                                    Access Control
                                </div>
                                <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">

                                </h1>
                                <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
                                    Secure User  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Access and Permissions </span>
                                </h1>
                                <p className="text-xl text-gray-600  mb-6 leading-relaxed">
                                    ShiftPro's role management system provides granular control over user access,
                                    permissions by department, and ensures security compliance. Define roles,
                                    manage hierarchies, and maintain complete control over your workforce data.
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
                                    <img src={banner} alt="employe management" className='m-auto' />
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
                                Comprehensive<span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> Role Control</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">Security and flexibility for your organization</p>
                        </div>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <FeatureCard
                                icon={Shield}
                                title="Define Roles & Permissions"
                                description="Create custom roles with specific permissions tailored to your organizational needs"
                            />
                            <FeatureCard
                                icon={Lock}
                                title="Secure Access Control"
                                description="Enterprise-grade security with multi-factor authentication and audit logging"
                            />
                            <FeatureCard
                                icon={Building2}
                                title="Manage Department Hierarchies"
                                description="Organize users by department, location, and team for structured access control"
                            />
                            <FeatureCard
                                icon={Users}
                                title="User Management"
                                description="Easily add, edit, and remove users with bulk operations and import tools"
                            />
                            <FeatureCard
                                icon={CheckCircle}
                                title="Compliance Ready"
                                description="Meet GDPR, SOC 2, and other compliance requirements with built-in controls"
                            />
                            <FeatureCard
                                icon={Settings}
                                title="Customizable Workflows"
                                description="Configure approval workflows and notification rules per role and department"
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
                                Enterprise-Grade<span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> Security</span>
                            </h2>
                            <p className="text-xl text-gray-600 ">Trust and compliance built-in</p>
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Shield className="w-8 h-8 text-blue-600" />
                                </div>
                                <div className="text-4xl font-bold text-blue-600 mb-2">100%</div>
                                <p className="text-gray-600">SOC 2 Type II compliant</p>
                            </div>
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Lock className="w-8 h-8 text-green-600" />
                                </div>
                                <div className="text-4xl font-bold text-green-600 mb-2">256-bit</div>
                                <p className="text-gray-600">Military-grade encryption</p>
                            </div>
                            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center shadow hover:shadow-xl transition-all">
                                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <CheckCircle className="w-8 h-8 text-purple-600" />
                                </div>
                                <div className="text-4xl font-bold text-purple-600 mb-2">GDPR</div>
                                <p className="text-gray-600">Fully compliant with data privacy laws</p>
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
