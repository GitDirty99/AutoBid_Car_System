import { db } from '../../config';
import type { CreateCar, UpdateCar } from './car.schema';
import { Car, CreateCarValidate, UpdateCarValidate } from './car.schema';
import { User } from '../users/user.schema';
import { NotFoundError, BadRequestError } from '../../error';

export class CarService {
    create = async (data: CreateCar) => {
        try {
            const validatedData = CreateCarValidate.parse(data);

            if (!db.Types.ObjectId.isValid(validatedData.sellerId)) {
                throw new BadRequestError("Invalid seller id");
            }

            const seller = await User.findById(validatedData.sellerId).lean();
            if (!seller) {
                throw new BadRequestError("Seller not found");
            }
            if (seller.role !== "seller" && seller.role !== "admin") {
                throw new BadRequestError(
                    "Only seller or admin accounts may create car listings"
                );
            }

            const status = validatedData.status ?? "pending";

            const car = new Car({
                ...validatedData,
                status
            });
            const savedCar = await car.save();
            
            return {
                success: true,
                message: "Car created successfully",
                data: savedCar
            };
        } catch (error) {
            console.error("Error creating car:", error);
            throw error;
        }
    };

    getAll = async () => {
        try {
            const cars = await Car.find();
                
            return {
                success: true,
                data: cars
            };
        } catch (error) {
            console.error("Error getting all cars:", error);
            throw error;
        }
    };

    getById = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Car not found");
            }
            
            const car = await Car.findById(id);
                
            if (!car) {
                throw new NotFoundError("Car not found");
            }
            
            return {
                success: true,
                data: car
            };
        } catch (error) {
            console.error(`Error getting car with ID ${id}:`, error);
            throw error;
        }
    };

    update = async (id: string, data: UpdateCar) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Car not found");
            }
            
            // Validasi data dengan Zod
            const validatedData = UpdateCarValidate.parse(data);
            
            const updatedCar = await Car.findByIdAndUpdate(
                id,
                { ...validatedData },
                { new: true }
            );
            
            if (!updatedCar) {
                throw new NotFoundError("Car not found");
            }
            
            return {
                success: true,
                message: "Car updated successfully",
                data: updatedCar
            };
        } catch (error) {
            console.error(`Error updating car with ID ${id}:`, error);
            throw error;
        }
    };

    delete = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Car not found");
            }
            
            const deletedCar = await Car.findByIdAndDelete(id);
                
            if (!deletedCar) {
                throw new NotFoundError("Car not found");
            }
            
            return {
                success: true,
                message: "Car deleted successfully",
                data: deletedCar
            };
        } catch (error) {
            console.error(`Error deleting car with ID ${id}:`, error);
            throw error;
        }
    };
}

export const Service = new CarService();
