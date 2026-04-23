import { db } from '../../config';
import type { CreateAuction, UpdateAuction } from './auction.schema';
import { Auction, CreateAuctionValidate, UpdateAuctionValidate } from './auction.schema';
import { Bid } from '../bids/bid.schema';
import { Car } from '../cars/car.schema';
import { User } from '../users/user.schema';
import { NotFoundError, BadRequestError, ConflictError } from '../../error';

async function winnerNameMapForIds(ids: Iterable<string>): Promise<Map<string, string>> {
    const unique = [...new Set(ids)].filter((id) => db.Types.ObjectId.isValid(id));
    if (unique.length === 0) {
        return new Map();
    }
    const users = await User.find({ _id: { $in: unique } })
        .select({ name: 1 })
        .lean();
    const map = new Map<string, string>();
    for (const u of users) {
        const id = u._id?.toString();
        if (id !== undefined && typeof u.name === "string" && u.name.length > 0) {
            map.set(id, u.name);
        }
    }
    return map;
}

function withWinnerNames<T extends { winnerUserId?: string }>(
    list: T[],
    names: Map<string, string>
): (T & { winnerName?: string })[] {
    return list.map((row) => {
        const wid = row.winnerUserId;
        if (wid === undefined || wid === "") {
            return { ...row };
        }
        const winnerName = names.get(wid);
        return winnerName !== undefined ? { ...row, winnerName } : { ...row };
    });
}

export class AuctionService {
    create = async (data: CreateAuction) => {
        try {
            const validatedData = CreateAuctionValidate.parse(data);

            if (!db.Types.ObjectId.isValid(validatedData.carId)) {
                throw new BadRequestError("Invalid car id");
            }

            const car = await Car.findById(validatedData.carId);
            if (!car) {
                throw new NotFoundError("Car not found");
            }
            if (car.status !== "approved") {
                throw new BadRequestError(
                    "The car must be approved before it can be auctioned"
                );
            }

            const existing = await Auction.findOne({ carId: validatedData.carId });
            if (existing) {
                throw new ConflictError(
                    "This car already has an auction (one car, one auction)"
                );
            }

            const admin = await User.findById(validatedData.createdByAdmin).lean();
            if (!admin) {
                throw new BadRequestError("Admin account not found");
            }
            if (admin.role !== "admin") {
                throw new BadRequestError(
                    "Only an admin account may create auctions"
                );
            }

            const currentHighestBid =
                validatedData.currentHighestBid ?? car.startingPrice;
            const status = validatedData.status ?? "open";

            const auction = new Auction({
                ...validatedData,
                status,
                currentHighestBid
            });
            const savedAuction = await auction.save();
            
            return {
                success: true,
                message: "Auction created successfully",
                data: savedAuction
            };
        } catch (error) {
            console.error("Error creating auction:", error);
            throw error;
        }
    };

    getAll = async (statusFilter?: string) => {
        try {
            const raw = statusFilter?.trim();
            const normalized =
                raw === undefined || raw === "" ? undefined : raw;

            if (
                normalized !== undefined &&
                normalized !== "open" &&
                normalized !== "closed"
            ) {
                throw new BadRequestError(
                    'Status filter must be "open" or "closed"'
                );
            }

            const query = normalized ? { status: normalized } : {};

            const auctions = await Auction.find(query).lean();
            const winnerIds = auctions
                .map((a) => a.winnerUserId)
                .filter((id): id is string => typeof id === "string" && id.length > 0);
            const names = await winnerNameMapForIds(winnerIds);
            const data = withWinnerNames(auctions, names);

            return {
                success: true,
                data
            };
        } catch (error) {
            console.error("Error getting all auctions:", error);
            throw error;
        }
    };

    getById = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Auction not found");
            }
            
            const auction = await Auction.findById(id).lean();

            if (!auction) {
                throw new NotFoundError("Auction not found");
            }

            let data: typeof auction & { winnerName?: string } = { ...auction };
            const wid = auction.winnerUserId;
            if (typeof wid === "string" && wid !== "" && db.Types.ObjectId.isValid(wid)) {
                const winner = await User.findById(wid).select({ name: 1 }).lean();
                if (winner !== null && typeof winner.name === "string" && winner.name.length > 0) {
                    data = { ...auction, winnerName: winner.name };
                }
            }

            return {
                success: true,
                data
            };
        } catch (error) {
            console.error(`Error getting auction with ID ${id}:`, error);
            throw error;
        }
    };

    update = async (id: string, data: UpdateAuction) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Auction not found");
            }

            const validatedData = UpdateAuctionValidate.parse(data);

            const existing = await Auction.findById(id).lean();
            if (!existing) {
                throw new NotFoundError("Auction not found");
            }

            let patch: UpdateAuction = { ...validatedData };

            const becomingClosed =
                validatedData.status === "closed" &&
                existing.status !== "closed";

            if (becomingClosed) {
                const rawWinner = validatedData.winnerUserId;
                const explicitWinner =
                    typeof rawWinner === "string" && rawWinner.trim() !== "";

                if (!explicitWinner) {
                    const topBid = await Bid.findOne({ auctionId: id })
                        .sort({ amount: -1, bidTime: -1 })
                        .lean();
                    const uid = topBid?.userId;
                    if (typeof uid === "string" && uid.trim() !== "") {
                        patch = { ...patch, winnerUserId: uid.trim() };
                    }
                }
            }

            const updatedAuction = await Auction.findByIdAndUpdate(
                id,
                { ...patch },
                { new: true }
            );

            if (!updatedAuction) {
                throw new NotFoundError("Auction not found");
            }

            const plain = updatedAuction.toObject();
            let responseData: typeof plain & { winnerName?: string } = {
                ...plain
            };
            const wid = plain.winnerUserId;
            if (
                typeof wid === "string" &&
                wid !== "" &&
                db.Types.ObjectId.isValid(wid)
            ) {
                const winner = await User.findById(wid)
                    .select({ name: 1 })
                    .lean();
                if (
                    winner !== null &&
                    typeof winner.name === "string" &&
                    winner.name.length > 0
                ) {
                    responseData = { ...plain, winnerName: winner.name };
                }
            }

            return {
                success: true,
                message: "Auction updated successfully",
                data: responseData
            };
        } catch (error) {
            console.error(`Error updating auction with ID ${id}:`, error);
            throw error;
        }
    };

    delete = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Auction not found");
            }
            
            const deletedAuction = await Auction.findByIdAndDelete(id);
                
            if (!deletedAuction) {
                throw new NotFoundError("Auction not found");
            }
            
            return {
                success: true,
                message: "Auction deleted successfully",
                data: deletedAuction
            };
        } catch (error) {
            console.error(`Error deleting auction with ID ${id}:`, error);
            throw error;
        }
    };
}

export const Service = new AuctionService();
