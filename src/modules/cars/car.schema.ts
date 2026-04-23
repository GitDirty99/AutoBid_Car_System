import { z } from "zod";
import mongoose from "mongoose";

// Definisi schema mongoose
const carSchema = new mongoose.Schema({
    sellerId: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true
    },
    brand: {
        type: String,
        required: true
    },
    model: {
        type: String,
        required: true
    },
    year: {
        type: Number,
        required: true
    },
    condition: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    startingPrice: {
        type: Number,
        required: true
    },
    images: {
        type: [String],
        required: true,
        default: []
    },
    status: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

// Model mongoose
export const Car = mongoose.models.Car || mongoose.model('Car', carSchema);

/** Selaras §6 Car: pending | approved */
export const carStatusSchema = z.enum(["pending", "approved"]);

// Zod schema untuk validasi
const CarSchema = z.object({
    sellerId: z.string(),
    title: z.string(),
    brand: z.string(),
    model: z.string(),
    year: z.number(),
    condition: z.string(),
    description: z.string(),
    startingPrice: z.number(),
    images: z.array(z.string()),
    status: carStatusSchema
})

const TimestampSchema = z.object({
    createdAt: z.date(),
    updatedAt: z.date()
})

export const CarIdValidate = z.object({
    id: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: "Unrecognized id"
    })
})

export const CreateCarValidate = CarSchema.extend({
    status: carStatusSchema.optional()
})

export const CarsValidate = CarSchema
    .merge(z.object({
        _id: z.instanceof(mongoose.Types.ObjectId).or(z.string())
    }))
    .merge(TimestampSchema)

export const UpdateCarValidate = CarSchema.partial()

export type CreateCar = z.infer<typeof CreateCarValidate>
export type Cars = z.infer<typeof CarsValidate>
export type UpdateCar = z.infer<typeof UpdateCarValidate>
export type CarId = z.infer<typeof CarIdValidate>
