import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const ubuntu = localFont({
    src: [
        {
            path: "../assets/fonts/ubuntu/ubuntu-400.woff2",
            weight: "400",
            style: "normal"
        },
        {
            path: "../assets/fonts/ubuntu/ubuntu-500.woff2",
            weight: "500",
            style: "normal"
        },
        {
            path: "../assets/fonts/ubuntu/ubuntu-700.woff2",
            weight: "700",
            style: "normal"
        }
    ],
    variable: "--font-ubuntu",
    display: "swap"
});

const ubuntuMono = localFont({
    src: [
        {
            path: "../assets/fonts/ubuntu/ubuntu-mono-400.woff2",
            weight: "400",
            style: "normal"
        },
        {
            path: "../assets/fonts/ubuntu/ubuntu-mono-700.woff2",
            weight: "700",
            style: "normal"
        }
    ],
    variable: "--font-ubuntu-mono",
    display: "swap"
});

export const metadata: Metadata = {
    title: {
        default: "Autobid",
        template: "%s · Autobid"
    },
    description: "Car auction system"
};

export default function RootLayout({
    children
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${ubuntu.variable} ${ubuntuMono.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col font-sans">{children}</body>
        </html>
    );
}
