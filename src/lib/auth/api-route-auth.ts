import { NextResponse } from "next/server";

/** Matches proxy: if both secrets are unset, routes do not enforce auth (dev mode). */
export function isAuthEnforced(): boolean {
    return Boolean(
        process.env.USER_PROXY_SECRET?.trim() ||
            process.env.AUTH_JWT_SECRET?.trim()
    );
}

export type TrustedAuth =
    | { kind: "service" }
    | { kind: "user"; userId: string; role: string };

export function getTrustedAuth(request: Request): TrustedAuth | null {
    if (request.headers.get("x-auth-service") === "true") {
        return { kind: "service" };
    }
    const userId = request.headers.get("x-auth-user-id");
    const role = request.headers.get("x-auth-role");
    if (userId && role) {
        return { kind: "user", userId, role };
    }
    return null;
}

export function unauthorizedResponse(message?: string): NextResponse {
    return NextResponse.json(
        {
            success: false,
            message: message ?? "Session invalid. Please sign in again."
        },
        { status: 401 }
    );
}

export function forbiddenResponse(message: string): NextResponse {
    return NextResponse.json({ success: false, message }, { status: 403 });
}

export function isAdminOrService(auth: TrustedAuth): boolean {
    return auth.kind === "service" || auth.role === "admin";
}

export function assertCarPostAllowed(
    auth: TrustedAuth,
    bodySellerId: unknown
): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    if (auth.kind !== "user") {
        return forbiddenResponse(
            "Only admins, sellers, or the system service can add cars."
        );
    }
    if (auth.role !== "seller") {
        return forbiddenResponse(
            "Only admins, sellers, or the system service can add cars."
        );
    }
    const sid =
        typeof bodySellerId === "string" ? bodySellerId : String(bodySellerId);
    if (sid !== auth.userId) {
        return forbiddenResponse(
            "The seller account must match the signed-in user."
        );
    }
    return null;
}

export function assertCarMutateAllowed(
    auth: TrustedAuth,
    ownerSellerId: unknown
): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    if (auth.kind !== "user") {
        return forbiddenResponse("You are not allowed to edit this car.");
    }
    if (auth.role !== "seller") {
        return forbiddenResponse("You are not allowed to edit this car.");
    }
    const oid =
        typeof ownerSellerId === "string"
            ? ownerSellerId
            : String(ownerSellerId);
    if (oid !== auth.userId) {
        return forbiddenResponse(
            "Only the car’s seller can change this listing."
        );
    }
    return null;
}

export function assertAuctionMutateAllowed(auth: TrustedAuth): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    return forbiddenResponse(
        "Only admins or the system service can manage auctions."
    );
}

export function assertBidPostAllowed(
    auth: TrustedAuth,
    bodyUserId: unknown
): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    if (auth.kind !== "user") {
        return forbiddenResponse(
            "Only buyers, admins, or the system service can place bids."
        );
    }
    if (auth.role !== "buyer") {
        return forbiddenResponse(
            "Only buyers, admins, or the system service can place bids."
        );
    }
    const uid =
        typeof bodyUserId === "string" ? bodyUserId : String(bodyUserId);
    if (uid !== auth.userId) {
        return forbiddenResponse(
            "The bidder must be the same as the signed-in account."
        );
    }
    return null;
}

export function assertBidListAllAllowed(auth: TrustedAuth): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    return forbiddenResponse(
        "Only admins can list all bids. Filter by auction in the query string."
    );
}

/** `userId` query: only that user (or admin/service) may list. */
export function assertBidListByUserAllowed(
    auth: TrustedAuth,
    queryUserId: string
): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    if (auth.kind !== "user") {
        return forbiddenResponse("You are not allowed to list bids for this user.");
    }
    if (auth.userId !== queryUserId) {
        return forbiddenResponse("You can only view your own bids.");
    }
    return null;
}

export function assertBidResourceAllowed(
    auth: TrustedAuth,
    bidOwnerUserId: unknown
): NextResponse | null {
    if (isAdminOrService(auth)) {
        return null;
    }
    const bidUid =
        typeof bidOwnerUserId === "string"
            ? bidOwnerUserId
            : String(bidOwnerUserId);
    if (auth.kind === "user" && auth.userId === bidUid) {
        return null;
    }
    return forbiddenResponse("You are not allowed to access this bid.");
}
