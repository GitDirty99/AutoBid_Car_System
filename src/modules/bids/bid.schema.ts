import { z } from "zod";
import mongoose from "mongoose";

// Definisi schema mongoose
const bidSchema = new mongoose.Schema({
    auctionId: {
        type: String,
        required: true
    },
    userId: {
        type: String,
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    bidTime: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

// Model mongoose
export const Bid = mongoose.models.Bid || mongoose.model('Bid', bidSchema);

// Zod schema untuk validasi
const BidSchema = z.object({
    auctionId: z.string(),
    userId: z.string(),
    amount: z.number().positive(),
    bidTime: z.string().min(1)
})

const TimestampSchema = z.object({
    createdAt: z.date(),
    updatedAt: z.date()
})

export const BidIdValidate = z.object({
    id: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: "Unrecognized id"
    })
})

export const CreateBidValidate = BidSchema.extend({
    bidTime: z.string().min(1).optional()
})

export const BidsValidate = BidSchema
    .merge(z.object({
        _id: z.instanceof(mongoose.Types.ObjectId).or(z.string())
    }))
    .merge(TimestampSchema)

export const UpdateBidValidate = BidSchema.partial()

export type CreateBid = z.infer<typeof CreateBidValidate>
export type Bids = z.infer<typeof BidsValidate>
export type UpdateBid = z.infer<typeof UpdateBidValidate>
export type BidId = z.infer<typeof BidIdValidate>
