import { CorpUser, EntityType } from '../../../types.generated';

const people: { [x: string]: CorpUser } = {
    mdavit: {
        type: EntityType.CorpUser,
        urn: 'urn:li:corpuser:mdavit',
        username: 'mdavit',
        info: {
            active: true,
            displayName: 'Davit, Mukesh',
            email: 'mukesh.davit@optum.com',
        },
    },
    walmoro: {
        type: EntityType.CorpUser,
        urn: 'urn:li:corpuser:walmoro',
        username: 'walmoro',
        info: {
            active: true,
            displayName: 'Almoro, Lynn',
            email: 'lynn_almoro@uhc.com',
        },
    },
    ablyakhm: {
        type: EntityType.CorpUser,
        urn: 'urn:li:corpuser:ablyakhm',
        username: 'ablyakhm',
        info: {
            active: true,
            displayName: 'Blyakhman, Alex',
            email: 'alex.blyakhman@optum.com',
        },
    },
};

export const rootPackages = [
    {
        name: 'uhg.rx',
        type: 'business',
        owner: people.mdavit,
        lob: 'Optum Rx',
        domains: [
            'Rx Order',
            'Rx Prior Authorization',
            'Rx Claim',
            'Pharmacy',
            'Formulary',
            'Pharmaceutical Product',
            'Prescription',
        ],
    },
    {
        name: 'uhg.payer',
        type: 'business',
        owner: people.walmoro,
        lob: 'UHC',
        domains: [
            'Insurance Plans',
            'Member',
            'Claims',
            'Sales',
            'B2B',
            'Plan Benefits',
            'Network Management',
            'Medical Management',
        ],
    },
    {
        name: 'uhg.financials',
        type: 'business',
        owner: people.ablyakhm,
        lob: 'Optum Financial',
        domains: ['Accounts', 'Optum Pay', 'Funding', 'Fraud'],
    },
    // {
    //     name: 'uhg.provider',
    //     type: 'business',
    //     // owner: getOwner('Sawyer, Gene'),
    //     lob: 'Optum Care',
    //     domains: ['Practitioner', 'Organization', 'Encounter', 'Risk Arrangement'],
    // },
    // {
    //     name: 'uhg.clinical',
    //     type: 'business',
    //     // owner: getOwner('Budideti, Latha'),
    //     lob: 'Clinical',
    //     domains: ['Medical Record', 'Health Service Case', 'Case Management', 'Advocacy'],
    // },
    // {
    //     name: 'uhg.identity',
    //     type: 'common',
    //     owner: getOwner('Beemer'),
    //     lob: 'Optum',
    //     domains: ['Identity', 'Credentials'],
    // },
    // {
    //     name: 'uhg.security',
    //     type: 'common',
    //     owner: getOwner('Veazey, Grant'),
    //     lob: 'Optum',
    //     domains: [],
    // },
    // {
    //     name: 'uhg.engagement',
    //     type: 'common',
    //     owner: getOwner('Veazey, Grant'),
    //     lob: 'Optum',
    //     domains: [],
    // },
];

export const dataForgeBrowsePaths = [
    {
        name: 'dataForge',
        paths: rootPackages.map(({ name, domains }) => ({
            name,
            paths: domains.map((domain) => ({
                name: domain,
                paths: [],
                count: 20,
            })),
        })),
    },
];

// const out = rootPackages.map(({ name, domains }) => {});
