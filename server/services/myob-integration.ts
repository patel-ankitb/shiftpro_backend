import { storage } from '../storage.js';
import { PayrollCalculation } from './payroll-service.js';

export interface MyobEmployee {
  UID: string;
  FirstName: string;
  LastName: string;
  DisplayID: string;
  IsActive: boolean;
  IsIndividual: boolean;
  Email: string;
  Phone: string;
  PayrollDetails: {
    PaySlipDelivery: string;
    PaySlipEmail: string;
    PayBasis: string;
    PayFrequency: string;
    StartDate: string;
    TimesheetOptions: {
      EntitlementCategories: Array<{
        UID: string;
        Name: string;
        Type: string;
        CarriedEntitlements: number;
        YearToDateEntitlements: number;
        AccrualPeriod: string;
        AccrualAmount: number;
        MaximumCarriedEntitlements: number;
      }>;
      PayrollCategories: Array<{
        UID: string;
        Name: string;
        Type: string;
        WageType: string;
        Rate: number;
        FixedHourlyRate: number;
        RegularRate: number;
        OvertimeRate: number;
        IsCalculated: boolean;
        Multiplier: number;
        AutoAdjustBase: boolean;
        StoreEntitlementHours: boolean;
        EntitlementCategory: {
          UID: string;
          Name: string;
        };
      }>;
    };
    Tax: {
      TaxTableRevision: string;
      TaxCode: string;
      TaxFreeThreshold: boolean;
      TotalRebatesPerYear: number;
      ExtrasForTaxCalculation: number;
      IsResident: boolean;
      WithholdingVariationRate: number;
      IsEligibleForTaxOffsetSeniorAustralian: boolean;
      IsEligibleForTaxOffsetPensioner: boolean;
      IsEligibleForTaxOffsetZoneA: boolean;
      IsEligibleForTaxOffsetZoneB: boolean;
      IsEligibleForTaxOffsetInvalid: boolean;
      IsEligibleForTaxOffsetSpouse: boolean;
      IsEligibleForTaxOffsetMaintainInvalidRelative: boolean;
      IsEligibleForTaxOffsetParent: boolean;
      IsEligibleForTaxOffsetHousekeeper: boolean;
      NumberOfDependants: number;
      AnnualSalary: number;
      PayPeriodHours: number;
      PayPeriodSalary: number;
      HourlyRate: number;
    };
    Wage: {
      AnnualSalary: number;
      PayPeriodHours: number;
      PayPeriodSalary: number;
      HourlyRate: number;
    };
    Superannuation: Array<{
      SuperannuationFund: {
        UID: string;
        Name: string;
        Type: string;
        EmployerMemberNumber: string;
        PhoneNumber: string;
        WebSite: string;
        SuperannuationProductNumber: string;
        SuperannuationProductName: string;
        ContactDetails: {
          Email: string;
          Phone: string;
          Fax: string;
          Website: string;
          Address: {
            Line1: string;
            Line2: string;
            Line3: string;
            Line4: string;
            City: string;
            State: string;
            PostCode: string;
            Country: string;
          };
        };
      };
      EmployeeContributionPercent: number;
      EmployeeContributionAmount: number;
      EmployerContributionPercent: number;
      EmployerContributionAmount: number;
      MemberNumber: string;
      ContributionBasis: string;
      MinimumMonthlyWage: number;
      MaximumContributionBase: number;
      Exclusion: string;
      Calculation: string;
      Category: {
        UID: string;
        Name: string;
        Type: string;
        WageType: string;
        Rate: number;
        FixedHourlyRate: number;
        RegularRate: number;
        OvertimeRate: number;
        IsCalculated: boolean;
        Multiplier: number;
        AutoAdjustBase: boolean;
        StoreEntitlementHours: boolean;
        EntitlementCategory: {
          UID: string;
          Name: string;
        };
      };
    }>;
  };
}

export interface MyobPayrollCategory {
  UID: string;
  Name: string;
  Type: string;
  WageType: string;
  Rate: number;
  FixedHourlyRate: number;
  RegularRate: number;
  OvertimeRate: number;
  IsCalculated: boolean;
  Multiplier: number;
  AutoAdjustBase: boolean;
  StoreEntitlementHours: boolean;
  EntitlementCategory: {
    UID: string;
    Name: string;
  };
}

