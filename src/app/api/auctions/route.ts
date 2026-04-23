import { Service as Auction } from "../../../modules/auctions/auction.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../error";
import {
    getTrustedAuth,
    isAuthEnforced,
    unauthorizedResponse,
    assertAuctionMutateAllowed
} from "../../../lib/auth/api-route-auth";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const status = searchParams.get("status") ?? undefined;
        const result = await Auction.getAll(status ?? undefined);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}

export async function POST(req: Request) {
    try {
        if (isAuthEnforced()) {
            const auth = getTrustedAuth(req);
            if (!auth) {
                return unauthorizedResponse();
            }
            const denied = assertAuctionMutateAllowed(auth);
            if (denied) {
                return denied;
            }
        }
        const body = await req.json();
        const result = await Auction.create(body);
        return NextResponse.json(result, { status: 201 });
    } catch (error) {
        return handleError(error);
    }
}
