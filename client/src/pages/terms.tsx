import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { useState } from "react";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

export default function Terms() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-white dark:from-gray-900  ">
      {/* Header */}
      <Navbar />
      <div className="bg-blue-50 ">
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
              Terms of <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Service</span>
            </h1>
            <p className="text-lg text-gray-600  max-w-2xl mx-auto">
              Last updated: January 1, 2025
            </p>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-8">
        {/* Terms Content */}
        <div className="max-w-4xl mx-auto">
          <Card className="shadow-none  bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>1. Acceptance of Terms</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                By accessing and using ShiftPro ("the Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
              </p>
              <p>
                These Terms of Service ("Terms") govern your use of our workforce management platform operated by ShiftPro Pty Ltd ("us", "we", or "our").
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>2. Description of Service</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                ShiftPro provides a cloud-based workforce management platform that includes:
              </p>
              <ul>
                <li>Employee scheduling and rostering tools</li>
                <li>Time tracking and attendance management</li>
                <li>Payroll calculation and compliance tools</li>
                <li>Reporting and analytics features</li>
                <li>Mobile applications for employees and managers</li>
              </ul>
              <p>
                The Service is designed to help Australian businesses manage their workforce in compliance with local employment laws and regulations.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>3. User Accounts</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                To use the Service, you must create an account. You agree to:
              </p>
              <ul>
                <li>Provide accurate and complete information when creating your account</li>
                <li>Maintain the security of your account credentials</li>
                <li>Promptly notify us of any unauthorized use of your account</li>
                <li>Be responsible for all activities that occur under your account</li>
              </ul>
              <p>
                You may not create accounts for others without proper authorization, and you may not use the Service for any illegal or unauthorized purpose.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>4. Acceptable Use</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                You agree not to use the Service to:
              </p>
              <ul>
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe on the rights of others</li>
                <li>Transmit harmful, offensive, or inappropriate content</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>Interfere with or disrupt the Service</li>
                <li>Use the Service for any competitive analysis or benchmarking</li>
              </ul>
              <p>
                We reserve the right to suspend or terminate accounts that violate these terms.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>5. Payment Terms</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                Paid plans are billed in advance on a monthly or annual basis. By providing payment information, you agree to:
              </p>
              <ul>
                <li>Pay all fees associated with your chosen plan</li>
                <li>Provide current, complete, and accurate billing information</li>
                <li>Promptly update your payment information if it changes</li>
                <li>Pay any applicable taxes</li>
              </ul>
              <p>
                We may change our pricing with 30 days' notice. If you don't accept the new pricing, you may cancel your subscription before the changes take effect.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>6. Data and Privacy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                Your privacy is important to us. Our Privacy Policy explains how we collect, use, and protect your information. By using the Service, you agree to our Privacy Policy.
              </p>
              <p>
                You retain ownership of your data. We may use your data only to provide the Service and as described in our Privacy Policy. You're responsible for the accuracy and legality of the data you provide.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>7. Intellectual Property</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                The Service and its original content, features, and functionality are owned by ShiftPro Pty Ltd and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws.
              </p>
              <p>
                You may not modify, reproduce, distribute, create derivative works from, or publicly display any part of the Service without our prior written consent.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>8. Termination</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                You may terminate your account at any time by contacting us or using the cancellation features in your account dashboard.
              </p>
              <p>
                We may terminate or suspend your account if you violate these Terms or for other reasons we deem necessary to protect our business or other users.
              </p>
              <p>
                Upon termination, your right to use the Service will cease, and we may delete your data after a reasonable period unless legally required to retain it.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>9. Disclaimers and Limitations</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                The Service is provided "as is" without warranties of any kind. We don't guarantee that the Service will be uninterrupted, error-free, or completely secure.
              </p>
              <p>
                To the fullest extent permitted by law, we disclaim all warranties and limit our liability for any damages arising from your use of the Service.
              </p>
              <p>
                Our total liability to you for any claim will not exceed the amount you paid us in the 12 months preceding the claim.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>10. Australian Consumer Law</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                Nothing in these Terms excludes, restricts, or modifies any consumer guarantees, warranties, or other rights that you may have under the Australian Consumer Law or other applicable laws that cannot be excluded.
              </p>
              <p>
                Where we're permitted to limit our liability, our liability is limited to re-supplying the Service or paying the cost of re-supply.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>11. Governing Law</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                These Terms are governed by the laws of New South Wales, Australia. Any disputes will be resolved in the courts of New South Wales.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>12. Changes to Terms</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                We may update these Terms from time to time. We'll notify you of significant changes by email or through the Service. Your continued use of the Service after changes take effect constitutes acceptance of the new Terms.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-none bg-white text-gray-600 border-0">
            <CardHeader>
              <CardTitle>13. Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-gray  max-w-none">
              <p>
                If you have questions about these Terms, please contact us:
              </p>
              <ul>
                <li>Email: legal@shiftpro.com.au</li>
                <li>Phone: +61 420 861 876</li>
                <li>Address: 86, Torwood Avenue Treeby WA 6164</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
      {/* Contact CTA */}
      <div className="text-center mt-12 bg-blue-50  py-12">
        <p className="text-4xl font-bold text-gray-900  mb-8">
          Have Questions About Our <span className="bg-[linear-gradient(135deg,#0050B3_0%,#0066E6_50%,#0099FF_100%)] bg-clip-text text-transparent">Terms Of Service?</span>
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