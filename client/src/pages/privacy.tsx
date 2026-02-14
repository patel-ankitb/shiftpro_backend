import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowLeft, Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/ui/logo";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

export default function Privacy() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-white  ">
      {/* Header */}

      <Navbar />
      <div className="bg-blue-50  dark:mb-8">
        <div className="container mx-auto px-4 py-8">
          {/* <Link href="/">
          <Button variant="ghost" className="mb-8">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </Link> */}
        
          {/* Hero Section */}
          <div className="text-center mb-4">
            <h1 className="text-4xl font-bold text-gray-900  mb-4">
              Privacy <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Policy</span>
            </h1>
            <p className="text-lg text-gray-600  max-w-2xl mx-auto">
              Last updated: January 1, 2025
            </p>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 ">
        {/* Privacy Content */}
        <div className="max-w-4xl mx-auto">
          <Card className="mb-0 bg-white text-gray-600 border-0  shadow-none">
            <CardHeader>
              <CardTitle>1. Introduction</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray max-w-none">
              <p>
                ShiftPro Pty Ltd ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our workforce management platform.
              </p>
              <p>
                This policy applies to all users of ShiftPro, including business owners, managers, employees, and visitors to our website. By using our Service, you consent to the data practices described in this policy.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>2. Information We Collect</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <h4>Personal Information</h4>
              <p>We collect personal information that you voluntarily provide, including:</p>
              <ul>
                <li>Names, email addresses, and phone numbers</li>
                <li>Employment details (position, department, hourly rates)</li>
                <li>Bank account details for payroll purposes</li>
                <li>Tax file numbers and superannuation information</li>
                <li>Emergency contact information</li>
                <li>Availability preferences and scheduling data</li>
              </ul>

              <h4>Automatically Collected Information</h4>
              <p>We automatically collect certain information, including:</p>
              <ul>
                <li>Device information (IP address, browser type, operating system)</li>
                <li>Usage data (pages visited, features used, time spent)</li>
                <li>Location data (for time tracking and GPS verification)</li>
                <li>Log files and cookies for service improvement</li>
              </ul>

              <h4>Third-Party Information</h4>
              <p>We may receive information from:</p>
              <ul>
                <li>Payroll systems and HR platforms you integrate with</li>
                <li>Public databases for business verification</li>
                <li>Analytics providers and service partners</li>
              </ul>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>3. How We Use Your Information</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>We use your information to:</p>
              <ul>
                <li>Provide and maintain our workforce management services</li>
                <li>Process payroll and ensure compliance with employment laws</li>
                <li>Generate schedules and manage time tracking</li>
                <li>Send notifications about shifts, schedules, and important updates</li>
                <li>Provide customer support and technical assistance</li>
                <li>Improve our services and develop new features</li>
                <li>Comply with legal obligations and prevent fraud</li>
                <li>Send marketing communications (with your consent)</li>
              </ul>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>4. Information Sharing and Disclosure</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>We may share your information in the following circumstances:</p>

              <h4>With Your Consent</h4>
              <p>We share information when you explicitly consent, such as integrating with third-party payroll systems.</p>

              <h4>Service Providers</h4>
              <p>We work with trusted service providers who assist us in:</p>
              <ul>
                <li>Cloud hosting and data storage</li>
                <li>Payment processing</li>
                <li>Email and SMS communications</li>
                <li>Analytics and monitoring services</li>
              </ul>

              <h4>Legal Requirements</h4>
              <p>We may disclose information when required by law, such as:</p>
              <ul>
                <li>Responding to lawful requests from authorities</li>
                <li>Complying with tax and employment regulations</li>
                <li>Protecting our rights and preventing fraud</li>
                <li>Emergency situations involving safety risks</li>
              </ul>

              <h4>Business Transfers</h4>
              <p>Information may be transferred in connection with mergers, acquisitions, or sale of assets, with appropriate notice and protection measures.</p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>5. Data Security</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>We implement comprehensive security measures to protect your information:</p>
              <ul>
                <li><strong>Encryption:</strong> All data is encrypted in transit and at rest using industry-standard 256-bit SSL encryption</li>
                <li><strong>Access Controls:</strong> Strict access controls and multi-factor authentication for our systems</li>
                <li><strong>Regular Audits:</strong> Regular security audits and vulnerability assessments</li>
                <li><strong>Data Centers:</strong> Secure Australian data centers with physical security measures</li>
                <li><strong>Backup Systems:</strong> Regular encrypted backups with secure storage</li>
                <li><strong>Employee Training:</strong> Regular security training for all staff members</li>
              </ul>
              <p>
                While we implement strong security measures, no system is completely secure. We encourage you to use strong passwords and protect your account credentials.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>6. Data Retention</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>We retain your information for as long as necessary to:</p>
              <ul>
                <li>Provide our services and maintain your account</li>
                <li>Comply with legal obligations (e.g., payroll records for 7 years)</li>
                <li>Resolve disputes and enforce our agreements</li>
                <li>Improve our services and prevent fraud</li>
              </ul>
              <p>
                When you delete your account, we will delete your personal information within 30 days, except where we're legally required to retain certain records.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>7. Your Privacy Rights</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>Under Australian Privacy Law, you have the right to:</p>
              <ul>
                <li><strong>Access:</strong> Request a copy of the personal information we hold about you</li>
                <li><strong>Correction:</strong> Request correction of inaccurate or incomplete information</li>
                <li><strong>Deletion:</strong> Request deletion of your personal information (subject to legal requirements)</li>
                <li><strong>Portability:</strong> Request a copy of your data in a portable format</li>
                <li><strong>Objection:</strong> Object to certain uses of your information</li>
                <li><strong>Complaint:</strong> Lodge a complaint with the Office of the Australian Information Commissioner</li>
              </ul>
              <p>
                To exercise these rights, contact us at privacy@shiftpro.com.au. We'll respond within 30 days.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>8. Cookies and Tracking</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>We use cookies and similar technologies to:</p>
              <ul>
                <li>Remember your preferences and settings</li>
                <li>Authenticate your account and maintain sessions</li>
                <li>Analyze usage patterns and improve our services</li>
                <li>Provide personalized content and features</li>
              </ul>
              <p>
                You can control cookies through your browser settings. However, disabling cookies may affect some functionality of our Service.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>9. International Transfers</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                Your information is primarily stored and processed in Australia. If we transfer data internationally, we ensure appropriate safeguards are in place, including:
              </p>
              <ul>
                <li>Adequacy decisions by relevant authorities</li>
                <li>Standard contractual clauses</li>
                <li>Certification schemes and codes of conduct</li>
                <li>Your explicit consent when required</li>
              </ul>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>10. Children's Privacy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                Our Service is not intended for children under 13 years old. We do not knowingly collect personal information from children under 13. If we become aware that we have collected such information, we will delete it immediately.
              </p>
              <p>
                For employees under 18, we require appropriate parental consent and follow additional protections as required by law.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>11. Changes to This Policy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                We may update this Privacy Policy from time to time. We'll notify you of significant changes by:
              </p>
              <ul>
                <li>Email notification to your registered address</li>
                <li>Prominent notice on our website and in the Service</li>
                <li>In-app notifications for material changes</li>
              </ul>
              <p>
                Your continued use of the Service after changes take effect constitutes acceptance of the updated policy.
              </p>
            </CardContent>
          </Card>

          <Card className=" shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>12. Contact Us</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                If you have questions about this Privacy Policy or how we handle your information, contact us:
              </p>
              <ul>
                <li><strong>Privacy Officer:</strong> privacy@shiftpro.com.au</li>
                <li><strong>Phone:</strong> +61 420 861 876</li>
                <li><strong>Mail:</strong> Privacy Officer, ShiftPro Pty Ltd, 86, Torwood Avenue Treeby WA 6164</li>
              </ul>
              <p>
                If you're not satisfied with our response, you can contact the Office of the Australian Information Commissioner (OAIC) at oaic.gov.au.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      {/* Contact CTA */}
      <div className="text-center mt-12 bg-blue-50  py-12">
        <p className="text-4xl font-bold text-gray-900  mb-8">
          Have Questions About Our   <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Privacy Policy?</span>
        </p>
        <Link href="/contact">
          <Button>Contact Us</Button>
        </Link>
      </div>


      {/* Footer */}
      <Footer />
    </div>
  );
}