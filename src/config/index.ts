import mongoose from 'mongoose';
import config from './db.json';

const env = process.env.NODE_ENV || 'development';

const uriFromEnv = process.env.MONGODB_URI?.trim();
let connectionString: string;

if (uriFromEnv) {
    connectionString = uriFromEnv;
} else {
    const cfg = config[env as keyof typeof config];
    if (!cfg) {
        throw new Error(`db.json has no entry for NODE_ENV=${env}`);
    }
    const { url, database } = cfg;
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;
    connectionString = `${cleanUrl}/${database}`;
}

// Connect async — jangan log "sukses" sebelum handshake + auth Atlas selesai
void mongoose
    .connect(connectionString)
    .then(() => {
        console.log("✅ MongoDB connected successfully!");
    })
    .catch((error: unknown) => {
        console.error("❌ MongoDB connection failed:", error);
        process.exit(1);
    });

// Export mongoose instance untuk digunakan di seluruh aplikasi
export const db = mongoose;