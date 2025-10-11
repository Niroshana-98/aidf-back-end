import "dotenv/config";
import connectDB from "./infrastructure/db";
import Hotel from "./infrastructure/entities/Hotel";
import Location from "./infrastructure/entities/Location";
import { generateEmbedding } from "./application/utils/embeddings";
import Stripe from "stripe";

// Initialize Stripe
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2025-09-30.clover",
});

// Image URLs
const IMAGES = [
  "https://cf.bstatic.com/xdata/images/hotel/max1280x900/297840629.jpg?k=d20e005d5404a7bea91cb5fe624842f72b27867139c5d65700ab7f69396026ce&o=&hp=1",
  "https://cf.bstatic.com/xdata/images/hotel/max1280x900/596257607.jpg?k=0b513d8fca0734c02a83d558cbad7f792ef3ac900fd42c7d783f31ab94b4062c&o=&hp=1",
  "https://cf.bstatic.com/xdata/images/hotel/max1280x900/308797093.jpg?k=3a35a30f15d40ced28afacf4b6ae81ea597a43c90c274194a08738f6e760b596&o=&hp=1",
  "https://cf.bstatic.com/xdata/images/hotel/max1280x900/84555265.jpg?k=ce7c3c699dc591b8fbac1a329b5f57247cfa4d13f809c718069f948a4df78b54&o=&hp=1",
];

// Amenities pool
const AMENITY_OPTIONS = [
  "Free WiFi",
  "Swimming Pool",
  "Spa & Wellness",
  "Fitness Center",
  "Restaurant",
  "Bar/Lounge",
  "Room Service",
  "Airport Shuttle",
  "Parking",
  "Business Center",
  "Concierge",
  "Air Conditioning",
  "Pet Friendly",
  "Laundry Service",
  "24-Hour Front Desk",
];

// Room type options
const ROOM_TYPES = ["single", "double", "twin", "suite", "deluxe", "presidential", "studio", "apartment"];

