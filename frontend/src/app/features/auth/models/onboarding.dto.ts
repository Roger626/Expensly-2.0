export interface OnboardingData {
    step1: {
        /** EMPRESA (flujo con auditoría) o PERSONAL (finanzas personales, sin RUC). */
        tipo?: 'EMPRESA' | 'PERSONAL';
        companyNombre: string;
        ruc: string;
        dv: string;
    },
    step2: {
        nombre: string;
        email: string;
        password: string;
    }
}

export interface OnboardingResponse {
    organization: {
        id: string;
        razonSocial: string;
        ruc: string;
        dv: string;
        plan: string | null;
        fechaRegistro: string;
    };
    authData: {
        accessToken: string;
        user: {
            id: string;
            email: string;
            name: string;
            role: string;
            organizationId: string;
        };
    };
}
