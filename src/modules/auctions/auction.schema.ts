import { z } from "zod";
import mongoose from "mongoose";

// Definisi schema mongoose
const auctionSchema = new mongoose.Schema({
    carId: {
        type: String,
        required: true
    },
    createdByAdmin: {
        type: String,
        required: true
    },
    startDate: {
        type: String,
        required: true
    },
    endDate: {
        type: String,
        required: true
    },
    status: {
        type: String,
        required: true
    },
    currentHighestBid: {
        type: Number,
        required: true
    },
    winnerUserId: {
        type: String,
        required: false
    }
}, {
    timestamps: true
});

auctionSchema.index({ carId: 1 }, { unique: true });

// Model mongoose
export const Auction = mongoose.models.Auction || mongoose.model('Auction', auctionSchema);

/** Selaras §6 Auction & FR3: open | closed */
export const auctionStatusSchema = z.enum(["open", "closed"]);

// Zod schema untuk validasi
const AuctionSchema = z.object({
    carId: z.string(),
    createdByAdmin: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    status: auctionStatusSchema,
    currentHighestBid: z.number(),
    winnerUserId: z.string().optional()
})

const TimestampSchema = z.object({
    createdAt: z.date(),
    updatedAt: z.date()
})

export const AuctionIdValidate = z.object({
    id: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: "Unrecognized id"
    })
})

export const CreateAuctionValidate = AuctionSchema.extend({
    status: auctionStatusSchema.optional(),
    currentHighestBid: z.number().optional(),
    winnerUserId: z.string().optional()
}).superRefine((data, ctx) => {
    const start = Date.parse(data.startDate);
    const end = Date.parse(data.endDate);
    if (Number.isNaN(start)) {
        ctx.addIssue({
            code: "custom",
            message: "Start date is invalid",
            path: ["startDate"]
        });
    }
    if (Number.isNaN(end)) {
        ctx.addIssue({
            code: "custom",
            message: "End date is invalid",
            path: ["endDate"]
        });
    }
    if (!Number.isNaN(start) && !Number.isNaN(end) && end <= start) {
        ctx.addIssue({
            code: "custom",
            message: "End date must be after start date",
            path: ["endDate"]
        });
    }
})

export const AuctionsValidate = AuctionSchema
    .merge(z.object({
        _id: z.instanceof(mongoose.Types.ObjectId).or(z.string())
    }))
    .merge(TimestampSchema)

export const UpdateAuctionValidate = AuctionSchema.partial()

export type CreateAuction = z.infer<typeof CreateAuctionValidate>
export type Auctions = z.infer<typeof AuctionsValidate>
export type UpdateAuction = z.infer<typeof UpdateAuctionValidate>
export type AuctionId = z.infer<typeof AuctionIdValidate>
