import { Service as Car } from "../../../../modules/cars/car.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../../error";
import {
    getTrustedAuth,
    isAuthEnforced,
    unauthorizedResponse,
    assertCarMutateAllowed
} from "../../../../lib/auth/api-route-auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const result = await Car.getById(id);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        if (isAuthEnforced()) {
            const auth = getTrustedAuth(req);
            if (!auth) {
                return unauthorizedResponse();
            }
            const existing = await Car.getById(id);
            const denied = assertCarMutateAllowed(auth, existing.data.sellerId);
            if (denied) {
                return denied;
            }
        }
        const body = await req.json();
        const result = await Car.update(id, body);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        if (isAuthEnforced()) {
            const auth = getTrustedAuth(req);
            if (!auth) {
                return unauthorizedResponse();
            }
            const existing = await Car.getById(id);
            const denied = assertCarMutateAllowed(auth, existing.data.sellerId);
            if (denied) {
                return denied;
            }
        }
        const result = await Car.delete(id);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}
