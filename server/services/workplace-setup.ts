import { storage } from "../storage";
import type { InsertWorkplace, InsertLocation, InsertDepartment, InsertEmployee } from "@shared/schema";

export class WorkplaceSetupService {
  static async createWorkplaceWithDefaults(
    workplaceId: number,
    userId: number
  ) {
    // Use the existing workplace instead of creating a new one
    const workplace = { id: workplaceId };

    // Create default locations
    const defaultLocations = [
      {
        workplaceId: workplace.id,
        name: "Main Store",
        address: "123 Main Street",
        phone: "(03) 9123 4567",
        isActive: true
      },
      {
        workplaceId: workplace.id,
        name: "Warehouse",
        address: "456 Industrial Way",
        phone: "(03) 9123 4568",
        isActive: true
      }
    ];

    const locations = await Promise.all(
      defaultLocations.map(location => storage.createLocation(location))
    );

    // Create default departments
    const defaultDepartments = [
      {
        workplaceId: workplace.id,
        name: "Customer Service",
        description: "Front desk and customer assistance",
        locationId: locations[0].id,
        isActive: true
      },
      {
        workplaceId: workplace.id,
        name: "Sales Floor",
        description: "Product sales and merchandising",
        locationId: locations[0].id,
        isActive: true
      },
      {
        workplaceId: workplace.id,
        name: "Warehouse",
        description: "Inventory and logistics",
        locationId: locations[1].id,
        isActive: true
      },
      {
        workplaceId: workplace.id,
        name: "Management",
        description: "Administrative and supervisory roles",
        locationId: locations[0].id,
        isActive: true
      }
    ];

    await Promise.all(
      defaultDepartments.map(dept => storage.createDepartment(dept))
    );

    // Return the locations so they can be used when creating the employee
    return { workplace, locations };
  }
}