export interface MyobTimesheet {
  UID: string;
  Employee: {
    UID: string;
    Name: string;
    DisplayID: string;
  };
  StartDate: string;
  EndDate: string;
  Lines: Array<{
    Date: string;
    PayrollCategory: {
      UID: string;
      Name: string;
      Type: string;
    };
    Hours: number;
    Rate: number;
    Amount: number;
    Job: {
      UID: string;
      Number: string;
      Name: string;
    };
  }>;
}

export interface MyobPayRun {
  UID: string;
  Name: string;
  StartDate: string;
  EndDate: string;
  PaymentDate: string;
  PayPeriodStart: string;
  PayPeriodEnd: string;
  IsRecorded: boolean;
  PaySlips: Array<{
    UID: string;
    Employee: {
      UID: string;
      Name: string;
      DisplayID: string;
    };
    PayPeriodStart: string;
    PayPeriodEnd: string;
    PaymentDate: string;
    Status: string;
    Lines: Array<{
      PayrollCategory: {
        UID: string;
        Name: string;
        Type: string;
      };
      Hours: number;
      Rate: number;
      Amount: number;
      YearToDateAmount: number;
      IsCalculated: boolean;
      Job: {
        UID: string;
        Number: string;
        Name: string;
      };
    }>;
    TotalGross: number;
    TotalNet: number;
    TotalTax: number;
    TotalDeductions: number;
    TotalExpenses: number;
    TotalSuper: number;
  }>;
}

export class MyobIntegrationService {
  private workplaceId: number;
  private baseUrl = 'https://api.myob.com/accountright';
  
  constructor(workplaceId: number) {
    this.workplaceId = workplaceId;
  }

