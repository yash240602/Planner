export declare const prisma: {
    user: {
        findUnique: (params: any) => Promise<{
            id: string;
            name: string;
            email: string;
            password: string;
            timezone: string;
            createdAt: Date;
        } | null>;
        create: (params: any) => Promise<any>;
    };
};
