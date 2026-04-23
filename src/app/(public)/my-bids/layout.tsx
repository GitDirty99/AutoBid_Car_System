import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
    title: "My bids — Autobid",
    description: "Your auction bids"
};

export default function MyBidsLayout({
    children
}: Readonly<{
    children: ReactNode;
}>) {
    return children;
}
