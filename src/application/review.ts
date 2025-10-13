import { Request, Response, NextFunction } from "express";
import Review from "../infrastructure/entities/Review";
import Hotel from "../infrastructure/entities/Hotel";
import NotFoundError from "../domain/errors/not-found-error";
import ValidationError from "../domain/errors/validation-error";
import { getAuth } from "@clerk/express";

const createReview = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const reviewData = req.body;

    if (!reviewData.rating || !reviewData.comment || !reviewData.hotelId) {
      throw new ValidationError("Rating, comment, and hotelId are required");
    }

    if (reviewData.rating < 1 || reviewData.rating > 5) {
      throw new ValidationError("Rating must be between 1 and 5");
    }

    if (reviewData.comment.length < 10) {
      throw new ValidationError("Comment must be at least 10 characters");
    }

    const { userId } = getAuth(req);

    const hotel = await Hotel.findById(reviewData.hotelId);
    if (!hotel) {
      throw new NotFoundError("Hotel not found");
    }

    const review = await Review.create({
      rating: reviewData.rating,
      comment: reviewData.comment,
      userId: userId,
      hotelId: reviewData.hotelId,
    });

    hotel.reviews.push(review._id);
    await hotel.save();

    res.status(201).json({
      message: "Review created successfully",
      review: review,
    });
  } catch (error) {
    next(error);
  }
};

const getReviewsForHotel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const hotelId = req.params.hotelId;

    const hotel = await Hotel.findById(hotelId).populate({
      path: "reviews",
      select: "rating comment userId createdAt",
      options: { sort: { createdAt: -1 } },
    });

    if (!hotel) {
      throw new NotFoundError("Hotel not found");
    }

    res.status(200).json(hotel.reviews);
  } catch (error) {
    next(error);
  }
};

const getAverageRatingForHotel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const hotelId = req.params.hotelId;

    const reviews = await Review.find({ hotelId });

    if (reviews.length === 0) {
      return res.status(200).json({
        averageRating: 0,
        totalReviews: 0,
      });
    }

    const averageRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    res.status(200).json({
      averageRating: parseFloat(averageRating.toFixed(1)),
      totalReviews: reviews.length,
    });
  } catch (error) {
    next(error);
  }
};

export { createReview, getReviewsForHotel, getAverageRatingForHotel };