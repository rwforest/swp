/** Generic API response wrapper */
export interface ApiResponse<T> {
    success: boolean;
    data: T;
    error?: string;
}

/** Pagination params */
export interface PaginationParams {
    page: number;
    limit: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

/** Paginated response */
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

/** Date range filter */
export interface DateRangeFilter {
    startDate: string;
    endDate: string;
}

/** App settings */
export interface AppSettings {
    businessName: string;
    businessAddress: string;
    businessPhone: string;
    businessEmail: string;
    businessGstin: string;
    invoicePrefix: string;
    currencySymbol: string;
    financialYearStart: string;
    theme: 'light' | 'dark';
}
