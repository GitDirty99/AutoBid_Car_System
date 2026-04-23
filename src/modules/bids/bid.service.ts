import { db } from '../../config';
import type { CreateBid, UpdateBid } from './bid.schema';
import { Bid, CreateBidValidate, UpdateBidValidate } from './bid.schema';
import { Auction } from '../auctions/auction.schema';
import { Car } from '../cars/car.schema';
import { User } from '../users/user.schema';
import {
    NotFoundError,
    BadRequestError,
    ForbiddenError,
    ConflictError
} from '../../error';

async function bidderNameMapForUserIds(
    ids: Iterable<string>
): Promise<Map<string, string>> {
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

function withBidderNames<T extends { userId: string }>(
    list: T[],
    names: Map<string, string>
): (T & { bidderName?: string })[] {
    return list.map((row) => {
        const bidderName = names.get(row.userId);
        return bidderName !== undefined
            ? { ...row, bidderName }
            : { ...row };
    });
}

export class BidService {
    /**
     * FR6 + §5: hanya saat lelang open & dalam jendela waktu;
     * amount > current highest (atomik dengan update auction).
     */
    create = async (data: CreateBid) => {
        const withTime = {
            ...data,
            bidTime: data.bidTime ?? new Date().toISOString()
        };

        try {
            const validatedData = CreateBidValidate.parse(withTime);

            if (!db.Types.ObjectId.isValid(validatedData.auctionId)) {
                throw new BadRequestError("Invalid auction id");
            }
            if (!db.Types.ObjectId.isValid(validatedData.userId)) {
                throw new BadRequestError("Invalid user id");
            }

            const auction = await Auction.findById(validatedData.auctionId);
            if (!auction) {
                throw new NotFoundError("Auction not found");
            }

            if (auction.status !== "open") {
                throw new ForbiddenError(
                    "This auction is not open for bidding"
                );
            }

            const now = Date.now();
            const startMs = Date.parse(auction.startDate);
            const endMs = Date.parse(auction.endDate);
            if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
                throw new BadRequestError("Auction schedule dates are invalid");
            }
            if (now < startMs) {
                throw new BadRequestError("The auction has not started yet");
            }
            if (now > endMs) {
                throw new BadRequestError("The auction has ended");
            }

            const car = await Car.findById(auction.carId);
            if (!car) {
                throw new NotFoundError("Car data for this auction was not found");
            }

            const floor = Math.max(
                auction.currentHighestBid,
                car.startingPrice
            );
            if (validatedData.amount <= floor) {
                throw new BadRequestError(
                    `Bid must be higher than the current highest offer (${floor})`
                );
            }

            const bidder = await User.findById(validatedData.userId).lean();
            if (!bidder) {
                throw new BadRequestError("User not found");
            }
            if (bidder.role !== "buyer" && bidder.role !== "admin") {
                throw new ForbiddenError(
                    "Only buyer or admin accounts may place bids"
                );
            }

            const session = await db.startSession();
            let savedBid: InstanceType<typeof Bid> | undefined;

            try {
                await session.withTransaction(async () => {
                    const updated = await Auction.findOneAndUpdate(
                        {
                            _id: validatedData.auctionId,
                            status: "open",
                            currentHighestBid: { $lt: validatedData.amount }
                        },
                        { $set: { currentHighestBid: validatedData.amount } },
                        { new: true, session }
                    );

                    if (!updated) {
                        throw new ConflictError(
                            "Bid rejected: amount is no longer highest or auction is not active"
                        );
                    }

                    const created = await Bid.create(
                        [
                            {
                                auctionId: validatedData.auctionId,
                                userId: validatedData.userId,
                                amount: validatedData.amount,
                                bidTime: validatedData.bidTime
                            }
                        ],
                        { session }
                    );
                    savedBid = created[0];
                });
            } finally {
                await session.endSession();
            }

            if (!savedBid) {
                throw new BadRequestError("Could not save bid");
            }

            const plain = savedBid.toObject();
            return {
                success: true,
                message: "Bid created successfully",
                data: {
                    ...plain,
                    bidderName: bidder.name
                }
            };
        } catch (error) {
            console.error("Error creating bid:", error);
            throw error;
        }
    };

    getAll = async (auctionIdFilter?: string, userIdFilter?: string) => {
        try {
            const query: { auctionId?: string; userId?: string } = {};
            if (auctionIdFilter !== undefined && auctionIdFilter !== "") {
                if (!db.Types.ObjectId.isValid(auctionIdFilter)) {
                    throw new BadRequestError("Invalid auction id in query");
                }
                query.auctionId = auctionIdFilter;
            }
            if (userIdFilter !== undefined && userIdFilter !== "") {
                if (!db.Types.ObjectId.isValid(userIdFilter)) {
                    throw new BadRequestError("Invalid user id in query");
                }
                query.userId = userIdFilter;
            }

            const bids = await Bid.find(query).sort({ bidTime: -1 }).lean();
            const userIds = bids
                .map((b) => b.userId)
                .filter((id): id is string => typeof id === "string" && id.length > 0);
            const names = await bidderNameMapForUserIds(userIds);
            const data = withBidderNames(bids, names);

            return {
                success: true,
                data
            };
        } catch (error) {
            console.error("Error getting all bids:", error);
            throw error;
        }
    };

    getById = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Bid not found");
            }

            const bid = await Bid.findById(id).lean();

            if (!bid) {
                throw new NotFoundError("Bid not found");
            }

            let data: typeof bid & { bidderName?: string } = { ...bid };
            const uid = bid.userId;
            if (typeof uid === "string" && uid !== "" && db.Types.ObjectId.isValid(uid)) {
                const bidderUser = await User.findById(uid).select({ name: 1 }).lean();
                if (
                    bidderUser !== null &&
                    typeof bidderUser.name === "string" &&
                    bidderUser.name.length > 0
                ) {
                    data = { ...bid, bidderName: bidderUser.name };
                }
            }

            return {
                success: true,
                data
            };
        } catch (error) {
            console.error(`Error getting bid with ID ${id}:`, error);
            throw error;
        }
    };

    update = async (id: string, data: UpdateBid) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Bid not found");
            }

            const validatedData = UpdateBidValidate.parse(data);

            const updatedBid = await Bid.findByIdAndUpdate(
                id,
                { ...validatedData },
                { new: true }
            );

            if (!updatedBid) {
                throw new NotFoundError("Bid not found");
            }

            return {
                success: true,
                message: "Bid updated successfully",
                data: updatedBid
            };
        } catch (error) {
            console.error(`Error updating bid with ID ${id}:`, error);
            throw error;
        }
    };

    delete = async (id: string) => {
        try {
            if (!db.Types.ObjectId.isValid(id)) {
                throw new BadRequestError("Bid not found");
            }

            const deletedBid = await Bid.findByIdAndDelete(id);

            if (!deletedBid) {
                throw new NotFoundError("Bid not found");
            }

            return {
                success: true,
                message: "Bid deleted successfully",
                data: deletedBid
            };
        } catch (error) {
            console.error(`Error deleting bid with ID ${id}:`, error);
            throw error;
        }
    };
}

export const Service = new BidService();
