import Footer from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import { Users, User, Calendar, TrendingUp, Search, FileText, LucideIcon, CheckCircle2, Smartphone, ShoppingBag, HeartPulse, Bed, SlidersHorizontal, RefreshCw, UserCog, Activity, History, BarChart3, ShieldCheck, Gauge, Scale, Handshake, Clock} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Link } from 'wouter';
import { motion } from "framer-motion";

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

export default function FeatureRateExceptions() {
    return (
        <div>
            <Navbar />
            <section className="py-16 bg-[linear-gradient(135deg,_#ECF4FF_0%,_#E6F2FF_50%,_#F5FAFF_100%)] dark:to-gray-800">
                <div className="container  mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="grid lg:grid-cols-2 gap-12 items-center">
                            <div>
                                <div className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-4">
                                    Flexible Pay Control
                                </div>

                                <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
                                    Manage  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> Custom Pay </span> Rates with Ease
                                </h1>
                                <p className="text-xl text-gray-600 mb-6 leading-relaxed">
                                    Handle special pay conditions without confusion. ShiftPro lets you define unique pay rates for specific employees, time slots, or days — so payroll remains accurate and adaptable to your business.
                                </p>

                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <SlidersHorizontal className="w-5 h-5 text-green-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-900 "> Dynamic Rate Rules</h3>
                                        <p className="text-gray-600">
                                            Set pay exceptions for nights, weekends, or events.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <RefreshCw className="w-5 h-5 text-green-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-900 ">Automatic Application</h3>
                                        <p className="text-gray-600">
                                            ShiftPro applies exceptions automatically during payroll processing.
                                        </p>
                                    </div>
                                </div>

                            </div>

                            <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-200">
                                <div className="mb-6">
                                    <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                                                <Users className="w-6 h-6 text-white" />
                                            </div>
                                            <h3 className="font-semibold text-gray-900">Employee Management</h3>
                                        </div>
                                        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                                            + Add Employee
                                        </button>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="text"
                                            placeholder="Search by name, position, or department..."
                                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {[
                                        { name: 'test111 Admin', role: 'Workspace Administrator', dept: 'Management', location: 'Main Store', hours: '40h/week', status: 'Active' },
                                        { name: 'Sarah Johnson', role: 'Store Manager', dept: 'Operations', location: 'Downtown', hours: '40h/week', status: 'Active' },
                                        { name: 'Mike Chen', role: 'Sales Associate', dept: 'Sales', location: 'Main Store', hours: '35h/week', status: 'Active' },

                                    ].map((employee, idx) => (
                                        <div key={idx} className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                            <div className="flex items-start gap-3">
                                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                    <span className="text-blue-600 font-semibold text-sm">
                                                        {employee.name.split(' ').map(n => n[0]).join('')}
                                                    </span>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between mb-1">
                                                        <div>
                                                            <div className="font-semibold text-gray-900">{employee.name}</div>
                                                            <div className="text-sm text-gray-600">{employee.role}</div>
                                                        </div>
                                                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                                            {employee.status}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                                                        <span className="flex items-center gap-1">
                                                            <Building2 className="w-3 h-3" />
                                                            {employee.dept}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <MapPin className="w-3 h-3" />
                                                            {employee.location}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <Clock1 className="w-3 h-3" />
                                                            {employee.hours}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-4 text-sm text-gray-600 text-center">
                                    Showing 4 of 149 employees
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 bg-white">
                <div className="container  mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="text-center mb-16">
                            <h2 className="text-4xl font-bold text-gray-900  mb-4 text-center">
                               Smart Pay Rate  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> Management</span>
                            </h2>
                            <p className="text-xl text-gray-600">Everything you need to manage with smart pay rate.</p>
                        </div>
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <FeatureCard
                                icon={UserCog}
                                title="Employee-Specific Rates"
                                description="Customize rates based on roles or skill levels."
                            />
                            <FeatureCard
                                icon={Clock}
                                title="Date & Time Controls"
                                description="Define exceptions for specific periods or shifts."
                            />
                            <FeatureCard
                                icon={Activity}
                                title="Active Tracking"
                                description="Monitor all exceptions currently in effect."
                            />
                            <FeatureCard
                                icon={History}
                                title="Audit History"
                                description="View and manage previous rate changes anytime."
                            />
                             <FeatureCard
                                icon={BarChart3}
                                title="Rate Comparison Reports"
                                description="Analyze differences between standard and exception pay rates."
                            />
                             <FeatureCard
                                icon={ShieldCheck}
                                title="Role-Based Adjustments"
                                description="Different roles or departments can have unique pay rules."
                            />

                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 bg-blue-50">
                <div className="container  mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="grid lg:grid-cols-2 gap-12 items-center">
                            <div>
                                <h2 className="text-4xl font-bold text-gray-900  mb-4 ">
                                   Perfect Pay for  <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Every Shift </span>
                                </h2>
                                <p className="text-xl text-gray-600 mb-4">
                                    From holiday pay to overtime bonuses, ShiftPro keeps your payroll flexible yet consistent. Managers can set and apply custom pay rules quickly while ensuring all rate changes are tracked and transparent.
                                </p>

                            </div>
                            <div className="bg-gradient-to-br from-blue-200 to-blue-300 p-2 sm:p-8 rounded-2xl">
                                <div className="bg-white rounded-xl p-4 sm:p-6 shadow-lg">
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
            </section>

            <section className="py-20 bg-white">
                <div className="container  mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="text-center mb-16">
                            <h2 className="text-4xl font-bold text-gray-900  mb-4 ">
                                Fair, Transparent, and Efficient 
                            </h2>
                            {/* <p className="text-xl text-gray-600">Trusted across retail, healthcare, hospitality, and more</p> */}
                        </div>
                        <div className="grid md:grid-cols-3 gap-8">
                            {[
                                { industry: 'Fair Compensation', features: 'Ensure every employee is paid accurately for their effort.', icon: Scale },
                                { industry: 'Real-Time Adjustments', features: 'Update pay rules instantly without redoing payroll.', icon: Gauge },
                                { industry: 'Improved Trust', features: 'Transparency in pay builds stronger employee confidence.', icon: Handshake },
                            ].map((item) => (
                                <div key={item.industry} className="bg-white p-6 rounded-xl  transition-all relative overflow-hidden group border ">
                                    <div className="absolute bottom-0 left-0 w-0 h-[5px] bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_50%,_#0099FF_100%)] transform origin-botttom  group-hover:scale-y-110 group-hover:w-full transition-all duration-500"></div>
                                    <div className="w-12 h-12 mb-4 bg-blue-100 group-hover:bg-[linear-gradient(135deg,_#0050B3_0%,_#0066E6_20%,_#0099FF_50%)] rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-500 text-center">
                                        <item.icon className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors duration-300" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">{item.industry}</h3>
                                    <p className=' text-gray-600'>{item.features}</p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </section>

            <div className=" bg-blue-50">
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
                                <Link href="/pricing">
                                    <Button variant="outline" className="bg-white text-gray-600 border-gray-300 hover:bg-primary hover:border-gray-300 ">View Pricing</Button>
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
            <Footer />
        </div>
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

function Clock1({ className }: { className?: string }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    );
}
