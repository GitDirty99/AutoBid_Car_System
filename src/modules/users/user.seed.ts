import { db } from "../../config";
import { hashPassword } from "../../lib/auth/password";
import { User } from "./user.schema";
import sampleData from "../../data/users.json";

export async function seed() {
    try {
        const values = await Promise.all(
            sampleData.map(async (data) => {
                const row = data as typeof data & { _id: string; password: string };
                const hashed = await hashPassword(row.password);
                return {
                    ...data,
                    password: hashed,
                    _id: new db.Types.ObjectId(row._id),
                    createdAt: new Date(),
                    updatedAt: new Date()
                };
            })
        );

        await User.insertMany(values);
        
        console.log('✅ Seeding User completed successfully');
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        throw error;
    }
}

export async function unseed() {
    try {
        // Gunakan model mongoose untuk delete data
        await User.deleteMany({});
        
        console.log('✅ Unseeding User completed successfully');
    } catch (error) {
        console.error('❌ Unseeding failed:', error);
        throw error;
    }
}

// Run seeding
if (process.argv[2] === 'seed') {
    seed()
        .catch(console.error)
        .finally(() => {
            db.disconnect();
            process.exit();
        });
}

if (process.argv[2] === 'unseed') {
    unseed()
        .catch(console.error)
        .finally(() => {
            db.disconnect();
            process.exit();
        });
}