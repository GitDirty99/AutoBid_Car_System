import type { Metadata } from "next";
import { CmsGate } from "./cms-gate";

export const metadata: Metadata = {
    title: "CMS"
};

export default function CmsLayout({
    children
}: Readonly<{
    children: React.ReactNode;
}>) {
    return <CmsGate>{children}</CmsGate>;
}
