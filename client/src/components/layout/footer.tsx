import { Link } from "wouter";
import EmployeeQR from "../../images/shift-pro-QR.png";
import StationQR from "../../images/station-playstore-qr.png";
import AppstoreEmployeeQR from "../../images/Appstore-employee-QR.png";
import AppstoreStationQR from "../../images/Appstore-station-QR.png";
import brochure from "../../pdf/ShiftPro-Brochure.pdf";

export default function Footer() {
    return (
        <footer className="bg-slate-900  text-slate-300   border-t border-gray-200 dark:border-gray-800">
            <div className="container mx-auto px-4 pt-12">
                <div className="grid md:grid-cols-4 gap-8 ">
                    {/* Company */}
                    <div>
                        <span className="text-[30px] font-bold">
                            <span className="text-white">Shift</span>
                            <span className="text-blue-600 dark:text-blue-400">Pro</span>
                        </span>
                        <p className="text-sm text-slate-400 leading-relaxed  my-4">
                            The complete workforce management solution for Australian businesses.
                        </p>
                        <p className="text-sm text-slate-400 leading-relaxed ">
                            Built with compliance in mind.
                        </p>

                    </div>
                    {/* Product */}
                    <div>
                        <h4 className="text-white font-semibold  text-sm uppercase tracking-wider  mb-4">Product</h4>
                        <div className="space-y-2 text-sm">

                            {/* <Link href="/pricing" className="text-sm text-slate-400 leading-relaxed   hover:text-blue-600 block">
                            Pricing
                        </Link> */}
                            <Link href="/faq" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 block">
                                FAQ
                            </Link>
                            <a href={brochure} target="blank" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 block">Brochure</a>
                        </div>
                    </div>

                    {/* Company */}
                    <div>
                        <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider  ">Company</h4>
                        <div className="space-y-2 text-sm">
                            <Link href="/about" className="text-sm text-slate-400 leading-relaxed   hover:text-blue-600 block">
                                About Us
                            </Link>
                            <Link href="/contact" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 block">
                                Contact
                            </Link>
                        </div>
                    </div>

                    {/* Legal */}
                    <div>
                        <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider  ">Legal</h4>
                        <div className="space-y-2 text-sm">
                            <Link href="/privacy" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 block">
                                Privacy Policy
                            </Link>
                            <Link href="/terms" className="text-sm text-slate-400 leading-relaxed  hover:text-blue-600 block">
                                Terms of Service
                            </Link>
                        </div>
                    </div>
                </div>
                <div className="md:flex justify-between pb-8">
                    <div className="playstore">
                        <p className="text-sm text-slate-400 leading-relaxed mt-4">
                            Scan to install ShiftPro apps from Google Play
                        </p>

                        <div className="flex  gap-10 mt-4">

                            {/* Employee App */}
                            <div className="flex flex-col items-center">
                                <img
                                    src={EmployeeQR}
                                    alt="Employee App QR"
                                    className="h-20 w-20 object-contain"
                                />
                                <p className="text-sm mt-2 text-gray-700 font-medium">Employee App</p>
                            </div>

                            {/* Station App */}
                            <div className="flex flex-col items-center">
                                <img
                                    src={StationQR}
                                    alt="Station App QR"
                                    className="h-20 w-20 object-contain"
                                />
                                <p className="text-sm mt-2 text-gray-700 font-medium">Station App</p>
                            </div>

                        </div>
                    </div>
                    <div className="appstore md:pr-4">
                        <p className="text-sm text-slate-400 leading-relaxed mt-4">
                            Scan to install ShiftPro apps from Apple App Store
                        </p>

                        <div className="flex  gap-10 mt-4">

                            {/* Employee App */}
                            <div className="flex flex-col items-center">
                                <img
                                    src={AppstoreEmployeeQR}
                                    alt="Employee App QR"
                                    className="h-20 w-20 object-contain"
                                />
                                <p className="text-sm mt-2 text-gray-700 font-medium">Employee App</p>
                            </div>

                            {/* Station App */}
                            <div className="flex flex-col items-center">
                                <img
                                    src={AppstoreStationQR}
                                    alt="Station App QR"
                                    className="h-20 w-20 object-contain"
                                />
                                <p className="text-sm mt-2 text-gray-700 font-medium">Station App</p>
                            </div>

                        </div>

                    </div>
                </div>

                <div className="border-t border-slate-800 dark:border-gray-700 py-8">
                    <div className="text-center text-gray-600  text-sm">
                        <p>&copy; 2025 ShiftPro Pty Ltd. All rights reserved.</p>
                    </div>
                </div>
            </div>
        </footer>
    )
}
