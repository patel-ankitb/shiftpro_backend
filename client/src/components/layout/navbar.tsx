import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowLeft, CheckCircle, ChevronDown, Menu, Server, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/ui/logo";
import { useLocation } from "wouter";

export default function Navbar() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [location] = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);

    return (
        <nav className="sticky top-0 z-50 bg-white backdrop-blur-md border-b  border-slate-200 shadow-sm ">
            <div className="container mx-auto px-4 ">
                <div className="flex justify-between items-center h-16 relative">
                    {/* Logo */}
                    <div className="flex items-center">
                        <Link href="/" >
                            <Logo size="md" textColor="text-gray-900" />
                        </Link>

                    </div>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center space-x-8 h-full">
                        <div className="group h-full flex items-center">
                            <Link href=""  >
                                <Button variant="none" className={`px-4 py-2 rounded-lg transition-all font-medium  ${location === "/features" ? "text-blue-600 bg-blue-50" : "text-slate-700   hover:text-blue-600  hover:bg-blue-50"}`}>
                                    Features
                                    <ChevronDown className="ml-1 w-4 h-4  group-hover:rotate-180 transition-transform duration-300" />
                                </Button>
                            </Link>
                            <div className="max-h-[0px] group-hover:max-h-[450px] -z-50 absolute bg-white  left-0 top-[55px] w-full shadow-lg mt-2 rounded-lg overflow-hidden   transition-all  duration-500 ease-out flex px-8 rounded-tr-none rounded-tl-none ">
                                <div className="features-dev w-3/4">
                                    <h3 className="p-4 my-8 mr-4 bg-blue-50 flex gap-2 rounded-lg font-bold text-gray-600">  <CheckCircle className="w-6 h-6 text-blue-500 " /> Features</h3>
                                    <div className="flex justify-between px-8 pb-8">
                                        <ul >
                                            <h4 className="font-bold px-4 underline-offset-4 underline mb-4 text-gray-600   ">Workforce Management</h4>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/scheduling"
                                                    className="block hover:text-blue-600   rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600 "
                                                >
                                                    Scheduling
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/employee"
                                                    className="block hover:text-blue-600    rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Employees
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/timesheet"
                                                    className="block hover:text-blue-600   rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >

                                                    Timesheets
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/leave-management"
                                                    className="block hover:text-blue-600   rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Leave Management
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/payroll-management"
                                                    className="block hover:text-blue-600   rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >

                                                    Payroll
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/rate-exceptions"
                                                    className="block hover:text-blue-600   rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >

                                                    Pay Rate Exceptions
                                                </Link>
                                            </li>
                                        </ul>
                                        <ul>
                                            <h4 className="font-bold px-4 underline-offset-4 underline  mb-4 text-gray-600">Administration</h4>

                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/departments"
                                                    className="block hover:text-blue-600    rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >

                                                    Departments
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/shifttype"
                                                    className="block hover:text-blue-600    rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Shift Type
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/role-management"
                                                    className="block hover:text-blue-600  rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Role Management
                                                </Link>
                                            </li>

                                            {/* <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/self-service-portal"
                                                    className="block hover:text-blue-600 dark:hover:text-blue-600  rounded-md   hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Self-Service Portal
                                                </Link>
                                            </li> */}
                                        </ul>
                                        <ul >
                                            <h4 className="font-bold px-4 underline-offset-4 underline  mb-4 text-gray-600">Analytics & Reports</h4>
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/reports"
                                                    className="block hover:text-blue-600   rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Reports
                                                </Link>
                                            </li>
                                           
                                            <li>
                                                <Link onClick={() => setIsMenuOpen(false)}
                                                    to="/features/templates"
                                                    className="block hover:text-blue-600   rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                >
                                                    Templates
                                                </Link>
                                            </li>
                                            
                                        </ul>
                                    </div>
                                </div>
                                <div className="platform-dev w-1/4">
                                    <h3 className="p-4 my-8 bg-green-50 mr-4   flex gap-2  rounded-lg font-bold text-gray-600"> <Server className="w-6 h-6 text-green-500  rounded  " /> Assistance</h3>
                                    <ul>
                                        <h4 className="font-bold px-4 underline-offset-4 underline  mb-4 text-gray-600  ">Support</h4>
                                        <li>
                                            <Link onClick={() => setIsMenuOpen(false)}
                                                to="/help-support"
                                                className="block hover:text-blue-600   rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                            >
                                                Help & Support
                                            </Link>
                                        </li>
                                        

                                    </ul>
                                </div>
                            </div>
                        </div>
                        {/* <Link href="/pricing">
                            <Button variant="none" className={`px-4 py-2 ${location === "/pricing" ? "text-blue-600 bg-blue-50" : "text-slate-700  hover:text-blue-600    hover:bg-blue-50"} rounded-lg transition-all font-medium`}>
                                Pricing
                            </Button>
                        </Link> */}
                        <Link href="/about">
                            <Button variant="none" className={`px-4 py-2 ${location === "/about" ? "text-blue-600 bg-blue-50" : "text-slate-700   hover:text-blue-600    hover:bg-blue-50"} rounded-lg transition-all font-medium`}>
                                About
                            </Button>
                        </Link>
                        <Link href="/contact">
                            <Button variant="none" className={`first-line:px-4 py-2 ${location === "/contact" ? "text-blue-600 bg-blue-50" : "text-slate-700   hover:text-blue-600   hover:bg-blue-50"} rounded-lg transition-all font-medium`}>
                                Contact
                            </Button>
                        </Link>
                        <Link href="/faq">
                            <Button variant="none" className={`px-4 py-2 ${location === "/faq" ? "text-blue-600 bg-blue-50" : "text-slate-700   hover:text-blue-600   hover:bg-blue-50"} rounded-lg transition-all font-medium`}>
                                FAQ
                            </Button>
                        </Link>
                        <Link href="/login">
                            <Button className="px-6 py-2 bg-primary text-primary-foreground hover:bg-primary/90 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition-all font-semibold">
                                Sign In
                            </Button>
                        </Link>
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            {mobileMenuOpen ? <X className="h-6 w-6 text-gray-900" /> : <Menu className="h-6 w-6 text-gray-900" />}
                        </Button>
                    </div>
                </div>

                {/* Mobile Navigation */}
                {mobileMenuOpen && (
                    <div className="md:hidden py-4 border-t border-gray-200 ">
                        <div className="flex flex-col space-y-2">
                            <Link href="">
                                <Button onClick={() => setMobileFeaturesOpen(!mobileFeaturesOpen)} variant="ghost" className={`w-full text-gray-600 hover:text-blue-600 hover:bg-blue-50 justify-between ${location === "/features"
                                    ? "text-blue-600 bg-blue-50"
                                    : ""
                                    }`}>Features
                                    <ChevronDown className={`w-5 h-5 transition-transform ${mobileFeaturesOpen ? "rotate-180" : ""}`} /></Button>

                                {mobileFeaturesOpen && (
                                    <div className="mobile-menu-list max-h-[250px] overflow-y-auto w-full">
                                        <div className="features-dev">
                                            <h3 className="px-4 py-2 text-blue-400 my-4 mr-4 bg-blue-50 items-center flex gap-2   rounded-lg font-bold ">  <CheckCircle className="w-4 h-4 text-blue-500" /> Features</h3>
                                            <div className="px-2 pb-4 ">
                                                <ul >
                                                    <h4 className="font-bold text-gray-600 px-4 underline-offset-4 underline mb-4">Workforce Management</h4>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/scheduling"
                                                            className="block hover:text-blue-600  rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >
                                                            scheduling
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/employee"
                                                            className="block hover:text-blue-600  rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >
                                                            Employees
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/timesheet"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >

                                                           Timesheets
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/leave-management"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >

                                                           Leave Management
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/payroll-management"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2  text-gray-600  "
                                                        >
                                                         Payroll
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/rate-exceptions"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2  text-gray-600  "
                                                        >

                                                          Pay Rate Exceptions
                                                        </Link>
                                                    </li>
                                                </ul>
                                                <ul>
                                                    <h4 className="font-bold text-gray-600 px-4 underline-offset-4 underline  mb-4">Administration</h4>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/departments"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2  text-gray-600  "
                                                        >

                                                            Departments
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/shifttype"
                                                            className="block hover:text-blue-600  rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >

                                                          Shift Type
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/role-management"
                                                            className="block hover:text-blue-600  rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >

                                                          Role Management
                                                        </Link>
                                                    </li>
                                                    {/* <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/forecasting"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >

                                                          Self-Service Portal
                                                        </Link>
                                                    </li> */}
                                                   
                                                </ul>
                                                <ul >
                                                    <h4 className="font-bold px-4 underline-offset-4 underline  mb-4 text-gray-600">Analytics & Reports</h4>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/reports"
                                                            className="block hover:text-blue-600  rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >
                                                            Reports
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/billing"
                                                            className="block hover:text-blue-600  rounded-md hover:bg-blue-50 px-4 py-2 text-gray-600  ">

                                                           Billing
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link onClick={() => setIsMenuOpen(false)}
                                                            to="/features/templates"
                                                            className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                        >
                                                           Templates
                                                        </Link>
                                                    </li>
                                                  
                                                </ul>
                                            </div>
                                        </div>
                                        <div className="platform-dev">
                                            <h3 className="px-4 py-2 my-4  bg-green-50 mr-4 items-center  flex gap-2  rounded-lg font-bold text-gray-600"> <Server className="w-4 h-4 text-green-500  rounded" /> Assistance</h3>
                                            <ul>
                                                <h4 className="font-bold text-gray-600 px-4 underline-offset-4 underline  mb-4">Support</h4>
                                                <li>
                                                    <Link onClick={() => setIsMenuOpen(false)}
                                                        to="/helpandsupport"
                                                        className="block hover:text-blue-600 rounded-md  hover:bg-blue-50 px-4 py-2 text-gray-600  "
                                                    >
                                                        Help & Support
                                                    </Link>
                                                </li>
                                               
                                            </ul>
                                        </div>
                                    </div>
                                )}
                            </Link>
                            <Link href="/pricing">
                                <Button variant="ghost" className={`w-full text-gray-600 hover:text-blue-600 hover:bg-none justify-start ${location === "/pricing"
                                    ? "text-blue-600 bg-blue-50"
                                    : ""
                                    }`}>Pricing</Button>
                            </Link>
                            <Link href="/about">
                                <Button variant="ghost" className={`w-full text-gray-600 hover:text-blue-600 hover:bg-blue-50 justify-start ${location === "/about"
                                    ? "text-blue-600 bg-blue-50"
                                    : ""
                                    }`}>About</Button>
                            </Link>
                            <Link href="/contact">
                                <Button variant="ghost" className={`w-full text-gray-600 justify-start hover:text-blue-600 hover:bg-none ${location === "/contact"
                                    ? "text-blue-600 bg-blue-50"
                                    : ""
                                    }`}>Contact</Button>
                            </Link>
                            <Link href="/faq">
                                <Button variant="ghost" className={`w-full text-gray-600 justify-start hover:text-blue-600 hover:bg-none ${location === "/faq"
                                    ? "text-blue-600 bg-blue-50"
                                    : ""
                                    }`}>FAQ</Button>
                            </Link>
                            <Link href="/login">
                                <Button className="w-full mt-4">Sign In</Button>
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </nav>
    )
}
