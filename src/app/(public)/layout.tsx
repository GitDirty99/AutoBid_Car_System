import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
    title: "Autobid — Car auctions",
    description: "Car catalog and auctions"
};

export default function PublicLayout({
    children
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <SiteHeader />
            {children}
        </div>
    );
}
