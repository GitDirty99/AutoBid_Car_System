import { Service as User } from "../../../modules/users/user.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../error";

export async function GET() {
    try {
        const result = await User.getAll();
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const result = await User.create(body);
        return NextResponse.json(result, { status: 201 });
    } catch (error) {
        return handleError(error);
    }
}