// Helper function to get random amenities
const getRandomAmenities = (min = 5, max = 10): string[] => {
  const count = Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffled = [...AMENITY_OPTIONS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

// Helper function to get random category
const getRandomCategory = (): string => {
  const categories = ["luxury", "boutique", "business", "resort", "budget"];
  return categories[Math.floor(Math.random() * categories.length)];
};

// Helper function to get random room type
const getRandomRoomType = (): string => {
  return ROOM_TYPES[Math.floor(Math.random() * ROOM_TYPES.length)];
};

// Helper function to get random max guests (1-4)
const getRandomMaxGuests = (): number => {
  return Math.floor(Math.random() * 4) + 1;
};

// Helper function to get random beds (1-3)
const getRandomBeds = (): number => {
  return Math.floor(Math.random() * 3) + 1;
};

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Helper function to create Stripe product and price
const createStripePrice = async (hotelName: string, price: number, hotelId: string) => {
  try {
    // Create a product
    const product = await stripe.products.create({
      name: hotelName,
      description: `Hotel booking for ${hotelName}`,
      metadata: {
        hotelId: hotelId,
      },
    });

    await delay(500);

    // Create a price for the product (price is per night)
    const stripePrice = await stripe.prices.create({
      product: product.id,
      unit_amount: Math.round(price * 100), // Convert to cents
      currency: "usd",
      metadata: {
        hotelId: hotelId,
      },
    });

    console.log(`✓ Created Stripe price for ${hotelName}: ${stripePrice.id}`);
    return stripePrice.id;
  } catch (error) {
    console.error(`✗ Failed to create Stripe price for ${hotelName}:`, error);
    throw error;
  }
};

// Hotels data with complete information
const hotelsData = [
  {
    name: "Grand Paris Vista",
    description: "In the heart of Paris, Grand Paris Vista layers Haussmann-era elegance with modern calm. Rooms feature plush bedding, marble bathrooms with rainfall showers, and soundproof windows opening to tree-lined boulevards. A rooftop terrace frames the Eiffel Tower; mornings begin with viennoiserie and café crème, evenings with Champagne at the salon bar.",
    location: "Paris, France",
    address: "125 Avenue des Champs-Élysées",
    city: "Paris",
    country: "France",
    latitude: 48.8566,
    longitude: 2.3522,
    price: 160,
    rating: 4.7,
    phoneNumber: "+33 1 42 89 10 10",
    email: "contact@grandparisvista.fr",
    totalRooms: 20,
  },
  {
    name: "Royal Lyon Harbor",
    description: "Set along Lyon's riverbanks, Royal Lyon Harbor overlooks the meeting of the Rhône and Saône. Rooms are restful and bright, with premium mattresses, deep showers, and balconies on select floors. Start with buttery praline brioche and strong coffee; end with Beaujolais at the wine lounge.",
    location: "Lyon, France",
    address: "45 Quai Charles de Gaulle",
    city: "Lyon",
    country: "France",
    latitude: 45.7640,
    longitude: 4.8357,
    price: 170,
    rating: 4.6,
    phoneNumber: "+33 4 72 40 45 45",
    email: "info@royallyonharbor.fr",
    totalRooms: 5,
  },
  {
    name: "Elegant Nice Gardens",
    description: "Moments from the Promenade des Anglais, Elegant Nice Gardens captures the Côte d'Azur's breezy charm. Sun-splashed rooms pair linen textures with pale timbers; windows open to citrus courtyards perfumed with jasmine. A rooftop plunge pool and bar set the scene for golden-hour spritzes.",
    location: "Nice, France",
    address: "28 Promenade des Anglais",
    city: "Nice",
    country: "France",
    latitude: 43.7102,
    longitude: 7.2620,
    price: 180,
    rating: 4.5,
    phoneNumber: "+33 4 93 16 64 00",
    email: "reservations@elegantnice.fr",
    totalRooms: 5,
  },
  {
    name: "Majestic Bordeaux Plaza",
    description: "In stately Bordeaux, Majestic Bordeaux Plaza blends understated grandeur with wine-country warmth. Wrought-iron balconies, oak accents, and velvet seating soften spacious rooms; bathrooms feature walk-in rain showers and generous vanities. Tastings in the cellar spotlight regional châteaux.",
    location: "Bordeaux, France",
    address: "12 Place de la Comédie",
    city: "Bordeaux",
    country: "France",
    latitude: 44.8378,
    longitude: -0.5792,
    price: 190,
    rating: 4.6,
    phoneNumber: "+33 5 56 90 90 90",
    email: "welcome@majesticbordeaux.fr",
    totalRooms: 10,
  },
  {
    name: "Serene Marseille Palace",
    description: "Facing the Vieux Port, Serene Marseille Palace carries a breezy, maritime spirit. Rooms echo the sea with soft blues and natural fibers; many open onto balconies with harbor glimpses. The terrace restaurant celebrates Provençal seafood and sun-soaked vegetables.",
    location: "Marseille, France",
    address: "8 Quai du Port",
    city: "Marseille",
    country: "France",
    latitude: 43.2965,
    longitude: 5.3698,
    price: 200,
    rating: 4.4,
    phoneNumber: "+33 4 91 15 59 00",
    email: "contact@serenepalace.fr",
    totalRooms: 10,
  },
  {
    name: "Vibrant Toulouse Retreat",
    description: "In Toulouse's pink-brick heart, Vibrant Toulouse Retreat mixes playful color with soothing textures. Quiet rooms offer plush beds, blackout drapes, rainfall showers, and thoughtful storage. Start the day under courtyard palms with flaky pastries.",
    location: "Toulouse, France",
    address: "33 Place du Capitole",
    city: "Toulouse",
    country: "France",
    latitude: 43.6047,
    longitude: 1.4442,
    price: 210,
    rating: 4.5,
    phoneNumber: "+33 5 61 23 23 23",
    email: "stay@toulouseretreat.fr",
    totalRooms: 25,
  },
  {
    name: "Urban Sydney Lodge",
    description: "Overlooking glittering harbor inlets, Urban Sydney Lodge brings a polished coastal mood to spacious, light-filled rooms. Expect premium bedding, walk-in showers, and quiet climate control. The infinity pool and deck stretch into long, sunny afternoons.",
    location: "Sydney, Australia",
    address: "88 Circular Quay",
    city: "Sydney",
    country: "Australia",
    latitude: -33.8688,
    longitude: 151.2093,
    price: 300,
    rating: 4.8,
    phoneNumber: "+61 2 9250 6000",
    email: "hello@urbansydney.com.au",
    totalRooms: 50,
  },
  {
    name: "Coastal Melbourne Suites",
    description: "Tucked near laneways and galleries, Coastal Melbourne Suites combines apartment-style convenience with boutique charm. Suites include kitchenettes, deep sofas, and espresso setups; windows frame river light and city textures.",
    location: "Melbourne, Australia",
    address: "201 Southbank Boulevard",
    city: "Melbourne",
    country: "Australia",
    latitude: -37.8136,
    longitude: 144.9631,
    price: 280,
    rating: 4.7,
    phoneNumber: "+61 3 9690 5888",
    email: "info@coastalmelbourne.com.au",
    totalRooms: 30,
  },
  {
    name: "Heritage Brisbane Resort",
    description: "Beside the Brisbane River, Heritage Brisbane Resort leans into subtropical ease: palm-dappled courtyards, a lagoon-style pool with cabanas, and breezy verandas. Sunlit rooms feature plush beds, rainfall showers, and intuitive tech.",
    location: "Brisbane, Australia",
    address: "155 George Street",
    city: "Brisbane",
    country: "Australia",
    latitude: -27.4698,
    longitude: 153.0251,
    price: 260,
    rating: 4.6,
    phoneNumber: "+61 7 3221 3222",
    email: "reservations@heritagebrisbane.com.au",
    totalRooms: 40,
  },
  {
    name: "Panorama Perth Inn",
    description: "Watching sunsets over the Swan River, Panorama Perth Inn layers bright timbers, linen textures, and abundant daylight. A rooftop cinema and petite plunge pool set a playful tone; the terrace café serves seasonal plates and excellent coffee.",
    location: "Perth, Australia",
    address: "45 Barrack Street",
    city: "Perth",
    country: "Australia",
    latitude: -31.9505,
    longitude: 115.8605,
    price: 240,
    rating: 4.5,
    phoneNumber: "+61 8 9220 8888",
    email: "stay@panoramaperth.com.au",
    totalRooms: 10,
  },
  {
    name: "Grand Adelaide Residence",
    description: "Grand Adelaide Residence sits between leafy parklands and the bustling Central Market, pairing contemporary calm with South Australian warmth. Spacious rooms feature plush bedding, rain showers, and Juliet balconies on select floors.",
    location: "Adelaide, Australia",
    address: "78 North Terrace",
    city: "Adelaide",
    country: "Australia",
    latitude: -34.9285,
    longitude: 138.6007,
    price: 230,
    rating: 4.4,
    phoneNumber: "+61 8 8212 5000",
    email: "welcome@grandadelaide.com.au",
    totalRooms: 5,
  },
  {
    name: "Royal Gold Coast Vista",
    description: "Beach mornings and golden-hour evenings frame days at Royal Gold Coast Vista. Wake to the hush of surf, step onto the boardwalk, and claim a cabana by the palm‑lined pool. Rooms are light and coastal, some with balconies and daybeds.",
    location: "Gold Coast, Australia",
    address: "3240 Surfers Paradise Boulevard",
    city: "Gold Coast",
    country: "Australia",
    latitude: -28.0167,
    longitude: 153.4000,
    price: 250,
    rating: 4.6,
    phoneNumber: "+61 7 5592 8100",
    email: "info@royalgoldcoast.com.au",
    totalRooms: 7,
  },
  {
    name: "Elegant Tokyo Harbor",
    description: "Sleek lines and quiet light define Elegant Tokyo Harbor, gazing across Tokyo Bay. Rooms offer deep soaking tubs, blackout serenity, and floor‑to‑ceiling windows with skyline or water views. A tea lounge hosts afternoon rituals.",
    location: "Tokyo, Japan",
    address: "1-9-1 Higashi-Shinagawa, Shinagawa",
    city: "Tokyo",
    country: "Japan",
    latitude: 35.6762,
    longitude: 139.6503,
    price: 320,
    rating: 4.8,
    phoneNumber: "+81 3 5479 4611",
    email: "contact@eleganttokyoharbor.jp",
    totalRooms: 20,
  },
  {
    name: "Majestic Osaka Gardens",
    description: "A tranquil courtyard anchors Majestic Osaka Gardens, moments from Dotonbori's bright signs. Rooms are spacious by local standards, with plush bedding, rainfall showers, and thoughtful wardrobes. Slip into onsen‑style suites to unwind.",
    location: "Osaka, Japan",
    address: "3-6-36 Nakanoshima, Kita",
    city: "Osaka",
    country: "Japan",
    latitude: 34.6937,
    longitude: 135.5023,
    price: 290,
    rating: 4.7,
    phoneNumber: "+81 6 6447 1111",
    email: "reservations@majesticosaka.jp",
    totalRooms: 16,
  },
  {
    name: "Serene Kyoto Plaza",
    description: "Near lantern‑lit alleys and temple paths, Serene Kyoto Plaza favors natural woods, woven textures, and low, contemplative lighting. Rooms provide tatami‑inspired touches, soaking tubs, and exceptional sound insulation for deep rest.",
    location: "Kyoto, Japan",
    address: "644-2 Sanjusangendo, Higashiyama",
    city: "Kyoto",
    country: "Japan",
    latitude: 35.0116,
    longitude: 135.7681,
    price: 280,
    rating: 4.7,
    phoneNumber: "+81 75 541 3300",
    email: "info@serenekyoto.jp",
    totalRooms: 5,
  },
  {
    name: "Vibrant Sapporo Palace",
    description: "Vibrant Sapporo Palace embraces northern seasons. After ski days or park picnics, restore in hot‑stone baths and a cedar‑scented sauna. Rooms are snug yet elevated, with plush duvets, humidifiers, and blackout calm.",
    location: "Sapporo, Japan",
    address: "2-5 Kita 5-jo Nishi, Chuo",
    city: "Sapporo",
    country: "Japan",
    latitude: 43.0642,
    longitude: 141.3469,
    price: 240,
    rating: 4.5,
    phoneNumber: "+81 11 232 1111",
    email: "stay@vibrantsapporo.jp",
    totalRooms: 11,
  },
  {
    name: "Urban Fukuoka Retreat",
    description: "By canals and leafy promenades, Urban Fukuoka Retreat places ramen counters, seafood markets, and waterfront walks moments away. Rooms feature generous showers, plush beds, and airy palettes for relaxed mornings.",
    location: "Fukuoka, Japan",
    address: "2-2-1 Hakataeki-Higashi, Hakata",
    city: "Fukuoka",
    country: "Japan",
    latitude: 33.5904,
    longitude: 130.4017,
    price: 230,
    rating: 4.4,
    phoneNumber: "+81 92 431 1211",
    email: "contact@urbanfukuoka.jp",
    totalRooms: 12,
  },
  {
    name: "Coastal Yokohama Lodge",
    description: "Facing Minato Mirai, Coastal Yokohama Lodge brings ferris‑wheel vistas, harbor strolls, and breezy rooms with floor‑to‑ceiling glass. Families appreciate an airy playroom and interconnecting suites; couples linger on balconies as ships slide by.",
    location: "Yokohama, Japan",
    address: "2-1-1 Minato Mirai, Nishi",
    city: "Yokohama",
    country: "Japan",
    latitude: 35.4437,
    longitude: 139.6380,
    price: 260,
    rating: 4.6,
    phoneNumber: "+81 45 221 1111",
    email: "info@coastalyokohama.jp",
    totalRooms: 14,
  },
  {
    name: "Heritage New York Suites",
    description: "Rising above Fifth Avenue, Heritage New York Suites pairs skyline views with soundproof serenity. Studio-style suites blend mid‑century lines with rich woods and plush textiles; marble bathrooms feature walk‑in rain showers.",
    location: "New York, United States",
    address: "455 Fifth Avenue",
    city: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.0060,
    price: 350,
    rating: 4.9,
    phoneNumber: "+1 212 755 1200",
    email: "reservations@heritagenewyork.com",
    totalRooms: 15,
  },
  {
    name: "Panorama Los Angeles Resort",
    description: "With hillside views stretching to the Hollywood sign, Panorama Los Angeles Resort feels like a private, sun‑drenched escape. Poolside cabanas, a palm‑lined terrace, and a market‑fresh restaurant set an easy rhythm.",
    location: "Los Angeles, United States",
    address: "9500 Wilshire Boulevard",
    city: "Los Angeles",
    country: "United States",
    latitude: 34.0522,
    longitude: -118.2437,
    price: 310,
    rating: 4.7,
    phoneNumber: "+1 310 275 5200",
    email: "welcome@panoramala.com",
    totalRooms: 19,
  },
  {
    name: "Grand Chicago Inn",
    description: "Steps from the Riverwalk, Grand Chicago Inn marries Midwestern warmth with modern polish. Rooms are generous, with plush beds, deep soaking tubs, and city views through tall windows. The indoor pool and sauna make winters comfortable.",
    location: "Chicago, United States",
    address: "120 East Delaware Place",
    city: "Chicago",
    country: "United States",
    latitude: 41.8781,
    longitude: -87.6298,
    price: 300,
    rating: 4.6,
    phoneNumber: "+1 312 787 2200",
    email: "info@grandchicago.com",
    totalRooms: 15,
  },
  {
    name: "Royal Miami Residence",
    description: "Royal Miami Residence captures South Beach energy with pastel umbrellas, a palm‑ringed pool, and a beach club minutes away. Suites are breezy and light, with terrazzo accents, rainfall showers, and blackout calm.",
    location: "Miami, United States",
    address: "1701 Collins Avenue",
    city: "Miami",
    country: "United States",
    latitude: 25.7617,
    longitude: -80.1918,
    price: 270,
    rating: 4.5,
    phoneNumber: "+1 305 604 5070",
    email: "stay@royalmiami.com",
    totalRooms: 16,
  },
  {
    name: "Elegant San Francisco Vista",
    description: "Perched above the bay, Elegant San Francisco Vista offers sweeping water views and calm interiors tuned to the city's microclimates. Expect plush bedding, soft throws, radiant bathroom heat, and mist‑friendly ventilation.",
    location: "San Francisco, United States",
    address: "500 Post Street",
    city: "San Francisco",
    country: "United States",
    latitude: 37.7749,
    longitude: -122.4194,
    price: 330,
    rating: 4.7,
    phoneNumber: "+1 415 771 1400",
    email: "reservations@elegantsf.com",
    totalRooms: 14,
  },
  {
    name: "Majestic Seattle Harbor",
    description: "Majestic Seattle Harbor overlooks working piers and ferry crossings on the sound. Rooms celebrate Pacific Northwest textures—wool throws, cedar accents, and cozy lighting—framed by big windows and moody skies.",
    location: "Seattle, United States",
    address: "1000 First Avenue",
    city: "Seattle",
    country: "United States",
    latitude: 47.6062,
    longitude: -122.3321,
    price: 290,
    rating: 4.6,
    phoneNumber: "+1 206 621 1700",
    email: "contact@majesticseattle.com",
    totalRooms: 13,
  },
  {
    name: "Serene Rome Gardens",
    description: "Serene Rome Gardens settles into vine-draped lanes near sunlit piazzas and baroque fountains. A leafy courtyard hosts long breakfasts and evening spritzes, while a rooftop reveals terracotta rooftops and domes.",
    location: "Rome, Italy",
    address: "Via Veneto 125",
    city: "Rome",
    country: "Italy",
    latitude: 41.9028,
    longitude: 12.4964,
    price: 260,
    rating: 4.7,
    phoneNumber: "+39 06 478901",
    email: "info@serenerome.it",
    totalRooms: 11,
  },
  {
    name: "Vibrant Milan Plaza",
    description: "Next to fashion houses and design studios, Vibrant Milan Plaza merges modern glamour with welcoming ease. The cocktail bar serves aperitivo with house-made bites; the kitchen celebrates northern Italian flavors with a fresh twist.",
    location: "Milan, Italy",
    address: "Via Manzoni 31",
    city: "Milan",
    country: "Italy",
    latitude: 45.4642,
    longitude: 9.1900,
    price: 270,
    rating: 4.6,
    phoneNumber: "+39 02 88211",
    email: "reservations@vibrantmilan.it",
    totalRooms: 12,
  },
  {
    name: "Urban Venice Palace",
    description: "On a quiet canal with a private jetty, Urban Venice Palace offers a refined hideaway minutes from the bustle. Glide by gondola to dinner, then return to candlelit dining and softly lit salons.",
    location: "Venice, Italy",
    address: "Sestiere San Marco 1243",
    city: "Venice",
    country: "Italy",
    latitude: 45.4408,
    longitude: 12.3155,
    price: 280,
    rating: 4.6,
    phoneNumber: "+39 041 5200555",
    email: "welcome@urbanvenice.it",
    totalRooms: 5,
  },
  {
    name: "Coastal Florence Retreat",
    description: "Coastal Florence Retreat gazes toward the Arno and artisan studios. Mornings bring terrace breakfasts and cappuccinos; afternoons drift between galleries and a petite spa with steam.",
    location: "Florence, Italy",
    address: "Lungarno Acciaiuoli 14",
    city: "Florence",
    country: "Italy",
    latitude: 43.7696,
    longitude: 11.2558,
    price: 250,
    rating: 4.5,
    phoneNumber: "+39 055 27151",
    email: "info@coastalflorence.it",
    totalRooms: 5,
  },
  {
    name: "Heritage Naples Lodge",
    description: "Heritage Naples Lodge peers across the bay to Vesuvius, blending rustic arches with soothing modern comforts. Rooms offer generous beds, balconies, and breezy air; bathrooms feature rain showers and local stone.",
    location: "Naples, Italy",
    address: "Via Partenope 48",
    city: "Naples",
    country: "Italy",
    latitude: 40.8518,
    longitude: 14.2681,
    price: 230,
    rating: 4.4,
    phoneNumber: "+39 081 7640111",
    email: "stay@heritagenaples.it",
    totalRooms: 1,
  },
  {
    name: "Panorama Turin Suites",
    description: "Beneath Alpine horizons, Panorama Turin Suites presents wide-windowed rooms, snug reading corners, and winter-ready comforts. A chocolate lounge and evening cinema space become cozy rituals.",
    location: "Turin, Italy",
    address: "Via Roma 101",
    city: "Turin",
    country: "Italy",
    latitude: 45.0703,
    longitude: 7.6869,
    price: 240,
    rating: 4.5,
    phoneNumber: "+39 011 5571",
    email: "contact@panoramaturin.it",
    totalRooms: 11,
  },
  {
    name: "Grand Barcelona Resort",
    description: "Grand Barcelona Resort rises within the Eixample grid, where a rooftop pool and terrace watch the city's geometry fade into sea breezes. Tapas flow alongside natural wines in the bar.",
    location: "Barcelona, Spain",
    address: "Passeig de Gràcia 38",
    city: "Barcelona",
    country: "Spain",
    latitude: 41.3851,
    longitude: 2.1734,
    price: 300,
    rating: 4.8,
    phoneNumber: "+34 93 467 4780",
    email: "info@grandbarcelona.es",
    totalRooms: 17,
  },
  {
    name: "Royal Madrid Inn",
    description: "Near Retiro Park and grand boulevards, Royal Madrid Inn pairs marble poise with lively city rhythm. Rooms are quiet and cool, with plush bedding and powerful showers. The bar hosts a daily vermouth hour.",
    location: "Madrid, Spain",
    address: "Paseo de la Castellana 49",
    city: "Madrid",
    country: "Spain",
    latitude: 40.4168,
    longitude: -3.7038,
    price: 270,
    rating: 4.6,
    phoneNumber: "+34 91 337 8200",
    email: "reservations@royalmadrid.es",
    totalRooms: 14,
  },
  {
    name: "Elegant Seville Residence",
    description: "Fragrant with orange blossom, Elegant Seville Residence gathers courtyards and arcades around a lantern-lit heart. Rooms stay cool and quiet with carved wood, patterned tiles, and plush beds.",
    location: "Seville, Spain",
    address: "Calle San Fernando 2",
    city: "Seville",
    country: "Spain",
    latitude: 37.3891,
    longitude: -5.9845,
    price: 250,
    rating: 4.5,
    phoneNumber: "+34 95 422 2850",
    email: "welcome@elegantseville.es",
    totalRooms: 15,
  },
  {
    name: "Majestic Valencia Vista",
    description: "Neighboring the City of Arts and Sciences, Majestic Valencia Vista marries futuristic curves with Mediterranean ease. Borrow bikes for the Turia gardens, then cool off in the rooftop pool.",
    location: "Valencia, Spain",
    address: "Avenida de las Cortes Valencianas 58",
    city: "Valencia",
    country: "Spain",
    latitude: 39.4699,
    longitude: -0.3763,
    price: 260,
    rating: 4.6,
    phoneNumber: "+34 96 330 5000",
    email: "info@majesticvalencia.es",
    totalRooms: 13,
  },
  {
    name: "Serene Granada Harbor",
    description: "With the Alhambra's outline beyond, Serene Granada Harbor blends Moorish motifs with contemporary calm. Rooms offer plush beds, deep showers, and quiet air for afternoon siestas.",
    location: "Granada, Spain",
    address: "Paseo del Violón 7",
    city: "Granada",
    country: "Spain",
    latitude: 37.1773,
    longitude: -3.5986,
    price: 230,
    rating: 4.4,
    phoneNumber: "+34 958 221 200",
    email: "stay@serenagranada.es",
    totalRooms: 9,
  },
  {
    name: "Vibrant Bilbao Gardens",
    description: "Vibrant Bilbao Gardens rests by the river, footsteps from the Guggenheim's shimmering curves. Inside, greenery softens modern lines; rooms are restful, with plush bedding, blackout curtains, and generous showers.",
    location: "Bilbao, Spain",
    address: "Alameda Mazarredo 61",
    city: "Bilbao",
    country: "Spain",
    latitude: 43.2630,
    longitude: -2.9350,
    price: 240,
    rating: 4.5,
    phoneNumber: "+34 94 423 7700",
    email: "contact@vibrantbilbao.es",
    totalRooms: 11,
  },
  {
    name: "Urban London Plaza",
    description: "Urban London Plaza places you by the Thames, theaters, and markets, while preserving hush and calm within. Rooms feature plush beds, walk‑in showers, heated floors, and soft lighting for unwinding.",
    location: "London, United Kingdom",
    address: "1 Aldwych, Covent Garden",
    city: "London",
    country: "United Kingdom",
    latitude: 51.5074,
    longitude: -0.1278,
    price: 320,
    rating: 4.8,
    phoneNumber: "+44 20 7300 1000",
    email: "reservations@urbanlondon.co.uk",
    totalRooms: 15,
  },
  {
    name: "Coastal Manchester Palace",
    description: "Coastal Manchester Palace nods to canals and music halls with industrial‑chic details and generous comfort. Rain‑friendly touches—drying racks, cozy robes, and comforting tea—make city showers welcome.",
    location: "Manchester, United Kingdom",
    address: "Peter Street, City Centre",
    city: "Manchester",
    country: "United Kingdom",
    latitude: 53.4808,
    longitude: -2.2426,
    price: 270,
    rating: 4.6,
    phoneNumber: "+44 161 288 1234",
    email: "info@coastalmanchester.co.uk",
    totalRooms: 15,
  },
  {
    name: "Heritage Edinburgh Retreat",
    description: "Overlooking castle ridges and cobbled closes, Heritage Edinburgh Retreat offers tartan touches, afternoon tea, and a whisky snug with curated flights. Rooms feel warm and layered, with wool throws and deep mattresses.",
    location: "Edinburgh, United Kingdom",
    address: "1 Princes Street",
    city: "Edinburgh",
    country: "United Kingdom",
    latitude: 55.9533,
    longitude: -3.1883,
    price: 260,
    rating: 4.6,
    phoneNumber: "+44 131 556 2414",
    email: "stay@heritageedinburgh.co.uk",
    totalRooms: 10,
  },
  {
    name: "Panorama Bristol Lodge",
    description: "Along the harborside, Panorama Bristol Lodge blends maritime heritage with playful design. Rooms frame bridge and water views; families appreciate spacious layouts and thoughtful kid amenities.",
    location: "Bristol, United Kingdom",
    address: "Broad Quay, Harbourside",
    city: "Bristol",
    country: "United Kingdom",
    latitude: 51.4545,
    longitude: -2.5879,
    price: 240,
    rating: 4.5,
    phoneNumber: "+44 117 925 5100",
    email: "welcome@panoramabristol.co.uk",
    totalRooms: 10,
  },
  {
    name: "Grand Liverpool Suites",
    description: "Grand Liverpool Suites faces the Mersey, weaving the city's musical heritage through lounges and suites. Expect generous beds, rainfall showers, kitchenettes in many rooms, and hushed acoustics for deep rest.",
    location: "Liverpool, United Kingdom",
    address: "Water Street, City Centre",
    city: "Liverpool",
    country: "United Kingdom",
    latitude: 53.4084,
    longitude: -2.9916,
    price: 250,
    rating: 4.5,
    phoneNumber: "+44 151 236 1889",
    email: "info@grandliverpool.co.uk",
    totalRooms: 12,
  },
  {
    name: "Royal Birmingham Resort",
    description: "Royal Birmingham Resort neighbors canals and the Jewellery Quarter, pairing modern ease with crafted details. Rooms deliver plush bedding, walk‑in showers, and flexible desks.",
    location: "Birmingham, United Kingdom",
    address: "Broad Street, City Centre",
    city: "Birmingham",
    country: "United Kingdom",
    latitude: 52.4862,
    longitude: -1.8904,
    price: 230,
    rating: 4.4,
    phoneNumber: "+44 121 643 1003",
    email: "stay@royalbirmingham.co.uk",
    totalRooms: 10,
  },
  {
    name: "Elegant Toronto Inn",
    description: "Overlooking the CN Tower and lakefront, Elegant Toronto Inn connects easily to PATH for winter convenience. Rooms provide plush duvets, espresso machines, heated bathroom floors, and serene lighting.",
    location: "Toronto, Canada",
    address: "100 Front Street West",
    city: "Toronto",
    country: "Canada",
    latitude: 43.6532,
    longitude: -79.3832,
    price: 280,
    rating: 4.7,
    phoneNumber: "+1 416 869 1600",
    email: "reservations@eleganttoronto.ca",
    totalRooms: 15,
  },
  {
    name: "Majestic Vancouver Residence",
    description: "Between mountains and ocean, Majestic Vancouver Residence invites movement and stillness. Borrow seawall bikes, stretch in morning yoga, and return to a pool ringed by evergreens.",
    location: "Vancouver, Canada",
    address: "1038 Canada Place",
    city: "Vancouver",
    country: "Canada",
    latitude: 49.2827,
    longitude: -123.1207,
    price: 270,
    rating: 4.6,
    phoneNumber: "+1 604 662 1900",
    email: "info@majesticvancouver.ca",
    totalRooms: 15,
  },
  {
    name: "Serene Montreal Vista",
    description: "Serene Montreal Vista blends European charm with North American ease in cobblestoned quarters. Suites feel layered and warm, with plush rugs, soft lighting, and blackout drapes.",
    location: "Montreal, Canada",
    address: "1228 Sherbrooke Street West",
    city: "Montreal",
    country: "Canada",
    latitude: 45.5017,
    longitude: -73.5673,
    price: 250,
    rating: 4.5,
    phoneNumber: "+1 514 285 1450",
    email: "welcome@serenemontreal.ca",
    totalRooms: 10,
  },
  {
    name: "Vibrant Calgary Harbor",
    description: "By the Bow River, Vibrant Calgary Harbor frames mountain horizons on clear days. Rooms offer plush bedding, generous showers, and calm palettes. The heated pool, sauna, and hot tub keep winters pleasant.",
    location: "Calgary, Canada",
    address: "133 9th Avenue SW",
    city: "Calgary",
    country: "Canada",
    latitude: 51.0447,
    longitude: -114.0719,
    price: 230,
    rating: 4.4,
    phoneNumber: "+1 403 266 1980",
    email: "stay@vibrantcalgary.ca",
    totalRooms: 10,
  },
  {
    name: "Urban Ottawa Gardens",
    description: "Urban Ottawa Gardens neighbors Parliament and riverside paths, marrying quiet rooms with leafy lounges. Expect plush beds, walk‑in showers, espresso sets, and steady Wi‑Fi.",
    location: "Ottawa, Canada",
    address: "100 Elgin Street",
    city: "Ottawa",
    country: "Canada",
    latitude: 45.4215,
    longitude: -75.6972,
    price: 240,
    rating: 4.5,
    phoneNumber: "+1 613 238 8000",
    email: "info@urbanottawa.ca",
    totalRooms: 11,
  },
  {
    name: "Coastal Quebec City Plaza",
    description: "Within the old walls, Coastal Quebec City Plaza overlooks the St. Lawrence and peaked rooftops. Fireplace suites, deep soaking tubs, and down comforters make winters inviting.",
    location: "Quebec City, Canada",
    address: "3 Rue des Carrieres",
    city: "Quebec City",
    country: "Canada",
    latitude: 46.8139,
    longitude: -71.2080,
    price: 240,
    rating: 4.5,
    phoneNumber: "+1 418 692 3861",
    email: "contact@coastalquebec.ca",
    totalRooms: 5,
  },
];

// Static locations (max 8 countries)
const locations = [
  { name: "France" },
  { name: "Australia" },
  { name: "Japan" },
  { name: "United States" },
  { name: "Italy" },
  { name: "Spain" },
  { name: "United Kingdom" },
  { name: "Canada" },
];

const seedDatabase = async () => {
  try {
    // Connect to database
    await connectDB();

    // Clear existing data
    await Hotel.deleteMany({});
    await Location.deleteMany({});

    console.log("✓ Cleared existing data");

    // Insert locations
    const createdLocations = await Location.insertMany(locations);
    console.log(`✓ Created ${createdLocations.length} locations`);

    // Process hotels with embeddings and Stripe prices
    console.log("\n📝 Generating embeddings and Stripe prices for hotels...\n");
    
    const hotelsWithFullData = await Promise.all(
      hotelsData.map(async (hotel, index) => {
        console.log(`[${index + 1}/${hotelsData.length}] Processing: ${hotel.name}`);
        
        // Generate embedding
        const embedding = await generateEmbedding(
          `${hotel.name} ${hotel.description} ${hotel.location} ${hotel.city} ${hotel.country} ${hotel.price}`
        );

        // Get random image
        const image = IMAGES[index % IMAGES.length];

        // Get random category
        const category = getRandomCategory();

        // Get random room type
        const roomType = getRandomRoomType();

        // Get random amenities
        const amenities = getRandomAmenities();

        // Get random maxGuests (1-4)
        const maxGuests = getRandomMaxGuests();

        // Get random beds (1-3)
        const beds = getRandomBeds();

        // Create a temporary hotel ID for Stripe metadata
        const tempHotelId = `hotel_${index}_${Date.now()}`;

        // Create Stripe price
        const stripePriceId = await createStripePrice(
          hotel.name,
          hotel.price,
          tempHotelId
        );

        return {
          ...hotel,
          image,
          category,
          roomType,
          amenities,
          maxGuests,
          beds,
          embedding,
          stripePriceId,
        };
      })
    );

    // Insert hotels
    const createdHotels = await Hotel.insertMany(hotelsWithFullData);
    console.log(`\n✓ Created ${createdHotels.length} hotels with Stripe integration`);
    console.log("✓ Database seeded successfully!");

    // Display summary
    console.log("\n=== SEED SUMMARY ===");
    console.log(`Locations: ${createdLocations.length}`);
    console.log(`Hotels: ${createdHotels.length}`);
    console.log(`Stripe Prices Created: ${createdHotels.length}`);
    console.log("\n=== Sample Hotel Data ===");
    console.log(JSON.stringify(createdHotels[0], null, 2));

    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  }
};

// Run the seed script
seedDatabase();