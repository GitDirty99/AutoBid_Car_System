import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

// Kelas error kustom dengan status code
export class HttpError extends Error {
    statusCode: number;
    
    constructor(message: string, statusCode: number) {
        super(message);
        this.statusCode = statusCode;
        this.name = this.constructor.name;
        
        // Untuk mendapatkan stack trace yang benar
        Error.captureStackTrace(this, this.constructor);
    }
}

// Error untuk resource tidak ditemukan (404)
export class NotFoundError extends HttpError {
    constructor(message: string = 'Resource not found') {
        super(message, 404);
    }
}

// Error untuk permintaan yang tidak valid (400)
export class BadRequestError extends HttpError {
    constructor(message: string = 'Bad request') {
        super(message, 400);
    }
}

// Error untuk validasi gagal (422)
export class ValidationError extends HttpError {
    constructor(message: string = 'Validation failed') {
        super(message, 422);
    }
}

// Error untuk autentikasi gagal (401)
export class UnauthorizedError extends HttpError {
    constructor(message: string = 'Unauthorized access') {
        super(message, 401);
    }
}

// Error untuk akses terlarang (403)
export class ForbiddenError extends HttpError {
    constructor(message: string = 'Access forbidden') {
        super(message, 403);
    }
}

// Error untuk konflik data (409)
export class ConflictError extends HttpError {
    constructor(message: string = 'Resource conflict') {
        super(message, 409);
    }
}

// Fungsi untuk membuat respons error
export const createErrorResponse = (
    message: string, 
    statusCode: number = 500, 
    errors?: Record<string, unknown>
) => {
    return NextResponse.json({
        success: false,
        message,
        ...(errors && { errors })
    }, { status: statusCode });
};

// Fungsi untuk menangani error
export const handleError = (error: unknown): NextResponse => {
    console.error('Error caught by error handler:', error);
    
    // HttpError kustom
    if (error instanceof HttpError) {
        return createErrorResponse(error.message, error.statusCode);
    }
    
    // Zod validation errors
    if (error instanceof ZodError) {
        const formattedErrors = error.issues.map((err) => ({
            path: err.path.map(String).join('.'),
            message: err.message
        }));
        
        return createErrorResponse('Validation failed', 422, { details: formattedErrors });
    }
    
    // Error MongoDB duplicate key
    if (error instanceof Error && error.message.includes('duplicate key error')) {
        return createErrorResponse('Duplicate entry found', 409);
    }
    
    // Error MongoDB validation
    if (error instanceof Error && error.name === 'ValidationError') {
        return createErrorResponse('Database validation failed', 422);
    }
    
    // Error MongoDB cast
    if (error instanceof Error && error.name === 'CastError') {
        return createErrorResponse('Invalid data format', 400);
    }
    
    // Generic errors
    if (error instanceof Error) {
        // Jika error memiliki pesan yang jelas, gunakan itu
        const message = error.message || 'Something went wrong';
        return createErrorResponse(message, 500);
    }
    
    // Unknown errors
    return createErrorResponse('An unexpected error occurred', 500);
};