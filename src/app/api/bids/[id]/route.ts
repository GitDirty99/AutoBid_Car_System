import { Service as Bid } from "../../../../modules/bids/bid.service";
import { NextResponse } from "next/server";
import { handleError } from "../../../../error";
import {
    getTrustedAuth,
    isAuthEnforced,
    unauthorizedResponse,
    assertBidResourceAllowed
} from "../../../../lib/auth/api-route-auth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const existing = await Bid.getById(id);
        if (isAuthEnforced()) {
            const auth = getTrustedAuth(req);
            if (!auth) {
                return unauthorizedResponse();
            }
            const denied = assertBidResourceAllowed(auth, existing.data.userId);
            if (denied) {
                return denied;
            }
        }
        return NextResponse.json(existing);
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
            const existing = await Bid.getById(id);
            const denied = assertBidResourceAllowed(auth, existing.data.userId);
            if (denied) {
                return denied;
            }
        }
        const body = await req.json();
        const result = await Bid.update(id, body);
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
            const existing = await Bid.getById(id);
            const denied = assertBidResourceAllowed(auth, existing.data.userId);
            if (denied) {
                return denied;
            }
        }
        const result = await Bid.delete(id);
        return NextResponse.json(result);
    } catch (error) {
        return handleError(error);
    }
}
