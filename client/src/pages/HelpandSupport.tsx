import Footer from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import { Search, Clock, MapPin, FileText, Lock, BarChart3, MessageCircle, Mail, Phone, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { motion } from "framer-motion";

function HelpSupportPage() {
    const [searchQuery, setSearchQuery] = useState('');

    const helpCards = [
        {
            id: 1,
            icon: MapPin,
            title: "Can't clock in?",
            description: "Check if your GPS and internet connection are active. Ensure location permissions are enabled in your device settings.",
            category: 'Time Tracking'
        },
        {
            id: 2,
            icon: Clock,
            title: 'Shift not appearing on schedule?',
            description: 'Confirm the shift has been published by your manager. Check your notifications for any pending shifts.',
            category: 'Scheduling'
        },
        {
            id: 3,
            icon: FileText,
            title: 'Payroll export issues?',
            description: 'Ensure your integration with Xero or MYOB is properly connected and up to date in your settings.',
            category: 'Payroll'
        },
        {
            id: 4,
            icon: Lock,
            title: 'Forgot password?',
            description: 'Use the password reset link on the login page. Check your email for the reset instructions.',
            category: 'Account'
        },
        {
            id: 5,
            icon: BarChart3,
            title: 'Need help with reports?',
            description: 'View the Analytics & Reports guide in our Help Center. Learn how to generate custom reports.',
            category: 'Analytics'
        },
        {
            id: 6,
            icon: Mail,
            title: 'Integration not working?',
            description: 'Verify API credentials are correct and your subscription includes the integration feature.',
            category: 'Integrations'
        }
    ];

    const filteredCards = helpCards.filter(card =>
        card.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        card.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        card.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="">
            <Navbar />
            {/* Banner Section */}
            <div className="relative bg-[linear-gradient(135deg,_#ECF4FF_0%,_#E6F2FF_50%,_#F5FAFF_100%)]  py-12 sm:py-16  overflow-hidden">
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20"></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-20"></div>
                </div>

                <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="text-center">
                            <h1 className="md:text-5xl text-3xl font-bold text-gray-900  mb-6">
                                How can we <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent"> help you?</span>
                            </h1>
                            <p className="text-xl text-gray-600  my-6">
                                Find answers, explore guides, or contact our support team. ShiftPro's complete workforce management solution for Australian businesses.
                            </p>

                            {/* Search Bar */}
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Search size={20} className="text-gray-400" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search for help topics..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-12 pr-6 py-4 bg-white border border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-500 text-lg"
                                />
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Common Issues & Solutions */}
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
                        <div className="mb-12 text-center">
                            <h2 className="text-4xl font-bold text-gray-900  mb-4 text-center">
                                <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Common </span> Issues & Solutions
                            </h2>
                            <p className="text-xl text-gray-600">
                                {searchQuery ? `Found ${filteredCards.length} result${filteredCards.length !== 1 ? 's' : ''}` : 'Quick answers to the most frequently asked questions'}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredCards.map((card) => {
                                const Icon = card.icon;
                                return (
                                    <div
                                        key={card.id}
                                        className=" bg-gradient-to-br from-blue-50 hover:from-blue-100 to-indigo-50 hover:to-indigo-100  hover:shadow-xl p-6 rounded-2xl   transform group"                               >
                                        <div className="flex items-start gap-4 mb-4">
                                            <div className="flex-shrink-0">
                                                <div className=" w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_20%,#0099FF_50%)]">
                                                    <Icon size={24} className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
                                                </div>
                                            </div>

                                        </div>

                                        <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                                            {card.title}
                                        </h3>
                                        <p className="text-gray-600 mb-2">
                                            {card.description}
                                        </p>

                                        <button className="mt-4 inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm group-hover:gap-3 transition-all">
                                            Learn more
                                            <ArrowRight size={16} />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>

                        {filteredCards.length === 0 && (
                            <div className="text-center py-12">
                                <Search size={48} className="mx-auto text-gray-300 mb-4" />
                                <p className="text-gray-600 text-lg">
                                    No results found for "{searchQuery}". Try different keywords.
                                </p>
                            </div>
                        )}
                    </motion.div>
                </div>
            </section>

            {/* Contact Support Section */}
            <section className="py-12 sm:py-16 lg:py-24 bg-blue-50 ">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        viewport={{ once: true, amount: 0.2 }}
                    >
                        <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-12">
                            <div className="max-w-2xl">
                                <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                                    Still need help?
                                </h2>
                                <p className="text-lg text-gray-600 mb-8">
                                    Our support team is here for you. Reach out anytime and we'll get back to you quickly.
                                </p>

                                <div className="space-y-4 mb-8">
                                    <div className="flex  gap-4">
                                        <Mail size={20} className="text-blue-600 flex-shrink-0 mt-1" />
                                        <div>
                                            <p className="font-medium text-gray-900">Email Support</p>
                                            <a href="mailto:support@shiftpro.com.au" className="text-blue-600 hover:text-blue-700">
                                                support@shiftpro.com.au
                                            </a>
                                        </div>
                                    </div>
                                    <div className="flex  gap-4">
                                        <Phone size={20} className="text-blue-600 flex-shrink-0 mt-1" />
                                        <div>
                                            <p className="font-medium text-gray-900">Phone Support</p>
                                            <a href="tel:+61 420 861 876" className="text-blue-600 hover:text-blue-700">
                                                +61 420 861 876
                                            </a>
                                            <p className="text-gray-600">Monday - Friday, 9am - 5pm AEST</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4">
                                    <a
                                        href="mailto:support@shiftpro.com.au"
                                        className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 text-white px-8 py-3 rounded-lg font-medium transition-colors"
                                    >
                                        <MessageCircle size={20} />
                                        Contact Support Team
                                    </a>
                                    <button className="inline-flex items-center justify-center gap-2 border-2 border-gray-200 hover:border-gray-300 text-gray-900 px-8 py-3 rounded-lg font-medium transition-colors">
                                        <MessageCircle size={20} />
                                        Live Chat
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <Footer />

        </div>
    );
}

export default HelpSupportPage;
