import qs from "qs";
import { storage } from "../storage";

// Check if we have Chargebee API credentials
const isChargebeeConfigured = () => {
  return !!(process.env.CHARGEBEE_SITE && process.env.CHARGEBEE_API_KEY);
};

// Chargebee API Base URL and Headers
const getChargebeeConfig = () => {
  if (!isChargebeeConfigured()) return null;

  return {
    baseURL: `${process.env.CHARGEBEE_SITE}/api/v2`,
    headers: {
      Authorization: `Basic ${Buffer.from(
        process.env.CHARGEBEE_API_KEY + ":"
      ).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
  };
};

// Enhanced error class for better error handling
class ChargebeeError extends Error {
  constructor(
    message: string,
    public code?: string,
    public type?: string,
    public httpStatus?: number,
    public userMessage?: string
  ) {
    super(message);
    this.name = 'ChargebeeError';
  }
}

// Parse Chargebee error response and create user-friendly messages
const parseChargebeeError = (errorText: string, status: number): ChargebeeError => {
  try {
    const errorData = JSON.parse(errorText);
    
    // Check for specific error conditions
    if (errorData.api_error_code === 'configuration_incompatible') {
      return new ChargebeeError(
        `Chargebee API disabled: ${errorData.message}`,
        'configuration_incompatible',
        'configuration',
        status,
        'Customer Portal is not enabled in your Chargebee settings. Please enable "Via Single Sign On API" in Settings → Configure Chargebee → Checkout & Self-Serve Portal.'
      );
    }
    
    if (errorData.api_error_code === 'resource_not_found') {
      return new ChargebeeError(
        `Resource not found: ${errorData.message}`,
        'resource_not_found', 
        'not_found',
        status,
        'The requested billing information was not found. Please contact support if this persists.'
      );
    }
    
    if (errorData.api_error_code === 'invalid_request') {
      return new ChargebeeError(
        `Invalid request: ${errorData.message}`,
        'invalid_request',
        'validation',
        status,
        'There was an issue with the billing request. Please try again or contact support.'
      );
    }
    
    // Generic API error with parsed message
    return new ChargebeeError(
      errorData.message || 'Unknown Chargebee API error',
      errorData.api_error_code,
      'api_error',
      status,
      'A billing system error occurred. Please try again or contact support if the issue persists.'
    );
  } catch (parseError) {
    // Fallback for unparseable errors
    return new ChargebeeError(
      `Chargebee API Error: ${status} - ${errorText}`,
      'unparseable_error',
      'unknown',
      status,
      'A billing system error occurred. Please try again or contact support.'
    );
  }
};

// Make API request to Chargebee
const makeChargebeeRequest = async (
  endpoint: string,
  method: string = "GET",
  data?: any
) => {
  const config = getChargebeeConfig();
  if (!config) throw new Error("Chargebee not configured");
  
  const url = `${config.baseURL}${endpoint}`;
  console.log("Making Chargebee API request to:", url);
  const options: any = {
    method,
    headers: config.headers,
  };

  // Properly encode POST data as form-urlencoded
  if (data && method !== 'GET') {
    if (typeof data === 'string') {
      options.body = data; // Already encoded
    } else {
      options.body = qs.stringify(data); // Encode object to form data
    }
  }

  const response = await fetch(url, options);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Chargebee API Error [${response.status}]:`, errorText);
    throw parseChargebeeError(errorText, response.status);
  }

  return response.json();
};

// Get supported currencies from Chargebee site
const getSupportedCurrencies = async () => {

  if (!isChargebeeConfigured()) return ["USD"];

  try {
    const response = await makeChargebeeRequest("/currencies");
    return response.list.map((item: any) => item.currency_code);
  } catch (error) {
    console.log("Using default currency USD");
    return ["USD"];
  }
};


