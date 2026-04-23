import { getJwtUserFromRequest } from "@/lib/auth/bearer-user";
import ImageKit from "imagekit";
import { NextResponse } from "next/server";

/**
 * Client-side upload auth (signature). Private key stays on the server only.
 * Allowed: admin or seller (CMS car images).
 */
export async function GET(request: Request) {
    const user = await getJwtUserFromRequest(request);
    if (!user) {
        return NextResponse.json(
            { success: false, message: "Please sign in again." },
            { status: 401 }
        );
    }
    if (user.role !== "admin" && user.role !== "seller") {
        return NextResponse.json(
            {
                success: false,
                message: "Only seller or staff accounts can add photos here."
            },
            { status: 403 }
        );
    }

    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();

    if (!publicKey || !privateKey || !urlEndpoint) {
        return NextResponse.json(
            {
                success: false,
                message:
                    "Photo upload is not set up on the server yet. Ask an administrator to finish server configuration."
            },
            { status: 503 }
        );
    }

    const imagekit = new ImageKit({
        publicKey,
        privateKey,
        urlEndpoint
    });
    const auth = imagekit.getAuthenticationParameters();

    return NextResponse.json({
        token: auth.token,
        expire: auth.expire,
        signature: auth.signature,
        publicKey,
        urlEndpoint
    });
}
