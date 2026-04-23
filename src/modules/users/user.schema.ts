import { z } from "zod";
import mongoose from "mongoose";

// Definisi schema mongoose
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    role: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

userSchema.set("toJSON", {
    transform: (_doc, ret) => {
        const plain = ret as Record<string, unknown>;
        return Object.fromEntries(
            Object.entries(plain).filter(([key]) => key !== "password")
        );
    }
});

// Model mongoose
export const User = mongoose.models.User || mongoose.model('User', userSchema);

// Zod schema untuk validasi
const UserSchema = z.object({
    name: z.string(),
    email: z.string().email(),
    password: z.string().min(8),
    role: z.string()
})

export const LoginUserValidate = z.object({
    email: z.string().email(),
    password: z.string().min(1)
})

export type LoginUser = z.infer<typeof LoginUserValidate>

const TimestampSchema = z.object({
    createdAt: z.date(),
    updatedAt: z.date()
})

export const UserIdValidate = z.object({
    id: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: "Unrecognized id"
    })
})

export const CreateUserValidate = UserSchema

export const UsersValidate = UserSchema
    .merge(z.object({
        _id: z.instanceof(mongoose.Types.ObjectId).or(z.string())
    }))
    .merge(TimestampSchema)

export const UpdateUserValidate = UserSchema.partial()

export type CreateUser = z.infer<typeof CreateUserValidate>
export type Users = z.infer<typeof UsersValidate>
export type UpdateUser = z.infer<typeof UpdateUserValidate>
export type UserId = z.infer<typeof UserIdValidate>