  async isEnabled(): Promise<boolean> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'myob_enabled');
    return setting?.settingValue === true;
  }

  async getAccessToken(): Promise<string | null> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'myob_access_token');
    return setting?.settingValue as string || null;
  }

  async getRefreshToken(): Promise<string | null> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'myob_refresh_token');
    return setting?.settingValue as string || null;
  }

  async getCompanyFileId(): Promise<string | null> {
    const setting = await storage.getSetting(this.workplaceId, 'integrations', 'myob_company_file_id');
    return setting?.settingValue as string || null;
  }

  async getClientCredentials(): Promise<{ clientId: string; clientSecret: string } | null> {
    const clientIdSetting = await storage.getSetting(this.workplaceId, 'integrations', 'myob_client_id');
    const clientSecretSetting = await storage.getSetting(this.workplaceId, 'integrations', 'myob_client_secret');
    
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

    const response = await fetch('https://secure.myob.com/oauth2/v1/authorize', {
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
    await storage.updateSetting(this.workplaceId, 'integrations', 'myob_access_token', data.access_token);
    await storage.updateSetting(this.workplaceId, 'integrations', 'myob_refresh_token', data.refresh_token);
    
    return data.access_token;
  }

  async makeApiRequest(endpoint: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', data?: any): Promise<any> {
    let accessToken = await this.getAccessToken();
    const companyFileId = await this.getCompanyFileId();
    
    if (!accessToken || !companyFileId) {
      throw new Error('Missing access token or company file ID');
    }

    const makeRequest = async (token: string) => {
      const response = await fetch(`${this.baseUrl}/${companyFileId}${endpoint}`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'x-myobapi-version': 'v2'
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
        throw new Error(`MYOB API error: ${response.status} ${response.statusText}`);
      }

      return response.json();
    };

    return makeRequest(accessToken);
  }

  async getEmployees(): Promise<MyobEmployee[]> {
    const response = await this.makeApiRequest('/Contact/Employee');
    return response.Items || [];
  }

  async createEmployee(employee: any): Promise<MyobEmployee> {
    const myobEmployee = {
      FirstName: employee.firstName,
      LastName: employee.lastName,
      DisplayID: employee.id.toString(),
      IsActive: true,
      IsIndividual: true,
      Email: employee.email,
      Phone: employee.phone || '',
      PayrollDetails: {
        PaySlipDelivery: 'ToBePrinted',
        PaySlipEmail: employee.email,
        PayBasis: 'Hourly',
        PayFrequency: 'Weekly',
        StartDate: employee.startDate || new Date().toISOString().split('T')[0],
        Tax: {
          TaxTableRevision: '2023-07-01',
          TaxCode: 'TFN',
          TaxFreeThreshold: true,
          TotalRebatesPerYear: 0,
          ExtrasForTaxCalculation: 0,
          IsResident: true,
          WithholdingVariationRate: 0,
          IsEligibleForTaxOffsetSeniorAustralian: false,
          IsEligibleForTaxOffsetPensioner: false,
          IsEligibleForTaxOffsetZoneA: false,
          IsEligibleForTaxOffsetZoneB: false,
          IsEligibleForTaxOffsetInvalid: false,
          IsEligibleForTaxOffsetSpouse: false,
          IsEligibleForTaxOffsetMaintainInvalidRelative: false,
          IsEligibleForTaxOffsetParent: false,
          IsEligibleForTaxOffsetHousekeeper: false,
          NumberOfDependants: 0,
          AnnualSalary: employee.hourlyRate * 38 * 52 || 0,
          PayPeriodHours: 38,
          PayPeriodSalary: employee.hourlyRate * 38 || 0,
          HourlyRate: employee.hourlyRate || 0
        },
        Wage: {
          AnnualSalary: employee.hourlyRate * 38 * 52 || 0,
          PayPeriodHours: 38,
          PayPeriodSalary: employee.hourlyRate * 38 || 0,
          HourlyRate: employee.hourlyRate || 0
        }
      }
    };

    const response = await this.makeApiRequest('/Contact/Employee', 'POST', myobEmployee);
    return response;
  }

  async syncEmployee(employee: any): Promise<void> {
    const myobEmployees = await this.getEmployees();
    const existingEmployee = myobEmployees.find(me => me.DisplayID === employee.id.toString());

    if (!existingEmployee) {
      await this.createEmployee(employee);
    } else {
      // Update existing employee
      const updateData = {
        ...existingEmployee,
        FirstName: employee.firstName,
        LastName: employee.lastName,
        Email: employee.email,
        IsActive: true,
        PayrollDetails: {
          ...existingEmployee.PayrollDetails,
          PaySlipEmail: employee.email,
          Wage: {
            ...existingEmployee.PayrollDetails.Wage,
            HourlyRate: employee.hourlyRate || existingEmployee.PayrollDetails.Wage.HourlyRate
          }
        }
      };

      await this.makeApiRequest(`/Contact/Employee/${existingEmployee.UID}`, 'PUT', updateData);
    }
  }

  async createTimesheet(employeeId: number, payrollCalculation: PayrollCalculation): Promise<MyobTimesheet> {
    const employee = await storage.getEmployee(employeeId);
    if (!employee) {
      throw new Error(`Employee not found: ${employeeId}`);
    }

    const myobEmployees = await this.getEmployees();
    const myobEmployee = myobEmployees.find(me => me.DisplayID === employeeId.toString());
    
    if (!myobEmployee) {
      throw new Error(`MYOB employee not found: ${employeeId}`);
    }

    const timesheetData = {
      Employee: {
        UID: myobEmployee.UID
      },
      StartDate: payrollCalculation.period.start.toISOString().split('T')[0],
      EndDate: payrollCalculation.period.end.toISOString().split('T')[0],
      Lines: payrollCalculation.breakdown.map(breakdown => ({
        Date: breakdown.date.toISOString().split('T')[0],
        PayrollCategory: {
          UID: 'regular-hours-category-uid', // This should be mapped to actual MYOB category
          Name: breakdown.type === 'regular' ? 'Regular Hours' : 'Overtime Hours',
          Type: 'Wage'
        },
        Hours: breakdown.hours,
        Rate: breakdown.rate,
        Amount: breakdown.amount
      }))
    };

    const response = await this.makeApiRequest('/Payroll/Timesheet', 'POST', timesheetData);
    return response;
  }

  async createPayRun(payrollCalculations: PayrollCalculation[]): Promise<MyobPayRun> {
    const payRunData = {
      Name: `Pay Run ${payrollCalculations[0].period.start.toISOString().split('T')[0]}`,
      StartDate: payrollCalculations[0].period.start.toISOString().split('T')[0],
      EndDate: payrollCalculations[0].period.end.toISOString().split('T')[0],
      PaymentDate: new Date().toISOString().split('T')[0],
      PayPeriodStart: payrollCalculations[0].period.start.toISOString().split('T')[0],
      PayPeriodEnd: payrollCalculations[0].period.end.toISOString().split('T')[0],
      IsRecorded: false
    };

    const response = await this.makeApiRequest('/Payroll/PayRun', 'POST', payRunData);
    return response;
  }

  async syncPayrollData(payrollCalculations: PayrollCalculation[]): Promise<void> {
    if (!await this.isEnabled()) {
      throw new Error('MYOB integration is not enabled');
    }

    try {
      // Create timesheets for each employee
      for (const calculation of payrollCalculations) {
        await this.createTimesheet(calculation.employeeId, calculation);
      }

      // Create pay run
      const payRun = await this.createPayRun(payrollCalculations);

      console.log(`Successfully synced ${payrollCalculations.length} payroll calculations to MYOB`);
    } catch (error) {
      console.error('Error syncing payroll data to MYOB:', error);
      throw error;
    }
  }

  async exportPayrollData(payrollCalculations: PayrollCalculation[]): Promise<string> {
    // Generate MYOB-compatible CSV format
    const headers = [
      'Employee ID',
      'Employee Name',
      'Pay Period Start',
      'Pay Period End',
      'Pay Category',
      'Hours',
      'Rate',
      'Amount',
      'Employment Type',
      'Regular Hours',
      'Overtime Hours',
      'Penalty Hours',
      'Casual Loading',
      'Total Pay'
    ];

    const rows: string[][] = [];
    
    for (const calc of payrollCalculations) {
      const employee = await storage.getEmployee(calc.employeeId);
      const employeeName = employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown';
      
      // Add breakdown rows
      for (const breakdown of calc.breakdown) {
        rows.push([
          calc.employeeId.toString(),
          employeeName,
          calc.period.start.toISOString().split('T')[0],
          calc.period.end.toISOString().split('T')[0],
          breakdown.type === 'regular' ? 'Regular Hours' : 'Overtime Hours',
          breakdown.hours.toString(),
          breakdown.rate.toString(),
          breakdown.amount.toFixed(2),
          employee?.employmentType || 'Full Time',
          breakdown.type === 'regular' ? breakdown.hours.toString() : '0',
          breakdown.type !== 'regular' ? breakdown.hours.toString() : '0',
          breakdown.type === 'penalty' ? breakdown.hours.toString() : '0',
          calc.casualLoading.toString(),
          calc.totalPay.toFixed(2)
        ]);
      }
    }

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  async getCompanyFiles(): Promise<any[]> {
    const accessToken = await this.getAccessToken();
    if (!accessToken) {
      throw new Error('Missing access token');
    }

    const response = await fetch(`${this.baseUrl}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
        'x-myobapi-version': 'v2'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to get company files: ${response.statusText}`);
    }

    const data = await response.json();
    return data.Items || [];
  }

  async getAuthUrl(): Promise<string> {
    const credentials = await this.getClientCredentials();
    const redirectUri = await storage.getSetting(this.workplaceId, 'integrations', 'myob_redirect_uri');
    
    if (!credentials || !redirectUri?.settingValue) {
      throw new Error('Missing client credentials or redirect URI');
    }

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: credentials.clientId,
      redirect_uri: redirectUri.settingValue as string,
      scope: 'CompanyFile',
      state: `workplace_${this.workplaceId}`
    });

    return `https://secure.myob.com/oauth2/account/authorize?${params.toString()}`;
  }

  async handleAuthCallback(code: string): Promise<void> {
    const credentials = await this.getClientCredentials();
    const redirectUri = await storage.getSetting(this.workplaceId, 'integrations', 'myob_redirect_uri');
    
    if (!credentials || !redirectUri?.settingValue) {
      throw new Error('Missing client credentials or redirect URI');
    }

    const response = await fetch('https://secure.myob.com/oauth2/v1/authorize', {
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
    
    // Store tokens
    await storage.updateSetting(this.workplaceId, 'integrations', 'myob_access_token', data.access_token);
    await storage.updateSetting(this.workplaceId, 'integrations', 'myob_refresh_token', data.refresh_token);
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.getCompanyFiles();
      return true;
    } catch (error) {
      console.error('MYOB connection test failed:', error);
      return false;
    }
  }
}