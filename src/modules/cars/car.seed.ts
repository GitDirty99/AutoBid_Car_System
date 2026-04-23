import { db } from "../../config";
import { Car } from "./car.schema";
import sampleData from "../../data/cars.json";

export async function seed() {
    try {
        // Transform data dari json ke format MongoDB
        const values = sampleData.map((data) => {
            const row = data as typeof data & { _id: string };
            return {
                ...data,
                _id: new db.Types.ObjectId(row._id),
                createdAt: new Date(),
                updatedAt: new Date()
            };
        });

        // Gunakan model mongoose untuk insert data
        await Car.insertMany(values);
        
        console.log('✅ Seeding Car completed successfully');
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        throw error;
    }
}

export async function unseed() {
    try {
        // Gunakan model mongoose untuk delete data
        await Car.deleteMany({});
        
        console.log('✅ Unseeding Car completed successfully');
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