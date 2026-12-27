// Core BloodSync Domain Logic (ported verbatim from OG PHP backend)

export const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

// Medical ABO & Rh Blood Compatibility Mapping (recipient -> compatible donor types)
export const BLOOD_COMPATIBILITY = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};

export function getCompatibleDonorTypes(recipientType) {
  return BLOOD_COMPATIBILITY[recipientType] || [recipientType];
}

// Haversine formula: great-circle distance in kilometers
export function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(Number(lat1)) ||
    Number.isNaN(Number(lng1)) ||
    Number.isNaN(Number(lat2)) ||
    Number.isNaN(Number(lng2))
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return Math.round(R * c * 10) / 10;
}

// Port of check_availability.php ranking logic
export function findAvailableCenters({
  centers,
  city = 'All',
  bloodType = '',
  units = 1,
  lat = null,
  lng = null,
}) {
  const compatible = bloodType ? getCompatibleDonorTypes(bloodType) : null;

  const results = [];
  for (const center of centers) {
    const distanceKm =
      lat != null && lng != null
        ? haversineKm(lat, lng, center.latitude, center.longitude)
        : null;

    const cityMatches =
      !city || city === 'All' || center.city?.toLowerCase() === city.toLowerCase();

    if (lat != null && lng != null && city && city !== 'All') {
      if (!cityMatches && (distanceKm == null || distanceKm > 60)) continue;
    } else if (!cityMatches) {
      continue;
    }

    if (!bloodType) {
      const totalUnits = Object.values(center.stock || {}).reduce(
        (sum, n) => sum + Number(n || 0),
        0
      );
      results.push({ ...center, distanceKm, totalUnits, matchedType: null, matchedUnits: totalUnits });
      continue;
    }

    // Exact match first, then compatible fallback
    let bestType = null;
    let bestUnits = 0;
    for (const cType of compatible) {
      const available = Number(center.stock?.[cType] || 0);
      if (available >= units) {
        bestType = cType;
        bestUnits = available;
        break;
      }
    }

    if (bestType) {
      results.push({
        ...center,
        distanceKm,
        matchedType: bestType,
        matchedUnits: bestUnits,
        isExactMatch: bestType === bloodType,
      });
    }
  }

  return results.sort((a, b) => {
    if (bloodType) {
      if (a.isExactMatch !== b.isExactMatch) return a.isExactMatch ? -1 : 1;
    }
    if (a.distanceKm != null && b.distanceKm != null && a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return (b.matchedUnits || 0) - (a.matchedUnits || 0);
  });
}

// Port of export_csv.php formula-injection sanitizer
export function sanitizeCsvCell(val) {
  if (typeof val === 'string' && val.length > 0 && '=+-@|\t\r'.includes(val[0])) {
    return `'${val}`;
  }
  return val ?? '';
}

export function exportReportCsv({ centerName = 'BloodSync', inventory = [], donations = [] }) {
  const escape = (v) => `"${String(sanitizeCsvCell(v)).replace(/"/g, '""')}"`;
  const lines = [];
  lines.push(['--- BLOOD INVENTORY ---'].map(escape).join(','));
  lines.push(['Blood Type', 'Units Available'].map(escape).join(','));
  for (const row of inventory) {
    lines.push([row.blood_type, Number(row.units || 0)].map(escape).join(','));
  }
  lines.push('');
  lines.push(['--- DONOR RECORDS ---'].map(escape).join(','));
  lines.push(['Donor Name', 'Phone Number', 'Blood Type', 'Units', 'Status', 'Date'].map(escape).join(','));
  for (const d of donations) {
    lines.push(
      [
        d.name || '',
        d.phone || '',
        d.blood_type || '',
        Number(d.units || 1),
        d.status || 'pending',
        d.created_at ? new Date(d.created_at).toLocaleString() : '',
      ]
        .map(escape)
        .join(',')
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = centerName.replace(/[^a-zA-Z0-9]/g, '_');
  a.href = url;
  a.download = `BloodSync_${safeName}_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
