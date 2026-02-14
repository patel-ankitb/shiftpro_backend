import { storage } from '../storage.js';
import { PayrollCalculation } from './payroll-service.js';

export interface XeroEmployee {
  EmployeeID: string;
  FirstName: string;
  LastName: string;
  Email: string;
  EmployeeNumber: string;
  PayrollCalendarID: string;
  IsActive: boolean;
  StartDate: string;
  JobTitle: string;
  Classification: string;
  OrdinaryEarningsRateID: string;
  PayTemplate: {
    EarningsLines: Array<{
      EarningsRateID: string;
      RateType: string;
      CalculationType: string;
      Amount: number;
      NumberOfUnits: number;
    }>;
  };
}

export interface XeroPayItem {
  PayItemID: string;
  Name: string;
  Type: string;
  CategoryType: string;
  LiabilityAccountID: string;
  ExpenseAccountID: string;
}

export interface XeroPayRun {
  PayRunID: string;
  PayRunPeriodStartDate: string;
  PayRunPeriodEndDate: string;
  PayRunStatus: string;
  PaymentDate: string;
  PayslipMessage: string;
  PayRunType: string;
  CalendarID: string;
  PayRunPeriodStatus: string;
  PaySlips: XeroPaySlip[];
}

export interface XeroPaySlip {
  PaySlipID: string;
  EmployeeID: string;
  PayRunID: string;
  LastEdited: string;
  FirstName: string;
  LastName: string;
  EmployeeNumber: string;
  PayPeriodStartDate: string;
  PayPeriodEndDate: string;
  PaySlipStatus: string;
  EarningsLines: Array<{
    EarningsRateID: string;
    RateType: string;
    CalculationType: string;
    Amount: number;
    NumberOfUnits: number;
  }>;
  LeaveLines: Array<{
    LeaveTypeID: string;
    Description: string;
    NumberOfUnits: number;
    EntitlementFinalPayPayoutType: string;
  }>;
  DeductionLines: Array<{
    DeductionTypeID: string;
    CalculationType: string;
    Amount: number;
    NumberOfUnits: number;
    SubjectToTax: boolean;
    SubjectToSuper: boolean;
  }>;
  LeaveAccrualLines: Array<{
    LeaveTypeID: string;
    NumberOfUnits: number;
    AutoCalculate: boolean;
  }>;
  SuperannuationLines: Array<{
    SuperannuationID: string;
    ContributionType: string;
    CalculationType: string;
    MinimumMonthlyEarnings: number;
    ExpenseAccountCode: string;
    LiabilityAccountCode: string;
    PaymentDateForThisPeriod: string;
    PercentageOfGross: number;
    Amount: number;
  }>;
  TaxLines: Array<{
    TaxTypeID: string;
    Description: string;
    Amount: number;
    GlobalTaxTypeID: string;
    ManualTaxType: string;
  }>;
  Wages: number;
  Deductions: number;
  Tax: number;
  Super: number;
  NetPay: number;
}

export class XeroIntegrationService {
  private workplaceId: number;
  private baseUrl = 'https://api.xero.com/payroll.xro/1.0';
  
  constructor(workplaceId: number) {
    this.workplaceId = workplaceId;
  }

  async isEnabled(): Promise<boolean> {
    // Xero enabled setting is stored as system-wide setting (workplaceId = 0)
    const setting = await storage.getSetting(0, 'integrations', 'xeroEnabled');
    return setting?.settingValue === true;
  }

