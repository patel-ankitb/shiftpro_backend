# ShiftPro - Workforce Scheduling SaaS

### Overview
ShiftPro is a comprehensive SaaS platform designed to streamline workforce scheduling and payroll management for Australian businesses. It offers multi-tenant workplace management, robust role-based access control, intuitive employee scheduling with drag-and-drop, time tracking, payroll management, and leave request handling. The platform aims to enhance efficiency and provide advanced capabilities for managing employees.

### User Preferences
- User requested practical, easy-to-use scheduling features
- Prefers minimal complexity with maximum efficiency
- Wants copy/paste functionality for recurring schedules
- Values time-saving bulk operations

### System Architecture
The platform is built with a **React (TypeScript, Tailwind CSS, Radix UI) frontend** and an **Express.js (TypeScript) backend**. **PostgreSQL** is used as the database, managed with **Drizzle ORM**. **Zod** handles schema validation, and **TanStack Query** manages server state. Authentication supports both local credentials and Google OAuth.

Key architectural decisions include:
- **Multi-tenancy:** Core design supports separate workspaces for different businesses.
- **Role-Based Access Control (RBAC):** Granular permissions for `super_admin`, `workspace_admin`, `manager`, and `employee` roles.
- **Modular Services:** Separation of concerns with dedicated services for workplace setup, payroll calculations, and billing.
- **Automated Configuration:** Startup scripts for services like Chargebee to automatically detect and create missing components (e.g., product families, pricing plans).
- **Comprehensive Payroll System:** Supports multiple pay rate types (Hourly, Day, Annual Salary) and an advanced exception system based on time, location, department, and age. Includes detailed pay slip generation and multi-format exports (CSV, Excel, PDF, Xero, MYOB, ABA, STP).
- **Bulk Operations:** Implemented for efficient scheduling, allowing copying previous weeks, forwarding schedules, and bulk creation/update/deletion of shifts.
- **Robust Error Handling:** Emphasizes proper error handling and validation across all operations, especially for critical features like signup, billing, and payroll.
- **System Settings Storage:** Utilizes a dedicated "system workplace" (ID: 0) for storing global application settings like integration credentials.

### External Dependencies
- **Chargebee:** Fully integrated with API v2.0 for subscription billing, automatic plan management, and webhook processing. Supports multi-tier pricing (Free, Starter, Business, Enterprise) with proper trial period handling and AUD currency.
- **Nodemailer (SMTP):** Used for sending transactional emails (e.g., shift reminders, schedule notifications).
- **Xero / MYOB:** Integration points for payroll export.
- **Google OAuth:** Optional third-party authentication provider.

### Recent Changes
- **2025-10-28:** Created new ShiftPro Employee Mobile App (React Native/Expo)
  - Built standalone React Native mobile application in `employee-mobile-app/` directory
  - Implemented comprehensive employee-focused features for iOS and Android
  - **Schedule Screen:** Calendar view showing assigned shifts with date selection
  - **Time Entries Screen:** History of clock-in/out times with total hours calculation
  - **Leave Management Screen:** Apply for leave requests and track approval status
  - **Profile Screen:** View employee details, leave balances, and account information
  - Role-based UI indicators for managers and workspace admins
  - Full integration with existing backend APIs (authentication, shifts, time entries, leave)
  - Secure authentication using session cookies and encrypted local storage
  - Pull-to-refresh functionality on all data screens
  - Responsive UI with proper loading states and error handling
  - Real-time data synchronization with backend
  - Support for different employment types and leave types
  - Detailed setup documentation in SETUP.md with troubleshooting guide
  
- **2025-08-27:** Enhanced timesheet UI with hover-based manual time entry creation
  - Added hover functionality for empty cells (no scheduled shifts) to allow manual time entry creation  
  - Enhanced click-to-add functionality for scheduled shifts with duplicate prevention
  - Improved user experience with visual hover indicators showing "Click to add time entry"
  - Fixed time entry creation to use default 9 AM - 5 PM schedule with 30-minute break for manual entries
  - Added comprehensive logging for debugging time entry creation events
  - Resolved React component prop passing and TypeScript interface issues

