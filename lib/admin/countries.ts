// Cloudflare RUM віддає назву країни, а не ISO-код. Для прапорців маємо невеликий довідник
// поширених країн; для решти чесно показуємо нейтральний глобус.
const CODES: Record<string, string> = {
  "Ukraine": "UA", "Poland": "PL", "Germany": "DE", "United States": "US", "United Kingdom": "GB",
  "Canada": "CA", "France": "FR", "Spain": "ES", "Italy": "IT", "Netherlands": "NL",
  "Czechia": "CZ", "Czech Republic": "CZ", "Slovakia": "SK", "Austria": "AT", "Switzerland": "CH",
  "Sweden": "SE", "Norway": "NO", "Denmark": "DK", "Finland": "FI", "Ireland": "IE",
  "Portugal": "PT", "Belgium": "BE", "Romania": "RO", "Bulgaria": "BG", "Hungary": "HU",
  "Moldova": "MD", "Lithuania": "LT", "Latvia": "LV", "Estonia": "EE", "Georgia": "GE",
  "Turkey": "TR", "Türkiye": "TR", "Israel": "IL", "United Arab Emirates": "AE", "Saudi Arabia": "SA",
  "India": "IN", "Japan": "JP", "South Korea": "KR", "China": "CN", "Singapore": "SG",
  "Australia": "AU", "New Zealand": "NZ", "Brazil": "BR", "Argentina": "AR", "Mexico": "MX",
  "Chile": "CL", "Colombia": "CO", "South Africa": "ZA", "Egypt": "EG", "Morocco": "MA",
  "Nigeria": "NG", "Kenya": "KE", "Greece": "GR", "Croatia": "HR", "Serbia": "RS",
  "Slovenia": "SI", "Bosnia and Herzegovina": "BA", "North Macedonia": "MK", "Albania": "AL",
  "Armenia": "AM", "Azerbaijan": "AZ", "Kazakhstan": "KZ", "Uzbekistan": "UZ", "Cyprus": "CY",
  "Malta": "MT", "Luxembourg": "LU", "Iceland": "IS", "Thailand": "TH", "Vietnam": "VN",
  "Indonesia": "ID", "Malaysia": "MY", "Philippines": "PH", "Pakistan": "PK", "Bangladesh": "BD",
  "Hong Kong": "HK", "Taiwan": "TW", "Costa Rica": "CR", "Uruguay": "UY", "Peru": "PE",
};

export function countryCode(name: string): string | null {
  return CODES[name.trim()] ?? null;
}

export function flagFor(name: string): string {
  const code = countryCode(name);
  if (!code) return "🌐";
  return String.fromCodePoint(...Array.from(code, (letter) => 127397 + letter.charCodeAt(0)));
}