  async getAccessToken(): Promise<string | null> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'xeroAccessToken');
    return setting?.settingValue as string || null;
  }

  async getRefreshToken(): Promise<string | null> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'xeroRefreshToken');
    return setting?.settingValue as string || null;
  }

  async getTenantId(): Promise<string | null> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'xeroTenantId');
    return setting?.settingValue as string || null;
  }

  async getClientCredentials(): Promise<{ clientId: string; clientSecret: string } | null> {
    // Xero credentials are stored as system-wide settings (workplaceId = 0)
    const clientIdSetting = await storage.getSetting(0, 'integrations', 'xeroClientId');
    const clientSecretSetting = await storage.getSetting(0, 'integrations', 'xeroClientSecret');
    
    if (!clientIdSetting?.settingValue || !clientSecretSetting?.settingValue) {
      return null;
    }
    
    return {
      clientId: clientIdSetting.settingValue as string,
      clientSecret: clientSecretSetting.settingValue as string
    };
  }

  async refreshAccessToken(): Promise<string | null> {
    const refreshToken = await this.getRefreshToken();
    const credentials = await this.getClientCredentials();
    
    if (!refreshToken || !credentials) {
      throw new Error('Missing refresh token or client credentials');
    }

    const response = await fetch('https://identity.xero.com/connect/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to refresh token: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Update stored tokens
    await storage.createSetting(this.workplaceId, {
      category: 'integrations',
      settingKey: 'xeroAccessToken',
      settingValue: data.access_token,
      description: 'Xero access token for API authentication'
    });
    await storage.createSetting(this.workplaceId, {
      category: 'integrations',
      settingKey: 'xeroRefreshToken',
      settingValue: data.refresh_token,
      description: 'Xero refresh token for token renewal'
    });
    
    return data.access_token;
  }

  async makeApiRequest(endpoint: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', data?: any): Promise<any> {
    let accessToken = await this.getAccessToken();
    const tenantId = await this.getTenantId();
    
    if (!accessToken || !tenantId) {
      throw new Error('Missing access token or tenant ID');
    }

    const makeRequest = async (token: string) => {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Xero-tenant-id': tenantId,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: data ? JSON.stringify(data) : undefined
      });

      if (response.status === 401) {
        // Token expired, refresh and retry
        const newToken = await this.refreshAccessToken();
        if (newToken) {
          return makeRequest(newToken);
        }
        throw new Error('Unable to refresh access token');
      }

      if (!response.ok) {
        throw new Error(`Xero API error: ${response.status} ${response.statusText}`);
      }

      return response.json();
    };

    return makeRequest(accessToken);
  }

  async getEmployees(): Promise<XeroEmployee[]> {
    const response = await this.makeApiRequest('/Employees');
    return response.Employees || [];
  }

  async createEmployee(employee: any): Promise<XeroEmployee> {
    const xeroEmployee = {
      FirstName: employee.firstName,
      LastName: employee.lastName,
      Email: employee.email,
      EmployeeNumber: employee.id.toString(),
      IsActive: true,
      StartDate: employee.startDate || new Date().toISOString().split('T')[0],
      JobTitle: employee.jobTitle || 'Employee',
      Classification: employee.classification || 'Full Time'
    };

    const response = await this.makeApiRequest('/Employees', 'POST', { Employees: [xeroEmployee] });
    return response.Employees[0];
  }

  async syncEmployee(employee: any): Promise<void> {
    const xeroEmployees = await this.getEmployees();
    const existingEmployee = xeroEmployees.find(xe => xe.EmployeeNumber === employee.id.toString());

    if (!existingEmployee) {
      await this.createEmployee(employee);
    } else {
      // Update existing employee
      const updateData = {
        EmployeeID: existingEmployee.EmployeeID,
        FirstName: employee.firstName,
        LastName: employee.lastName,
        Email: employee.email,
        IsActive: true,
        JobTitle: employee.jobTitle || existingEmployee.JobTitle,
        Classification: employee.classification || existingEmployee.Classification
      };

      await this.makeApiRequest(`/Employees/${existingEmployee.EmployeeID}`, 'PUT', { Employees: [updateData] });
    }
  }

  async createPayRun(payrollCalculations: PayrollCalculation[]): Promise<XeroPayRun> {
    const payRunData = {
      PayRunPeriodStartDate: payrollCalculations[0].period.start.toISOString().split('T')[0],
      PayRunPeriodEndDate: payrollCalculations[0].period.end.toISOString().split('T')[0],
      PayRunStatus: 'Draft',
      PaymentDate: new Date().toISOString().split('T')[0],
      PayslipMessage: 'Generated by ShiftPro',
      PayRunType: 'Scheduled'
    };

    const response = await this.makeApiRequest('/PayRuns', 'POST', { PayRuns: [payRunData] });
    return response.PayRuns[0];
  }

  async createPaySlip(payRun: XeroPayRun, payrollCalculation: PayrollCalculation): Promise<XeroPaySlip> {
    const employee = await storage.getEmployee(payrollCalculation.employeeId);
    if (!employee) {
      throw new Error(`Employee not found: ${payrollCalculation.employeeId}`);
    }

    const paySlipData = {
      PayRunID: payRun.PayRunID,
      EmployeeID: payrollCalculation.employeeId.toString(),
      PayPeriodStartDate: payrollCalculation.period.start.toISOString().split('T')[0],
      PayPeriodEndDate: payrollCalculation.period.end.toISOString().split('T')[0],
      PaySlipStatus: 'Draft',
      EarningsLines: [
        {
          EarningsRateID: 'regular-rate', // This should be mapped to actual Xero earnings rate
          RateType: 'RatePerUnit',
          CalculationType: 'UseRate',
          Amount: payrollCalculation.totalPay,
          NumberOfUnits: payrollCalculation.regularHours + payrollCalculation.overtimeHours
        }
      ]
    };

    const response = await this.makeApiRequest('/PaySlips', 'POST', { PaySlips: [paySlipData] });
    return response.PaySlips[0];
  }

  async syncPayrollData(payrollCalculations: PayrollCalculation[]): Promise<void> {
    if (!await this.isEnabled()) {
      throw new Error('Xero integration is not enabled');
    }

    try {
      // Create pay run
      const payRun = await this.createPayRun(payrollCalculations);

      // Create pay slips for each employee
      for (const calculation of payrollCalculations) {
        await this.createPaySlip(payRun, calculation);
      }

      console.log(`Successfully synced ${payrollCalculations.length} payroll calculations to Xero`);
    } catch (error) {
      console.error('Error syncing payroll data to Xero:', error);
      throw error;
    }
  }

  async exportPayrollData(payrollCalculations: PayrollCalculation[]): Promise<string> {
    // Generate Xero-compatible CSV format
    const headers = [
      'Employee ID',
      'Employee Number',
      'First Name',
      'Last Name',
      'Pay Period Start',
      'Pay Period End',
      'Regular Hours',
      'Overtime Hours',
      'Penalty Hours (Saturday)',
      'Penalty Hours (Sunday)',
      'Penalty Hours (Public Holiday)',
      'Casual Loading',
      'Total Pay',
      'Pay Type'
    ];

    const rows = await Promise.all(
      payrollCalculations.map(async (calc) => {
        const employee = await storage.getEmployee(calc.employeeId);
        return [
          calc.employeeId,
          employee?.employeeNumber || '',
          employee?.firstName || '',
          employee?.lastName || '',
          calc.period.start.toISOString().split('T')[0],
          calc.period.end.toISOString().split('T')[0],
          calc.regularHours.toString(),
          calc.overtimeHours.toString(),
          calc.penaltyHours.saturday.toString(),
          calc.penaltyHours.sunday.toString(),
          calc.penaltyHours.publicHoliday.toString(),
          calc.casualLoading.toString(),
          calc.totalPay.toFixed(2),
          employee?.employmentType || 'Full Time'
        ];
      })
    );

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  async getAuthUrl(): Promise<string> {
    const credentials = await this.getClientCredentials();
    // Xero redirect URI is stored as system-wide setting (workplaceId = 0)
    const redirectUri = await storage.getSetting(0, 'integrations', 'xeroRedirectUri');
    
    if (!credentials || !redirectUri?.settingValue) {
      throw new Error('Missing client credentials or redirect URI');
    }

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: credentials.clientId,
      redirect_uri: redirectUri.settingValue as string,
      scope: 'payroll.employees payroll.payruns payroll.payslip payroll.settings',
      state: `workplace_${this.workplaceId}`
    });

    return `https://login.xero.com/identity/connect/authorize?${params.toString()}`;
  }

  async handleAuthCallback(code: string): Promise<void> {
    const credentials = await this.getClientCredentials();
    // Xero redirect URI is stored as system-wide setting (workplaceId = 0)
    const redirectUri = await storage.getSetting(0, 'integrations', 'xeroRedirectUri');
    
    if (!credentials || !redirectUri?.settingValue) {
      throw new Error('Missing client credentials or redirect URI');
    }

    const response = await fetch('https://identity.xero.com/connect/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri.settingValue as string
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to exchange code for tokens: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('Xero token response:', data);
    
    // Store tokens (workplace-specific for each organization)
    if (data.access_token) {
      await storage.createSetting(this.workplaceId, {
        category: 'integrations',
        settingKey: 'xeroAccessToken',
        settingValue: data.access_token,
        description: 'Xero access token for API authentication'
      });
      console.log('Stored access token for workplace:', this.workplaceId);
    }
    
    if (data.refresh_token) {
      await storage.createSetting(this.workplaceId, {
        category: 'integrations',
        settingKey: 'xeroRefreshToken',
        settingValue: data.refresh_token,
        description: 'Xero refresh token for token renewal'
      });
      console.log('Stored refresh token for workplace:', this.workplaceId);
    }
    
    // For Xero, we need to get the tenant ID from a separate API call after getting the tokens
    if (data.access_token) {
      try {
        const tenantResponse = await fetch('https://api.xero.com/connections', {
          headers: {
            'Authorization': `Bearer ${data.access_token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (tenantResponse.ok) {
          const tenants = await tenantResponse.json();
          console.log('Xero tenants response:', tenants);
          
          if (tenants && tenants.length > 0) {
            const tenantId = tenants[0].tenantId;
            await storage.createSetting(this.workplaceId, {
              category: 'integrations',
              settingKey: 'xeroTenantId',
              settingValue: tenantId,
              description: 'Xero tenant ID for API requests'
            });
            console.log('Stored tenant ID for workplace:', this.workplaceId, tenantId);
          }
        }
      } catch (error) {
        console.error('Failed to get Xero tenant ID:', error);
      }
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.getEmployees();
      return true;
    } catch (error) {
      console.error('Xero connection test failed:', error);
      return false;
    }
  }
}