- **2025-08-26:** Successfully implemented "Employee can view other employee scheduled shift time" workplace privacy setting
  - Added new workplace setting in admin panel under "Employee Schedule Privacy" section
  - Created backend API filtering logic to control employee shift visibility based on setting
  - Fixed employee authentication flow for schedule API endpoints using proper user-id headers
  - When enabled: employees can see all workplace shifts in calendar view (for collaboration)
  - When disabled: employees only see their own assigned shifts (for privacy)
  - Setting provides immediate effect when toggled by workspace administrators
  - Implemented with proper role-based access controls and comprehensive error handling

- **2025-08-13:** Fixed critical Station App biometric setup crashes and infinite loading
  - Resolved employee authentication API structure issues causing GET /api/employees/undefined errors
  - Created missing backend endpoints: /api/station/employee-auth, /api/station/setup/pin, /fingerprint, /faceid
  - Updated ApiService to use correct POST endpoints instead of non-existent PATCH routes
  - Added comprehensive error handling and timeout protection (30s) in BiometricSetupComponent
  - Enhanced logging throughout biometric authentication flow for better debugging
  - Fixed data validation to ensure employee IDs are properly passed between components
  - Addressed continuous loading issue by improving error recovery and user feedback

- **2025-08-12:** Completely resolved Station App biometric authentication issues
  - Added missing backend API endpoints `/api/station/auth/fingerprint` and `/api/station/auth/face-id` 
  - Fixed BiometricAuthComponent TypeScript imports and deprecated methods (substr → substring, Buffer → btoa)
  - Integrated BiometricAuthComponent as proper modal in EmployeeClockScreen with correct props
  - Updated authentication flow to use ApiService methods instead of direct fetch calls
  - Fixed employee login response handling to properly extract employee data structure
  - Enhanced biometric authentication buttons to actually trigger device authentication prompts
  - Fixed performClockAction to use ApiService endpoints for time tracking operations
  - Resolved all TypeScript compilation errors and API integration issues

- **2025-08-12:** Fixed Station App critical issues for mobile deployment
  - Added proper settings modal with station deactivation functionality
  - Integrated BiometricAuthComponent for functional fingerprint and Face ID authentication
  - Fixed employee login flow to properly handle authentication response structure
  - Implemented biometric authentication button functionality with device permission requests
  - Added settings button functionality to show station configuration options instead of direct navigation
  - Fixed the flow where employee login appears after authentication failures for proper setup guidance
  - Updated authentication methods to use existing components for consistency
  - Added proper error handling for biometric hardware support and enrollment checks

- **2025-08-12:** Redesigned EmployeeClockScreen with ADP-style interface
  - Built comprehensive time/date display with real-time updates
  - Added Clock In, Clock Out, Break In, Break Out action buttons
  - Implemented authentication modal with PIN, fingerprint, and Face ID options
  - Created employee credential login flow for authentication setup
  - Added fallback flow when employees haven't set up authentication methods
  - Designed setup process for PIN, fingerprint, and Face ID authentication
  - Updated API endpoints to use correct port (3000) for backend communication
  - Changed admin login from email to username field authentication

- **2025-08-11:** Created dedicated Station App for mobile time tracking
  - Built complete React Native/Expo mobile application in `station-app/` directory
  - Implemented PIN, fingerprint, and Face ID authentication methods
  - Created station activation flow for admin/manager setup
  - Added employee clock in/out and break management functionality
  - Built employee self-service authentication setup screens
  - Added comprehensive API endpoints for station operations
  - Station app designed for tablet/mobile deployment in workplaces
  - Supports offline-capable authentication and time tracking
  
- **2025-08-11:** Fixed application startup and workflow configuration
  - Resolved workflow timeout issues caused by attempting to run both web app and mobile app simultaneously
  - Confirmed web application is running correctly with all services initialized
  - SMTP email service configured and working
  - Chargebee integration fully operational
  - Database connections and all API endpoints functioning properly
  - Mobile app component separated from main workflow (should be run independently)
  
- **2025-08-06:** Completed full Chargebee integration cleanup and reconfiguration using API v2.0
  - Implemented comprehensive cleanup system for removing old plans, customers, and pricing
  - Reconfigured all subscription plans with proper API v2.0 compatibility
  - Fixed Free plan configuration to work without trial periods
  - Established robust error handling for plan creation and subscription management
  - Successfully tested subscription creation across all plan tiers
  - All Chargebee operations now use API version 2.0 with proper headers and endpoints