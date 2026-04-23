import { db } from '../../config';
import { signAuthToken } from '../../lib/auth/jwt-auth-token';
import { hashPassword, verifyPassword } from '../../lib/auth/password';
import type { CreateUser, UpdateUser } from './user.schema';
import {
    User,
    CreateUserValidate,
    UpdateUserValidate,
    LoginUserValidate
} from './user.schema';
import {
    NotFoundError,
    BadRequestError,
    UnauthorizedError
} from '../../error';

const JWT_TTL_DEFAULT = 60 * 60 * 24 * 7;

export class UserService {
    create = async (data: CreateUser) => {
        try {
            const validatedData = CreateUserValidate.parse(data);
            const hashed = await hashPassword(validatedData.password);

            const user = new User({
                ...validatedData,
                password: hashed
            });
            const savedUser = await user.save();

            return {
                success: true,
                message: "User created successfully",
                data: savedUser.toJSON()
            };
        } catch (error) {
            console.error("Error creating user:", error);
            throw error;
        }
    };

    login = async (body: unknown) => {
        const { email, password } = LoginUserValidate.parse(body);
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!user?.password) {
            throw new UnauthorizedError("Incorrect email or password");
        }

        const ok = await verifyPassword(password, user.password);
        if (!ok) {
            throw new UnauthorizedError("Incorrect email or password");
        }

        const secret = process.env.AUTH_JWT_SECRET?.trim();
        if (!secret) {
            throw new BadRequestError(
                "AUTH_JWT_SECRET is not set — login cannot issue a token"
            );
        }

        const ttlRaw = process.env.AUTH_JWT_TTL_SECONDS?.trim();
        const ttl = ttlRaw ? Number.parseInt(ttlRaw, 10) : JWT_TTL_DEFAULT;
        const ttlSeconds = Number.isFinite(ttl) && ttl > 0 ? ttl : JWT_TTL_DEFAULT;

        const token = await signAuthToken(
            { sub: user._id.toString(), role: user.role },
            secret,
            ttlSeconds
        );

        return {
            success: true,
            message: "Signed in successfully",
            data: {
                token,
                expiresInSeconds: ttlSeconds,
                user: user.toJSON()
            }
        };
    };

    getAll = async () => {
        try {
            const users = await User.find().lean();

            return {
                success: true,
                data: users
            };
        } catch (error) {
            console.error("Error getting all users:", error);
            throw error;
        }
    };

    getById = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("User not found");
            }

            const user = await User.findById(id).lean();

            if (!user) {
                throw new NotFoundError("User not found");
            }

            return {
                success: true,
                data: user
            };
        } catch (error) {
            console.error(`Error getting user with ID ${id}:`, error);
            throw error;
        }
    };

    update = async (id: string, data: UpdateUser) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("User not found");
            }

            const validatedData = UpdateUserValidate.parse(data);
            const patch: UpdateUser & { password?: string } = { ...validatedData };

            if (validatedData.password !== undefined) {
                patch.password = await hashPassword(validatedData.password);
            }

            const updatedUser = await User.findByIdAndUpdate(id, patch, {
                new: true,
                projection: { password: 0 }
            }).lean();

            if (!updatedUser) {
                throw new NotFoundError("User not found");
            }

            return {
                success: true,
                message: "User updated successfully",
                data: updatedUser
            };
        } catch (error) {
            console.error(`Error updating user with ID ${id}:`, error);
            throw error;
        }
    };

    delete = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("User not found");
            }

            const deletedUser = await User.findByIdAndDelete(id, {
                projection: { password: 0 }
            }).lean();

            if (!deletedUser) {
                throw new NotFoundError("User not found");
            }

            return {
                success: true,
                message: "User deleted successfully",
                data: deletedUser
            };
        } catch (error) {
            console.error(`Error deleting user with ID ${id}:`, error);
            throw error;
        }
    };
}

export const Service = new UserService();
