import { z } from "zod";

export const CreateHotelDTO = z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(20).max(1000),
  image: z.string().url(),
  location: z.string().min(3),
  address: z.string().min(10),
  city: z.string().min(2),
  country: z.string().min(2),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  price: z.number().min(1).max(100000),
  rating: z.number().min(0).max(5).optional().default(0),
  maxGuests: z.number().min(1).max(5),
  beds: z.number().min(1).max(4),
  category: z.enum(["luxury", "boutique", "business", "resort", "budget"]),
  roomType: z.enum(["single", "double", "twin", "suite", "deluxe", "presidential", "studio", "apartment"]),
  amenities: z.array(z.string()).optional().default([]),
  phoneNumber: z.string().min(10),
  email: z.string().email(),
  totalRooms: z.number().min(1).max(50).optional().default(5),
});

export const SearchHotelDTO = z.object({
  query: z.string().min(1),
});