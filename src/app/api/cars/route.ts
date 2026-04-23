import { Service as Car } from "../../../modules/cars/car.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../error";
import {
    getTrustedAuth,
    isAuthEnforced,
    unauthorizedResponse,
    assertCarPostAllowed
} from "../../../lib/auth/api-route-auth";

export async function GET() {
    try {
        const result = await Car.getAll();
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        if (isAuthEnforced()) {
            const auth = getTrustedAuth(req);
            if (!auth) {
                return unauthorizedResponse();
            }
            const denied = assertCarPostAllowed(auth, body.sellerId);
            if (denied) {
                return denied;
            }
        }
        const result = await Car.create(body);
        return NextResponse.json(result, { status: 201 });
    } catch (error) {
        return handleError(error);
    }
}
