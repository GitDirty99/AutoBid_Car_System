import { Service as User } from "../../../../modules/users/user.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../../error";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const result = await User.getById(id);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await req.json();
        const result = await User.update(id, body);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const result = await User.delete(id);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}