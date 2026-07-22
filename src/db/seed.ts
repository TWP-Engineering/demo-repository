import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function seed() {
  const { db } = await import("./index");
  const { vehicles, mileageHistory, serviceLogs } = await import("./schema");

  const inserted = await db
    .insert(vehicles)
    .values([
      {
        registrationNumber: "CA 123-456",
        makeModel: "Toyota Land Cruiser 79",
        color: "White",
        callsign: "Alpha-1",
        currentLocation: "Cape Town HQ",
        currentMileage: 84200,
        lastServiceDate: "2026-05-10",
        lastServiceMileage: 82000,
        nextServiceDueMileage: 92000,
        insuranceDetails: "Santam Fleet Policy #SF-4471",
        policeClearance: true,
        keyManagement: "Key safe - HQ office",
        equipment: "Roof rack, recovery kit, satellite phone",
        licenseDiscExpiry: "2026-11-30",
      },
      {
        registrationNumber: "CA 789-012",
        makeModel: "Toyota Hilux 4x4",
        color: "Grey",
        callsign: "Bravo-2",
        currentLocation: "Karoo Field Station",
        currentMileage: 152300,
        lastServiceDate: "2026-03-22",
        lastServiceMileage: 148000,
        nextServiceDueMileage: 158000,
        insuranceDetails: "Santam Fleet Policy #SF-4472",
        policeClearance: true,
        keyManagement: "Field station lockbox",
        equipment: "Camera traps, first aid kit",
        licenseDiscExpiry: "2026-08-15",
      },
      {
        registrationNumber: "GP 345-678",
        makeModel: "Land Rover Defender 110",
        color: "Green",
        callsign: "Charlie-3",
        currentLocation: "In transit - Botswana border",
        currentMileage: 61250,
        lastServiceDate: "2026-06-01",
        lastServiceMileage: 60000,
        nextServiceDueMileage: 70000,
        insuranceDetails: "Santam Fleet Policy #SF-4473",
        policeClearance: false,
        keyManagement: "With assigned driver",
        equipment: "Fridge/freezer unit, GPS tracker",
        licenseDiscExpiry: "2026-09-05",
        aaCarnetExpiry: "2027-01-15",
        tip: "TIP-2026-8841",
        nextDestination: "Okavango Delta Research Camp",
      },
    ])
    .returning({ id: vehicles.id });

  for (const v of inserted) {
    await db.insert(mileageHistory).values({
      vehicleId: v.id,
      mileageRecorded: 0,
      source: "Manual Override",
    });
  }

  await db.insert(serviceLogs).values([
    {
      vehicleId: inserted[0].id,
      serviceDate: "2026-05-10",
      mileageAtService: 82000,
      description: "Full service, brake pads replaced",
    },
    {
      vehicleId: inserted[1].id,
      serviceDate: "2026-03-22",
      mileageAtService: 148000,
      description: "Oil change, tyre rotation",
    },
  ]);

  console.log(`Seeded ${inserted.length} vehicles.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