// Chargebee service with proper product family and plan configuration
export const chargebeeService = {
  // Health check for portal functionality
  async checkPortalHealth(workplaceId?: number) {
    if (!isChargebeeConfigured()) {
      return { 
        available: false, 
        reason: 'not_configured',
        message: 'Chargebee is not configured' 
      };
    }

    try {
      // If we have a workplaceId, try to get the real customer
      let customerId: string | null = null;
      if (workplaceId) {
        try {
          const { storage } = await import("../storage");
          const subscription = await storage.getSubscriptionByWorkplaceId(workplaceId);
          customerId = subscription?.chargebeeCustomerId || null;
        } catch (error) {
          console.warn('Could not get customer for health check:', error);
        }
      }

      if (!customerId) {
        // No customer exists yet - this is normal for new workspaces
        return { 
          available: false, 
          reason: 'no_customer',
          message: 'No billing profile found. Start a subscription to access billing portal.' 
        };
      }

      try {
        // Create a real portal session for the actual customer
        const portalSessionData = await makeChargebeeRequest('/portal_sessions', 'POST', {
          customer: {id:customerId},
          redirect_url: 'https://example.com' // Temporary redirect for health check
        });

        const accessUrl = portalSessionData.portal_session.access_url;
        
        // Test the actual portal URL to see if it's accessible
        const portalResponse = await fetch(accessUrl, { 
          method: 'HEAD',
          redirect: 'manual' // Don't follow redirects, just check if portal responds
        });
        console.log("🚀 ~ checkPortalHealth ~ portalResponse:", portalResponse)

        if (portalResponse.status === 404 || portalResponse.status === 410) {
          return { 
            available: false, 
            reason: 'portal_not_published',
            message: 'Customer Portal is not published or enabled in your Chargebee TEST site. Please enable and publish the portal in Settings → Configure Chargebee → Checkout & Self-Serve Portal.' 
          };
        }

        // Any 2xx, 3xx, or 405 (Method Not Allowed) response means the portal exists and is accessible
        // 405 can occur when HEAD is not supported but the portal is working
        if (portalResponse.status < 400 || portalResponse.status === 405) {
          return { 
            available: true, 
            reason: 'configured',
            message: 'Portal is properly configured and accessible' 
          };
        }

        // Other HTTP errors from portal
        return { 
          available: false, 
          reason: 'portal_error',
          message: `Portal returned HTTP ${portalResponse.status}. Please contact support.` 
        };

      } catch (error: any) {
        // Handle Chargebee API errors during portal session creation
        if (error.code === 'configuration_incompatible') {
          return { 
            available: false, 
            reason: 'portal_disabled',
            message: error.userMessage || 'Customer Portal is not enabled in your Chargebee settings. Please enable "Via Single Sign On API" in Settings → Configure Chargebee → Checkout & Self-Serve Portal.'
          };
        }
        
        if (error.code === 'resource_not_found') {
          return { 
            available: false, 
            reason: 'no_customer',
            message: 'Customer not found in billing system. Please contact support.' 
          };
        }

        throw error; // Re-throw unexpected errors
      }

    } catch (error: any) {
      console.error('Portal health check failed:', error);
      return { 
        available: false, 
        reason: 'check_failed',
        message: 'Unable to verify portal configuration. Please contact support.' 
      };
    }
  },

  /**
   * Clean up all existing Chargebee plans and customers
   */
  async cleanupChargebee() {
    if (!isChargebeeConfigured()) {
      console.log("⚠️  Chargebee not configured - skipping cleanup");
      return { message: "Chargebee not configured" };
    }

    console.log("🧹 Starting Chargebee cleanup process...");
    const cleanupResults = {
      deletedCustomers: 0,
      deletedSubscriptions: 0,
      deletedItems: 0,
      deletedItemPrices: 0,
      deletedProductFamilies: 0,
      errors: [] as any[],
    };

    try {
      // 1. Cancel and delete all subscriptions
      console.log("🔍 Finding all subscriptions...");
      const subscriptionsResponse = await makeChargebeeRequest(
        "/subscriptions?limit=100"
      );
      for (const subEntry of subscriptionsResponse.list) {
        try {
          const subscription = subEntry.subscription;
          if (subscription.status !== "cancelled") {
            // Cancel subscription first
            await makeChargebeeRequest(
              `/subscriptions/${subscription.id}/cancel`,
              "POST"
            );
            console.log(`🗑️  Cancelled subscription: ${subscription.id}`);
          }
          cleanupResults.deletedSubscriptions++;
        } catch (error: any) {
          console.warn(`Failed to cancel subscription: ${error.message}`);
          cleanupResults.errors.push({
            type: "subscription",
            error: error.message,
          });
        }
      }

      // 2. Delete all customers
      console.log("🔍 Finding all customers...");
      const customersResponse = await makeChargebeeRequest(
        "/customers?limit=100"
      );
      for (const custEntry of customersResponse.list) {
        try {
          const customer = custEntry.customer;
          await makeChargebeeRequest(
            `/customers/${customer.id}/delete`,
            "POST"
          );
          console.log(`🗑️  Deleted customer: ${customer.id}`);
          cleanupResults.deletedCustomers++;
        } catch (error: any) {
          console.warn(`Failed to delete customer: ${error.message}`);
          cleanupResults.errors.push({
            type: "customer",
            error: error.message,
          });
        }
      }

      // 3. Delete all item prices
      console.log("🔍 Finding all item prices...");
      const itemPricesResponse = await makeChargebeeRequest(
        "/item_prices?limit=100"
      );
      for (const priceEntry of itemPricesResponse.list) {
        try {
          const itemPrice = priceEntry.item_price;
          await makeChargebeeRequest(
            `/item_prices/${itemPrice.id}/delete`,
            "POST"
          );
          console.log(`🗑️  Deleted item price: ${itemPrice.id}`);
          cleanupResults.deletedItemPrices++;
        } catch (error: any) {
          console.warn(`Failed to delete item price: ${error.message}`);
          cleanupResults.errors.push({
            type: "item_price",
            error: error.message,
          });
        }
      }

      // 4. Delete all items
      console.log("🔍 Finding all items...");
      const itemsResponse = await makeChargebeeRequest("/items?limit=100");
      for (const itemEntry of itemsResponse.list) {
        try {
          const item = itemEntry.item;
          await makeChargebeeRequest(`/items/${item.id}/delete`, "POST");
          console.log(`🗑️  Deleted item: ${item.id}`);
          cleanupResults.deletedItems++;
        } catch (error: any) {
          console.warn(`Failed to delete item: ${error.message}`);
          cleanupResults.errors.push({ type: "item", error: error.message });
        }
      }

      // 5. Delete all product families
      console.log("🔍 Finding all product families...");
      const familiesResponse = await makeChargebeeRequest(
        "/product_families?limit=100"
      );
      for (const familyEntry of familiesResponse.list) {
        try {
          const family = familyEntry.product_family;
          await makeChargebeeRequest(
            `/product_families/${family.id}/delete`,
            "POST"
          );
          console.log(`🗑️  Deleted product family: ${family.id}`);
          cleanupResults.deletedProductFamilies++;
        } catch (error: any) {
          console.warn(`Failed to delete product family: ${error.message}`);
          cleanupResults.errors.push({
            type: "product_family",
            error: error.message,
          });
        }
      }

      console.log("✅ Chargebee cleanup completed");
      console.log(`📊 Cleanup summary:`, cleanupResults);

      return cleanupResults;
    } catch (error: any) {
      console.error("❌ Error during Chargebee cleanup:", error);
      cleanupResults.errors.push({ type: "general", error: error.message });
      return cleanupResults;
    }
  },

  /**
   * Full cleanup and reconfiguration using API v2.0
   */
  async fullReconfigure() {
    console.log("🔄 Starting full Chargebee cleanup and reconfiguration...");

    try {
      // Step 1: Clean up existing configuration
      const cleanupResult = await this.cleanupChargebee();
      console.log("✅ Cleanup completed:", cleanupResult);

      // Step 2: Wait a moment for Chargebee to process deletions
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 3: Initialize fresh configuration
      const initResult = await this.initializeChargebeeOnStartup();
      console.log("✅ Reconfiguration completed:", initResult);

      return {
        success: true,
        cleanup: cleanupResult,
        initialization: initResult,
        message: "Chargebee fully reconfigured with API v2.0",
      };
    } catch (error: any) {
      console.error("❌ Error during full reconfiguration:", error);
      return {
        success: false,
        error: error.message,
        message: "Failed to reconfigure Chargebee",
      };
    }
  },

  /**
   * Initialize Chargebee configuration on startup
   */
  async initializeChargebeeOnStartup() {
    try {
      console.log("🚀 Initializing Chargebee configuration on startup...");

      if (!isChargebeeConfigured()) {
        console.log(
          "⚠️  Chargebee API credentials not configured. Using mock mode."
        );
        return {
          mode: "mock",
          message: "Chargebee credentials not found - running in mock mode",
        };
      }

      // Check existing configuration
      const existingConfig = await this.checkExistingConfiguration();

      if (existingConfig.isFullyConfigured) {
        console.log("✅ Chargebee is already fully configured");
        return {
          mode: "configured",
          message: "Chargebee already configured",
          config: existingConfig,
        };
      }

      // Auto-configure missing components
      console.log("🔧 Auto-configuring missing Chargebee components...");
      const configResult = await this.autoConfigureMissingComponents(
        existingConfig
      );

      console.log("✅ Chargebee auto-configuration completed");
      return {
        mode: "auto-configured",
        message: "Chargebee auto-configured successfully",
        result: configResult,
      };
    } catch (error: any) {
      console.error("❌ Error during Chargebee startup initialization:", error);
      return { mode: "error", message: error.message, error };
    }
  },

  /**
   * Check existing Chargebee configuration
   */
  async checkExistingConfiguration() {
    try {
      if (!isChargebeeConfigured()) {
        return { isFullyConfigured: false, missingComponents: ["credentials"] };
      }

      const missingComponents: string[] = [];

      // Check product families
      const productFamilies = await this.getExistingProductFamilies();
      if (!productFamilies.find((pf: any) => pf.id === "ShiftPro")) {
        missingComponents.push("product-family");
      }

      // Check plans
      const existingPlans = await this.getExistingPlans();
      const requiredPlanIds = [
        "shiftpro-starter-aud",
        "shiftpro-business-aud"
      ];

      const missingPlans = requiredPlanIds.filter(
        (planId) => !existingPlans.find((plan: any) => plan.id === planId)
      );

      if (missingPlans.length > 0) {
        missingComponents.push("plans");
      }

      // Check item prices for existing plans
      const existingPrices = await this.getExistingItemPrices();
      const missingPrices = await this.checkMissingItemPrices(
        existingPlans,
        existingPrices
      );

      if (missingPrices.length > 0) {
        missingComponents.push("item-prices");
      }

      return {
        isFullyConfigured: missingComponents.length === 0,
        missingComponents,
        existingProductFamilies: productFamilies,
        existingPlans,
        missingPlans,
        existingPrices,
        missingPrices,
      };
    } catch (error: any) {
      console.error("Error checking Chargebee configuration:", error);
      return {
        isFullyConfigured: false,
        missingComponents: ["check-failed"],
        error: error.message,
      };
    }
  },

  /**
   * Auto-configure missing Chargebee components
   */
  async autoConfigureMissingComponents(existingConfig: any) {
    const results = {
      productFamily: null as any,
      plans: [] as any[],
      errors: [] as any[],
    };

    try {
      // Create product family if missing
      if (existingConfig.missingComponents.includes("product-family")) {
        console.log("📦 Creating product family...");
        results.productFamily = await this.createProductFamily();
      }

      // Create missing plans
      if (existingConfig.missingComponents.includes("plans")) {
        console.log("📋 Creating missing plans...");
        const planDefinitions = this.getPlanDefinitions();

        for (const planDef of planDefinitions) {
          if (
            !existingConfig.existingPlans?.find((p: any) => p.id === planDef.id)
          ) {
            try {
              const createdPlan = await this.createPlan(planDef);
              (results.plans as any[]).push(createdPlan);
              console.log(`✅ Created plan: ${planDef.name}`);
            } catch (error: any) {
              console.error(`❌ Failed to create plan ${planDef.name}:`, error);
              (results.errors as any[]).push({
                plan: planDef.name,
                error: error.message,
              });
            }
          }
        }
      }

      // Create missing item prices for existing plans
      if (
        existingConfig.missingComponents.includes("item-prices") &&
        existingConfig.missingPrices?.length > 0
      ) {
        console.log("💰 Creating missing item prices...");
        try {
          await this.createMissingItemPrices(existingConfig.missingPrices);
          console.log(
            `✅ Created ${existingConfig.missingPrices.length} missing item prices`
          );
        } catch (error: any) {
          console.error("❌ Failed to create missing item prices:", error);
          (results.errors as any[]).push({
            component: "item-prices",
            error: error.message,
          });
        }
      }

      return results;
    } catch (error: any) {
      console.error("Error in auto-configuration:", error);
      (results.errors as any[]).push({
        component: "general",
        error: error.message,
      });
      return results;
    }
  },

  /**
   * Get existing product families from Chargebee
   */
  async getExistingProductFamilies() {
    if (!isChargebeeConfigured()) {
      console.log(
        "📡 [MOCK] Checking existing product families in Chargebee..."
      );
      return [];
    }

    try {
      console.log("📡 Fetching existing item families from Chargebee...");
      const response = await makeChargebeeRequest("/item_families");
      const families = response.list.map((item: any) => item.item_family);
      console.log(`📋 Found ${families.length} existing item families`);
      return families;
    } catch (error: any) {
      console.error("Error fetching item families from Chargebee:", error);
      return [];
    }
  },

  /**
   * Get existing plans from Chargebee
   */
  async getExistingPlans() {
    if (!isChargebeeConfigured()) {
      console.log("📡 [MOCK] Checking existing plans in Chargebee...");
      return [];
    }

    try {
      console.log("📡 Fetching existing items from Chargebee...");
      const response = await makeChargebeeRequest("/items");
      const items = response.list.map((item: any) => item.item);
      console.log(`📋 Found ${items.length} existing items`);
      return items;
    } catch (error: any) {
      console.error("Error fetching items from Chargebee:", error);
      return [];
    }
  },

  /**
   * Get existing item prices from Chargebee
   */
  async getExistingItemPrices() {
    if (!isChargebeeConfigured()) {
      console.log("📡 [MOCK] Checking existing item prices in Chargebee...");
      return [];
    }

    try {
      console.log("📡 Fetching existing item prices from Chargebee...");
      const response = await makeChargebeeRequest("/item_prices");
      const prices = response.list.map((price: any) => price.item_price);
      console.log(`📋 Found ${prices.length} existing item prices`);
      return prices;
    } catch (error: any) {
      console.error("Error fetching item prices from Chargebee:", error);
      return [];
    }
  },

  /**
   * Check for missing item prices for existing plans
   */
  async checkMissingItemPrices(existingPlans: any[], existingPrices: any[]) {
    const planDefinitions = this.getPlanDefinitions();
    const missingPrices: any[] = [];

    for (const planDef of planDefinitions) {
      const planExists = existingPlans.find((p) => p.id === planDef.id);
      if (planExists) {
        // Check if monthly price exists
        if (planDef.monthlyPrice !== undefined) {
          const monthlyPriceId = `${planDef.id}-monthly`;
          const monthlyPriceExists = existingPrices.find(
            (p) => p.id === monthlyPriceId
          );
          if (!monthlyPriceExists) {
            missingPrices.push({
              planId: planDef.id,
              priceId: monthlyPriceId,
              type: "monthly",
              price: planDef.monthlyPrice,
              currency: planDef.currency,
              trialPeriod: planDef.trialPeriod,
              trialPeriodUnit: planDef.trialPeriodUnit,
            });
          }
        }

        // Check if yearly price exists
        if (planDef.yearlyPrice !== undefined) {
          const yearlyPriceId = `${planDef.id}-yearly`;
          const yearlyPriceExists = existingPrices.find(
            (p) => p.id.toLowerCase() === yearlyPriceId
          );
          if (!yearlyPriceExists) {
            missingPrices.push({
              planId: planDef.id,
              priceId: yearlyPriceId,
              type: "yearly",
              price: planDef.yearlyPrice,
              currency: planDef.currency,
              trialPeriod: planDef.trialPeriod,
              trialPeriodUnit: planDef.trialPeriodUnit,
            });
          }
        }
      }
    }

    return missingPrices;
  },

  /**
   * Create missing item prices for existing plans
   */
  async createMissingItemPrices(missingPrices: any[]) {
    console.log(`🔧 Creating ${missingPrices.length} missing item prices...`);

    for (const priceInfo of missingPrices) {
      try {
        console.log(
          `🔧 Creating ${priceInfo.type} price for plan ${priceInfo.planId}`
        );

        const priceData: any = {
          id: priceInfo.priceId,
          item_id: priceInfo.planId,
         name: `${priceInfo.planId}-${priceInfo.type}`.replace(
  /^\w/,
  (c: string) => c.toUpperCase()
),

          pricing_model: "flat_fee",
          price: priceInfo.price * 100, // Convert to cents
          currency_code: priceInfo.currency,
          period: 1,
          period_unit: priceInfo.type === "monthly" ? "month" : "year",
        };

        // Add trial period if specified
        if (priceInfo.trialPeriod) {
          priceData.trial_period = priceInfo.trialPeriod;
          priceData.trial_period_unit = priceInfo.trialPeriodUnit;
        }

        await makeChargebeeRequest("/item_prices", "POST", priceData);
        console.log(
          `✅ Created ${priceInfo.type} price for ${priceInfo.planId}`
        );
      } catch (error: any) {
        console.error(`❌ Error creating price ${priceInfo.priceId}:`, error);

        // Continue with other prices even if one fails
        if (!error.message?.includes("already exists")) {
          throw error;
        }
      }
    }
  },

  /**
   * Create product family in Chargebee
   */
  async createProductFamily() {
    const productFamily = {
      id: "shiftpro",
      name: "ShiftPro",
      description:
        "Comprehensive workforce scheduling and payroll management solutions for Australian businesses",
    };

    if (!isChargebeeConfigured()) {
      console.log("🔧 [MOCK] Would create product family:", productFamily);
      return productFamily;
    }

    try {
      console.log("🔧 Creating product family in Chargebee:", productFamily);
      const response = await makeChargebeeRequest("/item_families", "POST", {
        id: productFamily.id,
        name: productFamily.name,
        description: productFamily.description,
      });

      console.log(
        "✅ Product family created successfully:",
        response.item_family
      );
      return response.item_family;
    } catch (error: any) {
      console.error("Error creating product family in Chargebee:", error);

      // If the error is due to existing family, that's actually success
      if (error.message && error.message.includes("already exists")) {
        console.log("✅ Product family already exists:", productFamily.name);
        return productFamily;
      }

      throw error;
    }
  },

  /**
   * Create a plan in Chargebee with multiple pricing tiers (monthly and yearly)
   */
  async createPlan(planDefinition: any) {
    if (!isChargebeeConfigured()) {
      console.log("🔧 [MOCK] Would create plan:", planDefinition);
      return planDefinition;
    }

    try {
      console.log("🔧 Creating plan in Chargebee:", planDefinition.name);

      // Create item first (for new Chargebee API)
      const itemResponse = await makeChargebeeRequest("/items", "POST", {
        id: planDefinition.id,
        name: planDefinition.name,
        type: "plan",
        description: planDefinition.description,
        item_family_id: "shiftpro",
        metadata: planDefinition.metadata,
      });

      const prices: any[] = [];

      // Create monthly price if it exists
      if (planDefinition.monthlyPrice !== undefined) {
        const monthlyPriceData: any = {
          id: `${planDefinition.id}-monthly`,
          item_id: planDefinition.id,
          name: `${planDefinition.name} Monthly`,
          pricing_model: "flat_fee",
          price: planDefinition.monthlyPrice * 100, // Convert to cents
          currency_code: planDefinition.currency,
          period: 1,
          period_unit: "month",
        };

        // Only add trial period for paid plans (not free plans)
        if (
          planDefinition.monthlyPrice > 0 &&
          planDefinition.trialPeriod &&
          planDefinition.trialPeriodUnit
        ) {
          monthlyPriceData.trial_period = planDefinition.trialPeriod;
          monthlyPriceData.trial_period_unit = planDefinition.trialPeriodUnit;
        }

        const monthlyPriceResponse = await makeChargebeeRequest(
          "/item_prices",
          "POST",
          monthlyPriceData
        );
        prices.push(monthlyPriceResponse.item_price);
      }

      // Create yearly price if it exists
      if (planDefinition.yearlyPrice !== undefined) {
        const yearlyPriceData: any = {
          id: `${planDefinition.id}-yearly`,
          item_id: planDefinition.id,
          name: `${planDefinition.name} Yearly`,
          pricing_model: "flat_fee",
          price: planDefinition.yearlyPrice * 100, // Convert to cents
          currency_code: planDefinition.currency,
          period: 1,
          period_unit: "year",
        };

        // Only add trial period for paid plans (not free plans)
        if (
          planDefinition.yearlyPrice > 0 &&
          planDefinition.trialPeriod &&
          planDefinition.trialPeriodUnit
        ) {
          yearlyPriceData.trial_period = planDefinition.trialPeriod;
          yearlyPriceData.trial_period_unit = planDefinition.trialPeriodUnit;
        }

        const yearlyPriceResponse = await makeChargebeeRequest(
          "/item_prices",
          "POST",
          yearlyPriceData
        );
        prices.push(yearlyPriceResponse.item_price);
      }

      console.log("✅ Plan created successfully:", planDefinition.name);
      return {
        item: itemResponse.item,
        prices: prices,
      };
    } catch (error: any) {
      console.error(
        `Error creating plan ${planDefinition.name} in Chargebee:`,
        error
      );

      // If the error is due to existing item, that's actually success
      if (error.message && error.message.includes("already exists")) {
        console.log("✅ Plan already exists:", planDefinition.name);
        return planDefinition;
      }

      throw error;
    }
  },

  /**
   * Get complete plan definitions for Chargebee using API v2.0 with multiple pricing tiers
   */
  getPlanDefinitions() {
    return [
      // Free Plan
      // {
      //   id: "shiftpro-free-aud",
      //   name: "Free",
      //   productFamily: "shiftpro",
      //   monthlyPrice: 0,
      //   currency: "AUD",
      //   description: "Basic features for small teams",
      //   // Explicitly set no trial period for free plans
      //   trialPeriod: null,
      //   trialPeriodUnit: null,
      //   metadata: {
      //     employeeLimit: 5,
      //     locationLimit: 1,
      //     features: ["easyScheduling", "timeClocking", "mobileApp"],
      //   },
      // },
      // Starter Plan with Monthly and Yearly pricing
      {
        id: "shiftpro-starter-aud",
        name: "Starter",
        productFamily: "shiftpro",
        monthlyPrice: 25,
        yearlyPrice: 240, // $20/month when billed annually (20% savings)
        currency: "AUD",
        trialPeriod: 14,
        trialPeriodUnit: "day",
        description: "Perfect for small businesses getting started",
        metadata: {
          employeeLimit: 20,
          locationLimit: 1,
          features: [
            "easyScheduling",
            "timeClocking",
            "timesheets",
            "mobileApp",
            "shiftReminders",
          ],
        },
      },
      // Business Plan with Monthly and Yearly pricing
      {
        id: "shiftpro-business-aud",
        name: "Business",
        productFamily: "shiftpro",
        monthlyPrice: 60,
        yearlyPrice: 576, // $48/month when billed annually (20% savings)
        currency: "AUD",
        trialPeriod: 14,
        trialPeriodUnit: "day",
        description: "Ideal for growing businesses",
        metadata: {
          employeeLimit: 100,
          locationLimit: 5,
          features: [
            "easyScheduling",
            "timeClocking",
            "timesheets",
            "mobileApp",
            "shiftReminders",
            "reportsAdvanced",
            "payrollCalculation",
            "roleLeaveManagement",
          ],
        },
      },
      // Enterprise Plan with Monthly and Yearly pricing
      // {
      //   id: "shiftpro-enterprise-aud",
      //   name: "Enterprise",
      //   productFamily: "shiftpro",
      //   monthlyPrice: 80,
      //   yearlyPrice: 768, // $64/month when billed annually (20% savings)
      //   currency: "AUD",
      //   trialPeriod: 14,
      //   trialPeriodUnit: "day",
      //   description: "Built for large organizations",
      //   metadata: {
      //     employeeLimit: 300,
      //     locationLimit: 999999,
      //     features: [
      //       "easyScheduling",
      //       "timeClocking",
      //       "timesheets",
      //       "mobileApp",
      //       "shiftReminders",
      //       "reportsAdvanced",
      //       "payrollCalculation",
      //       "roleLeaveManagement",
      //       "integrations",
      //       "singleSignOn",
      //       "geofencing",
      //       "activityLogs",
      //     ],
      //   },
      // },
    ];
  },

  /**
   * Get pricing options for a plan (monthly and yearly if available)
   */
  getPlanPricing(planId: string) {
    const planDefinitions = this.getPlanDefinitions();
    const plan = planDefinitions.find((p) => p.id === planId);

    if (!plan) {
      return null;
    }

    const pricing: any[] = [];

    // Add monthly pricing if available
    if (plan.monthlyPrice !== undefined) {
      pricing.push({
        id: `${planId}-monthly`,
        planId: planId,
        price: plan.monthlyPrice,
        currency: plan.currency,
        period: "month",
        periodUnit: 1,
        displayName: `${plan.name} Monthly`,
        trialPeriod: plan.trialPeriod,
        trialPeriodUnit: plan.trialPeriodUnit,
      });
    }

    // Add yearly pricing if available
    if (plan.yearlyPrice !== undefined) {
      const monthlyEquivalent = Math.round((plan.yearlyPrice / 12) * 100) / 100;
      const savings = plan.monthlyPrice
        ? Math.round((1 - monthlyEquivalent / plan.monthlyPrice) * 100)
        : 0;

      pricing.push({
        id: `${planId}-yearly`,
        planId: planId,
        price: plan.yearlyPrice,
        currency: plan.currency,
        period: "year",
        periodUnit: 1,
        displayName: `${plan.name} Yearly`,
        monthlyEquivalent: monthlyEquivalent,
        savings: savings,
        trialPeriod: plan.trialPeriod,
        trialPeriodUnit: plan.trialPeriodUnit,
      });
    }

    return {
      plan: {
        id: plan.id,
        name: plan.name,
        description: plan.description,
        metadata: plan.metadata,
      },
      pricing: pricing,
    };
  },

  /**
   * Get all plans with their pricing options
   */
  getAllPlansWithPricing() {
    const planDefinitions = this.getPlanDefinitions();
    return planDefinitions.map((plan) => this.getPlanPricing(plan.id));
  },

  /**
   * Legacy method - Configure Chargebee product families and plans in AUD
   */
  async configureChargebeeProducts() {
    try {
      console.log("🔧 Starting Chargebee product configuration...");

      // This would be the actual Chargebee configuration
      // For now, we'll return the configuration structure that should be set up in Chargebee
      const productFamilies = [
        {
          id: "shiftpro-workforce-management",
          name: "ShiftPro Workforce Management",
          description:
            "Comprehensive workforce scheduling and payroll management solutions for Australian businesses",
        },
      ];

      const plans = [
        // Free Plan
        {
          id: "shiftpro-free-aud",
          name: "Free",
          productFamily: "shiftpro-workforce-management",
          price: 0,
          currency: "AUD",
          period: "month",
          periodUnit: 1,
          description: "Basic features for small teams",
          metadata: {
            employeeLimit: 5,
            locationLimit: 1,
            features: ["easyScheduling", "timeClocking", "mobileApp"],
          },
        },
        // Starter Plans
        {
          id: "shiftpro-starter-monthly-aud",
          name: "Starter Monthly",
          productFamily: "shiftpro-workforce-management",
          price: 25, // 20% discount from $31.25 for first year
          currency: "AUD",
          period: "month",
          periodUnit: 1,
          trialPeriod: 14,
          trialPeriodUnit: "days",
          description: "Perfect for small businesses getting started",
          metadata: {
            employeeLimit: 20,
            locationLimit: 1,
            features: [
              "easyScheduling",
              "timeClocking",
              "timesheets",
              "mobileApp",
              "shiftReminders",
            ],
          },
        },
        {
          id: "shiftpro-starter-annual-aud",
          name: "Starter Annual",
          productFamily: "shiftpro-workforce-management",
          price: 20, // 20% off monthly price
          currency: "AUD",
          period: "year",
          periodUnit: 1,
          trialPeriod: 14,
          trialPeriodUnit: "days",
          description:
            "Perfect for small businesses getting started (Annual - Save 20%)",
          metadata: {
            employeeLimit: 20,
            locationLimit: 1,
            features: [
              "easyScheduling",
              "timeClocking",
              "timesheets",
              "mobileApp",
              "shiftReminders",
            ],
          },
        },
        // Business Plans
        {
          id: "shiftpro-business-monthly-aud",
          name: "Business Monthly",
          productFamily: "shiftpro-workforce-management",
          price: 60,
          currency: "AUD",
          period: "month",
          periodUnit: 1,
          trialPeriod: 14,
          trialPeriodUnit: "days",
          description: "Ideal for growing businesses",
          metadata: {
            employeeLimit: 100,
            locationLimit: 5,
            features: [
              "easyScheduling",
              "timeClocking",
              "timesheets",
              "mobileApp",
              "shiftReminders",
              "reportsAdvanced",
              "payrollCalculation",
              "roleLeaveManagement",
            ],
          },
        },
        {
          id: "shiftpro-business-annual-aud",
          name: "Business Annual",
          productFamily: "shiftpro-workforce-management",
          price: 48, // 20% off monthly price
          currency: "AUD",
          period: "year",
          periodUnit: 1,
          trialPeriod: 14,
          trialPeriodUnit: "days",
          description: "Ideal for growing businesses (Annual - Save 20%)",
          metadata: {
            employeeLimit: 100,
            locationLimit: 5,
            features: [
              "easyScheduling",
              "timeClocking",
              "timesheets",
              "mobileApp",
              "shiftReminders",
              "reportsAdvanced",
              "payrollCalculation",
              "roleLeaveManagement",
            ],
          },
        },
        // Enterprise Plans
        {
          id: "shiftpro-enterprise-monthly-aud",
          name: "Enterprise Monthly",
          productFamily: "shiftpro-workforce-management",
          price: 80,
          currency: "AUD",
          period: "month",
          periodUnit: 1,
          trialPeriod: 14,
          trialPeriodUnit: "days",
          description: "Built for large organizations",
          metadata: {
            employeeLimit: 300,
            locationLimit: 999999,
            features: [
              "easyScheduling",
              "timeClocking",
              "timesheets",
              "mobileApp",
              "shiftReminders",
              "reportsAdvanced",
              "payrollCalculation",
              "roleLeaveManagement",
              "integrations",
              "singleSignOn",
              "geofencing",
              "activityLogs",
            ],
          },
        },
        {
          id: "shiftpro-enterprise-annual-aud",
          name: "Enterprise Annual",
          productFamily: "shiftpro-workforce-management",
          price: 64, // 20% off monthly price
          currency: "AUD",
          period: "year",
          periodUnit: 1,
          trialPeriod: 14,
          trialPeriodUnit: "days",
          description: "Built for large organizations (Annual - Save 20%)",
          metadata: {
            employeeLimit: 300,
            locationLimit: 999999,
            features: [
              "easyScheduling",
              "timeClocking",
              "timesheets",
              "mobileApp",
              "shiftReminders",
              "reportsAdvanced",
              "payrollCalculation",
              "roleLeaveManagement",
              "integrations",
              "singleSignOn",
              "geofencing",
              "activityLogs",
            ],
          },
        },
      ];

      console.log("📋 Product Families to configure:", productFamilies.length);
      console.log("📋 Plans to configure:", plans.length);

      return {
        productFamilies,
        plans,
        message:
          "Chargebee configuration structure ready. Use initializeChargebeeOnStartup() for automatic configuration.",
      };
    } catch (error: any) {
      console.error("❌ Error configuring Chargebee products:", error);
      throw error;
    }
  },
  /**
   * Start a free trial for a workplace
   */
  async startFreeTrial(
    workplaceId: number,
    planId: string,
    customerEmail: string,
    customerName: string,
    billingCycle: string = "monthly"
  ) {
    try {
      console.log("=== Starting free trial ===");
      console.log({
        workplaceId,
        planId,
        customerEmail,
        customerName,
        billingCycle,
      });

      // Check if subscription already exists
      const existingSubscription = await storage.getSubscriptionByWorkplaceId(
        workplaceId
      );
      if (existingSubscription) {
        console.log("Existing subscription found for workplace:", workplaceId);
        return {
          subscription: existingSubscription,
          hostedPageUrl: "/billing/success",
        };
      }

      // Get plan definitions
      const planDefinitions = this.getPlanDefinitions();
      const planDefinition = planDefinitions.find((p) => p.id === planId);
      if (!planDefinition) {
        throw new Error(
          `Invalid plan ID: ${planId}. Available plans: ${planDefinitions
            .map((p) => p.id)
            .join(", ")}`
        );
      }

      const billingPlans = await storage.getBillingPlans();
      const dbPlan = billingPlans.find(
        (p) =>
          p.chargebeePlanId === planId || p.chargebeePlanIdAnnual === planId
      );

      const plan = {
        id: dbPlan?.id || 0,
        name: planDefinition.name,
        chargebeePlanId: planId,
        chargebeePlanIdAnnual: planId,
        monthlyPrice: planDefinition.monthlyPrice.toString(),
        annualPrice: (
          planDefinition.yearlyPrice || planDefinition.monthlyPrice * 12
        ).toString(),
        employeeLimit: planDefinition.metadata.employeeLimit,
        locationLimit: planDefinition.metadata.locationLimit,
      };

      if (!isChargebeeConfigured()) {
        throw new Error(
          "Chargebee API credentials are not configured. Please set CHARGEBEE_SITE and CHARGEBEE_API_KEY."
        );
      }

      console.log("🚀 Creating Chargebee customer...");
      const customerData = {
        id: `customer_${workplaceId}_${Date.now()}`,
        email: customerEmail,
        company: customerName,
        first_name: customerName.split(" ")[0] || customerName,
        last_name: customerName.split(" ").slice(1).join(" ") || "",
        locale: "en-AU",
        billing_address: { country: "AU" },
      };

      const customerResponse = await makeChargebeeRequest(
        "/customers",
        "POST",
        customerData
      );
      const chargebeeCustomerId = customerResponse.customer.id;

      const chargebeePlanIdToUse =
        billingCycle === "annual"
          ? plan.chargebeePlanIdAnnual
          : plan.chargebeePlanId;

      // Try to get item prices for Product Catalog 2.0
      let itemPriceId: string | null = null;

      try {
        const itemPricesResponse = await makeChargebeeRequest(
          `/item_prices?item_id[is]=${chargebeePlanIdToUse}`
        );
        console.log(
          "🚀 itemPricesResponse:",
          JSON.stringify(itemPricesResponse, null, 2)
        );

        if (itemPricesResponse.list?.length) {
          if (billingCycle === "monthly") {
            const monthlyItem = itemPricesResponse.list.find(
              (i: any) =>
                i.item_price &&
                i.item_price.currency_code === "AUD" &&
                i.item_price.period_unit === "month"
            );
            itemPriceId =
              monthlyItem?.item_price?.id ||
              itemPricesResponse.list[0].item_price.id;
          } else {
            const annualItem = itemPricesResponse.list.find(
              (i: any) => i.item_price && i.item_price.period_unit === "year"
            );
            itemPriceId =
              annualItem?.item_price?.id ||
              itemPricesResponse.list[0].item_price.id;
          }
        }

        if (!itemPriceId) {
          console.warn(
            "⚠️ No valid item_price_id found. Will use plan_id fallback."
          );
        }
      } catch (err: any) {
        console.warn(
          "⚠️ Failed to fetch item prices. Falling back to plan_id:",
          err.message
        );
      }

      // Build subscription payload
      const trialEnd = Math.floor(
        (Date.now() + 14 * 24 * 60 * 60 * 1000) / 1000
      );
      const subscriptionData: any = itemPriceId
        ? {
            customer_id: chargebeeCustomerId,
            subscription_items: {
              item_price_id: { "0": itemPriceId },
              quantity: {
                "0": 1,
              },
            },
            trialEnd,
            auto_collection: "on",
          }
        : {
            customer_id: chargebeeCustomerId,
            plan_id: chargebeePlanIdToUse,
            trialEnd,
            auto_collection: "on",
          };

      const subscriptionEndpoint = itemPriceId
        ? `/customers/${chargebeeCustomerId}/subscription_for_items`
        : "/subscriptions";

      console.log(
        "🚀 Creating subscription via Chargebee API:",
        subscriptionData
      );
      const subscriptionResponse = await makeChargebeeRequest(
        subscriptionEndpoint,
        "POST",
        subscriptionData
      );
      const chargebeeSubscriptionId = subscriptionResponse.subscription.id;
      console.log(
        "✅ Created Chargebee subscription:",
        chargebeeSubscriptionId
      );

      // // Create hosted page for payment method setup
      // const hostedPageData = {
      //   type: "update_payment_method",
      //   customer_id: {
      //     id:chargebeeCustomerId
      //   },
      //   card:{
      //     gateway_account_id:'gw_AzycJBUsyMVjW3YF'
      //   }
      //   // redirect_url: `${process.env.REPLIT_DEV_DOMAIN || "https://shiftpro-project.replit.app"}/billing/success`,
      // };
      // console.log("🚀 ~ startFreeTrial ~ hostedPageData:", hostedPageData)

      // const hostedPageResponse = await makeChargebeeRequest("/hosted_pages/update_payment_method", "POST", hostedPageData);
      // const hostedPageUrl = hostedPageResponse.hosted_page.url;
      // console.log("✅ Created Chargebee hosted page:", hostedPageUrl);

      // Store subscription in your database
      const trialEndDate = new Date();
      trialEndDate.setDate(trialEndDate.getDate() + 14);

      const currentTermStart = new Date();
      const currentTermEnd = new Date();
      currentTermEnd.setMonth(
        currentTermEnd.getMonth() + (billingCycle === "annual" ? 12 : 1)
      );

      const dbSubscription = await storage.createSubscription({
        workplaceId,
        planId: plan.id,
        planName: plan.name,
        chargebeeSubscriptionId,
        chargebeeCustomerId,
        status: "in_trial",
        trialEnd: trialEndDate,
        currentTermStart,
        currentTermEnd,
        billingCycle,
        unitPrice:
          billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice,
        currency: "AUD",
        employeeLimit: plan.employeeLimit,
        locationLimit: plan.locationLimit,
      });

      return { subscription: dbSubscription };
    } catch (error: any) {
      console.error("Error starting free trial:", error);
      throw new Error(`Failed to start free trial: ${error.message}`);
    }
  },

  /**
   * Get plan details from predefined plans
   */
  async getPlan(planId: string) {
    try {
      // Predefined plans configuration with both simple and Chargebee plan IDs
      // Using integer IDs to match database schema
      const plans = [
        {
          id: 1, // integer ID for database
          planKey: "starter",
          chargebeePlanId: "shiftpro-starter-monthly",
          name: "Starter",
          price: 35,
          employeeLimit: 10,
          locationLimit: 1,
          trial_period_days: 14,
        },
        {
          id: 2, // integer ID for database
          planKey: "professional",
          chargebeePlanId: "shiftpro-professional-monthly",
          name: "Professional",
          price: 95,
          employeeLimit: 50,
          locationLimit: 5,
          trial_period_days: 14,
        },
        {
          id: 3, // integer ID for database
          planKey: "enterprise",
          chargebeePlanId: "shiftpro-enterprise-monthly",
          name: "Enterprise",
          price: 179,
          employeeLimit: 999999, // effectively unlimited
          locationLimit: 999999, // effectively unlimited
          trial_period_days: 14,
        },
      ];

      // First, try to find by Chargebee plan ID, then by planKey
      let foundPlan = plans.find((plan) => plan.chargebeePlanId === planId);
      if (!foundPlan) {
        foundPlan = plans.find((plan) => plan.planKey === planId);
      }

      console.log("Plan lookup result:", foundPlan);
      return foundPlan || null;
    } catch (error) {
      console.error("Error getting plan:", error);
      return null;
    }
  },

  /**
   * Cancel a subscription
   */
  async cancelSubscription(chargebeeSubscriptionId: string, chargebeeCustomerId:string) {
    try {
      // Update in our database
      const subscription = await storage.getSubscriptionByChargebeeId(
        chargebeeSubscriptionId
      );
      if (subscription) {
        await storage.updateSubscription(subscription.id, {
          status: "cancelled",
          cancelledAt: new Date(),
        });
      }
      // const site = "yourcompany"; // Replace with your Chargebee site name
      // const apiKey = "your-api-key"; // Replace with your Chargebee API key
      // const subscriptionId = "subscription-id"; // Replace with the subscription ID

      // const url = `https://${site}.chargebee.com/api/v2/subscriptions/${subscriptionId}/cancel`;
      // const auth = btoa(`${apiKey}:`); // Base64 encode API key for Basic Auth

      // const options = {
      //   method: "POST",
      //   headers: {
      //     "Content-Type": "application/json",
      //     Authorization: `Basic ${auth}`,
      //   },
      //   body: JSON.stringify({
      //     end_of_term: true, // Set to false for immediate cancellation
      //     credit_option_for_current_term_charges: "prorate", // Optional: none, prorate, full
      //     reason_code: "customer_request", // Optional: your configured reason code
      //     comment: "User requested cancellation", // Optional
      //   }),
      // };

      // fetch(url, options)
      //   .then((response) => {
      //     if (!response.ok) {
      //       throw new Error(`HTTP error! Status: ${response.status}`);
      //     }
      //     return response.json();
      //   })
      //   .then((data) => {
      //     console.log("Subscription cancelled:", data.subscription);
      //   })
      //   .catch((error) => {
      //     console.error("Error cancelling subscription:", error);
      //   });

      const subscriptionIndetails = await makeChargebeeRequest(
        `/subscriptions?customer_id[is]=${chargebeeCustomerId}`
      )
      console.log("all subscription details----------------")
      console.log(subscriptionIndetails.list[0].subscription)
      if(subscriptionIndetails.list.length > 0)
      {
        let fallbackSubscriptionData = qs.stringify({
        end_of_term: false,
        credit_option_for_current_term_charges: "prorate",
        reason_code: "customer_request",
        comment: "User requested cancellation",
      });
      const cancelsubscription = await makeChargebeeRequest(
        `/subscriptions/${subscriptionIndetails?.list[0]?.subscription?.id}/cancel_for_items`,
        "POST",
        fallbackSubscriptionData
      );
      return cancelsubscription
      }
      else{
         throw new Error(`Failed to cancel subscription in change bee}`);
      }
 
    } catch (error: any) {
      console.error("Error cancelling subscription:", error);
      throw new Error(`Failed to cancel subscription: ${error.message}`);
    }
  },

  /**
   * Check if Customer Portal is enabled in Chargebee
   */
  async checkPortalConfiguration() {
    // Always consider Customer Portal as enabled
    return { available: true };
  },

  /**
   * Create Portal Session for Customer Portal integration
   */
  async createPortalSession(customerId: string, redirectUrl?: string) {
    console.log("🚀 ~ createPortalSession ~ redirectUrl:", redirectUrl)
    if (!isChargebeeConfigured()) {
      console.log("⚠️  Chargebee not configured - using mock portal session");
      return {
        portal_session: {
          id: `portal_mock_${Date.now()}`,
          access_url: `https://mock-portal.chargebee.com/portal/access/mock-${customerId}`,
          expires_at: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
          customer_id: customerId,
          status: "created"
        }
      };
    }

    try {
      const portalData = qs.stringify({
        "customer[id]": customerId,
        ...(redirectUrl && { "redirect_url": redirectUrl })
      });

      const result = await makeChargebeeRequest(
        "/portal_sessions",
        "POST",
        portalData
      );
      console.log("🚀 ~ createPortalSession ~ result:", result)

      console.log("✅ Portal session created successfully for customer:", customerId);
      return result;
    } catch (error: any) {
      console.error("❌ Error creating portal session:", error);
      
      // Re-throw ChargebeeError with user-friendly messages
      if (error instanceof ChargebeeError) {
        throw error;
      }
      
      // Fallback for unexpected errors
      throw new ChargebeeError(
        `Failed to create portal session: ${error.message}`,
        'portal_session_failed',
        'unknown',
        500,
        'Unable to open billing portal. Please try again or contact support.'
      );
    }
  },

  /**
   * Create hosted page for subscription management (deprecated - use createPortalSession)
   */
  async createHostedPage(chargebeeSubscriptionId: string, redirectUrl: string) {
    try {
      // Return mock hosted page URL for development
      return "/billing/manage";
    } catch (error: any) {
      console.error("Error creating hosted page:", error);
      throw new Error(`Failed to create hosted page: ${error.message}`);
    }
  },

  /**
   * Handle Chargebee webhooks - mock implementation
   */
  async handleWebhook(eventType: string, content: any) {
    try {
      console.log(`Processing mock Chargebee webhook: ${eventType}`);
      // Mock webhook handling - in real implementation, this would process actual Chargebee events
    } catch (error: any) {
      console.error(`Error handling webhook ${eventType}:`, error);
      throw error;
    }
  },
  
   /**
   * get configured payment method 
   */

  async getPaymentMethods(customerId: string | null) {
    try {
      if (!customerId) {
        throw new Error("customerId not defined");
      }

      if (!isChargebeeConfigured()) {
        throw new Error(
          "Chargebee API credentials are not configured. Please set CHARGEBEE_SITE and CHARGEBEE_API_KEY."
        );
      }

      console.log("🔍 Fetching payment methods for customer:", customerId);

      // Call Chargebee API
      const response = await makeChargebeeRequest(
        `/payment_sources?customer_id=${customerId}`,
        "GET"
      );

      // Extract payment sources and ensure they match the customerId
      const paymentSources = (response.list || [])
        .map((item: any) => item.payment_source)
        .filter((ps: any) => ps.customer_id === customerId); // filter for safety

      if (!paymentSources.length) {
        console.log("⚠️ No payment sources found for customer:", customerId);
        return {
          paymentSources: [],
          activePaymentMethod: null,
          methodCount: 0,
        };
      }

      console.log("✅ Found payment sources:", paymentSources.length);

      // Pick the first valid payment method
      const activePaymentMethod =
        paymentSources.find((ps: any) => ps.status === "valid") || null;

      return {
        paymentSources,
        activePaymentMethod,
        methodCount: paymentSources.length,
      };
    } catch (error: any) {
      console.error("❌ Error fetching payment methods:", error);
      throw new Error(`Failed to fetch payment methods: ${error.message}`);
    }
  },
};


