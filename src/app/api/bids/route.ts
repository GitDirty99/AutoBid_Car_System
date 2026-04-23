import { Service as Bid } from "../../../modules/bids/bid.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../error";
import {
    getTrustedAuth,
    isAuthEnforced,
    unauthorizedResponse,
    assertBidPostAllowed,
    assertBidListAllAllowed,
    assertBidListByUserAllowed
} from "../../../lib/auth/api-route-auth";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const auctionIdRaw = searchParams.get("auctionId");
        const userIdRaw = searchParams.get("userId");
        const auctionId =
            auctionIdRaw !== null && auctionIdRaw.trim() !== ""
                ? auctionIdRaw.trim()
                : undefined;
        const userId =
            userIdRaw !== null && userIdRaw.trim() !== ""
                ? userIdRaw.trim()
                : undefined;
        const listAll = auctionId === undefined && userId === undefined;

        if (isAuthEnforced()) {
            const auth = getTrustedAuth(req);
            if (listAll) {
                if (!auth) {
                    return unauthorizedResponse();
                }
                const denied = assertBidListAllAllowed(auth);
                if (denied) {
                    return denied;
                }
            } else if (userId !== undefined) {
                if (!auth) {
                    return unauthorizedResponse();
                }
                const denied = assertBidListByUserAllowed(auth, userId);
                if (denied) {
                    return denied;
                }
            }
        }
        const result = await Bid.getAll(auctionId, userId);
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
            const denied = assertBidPostAllowed(auth, body.userId);
            if (denied) {
                return denied;
            }
        }
        const result = await Bid.create(body);
        return NextResponse.json(result, { status: 201 });
    } catch (error) {
        return handleError(error);
    }
}
