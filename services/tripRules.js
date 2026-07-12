/**
 * Pure functions for trip validation rules.
 * Extracted here for easy unit testing in isolation.
 */

function canDispatch(vehicle, driver, cargoWeight) {
  const errors = [];

  // Vehicle status validation
  if (vehicle.status !== 'Available') {
    errors.push(`Vehicle must be 'Available' to dispatch. Current status is '${vehicle.status}'.`);
  }

  // Driver status validation
  if (driver.status !== 'Available') {
    errors.push(`Driver must be 'Available' to dispatch. Current status is '${driver.status}'.`);
  }

  // Driver license expiry validation
  const today = new Date();
  const licenseExpiry = new Date(driver.licenseExpiry);
  if (licenseExpiry < today) {
    errors.push(`Driver's license expired on ${licenseExpiry.toISOString().split('T')[0]}.`);
  }

  // Cargo weight validation
  if (cargoWeight > vehicle.maxLoadKg) {
    errors.push(`Cargo weight ${cargoWeight}kg exceeds vehicle capacity of ${vehicle.maxLoadKg}kg.`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  canDispatch
};
