import express from "express";
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

const resolveProductObjectId = async (productIdentifier) => {
  if (!productIdentifier) return null;
  // If it's a valid ObjectId, try to use it directly
  if (mongoose.Types.ObjectId.isValid(productIdentifier)) {
    const prod = await Product.findById(productIdentifier).select("_id");
    if (prod) return prod._id;
  }
  // Otherwise try external string id field `id`
  const byExternal = await Product.findOne({ id: productIdentifier }).select("_id");
  return byExternal ? byExternal._id : null;
};

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { productId, overall_rating, text, ratings } = req.body;
    if (!productId || typeof overall_rating !== "number" || !text) {
      return res.status(400).json({ message: "productId, overall_rating (number), and text are required" });
    }

    if (overall_rating < 0 || overall_rating > 5) {
      return res.status(400).json({ message: "overall_rating must be between 0 and 5" });
    }

    const resolvedProductId = await resolveProductObjectId(productId);
    if (!resolvedProductId) {
      return res.status(404).json({ message: "Product not found" });
    }

    const review = await Review.create({
      userId: req.user.userId,
      productId: resolvedProductId,
      overall_rating,
      ratings: ratings || {},
      text,
      pipeline_output: {
        status: "Accepted",
        sentiment: { label: "NEUTRAL", score: 0 },
        details: { spam_check: { label: "ham", score: 0 }, keyword_flag: false, abuse_check: { label: "non-offensive", score: 0 } }
      }
    });

    // Update product aggregates incrementally
    const product = await Product.findById(resolvedProductId).select("avg_overall_rating total_reviews");
    if (product) {
      const currentCount = product.total_reviews || 0;
      const currentAvg = product.avg_overall_rating || 0;
      const newCount = currentCount + 1;
      const newAvg = ((currentAvg * currentCount) + overall_rating) / newCount;
      product.total_reviews = newCount;
      product.avg_overall_rating = Number(newAvg.toFixed(2));
      await product.save();
    }

    return res.status(201).json({ message: "Review created", review });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
});

router.get("/:productId", async (req, res) => {
  try {
    const { productId } = req.params;
    const resolvedProductId = await resolveProductObjectId(productId);
    if (!resolvedProductId) {
      return res.status(404).json({ message: "Product not found" });
    }

    const reviews = await Review.find({ productId: resolvedProductId })
      .sort({ createdAt: -1 })
      .populate({ path: "userId", select: "name role" });
    return res.json({ reviews });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
});

export default router;

