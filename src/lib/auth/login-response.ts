import type { SessionUser } from "./session";

export type LoginSuccessBody = {
    success: true;
    message?: string;
    data: {
        token: string;
        user: SessionUser;
    };
};

export type LoginErrorBody = {
    success: false;
    message: string;
};

export type LoginApiBody = LoginSuccessBody | LoginErrorBody;

export function isLoginSuccess(body: LoginApiBody): body is LoginSuccessBody {
    return body.success === true && typeof body.data?.token === "string";
}
