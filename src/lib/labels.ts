/** Human-readable labels for roles and statuses (English UI). */

export function labelPeran(role: string): string {
    switch (role) {
        case "admin":
            return "Admin";
        case "seller":
            return "Seller";
        case "buyer":
            return "Buyer";
        default:
            return role;
    }
}

export function labelStatusMobil(status: string | undefined): string {
    switch (status) {
        case "pending":
            return "Pending approval";
        case "approved":
            return "Approved";
        default:
            return status ?? "—";
    }
}

export function labelStatusLelang(status: string | undefined): string {
    switch (status) {
        case "open":
            return "Open";
        case "closed":
            return "Closed";
        default:
            return status ?? "—";
    }
}
