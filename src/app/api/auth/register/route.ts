import { Service as User } from "../../../../modules/users/user.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../../error";
import { z } from "zod";

const PublicRegisterBody = z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum(["buyer", "seller"])
});

export type PublicRegisterInput = z.infer<typeof PublicRegisterBody>;

/**
 * Public sign-up for buyers and sellers only. Admins are created in the CMS.
 */
export async function POST(req: Request) {
    try {
        const json: unknown = await req.json();
        const body = PublicRegisterBody.parse(json);
        const result = await User.create({
            name: body.name,
            email: body.email,
            password: body.password,
            role: body.role
        });
        return NextResponse.json(result, { status: 201 });
    } catch (error) {
        return handleError(error);
    }
}
