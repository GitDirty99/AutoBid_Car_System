export function idStr(x: unknown): string {
    if (typeof x === "string") {
        return x;
    }
    if (x && typeof x === "object" && "_id" in x) {
        return idStr((x as { _id: unknown })._id);
    }
    return String(x);
}
