export interface HostCity {
  id: string;
  name: string;
  country: "US" | "Canada" | "Mexico";
  stadium: string;
  coords: { lat: number; lng: number };
  transitOptions: string[];
}

export const hostCities: HostCity[] = [
  {
    id: "seattle",
    name: "Seattle",
    country: "US",
    stadium: "Lumen Field",
    coords: { lat: 47.5952, lng: -122.3316 },
    transitOptions: ["Link Light Rail", "Sounder Train", "Metro Bus", "Seattle Ferry"],
  },
  {
    id: "vancouver",
    name: "Vancouver",
    country: "Canada",
    stadium: "BC Place",
    coords: { lat: 49.2768, lng: -123.1120 },
    transitOptions: ["SkyTrain", "SeaBus", "West Coast Express", "TransLink Bus"],
  },
  {
    id: "toronto",
    name: "Toronto",
    country: "Canada",
    stadium: "BMO Field",
    coords: { lat: 43.6332, lng: -79.4186 },
    transitOptions: ["TTC Subway", "GO Transit", "UP Express", "TTC Streetcar"],
  },
  {
    id: "san-francisco",
    name: "San Francisco Bay Area",
    country: "US",
    stadium: "Levi's Stadium",
    coords: { lat: 37.4033, lng: -121.9698 },
    transitOptions: ["VTA Light Rail", "Caltrain", "BART", "VTA Bus"],
  },
  {
    id: "los-angeles",
    name: "Los Angeles",
    country: "US",
    stadium: "SoFi Stadium",
    coords: { lat: 33.9535, lng: -118.3390 },
    transitOptions: ["Metro Rail (K Line)", "Metro Bus", "SoFi Stadium Shuttle"],
  },
  {
    id: "dallas",
    name: "Dallas",
    country: "US",
    stadium: "AT&T Stadium",
    coords: { lat: 32.7473, lng: -97.0945 },
    transitOptions: ["TRE Train", "DART Light Rail", "Arlington On-Demand Transit"],
  },
  {
    id: "houston",
    name: "Houston",
    country: "US",
    stadium: "NRG Stadium",
    coords: { lat: 29.6847, lng: -95.4107 },
    transitOptions: ["METRORail (Red Line)", "METRO Bus"],
  },
  {
    id: "kansas-city",
    name: "Kansas City",
    country: "US",
    stadium: "Arrowhead Stadium",
    coords: { lat: 39.0489, lng: -94.4839 },
    transitOptions: ["KCATA Bus", "RideKC Shuttle"],
  },
  {
    id: "atlanta",
    name: "Atlanta",
    country: "US",
    stadium: "Mercedes-Benz Stadium",
    coords: { lat: 33.7573, lng: -84.4010 },
    transitOptions: ["MARTA Rail (Blue/Green Line)", "MARTA Bus", "Atlanta Streetcar"],
  },
  {
    id: "miami",
    name: "Miami",
    country: "US",
    stadium: "Hard Rock Stadium",
    coords: { lat: 25.9580, lng: -80.2389 },
    transitOptions: ["Metrobus", "Tri-Rail Shuttle", "Brightline Shuttle"],
  },
  {
    id: "philadelphia",
    name: "Philadelphia",
    country: "US",
    stadium: "Lincoln Financial Field",
    coords: { lat: 39.9008, lng: -75.1674 },
    transitOptions: ["SEPTA Broad Street Line", "SEPTA Bus"],
  },
  {
    id: "new-york-new-jersey",
    name: "New York/New Jersey",
    country: "US",
    stadium: "MetLife Stadium",
    coords: { lat: 40.8128, lng: -74.0742 },
    transitOptions: ["NJ Transit Rail", "Coach USA Bus", "MTA Subway connection"],
  },
  {
    id: "boston",
    name: "Boston",
    country: "US",
    stadium: "Gillette Stadium",
    coords: { lat: 42.0909, lng: -71.2643 },
    transitOptions: ["MBTA Commuter Rail (Foxboro Station)", "Gillette Stadium Shuttle"],
  },
  {
    id: "mexico-city",
    name: "Mexico City",
    country: "Mexico",
    stadium: "Estadio Azteca",
    coords: { lat: 19.3029, lng: -99.1505 },
    transitOptions: ["Tren Ligero (Light Rail)", "Metrobus", "CDMX Metro"],
  },
  {
    id: "guadalajara",
    name: "Guadalajara",
    country: "Mexico",
    stadium: "Estadio Akron",
    coords: { lat: 20.6819, lng: -103.4626 },
    transitOptions: ["Mi Macro Periférico (BRT)", "Guadalajara Metro", "Sitren Bus"],
  },
  {
    id: "monterrey",
    name: "Monterrey",
    country: "Mexico",
    stadium: "Estadio BBVA",
    coords: { lat: 25.6698, lng: -100.2447 },
    transitOptions: ["Metrorrey (Line 1)", "Transmetro Bus"],
  },
];
